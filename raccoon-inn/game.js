/* Raccoon Inn — mobile idle hotel prototype on Frogs Kitchen balance (W1_L7 formulas).
   Locations chain, goal "all services to Lv N", order-free hotel upgrades, tips, gem upgrades grid,
   Leap-style boost center, daily login, hats, trials, HOT wave, rich room interactions. */
(() => {
'use strict';
const W = 540, HUD_H = 136, BOT_H = 84; let H = 960;
const RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const B = window.BALANCE;
const SAVE_KEY = 'raccoon-inn-v3';

// ---------- balance helpers (mirror xlsx) ----------
const SERVICES = [
  { name: 'Койка', emoji: '🛏', use: 'sleep', work: '🧹' }, { name: 'Завтрак', emoji: '🥐', use: 'eat', work: '🍳' }, { name: 'Стандарт', emoji: '🛌', use: 'sleep', work: '🧹' }, { name: 'Спа', emoji: '♨️', use: 'soak', work: '🧖' }, { name: 'Тренажёрка', emoji: '🏋️', use: 'gym', work: '🔧' },
  { name: 'Бассейн', emoji: '🏊', use: 'swim', work: '🧽' }, { name: 'Ресторан', emoji: '🍽', use: 'dine', work: '👨‍🍳' }, { name: 'Кинозал', emoji: '🎬', use: 'movie', work: '🎥' }, { name: 'Люкс', emoji: '👑', use: 'sleep', work: '🧹' }, { name: 'Пентхаус', emoji: '🌴', use: 'chill', work: '🍹' }];
const BASE_TIME = i => 5 * (i + 1);
const WT_LV = [1, 10, 50, 100];
const MILESTONES = [10, 25, 50, 75, 100, 150, 200, 250];
function tierOf(p, L) { const rs = B.props[p]; let t = rs[0]; for (const r of rs) if (L >= r.lv) t = r; return t; }
function priceNext(p, L) { if (L === 0) return B.props[p][0].price || B.props[p][0].pb * Math.exp(B.props[p][0].pe); const t = tierOf(p, L + 1); return t.f ? t.pb * Math.exp(t.pe * (L + 1)) : t.price; }
function incomeAt(p, L) { if (L <= 0) return 0; const t = tierOf(p, L); return t.f ? t.ib * Math.exp(t.ie * L) : t.income; }
function worktopsAt(L) { let n = 0; for (const v of WT_LV) if (L >= v) n++; return n; }
function nextMilestone(L) { for (const m of MILESTONES) if (L < m) return m; return null; }
function prevMilestone(L) { let r = 1; for (const m of MILESTONES) if (L >= m) r = m; return r; }
const SUFFIX = ['', 'a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l', 'm', 'n'];
function fmt(v) { if (!isFinite(v)) return '∞'; if (v < 1000) return v < 10 ? (Math.round(v * 10) / 10).toString().replace(/\.0$/, '') : Math.floor(v).toString(); let i = 0; while (v >= 1000 && i < SUFFIX.length - 1) { v /= 1000; i++; } return (v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2)) + SUFFIX[i]; }
function fmtTime(sec) { sec = Math.max(0, Math.floor(sec)); const h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60, s = sec % 60; return h > 0 ? `${h}ч ${m}м` : m > 0 ? `${m}м ${s.toString().padStart(2, '0')}с` : `${s}с`; }
function luGemCost(price) { return Math.max(1, Math.min(100, Math.round(5.9 * Math.log10(Math.max(10, price)) / 2))); }

// ---------- locations ----------
const THEMES = {
  motel: { wall: '#e8d9c3', wallTrim: '#c9b48c', lobby: '#e3d7c3', lobbyD: '#d8cab2', corridor: '#cdb48f', rooms: '#dcc9a3', roomsD: '#d4bf97', carpet: '#8c6b3f', carpet2: '#a37d4a', window: '#bcd4e6' },
  hostel: { wall: '#eee3d0', wallTrim: '#d2bd98', lobby: '#eae1d2', lobbyD: '#dfd4c2', corridor: '#d9c39a', rooms: '#e4cfa9', roomsD: '#dcc59b', carpet: '#4a7f8c', carpet2: '#5f98a5', window: '#c9d8e8' },
  guest: { wall: '#f1e6da', wallTrim: '#d9c4a6', lobby: '#ece4d8', lobbyD: '#e0d6c8', corridor: '#d9c39a', rooms: '#e7cfa6', roomsD: '#e0c498', carpet: '#6f8f4e', carpet2: '#86a862', window: '#cfe0ea' },
  city: { wall: '#efe6d2', wallTrim: '#d7c6a2', lobby: '#e9e3d9', lobbyD: '#ded7cc', corridor: '#d9c39a', rooms: '#e7cfa6', roomsD: '#e0c498', carpet: '#c4452e', carpet2: '#d95a40', window: '#c9d8e8' },
  resort: { wall: '#eef3ec', wallTrim: '#bfd8cf', lobby: '#f1efe2', lobbyD: '#e6e3d2', corridor: '#e3d2ad', rooms: '#f0dfb8', roomsD: '#e8d4a8', carpet: '#3fa0b5', carpet2: '#5cbccf', window: '#b8e2ef' },
  grand: { wall: '#f3ead9', wallTrim: '#d4b676', lobby: '#ece6dc', lobbyD: '#e0d9cd', corridor: '#d8c094', rooms: '#e7cfa6', roomsD: '#e0c498', carpet: '#9b2d4a', carpet2: '#b7405f', window: '#cdd9ea' },
  tower: { wall: '#e4e8ee', wallTrim: '#a9b4c4', lobby: '#e6e8ea', lobbyD: '#d9dcdf', corridor: '#c7c3bb', rooms: '#dcd6cc', roomsD: '#d2cbc0', carpet: '#2f3a4a', carpet2: '#44516a', window: '#a9d4f5' },
};
const LOCS = [
  { name: 'Придорожный мотель', emoji: '🛖', n: 1, goal: 25, theme: 'motel', gems: 10, luExplicit: [{ t: 'ExtraCustomer', p1: null, v: 1, price: 25 }, { t: 'PropSpeed', p1: 'L7_Prop1', v: 2, price: 50 }, { t: 'PropIncome', p1: 'L7_Prop1', v: 2, price: 100 }] },
  { name: 'Хостел «Енотик»', emoji: '🏠', n: 2, goal: 40, theme: 'hostel', gems: 15, luCount: 6 },
  { name: 'Гостевой дом', emoji: '🏡', n: 4, goal: 50, theme: 'guest', gems: 20, luCount: 12 },
  { name: 'Городской отель', emoji: '🏨', n: 6, goal: 60, theme: 'city', gems: 25, luCount: 24 },
  { name: 'Курорт у моря', emoji: '🏖', n: 8, goal: 75, theme: 'resort', gems: 30, luCount: 40 },
  { name: 'Гранд-отель', emoji: '🏰', n: 10, goal: 75, theme: 'grand', gems: 40, luCount: 116 },
  { name: 'Небоскрёб «Енот-Тауэр»', emoji: '🏙', n: 10, goal: 100, theme: 'tower', gems: 50, luCount: 116 },
];
function pidOf(u) { return u.p1 && u.p1.startsWith('L7_Prop') ? parseInt(u.p1.slice(7)) - 1 : -1; }
const LU_NAMES = { ExtraCustomer: ['Листовки', 'Реклама на ТВ', 'Сарафанное радио', 'Блогер-енот', 'Фестиваль', 'Чартер гостей'], ExtraWorkerW: ['Объявление «Нужен портье»', 'Стажёр-портье', 'Опытный портье', 'Старший портье', 'Швейцар', 'Консьерж'], ExtraWorker: ['Объявление «Нужна горничная»', 'Горничная-стажёр', 'Опытная горничная', 'Старшая горничная', 'Бригада уборки', 'Клининг-робот'], PropSpeed: ['Быстрые руки', 'Новый инвентарь', 'Автоматизация', 'ИИ-помощник', 'Робот-уборщик', 'Телепорт белья', 'Квантовая уборка'], PropIncome: ['Свежее бельё', 'Местные продукты', 'Эксклюзивный импорт', 'VIP-сервис', 'Премиум-бренд', 'Мишленовский уровень', 'Легендарный статус'], WorkerSpeedBonus: ['Роликовые коньки', 'Экзоскелет', 'Реактивный ранец', 'Самокат', 'Гравицапа', 'Портал'], AllPropIncome: ['Гранд-реновация'] };
function buildLU(loc) {
  let out = loc.luExplicit ? loc.luExplicit.slice() : [];
  if (!loc.luExplicit) for (const u of B.lu) { const pid = pidOf(u); if (pid >= loc.n) continue; if (u.t === 'ExtraWorker' && u.p1 !== 'Waiter' && loc.n < 2) continue; out.push(u); if (out.length >= loc.luCount) break; }
  const cnt = {}; return out.map((u, i) => { const key = u.t === 'ExtraWorker' && u.p1 === 'Waiter' ? 'ExtraWorkerW' : u.t; const k = cnt[key] = (cnt[key] || 0) + 1; const names = LU_NAMES[key]; return Object.assign({ id: i, title: names[Math.min(names.length - 1, k - 1)] }, u); });
}
LOCS.forEach(l => { l.lu = buildLU(l); });
const HATS = [
  { id: 'cap', name: 'Кепка курьера', emoji: '🧢', rar: 'Обычная', bonus: 0.10 }, { id: 'straw', name: 'Соломенная шляпа', emoji: '👒', rar: 'Обычная', bonus: 0.10 },
  { id: 'beanie', name: 'Шапка-бини', emoji: '🎿', rar: 'Необычная', bonus: 0.20 }, { id: 'sharp', name: 'Шляпа стрелка', emoji: '🤠', rar: 'Необычная', bonus: 0.20 },
  { id: 'chef', name: 'Колпак шефа', emoji: '👨‍🍳', rar: 'Редкая', bonus: 0.35 }, { id: 'top', name: 'Цилиндр', emoji: '🎩', rar: 'Редкая', bonus: 0.35 },
  { id: 'crown', name: 'Корона', emoji: '👑', rar: 'Эпическая', bonus: 0.60 }, { id: 'wizard', name: 'Колпак мага', emoji: '🧙', rar: 'Эпическая', bonus: 0.60 }];
const QUESTS = [
  { id: 'lu', text: 'Купить апгрейды отеля', target: 15, reward: 3, icon: '🏨' }, { id: 'lv', text: 'Прокачать уровни сервисов', target: 200, reward: 3, icon: '⬆️' },
  { id: 'open', text: 'Открыть новые сервисы', target: 3, reward: 2, icon: '✨' }, { id: 'served', text: 'Обслужить гостей', target: 100, reward: 2, icon: '🦝' },
  { id: 'ads', text: 'Посмотреть рекламу', target: 3, reward: 2, icon: '▶️' }, { id: 'loc', text: 'Завершить локацию', target: 1, reward: 5, icon: '🏁' }];
const CHESTS = [{ need: 10, gems: 20 }, { need: 30, gems: 60 }, { need: 70, gems: 150, hat: true }];
const BANK_CAP = 410;
// permanent gem upgrades (grid from the video)
const GUPS = [
  { id: 'tipChance', icon: '🪙', name: 'Шанс чаевых', desc: lv => `${12 + 2 * lv}% → ${14 + 2 * lv}%` },
  { id: 'gemAd', icon: '💎', name: 'Шанс гем-рекламы', desc: lv => `${11 + lv}% → ${12 + lv}%` },
  { id: 'boostMult', icon: '⚡', name: 'Сила буста', desc: lv => `×${(2 + 0.2 * lv).toFixed(1)} → ×${(2.2 + 0.2 * lv).toFixed(1)}` },
  { id: 'offInc', icon: '🌙', name: 'Офлайн-доход', desc: lv => `×${(1.15 ** lv).toFixed(2)} → ×${(1.15 ** (lv + 1)).toFixed(2)}` },
  { id: 'tipMult', icon: '💛', name: 'Размер чаевых', desc: lv => `×${(1.05 ** lv).toFixed(2)} → ×${(1.05 ** (lv + 1)).toFixed(2)}` },
  { id: 'offDur', icon: '⏰', name: 'Офлайн-длительность', desc: lv => `${(2 * 1.2 ** lv).toFixed(1)}ч → ${(2 * 1.2 ** (lv + 1)).toFixed(1)}ч` },
  { id: 'boostDur', icon: '⏱', name: 'Длительность буста', desc: lv => `${Math.round(10 * 1.2 ** lv)}м → ${Math.round(10 * 1.2 ** (lv + 1))}м` },
  { id: 'move', icon: '👟', name: 'Скорость гостей', desc: lv => `×${(1.05 ** lv).toFixed(2)} → ×${(1.05 ** (lv + 1)).toFixed(2)}` },
  { id: 'adCoins', icon: '📺', name: 'FREE-монеты', desc: lv => `×${(1.1 ** lv).toFixed(1)} → ×${(1.1 ** (lv + 1)).toFixed(1)}` }];
const GUP_MAX = 5, gupCost = lv => 20 * Math.pow(2, lv);
const DAILY = [{ gems: 10 }, { gems: 20 }, { gems: 30 }, { hat: true }, { gems: 50 }, { gems: 60 }, { hat: true, gems: 100 }];

// ---------- state ----------
const S = {
  loc: 0, coins: 1, gems: 0, bank: 0, lv: Array(10).fill(0), mult: Array(10).fill(1), speed: Array(10).fill(1),
  luBought: [], seats: 1, bells: 1, keepers: 0, walkBell: 1, walkKeep: 1, boostUntil: 0, tokenUntil: 0, tokenMult: 1, hotUntil: 0, hotNext: 0, freeNext: 0, gemAdUntil: 0, gemAdNext: 0,
  earned: 0, locEarned: 0, hats: {}, tokens: 0, q: {}, chests: [], starter: false, ads: 0, gup: {}, daily: { last: '', day: 0, claimed: true }, locDone: [],
  tut: { buy: false, hotel: false, lv10: false }, last: Date.now()
};
S.lv[0] = 1;
function save() { try { S.last = Date.now(); localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) {} }
function load() { try { const j = JSON.parse(localStorage.getItem(SAVE_KEY)); if (j && j.lv) { Object.assign(S, j); S.tut = Object.assign({ buy: false, hotel: false, lv10: false }, j.tut || {}); S.gup = j.gup || {}; S.daily = j.daily || { last: '', day: 0, claimed: true }; S.luBought = j.luBought || []; S.locDone = j.locDone || []; } } catch (e) {} }
const LOC = () => LOCS[S.loc];
const gup = id => S.gup[id] || 0;
const boostActive = () => Date.now() < S.boostUntil, tokenActive = () => Date.now() < S.tokenUntil, hot = () => Date.now() < S.hotUntil;
const boostMult = () => 2 + 0.2 * gup('boostMult');
function boosterMult() { return Math.max(boostActive() ? boostMult() : 1, tokenActive() ? S.tokenMult : 1); }
function hatBonus() { let b = 0; for (const id in S.hats) { const h = HATS.find(x => x.id === id); if (h) b += h.bonus * (1 + 0.25 * (S.hats[id] - 1)); } return b; }
function baseMult() { return 1 + hatBonus() + (S.starter ? 0.5 : 0); }
function globalMult() { return baseMult() * boosterMult() * (hot() ? 1.5 : 1); }
function serveTime(p) { return BASE_TIME(p) / S.speed[p]; }
function incomeRateTheory() { let r = 0; for (let p = 0; p < LOC().n; p++) if (S.lv[p] > 0) r += worktopsAt(S.lv[p]) * incomeAt(p, S.lv[p]) * S.mult[p] / serveTime(p); return r * globalMult(); }
function locProgress() { const n = LOC().n, g = LOC().goal; let s = 0; for (let p = 0; p < n; p++) s += Math.min(g, S.lv[p]) / g; return s / n; }
function luLeft() { return LOC().lu.filter(u => !S.luBought.includes(u.id)); }

// ---------- assets ----------
const IMG = {}; const ASSET_NAMES = ['guest1', 'guest2', 'guest3', 'guest4', 'staff1', 'staff2', 'staff3', 'staff4', ...Array.from({ length: 10 }, (_, i) => 'room' + (i + 1)), 'prop1', 'prop2', 'prop3', 'prop4', 'prop5'];
let loaded = 0; for (const n of ASSET_NAMES) { const im = new Image(); im.onload = im.onerror = () => loaded++; im.src = 'assets/' + n + '.webp'; IMG[n] = im; }

// ---------- layout ----------
const LOBBY_FLOOR_Y = 70, CORRIDOR_Y = 322, ROOMS_Y = 380;
const DOOR = { x: 478, y: 62 }, DESK = { x: 96, y: 128 }, RACK = { x: 270, y: 346 };
const SOFA_COLS = [478, 374, 270, 166, 62], SOFA_ROWS = [222, 296];
const SOFAS = []; for (const y of SOFA_ROWS) for (const x of SOFA_COLS) SOFAS.push({ x, y });
const SEATS = []; SOFAS.forEach((s, i) => { SEATS.push({ x: s.x - 19, y: s.y - 4, sofa: i, occ: null }); SEATS.push({ x: s.x + 19, y: s.y - 4, sofa: i, occ: null }); });
const COL_X = [8, 184, 360], BLOCK_W = 164, ROW_H = 230, TILE = 60, AISLES = [178, 354];
let BLOCKS = [], SCENE_H = 1000;
function buildBlocks() {
  BLOCKS = []; const n = LOC().n;
  for (let p = 0; p < n; p++) {
    const row = Math.floor(p / 3), col = p % 3, inRow = Math.min(3, n - row * 3);
    const x = inRow === 1 ? COL_X[1] : inRow === 2 ? (col === 0 ? COL_X[2] : COL_X[0]) : COL_X[2 - col], y = ROOMS_Y + 8 + row * ROW_H, tiles = [];
    for (let k = 0; k < 4; k++) tiles.push({ x: x + 20 + (k % 2) * (TILE + 4), y: y + 27 + Math.floor(k / 2) * (TILE + 4), busy: false, ready: 0 });
    BLOCKS.push({ p, x, y, tiles, btn: { x: x + 8, y: y + 178, w: BLOCK_W - 16, h: 36 }, pop: 0, shakeT: 0 });
  }
  SCENE_H = ROOMS_Y + 8 + Math.ceil(n / 3) * ROW_H + 40;
}
const KEEPER_HOME = i => ({ x: 44 + (i % 5) * 40, y: 358 + Math.floor(i / 5) * 16 });
const BELL_HOME = i => ({ x: 496 - (i % 5) * 40, y: 358 + Math.floor(i / 5) * 16 });
const WALK = 190;

// ---------- juice ----------
const tweens = [], particles = [], floats = [], flyCoins = [], bubbles = [];
const ease = { outBack: t => { const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }, outCubic: t => 1 - Math.pow(1 - t, 3), inQuad: t => t * t, outElastic: t => t === 0 ? 0 : t === 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (2 * Math.PI / 3)) + 1 };
function tween(obj, key, to, dur, fn = ease.outCubic) { tweens.push({ obj, key, from: obj[key], to, dur, t: 0, fn }); }
let trauma = 0, shakeT = 0, doorT = 0, bellDing = 0;
function addTrauma(a) { if (RM) return; trauma = Math.min(1, trauma + a); }
function burst(x, y, n, o = {}) { if (RM) n = Math.ceil(n / 3); for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, sp = (o.speed || 120) * (0.5 + Math.random()); particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (o.up || 80), life: 0, max: o.life || 0.7, color: o.colors ? o.colors[i % o.colors.length] : '#f5c542', r: o.r || 4, g: o.g == null ? 420 : o.g, shape: o.shape || 'circle', rot: Math.random() * 6 }); } }
function puff(x, y, text, color) { particles.push({ x, y, vx: (Math.random() - .5) * 16, vy: -24, life: 0, max: 1.1, color, r: 3, g: -8, shape: 'txt', txt: text }); }
function floatText(x, y, text, color = '#5a4634', size = 15) { floats.push({ x, y, text, color, size, t: 0, dur: 1.0 }); }
function emoteBubble(x, y, emoji, dur = 1.1) { bubbles.push({ x, y, emoji, t: 0, dur }); }
function coinFly(x, y, n, amount) { n = RM ? 1 : Math.min(8, n); for (let i = 0; i < n; i++) { const sx = x + (Math.random() - 0.5) * 30, sy = y + (Math.random() - 0.5) * 20; flyCoins.push({ x: sx, y: sy - cam.y + HUD_H, sx, sy: sy - cam.y + HUD_H, t: -i * 0.045, dur: 0.55, amount: i === n - 1 ? amount : 0, vx: (Math.random() - 0.5) * 160, vy: -120 - Math.random() * 100 }); } }
let hudCoinPulse = 0, hudCoinShown = 0, hudGemPulse = 0;
function screenConfetti(n = 30) { burst(W / 2, 300 + cam.y, n, { colors: ['#f5c542', '#8fd35a', '#f2a58f', '#5ab7f0', '#fff'], speed: 220, up: 180, life: 1.1, r: 5, shape: 'rect' }); addTrauma(0.35); }

