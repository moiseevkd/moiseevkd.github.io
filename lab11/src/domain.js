function positiveInteger(value, field='quantity') {
  const parsed=Number(value);
  if(!Number.isInteger(parsed)||parsed<1) throw Object.assign(new Error(`${field} должен быть целым числом больше нуля`),{status:400});
  return parsed;
}
function validateProductPayload(body) {
  if(!body || typeof body !== 'object' || Array.isArray(body)) throw Object.assign(new Error('Ожидается JSON-объект'),{status:400});
  const name=String(body.name||'').trim();
  const price=Number(body?.price);
  const stock=Number(body?.stock??0);
  const categoryId=Number(body?.categoryId);
  if(!name) throw Object.assign(new Error('Название товара обязательно'),{status:400});
  if(!Number.isFinite(price)||price<0) throw Object.assign(new Error('Цена должна быть числом не меньше нуля'),{status:400});
  if(!Number.isInteger(stock)||stock<0) throw Object.assign(new Error('Остаток должен быть целым неотрицательным числом'),{status:400});
  if(!Number.isInteger(categoryId)||categoryId<1) throw Object.assign(new Error('Укажите корректную категорию'),{status:400});
  return {name,description:String(body.description||''),price,stock,categoryId,imageUrl:String(body.imageUrl||'')};
}
function calculateTotal(items) {
  return items.reduce((sum,item)=>sum+Number(item.price)*positiveInteger(item.quantity),0);
}
module.exports={positiveInteger,validateProductPayload,calculateTotal};
