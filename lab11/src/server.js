require('dotenv').config();
const express=require('express');
const cors=require('cors');
const pool=require('./db');
const {positiveInteger,validateProductPayload}=require('./domain');
const app=express();
app.use(cors({origin:process.env.CORS_ORIGIN||true}));
app.use(express.json({limit:'1mb'}));
const asyncRoute=handler=>(req,res,next)=>Promise.resolve(handler(req,res,next)).catch(next);
const idParam=(req,key)=>positiveInteger(req.params[key],key);

async function ensureCart(client,userId){
  const user=await client.query('SELECT id FROM users WHERE id=$1',[userId]);
  if(!user.rowCount) throw Object.assign(new Error('Пользователь не найден'),{status:404});
  const result=await client.query('INSERT INTO carts(user_id) VALUES($1) ON CONFLICT(user_id) DO UPDATE SET user_id=EXCLUDED.user_id RETURNING id',[userId]);
  return result.rows[0].id;
}
async function cartPayload(client,userId){
  const cartId=await ensureCart(client,userId);
  const result=await client.query(`SELECT p.id AS product_id,p.name,p.price,p.image_url,p.stock,ci.quantity,(p.price*ci.quantity)::numeric(12,2) AS line_total FROM cart_items ci JOIN products p ON p.id=ci.product_id WHERE ci.cart_id=$1 ORDER BY ci.id`,[cartId]);
  const total=result.rows.reduce((sum,row)=>sum+Number(row.line_total),0);
  return {userId,items:result.rows,total:Number(total.toFixed(2)),units:result.rows.reduce((sum,row)=>sum+row.quantity,0)};
}

