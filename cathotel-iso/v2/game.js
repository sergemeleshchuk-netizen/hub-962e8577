'use strict';
/* Cat Hotel ISO v2 (звёзд максимум 5; в комнату заезжает один гость или семья; камера с зумом и свайпом). v1: изометрический idle-отель на балансе Location_W1_L7.
   Режимы: 1 = Original (полный баланс: уровни 1..250, 116 улучшений), 2 = Quick (темп playable-рекламы: 3 уровня на точку). */
const W = 1080, WH = 1920, K = META.K, OY = META.OY, A = 'v1/assets/';   // арт общий с v1
const kp = (x, y) => ({ x: x * K, y: y * K + OY });   // пиксели арта -> мир
const $ = id => document.getElementById(id);
const rnd = (a, b) => a + Math.random() * (b - a);

/* ---------- точки (порядок = порядок открытия по балансу) ---------- */
const PROPS = [
  { id: 'L7_Prop1', kind: 'room', name: 'Standard Room', acc: 'A1', door: [300, 1065], anchor: [170, 800], slots: [[355, 955], [285, 995], [410, 920], [225, 1030]] },
  { id: 'L7_Prop2', kind: 'svc', name: 'Luggage Service', acc: 'hubL', anchor: [630, 965], slots: [[760, 1175], [690, 1220], [620, 1240], [820, 1145]] },
  { id: 'L7_Prop3', kind: 'room', name: 'Comfort Room', acc: 'A2', door: [545, 950], anchor: [430, 655], slots: [[640, 770], [580, 805], [695, 740], [520, 840]] },
  { id: 'L7_Prop4', kind: 'svc', name: 'Dry Cleaning', acc: 'hubC', anchor: [930, 895], slots: [[1010, 1275], [1085, 1250], [935, 1270], [870, 1240]] },
  { id: 'L7_Prop5', kind: 'room', name: 'Deluxe Room', acc: 'A3', door: [790, 790], anchor: [700, 505], slots: [[845, 590], [800, 558], [868, 650], [830, 628]] },
  { id: 'L7_Prop6', kind: 'svc', name: 'Housekeeping', acc: 'hubR', anchor: [1235, 1115], slots: [[1120, 1405], [1180, 1430], [1060, 1375], [1250, 1445]] },
  { id: 'L7_Prop7', kind: 'room', name: 'Luxury Suite', acc: 'A4', door: [960, 790], anchor: [1030, 475], slots: [[925, 655], [975, 690], [895, 600], [1045, 700]] },
  { id: 'L7_Prop8', kind: 'svc', name: 'Room Service', acc: 'rsn', anchor: [1470, 1215], slots: [[1330, 1445], [1270, 1415], [1300, 1495], [1215, 1455]] },
  { id: 'L7_Prop9', kind: 'room', name: 'Royal Penthouse', acc: 'A5', door: [1205, 960], anchor: [1320, 625], slots: [[1095, 770], [1155, 808], [1218, 848], [1290, 878]] },
  { id: 'L7_Prop10', kind: 'room', name: 'Paw Spa', acc: 'A6', door: [1440, 1130], anchor: [1600, 795], slots: [[1400, 960], [1480, 1045], [1565, 1075], [1650, 1035]] },
];
PROPS[9].shared = true;   // спа общее: несколько гостей сразу
const PARTY = i => PROPS[i].kind === 'room' && !PROPS[i].shared;   // номер: один заезд за раз (одиночка или семья)
const BIG = [2, 4, 6, 8];   // номера с большой кроватью: только семьи; Standard (0): только одиночки
PROPS.forEach((p, i) => { p.i = i; p.g = META.gens[i + 1]; p.a = kp(...p.anchor); p.s = p.slots.map(s => kp(...s)); if (p.door) p.d = kp(...p.door); });

