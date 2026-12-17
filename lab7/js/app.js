(() => {
  const body=document.body;
  const viewButtons=document.querySelectorAll('[data-view]');
  const mobileQuery=window.matchMedia('(max-width: 768px)');
  const menuToggle=document.getElementById('menuToggle');
  const mainNav=document.getElementById('mainNav');
  let selectedMode='auto';
  function applyView(){
    const mobile=selectedMode==='mobile'||(selectedMode==='auto'&&mobileQuery.matches);
    body.classList.toggle('view-mobile',mobile);
    body.dataset.mode=selectedMode;
    viewButtons.forEach(button=>{
      const active=button.dataset.view===selectedMode;
      button.classList.toggle('is-active',active);
      button.setAttribute('aria-pressed',String(active));
    });
  }
  viewButtons.forEach(button=>button.addEventListener('click',()=>{selectedMode=button.dataset.view;applyView();}));
  mobileQuery.addEventListener('change',applyView);applyView();
  if(menuToggle&&mainNav){
    menuToggle.addEventListener('click',()=>{
      const opened=mainNav.classList.toggle('menu-open');
      menuToggle.setAttribute('aria-expanded',String(opened));
      menuToggle.setAttribute('aria-label',opened?'Закрыть меню':'Открыть меню');
    });
    mainNav.querySelectorAll('a').forEach(link=>link.addEventListener('click',()=>{
      mainNav.classList.remove('menu-open');menuToggle.setAttribute('aria-expanded','false');menuToggle.setAttribute('aria-label','Открыть меню');
    }));
  }
  const searchForm=document.getElementById('tripSearch');
  if(searchForm){searchForm.addEventListener('submit',event=>{
    event.preventDefault();
    const destination=document.getElementById('destination').value;
    const date=document.getElementById('travelDate').value;
    const travellers=document.getElementById('travellers').value;
    document.getElementById('searchFeedback').textContent=`Подборка сформирована: ${destination}, ${date}, путешественников: ${travellers}. Показаны демонстрационные предложения.`;
    document.getElementById('destinations').scrollIntoView({behavior:'smooth'});
  });}
  const contactForm=document.getElementById('contactForm');
  const formStatus=document.getElementById('formStatus');
  if(contactForm&&formStatus){contactForm.addEventListener('submit',event=>{
    event.preventDefault();if(!contactForm.reportValidity())return;
    const name=document.getElementById('visitorName').value.trim();
    const destination=document.getElementById('contactDestination').value;
    formStatus.textContent=`Спасибо, ${name}! Заявка по направлению «${destination}» сформирована в демонстрационном режиме. Данные не отправлялись на сервер.`;
    formStatus.classList.add('is-success');
  });}
})();