'use strict';
/* Cat Hotel ISO v3: новый арт ChatGPT (отель на весь экран, большое лобби, стена между угловыми номерами), зона ожидания
   с креслами (их становится больше с каждой открытой точкой, ожидающие гости сидят), гости спят в кроватях номеров.
   v2: звёзд максимум 5; в комнату заезжает один гость или семья; камера с зумом и свайпом. Баланс Location_W1_L7.
   Режимы: 1 = Original (полный баланс: уровни 1..250, 116 улучшений), 2 = Quick (темп playable-рекламы: 3 уровня на точку). */
const W = 1080, WH = 1920, K = META3.K, OY = META3.OY, A = 'v1/assets/', A3 = 'v3/assets/';   // HUD и кадры гостей общие с v1, сцена своя
const kp = (x, y) => ({ x: x * K, y: y * K + OY });   // пиксели арта (1024x1536) -> мир
const $ = id => document.getElementById(id);
const rnd = (a, b) => a + Math.random() * (b - a);

/* ---------- точки (порядок = порядок открытия по балансу) ---------- */
const PROPS = [
  { id: 'L7_Prop1', kind: 'room', name: 'Standard Room', acc: 'A1', door: [180, 618], anchor: [120, 300] },
  { id: 'L7_Prop2', kind: 'svc', name: 'Luggage Service', acc: 'svL', anchor: [350, 500], slots: [[262, 706], [318, 716], [206, 694], [372, 718]] },
  { id: 'L7_Prop3', kind: 'room', name: 'Comfort Room', acc: 'A2', door: [335, 500], anchor: [290, 195] },
  { id: 'L7_Prop4', kind: 'svc', name: 'Dry Cleaning', acc: 'svD', anchor: [585, 475], slots: [[565, 762], [628, 768], [690, 758], [505, 748]] },
  { id: 'L7_Prop5', kind: 'room', name: 'Deluxe Room', acc: 'A3', door: [458, 408], anchor: [440, 110] },
  { id: 'L7_Prop6', kind: 'svc', name: 'Housekeeping', acc: 'svH', anchor: [745, 650], slots: [[705, 882], [768, 888], [830, 874], [645, 872]] },
  { id: 'L7_Prop7', kind: 'room', name: 'Luxury Suite', acc: 'A4', door: [570, 408], anchor: [590, 110] },
  { id: 'L7_Prop8', kind: 'svc', name: 'Room Service', acc: 'svR', anchor: [880, 765], slots: [[832, 1004], [895, 1010], [958, 1000], [772, 994]] },
  { id: 'L7_Prop9', kind: 'room', name: 'Royal Penthouse', acc: 'A5', door: [688, 503], anchor: [740, 195] },
  { id: 'L7_Prop10', kind: 'room', name: 'Paw Spa', acc: 'A6', door: [843, 622], anchor: [915, 300], slots: [[812, 468], [800, 418], [928, 384], [985, 400]] },
];
PROPS[9].shared = true;   // спа общее: несколько гостей сразу
const PARTY = i => PROPS[i].kind === 'room' && !PROPS[i].shared;   // номер: один заезд за раз (одиночка или семья)
const BIG = [2, 4, 6, 8];   // номера с большой кроватью: только семьи; Standard (0): только одиночки
/* подушки кроватей по стадиям отделки S0..S5 (пиксели арта): спящий гость кладёт голову сюда; у семьи вторая подушка */
const BEDS = {
  0: [[[60, 402]], [[52, 407]], [[50, 387]], [[65, 392]], [[60, 392]], [[60, 392]]],
  2: [[[235, 285], [265, 267]], [[225, 287], [265, 270]], [[220, 272], [260, 257]], [[230, 280], [267, 260]], [[230, 282], [270, 262]], [[230, 282], [270, 262]]],
  4: [[[380, 197], [415, 182]], [[380, 190], [417, 180]], [[385, 185], [422, 170]], [[385, 197], [415, 185]], [[385, 195], [425, 185]], [[385, 197], [425, 185]]],
  6: [[[617, 187], [647, 200]], [[605, 190], [635, 202]], [[595, 177], [630, 187]], [[605, 183], [635, 200]], [[602, 207], [635, 215]], [[597, 202], [645, 210]]],
  8: [[[765, 272], [795, 290]], [[760, 272], [795, 292]], [[755, 250], [787, 270]], [[757, 252], [782, 270]], [[757, 250], [792, 257]], [[760, 245], [790, 260]]],
};
const BED_FLIP = { 6: true, 8: true };   // номера у правой стены: кровать зеркально
PROPS.forEach((p, i) => { p.i = i; p.g = META3.gens[i + 1]; p.a = kp(...p.anchor); p.s = (p.slots || []).map(s => kp(...s)); if (p.door) p.d = kp(...p.door); });

/* ---------- граф дорожек в лобби ---------- */
const NODES = {
  out: [512, 1700], q0: [512, 1262], q1: [512, 1328], q2: [512, 1394], q3: [512, 1460],   // очередь к стойке линией по коврику
  exL: [425, 1290], exLo: [425, 1700], exR: [600, 1290], exRo: [600, 1700],                // уходящие гости идут по бокам очереди
  dl: [400, 1222], dr: [625, 1222], l1: [215, 1215], l3: [205, 1080], w1: [300, 985], r1: [815, 1215],
  hubR: [792, 1052], hubC: [600, 905], n1: [470, 790], m2: [455, 600], svL: [262, 760], svD: [600, 800], svH: [740, 920], svR: [880, 1045],
  A1: [215, 660], A2: [365, 537], A3: [478, 447], A4: [552, 447], A5: [662, 542], A6: [815, 662],
};
const EDGES = 'out-q3 q3-q2 q2-q1 q1-q0 q0-dl q0-dr dl-l1 dr-r1 l1-l3 l3-w1 w1-hubC r1-hubR hubR-hubC hubC-n1 n1-m2 m2-A2 m2-A3 A1-A2 A3-A4 A4-A5 A5-A6 l3-svL svL-A1 n1-svD hubC-svD hubC-svH hubR-svH hubR-svR dl-exL exL-exLo dr-exR exR-exRo';
const NP = {}, ADJ = {};
for (const k in NODES) { NP[k] = kp(...NODES[k]); ADJ[k] = []; }
EDGES.split(' ').forEach(e => { const [a, b] = e.split('-'); ADJ[a].push(b); ADJ[b].push(a); });
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function route(a, b) {   // кратчайший путь по графу (Дейкстра, граф маленький)
  const d = { [a]: 0 }, prev = {}, done = new Set(), q = [a];
  while (q.length) {
    q.sort((x, y) => d[x] - d[y]); const n = q.shift(); if (done.has(n)) continue; done.add(n); if (n === b) break;
    for (const m of ADJ[n]) { const nd = d[n] + dist(NP[n], NP[m]); if (d[m] === undefined || nd < d[m]) { d[m] = nd; prev[m] = n; q.push(m); } }
  }
  const out = []; for (let n = b; n !== undefined; n = prev[n]) out.unshift(n); return out;
}
const SPOTS = ['q0', 'q1', 'q2', 'q3'];
const exitRoute = from => { const a = route(from, 'exLo'), b = route(from, 'exRo'); const len = r => r.reduce((s, n, i) => s + (i ? dist(NP[r[i - 1]], NP[n]) : 0), 0); return len(a) <= len(b) ? a : b; };

/* ---------- зона ожидания: 8 кресел на ковре слева, 2 ряда по 4 вдоль диагонали пола, лицом к стойке (вправо-вниз).
   Подход к креслу: от центра лобби вдоль ряда справа (проход перед рядом), потом в кресло. Ревью арт-лида 2026-12-07. */
const CU = [87.2, -43.6], ROWS0 = [[128, 1025.5], [116.6, 932.6]];   // шаг вдоль ряда; первое кресло переднего и заднего ряда (пиксели арта)
const chairArt = (r, c) => [ROWS0[r][0] + c * CU[0], ROWS0[r][1] + c * CU[1]];
const CH_ORDER = [[0, 1], [0, 2], [0, 3], [0, 0], [1, 1], [1, 2], [1, 0], [1, 3]];   // порядок появления: передний ряд от центра, потом задний
const CHAIRS = CH_ORDER.map(([r, c]) => {
  const a = chairArt(r, c), e = chairArt(r, 3);
  return { r, c, p: kp(...a), lane: kp(a[0] + 44, a[1] + 22), inR: kp(e[0] + CU[0] * 0.9 + 44, e[1] + CU[1] * 0.9 + 22), who: null };
});
const RUG = { x: 268, y: 874, w: 530 };   // ковёр под креслами (центр в пикселях арта, ширина в мире)
const chairCount = () => Math.min(CHAIRS.length, 2 + S.lv.filter(l => l > 0).length);   // 2 кресла + по одному за каждую открытую точку (до 8)