/* ---------- граф дорожек в лобби ---------- */
const NODES = {
  out: [870, 2040], carpet: [870, 1810], q0: [730, 1690], q1: [820, 1695], q2: [920, 1695], q3: [1010, 1690], l1: [645, 1700], r1: [1100, 1700],
  l3: [640, 1440], r3: [1105, 1440], hubL: [700, 1300], hubC: [880, 1330], hubR: [1050, 1400], n1: [520, 1170], A1: [400, 1100], A2: [520, 1020],
  m: [775, 1150], m2: [790, 950], A3: [800, 860], A4: [940, 860], t: [1010, 905], A5: [1150, 1040], u: [1290, 1130], A6: [1380, 1215], rsn: [1210, 1450],
};
const EDGES = 'out-carpet carpet-q0 carpet-q1 carpet-q2 carpet-q3 q0-l1 q1-l1 q2-r1 q3-r1 q0-q1 q1-q2 q2-q3 l1-l3 r1-r3 l3-hubL l3-hubC r3-hubR r3-hubC hubL-hubC hubC-hubR hubL-n1 n1-A1 n1-A2 hubL-m hubC-m m-m2 m2-A3 m2-A4 m2-t A4-t t-A5 A5-u u-A6 hubR-rsn';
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
function img(name, file) { const im = new Image(); im.src = A + (file || name + '.webp'); IMG[name] = im; return im; }
img('bg', 'bg.jpg');
['title', 'coin', 'gem', 'stats', 'boost', 'upg', 'tag', 'up', 'lock', 'spark', 'puff', 'coinico', 'gemico', 'hand', 'gear'].forEach(n => img(n));
for (let g = 1; g <= 10; g++) { img('ico' + g); for (let s = 0; s < META.gens[g].stages; s++) img(`gen${g}_${s}`); }
for (let c = 0; c < META.guests; c++) for (let f = 0; f < 6; f++) img(`g${c}_${f}`);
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
let CH = 1920, WY = 0;   // высота холста и сдвиг мира по вертикали
/* камера: зум 1..2 (по умолчанию 1.5: отель шириной в полтора экрана), свайп двигает, щипок и колесо меняют зум */
const cam = { z: 1.5, x: W / 2, y: 960, tx: null, ty: null }, ZMIN = 1, ZMAX = 2, BCY = 951;
function clampCam() { const hw = W / (2 * cam.z), hh = CH / (2 * cam.z); cam.x = Math.max(hw, Math.min(W - hw, cam.x)); cam.y = Math.max(hh, Math.min(CH - hh, cam.y)); }
function setZoom(z, px, py) { z = Math.max(ZMIN, Math.min(ZMAX, z)); const wx = (px - W / 2) / cam.z + cam.x, wy = (py - CH / 2) / cam.z + cam.y; cam.z = z; cam.x = wx - (px - W / 2) / z; cam.y = wy - (py - CH / 2) / z; clampCam(); }
function focus(i, snap) { const p = PROPS[i]; cam.tx = p.a.x; cam.ty = cam.z <= 1.55 ? WY + BCY : WY + p.a.y + 110; { const hw = W / (2 * cam.z), hh = CH / (2 * cam.z); cam.tx = Math.max(hw, Math.min(W - hw, cam.tx)); cam.ty = Math.max(hh, Math.min(CH - hh, cam.ty)); } if (snap) { cam.x = cam.tx; cam.y = cam.ty; cam.tx = cam.ty = null; clampCam(); } }
const toScreen = (wx, wy) => [(wx - cam.x) * cam.z + W / 2, (wy + WY - cam.y) * cam.z + CH / 2];
const nextTarget = () => { const i = S.lv.findIndex(l => l < 1); return i < 0 ? -1 : i; };
function fit() {
  const r = phone.getBoundingClientRect(); if (!r.width) return;
  const ratio = r.height / r.width;
  if (ratio >= 16 / 9) { CH = Math.round(W * ratio); cv.style.width = r.width + 'px'; cv.style.height = r.height + 'px'; phone.style.setProperty('--u', r.width / W + 'px'); }
  else { CH = 1920; const w = r.height * 9 / 16; cv.style.width = w + 'px'; cv.style.height = r.height + 'px'; phone.style.setProperty('--u', w / W + 'px'); }
  cv.width = W; cv.height = CH; WY = Math.round((CH - WH) / 2); clampCam();
}
addEventListener('resize', fit);
const scene = document.createElement('canvas'); scene.width = W; scene.height = WH; const sx = scene.getContext('2d');
function renderScene() {
  sx.drawImage(IMG.bg, 0, 0);
  PROPS.forEach((p, i) => {
    const L = S.lv[i]; if (L < 1) return;
    const st = p.g.stages > 1 ? Math.min(p.g.stages - 1, C.stage(L)) : 0;
    sx.drawImage(IMG[`gen${i + 1}_${st}`], p.g.x, p.g.y);
  });
  dirty = false;
}

