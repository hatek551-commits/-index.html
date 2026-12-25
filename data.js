// База товаров (Техника, Авто, Мото, Редкие экземпляры)
const ITEMS_DB = [
  // Бюджетная техника
  { type: 'tech', icon: '🎧', name: 'AirPods Pro 2', basePrice: 16000, rare: false, defects: ['Хрипит правый наушник', 'Грязный кейс', 'Быстро садится АКБ', 'Нет амбушюр'] },
  { type: 'tech', icon: '📱', name: 'iPhone 11 128GB', basePrice: 22000, rare: false, defects: ['Разбит экран', 'АКБ 71%', 'Не работает FaceID', 'Грязный динамик'] },
  { type: 'tech', icon: '⌚', name: 'Apple Watch Series 8', basePrice: 24000, rare: false, defects: ['Царапины на стекле', 'Износ АКБ', 'Нет ремешка', 'Залипает колёсико'] },
  { type: 'tech', icon: '🎮', name: 'PlayStation 4 Pro', basePrice: 28000, rare: false, defects: ['Шумит как турбина', 'Дрифт стиков', 'Нет пломб', 'Пыль внутри'] },
  { type: 'tech', icon: '🕹️', name: 'Steam Deck 512GB', basePrice: 42000, rare: false, defects: ['Люфтит бампер', 'Потёртый корпус', 'Шумит вентилятор', 'Сбит тачпад'] },
  { type: 'tech', icon: '🎮', name: 'PlayStation 5', basePrice: 48000, rare: false, defects: ['Греется под нагрузкой', 'Дрифт DualSense', 'Царапины на панелях', 'Хрипит привод'] },
  { type: 'tech', icon: '💻', name: 'Игровой ПК (RTX 3060)', basePrice: 65000, rare: false, defects: ['Высохла термопаста', 'Шумит кулер', 'Вирусы в системе', 'Пыльный корпус'] },
  { type: 'tech', icon: '📱', name: 'iPhone 15 Pro Max', basePrice: 98000, rare: false, defects: ['Царапины на титане', 'Менялся дисплей', 'Хрипит динамик', 'Трещина сзади'] },
  { type: 'tech', icon: '💻', name: 'MacBook Pro 14 M2', basePrice: 135000, rare: false, defects: ['Залипает клавиша', 'Износ батареи', 'Вмятина на крышке', 'Грязный экран'] },
  { type: 'tech', icon: '🖥️', name: 'Топовый ПК (RTX 4090)', basePrice: 260000, rare: true, defects: ['Течёт водянка', 'Отвал драйвера', 'Пыль в радиаторе', 'Шумит блок питания'] },

  // Авто и Мото
  { type: 'auto', icon: '🛵', name: 'Питбайк Kayo 125', basePrice: 75000, rare: false, defects: ['Растянута цепь', 'Троит карбюратор', 'Гнутый руль', 'Лысая резина'] },
  { type: 'auto', icon: '🚗', name: 'ВАЗ 2107 «Семёрка»', basePrice: 95000, rare: false, defects: ['Рыжики по кузову', 'Троит карбюратор', 'Гремит подвеска', 'Грязный салон'] },
  { type: 'auto', icon: '🚗', name: 'ВАЗ 2114 «Четырка»', basePrice: 155000, rare: false, defects: ['Гнилые пороги', 'Вылетает 2-я передача', 'Стучат стойки', 'Порвано сиденье'] },
  { type: 'auto', icon: '🚙', name: 'Lada Priora', basePrice: 270000, rare: false, defects: ['Хрустит коробка', 'Битое крыло', 'Стучат гидрики', 'Прокуренный салон'] },
  { type: 'auto', icon: '🏍️', name: 'Yamaha R6', basePrice: 540000, rare: false, defects: ['Трещина на пластике', 'Нужна синхронизация', 'Износ колодок', 'Течёт вилка'] },
  { type: 'auto', icon: '🚘', name: 'Kia Rio III', basePrice: 680000, rare: false, defects: ['Задиры в цилиндрах', 'Сколы на капоте', 'Лысая резина', 'Трещина на лобовом'] },
  { type: 'auto', icon: '🚙', name: 'Toyota Camry (XV50)', basePrice: 1250000, rare: false, defects: ['Пинается АКПП', 'Крашеное крыло', 'Затёртый руль', 'Стучит рейка'] },
  { type: 'auto', icon: '🏎️', name: 'BMW 3 Series (F30)', basePrice: 1550000, rare: false, defects: ['Течёт масло', 'Пинается коробка', 'Ошибки по электрике', 'Уставшая турбина'] },
  { type: 'auto', icon: '🏁', name: 'Porsche Cayenne', basePrice: 2950000, rare: true, defects: ['Пневма упала', 'Троит V8', 'Царапины на бампере', 'Нужна химчистка'] },
  { type: 'auto', icon: '🏎️', name: 'Nissan GT-R R35', basePrice: 6500000, rare: true, defects: ['Перегрев трансмиссии', 'Скол на карбоне', 'Износ тормозов', 'Сбита прошивка'] }
];