// ---------- actors ----------
const guests = [], bells = [], keepers = [];
const rack = { hooks: Array(6).fill(null) };
const kitchenQ = []; let guestId = 0, doorQueue = [];
function mkActor(type, sprite, x, y) { return { type, sprite, x, y, path: [], speed: WALK, state: 'idle', t: 0, facing: 1, bob: Math.random() * 6, sc: 1, sq: 1, id: ++guestId, wait: 0, carry: null, ph: Math.random() * 6 }; }
function freeSeat() { for (let i = 0; i < S.seats && i < SEATS.length; i++) if (!SEATS[i].occ) return SEATS[i]; return null; }
function unlockedProps() { const a = []; for (let p = 0; p < LOC().n; p++) if (S.lv[p] > 0) a.push(p); return a; }
function spawnGuest() { const g = mkActor('guest', 'guest' + (1 + Math.floor(Math.random() * 4)), DOOR.x, DOOR.y + 10); g.sc = 0.4; tween(g, 'sc', 1, 0.32, ease.outBack); const u = unlockedProps(); g.want = u[Math.floor(Math.random() * u.length)]; g.state = 'entering'; g.seat = null; g.taken = false; g.speed = WALK * Math.pow(1.05, gup('move')); guests.push(g); doorT = 1; bellDing = 1; return g; }
function isOpen(y) { return y < ROOMS_Y; }
function aisleFor(x) { return x < 178 ? AISLES[0] : x > 354 ? AISLES[1] : (Math.abs(x - 178) < Math.abs(x - 354) ? AISLES[0] : AISLES[1]); }
function routeTo(a, tx, ty) {
  const cy = 356, p = [], fromOpen = isOpen(a.y), toOpen = isOpen(ty), row0 = y => y < ROOMS_Y + ROW_H;
  if (fromOpen && toOpen) p.push([tx, ty]);
  else {
    if (!fromOpen) { if (row0(a.y)) p.push([a.x, cy]); else { const ax = aisleFor(a.x); p.push([ax, a.y]); p.push([ax, cy]); } }
    else if (a.y < CORRIDOR_Y) p.push([a.x, cy]);
    if (toOpen) { p.push([tx, cy]); p.push([tx, ty]); }
    else if (row0(ty)) { p.push([tx, cy]); p.push([tx, ty]); }
    else { const ax = aisleFor(tx); p.push([ax, cy]); p.push([ax, ty]); p.push([tx, ty]); }
  }
  a.path = p;
}
function stepActor(a, dt) {
  if (!a.path.length) return true;
  const [tx, ty] = a.path[0]; const dx = tx - a.x, dy = ty - a.y, d = Math.hypot(dx, dy);
  const v = a.speed * (a.type === 'guest' ? 1 : a.type === 'bell' ? S.walkBell : S.walkKeep) * dt;
  if (Math.abs(dx) > 2) a.facing = dx > 0 ? 1 : -1;
  if (d <= v) { a.x = tx; a.y = ty; a.path.shift(); return a.path.length === 0; }
  a.x += dx / d * v; a.y += dy / d * v; a.bob += dt * 11; return false;
}
function freeTile(p) { const b = BLOCKS[p], n = worktopsAt(S.lv[p]); for (let k = 0; k < n; k++) if (!b.tiles[k].busy && !b.tiles[k].guest) return b.tiles[k]; return null; }
function freeHook() { for (let i = 0; i < 6; i++) if (!rack.hooks[i]) return i; return -1; }
function hookPos(i) { return { x: RACK.x - 24 + (i % 3) * 24, y: RACK.y - 14 + Math.floor(i / 3) * 16 }; }
function clearActors() { guests.length = 0; bells.length = 0; keepers.length = 0; doorQueue = []; kitchenQ.length = 0; rack.hooks.fill(null); for (const s of SEATS) s.occ = null; }