/* ---------- баланс ---------- */
const ROWS = i => BAL_P[PROPS[i].id];
function segOf(i, L) { let s = ROWS(i)[0]; for (const r of ROWS(i)) if (r[0] <= L) s = r; return s; }
function priceTo(i, L) { const ex = ROWS(i).find(r => r[0] === L && r[1] > 0); if (ex) return ex[1]; const s = segOf(i, L); return s[7] * Math.exp(s[8] * L); }
function incomeAt(i, L) {
  const ex = ROWS(i).find(r => r[0] === L && !r[6] && r[2] > 0); if (ex) return ex[2];
  const s = segOf(i, L), n = ROWS(i).find(r => r[0] > L);
  if (n && n[9] > 0 && s[9] > 0) return s[9] * Math.pow(n[9] / s[9], (L - s[0]) / (n[0] - s[0]));
  return s[9] * Math.exp(s[10] * (L - s[0]));
}
const MILES = [10, 25, 50, 75, 100, 150, 200, 250];
const QU = [1, 12, 45, 140, 400, 1100, 3000, 8000, 21000, 55000];   // Quick: цена открытия точки
const CFG = {
  1: { key: 'orig', label: 'Original', maxLv: 250, miles: MILES, stars: [10, 25, 50, 75, 100], ups: BAL_U, save: 'cathotel_iso_v1_orig',
    price: priceTo, income: incomeAt, time: i => ROWS(i)[0][4], slots: (i, L) => L < 1 ? 0 : segOf(i, L)[3],
    stage: L => [10, 25, 50, 75, 100].filter(m => L >= m).length, gems: (i, L) => { const r = ROWS(i).find(r => r[0] === L); return r ? r[5] : 0; },
    seats0: +BAL_C.StartSeatCount, waiters0: 1, workers0: 1, walk: 2.1 * 115, checkin: 1, spawn: [0.35, 0.8], boost: 600, start: +BAL_C.StartSC },
  2: { key: 'quick', label: 'Quick', maxLv: 3, miles: [2, 3], stars: [2, 3], save: null,
    ups: [[1, 'ExtraCustomer', '', 6, 40], [2, 'AllPropSpeed', '', 2, 500], [3, 'AllPropIncome', '', 2, 4000]],
    price: (i, L) => QU[i] * [1, 2, 5][L - 1], income: (i, L) => Math.max(2, QU[i] * QK) * [1, 2.2, 5][L - 1], time: i => 1 + 0.2 * i,
    slots: (i, L) => Math.min(3, L), stage: L => [0, 1, 3, 5][L] || 0, gems: (i, L) => L > 1 ? 1 : 0,
    seats0: 5, waiters0: 4, workers0: 99, walk: 2.1 * 115 * 2, checkin: 0.3, spawn: [0.25, 0.45], boost: 20, start: 1 },
};
let QK = 1.4;   // Quick: доход гостя = цена открытия точки x QK (подобрано ботом: около минуты на весь отель)
let MODE = 1, C = CFG[1];

/* ---------- состояние ---------- */
let S, E, guests = [], fx = [], floats = [], T = 0, SPEED = 1, spawnT = 0, dirty = true, running = false, won = false, winT = 0;
let slotBusy, spotBusy, workersBusy = 0, earnLog = [], idleT = 0, sheetI = -1, lastBuyT = -9;
function fresh() { return { coins: C.start, gems: 0, lv: PROPS.map(() => 0), up: [], boostUntil: 0, earned: 0, served: 0, done: {} }; }
function load() { if (!C.save) return null; try { const s = JSON.parse(localStorage.getItem(C.save)); if (s && s.lv && s.lv.length === 10) return s; } catch (e) { } return null; }
function save() { if (!C.save) return; try { localStorage.setItem(C.save, JSON.stringify(S)); } catch (e) { } }
function eff() {
  const e = { seats: C.seats0, waiters: C.waiters0, workers: C.workers0, spd: PROPS.map(() => 1), inc: PROPS.map(() => 1), all: 1, wSpd: 1, waSpd: 1 };
  for (const id of S.up) {
    const u = C.ups.find(u => u[0] === id); if (!u) continue; const [, t, p, v] = u, pi = PROPS.findIndex(o => o.id === p);
    if (t === 'ExtraCustomer') e.seats += v;
    else if (t === 'ExtraWorker') p === 'Waiter' ? e.waiters += v : e.workers += v;
    else if (t === 'PropSpeed') e.spd[pi] *= v;
    else if (t === 'PropIncome') e.inc[pi] *= v;
    else if (t === 'WorkerSpeedBonus') p === 'Waiter' ? e.waSpd += v : e.wSpd += v;
    else if (t === 'AllPropIncome') e.all *= v;
    else if (t === 'AllPropSpeed') e.spd = e.spd.map(s => s * v);
  }
  if (MODE === 2) e.seats += S.lv.filter(l => l > 0).length;
  e.seats = Math.min(20, e.seats); return e;
}
const boostOn = () => T < S.boostUntil;
const serveIncome = i => C.income(i, S.lv[i]) * E.inc[i] * E.all * (boostOn() ? 2 : 1);
const stayIncome = i => serveIncome(i) * (PARTY(i) ? C.slots(i, S.lv[i]) : 1);   // заезд оплачивает все места номера (темп дохода как в балансе)
const cookTime = i => C.time(i) / E.spd[i];
const canOpen = i => i === 0 || S.lv[i - 1] > 0;
const nextPrice = i => S.lv[i] >= C.maxLv ? Infinity : C.price(i, S.lv[i] + 1);
const SUF = ['', 'K', 'M', 'B', 'T', 'aa', 'ab', 'ac', 'ad', 'ae', 'af', 'ag', 'ah', 'ai'];
function fmt(n) {
  if (!isFinite(n)) return 'MAX';
  if (n < 1000) return n < 10 && n % 1 ? n.toFixed(1) : Math.floor(n).toString();
  let i = 0; while (n >= 1000 && i < SUF.length - 1) { n /= 1000; i++; }
  return (n >= 100 ? n.toFixed(0) : n >= 10 ? n.toFixed(1) : n.toFixed(2)).replace(/\.0+$|(\.\d*?)0+$/, '$1') + SUF[i];
}

/* ---------- картинки ---------- */
const IMG = {};
function img(name, file, base) { const im = new Image(); im.src = (base || A) + (file || name + '.webp'); IMG[name] = im; return im; }
img('bg', 'bg.webp', A3); img('garden', 'garden.jpg', A3); img('chair', 0, A3); img('rug', 0, A3);
['title', 'coin', 'gem', 'stats', 'boost', 'upg', 'tag', 'up', 'lock', 'spark', 'puff', 'coinico', 'gemico', 'hand'].forEach(n => img(n)); img('gear', 0, A3);
for (let g = 1; g <= 10; g++) { img('ico' + g); for (let s = 0; s < META3.gens[g].stages; s++) img(`gen${g}_${s}`, 0, A3); }
for (let c = 0; c < META.guests; c++) { for (let f = 0; f < 6; f++) img(`g${c}_${f}`); img('sit' + c, 0, A3); img('sl' + c, 0, A3); }
const ready = () => Object.values(IMG).every(i => i.complete && i.naturalWidth);

/* ---------- звук (короткие синтезированные сигналы) ---------- */
let AC = null;
function beep(f, d = 0.07, type = 'sine', v = 0.05, slide = 0) {
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume();
    const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime;
    o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(f * slide, t + d);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + d + 0.02);
  } catch (e) { }
}
const SND = { coin: () => beep(1250, 0.06, 'triangle', 0.035, 1.3), tap: () => beep(520, 0.05, 'square', 0.03), up: () => { beep(660, 0.09, 'triangle', 0.06, 1.5); setTimeout(() => beep(990, 0.12, 'triangle', 0.05, 1.3), 70); }, no: () => beep(180, 0.1, 'sawtooth', 0.03, 0.7), win: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, 0.22, 'triangle', 0.07), i * 120)) };