/* ---------- гости ---------- */
const GS = 104;   // рост гостя в мире
function addGuest() {
  const k = spotBusy.findIndex(b => !b); if (k < 0) return;
  const used = seatsUsed(), fam = BIG.some(i => S.lv[i] > 0) && E.seats - used >= 2 && Math.random() < 0.55;
  spotBusy[k] = true;
  const g = { c: Math.floor(Math.random() * META.guests), x: NP.out.x + rnd(-14, 14), y: NP.out.y, path: [], st: 'in', spot: k, node: 'out', t: 0, wt: Math.random(), fx: 1, back: true, a: 1, order: -1, slot: -1, sc: 1 };
  if (fam) { let c2 = g.c; while (c2 === g.c) c2 = Math.floor(Math.random() * META.guests); g.mate = { c: c2, x: g.x + 24, y: g.y + 30, fx: 1, back: true, wt: Math.random(), moving: false }; g.trail = []; }
  walkTo(g, route('out', SPOTS[k])); guests.push(g);
}
const seatsUsed = () => guests.reduce((a, g) => a + (g.st !== 'leave' ? (g.mate ? 2 : 1) : 0), 0);
function stepMate(g, dt, speed) {   // спутник семьи идёт следом за ведущим
  const m = g.mate; if (!m) return;
  if (g.mp) { m.x = g.mp.x; m.y = g.mp.y; m.moving = false; m.back = false; m.fx = -g.fx; return; }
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
  switch (g.st) {
    case 'in': g.st = 'ask'; g.t = 0; g.back = true; break;
    case 'ask':   // ждём свободного портье
      if (guests.filter(o => o.st === 'checkin').length < E.waiters) { g.st = 'checkin'; g.t = 0; }
      break;
    case 'checkin': g.t += dt; if (g.t >= C.checkin / E.waSpd) { g.st = 'wait'; g.t = 0; g.order = -1; } break;
    case 'wait': {
      g.t += dt; const i = pickOrder(g); if (i < 0) break;
      spotBusy[g.spot] = false; g.spot = -1; const q = PROPS[i];
      if (q.kind === 'room') { walkTo(g, route(g.node, q.acc), { x: q.d.x, y: q.d.y }); g.st = 'toDoor'; }
      else { walkTo(g, route(g.node, q.acc), { x: q.s[g.slot].x, y: q.s[g.slot].y }); g.st = 'toSlot'; }
      break;
    }
    case 'toDoor': g.a -= dt * 6; if (g.a <= 0) { g.a = 0; g.x = p.s[g.slot].x; g.y = p.s[g.slot].y; g.sc = 0.86; g.back = false; g.fx = g.slot % 2 ? 1 : -1; g.st = 'fadeIn'; if (g.mate) g.mp = PARTY(g.order) ? p.s[1] : { x: g.x + 30, y: g.y + 14 }; } break;
    case 'fadeIn': g.a += dt * 6; if (g.a >= 1) { g.a = 1; g.st = 'serve'; g.t = 0; g.tt = cookTime(g.order); } break;
    case 'toSlot': g.st = 'serve'; g.t = 0; g.tt = cookTime(g.order); g.back = true; g.fx = 1; break;
    case 'serve':
      g.t += dt;
      if (g.t >= g.tt) {
        pay(g); slotBusy[g.order][g.slot] = false; if (p.kind === 'svc') workersBusy--;
        if (p.kind === 'room') g.st = 'fadeOut'; else { walkTo(g, [0, p.acc].concat(route(p.acc, 'out').slice(1))); g.st = 'leave'; }
      }
      break;
    case 'fadeOut': g.a -= dt * 6; if (g.a <= 0) { g.a = 0; g.x = p.d.x; g.y = p.d.y; g.sc = 1; g.st = 'fadeBack'; if (g.mate) { g.mp = null; g.mate.x = g.x + 14; g.mate.y = g.y + 12; g.trail.length = 0; } walkTo(g, [0, p.acc].concat(route(p.acc, 'out').slice(1))); const pp = g.path; g.path = []; g.pp = pp; } break;
    case 'fadeBack': g.a += dt * 6; if (g.a >= 1) { g.a = 1; g.path = g.pp; g.st = 'leave'; } break;
    case 'leave': g.dead = true; break;
  }
}
function pay(g) {
  const v = stayIncome(g.order); S.coins += v; S.earned += v; S.served++; earnLog.push([T, v]);
  floats.push({ x: g.x, y: g.y - GS * g.sc - 6, t: 0, s: '+' + fmt(v) }); SND.coin();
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
  if (WY > 0) {   // высокий экран: зеркальные поля сада сверху и снизу
    ctx.save(); ctx.translate(0, WY); ctx.scale(1, -1); ctx.drawImage(scene, 0, 0); ctx.restore();
    ctx.save(); ctx.translate(0, WY + WH * 2); ctx.scale(1, -1); ctx.drawImage(scene, 0, 0); ctx.restore();
  }
  ctx.translate(0, WY);
  ctx.drawImage(scene, 0, 0);
  // вспышка постройки
  for (const f of fx) if (f.big && f.t < 0.35) { const p = PROPS[f.i], st = p.g.stages > 1 ? Math.min(p.g.stages - 1, C.stage(S.lv[f.i])) : 0; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (1 - f.t / 0.35) * 0.7; ctx.drawImage(IMG[`gen${f.i + 1}_${st}`], p.g.x, p.g.y); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
  // гости
  const gs = guests.slice().sort((a, b) => a.y - b.y);
  const dl = []; for (const g of guests) { dl.push({ c: g.c, x: g.x, y: g.y, moving: g.path.length > 0, wt: g.wt, back: g.back, fx: g.fx, a: g.a, sc: g.sc }); if (g.mate) { const m = g.mate; dl.push({ c: m.c, x: m.x, y: m.y, moving: m.moving, wt: m.wt, back: m.back, fx: m.fx, a: g.a, sc: g.sc }); } }
  dl.sort((a, b) => a.y - b.y);
  for (const g of dl) {
    const moving = g.moving, cyc = [1, 0, 2, 0][Math.floor(g.wt) % 4], fr = (g.back ? 3 : 0) + (moving ? cyc : 0);
    const im = IMG[`g${g.c}_${fr}`], s = GS * g.sc, bob = moving && cyc ? -4 : 0, br = moving ? 1 : 1 + Math.sin(T * 3 + g.wt) * 0.02;
    ctx.globalAlpha = g.a * 0.22; ctx.fillStyle = '#3b2412'; ctx.beginPath(); ctx.ellipse(g.x, g.y - 2, s * 0.24, s * 0.09, 0, 0, 7); ctx.fill();
    ctx.globalAlpha = g.a; ctx.save(); ctx.translate(g.x, g.y + bob); ctx.scale(g.fx, br); ctx.drawImage(im, -s / 2, -s, s, s); ctx.restore(); ctx.globalAlpha = 1;
  }
  for (const g of gs) {   // полоски и облачка поверх
    if (g.st === 'serve' && g.a > 0.5) { const w = 64, x = g.x - w / 2, y = g.y - GS * g.sc - 16, k = Math.min(1, g.t / g.tt); ctx.fillStyle = '#4a2c18'; rr(x - 3, y - 3, w + 6, 16, 8); ctx.fill(); ctx.fillStyle = '#fff3dc'; rr(x, y, w, 10, 5); ctx.fill(); ctx.fillStyle = '#5fcf3a'; rr(x, y, Math.max(8, w * k), 10, 5); ctx.fill(); }
    if ((g.st === 'wait' || g.st === 'checkin' || g.st === 'ask') && !g.path.length) {
      const y = g.y - GS - 34; spr('tag', g.x, y, 78);
      if (g.st === 'wait' && g.order >= 0) spr('ico' + (g.order + 1), g.x, y - 5, 40); else text('...', g.x, y - 9, 30, '#5b3a22', '', 0);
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
      spr('tag', x, y - 16, 112); text(L >= C.maxLv ? 'MAX' : 'Lv ' + L, x, y - 22, 27, '#4a2c18', '', 0);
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
  if (needHint) { const b = Math.sin(T * 5) * 8, hx = hint.x + (hint.L ? 52 : 92) + 62 + b, hy = hint.y - (hint.L ? 46 : 80) + 70 + b; ctx.save(); ctx.translate(hx, hy); ctx.scale(-1, 1); ctx.drawImage(IMG.hand, -75, -65, 150, 130); ctx.restore(); }

  // ---------- HUD (в координатах холста) ----------
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(IMG.title, 14, 16, 470, 470 * IMG.title.height / IMG.title.width);
  const total = MODE === 1 ? C.ups.length : 10, got = MODE === 1 ? S.up.length : S.lv.filter(l => l >= C.maxLv).length;
  if (got > 0) { ctx.fillStyle = '#78c846'; rr(136, 98, Math.max(22, 304 * got / total), 23, 11); ctx.fill(); }
  text(got + '/' + total, 288, 110, 20, '#fff3dc', '#4a2c18', 4);
  ctx.drawImage(IMG.coin, 694, 16, 372, 372 * IMG.coin.height / IMG.coin.width); text(fmt(S.coins), 918, 78, 44, '#fff3dc', '', 0);
  ctx.drawImage(IMG.gem, 816, 142, 250, 250 * IMG.gem.height / IMG.gem.width); text(String(S.gems), 968, 184, 32, '#fff3dc', '', 0);
  text('+' + fmt(incomeRate()) + '/s', 1060, 250, 28, '#fff3dc', '#4a2c18', 6, 'right');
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
  slotBusy = PROPS.map(() => [false, false, false, false]); spotBusy = SPOTS.map(() => false);
  E = eff(); dirty = true; running = true; fit();
  cam.z = 1.5; ptrs.clear(); gest = null; { const n = nextTarget(); focus(n >= 0 ? n : 3, true); }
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
  bounds() { const c = cv.getBoundingClientRect(), p = phone.getBoundingClientRect(), s = c.width / W, t = toScreen(0, 335 * K + OY)[1], b = toScreen(0, 1930 * K + OY)[1];   // видимая часть отеля
    return { left: c.left - p.left, right: c.right - p.left, top: c.top - p.top + Math.max(0, t) * s, bottom: c.top - p.top + Math.min(CH, b) * s }; },
  load(n) { start(n, true); },
  state: () => ({ mode: MODE, T, coins: S.coins, gems: S.gems, lv: S.lv.slice(), ups: S.up.length, guests: guests.length, states: guests.map(g => g.st), seats: E.seats, won, served: S.served, speed: SPEED }),
  set speed(v) { SPEED = v; }, set qk(v) { QK = v; }, give(v) { S.coins += v; },
  chip(i) { const c = chipFor(i), r = cv.getBoundingClientRect(), s = r.width / W, q = toScreen(c.x, c.y - 30); return { x: r.left + q[0] * s, y: r.top + q[1] * s, on: q[0] > 20 && q[0] < W - 20 && q[1] > 260 && q[1] < CH - 230 }; },
  focus, get cam() { return { z: cam.z, x: cam.x, y: cam.y }; }, parties: () => guests.map(g => ({ st: g.st, fam: !!g.mate, order: g.order })),
  btn(k) { const b = BTN[k], r = cv.getBoundingClientRect(), s = r.width / W; return { x: r.left + (b[0] + b[2] / 2) * s, y: r.top + (b[1] + b[3] / 2) * s }; },
  buyable() { return PROPS.map((p, i) => canOpen(i) && S.coins >= nextPrice(i) ? i : -1).filter(i => i >= 0); }, buy,
};
fit();
ProtoKit.init({ slug: 'cathotel-iso', name: 'Cat Hotel ISO', icon: 'icon.png', iconEmoji: '🏨', accent: '#2f7d5b', levels: 2, startLevel(n) { start(n, false); }, showHome });
(document.fonts && document.fonts.load ? document.fonts.load('700 30px Fredoka') : Promise.resolve()).finally(() => requestAnimationFrame(frame));