function deliverKey(g, by) {
  g.taken = true; g.bubbleT = 0; if (g.seat) { g.seat.occ = null; g.seat = null; }
  g.sq = 0.82; tween(g, 'sq', 1, 0.3, ease.outBack); by.sq = 0.88; tween(by, 'sq', 1, 0.25, ease.outBack);
  emoteBubble(g.x + 16, g.y - 56, '🔑', 0.8); burst(g.x, g.y - 30, 4, { colors: ['#f5c542', '#fff'], speed: 60, up: 40, g: 200, life: .5, r: 3 });
  const b = BLOCKS[g.want], n = worktopsAt(S.lv[g.want]), avail = b.tiles.slice(0, n);
  const tile = avail.find(t => !t.guest && !t.busy) || avail.find(t => !t.guest) || avail[Math.floor(Math.random() * n)];
  g.state = 'toRoom'; g.tile = tile; tile.guest = g; g.carry = 'key'; routeTo(g, tile.x + 30, tile.y + 52);
}
function checkout(g) {
  const p = g.want, base = incomeAt(p, S.lv[p]) * S.mult[p] * globalMult(); let amt = base;
  const tipChance = (0.12 + 0.02 * gup('tipChance')), tipped = Math.random() < tipChance;
  if (tipped) { const tip = base * 0.5 * Math.pow(1.05, gup('tipMult')); amt += tip; floatText(g.x, g.y - 70, '+' + fmt(tip) + ' чаевые 💛', '#e0a400', 13); }
  S.coins += amt; S.earned += amt; S.locEarned += amt; earnWindow.push([now, amt]); quest('served', 1);
  coinFly(g.x, g.y - 20, 3 + Math.min(5, Math.floor(Math.log10(amt + 1))), amt);
  floatText(g.x, g.y - 52, '+' + fmt(base), '#3f8f2a', 16); emoteBubble(g.x + 18, g.y - 60, '❤️', 1.2);
  g.sq = 1.2; tween(g, 'sq', 1, 0.35, ease.outElastic);
}
function updateGuests(dt) {
  spawnT -= dt;
  if (spawnT <= 0) {
    spawnT = hot() ? 0.35 : 0.9 + Math.random() * 0.8;
    const seat = freeSeat();
    if (seat) { const g = spawnGuest(); seat.occ = g; g.seat = seat; routeTo(g, seat.x, seat.y); g.state = 'toSeat'; }
    else if (doorQueue.length < (hot() ? 6 : 3) && guests.length < 50) { const g = spawnGuest(); g.state = 'queue'; g.path = [[DOOR.x - 10 - doorQueue.length * 26, DOOR.y + 46]]; doorQueue.push(g); }
  }
  for (const g of guests) {
    if (g.state === 'queue') { stepActor(g, dt); const seat = freeSeat(); if (seat) { doorQueue.splice(doorQueue.indexOf(g), 1); seat.occ = g; g.seat = seat; routeTo(g, seat.x, seat.y); g.state = 'toSeat'; doorQueue.forEach((q, i) => q.path = [[DOOR.x - 10 - i * 26, DOOR.y + 46]]); } }
    else if (g.state === 'toSeat') { if (stepActor(g, dt)) { g.state = 'waiting'; g.wait = 0; g.bubbleT = 0; g.sq = 1.12; tween(g, 'sq', 1, 0.3, ease.outBack); } }
    else if (g.state === 'waiting') { g.wait += dt; g.bubbleT = (g.bubbleT || 0) + dt; }
    else if (g.state === 'toRoom') { if (stepActor(g, dt)) { g.state = 'stay'; g.carry = null; g.t = 3.2 + Math.random() * 1.2; g.tmax = g.t; g.sq = 0.85; tween(g, 'sq', 1, 0.35, ease.outElastic); g.facing = 1; } }
    else if (g.state === 'stay') { g.t -= dt; stayFx(g, dt); if (g.t <= 0) { if (g.tile.guest === g) g.tile.guest = null; checkout(g); g.state = 'leaving'; routeTo(g, DOOR.x, DOOR.y + 10); } }
    else if (g.state === 'leaving') { if (stepActor(g, dt)) { g.state = 'gone'; doorT = 1; } }
  }
  for (let i = guests.length - 1; i >= 0; i--) if (guests[i].state === 'gone') guests.splice(i, 1);
}
function stayFx(g, dt) {
  const u = SERVICES[g.want].use, x = g.x, y = g.y - 36;
  if (u === 'sleep' && Math.random() < dt * 2.2) puff(x + 10, y, 'z', '#7a6a52');
  if (u === 'eat' && Math.random() < dt * 5) particles.push({ x: x + (Math.random() - .5) * 20, y: y + 20, vx: (Math.random() - .5) * 40, vy: -10, life: 0, max: .5, color: '#d9a52a', r: 2, g: 300, shape: 'circle' });
  if (u === 'dine' && Math.random() < dt * 1.5) puff(x + 12, y, '✨', '#f5c542');
  if (u === 'soak' && Math.random() < dt * 4) particles.push({ x: x + (Math.random() - .5) * 26, y: y + 10, vx: 0, vy: -22, life: 0, max: 1.2, color: 'rgba(255,255,255,.8)', r: 4, g: -6, shape: 'circle' });
  if (u === 'swim' && Math.random() < dt * 5) particles.push({ x: x + (Math.random() - .5) * 30, y: y + 18, vx: (Math.random() - .5) * 60, vy: -60, life: 0, max: .6, color: '#8fd4ea', r: 2.5, g: 300, shape: 'circle' });
  if (u === 'gym' && Math.random() < dt * 3) particles.push({ x: x + 12, y: y - 8, vx: 30, vy: -20, life: 0, max: .6, color: '#5ab7f0', r: 2.5, g: 300, shape: 'circle' });
  if (u === 'movie' && Math.random() < dt * 1.2) puff(x + 12, y, '🍿', '#f5c542');
  if (u === 'chill' && Math.random() < dt * 1.5) puff(x + 12, y - 6, '☀️', '#f5c542');
}
function staffSpawnFx(h) { burst(h.x, h.y, 8, { colors: ['#fff', '#eadfca'], speed: 60, up: 20, g: 0, life: 0.5, r: 5 }); }
function workFx(a, dt) {
  const t = a.tile, p = a.target ? a.target.want : 0, u = SERVICES[p].use;
  if (Math.random() < dt * 4) particles.push({ x: t.x + 33 + (Math.random() - .5) * 30, y: t.y + 20, vx: (Math.random() - .5) * 20, vy: -30, life: 0, max: 0.6, color: u === 'eat' || u === 'dine' ? '#fff' : u === 'soak' ? 'rgba(255,255,255,.7)' : '#fff2a8', r: 3, g: 0, shape: u === 'eat' || u === 'dine' ? 'circle' : 'spark' });
  a.bob += dt * 6;
}
function updateBells(dt) {
  while (bells.length < S.bells) { const h = BELL_HOME(bells.length); const b = mkActor('bell', 'staff1', h.x, h.y); b.home = h; b.sc = 0.4; tween(b, 'sc', 1, 0.45, ease.outBack); staffSpawnFx(h); bells.push(b); }
  for (const b of bells) {
    switch (b.state) {
      case 'idle': {
        let hi = -1; for (let i = 0; i < 6; i++) { const h = rack.hooks[i]; if (h && !h.pending && !h.claimed && h.g.state === 'waiting') { hi = i; break; } }
        if (hi >= 0) { b.hook = hi; rack.hooks[hi].claimed = true; b.state = 'toRack'; routeTo(b, RACK.x + (Math.random() - 0.5) * 40, RACK.y + 34); break; }
        let best = null, bd = 1e9; for (const g of guests) if (g.state === 'waiting' && !g.taken && !g.assigned) { const d = Math.hypot(g.x - b.x, g.y - b.y); if (d < bd) { bd = d; best = g; } }
        if (best) { best.assigned = b; b.target = best; b.state = 'toGuest'; routeTo(b, best.x + 26, best.y + 8); break; }
        if (!b.path.length && Math.hypot(b.x - b.home.x, b.y - b.home.y) > 4) routeTo(b, b.home.x, b.home.y); else stepActor(b, dt); break; }
      case 'toGuest': if (stepActor(b, dt)) { b.state = 'takeOrder'; b.t = 1; emoteBubble(b.x - 14, b.y - 62, '📝', 1); } break;
      case 'takeOrder': b.t -= dt; if (b.t <= 0) { const g = b.target; g.taken = true; g.assigned = null; g.sq = 1.1; tween(g, 'sq', 1, 0.25, ease.outBack); if (g.want === 0) b.state = 'waitTile'; else { kitchenQ.push(g); b.state = 'idle'; b.target = null; } } break;
      case 'waitTile': { const tile = freeTile(0); if (tile) { tile.busy = true; b.tile = tile; b.state = 'toTile'; routeTo(b, tile.x + 46, tile.y + 50); } break; }
      case 'toTile': if (stepActor(b, dt)) { b.state = 'work'; b.t = serveTime(0); b.tmax = b.t; } break;
      case 'work': b.t -= dt; workFx(b, dt); if (b.t <= 0) { b.tile.busy = false; b.tile.ready = 1; b.carry = 'key'; b.state = 'toDeliver'; const g = b.target; routeTo(b, g.x + 26, g.y + 8); } break;
      case 'toRack': if (stepActor(b, dt)) { b.state = 'pickup'; b.t = 1; } break;
      case 'pickup': b.t -= dt; if (b.t <= 0) { const h = rack.hooks[b.hook]; rack.hooks[b.hook] = null; b.carry = 'key'; if (h && h.g.state === 'waiting') { b.target = h.g; b.state = 'toDeliver'; routeTo(b, h.g.x + 26, h.g.y + 8); } else { b.carry = null; b.state = 'idle'; } } break;
      case 'toDeliver': if (stepActor(b, dt)) { const g = b.target; if (g && g.state === 'waiting') deliverKey(g, b); b.carry = null; b.target = null; b.state = 'idle'; } break;
    }
  }
}
function keeperSprite(i) { return i % 3 === 2 ? 'staff4' : 'staff3'; }
function updateKeepers(dt) {
  while (keepers.length < S.keepers) { const i = keepers.length, h = KEEPER_HOME(i); const k = mkActor('keeper', keeperSprite(i), h.x, h.y); k.home = h; k.sc = 0.4; tween(k, 'sc', 1, 0.45, ease.outBack); staffSpawnFx(h); keepers.push(k); }
  for (const k of keepers) {
    switch (k.state) {
      case 'idle': {
        let idx = -1; for (let i = 0; i < kitchenQ.length; i++) { const g = kitchenQ[i]; if (g.state !== 'waiting') { kitchenQ.splice(i, 1); i--; continue; } if (freeTile(g.want)) { idx = i; break; } }
        if (idx >= 0) { const g = kitchenQ.splice(idx, 1)[0]; const tile = freeTile(g.want); tile.busy = true; k.tile = tile; k.target = g; k.state = 'toTile'; routeTo(k, tile.x + 46, tile.y + 50); break; }
        if (!k.path.length && Math.hypot(k.x - k.home.x, k.y - k.home.y) > 4) routeTo(k, k.home.x, k.home.y); else stepActor(k, dt); break; }
      case 'toTile': if (stepActor(k, dt)) { k.state = 'work'; k.t = serveTime(k.target.want); k.tmax = k.t; } break;
      case 'work': k.t -= dt; workFx(k, dt); if (k.t <= 0) { k.tile.busy = false; k.tile.ready = 1; k.carry = 'key'; k.state = 'waitHook'; } break;
      case 'waitHook': { const h = freeHook(); if (h >= 0) { rack.hooks[h] = { g: k.target, claimed: false, pending: true }; k.hook = h; k.state = 'toRack'; routeTo(k, RACK.x + (Math.random() - 0.5) * 40, RACK.y + 34); } break; }
      case 'toRack': if (stepActor(k, dt)) { k.state = 'hang'; k.t = 1; } break;
      case 'hang': k.t -= dt; if (k.t <= 0) { const h = rack.hooks[k.hook]; if (h) { h.pending = false; const hp = hookPos(k.hook); burst(hp.x, hp.y, 5, { colors: ['#f5c542', '#fff'], speed: 50, up: 30, g: 200, life: .5, r: 3 }); } k.carry = null; k.state = 'idle'; k.target = null; } break;
    }
  }
}

// ---------- economy / meta ----------
function quest(id, n) { const q = QUESTS.find(x => x.id === id); if (!q) return; const cur = S.q[id] || 0; if (cur >= q.target) return; S.q[id] = Math.min(q.target, cur + n); if (S.q[id] >= q.target) toast(`🏆 Испытание выполнено: ${q.text}`); }
function addGems(n, x, y) { S.gems += n; hudGemPulse = 1; if (x != null) floatText(x, y, '+' + n + ' 💎', '#5ab7f0', 16); }
function milestoneHit(b, nL) {
  addGems(1); S.bank = Math.min(BANK_CAP, S.bank + 10); addTrauma(0.3);
  burst(b.x + BLOCK_W / 2, b.y + 90, 22, { colors: ['#f5c542', '#f2a58f', '#bfe3cf', '#fff'], speed: 160, up: 140, life: 0.9, r: 5, shape: 'rect' });
  const newTile = worktopsAt(nL) > worktopsAt(nL - 1);
  floatText(b.x + BLOCK_W / 2, b.y + 30, newTile ? 'НОВЫЙ НОМЕР! +1💎' : 'ВЕХА! +1💎', '#f0563f', 17);
  if (newTile) b.tiles[worktopsAt(nL) - 1].appear = 1;
}
function buyLevel(p) {
  const L = S.lv[p], cost = priceNext(p, L), b = BLOCKS[p];
  if (S.coins < cost) { b.shakeT = 0.3; return false; }
  S.coins -= cost; S.lv[p] = L + 1; S.tut.buy = true; quest('lv', 1);
  b.pop = 1; tween(b, 'pop', 0, 0.26, ease.outCubic);
  burst(b.btn.x + b.btn.w / 2, b.btn.y + b.btn.h / 2, 5, { colors: ['#fff', '#8fd35a', '#f5c542'], speed: 90, up: 60, g: 300, life: .45, r: 3 });
  if (L === 0) { burst(b.x + BLOCK_W / 2, b.y + 90, 26, { colors: ['#f5c542', '#f2a58f', '#bfe3cf', '#fff'], speed: 180, up: 150, life: 1.0, r: 5, shape: 'rect' }); addTrauma(0.45); floatText(b.x + BLOCK_W / 2, b.y + 20, 'НОВЫЙ СЕРВИС!', '#f0563f', 18); quest('open', 1); if (p >= 1 && S.keepers === 0) S.keepers = 1; }
  else if (MILESTONES.includes(L + 1)) milestoneHit(b, L + 1);
  if (p === 0 && L + 1 >= 10) S.tut.lv10 = true;
  if (L + 1 === LOC().goal) { floatText(b.x + BLOCK_W / 2, b.y + 50, 'ЦЕЛЬ ЛОКАЦИИ ✓', '#5ab7f0', 15); if (locProgress() >= 1) setTimeout(locationDone, 700); }
  save(); return true;
}
function luDesc(u) {
  const pid = pidOf(u), n = pid >= 0 ? SERVICES[pid].name : '', em = pid >= 0 ? SERVICES[pid].emoji : '';
  switch (u.t) {
    case 'ExtraCustomer': return ['🛋', `+${u.v} мест в лобби`];
    case 'ExtraWorker': return u.p1 === 'Waiter' ? ['🛎', `+${u.v} портье`] : ['🧹', `+${u.v} горничная`];
    case 'PropSpeed': return [em, `«${n}» готовится ×2 быстрее`];
    case 'PropIncome': return [em, `«${n}» приносит ×${u.v}`];
    case 'WorkerSpeedBonus': return [u.p1 === 'Waiter' ? '👟' : '🏃', `+20% скорости ${u.p1 === 'Waiter' ? 'портье' : 'горничных'}`];
    case 'AllPropIncome': return ['💰', `Все сервисы ×${u.v}`];
  } return ['⭐', u.t];
}
function applyLU(u) {
  const pid = pidOf(u);
  switch (u.t) {
    case 'ExtraCustomer': { const before = S.seats; S.seats = Math.min(20, S.seats + u.v); for (let i = before; i < S.seats; i++) { const s = SEATS[i]; SOFAS[s.sofa].appear = 1; burst(s.x, s.y, 10, { colors: ['#bfe3cf', '#fff'], speed: 70, up: 40, g: 120, life: .6, r: 4 }); } addTrauma(0.25); break; }
    case 'ExtraWorker': if (u.p1 === 'Waiter') S.bells += u.v; else S.keepers += u.v; break;
    case 'PropSpeed': S.speed[pid] *= u.v; BLOCKS[pid].pop = 1; tween(BLOCKS[pid], 'pop', 0, .4); break;
    case 'PropIncome': S.mult[pid] *= u.v; BLOCKS[pid].pop = 1; tween(BLOCKS[pid], 'pop', 0, .4); break;
    case 'AllPropIncome': for (let i = 0; i < 10; i++) S.mult[i] *= u.v; break;
    case 'WorkerSpeedBonus': if (u.p1 === 'Waiter') S.walkBell += u.v; else S.walkKeep += u.v; break;
  }
  S.luBought.push(u.id); S.tut.hotel = true; quest('lu', 1); save(); renderLU(true);
}
function buyLU(u, withGems) {
  if (S.luBought.includes(u.id)) return false;
  if (withGems) { const g = luGemCost(u.price); if (S.gems < g) return false; S.gems -= g; } else { if (S.coins < u.price) return false; S.coins -= u.price; }
  applyLU(u); return true;
}

