(() => {
  const products=[
    {id:1,name:'Лампа Forma',category:'Освещение',price:3490,image:'images/products/lamp.svg'},
    {id:2,name:'Термокружка Terra',category:'Посуда',price:1290,image:'images/products/mug.svg'},
    {id:3,name:'Блокнот Daily',category:'Канцелярия',price:690,image:'images/products/notebook.svg'},
    {id:4,name:'Рюкзак City',category:'Аксессуары',price:4290,image:'images/products/backpack.svg'},
    {id:5,name:'Наушники Loop',category:'Аксессуары',price:5990,image:'images/products/headphones.svg'},
    {id:6,name:'Органайзер Grid',category:'Канцелярия',price:1590,image:'images/products/organizer.svg'}
  ];
  const $=s=>document.querySelector(s),money=n=>new Intl.NumberFormat('ru-RU').format(n)+' ₽';
  const storage=(()=>{try{return window.localStorage}catch{return {getItem:()=>null,setItem:()=>{}}}})();
  const read=(key,fallback)=>{try{return JSON.parse(storage.getItem(key))??fallback}catch{return fallback}};
  let cart=read('polka-pwa-cart',[]),favorites=read('polka-pwa-favorites',[]),category='Все',query='';
  const save=()=>{try{storage.setItem('polka-pwa-cart',JSON.stringify(cart));storage.setItem('polka-pwa-favorites',JSON.stringify(favorites));}catch{}};
  const toast=message=>{const t=$('#toast');t.textContent=message;t.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>t.classList.remove('show'),1800);};
  const filtered=()=>products.filter(p=>(category==='Все'||p.category===category)&&`${p.name} ${p.category}`.toLowerCase().includes(query.toLowerCase()));
  function productCard(p){const card=document.createElement('article');card.className='pwa-product';const fav=favorites.includes(p.id);card.innerHTML=`<div class="pwa-art"><img src="${p.image}" alt="${p.name}"><button class="fav-toggle ${fav?'active':''}" aria-label="Добавить в избранное">${fav?'♥':'♡'}</button></div><div class="pwa-product-info"><small>${p.category}</small><h3>${p.name}</h3><div class="pwa-product-bottom"><b>${money(p.price)}</b><button type="button">Добавить +</button></div></div>`;card.querySelector('.fav-toggle').addEventListener('click',()=>toggleFavorite(p.id));card.querySelector('.pwa-product-bottom button').addEventListener('click',()=>add(p.id));return card;}
  function renderProducts(){const grid=$('#productGrid');grid.replaceChildren();const list=filtered();if(!list.length){grid.innerHTML='<div class="pwa-empty">Ничего не найдено</div>';return;}list.forEach(p=>grid.append(productCard(p)));}
  function renderCart(){const units=cart.reduce((s,x)=>s+x.quantity,0),total=cart.reduce((s,x)=>{const p=products.find(p=>p.id===x.id);return s+(p?p.price*x.quantity:0)},0);$('#cartCount').textContent=units;$('#cartTotal').textContent=money(total);$('#checkout').disabled=!cart.length;const box=$('#cartItems');box.replaceChildren();if(!cart.length){box.innerHTML='<div class="pwa-empty">Корзина пока пустая. Добавьте первый товар из каталога.</div>';return;}cart.forEach(item=>{const p=products.find(p=>p.id===item.id);if(!p)return;const row=document.createElement('div');row.className='pwa-cart-row';row.innerHTML=`<img src="${p.image}" alt=""><div><b>${p.name}</b><small>${money(p.price)} за шт.</small><div class="pwa-cart-controls"><button class="minus" type="button">−</button><span>${item.quantity}</span><button class="plus" type="button">+</button></div></div><b>${money(p.price*item.quantity)}</b>`;row.querySelector('.minus').addEventListener('click',()=>quantity(p.id,-1));row.querySelector('.plus').addEventListener('click',()=>quantity(p.id,1));box.append(row);});}
  function renderFavorites(){const box=$('#favoriteItems');box.replaceChildren();const list=products.filter(p=>favorites.includes(p.id));$('#favoriteCount').textContent=list.length;if(!list.length){box.innerHTML='<div class="pwa-empty">Вы пока ничего не сохранили.</div>';return;}list.forEach(p=>box.append(productCard(p)));}
  function add(id){const item=cart.find(x=>x.id===id);if(item)item.quantity++;else cart.push({id,quantity:1});save();renderCart();toast('Добавлено в корзину');}
  function quantity(id,delta){const item=cart.find(x=>x.id===id);if(!item)return;item.quantity=Math.max(1,item.quantity+delta);save();renderCart();}
  function toggleFavorite(id){favorites=favorites.includes(id)?favorites.filter(x=>x!==id):[...favorites,id];save();renderProducts();renderFavorites();}
  $('#searchInput').addEventListener('input',e=>{query=e.target.value;renderProducts();});
  $('#categories').addEventListener('click',e=>{const btn=e.target.closest('button[data-category]');if(!btn)return;category=btn.dataset.category;$('#categories').querySelectorAll('button').forEach(b=>b.classList.toggle('active',b===btn));renderProducts();});
  $('#clearCart').addEventListener('click',()=>{cart=[];save();renderCart();toast('Корзина очищена');});
  const checkoutDialog=$('#checkoutDialog');
  $('#checkout').addEventListener('click',()=>{
    if(!cart.length)return;
    const total=cart.reduce((sum,item)=>{const p=products.find(p=>p.id===item.id);return sum+(p?p.price*item.quantity:0)},0);
    $('#checkoutTotal').textContent=money(total);
    checkoutDialog.showModal();
  });
  $('#closeCheckout').addEventListener('click',()=>checkoutDialog.close());
  checkoutDialog.addEventListener('click',event=>{if(event.target===checkoutDialog)checkoutDialog.close();});
  $('#checkoutForm').addEventListener('submit',event=>{
    event.preventDefault();
    if(!cart.length)return;
    const data=new FormData(event.currentTarget);
    const total=cart.reduce((sum,item)=>{const p=products.find(p=>p.id===item.id);return sum+(p?p.price*item.quantity:0)},0);
    const orders=read('polka-pwa-orders',[]);
    const order={id:Date.now(),customerName:String(data.get('customerName')||'').trim(),phone:String(data.get('phone')||'').trim(),comment:String(data.get('comment')||'').trim(),items:cart.map(item=>({...item})),total,createdAt:new Date().toISOString()};
    orders.unshift(order);
    try{storage.setItem('polka-pwa-orders',JSON.stringify(orders));}catch{}
    cart=[];save();renderCart();event.currentTarget.reset();checkoutDialog.close();
    toast(`Заказ №${String(order.id).slice(-6)} сохранён на устройстве`);
  });
  function connection(){const online=navigator.onLine;$('#connectionStatus').classList.toggle('offline',!online);$('#connectionStatus span').textContent=online?'Онлайн':'Офлайн · кэш';}
  window.addEventListener('online',connection);window.addEventListener('offline',connection);connection();
  document.querySelectorAll('.bottom-nav a').forEach(a=>a.addEventListener('click',()=>{document.querySelectorAll('.bottom-nav a').forEach(x=>x.classList.toggle('active',x===a));}));
  renderProducts();renderCart();renderFavorites();
})();