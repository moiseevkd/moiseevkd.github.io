(() => {
  const toast = document.getElementById('toast');
  let toastTimer;

  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('show'), 2800);
  }

  document.querySelectorAll('[data-toast]').forEach((button) => {
    button.addEventListener('click', () => showToast(button.dataset.toast));
  });

  const printButton = document.getElementById('printReport');
  if (printButton) {
    printButton.addEventListener('click', () => window.print());
  }

  const searchForm = document.getElementById('searchForm');
  const searchInput = document.getElementById('siteSearch');
  const searchableItems = [...document.querySelectorAll('.searchable')];
  if (searchForm && searchInput) {
    searchForm.addEventListener('submit', (event) => event.preventDefault());
    searchInput.addEventListener('input', () => {
      const query = searchInput.value.trim().toLocaleLowerCase('ru');
      let visible = 0;
      searchableItems.forEach((item) => {
        const match = item.textContent.toLocaleLowerCase('ru').includes(query);
        item.classList.toggle('is-hidden', Boolean(query) && !match);
        if (match) visible += 1;
      });
      if (query && visible === 0) showToast('По запросу ничего не найдено.');
    });
  }

  const monthLabel = document.getElementById('calendarMonth');
  const calendarDays = document.getElementById('calendarDays');
  if (monthLabel && calendarDays) {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const firstDay = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const offset = (firstDay.getDay() + 6) % 7;
    const monthName = new Intl.DateTimeFormat('ru-RU', { month: 'long', year: 'numeric' }).format(now);
    monthLabel.textContent = monthName.charAt(0).toLocaleUpperCase('ru') + monthName.slice(1);

    const fragment = document.createDocumentFragment();
    for (let i = 0; i < offset; i += 1) {
      const blank = document.createElement('span');
      blank.className = 'empty';
      blank.setAttribute('aria-hidden', 'true');
      fragment.appendChild(blank);
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      const cell = document.createElement('span');
      cell.textContent = String(day);
      if (day === now.getDate()) {
        cell.classList.add('today');
        cell.setAttribute('aria-current', 'date');
      }
      if ([5, 12, 19, 26].includes(day)) cell.classList.add('marked');
      fragment.appendChild(cell);
    }
    calendarDays.replaceChildren(fragment);
  }
})();
