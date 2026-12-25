// ==========================================
// ПЕРЕКУП PRO v4 — ОГРОМНЫЙ КОНТЕНТ-ПАК
// ==========================================

const DEFECT_POOLS = {
  phone: ['Разбит дисплей', 'АКБ 69%', 'Не работает FaceID/сканер', 'Хрипит верхний динамик', 'Менялся корпус', 'Выгорание матрицы', 'Не ловит сеть', 'Расшатан разъём зарядки'],
  pc: ['Высохла термопаста', 'Шумит кулер', 'Майнер в системе', 'Отвал видеочипа', 'Вздулись конденсаторы', 'Пыльный корпус', 'Битый сектор SSD', 'Перегрев VRM'],
  console: ['Шумит как турбина', 'Дрифт стиков геймпада', 'Сорваны пломбы', 'Не читает диски', 'Греется блок питания', 'Забанен онлайн'],
  moto: ['Троит карбюратор', 'Течёт вилка', 'Лысая резина', 'Растянута цепь', 'Погнут руль', 'Нет искры на холодную'],
  car_old: ['Рыжики на арках', 'Гнилые пороги', 'Троит мотор', 'Гремит подвеска', 'Хрустит 2-я передача', 'Прокуренный салон', 'Течёт радиатор'],
  car_mid: ['Задиры в цилиндрах', 'Пинается автомат', 'Сколы на капоте', 'Трещина на лобовом', 'Ошибки по электрике', 'Стучат гидрики', 'Лысая резина'],
  car_lux: ['Упала пневмоподвеска', 'Течёт масло с турбины', 'Затёртый руль и сиденья', 'Ошибки по катализаторам', 'Требуется полировка кузова', 'Прошивка кривая']
};