// ---------- location flow ----------
function startLocation(idx, firstTime) {
  S.loc = idx; const loc = LOC();
  S.coins = 1; S.lv = Array(10).fill(0); S.lv[0] = 1; S.mult = Array(10).fill(1); S.speed = Array(10).fill(1);
  S.luBought = []; S.seats = 1; S.bells = 1; S.keepers = loc.n >= 2 ? 1 : 0; S.walkBell = 1; S.walkKeep = 1; S.locEarned = 0;
  clearActors(); buildBlocks(); cam.y = 0; spawnT = 0.6; earnWindow = []; popupBlock = null;
  save(); renderLU(true);
  if (!firstTime) showGrandOpening();
}
function locationDone() {
  if (S.locDoneShown) return; S.locDoneShown = true; hide('hotelOverlay');
  quest('loc', 1); screenConfetti(40); const loc = LOC(); if (!S.locDone.includes(S.loc)) S.locDone.push(S.loc);
  modal(`<h2>Отлично! 🎉</h2><p>Все сервисы «${loc.name}» дошли до Lv.${loc.goal}. Заработано <b>🪙 ${fmt(S.locEarned)}</b>.</p><div style="font-size:28px;margin:6px 0 8px">${Array.from({ length: loc.n }, (_, i) => SERVICES[i].emoji).join(' ')}</div><div class="big">🎁 +${loc.gems} 💎</div><p style="opacity:.7">Гемы, копилка, шляпы и улучшения переезжают с вами. Монеты остаются здесь.</p><button class="btn" id="nextLoc">${S.loc + 1 < LOCS.length ? 'В следующую локацию!' : 'Начать заново (престиж)'}</button>`, { sticky: true });
  document.getElementById('nextLoc').addEventListener('click', () => { closeModal(); addGems(loc.gems); S.locDoneShown = false; startLocation((S.loc + 1) % LOCS.length, false); });
}
function showGrandOpening() {
  const loc = LOC(); screenConfetti(30);
  modal(`<div style="font-size:13px;opacity:.6">Локация ${S.loc + 1} / ${LOCS.length}</div><h2>Торжественное открытие!</h2><div style="font-size:22px;font-weight:900;margin:4px 0">${loc.emoji} ${loc.name}</div><p>Новые сервисы:</p><div style="font-size:30px;margin:4px 0 10px">${Array.from({ length: loc.n }, (_, i) => SERVICES[i].emoji).join(' ')}</div><p style="opacity:.7">Цель: довести все сервисы до <b>Lv.${loc.goal}</b></p><button class="btn" data-close="modal">На старт! Внимание! Марш!</button>`);
}

// ---------- DOM ----------
const $ = id => document.getElementById(id);
let overlayOpenedAt = 0;
function show(id) { $(id).classList.add('show'); overlayOpenedAt = performance.now(); } function hide(id) { $(id).classList.remove('show'); }
document.addEventListener('click', e => { const t = e.target.closest('[data-close]'); if (t) { const id = t.dataset.close; if (id === 'modal') closeModal(); else hide(id); } });
document.querySelectorAll('.overlay').forEach(o => o.addEventListener('click', e => { if (performance.now() - overlayOpenedAt < 500) return; if (e.target === o && !o.dataset.sticky) { if (o.id === 'modal') closeModal(); else o.classList.remove('show'); } }));
function modal(html, opts = {}) { const m = $('modal'); m.querySelector('.card').innerHTML = html; m.dataset.sticky = opts.sticky ? '1' : ''; m.classList.add('show'); overlayOpenedAt = performance.now(); }
function closeModal() { $('modal').classList.remove('show'); }
let toastT = 0, toastMsg = '';
function toast(msg) { toastMsg = msg; toastT = 3; }
let luSig = '';
function renderLU(force) {
  const left = luLeft(); const sig = `${S.loc}|${left.length}|${left.map(u => (S.coins >= u.price ? 1 : 0) + '' + (S.gems >= luGemCost(u.price) ? 1 : 0)).join('')}`; if (!force && sig === luSig) return; luSig = sig;
  const list = $('luList'); list.innerHTML = '';
  $('luTitle').textContent = 'Управление отелем'; $('luProgress').textContent = `${LOC().name} · куплено ${S.luBought.length} / ${LOC().lu.length}`;
  for (const u of left) {
    const [ic, title] = luDesc(u), can = S.coins >= u.price, g = luGemCost(u.price), canG = S.gems >= g;
    const row = document.createElement('div'); row.className = 'row';
    row.innerHTML = `<div class="ic">${ic}</div><div class="t"><b>${u.title}</b><span>${title}</span></div><div class="bts"><button class="btn ${can ? '' : 'off'}">🪙 ${fmt(u.price)}</button><button class="btn blue sm ${canG ? '' : 'off'}">💎 ${g}</button></div>`;
    const [bc, bg] = row.querySelectorAll('button');
    bc.addEventListener('click', () => { if (buyLU(u, false)) screenConfetti(18); else { row.style.transform = 'translateX(-4px)'; setTimeout(() => row.style.transform = '', 120); } });
    bg.addEventListener('click', () => { if (buyLU(u, true)) screenConfetti(18); });
    list.appendChild(row);
  }
  if (!left.length) list.innerHTML = '<div class="sub">Все апгрейды локации куплены 🎉 Доведите сервисы до Lv.' + LOC().goal + '</div>';
}
function openBank() {
  const full = S.bank >= BANK_CAP;
  modal(`<h2>🐷 Копилка</h2><p>Каждая веха сервиса кладёт в копилку <b>10 💎</b>. Когда копилка полна — её можно открыть.</p><div class="big">💎 ${S.bank} / ${BANK_CAP}</div><div class="bar big"><div style="width:${S.bank / BANK_CAP * 100}%;background:#5ab7f0"></div></div><button class="btn ${full ? '' : 'off'}" id="bankBuy">Открыть за 4,99 $ (заглушка)</button>`);
  $('bankBuy').addEventListener('click', () => { if (S.bank < BANK_CAP) return; addGems(S.bank); S.bank = 0; closeModal(); screenConfetti(30); save(); });
}
function openTrials() {
  const rows = QUESTS.map(q => { const cur = Math.min(q.target, S.q[q.id] || 0), done = cur >= q.target, claimed = S.q[q.id + '_c']; return `<div class="row"><div class="ic">${q.icon}</div><div class="t"><b>${q.text}</b><span>${cur} / ${q.target}</span><div class="bar"><div style="width:${cur / q.target * 100}%"></div></div></div><button class="btn sm ${done && !claimed ? '' : 'off'}" data-q="${q.id}">${claimed ? '✓' : '🎟 +' + q.reward}</button></div>`; }).join('');
  const chests = CHESTS.map((c, i) => { const got = S.chests.includes(i), can = S.tokens >= c.need && !got; return `<div class="chest ${got ? 'got' : ''}"><div>${got ? '✅' : can ? '🎁' : '🔒'}</div><b>${c.need} 🎟</b><span>💎 ${c.gems}${c.hat ? ' + 🎩' : ''}</span><button class="btn sm ${can ? '' : 'off'}" data-chest="${i}">${got ? 'Получено' : 'Открыть'}</button></div>`; }).join('');
  modal(`<h2>🏆 Испытания</h2><div class="sub">Заканчиваются через 6д 16ч · жетоны: 🎟 ${S.tokens}</div><div class="chests">${chests}</div>${rows}`);
  document.querySelectorAll('[data-q]').forEach(b => b.addEventListener('click', () => { const q = QUESTS.find(x => x.id === b.dataset.q); if ((S.q[q.id] || 0) >= q.target && !S.q[q.id + '_c']) { S.q[q.id + '_c'] = 1; S.tokens += q.reward; save(); openTrials(); } }));
  document.querySelectorAll('[data-chest]').forEach(b => b.addEventListener('click', () => { const i = +b.dataset.chest, c = CHESTS[i]; if (S.tokens >= c.need && !S.chests.includes(i)) { S.chests.push(i); addGems(c.gems); if (c.hat) giveHat(); screenConfetti(30); save(); openTrials(); } }));
}
function giveHat() { const h = HATS[Math.floor(Math.random() * HATS.length)]; S.hats[h.id] = (S.hats[h.id] || 0) + 1; const lv = S.hats[h.id]; modal(`<div style="font-size:13px;opacity:.6">${h.rar}</div><h2>${h.name}</h2><div style="font-size:72px;margin:6px 0">${h.emoji}</div><p>${lv > 1 ? `Дубликат → шляпа теперь Lv.${lv}` : 'Новая шляпа!'} · доход <b>+${Math.round(h.bonus * (1 + 0.25 * (lv - 1)) * 100)}%</b></p><div style="font-size:60px">🧳</div><button class="btn" data-close="modal">Класс!</button>`); save(); }
function openWardrobe() {
  const items = HATS.map(h => { const lv = S.hats[h.id] || 0; return `<div class="hat ${lv ? '' : 'no'}"><div class="e">${h.emoji}</div><b>${h.name}</b><span>${h.rar} · +${Math.round(h.bonus * 100)}%</span><span>${lv ? 'Lv.' + lv : '—'}</span></div>`; }).join('');
  modal(`<h2>🎩 Гардероб енотов</h2><div class="sub">Шляпы дают постоянный % к доходу. Сейчас: <b>+${Math.round(hatBonus() * 100)}%</b></div><div class="hats">${items}</div><button class="btn blue ${S.gems >= 30 ? '' : 'off'}" id="buyCase">🧳 Чемодан за 💎 30</button> <button class="btn ${S.gems >= 80 ? '' : 'off'}" id="buyCase3" style="margin-left:6px">🧳×3 за 💎 80</button>`);
  $('buyCase').addEventListener('click', () => { if (S.gems < 30) return; S.gems -= 30; giveHat(); });
  $('buyCase3').addEventListener('click', () => { if (S.gems < 80) return; S.gems -= 80; giveHat(); setTimeout(giveHat, 50); setTimeout(giveHat, 100); });
}
function openStarter() {
  modal(`<h2>🎁 Стартовый набор</h2><p>Получите <b>100 💎</b>, редкую шляпу и постоянный <b>+50%</b> к доходу.</p><div style="font-size:60px;margin:6px 0">🧳💎🎩</div><button class="btn ${S.starter ? 'off' : ''}" id="starterBuy">${S.starter ? 'Куплено' : '2,99 $ (заглушка)'}</button>`);
  $('starterBuy').addEventListener('click', () => { if (S.starter) return; S.starter = true; addGems(100); S.hats.chef = (S.hats.chef || 0) + 1; closeModal(); screenConfetti(40); save(); });
}
function watchAd(then) { modal(`<h2>▶️ Реклама</h2><p>В прототипе реклама мгновенная.</p><div class="adbar"><div></div></div>`, { sticky: true }); setTimeout(() => { closeModal(); S.ads++; quest('ads', 1); then(); }, 900); }
function openHot() {
  if (hot() || Date.now() < S.hotNext) { toast('🔥 Час пик будет доступен через ' + fmtTime((S.hotNext - Date.now()) / 1000)); return; }
  modal(`<h2>🔥 Час пик</h2><p>Волна уставших енотов: 60 секунд гости приходят в 3 раза чаще и платят ×1.5.</p><button class="btn red" id="hotGo">Смотреть рекламу ▶</button> <button class="btn off" data-close="modal" style="margin-left:6px">Позже</button>`);
  $('hotGo').addEventListener('click', () => watchAd(() => { S.hotUntil = Date.now() + 60000; S.hotNext = Date.now() + 8 * 60000; screenConfetti(25); save(); }));
}
function openBoost() {   // Leap Program analogue
  const base = Math.round(baseMult() * 100), fin = Math.round(globalMult() * 100), freeReady = Date.now() >= S.freeNext, freeAmt = Math.max(5, measuredRate() * 120 * Math.pow(1.1, gup('adCoins'))), skipAmt = incomeRateTheory() * 4 * 3600 * 0.35, bd = Math.round(10 * 1.2 ** gup('boostDur'));
  modal(`<h2>🚀 Буст-центр</h2>
  <div class="row" style="background:#fff8c2"><div class="ic">%</div><div class="t"><b>Итоговый доход: ${fin}%</b><span>база ${base}% (шляпы ${Math.round(hatBonus() * 100)}%${S.starter ? ', набор +50%' : ''}) × буст ×${boosterMult().toFixed(1)}${hot() ? ' × час пик ×1.5' : ''}</span></div></div>
  <div class="row"><div class="ic">⚡</div><div class="t"><b>Буст монет ×${boostMult().toFixed(1)}</b><span>${boostActive() ? 'активен ещё ' + fmtTime((S.boostUntil - Date.now()) / 1000) + ', +' + bd + ' мин' : bd + ' минут за рекламу'}</span></div><button class="btn blue" id="bAd">▶ Включить</button></div>
  <div class="row"><div class="ic">×2</div><div class="t"><b>Жетон дохода ×2 · 20 мин</b><span>${tokenActive() ? 'жетон ×' + S.tokenMult + ' активен ' + fmtTime((S.tokenUntil - Date.now()) / 1000) : 'не стакается с бустом, берётся максимум'}</span></div><button class="btn ${S.gems >= 30 ? '' : 'off'}" id="bT2">💎 30</button></div>
  <div class="row"><div class="ic">×5</div><div class="t"><b>Жетон дохода ×5 · 5 мин</b><span>для рывка перед апгрейдом</span></div><button class="btn ${S.gems >= 60 ? '' : 'off'}" id="bT5">💎 60</button></div>
  <div class="row"><div class="ic">⏩</div><div class="t"><b>Пропуск 4 часов</b><span>сразу +🪙 ${fmt(skipAmt)}</span></div><button class="btn ${S.gems >= 120 ? '' : 'off'}" id="bSkip">💎 120</button></div>
  <div class="row"><div class="ic">🪙</div><div class="t"><b>FREE-монеты</b><span>${freeReady ? '+🪙 ' + fmt(freeAmt) + ' (2 мин дохода ×' + (1.1 ** gup('adCoins')).toFixed(1) + ')' : 'через ' + fmtTime((S.freeNext - Date.now()) / 1000)}</span></div><button class="btn ${freeReady ? '' : 'off'}" id="bFree">▶ Забрать</button></div>`);
  $('bAd').addEventListener('click', () => watchAd(() => { S.boostUntil = Math.max(Date.now(), S.boostUntil) + bd * 60000; screenConfetti(25); save(); closeModal(); }));
  $('bT2').addEventListener('click', () => { if (S.gems < 30) return; S.gems -= 30; S.tokenUntil = Math.max(Date.now(), tokenActive() && S.tokenMult === 2 ? S.tokenUntil : Date.now()) + 20 * 60000; S.tokenMult = 2; screenConfetti(20); save(); openBoost(); });
  $('bT5').addEventListener('click', () => { if (S.gems < 60) return; S.gems -= 60; S.tokenUntil = Date.now() + 5 * 60000; S.tokenMult = 5; screenConfetti(25); save(); openBoost(); });
  $('bSkip').addEventListener('click', () => { if (S.gems < 120) return; S.gems -= 120; S.coins += skipAmt; S.locEarned += skipAmt; hudCoinPulse = 1; coinFly(W / 2, 400 + cam.y, 8, skipAmt); save(); openBoost(); });
  $('bFree').addEventListener('click', () => { if (!freeReady) return; watchAd(() => { S.coins += freeAmt; S.locEarned += freeAmt; S.freeNext = Date.now() + 5 * 60000; hudCoinPulse = 1; coinFly(W / 2, 400 + cam.y, 8, freeAmt); save(); }); });
}
function openGups() {
  const cells = GUPS.map((g, i) => { const lv = gup(g.id), unlocked = i === 0 || gup(GUPS[i - 1].id) > 0, max = lv >= GUP_MAX, cost = gupCost(lv), can = unlocked && !max && S.gems >= cost; return `<div class="gcell ${unlocked ? '' : 'lock'}"><div class="e">${unlocked ? g.icon : '🔒'}</div><b>${g.name}</b><span>Lv.${lv}${max ? ' MAX' : ''}</span><span>${unlocked && !max ? g.desc(lv) : ''}</span><button class="btn sm ${can ? '' : 'off'}" data-g="${g.id}">${max ? '✓' : '💎 ' + cost}</button></div>`; }).join('');
  modal(`<h2>💎 Улучшения</h2><div class="sub">Постоянные бонусы за гемы, как в «Лягушках». Открываются по очереди.</div><div class="gups">${cells}</div>`);
  document.querySelectorAll('[data-g]').forEach(b => b.addEventListener('click', () => { const id = b.dataset.g, i = GUPS.findIndex(x => x.id === id), lv = gup(id); if (!(i === 0 || gup(GUPS[i - 1].id) > 0) || lv >= GUP_MAX || S.gems < gupCost(lv)) return; S.gems -= gupCost(lv); S.gup[id] = lv + 1; save(); screenConfetti(15); openGups(); }));
}
function openMap() {
  const items = LOCS.map((l, i) => { const done = S.locDone.includes(i), cur = i === S.loc, lock = !done && !cur; const prog = cur ? Math.round(locProgress() * 100) : done ? 100 : 0; return `<div class="row ${lock ? 'lock' : ''}" style="${cur ? 'border-color:#f5c542;background:#fff8e0' : ''}"><div class="ic">${lock ? '🔒' : l.emoji}</div><div class="t"><b>${i + 1}. ${l.name}</b><span>${Array.from({ length: l.n }, (_, k) => SERVICES[k].emoji).join(' ')} · цель Lv.${l.goal} · 🎁 ${l.gems} 💎</span>${cur || done ? `<div class="bar"><div style="width:${prog}%"></div></div>` : ''}</div><div style="font-size:12px;font-weight:900">${done ? '✅' : cur ? prog + '%' : ''}</div></div>`; }).join('');
  modal(`<h2>🗺 Мир 1 · Енотовка</h2><div class="sub">Локация ${S.loc + 1} / ${LOCS.length}. Локация завершается, когда все её сервисы доходят до целевого уровня.</div>${items}`);
}
function openInfo() {
  modal(`<h2>Raccoon Inn</h2><div style="text-align:left"><p>Прототип идлера-отеля на балансе «Лягушек». Гости садятся на диваны, портье берёт запрос, горничная готовит номер, ключ вешается на стойку, портье отдаёт ключ — гость идёт в номер, отдыхает и платит на выходе (иногда с чаевыми).</p><p>Тапай зелёные кнопки под сервисами (удержание — повтор), тап по карточке — подробности. Цель локации — все сервисы до целевого уровня; апгрейды отеля (⬆) ускоряют путь.</p><p style="font-size:12px;opacity:.6">?cheat=N — монеты, ?gems=N — гемы.</p></div><button class="btn" data-close="modal">Играть</button> <button class="btn red" id="resetBtn" style="margin-left:6px">Сброс</button>`);
  $('resetBtn').addEventListener('click', () => { try { localStorage.removeItem(SAVE_KEY); } catch (e) {} location.reload(); });
}
function openDaily() {
  const d = S.daily, cells = DAILY.map((r, i) => { const n = i + 1, got = n < d.day || (n === d.day && d.claimed), cur = n === d.day && !d.claimed; return `<div class="gcell ${cur ? 'cur' : ''} ${got ? 'got' : ''}"><span>День ${n}</span><div class="e">${r.hat ? '🎩' : '💎'}</div><b>${r.hat ? 'шляпа' : ''}${r.gems ? (r.hat ? ' + ' : '') + r.gems + ' 💎' : ''}</b>${got ? '<span>✓</span>' : ''}</div>`; }).join('');
  modal(`<h2>📅 Ежедневная награда</h2><div class="sub">Заходите 7 дней подряд</div><div class="gups">${cells}</div><button class="btn ${!d.claimed ? '' : 'off'}" id="dailyGo">${d.claimed ? 'Завтра — новая' : 'Забрать'}</button>`);
  $('dailyGo').addEventListener('click', () => { if (d.claimed) return; const r = DAILY[d.day - 1]; d.claimed = true; if (r.gems) addGems(r.gems); closeModal(); screenConfetti(30); if (r.hat) giveHat(); save(); });
}
function checkDaily() { const today = new Date().toISOString().slice(0, 10); if (S.daily.last !== today) { S.daily.day = S.daily.day >= 7 || !S.daily.day ? 1 : S.daily.day + 1; S.daily.last = today; S.daily.claimed = false; save(); setTimeout(openDaily, 1200); } }
let offlineAmt = 0;
function openOffline(amt, away) {
  offlineAmt = amt; modal(`<h2>С возвращением!</h2><p>Пока вас не было (${fmtTime(away)}), еноты заработали</p><div class="big">🪙 ${fmt(amt)}</div><button class="btn" id="offOk">Забрать</button> <button class="btn blue" id="offX2" style="margin-left:6px">×2 за рекламу</button>`, { sticky: true });
  $('offOk').addEventListener('click', () => { S.coins += offlineAmt; S.locEarned += offlineAmt; hudCoinPulse = 1; closeModal(); save(); });
  $('offX2').addEventListener('click', () => { closeModal(); watchAd(() => { S.coins += offlineAmt * 2; S.locEarned += offlineAmt * 2; hudCoinPulse = 1; save(); }); });
}