app.get('/api/health',asyncRoute(async(req,res)=>{await pool.query('SELECT 1');res.json({status:'ok',database:'connected'});}));
app.get('/api/categories',asyncRoute(async(req,res)=>{const r=await pool.query('SELECT id,name FROM categories ORDER BY name');res.json(r.rows);}));
app.get('/api/products',asyncRoute(async(req,res)=>{
  const search=String(req.query.search||'').trim();const category=String(req.query.category||'').trim();
  const r=await pool.query(`SELECT p.id,p.name,p.description,p.price,p.image_url,p.stock,c.id AS category_id,c.name AS category FROM products p JOIN categories c ON c.id=p.category_id WHERE ($1='' OR p.name ILIKE '%'||$1||'%' OR p.description ILIKE '%'||$1||'%') AND ($2='' OR c.name=$2) ORDER BY p.id`,[search,category]);res.json(r.rows);
}));
app.get('/api/products/:id',asyncRoute(async(req,res)=>{const id=idParam(req,'id');const r=await pool.query('SELECT p.*,c.name AS category FROM products p JOIN categories c ON c.id=p.category_id WHERE p.id=$1',[id]);if(!r.rowCount)return res.status(404).json({error:'Товар не найден'});res.json(r.rows[0]);}));
app.post('/api/products',asyncRoute(async(req,res)=>{const p=validateProductPayload(req.body);const r=await pool.query('INSERT INTO products(name,description,price,image_url,stock,category_id) VALUES($1,$2,$3,$4,$5,$6) RETURNING *',[p.name,p.description,p.price,p.imageUrl,p.stock,p.categoryId]);res.status(201).json(r.rows[0]);}));
app.put('/api/products/:id',asyncRoute(async(req,res)=>{const id=idParam(req,'id');const p=validateProductPayload(req.body);const r=await pool.query('UPDATE products SET name=$1,description=$2,price=$3,image_url=$4,stock=$5,category_id=$6,updated_at=NOW() WHERE id=$7 RETURNING *',[p.name,p.description,p.price,p.imageUrl,p.stock,p.categoryId,id]);if(!r.rowCount)return res.status(404).json({error:'Товар не найден'});res.json(r.rows[0]);}));
app.delete('/api/products/:id',asyncRoute(async(req,res)=>{const id=idParam(req,'id');const r=await pool.query('DELETE FROM products WHERE id=$1 RETURNING id',[id]);if(!r.rowCount)return res.status(404).json({error:'Товар не найден'});res.json({deleted:true,id});}));
app.get('/api/cart/:userId',asyncRoute(async(req,res)=>{const userId=idParam(req,'userId');const result=await cartPayload(pool,userId);res.json(result);}));
app.post('/api/cart/:userId/items',asyncRoute(async(req,res)=>{const userId=idParam(req,'userId');const productId=positiveInteger(req.body.productId,'productId');const quantity=positiveInteger(req.body.quantity??1);const cartId=await ensureCart(pool,userId);const product=await pool.query('SELECT id,stock FROM products WHERE id=$1',[productId]);if(!product.rowCount)return res.status(404).json({error:'Товар не найден'});const existing=await pool.query('SELECT quantity FROM cart_items WHERE cart_id=$1 AND product_id=$2',[cartId,productId]);const nextQuantity=(existing.rows[0]?.quantity||0)+quantity;if(nextQuantity>product.rows[0].stock)return res.status(409).json({error:'Недостаточно товара на складе'});await pool.query('INSERT INTO cart_items(cart_id,product_id,quantity) VALUES($1,$2,$3) ON CONFLICT(cart_id,product_id) DO UPDATE SET quantity=cart_items.quantity+EXCLUDED.quantity',[cartId,productId,quantity]);res.status(201).json(await cartPayload(pool,userId));}));
app.patch('/api/cart/:userId/items/:productId',asyncRoute(async(req,res)=>{const userId=idParam(req,'userId');const productId=idParam(req,'productId');const quantity=positiveInteger(req.body.quantity);const cartId=await ensureCart(pool,userId);const product=await pool.query('SELECT stock FROM products WHERE id=$1',[productId]);if(!product.rowCount)return res.status(404).json({error:'Товар не найден'});if(quantity>product.rows[0].stock)return res.status(409).json({error:'Недостаточно товара на складе'});const r=await pool.query('UPDATE cart_items SET quantity=$1 WHERE cart_id=$2 AND product_id=$3 RETURNING id',[quantity,cartId,productId]);if(!r.rowCount)return res.status(404).json({error:'Позиция корзины не найдена'});res.json(await cartPayload(pool,userId));}));
app.delete('/api/cart/:userId/items/:productId',asyncRoute(async(req,res)=>{const userId=idParam(req,'userId');const productId=idParam(req,'productId');const cartId=await ensureCart(pool,userId);const r=await pool.query('DELETE FROM cart_items WHERE cart_id=$1 AND product_id=$2 RETURNING id',[cartId,productId]);if(!r.rowCount)return res.status(404).json({error:'Позиция корзины не найдена'});res.json(await cartPayload(pool,userId));}));
app.delete('/api/cart/:userId',asyncRoute(async(req,res)=>{const userId=idParam(req,'userId');const cartId=await ensureCart(pool,userId);await pool.query('DELETE FROM cart_items WHERE cart_id=$1',[cartId]);res.json(await cartPayload(pool,userId));}));
app.post('/api/orders/:userId',asyncRoute(async(req,res)=>{
  const userId=idParam(req,'userId');const client=await pool.connect();
  try{
    await client.query('BEGIN');const cartId=await ensureCart(client,userId);
    const items=await client.query('SELECT p.id,p.name,p.price,p.stock,ci.quantity FROM cart_items ci JOIN products p ON p.id=ci.product_id WHERE ci.cart_id=$1 FOR UPDATE OF p',[cartId]);
    if(!items.rowCount){await client.query('ROLLBACK');return res.status(400).json({error:'Корзина пуста'});}
    for(const item of items.rows){if(item.quantity>item.stock){await client.query('ROLLBACK');return res.status(409).json({error:`Недостаточно товара «${item.name}» на складе`});}}
    const total=items.rows.reduce((sum,item)=>sum+Number(item.price)*item.quantity,0);
    const order=await client.query('INSERT INTO orders(user_id,status,total) VALUES($1,$2,$3) RETURNING *',[userId,'created',total.toFixed(2)]);
    for(const item of items.rows){await client.query('INSERT INTO order_items(order_id,product_id,product_name,unit_price,quantity) VALUES($1,$2,$3,$4,$5)',[order.rows[0].id,item.id,item.name,item.price,item.quantity]);await client.query('UPDATE products SET stock=stock-$1,updated_at=NOW() WHERE id=$2',[item.quantity,item.id]);}
    await client.query('DELETE FROM cart_items WHERE cart_id=$1',[cartId]);await client.query('COMMIT');
    res.status(201).json({order:order.rows[0],items:items.rows,total:Number(total.toFixed(2))});
  }catch(error){await client.query('ROLLBACK');throw error;}finally{client.release();}
}));
app.get('/api/orders/:userId',asyncRoute(async(req,res)=>{const userId=idParam(req,'userId');const r=await pool.query('SELECT id,status,total,created_at FROM orders WHERE user_id=$1 ORDER BY created_at DESC',[userId]);res.json(r.rows);}));
app.get('/api/orders/:userId/:orderId',asyncRoute(async(req,res)=>{const userId=idParam(req,'userId');const orderId=idParam(req,'orderId');const order=await pool.query('SELECT * FROM orders WHERE id=$1 AND user_id=$2',[orderId,userId]);if(!order.rowCount)return res.status(404).json({error:'Заказ не найден'});const items=await pool.query('SELECT product_name,unit_price,quantity,(unit_price*quantity)::numeric(12,2) AS line_total FROM order_items WHERE order_id=$1',[orderId]);res.json({order:order.rows[0],items:items.rows});}));
app.use((req,res)=>res.status(404).json({error:'Маршрут не найден'}));
app.use((error,req,res,next)=>{console.error(error);const status=error.status|| (error.code==='23503'?400:500);res.status(status).json({error:status===500?'Внутренняя ошибка сервера':error.message});});
const port=Number(process.env.PORT||3000);
const server=app.listen(port,()=>console.log(`POLKA API listening on :${port}`));
process.on('SIGTERM',()=>server.close(async()=>{await pool.end();process.exit(0);}));