const RAW_ITEMS = [
  // ТЕХНИКА: Бюджет
  { type: 'tech', icon: '🎧', name: 'AirPods 2', basePrice: 6500, pool: 'phone' },
  { type: 'tech', icon: '⌚', name: 'Apple Watch SE', basePrice: 14000, pool: 'phone' },
  { type: 'tech', icon: '📱', name: 'Redmi Note 10 Pro', basePrice: 12000, pool: 'phone' },
  { type: 'tech', icon: '📱', name: 'iPhone X 64GB', basePrice: 15000, pool: 'phone' },
  { type: 'tech', icon: '🎮', name: 'Xbox One S', basePrice: 16500, pool: 'console' },
  { type: 'tech', icon: '🎮', name: 'Nintendo Switch Lite', basePrice: 14500, pool: 'console' },
  { type: 'tech', icon: '🖥️', name: 'Монитор 144Hz 24"', basePrice: 13000, pool: 'pc' },
  { type: 'tech', icon: '📹', name: 'GoPro Hero 8', basePrice: 17000, pool: 'phone' },

  // ТЕХНИКА: Средний сегмент
  { type: 'tech', icon: '📱', name: 'iPhone 11 128GB', basePrice: 24000, pool: 'phone' },
  { type: 'tech', icon: '📱', name: 'Samsung Galaxy S21', basePrice: 27000, pool: 'phone' },
  { type: 'tech', icon: '📱', name: 'Poco F5 Pro', basePrice: 29000, pool: 'phone' },
  { type: 'tech', icon: '🎮', name: 'PlayStation 4 Pro', basePrice: 28000, pool: 'console' },
  { type: 'tech', icon: '🎮', name: 'Nintendo Switch OLED', basePrice: 26000, pool: 'console' },
  { type: 'tech', icon: '💻', name: 'Ноутбук Lenovo IdeaPad', basePrice: 32000, pool: 'pc' },
  { type: 'tech', icon: '🖥️', name: 'Видеокарта RTX 3060', basePrice: 26000, pool: 'pc' },
  { type: 'tech', icon: '🥽', name: 'Oculus Quest 2', basePrice: 25000, pool: 'console' },

  // ТЕХНИКА: Топ и Флагманы
  { type: 'tech', icon: '📱', name: 'iPhone 13 Pro 256GB', basePrice: 54000, pool: 'phone' },
  { type: 'tech', icon: '📱', name: 'iPhone 14 Pro Max', basePrice: 78000, pool: 'phone' },
  { type: 'tech', icon: '📱', name: 'iPhone 15 Pro 512GB', basePrice: 98000, pool: 'phone' },
  { type: 'tech', icon: '📱', name: 'Samsung S24 Ultra', basePrice: 92000, pool: 'phone' },
  { type: 'tech', icon: '🎮', name: 'PlayStation 5 Slim', basePrice: 48000, pool: 'console' },
  { type: 'tech', icon: '🎮', name: 'Xbox Series X', basePrice: 46000, pool: 'console' },
  { type: 'tech', icon: '🕹️', name: 'Steam Deck OLED 512GB', basePrice: 56000, pool: 'console' },
  { type: 'tech', icon: '💻', name: 'MacBook Air M1', basePrice: 64000, pool: 'pc' },
  { type: 'tech', icon: '💻', name: 'MacBook Pro 14 M2 Pro', basePrice: 145000, pool: 'pc' },
  { type: 'tech', icon: '🖥️', name: 'Игровой ПК (RTX 3070)', basePrice: 85000, pool: 'pc' },
  { type: 'tech', icon: '🖥️', name: 'Монстр ПК (RTX 4090)', basePrice: 260000, pool: 'pc' },

  // МОТО И ОТЕЧЕСТВЕННЫЙ АВТОПРОМ
  { type: 'auto', icon: '🛵', name: 'Мопед Alpha 110', basePrice: 45000, pool: 'moto' },
  { type: 'auto', icon: '🏍️', name: 'Питбайк Kayo 125', basePrice: 75000, pool: 'moto' },
  { type: 'auto', icon: '🚗', name: 'ВАЗ 2106 «Шаха»', basePrice: 70000, pool: 'car_old' },
  { type: 'auto', icon: '🚗', name: 'ВАЗ 2107 «Семёрка»', basePrice: 95000, pool: 'car_old' },
  { type: 'auto', icon: '🚗', name: 'ВАЗ 2109 «Зубило»', basePrice: 110000, pool: 'car_old' },
  { type: 'auto', icon: '🚗', name: 'ВАЗ 2114 «Четырка»', basePrice: 165000, pool: 'car_old' },
  { type: 'auto', icon: '🚙', name: 'Лада Нива 4x4', basePrice: 230000, pool: 'car_old' },
  { type: 'auto', icon: '🚙', name: 'Lada Priora', basePrice: 290000, pool: 'car_old' },
  { type: 'auto', icon: '🚘', name: 'Lada Granta FL', basePrice: 520000, pool: 'car_mid' },
  { type: 'auto', icon: '🚘', name: 'Lada Vesta NG', basePrice: 890000, pool: 'car_mid' },

  // ИНОМАРКИ: Бюджет и Средний класс
  { type: 'auto', icon: '🚗', name: 'Daewoo Nexia', basePrice: 150000, pool: 'car_old' },
  { type: 'auto', icon: '🚗', name: 'Renault Logan I', basePrice: 280000, pool: 'car_old' },
  { type: 'auto', icon: '🚘', name: 'Ford Focus II', basePrice: 390000, pool: 'car_mid' },
  { type: 'auto', icon: '🚘', name: 'Mitsubishi Lancer IX', basePrice: 420000, pool: 'car_mid' },
  { type: 'auto', icon: '🚘', name: 'Hyundai Solaris', basePrice: 640000, pool: 'car_mid' },
  { type: 'auto', icon: '🚘', name: 'Kia Rio III', basePrice: 680000, pool: 'car_mid' },
  { type: 'auto', icon: '🚘', name: 'Volkswagen Polo', basePrice: 720000, pool: 'car_mid' },
  { type: 'auto', icon: '🚘', name: 'Skoda Octavia A7', basePrice: 1150000, pool: 'car_mid' },
  { type: 'auto', icon: '🚘', name: 'Toyota Camry XV50', basePrice: 1550000, pool: 'car_mid' },

  // ИНОМАРКИ: Бизнес, Спорт и Люкс
  { type: 'auto', icon: '🏎️', name: 'BMW 3 Series (E90)', basePrice: 850000, pool: 'car_lux' },
  { type: 'auto', icon: '🏎️', name: 'BMW 5 Series (F10)', basePrice: 1650000, pool: 'car_lux' },
  { type: 'auto', icon: '🏎️', name: 'Mercedes E-Class (W212)', basePrice: 1750000, pool: 'car_lux' },
  { type: 'auto', icon: '🏎️', name: 'Audi A6 C7 Quattro', basePrice: 1800000, pool: 'car_lux' },
  { type: 'auto', icon: '🚙', name: 'BMW X5 (E70)', basePrice: 1450000, pool: 'car_lux' },
  { type: 'auto', icon: '🚙', name: 'Toyota Land Cruiser 200', basePrice: 3800000, pool: 'car_lux' },
  { type: 'auto', icon: '🏁', name: 'Porsche Cayenne Turbo', basePrice: 3200000, pool: 'car_lux' },
  { type: 'auto', icon: '🏁', name: 'BMW M4 Competition', basePrice: 5800000, pool: 'car_lux' },
  { type: 'auto', icon: '🏁', name: 'Mercedes-AMG G63 Гелик', basePrice: 11500000, pool: 'car_lux' },
  { type: 'auto', icon: '🚀', name: 'Nissan GT-R R35', basePrice: 7900000, pool: 'car_lux' },
  { type: 'auto', icon: '🚀', name: 'Lamborghini Huracan', basePrice: 19500000, pool: 'car_lux' }
];