// ---------- input ----------
const cvs = $('game'), ctx = cvs.getContext('2d'); const cam = { y: 0, vy: 0 };
let ptr = null, holdBtn = null, holdT = 0, holdRep = 0, popupBlock = null;
const BOTTOM = [{ id: 'map', w: 118, label: '🗺 Карта' }, { id: 'trials', w: 118, label: '🏆 Квесты' }, { id: 'boost', w: 118, label: '⚡ ×2' }, { id: 'hotel', w: 134, label: '⬆ Апгрейды' }];
const LEFT = [{ id: 'starter', label: '🎁', sub: 'Набор' }, { id: 'bank', label: '🐷', sub: '' }, { id: 'wardrobe', label: '🎩', sub: 'Шляпы' }, { id: 'gups', label: '💎', sub: 'Бонусы' }, { id: 'daily', label: '📅', sub: 'День' }, { id: 'hot', label: '🔥', sub: 'Час пик' }, { id: 'info', label: '?', sub: 'Инфо' }];
function layoutBottom() { let x = 8; BOTTOM.forEach(b => { b.x = x; b.y = H - 64; b.h = 52; x += b.w + 6; }); LEFT.forEach((b, i) => { b.x = 12 + i * 74; b.w = 68; b.h = 34; b.y = HUD_H - 42; }); }
function toLogical(e) { const r = cvs.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; }
function hitBlockBtn(x, y) { const sy = y - HUD_H + cam.y; for (const b of BLOCKS) { const t = b.btn; if (b.visible && x >= t.x && x <= t.x + t.w && sy >= t.y - 4 && sy <= t.y + t.h + 4) return b; } return null; }
function hitBlock(x, y) { const sy = y - HUD_H + cam.y; for (const b of BLOCKS) if (b.visible && x >= b.x && x <= b.x + BLOCK_W && sy >= b.y && sy <= b.y + ROW_H - 10) return b; return null; }
function hitList(list, x, y) { for (const b of list) if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b; return null; }
let gemAdBtn = null;
cvs.addEventListener('pointerdown', e => {
  cvs.setPointerCapture(e.pointerId); const p = toLogical(e); ptr = { x: p.x, y: p.y, sy: p.y, cy: cam.y, moved: false, lastY: p.y, lastT: now, v: 0 }; cam.vy = 0;
  if (p.y > H - BOT_H || p.y < HUD_H) { const bb = hitList(BOTTOM, p.x, p.y) || hitList(LEFT, p.x, p.y); if (bb) { bb.press = 1; return; } }
  if (gemAdBtn && Math.hypot(p.x - gemAdBtn.x, p.y - gemAdBtn.y) < 30) { ptr.gemAd = true; return; }
  const b = hitBlockBtn(p.x, p.y); if (b) { holdBtn = b; holdT = 0; holdRep = 0; b.press = 1; }
});
cvs.addEventListener('pointermove', e => {
  if (!ptr) return; const p = toLogical(e);
  if (!ptr.moved && Math.abs(p.y - ptr.sy) > 9) { ptr.moved = true; if (holdBtn) { holdBtn.press = 0; holdBtn = null; } [...BOTTOM, ...LEFT].forEach(b => b.press = 0); }
  if (ptr.moved) { cam.y = clampCam(ptr.cy - (p.y - ptr.sy)); const dtm = Math.max(0.001, now - ptr.lastT); ptr.v = (p.y - ptr.lastY) / dtm; ptr.lastY = p.y; ptr.lastT = now; }
});
function endPtr(e) {
  if (!ptr) return; const p = toLogical(e);
  if (!ptr.moved) {
    const bb = (p.y > H - BOT_H || p.y < HUD_H) ? (hitList(BOTTOM, p.x, p.y) || hitList(LEFT, p.x, p.y)) : null;
    if (ptr.gemAd) { watchAd(() => { addGems(3, W / 2, 300); S.gemAdUntil = 0; save(); }); }
    else if (bb) { ({ hotel: () => { renderLU(true); show('hotelOverlay'); }, map: openMap, trials: openTrials, boost: openBoost, hot: openHot, info: openInfo, starter: openStarter, bank: openBank, wardrobe: openWardrobe, gups: openGups, daily: openDaily })[bb.id](); }
    else if (holdBtn) { if (holdRep === 0) buyLevel(holdBtn.p); }
    else { const b = hitBlock(p.x, p.y); popupBlock = b && S.lv[b.p] > 0 && popupBlock !== b ? b : null; }
  } else cam.vy = -ptr.v * 1000 * 0.9;
  [...BOTTOM, ...LEFT].forEach(b => b.press = 0); if (holdBtn) holdBtn.press = 0; holdBtn = null; ptr = null;
}
cvs.addEventListener('pointerup', endPtr); cvs.addEventListener('pointercancel', endPtr);
cvs.addEventListener('wheel', e => { cam.y = clampCam(cam.y + e.deltaY); e.preventDefault(); }, { passive: false });
function clampCam(y) { return Math.max(0, Math.min(Math.max(0, SCENE_H - (H - HUD_H - BOT_H)), y)); }