/* ---------- холст и масштаб ---------- */
const cv = $('cv'), ctx = cv.getContext('2d'), phone = $('phone');
let CH = 1920, WY = 0;   // высота холста и сдвиг мира по вертикали (лишняя высота высокого экрана: до 130 сверху, остальное вниз, там дорожка через сад)
/* камера: зум 1..1.8 (по умолчанию 1: отель целиком на экране), свайп двигает, щипок и колесо меняют зум */
const cam = { z: 1, x: W / 2, y: 960, tx: null, ty: null }, ZMIN = 1, ZMAX = 1.8;
function clampCam() { const hw = W / (2 * cam.z), hh = CH / (2 * cam.z); cam.x = Math.max(hw, Math.min(W - hw, cam.x)); cam.y = Math.max(hh, Math.min(CH - hh, cam.y)); }
function setZoom(z, px, py) { z = Math.max(ZMIN, Math.min(ZMAX, z)); const wx = (px - W / 2) / cam.z + cam.x, wy = (py - CH / 2) / cam.z + cam.y; cam.z = z; cam.x = wx - (px - W / 2) / z; cam.y = wy - (py - CH / 2) / z; clampCam(); }
function focus(i, snap) { const p = PROPS[i]; cam.tx = p.a.x; cam.ty = WY + p.a.y + 120; { const hw = W / (2 * cam.z), hh = CH / (2 * cam.z); cam.tx = Math.max(hw, Math.min(W - hw, cam.tx)); cam.ty = Math.max(hh, Math.min(CH - hh, cam.ty)); } if (snap) { cam.x = cam.tx; cam.y = cam.ty; cam.tx = cam.ty = null; clampCam(); } }
const toScreen = (wx, wy) => [(wx - cam.x) * cam.z + W / 2, (wy + WY - cam.y) * cam.z + CH / 2];
const nextTarget = () => { const i = S.lv.findIndex(l => l < 1); return i < 0 ? -1 : i; };
function fit() {
  const r = phone.getBoundingClientRect(); if (!r.width) return;
  const ratio = r.height / r.width;
  if (ratio >= 16 / 9) { CH = Math.round(W * ratio); cv.style.width = r.width + 'px'; cv.style.height = r.height + 'px'; phone.style.setProperty('--u', r.width / W + 'px'); }
  else { CH = 1920; const w = r.height * 9 / 16; cv.style.width = w + 'px'; cv.style.height = r.height + 'px'; phone.style.setProperty('--u', w / W + 'px'); }
  cv.width = W; cv.height = CH; WY = CH > WH ? Math.round(Math.min(130, (CH - WH) * 0.3)) : 0; clampCam();
  const oy = Math.max(kp(0, 1700).y, CH - WY + 60); NP.out.y = NP.exLo.y = NP.exRo.y = oy;   // гости появляются и уходят за нижним краем экрана
}
addEventListener('resize', fit);
const scene = document.createElement('canvas'); scene.width = W; scene.height = META3.BGH; const sx = scene.getContext('2d');
const stageOf = i => PROPS[i].g.stages > 1 ? Math.min(PROPS[i].g.stages - 1, C.stage(S.lv[i])) : 0;
function renderScene() {   // фон + номера (сервисы рисуются вместе с гостями: гость за тележкой прячется за ней)
  sx.clearRect(0, 0, W, scene.height); sx.drawImage(IMG.bg, 0, 0);
  { const im = IMG.rug, h = RUG.w * im.naturalHeight / im.naturalWidth, c = kp(RUG.x, RUG.y); sx.drawImage(im, c.x - RUG.w / 2, c.y - h / 2, RUG.w, h); }
  PROPS.forEach((p, i) => { if (S.lv[i] >= 1 && p.kind === 'room') sx.drawImage(IMG[`gen${i + 1}_${stageOf(i)}`], p.g.x, p.g.y); });
  dirty = false;
}

