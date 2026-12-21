window.CategoryTabs = function CategoryTabs({categories,active,onChange,counts}) {
  const h=React.createElement;
  return h('div',{className:'category-tabs'},categories.map(name=>h('button',{key:name,className:active===name?'active':'',onClick:()=>onChange(name)},name,h('span',null,counts[name]||0))));
};