// ---------- drawing helpers ----------
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function drawSprite(name, cx, by, h, flip = false, sq = 1, alpha = 1, rot = 0, clipFrac = 0) { const im = IMG[name]; if (!im || !im.naturalWidth) return; const s = h / im.naturalHeight, w = im.naturalWidth * s; ctx.save(); ctx.globalAlpha = alpha; ctx.translate(cx, by); ctx.rotate(rot); ctx.scale((flip ? -1 : 1) / sq, sq); if (clipFrac > 0) { ctx.beginPath(); ctx.rect(-w, -h - 10, w * 2, h * (1 - clipFrac) + 10); ctx.clip(); } ctx.drawImage(im, -w / 2, -h, w, h); ctx.restore(); }
function drawShadow(x, y, w) { ctx.fillStyle = 'rgba(70,50,30,.16)'; ctx.beginPath(); ctx.ellipse(x, y, w / 2, w / 5, 0, 0, Math.PI * 2); ctx.fill(); }
function coinIcon(x, y, r) { ctx.fillStyle = '#d9a52a'; ctx.beginPath(); ctx.arc(x, y + 1, r, 0, 7); ctx.fill(); ctx.fillStyle = '#f5c542'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.fillStyle = '#fff2a8'; ctx.beginPath(); ctx.arc(x - r * .25, y - r * .3, r * .35, 0, 7); ctx.fill(); ctx.strokeStyle = '#c98f1c'; ctx.lineWidth = Math.max(1, r * .18); ctx.beginPath(); ctx.arc(x, y, r * .62, 0, 7); ctx.stroke(); }
function keyIcon(x, y, s = 1, rot = 0) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s); ctx.lineCap = 'round'; for (const [c, w] of [['#8a5a14', 4], ['#f5c542', 2.4]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(10, 10); ctx.moveTo(6, 6); ctx.lineTo(9, 3); ctx.moveTo(9, 9); ctx.lineTo(12, 6); ctx.stroke(); } ctx.fillStyle = '#f5c542'; ctx.strokeStyle = '#8a5a14'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(-3, -3, 5, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-3, -3, 1.8, 0, 7); ctx.fill(); ctx.restore(); }
function text(t, x, y, size, color, align = 'center', weight = 800, stroke) { ctx.font = `${weight} ${size}px Nunito, system-ui, sans-serif`; ctx.textAlign = align; ctx.textBaseline = 'middle'; if (stroke) { ctx.lineJoin = 'round'; ctx.strokeStyle = stroke; ctx.lineWidth = size * 0.28; ctx.strokeText(t, x, y); } ctx.fillStyle = color; ctx.fillText(t, x, y); }
function bubble(x, y, w, h, tail = true) { ctx.fillStyle = '#fff'; ctx.strokeStyle = '#5a4634'; ctx.lineWidth = 2; rr(x - w / 2, y - h, w, h, 9); ctx.fill(); ctx.stroke(); if (tail) { ctx.beginPath(); ctx.moveTo(x - 6, y - 1); ctx.lineTo(x, y + 7); ctx.lineTo(x + 6, y - 1); ctx.closePath(); ctx.fillStyle = '#fff'; ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.fillRect(x - 5, y - 3, 10, 3); } }
function pill(x, y, w, h, fill, stroke) { ctx.fillStyle = fill; ctx.strokeStyle = stroke; ctx.lineWidth = 3; rr(x, y, w, h, h / 2); ctx.fill(); ctx.stroke(); }

