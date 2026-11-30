/* ============================================================
   GOBLIN INN — BUILD D. Economy modelled on the Frogs Kitchen loop:
   stations with levels & star milestones, "Manage" one-shot upgrades,
   x2 booster, gems + perks grid, hotel chain (locations) with prestige.
   All numbers are prototype placeholders.
   ============================================================ */
window.CONFIG = {
  startCoins: 40,
  arrival: { min: 4.0, max: 6.5 },          // seconds between guests (before +guest upgrades)
  incomeWindow: 12,
  priceGrowth: 1.14, incomeGrowth: 1.11,
  starEvery: 25, starMult: 2,                // every 25 levels: ★ and x2 income
  speed: { factor: 0.9 },
  patience: 36,                             // seconds a guest waits before leaving angry
  checkInTime: 1.6, cleanTime: 2.4, cookTime: 2.2, eatTime: 3.0,
  escortSpeedBase: 2.3, workerSpeedStep: 0.18,
  baseWorkers: 1, baseHousekeepers: 1, baseQueue: 3, baseSeats: 2,
  booster: { mult: 2, duration: 600, cooldown: 900 },
  offlineCap: 4 * 3600, offlineRate: 0.5,
  gemsPerStar: 5, gemsPerUnlock: 10,
  saveKey: 'goblin-inn-d-v1',
};

window.GENERATORS = [
  { id: 'basic',    kind: 'room', name: { ru: 'Простой номер', en: 'Basic Room' },     slot: ['T', 3], unlockCost: 0,     basePay: 6,   baseTime: 5.0, basePrice: 18,   cap: 1, accent: '#E5A178', wish: 'bed' },
  { id: 'cozy',     kind: 'room', name: { ru: 'Уютный номер', en: 'Cozy Room' },       slot: ['T', 6], unlockCost: 80,    basePay: 11,  baseTime: 5.5, basePrice: 36,   cap: 1, accent: '#E78FA6', wish: 'bed' },
  { id: 'cafe',     kind: 'cafe', name: { ru: 'Кафе «Завтрак»', en: 'Breakfast Café' }, slot: ['S', 6], unlockCost: 220,   basePay: 9,   baseTime: 3.0, basePrice: 60,   cap: 2, accent: '#EDBD57', wish: 'food' },
  { id: 'family',   kind: 'room', name: { ru: 'Семейный номер', en: 'Family Room' },   slot: ['T', 9], unlockCost: 600,   basePay: 24,  baseTime: 6.5, basePrice: 140,  cap: 2, accent: '#86BFB4', wish: 'bed' },
  { id: 'garden',   kind: 'room', name: { ru: 'Садовый номер', en: 'Garden Room' },    slot: ['S', 3], unlockCost: 1500,  basePay: 42,  baseTime: 7.0, basePrice: 320,  cap: 1, accent: '#91AC70', wish: 'bed' },
  { id: 'spa',      kind: 'spa',  name: { ru: 'Горячий источник', en: 'Hot Spring Spa' }, slot: ['S', 9], unlockCost: 3600, basePay: 38, baseTime: 5.0, basePrice: 560, cap: 2, accent: '#7FC8D8', wish: 'spa' },
  { id: 'royal',    kind: 'room', name: { ru: 'Королевский люкс', en: 'Royal Suite' }, slot: ['S', 0], unlockCost: 8000,  basePay: 120, baseTime: 8.0, basePrice: 1400, cap: 1, accent: '#C98BD9', wish: 'bed' },
];