// Виды таможенных контейнеров
const CONTAINERS_DB = [
  {
    id: 'box_start',
    name: 'Коробка «Потерянные посылки»',
    desc: 'Дешёвые гаджеты, наушники, смартфоны и приставки с таможни.',
    cost: 12000,
    type: 'tech',
    styleClass: 'green',
    badge: 'Бюджетный старт',
    onlyRare: false
  },
  {
    id: 'box_tech',
    name: 'Контейнер «Цифровой Склад»',
    desc: 'Игровые ноутбуки, консоли, айфоны и мощные сборки ПК.',
    cost: 45000,
    type: 'tech',
    styleClass: '',
    badge: 'Средний риск',
    onlyRare: false
  },
  {
    id: 'box_auto',
    name: 'Морской бокс «Штрафстоянка»',
    desc: 'От питбайков и отечественной классики до бизнес-седанов.',
    cost: 180000,
    type: 'auto',
    styleClass: 'gold',
    badge: 'Авто-лот',
    onlyRare: false
  },
  {
    id: 'box_vip',
    name: 'Спецконтейнер «Элитный Конфискат»',
    desc: 'Гарантированный редкий эксклюзив: топ-ПК, Porsche или Nissan GT-R!',
    cost: 950000,
    type: null,
    styleClass: 'red',
    badge: 'VIP Эксклюзив',
    onlyRare: true
  }
];

// Достижения
const ACHIEVEMENTS_DB = [
  { id: 'first_sale', name: 'Первая сделка', desc: 'Продать 1-й товар', check: s => s.soldCount >= 1 },
  { id: 'sales_10', name: 'Свой человек', desc: 'Продать 10 товаров', check: s => s.soldCount >= 10 },
  { id: 'profit_100k', name: 'Первая сотка', desc: 'Заработать 100 000 ₽ прибыли', check: s => s.totalProfit >= 100000 },
  { id: 'profit_1m', name: 'Миллионер', desc: 'Заработать 1 000 000 ₽ прибыли', check: s => s.totalProfit >= 1000000 },
  { id: 'box_opener', name: 'Азартный', desc: 'Вскрыть 3 контейнера', check: s => s.boxesOpened >= 3 },
  { id: 'tuner', name: 'Тюнинг-ателье', desc: 'Сделать тюнинг/апгрейд 3 раза', check: s => s.tunedCount >= 3 }
];

// Промокоды
const PROMOS_DB = {
  'СТАРТ': { money: 25000, rep: 0, msg: '+25 000 ₽ на раскрутку!' },
  'ПЕРЕКУП': { money: 75000, rep: 10, msg: '+75 000 ₽ и +10 ⭐ репутации!' },
  'ГАРАЖ': { money: 150000, rep: 25, msg: '+150 000 ₽ и +25 ⭐ репутации!' },
  'МАЖОР': { money: 500000, rep: 50, msg: '+500 000 ₽ и +50 ⭐ репутации!' }
};
