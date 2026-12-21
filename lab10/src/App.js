(() => {
  const h = React.createElement;
  const initialBooks = [
    { id: 1, title: 'Дюна', author: 'Фрэнк Герберт', genre: 'Фантастика', pages: 704, status: 'Читаю', favorite: true },
    { id: 2, title: '1984', author: 'Джордж Оруэлл', genre: 'Классика', pages: 320, status: 'Прочитано', favorite: true },
    { id: 3, title: 'Мастер и Маргарита', author: 'Михаил Булгаков', genre: 'Классика', pages: 480, status: 'Запланировано' },
    { id: 4, title: 'Убийство в Восточном экспрессе', author: 'Агата Кристи', genre: 'Детективы', pages: 288, status: 'Читаю' },
    { id: 5, title: 'Атомные привычки', author: 'Джеймс Клир', genre: 'Саморазвитие', pages: 320, status: 'Запланировано' },
    { id: 6, title: 'От хорошего к великому', author: 'Джим Коллинз', genre: 'Бизнес', pages: 400, status: 'Прочитано' },
    { id: 7, title: 'Норвежский лес', author: 'Харуки Мураками', genre: 'Романы', pages: 384, status: 'Запланировано' },
    { id: 8, title: 'Основание', author: 'Айзек Азимов', genre: 'Фантастика', pages: 296, status: 'Читаю' }
  ];

  function App() {
    const [books, setBooks] = React.useState(() => {
      try { return JSON.parse(localStorage.getItem('booktracker-books')) || initialBooks; }
      catch { return initialBooks; }
    });
    const [active, setActive] = React.useState('library');
    const [category, setCategory] = React.useState('Все книги');
    const [query, setQuery] = React.useState('');
    const [genre, setGenre] = React.useState('Все жанры');
    const [selectedDate, setSelectedDate] = React.useState(17);
    const [modal, setModal] = React.useState(false);
    const [toast, setToast] = React.useState('');

    React.useEffect(() => {
      try { localStorage.setItem('booktracker-books', JSON.stringify(books)); } catch { /* storage может быть недоступно в приватном режиме */ }
    }, [books]);
    React.useEffect(() => {
      if (!toast) return undefined;
      const timer = window.setTimeout(() => setToast(''), 1800);
      return () => window.clearTimeout(timer);
    }, [toast]);

    const categories = ['Все книги', 'Фантастика', 'Детективы', 'Классика', 'Саморазвитие', 'Бизнес', 'Романы'];
    const counts = categories.reduce((acc, name) => {
      acc[name] = name === 'Все книги' ? books.length : books.filter(book => book.genre === name).length;
      return acc;
    }, {});
    const sectionBooks = active === 'favorites' ? books.filter(book => book.favorite) : active === 'read' ? books.filter(book => book.status === 'Прочитано') : active === 'plan' ? books.filter(book => book.status === 'Запланировано') : books;
    const filtered = sectionBooks.filter(book =>
      (category === 'Все книги' || book.genre === category) &&
      (genre === 'Все жанры' || book.genre === genre) &&
      `${book.title} ${book.author} ${book.genre}`.toLowerCase().includes(query.toLowerCase())
    );
    const heading = active === 'favorites' ? 'Избранное' : active === 'read' ? 'Прочитанные книги' : active === 'plan' ? 'План чтения' : active === 'stats' ? 'Статистика' : 'Моя библиотека';

    function toggleRead(id) {
      setBooks(previous => previous.map(book => book.id === id ? { ...book, status: book.status === 'Прочитано' ? 'Читаю' : 'Прочитано' } : book));
    }
    function toggleFavorite(id) {
      setBooks(previous => previous.map(book => book.id === id ? { ...book, favorite: !book.favorite } : book));
    }
    function addBook(event) {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      const title = String(data.get('title') || '').trim();
      const author = String(data.get('author') || '').trim();
      if (!title || !author) return;
      setBooks(previous => [{
        id: Date.now(), title, author,
        genre: String(data.get('genre')),
        pages: Number(data.get('pages')) || 1,
        status: String(data.get('status'))
      }, ...previous]);
      setCategory('Все книги');
      setQuery('');
      setModal(false);
      setToast('Книга добавлена в библиотеку');
    }

    const statCards = [
      ['Всего книг', books.length, 'В вашей библиотеке'],
      ['Прочитано', books.filter(book => book.status === 'Прочитано').length, 'Книг завершено'],
      ['Читаю сейчас', books.filter(book => book.status === 'Читаю').length, 'Активные книги'],
      ['Страниц в коллекции', books.reduce((sum, book) => sum + book.pages, 0).toLocaleString('ru-RU'), 'Общий объём']
    ];

    const stats = h('section', { className: 'stats' }, statCards.map(([label, value, note]) =>
      h('div', { className: 'stat', key: label },
        h('small', null, label), h('strong', null, value), h('span', null, note)
      )
    ));

    const library = h('section', { className: 'library-panel' },
      h('div', { className: 'panel-head' },
        h('div', null, h('h2', null, 'Моя коллекция'), h('small', null, 'Подборка книг и текущий статус чтения')),
        h('small', null, `${filtered.length} материалов`)
      ),
      h(CategoryTabs, { categories, active: category, onChange: setCategory, counts }),
      h('div', { className: 'book-grid' }, filtered.length
        ? filtered.map(book => h(BookCard, { key: book.id, book, onToggleRead: toggleRead, onToggleFavorite: toggleFavorite }))
        : h('div', { className: 'empty-results' }, 'По выбранным условиям книги не найдены.')
      )
    );

    const rightColumn = h('aside', { className: 'right-column' },
      h(Calendar, { selectedDate, onSelect: setSelectedDate, events: { 10: 'planned', 17: 'read', 22: 'planned' } }),
      h('section', { className: 'right-card' },
        h('h3', null, 'План на сегодня'),
        h('div', { className: 'reading-event' }, h('i', { className: 'event-dot' }), h('div', null, 'Дочитать главу 8', h('small', null, '«Дюна» · 25 минут'))),
        h('div', { className: 'reading-event' }, h('i', { className: 'event-dot planned' }), h('div', null, 'Сделать заметки', h('small', null, '«1984» · 10 минут')))
      )
    );

    const modalView = modal ? h('div', {
      className: 'modal open',
      onClick: event => { if (event.target === event.currentTarget) setModal(false); }
    }, h('form', { className: 'modal-card', onSubmit: addBook },
      h('button', { type: 'button', className: 'modal-close', onClick: () => setModal(false), 'aria-label': 'Закрыть' }, '×'),
      h('h2', null, 'Добавить книгу'),
      h('div', { className: 'form-grid' },
        h('div', { className: 'form-field full' }, h('label', { htmlFor: 'bookTitle' }, 'Название книги'), h('input', { id: 'bookTitle', name: 'title', required: true, placeholder: 'Например, Солярис' })),
        h('div', { className: 'form-field' }, h('label', { htmlFor: 'bookAuthor' }, 'Автор'), h('input', { id: 'bookAuthor', name: 'author', required: true, placeholder: 'Имя автора' })),
        h('div', { className: 'form-field' }, h('label', { htmlFor: 'bookGenre' }, 'Жанр'), h('select', { id: 'bookGenre', name: 'genre' }, ['Фантастика', 'Детективы', 'Классика', 'Саморазвитие', 'Бизнес', 'Романы'].map(item => h('option', { key: item, value: item }, item)))),
        h('div', { className: 'form-field' }, h('label', { htmlFor: 'bookPages' }, 'Количество страниц'), h('input', { id: 'bookPages', name: 'pages', type: 'number', min: '1', defaultValue: '250' })),
        h('div', { className: 'form-field' }, h('label', { htmlFor: 'bookStatus' }, 'Статус'), h('select', { id: 'bookStatus', name: 'status' }, ['Запланировано', 'Читаю', 'Прочитано'].map(item => h('option', { key: item, value: item }, item))))
      ),
      h('button', { className: 'form-submit', type: 'submit' }, 'Сохранить книгу')
    )) : null;

    return h('div', { className: 'app-shell' },
      h(Sidebar, { active, onSelect: setActive }),
      h('main', { className: 'main-area' },
        h('div', { className: 'topline' },
          h('div', { className: 'page-title' }, h('small', null, 'ЛИЧНОЕ ПРОСТРАНСТВО / BOOKTRACKER'), h('h1', null, heading)),
          h('div', { className: 'top-actions' },
            h(SearchBar, { query, onQueryChange: setQuery, genre, onGenreChange: setGenre }),
            h(AddBookButton, { onClick: () => setModal(true) })
          )
        ),
        stats,
        h('div', { className: 'content-grid' }, library, rightColumn)
      ),
      modalView,
      toast ? h('div', { className: 'toast show', role: 'status' }, toast) : null
    );
  }

  const mount = document.getElementById('root');
  if (window.React && window.ReactDOM && mount) ReactDOM.createRoot(mount).render(h(App));
  else if (mount) mount.innerHTML = '<div class="boot-state">Не удалось загрузить React. Проверьте подключение к CDN и обновите страницу.</div>';
})();