/* One-shot "Manage Hotel" upgrades, revealed in order (cheapest first), like Frogs Kitchen's Manage Eatery list */
window.MANAGE = [
  { id: 'm1',  icon: 'capy_porter',   name: { ru: 'Чем больше, тем лучше', en: 'The more the merrier' }, desc: { ru: '+1 портье', en: '+1 porter' },                 cost: 60,     effect: { workers: 1 } },
  { id: 'm2',  icon: 'gob_a', name: { ru: 'Листовки', en: 'Flyers' },                           desc: { ru: '+1 гость (чаще приходят)', en: '+1 guest' },   cost: 120,    effect: { guests: 1 } },
  { id: 'm3',  icon: 'capy_porter_walk',     name: { ru: 'Ролики', en: 'Rocket Skates' },                       desc: { ru: 'Скорость персонала', en: 'Worker speed' },     cost: 220,    effect: { speed: 1 } },
  { id: 'm4',  icon: 'sofa2',   name: { ru: 'Мягкий лаунж', en: 'Comfy lounge' },                 desc: { ru: '+1 диван в зале ожидания', en: '+1 lounge seat' }, cost: 350,  effect: { seats: 1 } },
  { id: 'm5',  icon: 'bed1',   name: { ru: 'Свежее бельё', en: 'Fresh linen' },                 desc: { ru: 'x3 цена: Простой номер', en: 'x3 price: Basic Room' }, cost: 520, effect: { price: 'basic' } },
  { id: 'm6',  icon: 'capy_house',    name: { ru: 'Помощь нужна', en: 'Help Wanted' },                  desc: { ru: '+1 горничная', en: '+1 housekeeper' },          cost: 800,    effect: { housekeepers: 1 } },
  { id: 'm7',  icon: 'desk',   name: { ru: 'Быстрый чек-ин', en: 'Express check-in' },           desc: { ru: 'Ресепшен работает быстрее', en: 'Faster check-in' }, cost: 1200, effect: { checkin: 1 } },
  { id: 'm8',  icon: 'cafe_counter', name: { ru: 'Турбо-кухня', en: 'Supercharged' },            desc: { ru: 'Быстрее: Кафе', en: 'Quicker: Café' },          cost: 1800,   effect: { quick: 'cafe' } },
  { id: 'm9',  icon: 'gob_d',   name: { ru: 'Реклама на ТВ', en: 'TV Ad' },                       desc: { ru: '+1 гость', en: '+1 guest' },                   cost: 2600,   effect: { guests: 1 } },
  { id: 'm10', icon: 'capy_porter',   name: { ru: 'Подмена', en: 'Subbing In' },                         desc: { ru: '+1 портье', en: '+1 porter' },                 cost: 3800,   effect: { workers: 1 } },
  { id: 'm11', icon: 'bed2',   name: { ru: 'Пуховые одеяла', en: 'Down duvets' },                desc: { ru: 'x3 цена: Уютный номер', en: 'x3 price: Cozy Room' }, cost: 5500, effect: { price: 'cozy' } },
  { id: 'm12', icon: 'capy_porter_walk',     name: { ru: 'Экзоскелет', en: 'Exoskeleton' },                    desc: { ru: 'Скорость персонала', en: 'Worker speed' },     cost: 8000,   effect: { speed: 1 } },
  { id: 'm13', icon: 'sofa2',   name: { ru: 'Второй диван', en: 'Second sofa' },                   desc: { ru: '+1 диван', en: '+1 lounge seat' },             cost: 11000,  effect: { seats: 1 } },
  { id: 'm14', icon: 'bed3',   name: { ru: 'Семейный уют', en: 'Family comfort' },               desc: { ru: 'x3 цена: Семейный', en: 'x3 price: Family' },  cost: 16000,  effect: { price: 'family' } },
  { id: 'm15', icon: 'capy_spa',      name: { ru: 'Быстрые руки', en: 'Quick hands' },                  desc: { ru: 'Быстрее: Спа', en: 'Quicker: Spa' },            cost: 24000,  effect: { quick: 'spa' } },
  { id: 'm16', icon: 'gob_c',  name: { ru: 'Местная достопримечательность', en: 'Local attraction' }, desc: { ru: '+1 гость', en: '+1 guest' },             cost: 36000,  effect: { guests: 1 } },
];

/* Perks bought with gems (3x3 grid, each row unlocks after the previous one) */
window.PERKS = [
  { id: 'p1', name: { ru: 'Чаевые', en: 'Tips' },             desc: { ru: '10% шанс чаевых x2', en: '10% chance of double tip' }, cost: 20, effect: { tip: 0.1 } },
  { id: 'p2', name: { ru: 'Довольные гости', en: 'Happy guests' }, desc: { ru: '+20% доход', en: '+20% income' },              cost: 40, effect: { income: 0.2 } },
  { id: 'p3', name: { ru: 'Ночная смена', en: 'Night shift' },   desc: { ru: 'x1.5 оффлайн-доход', en: 'x1.5 offline income' }, cost: 40, effect: { offline: 0.5 } },
  { id: 'p4', name: { ru: 'Терпение', en: 'Patience' },          desc: { ru: 'Гости ждут на 30% дольше', en: 'Guests wait 30% longer' }, cost: 60, effect: { patience: 0.3 } },
  { id: 'p5', name: { ru: 'Лёгкий шаг', en: 'Light feet' },      desc: { ru: '+15% скорость персонала', en: '+15% worker speed' }, cost: 80, effect: { speedPct: 0.15 } },
  { id: 'p6', name: { ru: 'Сарафанное радио', en: 'Word of mouth' }, desc: { ru: '+1 гость', en: '+1 guest' },                  cost: 100, effect: { guests: 1 } },
  { id: 'p7', name: { ru: 'Золотые ключи', en: 'Golden keys' },  desc: { ru: '+30% доход', en: '+30% income' },                cost: 150, effect: { income: 0.3 } },
  { id: 'p8', name: { ru: 'Долгий бустер', en: 'Long booster' }, desc: { ru: 'Бустер x2 длится 20 мин', en: 'x2 booster lasts 20 min' }, cost: 150, effect: { booster: 1 } },
  { id: 'p9', name: { ru: 'Большие чаевые', en: 'Big tips' },     desc: { ru: '25% шанс чаевых x2', en: '25% chance of double tip' }, cost: 220, effect: { tip: 0.15 } },
];

