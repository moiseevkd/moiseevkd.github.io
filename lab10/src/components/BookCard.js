window.BookCard = function BookCard({book,onToggleRead,onToggleFavorite}) {
  const h=React.createElement;
  const idx=(book.id%6)+1;
  return h('article',{className:'book-card'},
    h('div',{className:`book-cover cover-${idx}`},h('strong',null,book.title),h('small',null,book.author.toUpperCase())),
    h('div',{className:'book-info'},
      h('small',null,book.genre),
      h('h3',null,book.title),
      h('p',null,`${book.pages} стр. · ${book.author}`),
      h('span',{className:'book-status'},book.status),
      h('div',{className:'book-actions'},
        h('button',{type:'button',onClick:()=>onToggleRead(book.id)},book.status==='Прочитано'?'В чтение':'Прочитано'),
        h('button',{type:'button',className:'favorite-button',onClick:()=>onToggleFavorite(book.id),'aria-label':book.favorite?'Убрать из избранного':'В избранное'},book.favorite?'♥':'♡')
      )
    )
  );
};
