INSERT INTO categories(name) VALUES
 ('Освещение'),('Посуда'),('Канцелярия'),('Аксессуары')
ON CONFLICT(name) DO NOTHING;
INSERT INTO users(full_name,email) VALUES ('Демо-покупатель','demo@polka.local')
ON CONFLICT(email) DO NOTHING;
INSERT INTO products(name,description,price,image_url,stock,category_id)
SELECT v.name,v.description,v.price,v.image_url,v.stock,c.id
FROM (VALUES
 ('Лампа Forma','Мягкий локальный свет и лаконичная форма для рабочего стола.',3490.00,'images/products/lamp.svg',12,'Освещение'),
 ('Термокружка Terra','Двойные стенки, удобная крышка и спокойный матовый цвет.',1290.00,'images/products/mug.svg',24,'Посуда'),
 ('Блокнот Daily','Плотная бумага, лаконичная обложка и 160 страниц.',690.00,'images/products/notebook.svg',30,'Канцелярия'),
 ('Рюкзак City','Компактный городской рюкзак с отделением для ноутбука.',4290.00,'images/products/backpack.svg',8,'Аксессуары'),
 ('Наушники Loop','Комфортная посадка для музыки и рабочих звонков.',5990.00,'images/products/headphones.svg',10,'Аксессуары'),
 ('Органайзер Grid','Помогает держать на столе только нужные вещи.',1590.00,'images/products/organizer.svg',18,'Канцелярия')
) AS v(name,description,price,image_url,stock,category_name)
JOIN categories c ON c.name=v.category_name
WHERE NOT EXISTS (SELECT 1 FROM products p WHERE p.name=v.name);
INSERT INTO carts(user_id) SELECT id FROM users WHERE email='demo@polka.local'
ON CONFLICT(user_id) DO NOTHING;