/* Hotel chain. Finishing a hotel (all stations ≥ 25) lets you move on: permanent income multiplier, fresh economy. */
window.LOCATIONS = [
  { id: 'inn',     name: { ru: 'Golden Inn', en: 'Golden Inn' },           mult: 1,  sky: '#9fbd7a' },
  { id: 'lake',    name: { ru: 'Озёрная лоджия', en: 'Lakeside Lodge' },   mult: 2,  sky: '#8fbbc0' },
  { id: 'ryokan',  name: { ru: 'Горный рёкан', en: 'Mountain Ryokan' },    mult: 4,  sky: '#c7a5b8' },
  { id: 'sky',     name: { ru: 'Небесный дворец', en: 'Sky Palace' },      mult: 8,  sky: '#f0c27b' },
];

window.COSTUMES = [
  { id: 'none',    name: { ru: 'Обычная форма', en: 'Plain uniform' }, cost: 0,   income: 0,   hue: 0 },
  { id: 'chocolat', name: { ru: 'Шоколатье', en: 'Chocolatiers' },     cost: 60,  income: 0.5, hue: -25 },
  { id: 'cosmic',  name: { ru: 'Космо-кон', en: 'Cosmic Con' },         cost: 180, income: 1.5, hue: 140 },
];

window.GUEST_SKINS = { goblin: ['gob_a', 'gob_b', 'gob_c', 'gob_d', 'gob_e', 'gob_f'], capy: ['gob_a', 'gob_b', 'gob_c', 'gob_d', 'gob_e', 'gob_f'] };
window.STAFF_SPRITES = { reception: 'capy_reception', porter: 'capy_porter', house: 'capy_house', chef: 'capy_chef', spa: 'capy_spa', manager: 'capy_manager' };

window.STRINGS = {
  ru: {
    perSec: '/сек', level: 'Ур.', upgrade: 'Улучшить', manage: 'Сервисы', rooms: 'Отель', hotels: 'Статистика', perksTab: 'Улучшения', booster: 'x2', boosterOn: 'x2 активен', boosterCd: 'через', max: 'МАКС',
    build: 'Построить', locked: 'Закрыто', perGuest: 'за гостя', time: 'время', queue: 'очередь', waiting: 'ждут', lost: 'ушли', served: 'обслужено',
    manageTitle: 'Управление отелем', perksTitle: 'Перки', locationsTitle: 'Сеть отелей', costumesTitle: 'Форма персонала', settings: 'Настройки', reset: 'Сбросить прогресс',
    welcomeBack: 'С возвращением!', offlineEarned: 'Пока вас не было, отель заработал', collect: 'Забрать', nextHotel: 'Переехать в следующий отель', nextHotelDesc: 'Доход ×2 навсегда. Уровни и монеты обнулятся, перки и самоцветы останутся.',
    needAll: 'Все станции до 25 ур.', bought: 'Куплено', equip: 'Надеть', equipped: 'Надето', stars: 'звёзд', toStar: 'до ★', income: 'доход', lang: 'Язык', dev: 'Dev-панель',
    hint1: 'Первый гость идёт к стойке — ресепшен и портье всё сделают сами', hint2: 'Монетки! Нажми на номер и улучши его', hint3: 'Открой «Сервисы» внизу — там апгрейды персонала', hint4: 'Новая станция! Следи за очередью у стойки',
    guestLeft: 'гость ушёл', tips: 'чаевые!',
  },
  en: {
    perSec: '/sec', level: 'Lv.', upgrade: 'Upgrade', manage: 'Services', rooms: 'Hotel', hotels: 'Statistics', perksTab: 'Upgrades', booster: 'x2', boosterOn: 'x2 active', boosterCd: 'in', max: 'MAX',
    build: 'Build', locked: 'Locked', perGuest: 'per guest', time: 'time', queue: 'queue', waiting: 'waiting', lost: 'left', served: 'served',
    manageTitle: 'Manage Hotel', perksTitle: 'Perks', locationsTitle: 'Hotel chain', costumesTitle: 'Staff uniforms', settings: 'Settings', reset: 'Reset progress',
    welcomeBack: 'Welcome back!', offlineEarned: 'While you were away the hotel earned', collect: 'Collect', nextHotel: 'Move to the next hotel', nextHotelDesc: 'Income ×2 forever. Levels and coins reset, perks and gems stay.',
    needAll: 'All stations to lv. 25', bought: 'Owned', equip: 'Equip', equipped: 'Equipped', stars: 'stars', toStar: 'to ★', income: 'income', lang: 'Language', dev: 'Dev panel',
    hint1: 'First guest walks to the desk — reception and porters handle it', hint2: 'Coins! Tap a room to upgrade it', hint3: 'Open "Services" below — staff upgrades live there', hint4: 'New station! Watch the queue at the desk',
    guestLeft: 'guest left', tips: 'tips!',
  }
};
