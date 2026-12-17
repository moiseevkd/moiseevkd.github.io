(() => {
  const products = [
    {id:1,name:'Лампа Forma',category:'Освещение',price:3490,desc:'Мягкий локальный свет и лаконичная форма для рабочего стола.',image:'images/products/lamp.svg',badge:'ХИТ'},
    {id:2,name:'Термокружка Terra',category:'Посуда',price:1290,desc:'Двойные стенки, удобная крышка и спокойный матовый цвет.',image:'images/products/mug.svg',badge:'НОВИНКА'},
    {id:3,name:'Блокнот Daily',category:'Канцелярия',price:690,desc:'Плотная бумага, лаконичная обложка и 160 страниц.',image:'images/products/notebook.svg',badge:''},
    {id:4,name:'Рюкзак City',category:'Аксессуары',price:4290,desc:'Компактный городской рюкзак с отделением для ноутбука.',image:'images/products/backpack.svg',badge:'ВЫБОР'},
    {id:5,name:'Наушники Loop',category:'Аксессуары',price:5990,desc:'Комфортная посадка для музыки и рабочих звонков.',image:'images/products/headphones.svg',badge:''},
    {id:6,name:'Органайзер Grid',category:'Канцелярия',price:1590,desc:'Помогает держать на столе только нужные вещи.',image:'images/products/organizer.svg',badge:''}
  ];
  const $=s=>document.querySelector(s);
  const money=n=>new Intl.NumberFormat('ru-RU').format(n)+' ₽';
  const storage=(()=>{try{return window.localStorage}catch{return {getItem:()=>null,setItem:()=>{}}}})();
  let cart=[];
  try{cart=JSON.parse(storage.getItem('polka-cart')||'[]')}catch{cart=[]}
  let activeCategory='Все';
  let query='';
  const productGrid=$('#productGrid'),cartItems=$('#cartItems'),cartCount=$('#cartCount'),cartTotal=$('#cartTotal'),headerCount=$('#headerCount');
  function save(){try{storage.setItem('polka-cart',JSON.stringify(cart))}catch{}}
  function filtered(){return products.filter(p=>(activeCategory==='Все'||p.category===activeCategory)&&`${p.name} ${p.category} ${p.desc}`.toLowerCase().includes(query.toLowerCase()))}
  function renderProducts(){
    productGrid.replaceChildren();
    const list=filtered();
    if(!list.length){const empty=document.createElement('div');empty.className='cart-empty';empty.textContent='По вашему запросу ничего не найдено.';productGrid.append(empty);return;}
    list.forEach(p=>{
      const card=document.createElement('article');card.className='product-card';
      card.innerHTML=`<div class="product-art">${p.badge?`<span class="product-badge">${p.badge}</span>`:''}<img src="${p.image}" alt="${p.name}"></div><div class="product-info"><span class="product-category">${p.category}</span><h3>${p.name}</h3><p>${p.desc}</p><div class="product-bottom"><strong class="product-price">${money(p.price)}</strong><div class="product-actions"><button type="button" class="details">Подробнее</button><button type="button" class="add">Добавить +</button></div></div></div>`;
      card.querySelector('.details').addEventListener('click',()=>openDetails(p.id));
      card.querySelector('.add').addEventListener('click',()=>addToCart(p.id));
      productGrid.append(card);
    });
  }
  function renderCart(){
    const units=cart.reduce((s,x)=>s+x.quantity,0),total=cart.reduce((s,x)=>{const p=products.find(p=>p.id===x.id);return s+(p?p.price*x.quantity:0)},0);
    cartCount.textContent=units;headerCount.textContent=units;cartTotal.textContent=money(total);$('#checkout').disabled=cart.length===0;
    cartItems.replaceChildren();
    if(!cart.length){cartItems.innerHTML='<div class="cart-empty"><span>＋</span><b>Пока пусто</b><small>Добавьте товар из каталога — он появится здесь.</small></div>';return;}
    cart.forEach(item=>{const p=products.find(p=>p.id===item.id);if(!p)return;const row=document.createElement('div');row.className='cart-item';row.innerHTML=`<img src="${p.image}" alt=""><div><h4>${p.name}</h4><span class="cart-item-price">${money(p.price*item.quantity)}</span><div class="cart-controls"><button type="button" class="minus" aria-label="Уменьшить">−</button><span>${item.quantity}</span><button type="button" class="plus" aria-label="Увеличить">+</button><button type="button" class="remove-item" aria-label="Удалить">×</button></div></div>`;
      row.querySelector('.minus').addEventListener('click',()=>changeQuantity(p.id,-1));row.querySelector('.plus').addEventListener('click',()=>changeQuantity(p.id,1));row.querySelector('.remove-item').addEventListener('click',()=>removeFromCart(p.id));cartItems.append(row);});
  }
  function addToCart(id){const existing=cart.find(x=>x.id===id);if(existing)existing.quantity+=1;else cart.push({id,quantity:1});save();renderCart();showToast('Товар добавлен в корзину');}
  function changeQuantity(id,delta){const item=cart.find(x=>x.id===id);if(!item)return;item.quantity=Math.max(1,item.quantity+delta);save();renderCart();}
  function removeFromCart(id){cart=cart.filter(x=>x.id!==id);save();renderCart();}
  function openDetails(id){const p=products.find(x=>x.id===id);if(!p)return;$('#modalContent').innerHTML=`<div class="modal-product"><img src="${p.image}" alt="${p.name}"><div><span class="eyebrow">${p.category}</span><h2 id="modalTitle">${p.name}</h2><p>${p.desc}</p><strong>${money(p.price)}</strong><button id="modalAdd" type="button">Добавить в корзину +</button></div></div>`;$('#productModal').classList.add('open');$('#productModal').setAttribute('aria-hidden','false');$('#modalAdd').addEventListener('click',()=>{addToCart(id);closeModal();});}
  function closeModal(){$('#productModal').classList.remove('open');$('#productModal').setAttribute('aria-hidden','true');}
  function showToast(text){const t=$('#toast');t.textContent=text;t.classList.add('show');window.clearTimeout(showToast.timer);showToast.timer=window.setTimeout(()=>t.classList.remove('show'),1900);}
  $('#searchInput').addEventListener('input',e=>{query=e.target.value;renderProducts();});
  $('#categoryBar').addEventListener('click',e=>{const btn=e.target.closest('button[data-category]');if(!btn)return;activeCategory=btn.dataset.category;$('#categoryBar').querySelectorAll('button').forEach(b=>b.classList.toggle('active',b===btn));renderProducts();});
  $('#clearCart').addEventListener('click',()=>{cart=[];save();renderCart();showToast('Корзина очищена');});
  $('#checkout').addEventListener('click',()=>{if(!cart.length)return;showToast('Заказ сформирован в демонстрационном режиме');cart=[];save();renderCart();});
  $('#cartShortcut').addEventListener('click',()=>$('#cartPanel').scrollIntoView({behavior:'smooth',block:'center'}));
  $('#productModal').addEventListener('click',e=>{if(e.target.hasAttribute('data-close'))closeModal();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')closeModal();});
  renderProducts();renderCart();
})();