/* ---------- гости ---------- */
const GS = META3.GS;   // рост гостя в мире
function addGuest() {
  const k = spotBusy.lastIndexOf(true) + 1; if (k >= SPOTS.length) return;   // в хвост очереди
  const used = seatsUsed(), fam = BIG.some(i => S.lv[i] > 0) && E.seats - used >= 2 && Math.random() < 0.55;
  spotBusy[k] = true;
  const g = { c: Math.floor(Math.random() * META.guests), x: NP.out.x + rnd(-14, 14), y: NP.out.y, path: [], st: 'in', spot: k, node: 'out', t: 0, wt: Math.random(), fx: 1, back: true, a: 1, order: -1, slot: -1, sc: 1, chair: -1, chair2: -1 };
  if (fam) { let c2 = g.c; while (c2 === g.c) c2 = Math.floor(Math.random() * META.guests); g.mate = { c: c2, x: g.x + 24, y: g.y + 30, fx: 1, back: true, wt: Math.random(), moving: false }; g.trail = []; }
  walkTo(g, route('out', SPOTS[k])); guests.push(g);
}
const seatsUsed = () => guests.reduce((a, g) => a + (g.st !== 'leave' ? (g.mate ? 2 : 1) : 0), 0);
/* кресла: одиночке одно, семье два соседних в одном ряду (ведущий садится дальше по проходу, спутник рядом) */
function freeChairs(n) {
  const N = chairCount();
  for (let k = 0; k < N; k++) {
    if (CHAIRS[k].who) continue; if (n === 1) return [k];
    for (let j = 0; j < N; j++) { const a = CHAIRS[k], b = CHAIRS[j]; if (j !== k && !b.who && b.r === a.r && Math.abs(b.c - a.c) === 1) return b.c > a.c ? [j, k] : [k, j]; }
  }
  return null;
}
function toChair(g) {
  const ks = freeChairs(g.mate ? 2 : 1); if (!ks) return false;
  const ch = CHAIRS[ks[0]]; ch.who = g; g.chair = ks[0]; if (ks.length > 1) { CHAIRS[ks[1]].who = g; g.chair2 = ks[1]; }
  if (g.spot >= 0) { spotBusy[g.spot] = false; g.spot = -1; }
  walkTo(g, route(g.node, 'hubC'), { x: ch.inR.x, y: ch.inR.y }); g.path.push({ x: ch.lane.x, y: ch.lane.y }, { x: ch.p.x, y: ch.p.y });
  g.st = 'toChair'; return true;
}
function leaveChair(g) {   // встать: по проходу между рядами направо, к центру лобби
  const ch = CHAIRS[g.chair]; ch.who = null; if (g.chair2 >= 0) CHAIRS[g.chair2].who = null;
  g.chair = g.chair2 = -1; g.mt = null; if (g.mate) g.mate.sit = false;
  g.node = 'hubC'; return [{ x: ch.lane.x, y: ch.lane.y }, { x: ch.inR.x, y: ch.inR.y }, { x: NP.hubC.x, y: NP.hubC.y, n: 'hubC' }];
}
function stepMate(g, dt, speed) {   // спутник семьи идёт следом за ведущим
  const m = g.mate; if (!m) return;
  if (g.mp) { m.x = g.mp.x; m.y = g.mp.y; m.moving = false; m.back = false; m.fx = -g.fx; return; }
  if (g.mt) {   // идёт к своему креслу и садится
    const dx = g.mt.x - m.x, dy = g.mt.y - m.y, d = Math.hypot(dx, dy), s = speed * dt;
    if (d > 1.5) { m.moving = true; m.back = dy < -0.01; m.fx = m.back ? (dx < 0 ? -1 : 1) : (dx > 0 ? -1 : 1); if (d <= s) { m.x = g.mt.x; m.y = g.mt.y; } else { m.x += dx / d * s; m.y += dy / d * s; } m.wt += dt * 7; }
    else { m.moving = false; m.sit = true; }
    return;
  }
  let tx, ty;
  if (g.path.length) { g.trail.push({ x: g.x, y: g.y }); while (g.trail.length > 1 && dist(g.trail[0], g) > 46) g.trail.shift(); tx = g.trail[0].x; ty = g.trail[0].y; }
  else { g.trail.length = 0; tx = g.x + 24; ty = g.y + 22; }
  const dx = tx - m.x, dy = ty - m.y, d = Math.hypot(dx, dy), s = speed * 1.12 * dt;
  if (d > 1.5) { m.moving = true; m.back = dy < -0.01; m.fx = m.back ? (dx < 0 ? -1 : 1) : (dx > 0 ? -1 : 1); if (d <= s) { m.x = tx; m.y = ty; } else { m.x += dx / d * s; m.y += dy / d * s; } m.wt += dt * 7; }
  else { m.moving = false; m.back = g.back; m.fx = g.fx; }
}
function walkTo(g, nodes, extra) { g.path = nodes.slice(1).map(n => ({ x: NP[n].x, y: NP[n].y, n })); if (extra) g.path.push(extra); }
function pickOrder(g) {
  const open = PROPS.filter(p => S.lv[p.i] > 0 && (!PARTY(p.i) || (g.mate ? BIG.includes(p.i) : p.i === 0))); if (!open.length) return -1;
  if (g.order < 0) g.order = open[Math.floor(Math.random() * open.length)].i;
  const free = i => { const p = PROPS[i], n = PARTY(i) ? 1 : C.slots(i, S.lv[i]); const k = slotBusy[i].findIndex((b, j) => j < n && !b); if (k < 0) return -1; if (p.kind === 'svc' && workersBusy >= E.workers) return -1; return k; };
  let i = g.order, k = free(i);
  if (k < 0 && g.t > 1.2) { const alt = open.map(p => p.i).filter(j => free(j) >= 0); if (alt.length) { i = alt[Math.floor(Math.random() * alt.length)]; k = free(i); } }
  if (k < 0) return -1;
  g.order = i; g.slot = k; slotBusy[i][k] = true; if (PROPS[i].kind === 'svc') workersBusy++;
  return i;
}
function stepGuest(g, dt) {
  const speed = C.walk * (1 + (E.wSpd - 1) * 0.5);
  stepMate(g, dt, speed);
  if (g.path.length) {
    const p = g.path[0], dx = p.x - g.x, dy = p.y - g.y, d = Math.hypot(dx, dy), s = speed * dt;
    if (d > 0.5) { g.back = dy < -0.01; g.fx = g.back ? (dx < 0 ? -1 : 1) : (dx > 0 ? -1 : 1); }
    if (d <= s) { g.x = p.x; g.y = p.y; if (p.n) g.node = p.n; g.path.shift(); } else { g.x += dx / d * s; g.y += dy / d * s; }
    g.wt += dt * 7; return;
  }
  const p = PROPS[g.order];
  if ((g.st === 'ask' || g.st === 'wait') && g.spot > 0 && !spotBusy[g.spot - 1]) {   // очередь продвигается вперёд
    spotBusy[g.spot] = false; g.spot--; spotBusy[g.spot] = true; walkTo(g, [g.node, SPOTS[g.spot]]); return;
  }
  switch (g.st) {
    case 'in': g.st = 'ask'; g.t = 0; g.back = true; break;
    case 'ask':   // ждём свободного портье: регистрируются первые в очереди
      if (g.spot < E.waiters && guests.filter(o => o.st === 'checkin').length < E.waiters) { g.st = 'checkin'; g.t = 0; }
      break;
    case 'checkin': g.t += dt; if (g.t >= C.checkin / E.waSpd) { g.st = 'wait'; g.t = 0; g.order = -1; } break;
    case 'wait':     // стоит у стойки: свободна точка — идёт туда, иначе садится в свободное кресло
    case 'sit': {    // сидит в кресле, пока не освободится точка
      g.t += dt; const i = pickOrder(g);
      if (i < 0) { if (g.st === 'wait' && g.t > 0.3) toChair(g); break; }
      let pre = [];
      if (g.st === 'sit') pre = leaveChair(g); else { spotBusy[g.spot] = false; g.spot = -1; }
      const q = PROPS[i];
      if (q.kind === 'room') { walkTo(g, route(g.node, q.acc), { x: q.d.x, y: q.d.y }); g.st = 'toDoor'; }
      else { walkTo(g, route(g.node, q.acc), { x: q.s[g.slot].x, y: q.s[g.slot].y }); g.st = 'toSlot'; }
      g.path.unshift(...pre);
      break;
    }
    case 'toChair': g.st = 'sit'; g.back = false; if (g.mate && g.chair2 >= 0) g.mt = CHAIRS[g.chair2].p; break;
    case 'toDoor': g.a -= dt * 6; if (g.a <= 0) {
      g.a = 0; g.st = 'fadeIn';
      if (PARTY(g.order)) {   // номер: гость ложится спать, семья вдвоём на большую кровать
        const b = BEDS[g.order][stageOf(g.order)], p0 = kp(...b[0]); g.x = p0.x; g.y = p0.y; g.sc = 1; g.sleep = true;
        if (g.mate) g.mp = kp(...(b[1] || b[0]));
      } else { g.x = p.s[g.slot].x; g.y = p.s[g.slot].y; g.sc = 0.86; g.back = false; g.fx = g.slot % 2 ? 1 : -1; if (g.mate) g.mp = { x: g.x + 30, y: g.y + 14 }; }
    } break;
    case 'fadeIn': g.a += dt * 6; if (g.a >= 1) { g.a = 1; g.st = 'serve'; g.t = 0; g.tt = cookTime(g.order); } break;
    case 'toSlot': g.st = 'serve'; g.t = 0; g.tt = cookTime(g.order); g.back = true; g.fx = 1; break;
    case 'serve':
      g.t += dt;
      if (g.t >= g.tt) {
        pay(g); slotBusy[g.order][g.slot] = false; if (p.kind === 'svc') workersBusy--;
        if (p.kind === 'room') g.st = 'fadeOut'; else { walkTo(g, [0, p.acc].concat(exitRoute(p.acc).slice(1))); g.st = 'leave'; }
      }
      break;
    case 'fadeOut': g.a -= dt * 6; if (g.a <= 0) { g.a = 0; g.x = p.d.x; g.y = p.d.y; g.sc = 1; g.sleep = false; g.st = 'fadeBack'; if (g.mate) { g.mp = null; g.mate.x = g.x + 14; g.mate.y = g.y + 12; g.trail.length = 0; } walkTo(g, [0, p.acc].concat(exitRoute(p.acc).slice(1))); const pp = g.path; g.path = []; g.pp = pp; } break;
    case 'fadeBack': g.a += dt * 6; if (g.a >= 1) { g.a = 1; g.path = g.pp; g.st = 'leave'; } break;
    case 'leave': g.dead = true; break;
  }
}
function pay(g) {
  const v = stayIncome(g.order); S.coins += v; S.earned += v; S.served++; earnLog.push([T, v]);
  floats.push({ x: g.x, y: g.sleep ? g.y - 50 : g.y - GS * g.sc - 6, t: 0, s: '+' + fmt(v) }); SND.coin();
}
function incomeRate() { while (earnLog.length && earnLog[0][0] < T - 6) earnLog.shift(); return earnLog.reduce((a, e) => a + e[1], 0) / Math.min(6, Math.max(1, T)); }

/* ---------- покупки ---------- */
function buy(i, quiet) {
  const L = S.lv[i] + 1, price = nextPrice(i);
  if (L > C.maxLv || !canOpen(i) || S.coins < price) { if (!quiet) SND.no(); return false; }
  const st0 = C.stage(S.lv[i]); S.coins -= price; S.lv[i] = L; const gm = C.gems(i, L) || 0; S.gems += gm;
  const p = PROPS[i]; lastBuyT = T; idleT = 0;
  if (i === 0 && L >= 2) S.done.tut = 1;
  if (L === 1 || C.stage(L) !== st0 || C.miles.includes(L)) { dirty = true; fx.push({ i, t: 0, big: true }); SND.up(); if (gm) floats.push({ x: p.a.x, y: p.a.y - 40, t: 0, s: '+' + gm, gem: true }); }
  else { fx.push({ i, t: 0 }); SND.tap(); }
  if (L === 1 && sheetI < 0) { const n = nextTarget(); if (n >= 0) focus(n); }
  E = eff(); save(); checkWin(); return true;
}
function buyUp(id) {
  const u = C.ups.find(u => u[0] === id); if (!u || S.up.includes(id) || S.coins < u[4]) { SND.no(); return; }
  S.coins -= u[4]; S.up.push(id); E = eff(); SND.up(); idleT = 0; save(); openUpgrades();
}
function checkWin() { if (MODE === 2 && !won && S.lv.every(l => l >= C.maxLv)) { won = true; winT = T; } }