// ---------- scene ----------
function drawFloor() {
  const T = THEMES[LOC().theme];
  ctx.fillStyle = T.wall; ctx.fillRect(0, -200, W, LOBBY_FLOOR_Y + 200); ctx.fillStyle = T.wallTrim; ctx.fillRect(0, LOBBY_FLOOR_Y - 14, W, 14);
  for (let i = 0; i < 3; i++) { const x = 60 + i * 150; ctx.fillStyle = T.window; rr(x, 8, 70, 42, 8); ctx.fill(); ctx.strokeStyle = T.wallTrim; ctx.lineWidth = 4; ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + 8, 40); ctx.lineTo(x + 30, 14); ctx.stroke(); }
  // door with swing
  const dop = RM ? 0 : Math.sin(Math.min(1, doorT) * Math.PI) * 0.35; ctx.fillStyle = '#6f4e2f'; rr(DOOR.x - 34, 4, 68, 68, 10); ctx.fill(); ctx.fillStyle = '#3b2a1c'; rr(DOOR.x - 26, 12, 52, 60, 6); ctx.fill();
  ctx.save(); ctx.translate(DOOR.x - 26, 12); ctx.scale(1 - dop, 1); ctx.fillStyle = '#b07a46'; rr(0, 0, 52, 60, 6); ctx.fill(); ctx.fillStyle = '#f5e9c8'; rr(8, 8, 36, 24, 4); ctx.fill(); ctx.fillStyle = '#f5c542'; ctx.beginPath(); ctx.arc(42, 38, 3.5, 0, 7); ctx.fill(); ctx.restore();
  ctx.fillStyle = T.carpet; rr(DOOR.x - 40, LOBBY_FLOOR_Y - 2, 80, 60, 10); ctx.fill(); ctx.fillStyle = T.carpet2; rr(DOOR.x - 32, LOBBY_FLOOR_Y + 6, 64, 44, 8); ctx.fill();
  ctx.fillStyle = T.lobby; ctx.fillRect(0, LOBBY_FLOOR_Y, W, CORRIDOR_Y - LOBBY_FLOOR_Y); ctx.fillStyle = T.lobbyD;
  for (let y = LOBBY_FLOOR_Y; y < CORRIDOR_Y; y += 36) for (let x = ((y / 36) % 2) * 36; x < W; x += 72) { ctx.beginPath(); ctx.moveTo(x + 36, y); ctx.lineTo(x + 72, y + 18); ctx.lineTo(x + 36, y + 36); ctx.lineTo(x, y + 18); ctx.closePath(); ctx.fill(); }
  ctx.fillStyle = T.corridor; ctx.fillRect(0, CORRIDOR_Y, W, ROOMS_Y - CORRIDOR_Y); ctx.fillStyle = 'rgba(255,255,255,.18)'; for (let x = 0; x < W; x += 54) ctx.fillRect(x + 2, CORRIDOR_Y + 2, 50, ROOMS_Y - CORRIDOR_Y - 4);
  ctx.fillStyle = T.carpet; ctx.fillRect(0, CORRIDOR_Y + 18, W, 22); ctx.fillStyle = T.carpet2; ctx.fillRect(0, CORRIDOR_Y + 22, W, 14);
  ctx.fillStyle = T.rooms; ctx.fillRect(0, ROOMS_Y, W, SCENE_H - ROOMS_Y + 800); ctx.fillStyle = T.roomsD;
  for (let y = ROOMS_Y; y < SCENE_H + 800; y += 44) for (let x = ((y / 44) % 2) * 44; x < W; x += 88) { ctx.beginPath(); ctx.moveTo(x + 44, y); ctx.lineTo(x + 88, y + 22); ctx.lineTo(x + 44, y + 44); ctx.lineTo(x, y + 22); ctx.closePath(); ctx.fill(); }
  ctx.fillStyle = 'rgba(255,255,255,.18)'; for (const ax of AISLES) ctx.fillRect(ax - 5, ROOMS_Y, 10, SCENE_H - ROOMS_Y);
  text(LOC().emoji + ' ' + LOC().name, W / 2 + 20, LOBBY_FLOOR_Y - 32, 15, 'rgba(90,70,52,.55)', 'center', 900);
}
function drawLobbyProps() {
  const ding = RM ? 0 : Math.max(0, bellDing) * 0.12; drawShadow(DESK.x + 6, DESK.y - 10, 40); drawSprite('staff2', DESK.x + 6, DESK.y - 6, 52, false, 1 + Math.sin(now * 2) * 0.015 + ding);
  drawShadow(DESK.x, DESK.y + 34, 120); drawSprite('prop1', DESK.x, DESK.y + 36, 110);
  drawShadow(220, 150, 60); drawSprite('prop5', 220, 150, 86); drawShadow(392, 150, 70); drawSprite('prop4', 392, 150, 110);
  if (LOC().n >= 2) { drawShadow(RACK.x, RACK.y + 28, 76); drawSprite('prop3', RACK.x, RACK.y + 32, 64); for (let i = 0; i < 6; i++) { const h = rack.hooks[i]; if (h && !h.pending) { const p = hookPos(i); keyIcon(p.x, p.y + 4 + Math.sin(now * 3 + i) * 1.5, 0.7, 0.5); } } }
}
function drawSofas() {
  for (let i = 0; i < SOFAS.length; i++) {
    const s = SOFAS[i], on = S.seats > i * 2;
    if (!on) { ctx.setLineDash([5, 5]); ctx.strokeStyle = 'rgba(90,70,52,.25)'; ctx.lineWidth = 2; rr(s.x - 44, s.y - 30, 88, 56, 12); ctx.stroke(); ctx.setLineDash([]); continue; }
    let sc = 1; if (s.appear > 0) { s.appear = Math.max(0, s.appear - 0.025); sc = ease.outBack(1 - s.appear); }
    ctx.save(); ctx.translate(s.x, s.y + 18); ctx.scale(sc, sc); drawShadow(0, 2, 96); drawSprite('prop2', 0, 0, 78); ctx.restore();
    if (S.seats === i * 2 + 1) { ctx.setLineDash([4, 4]); ctx.strokeStyle = 'rgba(90,70,52,.5)'; ctx.lineWidth = 2; rr(s.x + 6, s.y - 20, 30, 30, 8); ctx.stroke(); ctx.setLineDash([]); }
  }
}
function drawBlocks() {
  const firstLocked = S.lv.slice(0, LOC().n).findIndex(v => v === 0), goal = LOC().goal;
  for (const b of BLOCKS) {
    const p = b.p, L = S.lv[p], unlocked = L > 0; b.visible = unlocked || (firstLocked >= 0 && p <= firstLocked + 1);
    if (!b.visible) { ctx.save(); ctx.globalAlpha = 0.22; ctx.setLineDash([6, 6]); ctx.strokeStyle = '#5a4634'; ctx.lineWidth = 2; rr(b.x, b.y, BLOCK_W, ROW_H - 10, 18); ctx.stroke(); ctx.setLineDash([]); text('?', b.x + BLOCK_W / 2, b.y + 90, 40, '#5a4634'); ctx.restore(); continue; }
    const pop = b.pop || 0, sc = 1 + pop * 0.06; let shx = 0; if (b.shakeT > 0) { b.shakeT -= 1 / 60; shx = Math.sin(b.shakeT * 60) * 4 * (b.shakeT / 0.3); }
    ctx.save(); ctx.translate(b.x + BLOCK_W / 2 + shx, b.y + 90); ctx.scale(sc, sc); ctx.translate(-(b.x + BLOCK_W / 2), -(b.y + 90));
    const goalDone = L >= goal; ctx.fillStyle = unlocked ? (goalDone ? '#eaf6dc' : '#f6ecd6') : 'rgba(255,255,255,.55)'; ctx.strokeStyle = popupBlock === b ? '#f0563f' : goalDone ? '#8fd35a' : '#d9c49a'; ctx.lineWidth = 3; if (!unlocked) ctx.setLineDash([7, 6]); rr(b.x, b.y, BLOCK_W, ROW_H - 10, 18); ctx.fill(); ctx.stroke(); ctx.setLineDash([]);
    text(SERVICES[p].emoji + ' ' + SERVICES[p].name, b.x + 10, b.y + 11, 12.5, '#5a4634', 'left');
    const n = worktopsAt(L);
    for (let k = 0; k < 4; k++) {
      const t = b.tiles[k];
      if (!unlocked) { if (k === 0) { ctx.save(); ctx.globalAlpha = .35; drawSprite('room' + (p + 1), b.x + BLOCK_W / 2, b.y + 128, 100); ctx.restore(); } continue; }
      if (k < n) {
        let ts = 1; if (t.appear > 0) { t.appear = Math.max(0, t.appear - 0.02); ts = ease.outBack(1 - t.appear); if (t.appear > 0.9) burst(t.x + 33, t.y + 50, 2, { colors: ['#fff', '#eadfca'], speed: 40, up: 30, g: 0, life: .5, r: 4 }); }
        if (t.ready > 0) { t.ready = Math.max(0, t.ready - 0.02); ts *= 1 + Math.sin(t.ready * Math.PI) * 0.08; }
        ctx.save(); ctx.translate(t.x + TILE / 2, t.y + TILE); ctx.scale(ts, ts); drawSprite('room' + (p + 1), 0, 0, TILE + 2); ctx.restore();
        if (t.ready > 0.5) { ctx.save(); ctx.globalAlpha = (t.ready - 0.5) * 2; text('✨', t.x + 10, t.y + 10, 14, '#000'); ctx.restore(); }
        if (t.busy) { const w = [...bells, ...keepers].find(a => a.tile === t && a.state === 'work'); if (w) { const f = 1 - w.t / w.tmax; ctx.strokeStyle = 'rgba(90,70,52,.25)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(t.x + TILE - 10, t.y + 10, 8, 0, 7); ctx.stroke(); ctx.strokeStyle = '#8fd35a'; ctx.beginPath(); ctx.arc(t.x + TILE - 10, t.y + 10, 8, -Math.PI / 2, -Math.PI / 2 + f * Math.PI * 2); ctx.stroke(); } }
        if (SERVICES[p].use === 'movie' && t.guest) { ctx.save(); ctx.globalAlpha = 0.18 + (RM ? 0 : Math.sin(now * 9) * 0.06); ctx.fillStyle = '#20304a'; rr(t.x + 2, t.y + 2, TILE - 4, TILE - 4, 10); ctx.fill(); ctx.restore(); }
      } else { ctx.setLineDash([4, 4]); ctx.strokeStyle = 'rgba(90,70,52,.3)'; ctx.lineWidth = 2; rr(t.x + 4, t.y + 4, TILE - 8, TILE - 8, 10); ctx.stroke(); ctx.setLineDash([]); text('Lv' + WT_LV[k], t.x + TILE / 2, t.y + TILE / 2, 12, 'rgba(90,70,52,.45)'); }
    }
    if (unlocked) {
      const inc = incomeAt(p, L) * S.mult[p] * globalMult(), tm = serveTime(p), perMin = inc / tm * 60 * n;
      ctx.fillStyle = 'rgba(255,255,255,.6)'; rr(b.x + 8, b.y + 156, BLOCK_W - 16, 16, 8); ctx.fill();
      coinIcon(b.x + 20, b.y + 164, 5.5); text(fmt(inc), b.x + 28, b.y + 164, 11.5, '#5a4634', 'left'); text('⏱' + (tm < 10 ? tm.toFixed(1) : Math.round(tm)) + 'с', b.x + BLOCK_W / 2 + 4, b.y + 164, 11, '#5a4634'); text('≈' + fmt(perMin) + '/м', b.x + BLOCK_W - 12, b.y + 164, 10.5, '#7a6a52', 'right');
      const ms = [10, 25, 50, 75, 100]; for (let i = 0; i < 5; i++) text('★', b.x + BLOCK_W - 58 + i * 11, b.y + 11, 10, L >= ms[i] ? '#f5c542' : 'rgba(90,70,52,.2)');
      const f = Math.min(1, L / goal); ctx.fillStyle = 'rgba(90,70,52,.15)'; rr(b.x + 20, b.y + 20, BLOCK_W - 40, 4, 2); ctx.fill(); ctx.fillStyle = goalDone ? '#8fd35a' : '#b78cf0'; rr(b.x + 20, b.y + 20, (BLOCK_W - 40) * f, 4, 2); ctx.fill(); text(goalDone ? '✓' : '→' + goal, b.x + BLOCK_W - 6, b.y + 22, 8, '#9a8b74', 'right');
    } else text('Откроет новый сервис', b.x + BLOCK_W / 2, b.y + 162, 11, '#7a6a52');
    const cost = priceNext(p, L), can = S.coins >= cost, bt = b.btn, pr = b.press ? 1 : 0;
    ctx.save(); ctx.translate(0, pr * 3); ctx.fillStyle = can ? '#5fa83a' : '#a39a8c'; rr(bt.x, bt.y + 4, bt.w, bt.h, 12); ctx.fill(); ctx.fillStyle = can ? '#8fd35a' : '#c9c1b4'; rr(bt.x, bt.y, bt.w, bt.h - (pr ? 3 : 0), 12); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.25)'; rr(bt.x + 4, bt.y + 3, bt.w - 8, 10, 6); ctx.fill();
    text(unlocked ? 'LV ' + L + ' → ' + (L + 1) : 'ОТКРЫТЬ', bt.x + bt.w / 2, bt.y + 11, 10.5, 'rgba(255,255,255,.9)'); coinIcon(bt.x + bt.w / 2 - 6 - fmt(cost).length * 4.2, bt.y + 26, 7); text(fmt(cost), bt.x + bt.w / 2 + 6, bt.y + 26, 15, '#fff', 'center', 900, 'rgba(0,0,0,.18)'); ctx.restore();
    if (can) { const pulse = 1 + Math.sin(now * 5) * 0.06; ctx.save(); ctx.translate(b.x + BLOCK_W - 10, b.y + 4); ctx.scale(pulse, pulse); ctx.fillStyle = '#f0563f'; ctx.beginPath(); ctx.arc(0, 0, 9, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); text('↑', 0, 0, 12, '#fff'); ctx.restore(); }
    ctx.restore();
  }
}
function drawPopup() {
  const b = popupBlock; if (!b || S.lv[b.p] === 0) return; const p = b.p, L = S.lv[p];
  const w = 250, h = 150, x = Math.max(8, Math.min(W - w - 8, b.x + BLOCK_W / 2 - w / 2)), y = b.y - h - 12;
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#d9c49a'; ctx.lineWidth = 3; rr(x, y, w, h, 16); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(b.x + BLOCK_W / 2 - 10, y + h); ctx.lineTo(b.x + BLOCK_W / 2, y + h + 10); ctx.lineTo(b.x + BLOCK_W / 2 + 10, y + h); ctx.closePath(); ctx.fillStyle = '#fff'; ctx.fill();
  text('Уровень ' + L, x + w / 2, y + 18, 15, '#5a4634'); text(SERVICES[p].emoji + ' ' + SERVICES[p].name, x + w / 2, y + 38, 13, '#7a6a52');
  for (let i = 0; i < 5; i++) text('★', x + w / 2 - 36 + i * 18, y + 60, 16, L >= [10, 25, 50, 75, 100][i] ? '#f5c542' : 'rgba(90,70,52,.2)');
  const nm = nextMilestone(L); if (nm) { const pm = prevMilestone(L), f = (L - pm) / (nm - pm); ctx.fillStyle = 'rgba(90,70,52,.12)'; rr(x + 24, y + 76, w - 72, 8, 4); ctx.fill(); ctx.fillStyle = '#b78cf0'; rr(x + 24, y + 76, (w - 72) * f, 8, 4); ctx.fill(); text(`${L}/${nm}`, x + w / 2, y + 80, 9, '#5a4634'); text('+1💎', x + w - 24, y + 80, 11, '#5ab7f0'); }
  const inc = incomeAt(p, L) * S.mult[p] * globalMult(), tm = serveTime(p);
  pill(x + 16, y + 94, 104, 24, '#f6ecd6', '#e5d6b4'); coinIcon(x + 30, y + 106, 7); text(fmt(inc), x + 44, y + 106, 12, '#5a4634', 'left');
  pill(x + 130, y + 94, 104, 24, '#f6ecd6', '#e5d6b4'); text('⏱ ' + (tm < 10 ? tm.toFixed(1) : Math.round(tm)) + 'с', x + 182, y + 106, 12, '#5a4634');
  text(`×${S.mult[p]} сервис · ×${globalMult().toFixed(2)} общий · ${worktopsAt(L)} номер(а) · цель Lv.${LOC().goal}`, x + w / 2, y + 132, 9.5, '#9a8b74');
}
function drawGuestInRoom(g) {
  const u = SERVICES[g.want].use, h = 50, ph = now * 2 + g.ph, t = g.tile;
  ctx.save(); ctx.translate(g.x, g.y);
  switch (u) {
    case 'sleep': { const breath = RM ? 0 : Math.sin(ph) * 1.2; ctx.translate(0, -16 + breath); drawSprite(g.sprite, 0, 0, 44, false, 1, 1, 0, 0.52); ctx.fillStyle = 'rgba(242,165,143,.92)'; rr(-19, -2, 38, 24, 8); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.95)'; rr(-19, -4, 38, 7, 3); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,.08)'; rr(-19, 16, 38, 6, 3); ctx.fill(); break; }
    case 'eat': case 'dine': { const chew = RM ? 1 : 1 + Math.sin(now * 9) * 0.04; drawSprite(g.sprite, 0, 0, h, false, chew); text(u === 'eat' ? '🥐' : '🍷', 18, -16, 14, '#000'); break; }
    case 'soak': case 'swim': { const bobb = RM ? 0 : Math.sin(ph) * 2; drawSprite(g.sprite, 0, -6 + bobb, h, false, 1, 1, 0, 0.42); ctx.strokeStyle = u === 'swim' ? '#f2a58f' : 'rgba(255,255,255,.7)'; ctx.lineWidth = u === 'swim' ? 5 : 3; ctx.beginPath(); ctx.ellipse(0, -14 + bobb * 0.5, 22, 7, 0, 0, 7); ctx.stroke(); break; }
    case 'gym': { const sq = RM ? 1 : 1 + Math.sin(now * 12) * 0.1; drawSprite(g.sprite, 0, 0, h, false, sq); text('💪', 18, -34, 13, '#000'); break; }
    case 'movie': { drawSprite(g.sprite, 0, 0, h, false, 1, 0.85); text('🍿', 16, -20, 13, '#000'); break; }
    case 'chill': { ctx.rotate(RM ? 0 : Math.sin(ph) * 0.06); drawSprite(g.sprite, 0, 0, h); text('🍹', 18, -20, 13, '#000'); break; }
    default: drawSprite(g.sprite, 0, 0, h);
  }
  ctx.restore();
  const f = 1 - g.t / g.tmax; ctx.fillStyle = 'rgba(255,255,255,.7)'; rr(g.x - 12, g.y + 2, 24, 4, 2); ctx.fill(); ctx.fillStyle = '#f2a58f'; rr(g.x - 12, g.y + 2, 24 * f, 4, 2); ctx.fill();
}
function drawActors() {
  const all = [...guests, ...bells, ...keepers].sort((a, b) => a.y - b.y);
  const bestHat = Object.keys(S.hats).length ? HATS.filter(h => S.hats[h.id]).sort((a, b) => b.bonus - a.bonus)[0] : null;
  for (const a of all) {
    if (a.state === 'stay') { drawGuestInRoom(a); continue; }
    const moving = a.path.length > 0, bobY = moving && !RM ? Math.abs(Math.sin(a.bob)) * 4 : 0, tilt = moving && !RM ? Math.sin(a.bob) * 0.06 : 0, breathe = 1 + Math.sin(now * 2 + a.id) * 0.015, h = a.type === 'guest' ? 50 : 54;
    drawShadow(a.x, a.y, 34);
    ctx.save(); ctx.translate(a.x, a.y - bobY); ctx.rotate(tilt); ctx.scale(a.sc, a.sc); let sq = a.sq * breathe; if (moving && !RM) sq *= 1 + Math.sin(a.bob) * 0.04; if (a.state === 'work' && !RM) sq *= 1 + Math.sin(a.bob * 2) * 0.05;
    drawSprite(a.sprite, 0, 0, h, a.facing < 0, sq); if (a.carry === 'key') keyIcon(16, -h * 0.55, 1, 0.4 + (RM ? 0 : Math.sin(now * 8) * 0.1));
    if (a.type === 'bell' && bestHat) text(bestHat.emoji, -2, -h - 2, 16, '#000');
    if (a.state === 'work') { const p = a.target ? a.target.want : 0; ctx.save(); ctx.translate(14, -h - 8 + (RM ? 0 : Math.sin(now * 6) * 2)); text(SERVICES[p].work, 0, 0, 15, '#000'); ctx.restore(); }
    ctx.restore();
    if (a.type === 'guest' && a.state === 'waiting') {
      const s = Math.min(1, (a.bubbleT || 0) / 0.26), e = ease.outBack(s), slow = a.wait > 15 && !RM ? Math.sin(now * 6) * 0.08 : 0;
      ctx.save(); ctx.translate(a.x + 18, a.y - h - 6); ctx.rotate(slow); ctx.scale(e, e); bubble(0, 0, 44, 34); text(SERVICES[a.want].emoji, 0, -17, 18, '#000');
      ctx.fillStyle = a.taken ? '#8fd35a' : '#f0563f'; ctx.beginPath(); ctx.arc(16, -30, 7, 0, 7); ctx.fill(); text(a.taken ? '✓' : '!', 16, -30, 9, '#fff'); ctx.restore();
    }
    if (a.state === 'takeOrder' || a.state === 'pickup' || a.state === 'hang') { const f = 1 - a.t; ctx.fillStyle = 'rgba(255,255,255,.8)'; rr(a.x - 14, a.y - h - 14, 28, 6, 3); ctx.fill(); ctx.fillStyle = '#8fd35a'; rr(a.x - 14, a.y - h - 14, 28 * f, 6, 3); ctx.fill(); }
    if (a.state === 'waitTile' || a.state === 'waitHook') { bubble(a.x + 14, a.y - h - 4, 30, 24); text('⏳', a.x + 14, a.y - h - 16, 13, '#000'); }
  }
}
function drawFX() {
  for (const p of particles) { const f = 1 - p.life / p.max; ctx.save(); ctx.globalAlpha = Math.min(1, f * 1.5); ctx.fillStyle = p.color; ctx.translate(p.x, p.y); if (p.shape === 'rect') { ctx.rotate(p.rot + p.life * 6); ctx.fillRect(-p.r, -p.r * .6, p.r * 2, p.r * 1.2); } else if (p.shape === 'txt') text(p.txt, 0, 0, 10 + (1 - f) * 8, p.color); else if (p.shape === 'spark') ctx.fillRect(-1.5, -1.5, 3, 3); else { ctx.beginPath(); ctx.arc(0, 0, p.r * (0.6 + f * 0.4), 0, 7); ctx.fill(); } ctx.restore(); }
  for (const b of bubbles) { const k = b.t / b.dur, e = ease.outBack(Math.min(1, k * 4)), fade = k > 0.75 ? 1 - (k - 0.75) * 4 : 1; ctx.save(); ctx.globalAlpha = fade; ctx.translate(b.x, b.y - k * 12); ctx.scale(e, e); bubble(0, 0, 30, 26); text(b.emoji, 0, -13, 14, '#000'); ctx.restore(); }
  for (const f of floats) { const k = f.t / f.dur; ctx.save(); ctx.globalAlpha = 1 - Math.pow(k, 2); const s = 1 + (1 - ease.outCubic(Math.min(1, k * 3))) * 0.3; ctx.translate(f.x, f.y - ease.outCubic(k) * 44); ctx.scale(s, s); text(f.text, 0, 0, f.size, f.color, 'center', 900, '#fff'); ctx.restore(); }
}
function drawHUD() {
  ctx.fillStyle = '#f6efe3'; ctx.fillRect(0, 0, W, HUD_H); ctx.fillStyle = '#d9c9a8'; ctx.fillRect(0, HUD_H - 4, W, 4);
  const pulse = 1 + hudCoinPulse * 0.12; ctx.save(); ctx.translate(120, 36); ctx.scale(pulse, pulse); ctx.translate(-120, -36);
  pill(14, 12, 212, 44, '#fff', '#d9c9a8'); coinIcon(38, 34, 15); hudCoinShown += (S.coins - hudCoinShown) * 0.25; if (Math.abs(S.coins - hudCoinShown) < 0.5) hudCoinShown = S.coins; text(fmt(hudCoinShown), 128, 34, 22, '#5a4634'); ctx.restore();
  const gm = globalMult(); pill(60, 58, 90, 20, gm > 1 ? '#dff3c4' : '#fff', '#d9c9a8'); text(Math.round(gm * 100) + '%', 105, 68, 11, '#3f8f2a');
  const gp = 1 + hudGemPulse * 0.12; ctx.save(); ctx.translate(300, 34); ctx.scale(gp, gp); ctx.translate(-300, -34); pill(238, 12, 128, 44, '#fff', '#d9c9a8'); text('💎', 262, 35, 20, '#000'); text(S.gems.toString(), 306, 34, 20, '#5a4634'); ctx.fillStyle = '#8fd35a'; ctx.beginPath(); ctx.arc(352, 34, 11, 0, 7); ctx.fill(); text('+', 352, 34, 16, '#fff'); ctx.restore();
  const bst = boosterMult() > 1; pill(376, 12, 150, 44, bst ? '#5ab7f0' : '#fff', bst ? '#3a86b8' : '#d9c9a8'); const rate = measuredRate();
  if (bst) { const left = Math.max(S.boostUntil, tokenActive() ? S.tokenUntil : 0) - Date.now(); text('×' + boosterMult().toFixed(1) + ' ' + fmtTime(left / 1000), 451, 27, 13, '#fff'); text('≈' + fmt(rate * 60) + '/мин', 451, 44, 12, '#fff'); } else { text('доход', 451, 27, 11, '#7a6a52'); text('≈' + fmt(rate * 60) + '/мин', 451, 44, 14, '#5a4634'); }
  text(`${LOC().emoji} ${LOC().name} · ${S.loc + 1}/${LOCS.length}`, 330, 70, 11, '#9a8b74');
  if (hot()) { pill(170, 58, 110, 20, '#f0563f', '#b83a28'); text('🔥 ' + fmtTime((S.hotUntil - Date.now()) / 1000), 225, 68, 11, '#fff'); }
  ctx.fillStyle = '#efe4cf'; ctx.fillRect(0, HUD_H - 50, W, 46);
}
function drawLeft() {
  for (const b of LEFT) {
    const pr = b.press ? 2 : 0; ctx.save(); ctx.translate(0, pr); pill(b.x, b.y, b.w, b.h, '#fff', '#d9c9a8'); text(b.label, b.x + 16, b.y + b.h / 2, b.id === 'info' ? 16 : 17, b.id === 'info' ? '#5a4634' : '#000'); text(b.id === 'bank' ? `${S.bank}/${BANK_CAP}` : b.sub, b.x + 30, b.y + b.h / 2 + 1, 8.5, '#5a4634', 'left'); ctx.restore();
    let badge = false; if (b.id === 'bank') badge = S.bank >= BANK_CAP; if (b.id === 'daily') badge = !S.daily.claimed; if (b.id === 'hot') badge = !hot() && Date.now() >= S.hotNext && S.lv[0] >= 5; if (b.id === 'gups') badge = GUPS.some((g, i) => (i === 0 || gup(GUPS[i - 1].id) > 0) && gup(g.id) < GUP_MAX && S.gems >= gupCost(gup(g.id)));
    if (badge) { ctx.fillStyle = '#f0563f'; ctx.beginPath(); ctx.arc(b.x + b.w - 4, b.y + 4, 7, 0, 7); ctx.fill(); text('!', b.x + b.w - 4, b.y + 4, 10, '#fff'); }
  }
  if (gemAdBtn) { const pulse = 1 + (RM ? 0 : Math.sin(now * 4) * 0.06); ctx.save(); ctx.translate(gemAdBtn.x, gemAdBtn.y); ctx.scale(pulse, pulse); pill(-28, -22, 56, 44, '#5ab7f0', '#3a86b8'); text('💎 ▶', 0, -4, 15, '#fff'); text('+3', 0, 12, 10, '#fff'); ctx.restore(); }
}
function drawBottom() {
  ctx.fillStyle = '#f6efe3'; ctx.fillRect(0, H - BOT_H, W, BOT_H); ctx.fillStyle = '#d9c9a8'; ctx.fillRect(0, H - BOT_H, W, 3);
  // location goal progress bar
  const pr = locProgress(); ctx.fillStyle = 'rgba(90,70,52,.15)'; rr(14, H - BOT_H + 8, W - 28, 8, 4); ctx.fill(); ctx.fillStyle = pr >= 1 ? '#8fd35a' : '#f2a58f'; rr(14, H - BOT_H + 8, (W - 28) * pr, 8, 4); ctx.fill(); text(`Все сервисы до Lv.${LOC().goal} · ${Math.round(pr * 100)}%`, W / 2, H - BOT_H + 12, 8.5, '#5a4634', 'center', 900, 'rgba(255,255,255,.8)');
  for (const b of BOTTOM) {
    const p = b.press ? 3 : 0, hotLU = b.id === 'hotel' && luLeft().some(u => S.coins >= u.price), trialsHot = b.id === 'trials' && QUESTS.some(q => (S.q[q.id] || 0) >= q.target && !S.q[q.id + '_c']), boostOn = b.id === 'boost' && boosterMult() > 1;
    const col = b.id === 'boost' ? ['#3a86b8', '#5ab7f0', '#fff'] : hotLU ? ['#5fa83a', '#8fd35a', '#fff'] : ['#a98f63', '#e8d3a6', '#5a4634'];
    ctx.save(); ctx.translate(0, p); ctx.fillStyle = col[0]; rr(b.x, b.y + 4, b.w, b.h, 16); ctx.fill(); ctx.fillStyle = col[1]; rr(b.x, b.y, b.w, b.h - p, 16); ctx.fill();
    const label = boostOn ? '⚡ ' + fmtTime((Math.max(S.boostUntil, tokenActive() ? S.tokenUntil : 0) - Date.now()) / 1000) : b.label;
    text(label, b.x + b.w / 2, b.y + b.h / 2, label.length > 9 ? 13 : 15, col[2]); ctx.restore();
    if (hotLU || trialsHot) { const pulse = 1 + Math.sin(now * 5) * 0.08; ctx.save(); ctx.translate(b.x + b.w - 6, b.y + 2); ctx.scale(pulse, pulse); ctx.fillStyle = '#f0563f'; ctx.beginPath(); ctx.arc(0, 0, 10, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); text('!', 0, 0, 13, '#fff'); ctx.restore(); }
  }
  if (toastT > 0) { ctx.save(); ctx.globalAlpha = Math.min(1, toastT); pill(60, H - BOT_H - 46, W - 120, 36, '#5a4634', '#5a4634'); text(toastMsg, W / 2, H - BOT_H - 28, 13, '#fff'); ctx.restore(); }
}
function drawTutorial() {
  if (S.loc > 0 && S.tut.hotel) return;
  let tx, ty, hint = null;
  if (!S.tut.buy) { const b = BLOCKS[0]; if (S.coins < priceNext(0, S.lv[0])) return; tx = b.btn.x + b.btn.w / 2 + 30; ty = b.btn.y + b.btn.h / 2 - cam.y + HUD_H; hint = 'Тапни, чтобы улучшить сервис'; }
  else if (!S.tut.hotel && luLeft().some(u => S.coins >= u.price)) { tx = BOTTOM[3].x + 40; ty = H - 60; hint = 'Открой «Апгрейды» и купи улучшение'; }
  else if (S.loc === 0 && !S.tut.lv10) hint = `Доведи «Койку» до 10 уровня (${S.lv[0]}/10)`;
  if (hint) { pill(W / 2 - 150, HUD_H + 14, 300, 30, 'rgba(255,255,255,.92)', '#d9c9a8'); text('💡 ' + hint, W / 2, HUD_H + 29, 12.5, '#5a4634'); }
  if (tx != null) { const bob = Math.sin(now * 6) * 6; ctx.save(); ctx.translate(tx + 14, ty + 26 + bob); ctx.rotate(-0.5); text('👆', 0, 0, 34, '#000'); ctx.restore(); }
}
function drawCoinsFly() { for (const c of flyCoins) if (c.t >= 0) coinIcon(c.x, c.y, 9 + Math.sin(c.t * 20) * 1.5); }