// Разворачиваем шаблоны в формат ITEMS_DB для полной совместимости с game.js
const ITEMS_DB = RAW_ITEMS.map(item => ({
  type: item.type,
  icon: item.icon,
  name: item.name,
  basePrice: item.basePrice,
  defects: DEFECT_POOLS[item.pool] || DEFECT_POOLS.car_mid
}));

// Расширенный список контейнеров (6 видов)
const BOXES_DB = [
  {
    id: 'box_garage',
    name: '📦 Коробка с Авито',
    desc: 'Непроверенный хлам из кладовки: наушники, старые телефоны или приставки.',
    price: 9000,
    style: 'box-rust',
    minBase: 5000,
    maxBase: 28000
  },
  {
    id: 'box_tech',
    name: '📱 Конфискат Электроники',
    desc: 'Опечатанный ящик со склада: айфоны, консоли, ноутбуки и видеокарты.',
    price: 38000,
    style: 'box-blue',
    minBase: 24000,
    maxBase: 100000
  },
  {
    id: 'box_rust_auto',
    name: '🏚️ Заброшенный Гараж',
    desc: 'Старые ворота со ржавым замком. Внутри мопеды, Жигули или старые иномарки.',
    price: 85000,
    style: 'box-rust',
    minBase: 45000,
    maxBase: 300000
  },
  {
    id: 'box_mid_auto',
    name: '🚢 Морской Контейнер (США/Корея)',
    desc: 'Битые или целые иномарки среднего и бизнес-класса прямо с порта.',
    price: 550000,
    style: 'box-blue',
    minBase: 380000,
    maxBase: 1850000
  },
  {
    id: 'box_cyber',
    name: '💎 VIP-Паллета Киберспорта',
    desc: 'Топовые флагманы, MacBook Pro и игровые ПК на RTX 4090.',
    price: 120000,
    style: 'box-gold',
    minBase: 80000,
    maxBase: 300000
  },
  {
    id: 'box_elite',
    name: '👑 Элитный Аукцион Дубая',
    desc: 'Спорткары, Гелики, GT-R и суперкары. Огромный риск и космический куш!',
    price: 3500000,
    style: 'box-gold',
    minBase: 2500000,
    maxBase: 20000000
  }
];

// Расширенные достижения
const ACHIEVEMENTS_DB = [
  { id: 'first_sell', title: 'Первая сделка', desc: 'Продай свой первый товар', check: s => s.soldCount >= 1 },
  { id: 'box_opener', title: 'Кладоискатель', desc: 'Открой 3 любых контейнера', check: s => (s.boxesOpened || 0) >= 3 },
  { id: 'box_king', title: 'Король аукционов', desc: 'Открой 15 контейнеров', check: s => (s.boxesOpened || 0) >= 15 },
  { id: 'trader_10', title: 'Бывалый барыга', desc: 'Продай 10 товаров', check: s => s.soldCount >= 10 },
  { id: 'trader_30', title: 'Акула рынка', desc: 'Продай 30 товаров', check: s => s.soldCount >= 30 },
  { id: 'profit_100k', title: 'Первая сотка', desc: 'Заработай 100 000 ₽ чистыми', check: s => s.totalProfit >= 100000 },
  { id: 'millionaire', title: 'Миллионер', desc: 'Накопи 1 000 000 ₽ на балансе', check: s => s.money >= 1000000 },
  { id: 'oligarch', title: 'Автомагнат', desc: 'Накопи 10 000 000 ₽ на балансе', check: s => s.money >= 10000000 },
  { id: 'rep_50', title: 'Уважаемый человек', desc: 'Набери 50 очков репутации', check: s => s.rep >= 50 }
];

// Расширенные промокоды
const PROMO_CODES = {
  'СТАРТ': { money: 25000, rep: 2, msg: 'Бонус новичка: +25 000 ₽ и +2 ⭐!' },
  'ПЕРЕКУП': { money: 60000, rep: 5, msg: 'Промокод ПЕРЕКУП: +60 000 ₽ и +5 ⭐!' },
  'ГАРАЖ': { money: 150000, rep: 10, msg: 'Промокод ГАРАЖ: +150 000 ₽ и +10 ⭐!' },
  'МАЖОР': { money: 500000, rep: 20, msg: 'Промокод МАЖОР: +500 000 ₽ и +20 ⭐!' },
  'ОБНОВА': { money: 350000, rep: 15, msg: 'В честь обновления v4: +350 000 ₽ и +15 ⭐!' },
  'КОНТЕЙНЕР': { money: 200000, rep: 8, msg: 'На вскрытие ящиков: +200 000 ₽ и +8 ⭐!' },
  'ДУБАЙ': { money: 2000000, rep: 35, msg: 'Секретный код ДУБАЙ: +2 000 000 ₽ и +35 ⭐!' }
};