/* ---------- цикл ---------- */
function update(dt) {
  T += dt; idleT += dt;
  const open = S.lv.filter(l => l > 0).length;
  spawnT -= dt;
  if (spawnT <= 0) { spawnT = rnd(C.spawn[0], C.spawn[1]) / (1 + 0.08 * open); if (open && seatsUsed() < E.seats) addGuest(); }
  for (const g of guests) stepGuest(g, dt);
  guests = guests.filter(g => { if (g.dead && g.spot >= 0) spotBusy[g.spot] = false; return !g.dead; });
  for (const f of fx) f.t += dt; fx = fx.filter(f => f.t < 0.8);
  for (const f of floats) f.t += dt; floats = floats.filter(f => f.t < 1);
}
let lastTs = 0, saveT = 0;
function frame(ts) {
  requestAnimationFrame(frame);
  if (!running || !ready()) return;
  let dt = Math.min(0.1, (ts - lastTs) / 1000 || 0); lastTs = ts;
  let rem = dt * SPEED; while (rem > 1e-6) { const s = Math.min(0.05, rem); update(s); rem -= s; }
  if (cam.tx !== null && !gest) { const k = Math.min(1, dt * 5); cam.x += (cam.tx - cam.x) * k; cam.y += (cam.ty - cam.y) * k; if (Math.hypot(cam.tx - cam.x, cam.ty - cam.y) < 1.5) cam.tx = cam.ty = null; }
  if (dirty) renderScene();
  draw();
  saveT += dt; if (saveT > 2) { saveT = 0; save(); if (!$('modal').classList.contains('hidden') && modalFn) modalFn(true); }
  if (sheetI >= 0) renderSheet();
  if (won && winT >= 0 && T - winT > 1.0) { winT = -1; showWin(); }
}