// ---------- loop ----------
let now = 0, last = performance.now() / 1000, spawnT = 0.5, earnWindow = [], luRefresh = 0, startT = 0;
function measuredRate() { const cut = now - 30; while (earnWindow.length && earnWindow[0][0] < cut) earnWindow.shift(); let s = 0; for (const e of earnWindow) s += e[1]; return s / Math.min(30, Math.max(5, now - startT)); }
function update(dt) {
  now += dt; if (toastT > 0) toastT -= dt; doorT = Math.max(0, doorT - dt * 1.6); bellDing = Math.max(0, bellDing - dt * 3);
  updateGuests(dt); updateBells(dt); updateKeepers(dt);
  for (let i = tweens.length - 1; i >= 0; i--) { const t = tweens[i]; t.t += dt; const k = Math.min(1, t.t / t.dur); t.obj[t.key] = t.from + (t.to - t.from) * t.fn(k); if (k >= 1) tweens.splice(i, 1); }
  for (let i = particles.length - 1; i >= 0; i--) { const p = particles[i]; p.life += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.life >= p.max) particles.splice(i, 1); }
  for (let i = floats.length - 1; i >= 0; i--) { floats[i].t += dt; if (floats[i].t >= floats[i].dur) floats.splice(i, 1); }
  for (let i = bubbles.length - 1; i >= 0; i--) { bubbles[i].t += dt; if (bubbles[i].t >= bubbles[i].dur) bubbles.splice(i, 1); }
  const hudTarget = { x: 38, y: 34 };
  for (let i = flyCoins.length - 1; i >= 0; i--) { const c = flyCoins[i]; c.t += dt; if (c.t < 0) continue; if (c.t < 0.22) { c.vy += 700 * dt; c.sx += c.vx * dt; c.sy += c.vy * dt; c.x = c.sx; c.y = c.sy; c.bx = c.x; c.by = c.y; } else { const k = Math.min(1, (c.t - 0.22) / c.dur), e = ease.inQuad(k); c.x = c.bx + (hudTarget.x - c.bx) * e; c.y = c.by + (hudTarget.y - c.by) * e; if (k >= 1) { flyCoins.splice(i, 1); hudCoinPulse = 1; burst(hudTarget.x, hudTarget.y, 3, { colors: ['#fff2a8', '#f5c542'], speed: 60, up: 20, g: 100, life: .35, r: 3 }); } } }
  hudCoinPulse = Math.max(0, hudCoinPulse - dt * 5); hudGemPulse = Math.max(0, hudGemPulse - dt * 4);
  if (trauma > 0) { trauma = Math.max(0, trauma - dt * 1.4); shakeT += dt * 30; }
  if (holdBtn) { holdT += dt; if (holdT > 0.45) { holdRep += dt; if (holdRep > 0.11) { holdRep = 0.0001; if (!buyLevel(holdBtn.p)) { holdBtn.press = 0; holdBtn = null; } } } }
  if (!ptr && Math.abs(cam.vy) > 1) { cam.y = clampCam(cam.y + cam.vy * dt); cam.vy *= Math.pow(0.02, dt); }
  // gem ad offer (chance from gem upgrade), lives 40s, every ~3 min
  if (Date.now() > S.gemAdNext) { S.gemAdNext = Date.now() + 180000; if (Math.random() < 0.11 + 0.01 * gup('gemAd') + 0.3) S.gemAdUntil = Date.now() + 40000; }
  gemAdBtn = Date.now() < S.gemAdUntil ? { x: W - 34, y: HUD_H + 150 } : null;
  if (Math.floor(now) !== Math.floor(now - dt) && Math.floor(now) % 5 === 0) save();
  luRefresh += dt; if (luRefresh > 0.5) { luRefresh = 0; if ($('hotelOverlay').classList.contains('show')) renderLU(); }
}
function render() {
  ctx.clearRect(0, 0, W, H);
  const sh = trauma * trauma, ox = RM ? 0 : Math.sin(shakeT * 1.7) * 10 * sh, oy = RM ? 0 : Math.sin(shakeT * 2.3) * 7 * sh;
  ctx.save(); ctx.beginPath(); ctx.rect(0, HUD_H, W, H - HUD_H - BOT_H); ctx.clip(); ctx.translate(ox, HUD_H - Math.round(cam.y) + oy);
  drawFloor(); drawSofas(); drawLobbyProps(); drawBlocks(); drawActors(); drawFX(); drawPopup(); ctx.restore();
  drawHUD(); drawLeft(); drawBottom(); drawCoinsFly(); drawTutorial();
  if (loaded < ASSET_NAMES.length) { ctx.fillStyle = 'rgba(246,239,227,.9)'; ctx.fillRect(0, 0, W, H); text('Еноты заселяются… ' + Math.round(loaded / ASSET_NAMES.length * 100) + '%', W / 2, H / 2, 22, '#5a4634'); }
}
function frame() { const t = performance.now() / 1000; const dt = Math.min(0.05, t - last); last = t; update(dt); render(); requestAnimationFrame(frame); }
function fit() {
  const stage = $('stage'), sw = innerWidth, shh = innerHeight; H = Math.round(Math.max(820, Math.min(1200, W * shh / sw))); layoutBottom();
  stage.style.height = H + 'px'; cvs.style.height = H + 'px'; cam.y = clampCam(cam.y); const s = Math.min(sw / W, shh / H);
  stage.style.transform = `translate(${(sw - W * s) / 2}px,${(shh - H * s) / 2}px) scale(${s})`;
  const dpr = Math.min(3, devicePixelRatio || 1) * s; cvs.width = Math.round(W * dpr); cvs.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  document.body.style.background = s * W < sw - 10 ? '#2b2520' : '#e9e3d9';
}
addEventListener('resize', fit);

// ---------- boot ----------
load(); const cheat = /cheat=(\d+)/.exec(location.search); if (cheat) S.coins += parseFloat(cheat[1]); const gch = /gems=(\d+)/.exec(location.search); if (gch) S.gems += parseInt(gch[1]);
buildBlocks(); fit(); renderLU(true); window.__RI = { S, guests, bells, keepers, LOCS, startLocation, buyLevel, LOC };
const away = (Date.now() - (S.last || Date.now())) / 1000;
if (away > 60 && S.locEarned > 0) { const amt = incomeRateTheory() / boosterMult() * Math.pow(1.15, gup('offInc')) * Math.min(away, 2 * 3600 * Math.pow(1.2, gup('offDur'))) * 0.35; if (amt >= 1) openOffline(amt, Math.min(away, 7200 * Math.pow(1.2, gup('offDur')))); }
checkDaily();
addEventListener('visibilitychange', () => { if (document.hidden) save(); });
requestAnimationFrame(frame);
})();