/* ---------- отрисовка ---------- */
const BTN = {};   // кликабельные зоны HUD (координаты холста)
function text(s, x, y, size, fill = '#fff3dc', stroke = '#4a2c18', sw = 6, align = 'center') {
  ctx.font = `700 ${size}px Fredoka, sans-serif`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  if (sw) { ctx.lineWidth = sw; ctx.strokeStyle = stroke; ctx.strokeText(s, x, y); }
  ctx.fillStyle = fill; ctx.fillText(s, x, y);
}
function spr(name, cx, cy, w, alpha = 1, rot = 0) {
  const im = IMG[name], h = w * im.height / im.width;
  ctx.globalAlpha = alpha; if (rot) { ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot); ctx.drawImage(im, -w / 2, -h / 2, w, h); ctx.restore(); } else ctx.drawImage(im, cx - w / 2, cy - h / 2, w, h);
  ctx.globalAlpha = 1; return h;
}
function chipFor(i) {   // что показывать над точкой: [вид, x, y]
  const p = PROPS[i], x = Math.max(120, Math.min(W - 150, p.a.x)), y = p.a.y;
  return { x, y, p };
}
function draw() {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#3f6b2c'; ctx.fillRect(0, 0, W, CH);
  ctx.setTransform(cam.z, 0, 0, cam.z, W / 2 - cam.x * cam.z, CH / 2 - cam.y * cam.z);
  ctx.fillStyle = ctx.createPattern(IMG.garden, 'repeat'); ctx.fillRect(0, 0, W, WY + OY + 30);   // сад над отелем: бесшовная текстура
  ctx.translate(0, WY);
  ctx.drawImage(scene, 0, 0);
  // вспышка постройки
  for (const f of fx) if (f.big && f.t < 0.35) { const p = PROPS[f.i]; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (1 - f.t / 0.35) * 0.7; ctx.drawImage(IMG[`gen${f.i + 1}_${stageOf(f.i)}`], p.g.x, p.g.y); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
  // гости, кресла и сервисы по глубине (y = точка на полу)
  const gs = guests.slice().sort((a, b) => a.y - b.y), dl = [];
  const walker = (c, o, a, sc) => ({ k: 'walk', c, x: o.x, y: o.y, moving: o.moving, wt: o.wt, back: o.back, fx: o.fx, a, sc });
  for (const g of guests) {
    if (g.st === 'sit') dl.push({ k: 'sit', c: g.c, x: CHAIRS[g.chair].p.x, y: CHAIRS[g.chair].p.y });
    else if (g.sleep) dl.push({ k: 'sleep', c: g.c, x: g.x, y: g.y, f: BED_FLIP[g.order], a: g.a });
    else dl.push(walker(g.c, { x: g.x, y: g.y, moving: g.path.length > 0, wt: g.wt, back: g.back, fx: g.fx }, g.a, g.sc));
    const m = g.mate; if (!m) continue;
    if (m.sit && g.chair2 >= 0) dl.push({ k: 'sit', c: m.c, x: CHAIRS[g.chair2].p.x, y: CHAIRS[g.chair2].p.y });
    else if (g.sleep) dl.push({ k: 'sleep', c: m.c, x: m.x, y: m.y, f: BED_FLIP[g.order], a: g.a });
    else dl.push(walker(m.c, m, g.a, g.sc));
  }
  for (let k = 0, N = chairCount(); k < N; k++) {   // пустые кресла (занятое рисуется вместе с гостем)
    const w = CHAIRS[k].who, busy = w && ((w.chair === k && w.st === 'sit') || (w.chair2 === k && w.mate && w.mate.sit));
    if (!busy) dl.push({ k: 'chair', x: CHAIRS[k].p.x, y: CHAIRS[k].p.y });
  }
  PROPS.forEach((p, i) => { if (p.kind === 'svc' && S.lv[i] >= 1) dl.push({ k: 'svc', i, y: p.g.base }); });
  dl.sort((a, b) => a.y - b.y);
  const half = (name, x, y, flip, a = 1) => {   // спрайт в 2x: рисуем в половину, низ по центру в точке (x, y)
    const im = IMG[name], w = im.naturalWidth / 2, h = im.naturalHeight / 2; ctx.globalAlpha = a;
    if (flip) { ctx.save(); ctx.translate(x, y); ctx.scale(-1, 1); ctx.drawImage(im, -w / 2, -h, w, h); ctx.restore(); } else ctx.drawImage(im, x - w / 2, y - h, w, h);
    ctx.globalAlpha = 1;
  };
  for (const g of dl) {
    if (g.k === 'svc') { const p = PROPS[g.i]; ctx.drawImage(IMG[`gen${g.i + 1}_0`], p.g.x, p.g.y); continue; }
    if (g.k === 'chair') { half('chair', g.x, g.y, true); continue; }
    if (g.k === 'sit') { half('sit' + g.c, g.x, g.y, true); continue; }
    if (g.k === 'sleep') {   // голова на подушке: подушка в точке (x, y), спрайт чуть левее (у правой стены зеркально)
      const im = IMG['sl' + g.c], h = im.naturalHeight / 2 * 0.85, w = im.naturalWidth / 2 * 0.85, cx = g.x + (g.f ? 0.12 : -0.12) * w;
      ctx.globalAlpha = g.a; ctx.save(); ctx.translate(cx, g.y - 0.42 * h); if (g.f) ctx.scale(-1, 1); ctx.drawImage(im, -w / 2, 0, w, h); ctx.restore(); ctx.globalAlpha = 1; continue;
    }
    const moving = g.moving, cyc = [1, 0, 2, 0][Math.floor(g.wt) % 4], fr = (g.back ? 3 : 0) + (moving ? cyc : 0);
    const im = IMG[`g${g.c}_${fr}`], s = GS * g.sc, bob = moving && cyc ? -4 : 0, br = moving ? 1 : 1 + Math.sin(T * 3 + g.wt) * 0.02;
    ctx.globalAlpha = g.a * 0.22; ctx.fillStyle = '#3b2412'; ctx.beginPath(); ctx.ellipse(g.x, g.y - 2, s * 0.24, s * 0.09, 0, 0, 7); ctx.fill();
    ctx.globalAlpha = g.a; ctx.save(); ctx.translate(g.x, g.y + bob); ctx.scale(g.fx, br); ctx.drawImage(im, -s / 2, -s, s, s); ctx.restore(); ctx.globalAlpha = 1;
  }
  for (const g of gs) {   // полоски и облачка поверх
    const top = g.sleep ? g.y - 46 : g.st === 'sit' ? CHAIRS[g.chair].p.y - 150 : g.y - GS * g.sc;
    const cx = g.st === 'sit' ? CHAIRS[g.chair].p.x : g.x;
    if (g.st === 'serve' && g.a > 0.5) { const w = 64, x = g.x - w / 2, y = top - 16, k = Math.min(1, g.t / g.tt); ctx.fillStyle = '#4a2c18'; rr(x - 3, y - 3, w + 6, 16, 8); ctx.fill(); ctx.fillStyle = '#fff3dc'; rr(x, y, w, 10, 5); ctx.fill(); ctx.fillStyle = '#5fcf3a'; rr(x, y, Math.max(8, w * k), 10, 5); ctx.fill(); }
    if (g.sleep && g.st === 'serve' && g.a > 0.5) text('z', g.x + 30 + Math.sin(T * 2) * 4, top - 34 - (T * 18 % 18), 26, '#fff3dc', '#4a2c18', 5);
    if ((g.st === 'wait' || g.st === 'sit' || g.st === 'checkin' || g.st === 'ask') && !g.path.length) {
      const y = top - 34; spr('tag', cx, y, 78);
      if ((g.st === 'wait' || g.st === 'sit') && g.order >= 0) spr('ico' + (g.order + 1), cx, y - 5, 40); else text('...', cx, y - 9, 30, '#5b3a22', '', 0);
    }
  }
  // эффекты постройки
  for (const f of fx) {
    const p = PROPS[f.i], u = f.t / 0.8, cx = p.g.x + p.g.w / 2, cy = p.g.y + p.g.h * 0.55;
    if (f.big) spr('puff', cx, cy, 160 * (0.7 + 1.4 * u), (1 - u) * 0.85);
    const n = f.big ? 7 : 3;
    for (let k = 0; k < n; k++) { const an = k * 6.283 / n + f.i, r = (f.big ? 50 : 20) + (f.big ? 130 : 60) * (1 - (1 - u) ** 2); spr('spark', cx + r * Math.cos(an), cy + r * 0.6 * Math.sin(an) - 20, (f.big ? 60 : 36) * (0.4 + Math.sin(Math.min(1, u * 1.6) * 3.14)), 1 - u * u); }
  }
  // метки над точками
  let hint = null;
  PROPS.forEach((p, i) => {
    const { x, y } = chipFor(i), L = S.lv[i], price = nextPrice(i), ok = S.coins >= price && canOpen(i);
    if (L < 1 && !canOpen(i)) { spr('lock', x, y + 6, 54, 0.92); return; }
    if (L < 1) {
      spr('tag', x, y - 30, 196); const s = fmt(price); ctx.font = '700 32px Fredoka'; const tw = ctx.measureText(s).width, x0 = x - (tw + 42) / 2;
      spr('coinico', x0 + 17, y - 38, 36); text(s, x0 + 42, y - 37, 32, ok ? '#4a2c18' : '#9c7c64', '', 0, 'left');
      spr('up', x + 92, y - 80, 66 * (ok ? 1 + 0.1 * Math.sin(T * 9) : 1), ok ? 1 : 0.45);
    } else {
      if (L >= C.maxLv) { spr('tag', x, y - 10, 70); text('MAX', x, y - 14, 18, '#4a2c18', '', 0); }
      else { spr('tag', x, y - 16, 112); text('Lv ' + L, x, y - 22, 27, '#4a2c18', '', 0); }
      if (ok) spr('up', x + 52, y - 46, 46 * (1 + 0.1 * Math.sin(T * 9)));
    }
    if (ok && (!hint || price < hint.price)) hint = { x, y, price, L, i };
  });
  // всплывающий доход
  for (const f of floats) {
    const u = f.t, y = f.y - 50 * (1 - (1 - u) ** 2); ctx.globalAlpha = 1 - Math.max(0, (u - 0.6) / 0.4);
    ctx.font = '700 30px Fredoka'; const tw = ctx.measureText(f.s).width; spr(f.gem ? 'gemico' : 'coinico', f.x - tw / 2 - 4, y, 34, ctx.globalAlpha); ctx.globalAlpha = 1 - Math.max(0, (u - 0.6) / 0.4);
    text(f.s, f.x + 16, y, 30, f.gem ? '#9be3ff' : '#ffe86e'); ctx.globalAlpha = 1;
  }
  // рука-подсказка
  const needHint = hint && idleT > (MODE === 2 ? 2.2 : 3) && (MODE === 2 || !S.done.tut) && sheetI < 0 && $('modal').classList.contains('hidden');
  if (needHint && !gest && cam.tx === null) { const [hsx, hsy] = toScreen(hint.x, hint.y - 40); if (hsx < 90 || hsx > W - 150 || hsy < 300 || hsy > CH - 260) focus(hint.i); }
  if (needHint) { const b = Math.sin(T * 5) * 8, hx = hint.x + (hint.L ? 52 : 92) + 62 + b, hy = hint.y - (hint.L ? 46 : 80) + 70 + b; ctx.save(); ctx.translate(hx - 12, hy - 8); ctx.scale(-1, 1); ctx.drawImage(IMG.hand, -52, -45, 105, 91); ctx.restore(); }

  // ---------- HUD (в координатах холста) ----------
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(IMG.title, 14, 16, 470, 470 * IMG.title.height / IMG.title.width);
  const total = MODE === 1 ? C.ups.length : 10, got = MODE === 1 ? S.up.length : S.lv.filter(l => l >= C.maxLv).length;
  if (got > 0) { ctx.fillStyle = '#78c846'; rr(136, 98, Math.max(22, 304 * got / total), 23, 11); ctx.fill(); }
  text(got + '/' + total, 288, 110, 20, '#fff3dc', '#4a2c18', 4);
  ctx.drawImage(IMG.coin, 694, 16, 372, 372 * IMG.coin.height / IMG.coin.width); text(fmt(S.coins), 918, 78, 44, '#fff3dc', '', 0);
  ctx.drawImage(IMG.gem, 816, 142, 250, 250 * IMG.gem.height / IMG.gem.width); text(String(S.gems), 968, 184, 32, '#fff3dc', '', 0);
  { const st = '+' + fmt(incomeRate()) + '/s'; ctx.font = '700 28px Fredoka, sans-serif'; const tw = ctx.measureText(st).width; ctx.fillStyle = 'rgba(74,44,24,0.82)'; rr(1060 - tw - 18, 230, tw + 30, 40, 20); ctx.fill(); text(st, 1052, 250, 28, '#fff3dc', '', 0, 'right'); }
  ctx.drawImage(IMG.gear, 22, 142, 78, 78); BTN.gear = [14, 134, 96, 96];
  const by = CH - 210;
  ctx.drawImage(IMG.stats, 26, by, 190, 190 * IMG.stats.height / IMG.stats.width); BTN.stats = [26, by, 190, 162];
  ctx.drawImage(IMG.upg, 226, by, 190, 190 * IMG.upg.height / IMG.upg.width); BTN.upg = [226, by, 190, 162];
  const nu = C.ups.find(u => !S.up.includes(u[0])); if (nu && S.coins >= nu[4]) { ctx.fillStyle = '#e2553f'; ctx.beginPath(); ctx.arc(400, by + 14, 17, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff3dc'; ctx.lineWidth = 5; ctx.stroke(); }
  ctx.drawImage(IMG.boost, 864, by, 190, 190 * IMG.boost.height / IMG.boost.width); BTN.boost = [864, by, 190, 162];
  if (boostOn()) { const s = Math.ceil(S.boostUntil - T); text('x2  ' + (s >= 60 ? Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') : s + 's'), 959, by - 22, 32, '#ffe86e'); }
}
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

/* ---------- ввод ---------- */
function inPoly(x, y, poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
const ptrs = new Map(); let gest = null;
const cpos = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * CH / r.height }; };
function tap(px, py) {   // тап по миру: метка точки или сама точка
  const x = (px - W / 2) / cam.z + cam.x, wy = (py - CH / 2) / cam.z + cam.y - WY;
  let hit = -1;
  PROPS.forEach((p, i) => { const c = chipFor(i); if (Math.abs(x - c.x) < 125 && wy > c.y - 115 && wy < c.y + 30) hit = i; });
  if (hit < 0) PROPS.forEach((p, i) => { if (inPoly(x, wy, p.g.poly)) hit = i; });
  if (hit < 0) return;
  if (S.lv[hit] < 1) { if (canOpen(hit) && S.coins >= nextPrice(hit)) buy(hit); else { SND.no(); if (canOpen(hit)) openSheet(hit); } }
  else { SND.tap(); openSheet(hit); }
}
cv.addEventListener('pointerdown', e => {
  if (!running) return; const p = cpos(e); idleT = 0;
  if (ptrs.size === 0) for (const k in BTN) { const b = BTN[k]; if (p.x >= b[0] && p.x <= b[0] + b[2] && p.y >= b[1] && p.y <= b[1] + b[3]) { SND.tap(); ({ gear: openGear, stats: openStats, upg: openUpgrades, boost: doBoost })[k](); return; } }
  ptrs.set(e.pointerId, p); try { cv.setPointerCapture(e.pointerId); } catch (er) { }
  cam.tx = cam.ty = null;
  if (ptrs.size === 1) gest = { x: p.x, y: p.y, cx: cam.x, cy: cam.y, moved: false };
  else if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; gest = { moved: true, pinch: Math.hypot(a.x - b.x, a.y - b.y) || 1, z: cam.z }; }
});
cv.addEventListener('pointermove', e => {
  if (!ptrs.has(e.pointerId) || !gest) return; const p = cpos(e); ptrs.set(e.pointerId, p);
  if (gest.pinch && ptrs.size >= 2) { const [a, b] = [...ptrs.values()]; setZoom(gest.z * Math.hypot(a.x - b.x, a.y - b.y) / gest.pinch, (a.x + b.x) / 2, (a.y + b.y) / 2); }
  else if (!gest.pinch) { const dx = p.x - gest.x, dy = p.y - gest.y; if (!gest.moved && Math.hypot(dx, dy) > 14) gest.moved = true; if (gest.moved) { cam.x = gest.cx - dx / cam.z; cam.y = gest.cy - dy / cam.z; clampCam(); } }
});
function endPtr(e) {
  if (!ptrs.has(e.pointerId)) return; const p = ptrs.get(e.pointerId); ptrs.delete(e.pointerId);
  if (ptrs.size === 0) { const g = gest; gest = null; if (g && !g.moved && e.type === 'pointerup') tap(p.x, p.y); }
  else { const q = [...ptrs.values()][0]; gest = { x: q.x, y: q.y, cx: cam.x, cy: cam.y, moved: true }; }
}
cv.addEventListener('pointerup', endPtr); cv.addEventListener('pointercancel', endPtr);
cv.addEventListener('wheel', e => { if (!running) return; e.preventDefault(); const p = cpos(e); cam.tx = cam.ty = null; setZoom(cam.z * Math.exp(-e.deltaY * 0.001), p.x, p.y); }, { passive: false });
function doBoost() { S.boostUntil = Math.max(S.boostUntil, T) + C.boost; SND.up(); }

/* ---------- карточка улучшения точки ---------- */
function openSheet(i) { sheetI = i; $('sheet').classList.remove('hidden'); $('sheetCard').dataset.k = ''; renderSheet(); }
function closeSheet() { sheetI = -1; $('sheet').classList.add('hidden'); stopHold(); }
function renderSheet() {
  const i = sheetI, p = PROPS[i], L = S.lv[i], price = nextPrice(i), ok = S.coins >= price, max = L >= C.maxLv;
  const ns = C.stars.find(m => m > L), pm = [1].concat(C.stars).filter(m => m <= L).pop() || 0, nm = C.miles.find(m => m > L);
  const key = [i, L, ok, max].join(); const card = $('sheetCard'); if (card.dataset.k === key) return; card.dataset.k = key;
  let hint = '';
  if (!max && nm) { const parts = []; if (C.slots(i, nm) > C.slots(i, Math.max(1, L))) parts.push(PARTY(i) ? 'stay pays x' + C.slots(i, nm) : '+1 guest place'); if (p.g.stages > 1 && C.stage(nm) > C.stage(L)) parts.push('nicer room'); const g = C.gems(i, nm); if (g) parts.push('+' + g + ' gem'); hint = parts.length ? 'Lv ' + nm + ': ' + parts.join(', ') : ''; }
  card.innerHTML = `<button class="x" id="sx">×</button>
    <div class="uhead"><img src="${A}ico${i + 1}.webp" alt=""><div><h2>${p.name}</h2><div class="lv">${L < 1 ? 'Not built yet' : 'Level ' + L + ' / ' + C.maxLv}</div></div></div>
    <div class="stars">${C.stars.map(m => `<i class="${L >= m ? 'on' : ''}">★</i>`).join('')}</div>
    <div class="pbar"><div style="width:${max ? 100 : ns ? Math.round((L - pm) / (ns - pm) * 100) : 100}%"></div><span>${max ? 'MAX' : ns ? 'next star at Lv ' + ns : 'all 5 stars'}</span></div>
    <div class="tiles"><div><small>Income</small><b>${fmt(L < 1 ? C.income(i, 1) : stayIncome(i))}</b></div><div><small>Time</small><b>${(+cookTime(i).toFixed(1))}s</b></div><div><small>${PARTY(i) ? 'Stay' : 'Guests'}</small><b>${PARTY(i) ? (i === 0 ? 'Single' : 'Family') : C.slots(i, Math.max(1, L))}</b></div></div>
    <div class="hint">${hint}</div>
    <div class="center"><button class="btn big ${max ? 'off' : ok ? '' : 'off'}" id="sbuy">${max ? 'MAX LEVEL' : `<img src="${A}coinico.webp" alt="">${fmt(price)} · ${L < 1 ? 'BUILD' : 'UPGRADE'}`}</button></div>`;
  $('sx').onclick = closeSheet;
  const b = $('sbuy'); b.onpointerdown = e => { e.preventDefault(); if (buy(sheetI)) startHold(); };
}
let holdTm = null, holdN = 0;
function startHold() { stopHold(); holdN = 0; const tick = () => { if (sheetI < 0 || !buy(sheetI, true)) return stopHold(); holdN++; holdTm = setTimeout(tick, Math.max(35, 260 - holdN * 22)); }; holdTm = setTimeout(tick, 380); }
function stopHold() { clearTimeout(holdTm); holdTm = null; }
addEventListener('pointerup', stopHold); addEventListener('pointercancel', stopHold);
$('sheet').addEventListener('pointerdown', e => { if (e.target === $('sheet')) closeSheet(); });

/* ---------- окна ---------- */
let modalFn = null;
function showModal(title, fn) { closeSheet(); modalFn = fn; $('mTitle').textContent = title; $('modal').classList.remove('hidden'); fn(false); }
function closeModal() { $('modal').classList.add('hidden'); modalFn = null; }
$('mClose').onclick = closeModal; $('modal').addEventListener('pointerdown', e => { if (e.target === $('modal')) closeModal(); });
function upText(u) {
  const [, t, p, v] = u, pi = PROPS.findIndex(o => o.id === p), P = PROPS[pi];
  if (t === 'ExtraCustomer') return ['More guests', '+' + v + ' guest' + (v > 1 ? 's' : '') + ' in the hotel at once', 'g1_0'];
  if (t === 'ExtraWorker') return p === 'Waiter' ? ['Hire a receptionist', '+' + v + ' check-in at the same time', 'gear'] : ['Hire staff', '+' + v + ' service at the same time', 'gear'];
  if (t === 'PropSpeed') return ['Faster ' + P.name, 'x' + v + ' speed', 'ico' + (pi + 1)];
  if (t === 'PropIncome') return [P.name + ' price', 'x' + v + ' income', 'ico' + (pi + 1)];
  if (t === 'WorkerSpeedBonus') return p === 'Waiter' ? ['Quick check-in', '+' + Math.round(v * 100) + '% check-in speed', 'gear'] : ['Staff sneakers', '+' + Math.round(v * 50) + '% guest walk speed', 'gear'];
  if (t === 'AllPropIncome') return ['Five-star rating', 'x' + v + ' ALL income', 'coinico'];
  if (t === 'AllPropSpeed') return ['Express service', 'x' + v + ' speed everywhere', 'boost'];
}
let upKey = '';
function openUpgrades() {
  upKey = '';
  showModal('Upgrades', soft => {
    const list = C.ups.filter(u => !S.up.includes(u[0])).slice(0, 5), key = list.map(u => u[0] + (S.coins >= u[4] ? 'y' : 'n')).join();
    if (soft && key === upKey) return; upKey = key;
    $('mBody').innerHTML = `<div class="sec">Bought ${S.up.length} of ${C.ups.length}</div>` + (list.length ? list.map(u => { const [a, b, ic] = upText(u); return `<div class="row"><img src="${A}${ic}.webp" alt=""><div class="tx"><b>${a}</b><span>${b}</span></div><button class="btn ${S.coins >= u[4] ? '' : 'off'}" data-u="${u[0]}"><img src="${A}coinico.webp" alt="">${fmt(u[4])}</button></div>`; }).join('') : '<div class="winbig">All upgrades bought!</div>');
    $('mBody').querySelectorAll('[data-u]').forEach(b => b.onclick = () => buyUp(+b.dataset.u));
  });
}
function openStats() {
  showModal('Stats', () => {
    $('mBody').innerHTML = `<div class="tiles"><div><small>Income / s</small><b>${fmt(incomeRate())}</b></div><div><small>Earned</small><b>${fmt(S.earned)}</b></div><div><small>Guests served</small><b>${fmt(S.served)}</b></div></div>
      <div class="tiles"><div><small>Guests at once</small><b>${E.seats}</b></div><div><small>Check-ins</small><b>${E.waiters}</b></div><div><small>Staff</small><b>${E.workers > 50 ? '∞' : E.workers}</b></div></div>
      <table><tr><th>Point</th><th>Lv</th><th>Income</th><th>Time</th><th>Guests</th></tr>${PROPS.map((p, i) => `<tr><td>${p.name}</td><td>${S.lv[i] || '-'}</td><td>${S.lv[i] ? fmt(stayIncome(i)) : '-'}</td><td>${+cookTime(i).toFixed(1)}s</td><td>${S.lv[i] ? (PARTY(i) ? (i === 0 ? 'single' : 'family') : C.slots(i, S.lv[i])) : '-'}</td></tr>`).join('')}</table>`;
  });
}
function openGear() {
  showModal('Menu', soft => {
    if (soft) return;
    $('mBody').innerHTML = `<div class="sec">Mode</div><div class="grid2"><button class="btn ${MODE === 1 ? 'gold' : 'off'}" data-a="m1">Original</button><button class="btn ${MODE === 2 ? 'gold' : 'off'}" data-a="m2">Quick</button></div>
      <div class="sec">Test tools: game speed</div><div class="grid2" style="grid-template-columns:1fr 1fr 1fr">${[1, 5, 20].map(s => `<button class="btn ${SPEED === s ? 'gold' : 'off'}" data-a="s${s}">x${s}</button>`).join('')}</div>
      <div class="sec">Test tools: coins</div><div class="grid2"><button class="btn" data-a="c10">Coins x10</button><button class="btn" data-a="cnext">Enough for next</button></div>
      <div class="sec"></div><div class="grid2"><button class="btn red" data-a="reset">Reset progress</button><button class="btn gold" data-a="home">HOME</button></div>`;
    $('mBody').querySelectorAll('[data-a]').forEach(b => b.onclick = () => {
      const a = b.dataset.a; SND.tap();
      if (a === 'm1' || a === 'm2') { closeModal(); ProtoKit.play(+a[1]); return; }
      if (a[0] === 's') SPEED = +a.slice(1);
      if (a === 'c10') S.coins = Math.max(10, S.coins * 10);
      if (a === 'cnext') { const pr = PROPS.map((p, i) => canOpen(i) ? nextPrice(i) : Infinity).filter(isFinite); S.coins = Math.max(S.coins, Math.min(...pr, Infinity) === Infinity ? S.coins : Math.min(...pr) * 1.05 + 1); }
      if (a === 'reset') { if (C.save) try { localStorage.removeItem(C.save); } catch (e) { } closeModal(); start(MODE, true); return; }
      if (a === 'home') { closeModal(); running = false; ProtoKit.home(); return; }
      openGear();
    });
  });
}
function showWin() {
  SND.win(); PROPS.forEach((p, i) => fx.push({ i, t: 0, big: true }));
  showModal('Hotel complete!', soft => {
    if (soft) return;
    $('mBody').innerHTML = `<div class="winbig"><img src="icon.png" alt="">All 10 points are open and fully upgraded.<br>Time: ${Math.round(T)}s · Earned: ${fmt(S.earned)}</div>
      <div class="center"><button class="btn big" id="again">PLAY AGAIN</button></div>`;
    $('again').onclick = () => { closeModal(); if (typeof window.onPlayableCTA === 'function') window.onPlayableCTA(); else start(2, true); };
  });
}

/* ---------- запуск ---------- */
function start(mode, wipe) {
  MODE = mode; C = CFG[mode]; closeModal(); closeSheet();
  S = (!wipe && load()) || fresh(); if (!S.done) S.done = {}; S.boostUntil = 0;
  guests = []; fx = []; floats = []; earnLog = []; T = 0; spawnT = 0.4; workersBusy = 0; won = false; winT = 0; idleT = 0; SPEED = 1;
  slotBusy = PROPS.map(() => [false, false, false, false]); spotBusy = SPOTS.map(() => false); CHAIRS.forEach(c => c.who = null);
  E = eff(); dirty = true; running = true; fit();
  cam.z = 1; ptrs.clear(); gest = null; { const n = nextTarget(); focus(n >= 0 ? n : 3, true); }
  $('home').classList.add('hidden'); $('modeSw').classList.remove('hidden');
  document.querySelectorAll('#modeSw button').forEach(b => b.classList.toggle('on', +b.dataset.m === mode));
  try { localStorage.setItem('cathotel_iso_last', mode); } catch (e) { }
}
document.querySelectorAll('#modeSw button').forEach(b => b.onclick = () => { if (+b.dataset.m !== MODE) { SND.tap(); ProtoKit.play(+b.dataset.m); } });
function showHome() {
  running = false; closeModal(); closeSheet(); $('modeSw').classList.add('hidden'); fit();
  let last = 0; try { last = +localStorage.getItem('cathotel_iso_last') || 0; } catch (e) { }
  const h = $('home'); h.innerHTML = ''; h.classList.remove('hidden');
  const u = parseFloat(getComputedStyle(phone).getPropertyValue('--u')) || 0.4;
  h.appendChild(ProtoKit.iconTile(Math.round(300 * u)));
  h.insertAdjacentHTML('beforeend', `<h1>Cat Hotel ISO</h1><p>Isometric idle hotel · Location W1_L7</p>
    <button class="lvbtn ${last === 1 ? 'last' : ''}" data-l="1"><b>1 · Original</b><span>Full balance: levels 1 to 250, 116 upgrades, progress is saved</span></button>
    <button class="lvbtn ${last === 2 ? 'last' : ''}" data-l="2"><b>2 · Quick</b><span>Playable-ad pace: fast guests, 3 levels per point, about a minute</span></button>`);
  h.querySelectorAll('.lvbtn').forEach(b => b.onclick = () => ProtoKit.play(+b.dataset.l));
}
// габариты поля и хуки для проверок
window.__game = {
  bounds() { const c = cv.getBoundingClientRect(), p = phone.getBoundingClientRect(), s = c.width / W, t = toScreen(0, OY)[1], b = toScreen(0, CH - WY)[1];   // видимая часть отеля
    return { left: c.left - p.left, right: c.right - p.left, top: c.top - p.top + Math.max(0, t) * s, bottom: c.top - p.top + Math.min(CH, b) * s }; },
  load(n) { start(n, true); },
  state: () => ({ mode: MODE, T, coins: S.coins, gems: S.gems, lv: S.lv.slice(), ups: S.up.length, guests: guests.length, states: guests.map(g => g.st), seats: E.seats, won, served: S.served, speed: SPEED, chairs: chairCount(), sitting: guests.filter(g => g.st === 'sit').length, sleeping: guests.filter(g => g.sleep).length }),
  set speed(v) { SPEED = v; }, set qk(v) { QK = v; }, give(v) { S.coins += v; },
  chip(i) { const c = chipFor(i), r = cv.getBoundingClientRect(), s = r.width / W, q = toScreen(c.x, c.y - 30); return { x: r.left + q[0] * s, y: r.top + q[1] * s, on: q[0] > 20 && q[0] < W - 20 && q[1] > 260 && q[1] < CH - 230 }; },
  focus, get cam() { return { z: cam.z, x: cam.x, y: cam.y }; }, parties: () => guests.map(g => ({ st: g.st, fam: !!g.mate, order: g.order })),
  btn(k) { const b = BTN[k], r = cv.getBoundingClientRect(), s = r.width / W; return { x: r.left + (b[0] + b[2] / 2) * s, y: r.top + (b[1] + b[3] / 2) * s }; },
  buyable() { return PROPS.map((p, i) => canOpen(i) && S.coins >= nextPrice(i) ? i : -1).filter(i => i >= 0); }, buy,
};
fit();
ProtoKit.init({ slug: 'cathotel-iso', name: 'Cat Hotel ISO', icon: 'icon.png', iconEmoji: '🏨', accent: '#2f7d5b', levels: 2, startLevel(n) { start(n, false); }, showHome });
(document.fonts && document.fonts.load ? document.fonts.load('700 30px Fredoka') : Promise.resolve()).finally(() => requestAnimationFrame(frame));
