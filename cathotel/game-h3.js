'use strict';
/* Cat's Kitchen — prototype. Copy of Frogs Kitchen first 3 locations, frogs → cats. */
const A = 'assets/';
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const IMG = {};
const NAMES = ['bg_h1', 'bg_h2', 'bg_h3', 'h_desk', 'h_washer', 'h_cart', 'h_key', 'h_towel', 'h_bags', 'h_rs', 'h_hk', 'h_bell', 'c_ginger', 'c_cream', 'c_grey', 'c_calico', 'c_tux', 'c_siam', 'c_white', 'c_brown', 'c_vip', 'w_grey', 'w_ginger', 'w_chef',
  'i_sandwich', 'i_donut', 'i_coffee', 'i_cake', 'i_croissant', 'i_coin', 'i_gem', 'i_board', 's_fryer', 's_espresso', 's_cakedome', 's_oven', 'st_prep', 'st_prep_cook', 'st_box', 'st_lock', 'st_slot', 'st_paw', 's_table', 'st_prep_empty', 'knife', 'egg', 'egg_open', 's2_desk', 's2_washer', 's2_cart', 's2_desk_w', 's2_washer_w', 's2_cart_w', 'u_coin', 'u_gem', 'bg_h4', 'rm_std', 'rm_cmf', 'rm_vip', 'rm_build', 'roof4', 'shaft4', 'lift4', 'rb_w_ginger', 'rb_w_grey', 'rb_w_chef', 'ra_w_ginger', 'ra_w_grey', 'ra_w_chef'];
const CUST = ['c_ginger', 'c_cream', 'c_grey', 'c_calico', 'c_tux', 'c_siam', 'c_white', 'c_brown'];
const WORK = ['w_ginger', 'w_grey', 'w_chef'];

/* ---------------- data ---------------- */
const DISH = {
  key: { name: 'Room Key', icon: 'h_key', price: 1, cook: 1.5, cost: 3, grow: 1.13 },
  key2: { name: 'Room Key', icon: 'h_key', price: 6, cook: 1.6, cost: 30, grow: 1.135 },
  towel: { name: 'Towels & Robe', icon: 'h_towel', price: 9, cook: 2.4, cost: 55, grow: 1.135 },
  key3: { name: 'Room Key', icon: 'h_key', price: 40, cook: 1.6, cost: 260, grow: 1.14 },
  towel3: { name: 'Towels & Robe', icon: 'h_towel', price: 65, cook: 2.4, cost: 450, grow: 1.14 },
  cart: { name: 'Luggage Cart', icon: 'h_bags', price: 95, cook: 3, cost: 700, grow: 1.14 },
  key4: { name: 'Room Key', icon: 'h_key', price: 120, cook: 1.4, cost: 1500, grow: 1.14 },
};
const MILESTONES = [10, 25, 50, 100];
const K = 1080 / 817;
const win = (xs, ys, w, h) => ys.flatMap((y, r) => xs.map(x => ({ x: x * K, y: y * K - 2, w, h, row: r })));
const LOCS = [
  {
    id: 0, name: 'Cat Motel', bg: 'bg_h1', card: 'card_h1', goal: 25, dishes: ['key'],
    windows: win([165, 327, 492, 655], [247, 373], 118, 94),
    stations: [
      { dish: 'key', x: 250, y: 1570, spr: 's2_desk', w: 175, tut: true },
      { dish: 'key', x: 700, y: 1570, spr: 's2_desk', w: 175, req: 10 },
    ],
    queue: [[300, 1100], [430, 1100], [560, 1100], [690, 1100], [365, 1000], [625, 1000]],
    spawn: [542, 720], entry: [542, 800], exit: [542, 720], approachY: null, behind: 1385,
    home: [[420, 1420], [680, 1420], [820, 1520], [160, 1480]],
    manage: [
      ['cust', 'Just a paw away!', '+1 Guest(s)', 12, 'c_calico'],
      ['work', 'Helping paw', '+1 Receptionist', 35, 'w_grey'],
      ['speed', 'Express check-in', 'Faster Room Keys', 160, 'h_key', 'key'],
      ['clean', 'Housekeeping crew', 'Rooms clean themselves', 300, 'h_hk'],
      ['price', 'Ocean view', 'x2 Room Key price', 500, 'h_key', 'key'],
      ['cust', 'Catnip weekend', '+1 Guest(s)', 900, 'c_tux'],
      ['work', 'All cats on deck', '+1 Receptionist', 1400, 'w_chef'],
      ['cust', 'Meow-ket buzz', '+1 Guest(s)', 2200, 'c_siam'],
    ],
  },
  {
    id: 1, name: 'Paw Inn', bg: 'bg_h2', card: 'card_h2', goal: 25, dishes: ['key2', 'towel'],
    windows: win([190, 338, 487, 635], [228, 338, 446], 92, 86),
    stations: [
      { dish: 'key2', x: 160, y: 1600, spr: 's2_desk', w: 150, open: true, co: [108, 4] },
      { dish: 'towel', x: 660, y: 1600, spr: 's2_washer', w: 150, open: true, co: [108, 4] },
      { dish: 'key2', x: 400, y: 1600, spr: 's2_desk', w: 150, req: 10, co: [108, 4] },
      { dish: 'towel', x: 900, y: 1600, spr: 's2_washer', w: 150, req: 10, co: [108, 4] },
    ],
    queue: [[300, 1225], [430, 1225], [560, 1225], [690, 1225], [365, 1125], [625, 1125]],
    spawn: [542, 845], entry: [542, 930], exit: [542, 845], approachY: null, behind: 1450,
    home: [[530, 1450], [780, 1450], [300, 1450], [1000, 1450]],
    manage: [
      ['cust', 'Just a paw away!', '+1 Guest(s)', 120, 'c_cream'],
      ['work', 'Helping paw', '+1 Receptionist', 300, 'w_grey'],
      ['speed', 'Turbo spin', 'Faster laundry', 1000, 'h_towel', 'towel'],
      ['clean', 'Housekeeping crew', 'Rooms clean themselves', 1600, 'h_hk'],
      ['cust', 'Catnip weekend', '+1 Guest(s)', 2500, 'c_grey'],
      ['price', 'Fluffy robes', 'x2 Towels price', 4000, 'h_towel', 'towel'],
      ['work', 'All cats on deck', '+1 Receptionist', 6500, 'w_chef'],
      ['price', 'Suite upgrade', 'x2 Room Key price', 9000, 'h_key', 'key2'],
    ],
  },
  {
    id: 2, name: 'Grand Meow Hotel', bg: 'bg_h3', card: 'card_h3', goal: 25, dishes: ['key3', 'towel3', 'cart'], vip: true, roomService: true,
    windows: win([162, 327, 492, 657], [205, 287, 368, 447], 92, 70),
    stations: [
      { dish: 'key3', x: 150, y: 1430, spr: 's2_desk', w: 150, open: true },
      { dish: 'towel3', x: 480, y: 1430, spr: 's2_washer', w: 150, open: true },
      { dish: 'cart', x: 810, y: 1430, spr: 's2_cart', w: 150, open: true },
      { dish: 'key3', x: 150, y: 1625, spr: 's2_desk', w: 150, req: 10 },
      { dish: 'towel3', x: 480, y: 1625, spr: 's2_washer', w: 150, req: 10 },
      { dish: 'cart', x: 810, y: 1625, spr: 's2_cart', w: 150, req: 10 },
    ],
    queue: [[300, 1080], [430, 1080], [560, 1080], [690, 1080], [365, 990], [625, 990]],
    spawn: [542, 905], entry: [542, 975], exit: [932, 905], exitVia: [932, 975], approachY: null, behind: 1310,
    home: [[365, 1330], [715, 1330], [540, 1520], [365, 1520]],
    manage: [
      ['cust', 'Just a paw away!', '+1 Guest(s)', 1500, 'c_white'],
      ['work', 'Helping paw', '+1 Bellhop', 3500, 'w_grey'],
      ['speed', 'Golden cart', 'Faster Luggage Cart', 6000, 'h_bags', 'cart'],
      ['clean', 'Housekeeping crew', 'Rooms clean themselves', 9000, 'h_hk'],
      ['cust', 'Film festival', '+1 Guest(s)', 14000, 'c_brown'],
      ['price', 'Spa towels', 'x2 Towels price', 22000, 'h_towel', 'towel3'],
      ['work', 'All cats on deck', '+1 Bellhop', 35000, 'w_chef'],
      ['price', 'Penthouse keys', 'x2 Room Key price', 50000, 'h_key', 'key3'],
    ],
  },
  {
    id: 3, name: 'Royal Purrlace', bg: 'bg_h4', card: 'card_h4', goal: 25, dishes: ['key4'], vip: true, suites: true,
    windows: [],
    stations: [
      { dish: 'key4', x: 250, y: 1560, spr: 's2_desk', w: 175, open: true },
      { dish: 'key4', x: 700, y: 1560, spr: 's2_desk', w: 175, req: 10 },
    ],
    queue: [[250, 1085], [390, 1085], [690, 1085], [830, 1085], [320, 1040], [760, 1040]],
    spawn: [540, 1000], entry: [540, 1060], exit: [540, 1000], approachY: null, behind: 1330,
    home: [[420, 1420], [660, 1420], [540, 1520], [180, 1420]],
    manage: [
      ['cust', 'Just a paw away!', '+1 Guest(s)', 20000, 'c_white'],
      ['work', 'Helping paw', '+1 Receptionist', 40000, 'w_grey'],
      ['speed', 'Express check-in', 'Faster Room Keys', 80000, 'h_key', 'key4'],
      ['cust', 'Royal wedding', '+1 Guest(s)', 150000, 'c_vip'],
      ['work', 'All cats on deck', '+1 Receptionist', 300000, 'w_chef'],
      ['cust', 'Meow-ket buzz', '+1 Guest(s)', 600000, 'c_siam'],
    ],
  },
];
/* Royal Purrlace tower: rooms are stacked above the lobby and the world scrolls up */
const TOWER = { base: 384, FH: 400, RW: 460, RH: 396, xs: [250, 830], floors: 5 };
const SUITES = Array.from({ length: TOWER.floors * 2 }, (_, i) => {
  const f = i >> 1, vip = f === TOWER.floors - 1;
  return { i, f, x: TOWER.xs[i & 1], y: TOWER.base - f * TOWER.FH, spr: vip ? 'rm_vip' : (f % 2 ? 'rm_cmf' : 'rm_std'), vip,
    name: vip ? 'VIP Suite' : (f % 2 ? 'Comfort Room' : 'Standard Room'), base: 300 * Math.pow(1.75, i) * (vip ? 3 : 1), req: i === 0 ? null : (i & 1 ? i - 1 : i - 1) };
});
SUITES.forEach(r => { if (r.i >= 2 && !(r.i & 1)) r.req = r.i - 1; if (r.i >= 3 && (r.i & 1)) r.req = r.i - 2; });
const WORLD_TOP = TOWER.base - TOWER.floors * TOWER.FH - 420;

/* ---------------- state ---------------- */
const SAVE_KEY = 'cathotel_h3_v1'; // separate save: this build starts directly in Hotel 3
// extra stations are bought by tapping their dashed slot, not from Manage Eatery
LOCS.forEach(Lc => { Lc.manage = Lc.manage.filter(m => { if (m[0] !== 'station') return true; Lc.stations[m[5]].req = 10; return false; }); });
let S = null;
function freshLoc(i) {
  const L = LOCS[i]; const lv = {}; L.dishes.forEach(d => lv[d] = 1);
  return { lv, bought: [], cust: 2, work: 1, built: [], opened: L.stations.map((st, k) => st.open ? k : -1).filter(k => k >= 0) };
}
function newState() {
  return { loc: 2, unlocked: 3, coins: 300, gems: 4, kitty: 0, l: freshLoc(2), boostUntil: 0, daily: 0, dailyAt: 0, t: Date.now(), done: ['tut', 'goal0', 'goal1'] };
}
function load() {
  try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s && s.l) return s; } catch (e) { }
  return null;
}
function save() { S.t = Date.now(); try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { } }

/* ---------------- helpers ---------------- */
const $ = id => document.getElementById(id);
const SUF = ['', 'K', 'M', 'B', 'T', 'aa', 'ab', 'ac'];
function fmt(n) {
  if (n < 1000) return n < 10 && n % 1 ? n.toFixed(1) : Math.floor(n).toString();
  let i = 0; while (n >= 1000 && i < SUF.length - 1) { n /= 1000; i++; }
  return (n >= 100 ? n.toFixed(0) : n >= 10 ? n.toFixed(1) : n.toFixed(2)).replace(/\.?0+$/, '') + SUF[i];
}
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const L = () => LOCS[S.loc];
function bought(kind, arg) { return L().manage.some((m, i) => S.l.bought.includes(i) && m[0] === kind && (arg === undefined || m[5] === arg)); }
function countBought(kind, arg) { return L().manage.filter((m, i) => S.l.bought.includes(i) && m[0] === kind && (arg === undefined || m[5] === arg)).length; }
function stBought(si) { const st = L().stations[si]; return st.open || bought('station', si) || S.l.built.includes(si); }
function stationOpen(si) { return stBought(si) && S.l.opened.includes(si); }
function stState(si) { return !stBought(si) ? 'slot' : S.l.opened.includes(si) ? 'ready' : 'box'; }
const BUILD_COST = 5;
const BOARD = [0.116, 0.675]; // board centre on st_prep, fraction of station height
function milestoneMul(lv) { let m = 1; MILESTONES.forEach(x => { if (lv >= x) m *= 2; }); return m; }
function dishPrice(d) { const lv = S.l.lv[d]; return DISH[d].price * lv * milestoneMul(lv) * (bought('price', d) ? 2 : 1); }
function dishCook(d) { const lv = S.l.lv[d]; let t = DISH[d].cook * (bought('speed', d) ? 0.7 : 1); if (lv >= 25) t *= 0.8; if (lv >= 50) t *= 0.8; return t; }
function upCost(d) { const D = DISH[d]; return Math.ceil(D.cost * Math.pow(D.grow, S.l.lv[d] - 1)); }
function boostMul() { return Date.now() < S.boostUntil ? 2 : 1; }
function incomePerSec() {
  const ds = L().dishes; let avgP = 0, avgT = 0; ds.forEach(d => { avgP += dishPrice(d); avgT += dishCook(d); });
  avgP /= ds.length; avgT /= ds.length;
  const w = Math.min(S.l.work, S.l.cust); return w * avgP / (avgT + 2.6) * boostMul() * floorMul();
}
function locProgress() {
  const ds = L().dishes; let s = 0; ds.forEach(d => s += Math.min(S.l.lv[d], L().goal)); return s / (ds.length * L().goal);
}

/* ---------------- world entities ---------------- */
let cats = [], workers = [], stations = [], fx = [];
let cv, ctx, T = 0;
function resetWorld() {
  cats = []; workers = []; fx = [];
  stations = L().stations.map((st, i) => ({ ...st, i, busy: null, prog: 0, pop: 0 }));
  for (let i = 0; i < S.l.work; i++) addWorker(true);
  spawnTimer = 0.3;
}
function addWorker(atHome) {
  const h = L().home[workers.length % L().home.length];
  workers.push({ spr: WORK[workers.length % WORK.length], x: atHome ? h[0] : L().spawn[0], y: atHome ? h[1] : h[1], tx: h[0], ty: h[1], state: 'idle', task: null, carry: null, hop: Math.random() * 6, face: 1, sq: 0 });
}
let spawnTimer = 0;
function spawnCustomer() {
  const Lc = L(); const used = cats.filter(c => c.state !== 'leave' && c.state !== 'out').map(c => c.q);
  const free = Lc.queue.map((q, i) => i).filter(i => i < S.l.cust && !used.includes(i));
  if (!free.length) return;
  const q = free[0];
  const vip = !!L().vip && Math.random() < 0.12;
  const d = pick(Lc.dishes);
  const sd = Math.random() < 0.5 ? -1 : 1, sx = sd < 0 ? -90 : 1170;
  const c = { spr: vip ? 'c_vip' : pick(CUST), x: sx, y: Lc.entry[1], q, dish: d, state: 'walk', path: [], vip, hop: Math.random() * 6, face: 1, wait: 0, bubble: 0, sq: 0 };
  const [qx, qy] = Lc.queue[q];
  c.path = [[sd < 0 ? Math.min(qx, Lc.entry[0]) - 60 : Math.max(qx, Lc.entry[0]) + 60, Lc.entry[1]], [qx, qy]];
  cats.push(c);
}
// guest that finished their stay walks out of the door/elevator and off the side of the screen
function guestOut(spr) {
  const Lc = L(), sd = Math.random() < 0.5 ? -1 : 1;
  cats.push({ spr, x: Lc.exit[0], y: Lc.exit[1], q: -1, state: 'out', path: [Lc.exitVia || Lc.entry, [sd < 0 ? -100 : 1180, Lc.entry[1] + rnd(-10, 10)]], hop: Math.random() * 6, face: sd, sq: 0, bubble: 0 });
}
// free rooms minus guests already being served / walking to the elevator
function freeRoomsNow() { return L().suites ? freeSuites().length : rooms().filter(r => r.s === 0).length; }
function roomCap() { return freeRoomsNow() - cats.filter(o => o.q >= 0 && (o.taken || o.state === 'happy' || o.state === 'leave')).length; }
function guestInside(c) { if (L().suites) suiteCheckIn(c); else checkIn(c); }
function moveTo(e, tx, ty, dt, sp) {
  const dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy);
  if (d < 4) { e.x = tx; e.y = ty; return true; }
  const s = Math.min(d, sp * dt); e.x += dx / d * s; e.y += dy / d * s; if (Math.abs(dx) > 2) e.face = dx > 0 ? 1 : -1; e.walking = true; return false;
}

function update(dt) {
  T += dt;
  const Lc = L();
  spawnTimer -= dt;
  if (spawnTimer <= 0) { spawnCustomer(); spawnTimer = rnd(0.8, 1.6); }
  // customers
  for (const c of cats) {
    c.walking = false;
    if (c.state === 'walk') {
      if (moveTo(c, c.path[0][0], c.path[0][1], dt, 330)) { c.path.shift(); if (!c.path.length) { c.state = 'wait'; c.bubble = 0.001; c.face = 1; } }
    } else if (c.state === 'wait') { c.wait += dt; c.bubble = Math.min(1, c.bubble + dt * 5); }
    else if (c.state === 'happy') { c.t -= dt; if (c.t <= 0) { c.state = 'leave'; c.path = [Lc.exitVia || Lc.entry, Lc.exit]; } }
    else if (c.state === 'leave') { if (moveTo(c, c.path[0][0], c.path[0][1], dt, 360)) { c.path.shift(); if (!c.path.length) { c.dead = true; guestInside(c); } } }
    else if (c.state === 'out') { if (moveTo(c, c.path[0][0], c.path[0][1], dt, 360)) { c.path.shift(); if (!c.path.length) c.dead = true; } }
    c.sq = Math.max(0, c.sq - dt * 4);
  }
  cats = cats.filter(c => !c.dead);
  // workers
  while (workers.length < S.l.work) addWorker(true);
  for (const w of workers) {
    w.walking = false; w.sq = Math.max(0, w.sq - dt * 4);
    if (w.state === 'idle') {
      const c = roomCap() > 0 && cats.find(c => c.state === 'wait' && !c.taken);
      if (c) {
        const sts = stations.filter(s => s.dish === c.dish && stationOpen(s.i) && !s.busy);
        if (sts.length) {
          const st = sts.reduce((a, b) => Math.hypot(a.x - w.x, a.y - w.y) < Math.hypot(b.x - w.x, b.y - w.y) ? a : b);
          c.taken = w; st.busy = w; w.task = { c, st }; w.state = 'toStation';
        }
      }
      if (w.state === 'idle') { moveTo(w, w.tx, w.ty, dt, 380); }
    } else if (w.state === 'toStation') {
      const st = w.task.st; const co = st.co || Lc.cookOff; const side = st.x < 540 ? 1 : -1; const oy = co ? co[1] : (st.spr.startsWith('s2_') ? 4 : -st.w * 0.2); const ox = co ? co[0] : side * st.w * (st.spr.startsWith('s2_') ? 0.72 : 0.66);
      if (moveTo(w, st.x + ox, st.y + oy, dt, 420)) { w.state = 'cook'; w.t = 0; w.face = st.x < w.x ? -1 : 1; }
    } else if (w.state === 'cook') {
      const st = w.task.st; w.t += dt * boostCook(); st.prog = Math.min(1, w.t / dishCook(st.dish));
      if (st.prog >= 1) { st.prog = 0; st.busy = null; st.pop = 1; w.carry = st.dish; w.state = 'deliver'; w.sq = 1; }
    } else if (w.state === 'deliver') {
      const c = w.task.c; const ty = Lc.behind;
      if (moveTo(w, c.x, ty, dt, 420)) { serve(w, c); }
    }
  }
  for (const st of stations) st.pop = Math.max(0, st.pop - dt * 3);
  updateRooms(dt);
  if (Lc.suites) updateSuites(dt);
  // fx
  for (const f of fx) { f.t += dt; }
  fx = fx.filter(f => f.t < f.life);
  // boost badge / free button
  tickUI(dt);
}
function boostCook() { return 1; }
function serve(w, c) {
  const p = dishPrice(c.dish) * (c.vip ? 5 : 1) * boostMul() * floorMul();
  addCoins(p); S.l.served = (S.l.served || 0) + 1;
  c.state = 'happy'; c.t = 0.8; c.sq = 1; c.bubble = 0; w.carry = null; w.state = 'idle'; w.task = null; w.sq = 1;
  const h = L().home[workers.indexOf(w) % L().home.length]; w.tx = h[0]; w.ty = h[1];
  fx.push({ kind: 'heart', x: c.x, y: c.y - 200, t: 0, life: 0.9 });
  floatText('+' + fmt(p), c.x, c.y - 230 + cam, c.vip ? '#ffd84a' : '#fff');
  flyCoin(c.x, c.y - 120 + cam);
  sfx('coin');
}

/* ---------------- rooms (facade windows) ---------------- */
// 0 free (dark) · 1 occupied (lit) · 2 checked-out (needs housekeeping)
function rooms() { const n = L().windows.length; if (!S.l.rooms || S.l.rooms.length !== n) S.l.rooms = Array.from({ length: n }, () => ({ s: 0, t: 0, rs: 0 })); return S.l.rooms; }
function checkIn(c) {
  const R = rooms(), free = R.map((r, i) => i).filter(i => R[i].s === 0); if (!free.length) { guestOut(c.spr); return; }
  const r = R[pick(free)]; r.s = 1; r.t = rnd(25, 45); r.flash = 1; r.spr = c.spr;
}
function floorMul() {
  const W = L().windows, R = rooms(); const rows = {};
  W.forEach((w, i) => { rows[w.row] = rows[w.row] || [0, 0]; rows[w.row][0]++; if (R[i].s === 1) rows[w.row][1]++; });
  return 1 + 0.25 * Object.values(rows).filter(r => r[0] === r[1]).length;
}
let rsTimer = 15, hkHint = null;
function updateRooms(dt) {
  const R = rooms(), auto = bought('clean');
  R.forEach(r => {
    r.flash = Math.max(0, (r.flash || 0) - dt * 2);
    if (r.s === 1) { r.t -= dt; if (r.t <= 0) { r.s = 2; guestOut(r.spr || pick(CUST)); r.t = auto ? 4 : 0; r.rs = 0; if (!S.done.includes('hk') && !S.done.includes('hkt')) { S.done.push('hkt'); toast('A guest checked out — the room needs cleaning!'); } } }
    else if (r.s === 2 && auto) { r.t -= dt; if (r.t <= 0) r.s = 0; }
    if (r.rs) r.rs = Math.max(0, r.rs - dt);
  });
  if (L().roomService) { rsTimer -= dt; if (rsTimer <= 0) { rsTimer = rnd(14, 24); const lit = R.filter(r => r.s === 1 && !r.rs); if (lit.length) pick(lit).rs = 12; } }
}
function drawWindows() {
  const W = L().windows, R = rooms();
  W.forEach((w, i) => {
    const r = R[i], x0 = w.x - w.w / 2, y0 = w.y - w.h / 2;
    if (r.s === 1) {
      const g = ctx.createLinearGradient(0, y0, 0, y0 + w.h); g.addColorStop(0, '#ffe9a6'); g.addColorStop(1, '#ffc35a');
      ctx.fillStyle = g; ctx.globalAlpha = 0.92; ctx.fillRect(x0, y0, w.w, w.h); ctx.globalAlpha = 1;
      // little cat silhouette in the window
      const cx = w.x + (i % 2 ? 14 : -14), cy = y0 + w.h;
      ctx.fillStyle = 'rgba(120,60,30,.55)'; ctx.beginPath(); ctx.ellipse(cx, cy - w.h * 0.2, w.w * 0.17, w.h * 0.22, 0, Math.PI, 0); ctx.fill();
      ctx.beginPath(); ctx.arc(cx, cy - w.h * 0.42, w.w * 0.11, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx - w.w * .11, cy - w.h * .45); ctx.lineTo(cx - w.w * .08, cy - w.h * .62); ctx.lineTo(cx - w.w * .02, cy - w.h * .5); ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx + w.w * .11, cy - w.h * .45); ctx.lineTo(cx + w.w * .08, cy - w.h * .62); ctx.lineTo(cx + w.w * .02, cy - w.h * .5); ctx.fill();
      if (r.flash) { ctx.fillStyle = `rgba(255,255,255,${r.flash * .7})`; ctx.fillRect(x0, y0, w.w, w.h); }
      if (r.rs) bubble(w.x, y0 + 6, 1, 'h_rs');
    } else if (r.s === 2) {
      ctx.fillStyle = 'rgba(150,120,100,.55)'; ctx.fillRect(x0, y0, w.w, w.h);
      const b = Math.abs(Math.sin(T * 4 + i)) * 6; bubble(w.x, y0 + 6 - b, 1, 'h_hk');
      if (!S.done.includes('hk') && !hkHint) hkHint = i;
    }
  });
  if (hkHint != null && !S.done.includes('hk') && R[hkHint] && R[hkHint].s === 2) {
    const w = W[hkHint], b = Math.abs(Math.sin(T * 5)) * 18;
    if (IMG.st_paw) drawSprite('st_paw', w.x + 70 - b * 0.6, w.y + 130 + b * 0.6, 120);
    ctx.font = '700 42px F'; ctx.textAlign = 'center'; ctx.lineWidth = 9; ctx.strokeStyle = '#4a211a'; ctx.fillStyle = '#fff';
    const ty = w.y + w.h / 2 + 175; ctx.strokeText('Tap to clean the room!', 540, ty); ctx.fillText('Tap to clean the room!', 540, ty);
  } else if (hkHint != null && R[hkHint] && R[hkHint].s !== 2) hkHint = null;
  const fm = floorMul();
  if (fm > 1 && W.length) { ctx.font = '700 36px F'; ctx.textAlign = 'center'; ctx.lineWidth = 8; ctx.strokeStyle = '#4a211a'; ctx.fillStyle = '#ffe36a';
    const y = W.length ? W[W.length - 1].y + W[0].h : 0; ctx.strokeText('Full floor  x' + fm.toFixed(2), 540, y); ctx.fillText('Full floor  x' + fm.toFixed(2), 540, y); }
}
function tapWindow(x, y) {
  const W = L().windows, R = rooms();
  const i = W.findIndex(w => Math.abs(x - w.x) < w.w * 0.75 && Math.abs(y - w.y) < w.h * 0.9 + 30); if (i < 0) return false;
  const r = R[i], w = W[i], base = dishPrice(L().dishes[0]);
  if (r.s === 2) { r.s = 0; r.flash = 1; if (!S.done.includes('hk')) { S.done.push('hk'); hkHint = null; setTimeout(() => toast('Clean rooms get new guests — fill a floor for a bonus!'), 600); } confettiAt(w.x, w.y, 14); const tip = Math.max(2, base * 3); addCoins(tip); floatText('Clean! +' + fmt(tip), w.x, w.y - 40, '#8fe35a'); burst(w.x, w.y, 6); sfx('coin'); return true; }
  if (r.s === 1 && r.rs) { r.rs = 0; const g = base * 8; addCoins(g); floatText('Room service +' + fmt(g), w.x, w.y - 40, '#ffe36a'); burst(w.x, w.y, 10); sfx('fanfare'); return true; }
  return false;
}

/* ---------------- suites (Royal Purrlace tower) ---------------- */
let cam = 0, camV = 0; // cam > 0 scrolls the world down so upper floors come into view
const camMax = () => L().suites ? -WORLD_TOP + 40 : 0;
function suites() { if (!S.l.su) S.l.su = SUITES.map(r => ({ lv: 1, st: r.i === 0 ? 'open' : 'lock', occ: null, fill: 0 })); return S.l.su; }
const suitePrice = i => SUITES[i].base * suites()[i].lv * milestoneMul(suites()[i].lv);
const suiteStay = i => { const lv = suites()[i].lv; let t = 9; if (lv >= 25) t *= .8; if (lv >= 50) t *= .8; return t; };
const suiteCost = i => Math.ceil(SUITES[i].base * 2.5 * Math.pow(1.14, suites()[i].lv - 1));
const freeSuites = () => suites().map((u, i) => i).filter(i => suites()[i].st === 'open' && !suites()[i].occ);
function suiteCheckIn(c) {
  const f = freeSuites(); if (!f.length) { guestOut(c.spr); return; }
  const i = f[0], u = suites()[i]; u.occ = { spr: c.spr, t: suiteStay(i), T: suiteStay(i) }; u.flash = 1;
}
function updateSuites(dt) {
  const U = suites();
  U.forEach((u, i) => {
    u.flash = Math.max(0, (u.flash || 0) - dt * 2); u.pop = Math.max(0, (u.pop || 0) - dt * 3);
    if (u.occ) { u.occ.t -= dt; if (u.occ.t <= 0) {
      const p = suitePrice(i) * boostMul(); addCoins(p);
      const R = SUITES[i]; floatText('+' + fmt(p), R.x, R.y - 150 + cam, SUITES[i].vip ? '#ffd84a' : '#fff'); flyCoin(R.x, R.y - 120 + cam); sfx('coin');
      guestOut(u.occ.spr); u.occ = null; } }
    const r = SUITES[i];
    if (u.st === 'lock' && r.req != null && U[r.req].st === 'open') {
      const tgt = Math.min(1, (U[r.req].lv - 1) / 9); u.fill += (tgt - u.fill) * 0.08;
      if (tgt >= 1 && u.fill > .985) { u.st = 'box'; u.pop = 1; confettiAt(r.x, r.y - 150 + cam, 40); sfx('fanfare'); save(); setTimeout(() => toast('New room! Tap the box to open'), 300); }
    }
  });
  // camera inertia
  if (!drag) { cam += camV * dt; camV *= Math.pow(0.04, dt); }
  cam = Math.max(0, Math.min(camMax(), cam));
}
function drawSuites() {
  const U = suites(), top = TOWER.base - TOWER.floors * TOWER.FH;
  // building body + shaft
  ctx.fillStyle = '#e9d6f2'; ctx.fillRect(14, top, 1052, TOWER.base - top);
  const sw = 112, sx = 540 - sw / 2;
  if (IMG.shaft4) { const th = sw * IMG.shaft4.height / IMG.shaft4.width; for (let y = top; y < TOWER.base; y += th - 1) ctx.drawImage(IMG.shaft4, sx, y, sw, Math.min(th, TOWER.base - y + 1)); }
  if (IMG.lift4) { // the elevator cabin cruises between floors
    const lh = sw * IMG.lift4.height / IMG.lift4.width, span = TOWER.base - top - lh - 20, q = (Math.sin(T * 0.45) + 1) / 2;
    ctx.drawImage(IMG.lift4, sx, TOWER.base - 10 - lh - q * span, sw, lh); }
  SUITES.forEach((r, i) => {
    const u = U[i], x0 = r.x - TOWER.RW / 2, y0 = r.y - TOWER.RH;
    const k = 1 + (u.pop || 0) * .06;
    ctx.save(); ctx.translate(r.x, r.y - TOWER.RH / 2); ctx.scale(k, k); ctx.translate(-r.x, -(r.y - TOWER.RH / 2));
    const img = IMG[u.st === 'open' ? r.spr : 'rm_build'];
    if (img) ctx.drawImage(img, x0, y0, TOWER.RW, TOWER.RH); else { ctx.fillStyle = '#ddd'; ctx.fillRect(x0, y0, TOWER.RW, TOWER.RH); }
    ctx.restore();
    if (u.st === 'open') {
      if (u.occ) {
        const q = 1 - u.occ.t / u.occ.T, bob = Math.sin(T * 2 + i) * 3;
        drawSprite(u.occ.spr, r.x + 30, r.y - 40 + bob, 140);
        ctx.fillStyle = 'rgba(74,33,26,.8)'; rr(r.x - 90, y0 + 70, 180, 22, 11); ctx.fill();
        ctx.fillStyle = '#8fe35a'; rr(r.x - 88, y0 + 72, Math.max(0, 176 * q), 18, 9); ctx.fill();
        if (u.flash) { ctx.fillStyle = `rgba(255,240,180,${u.flash * .6})`; ctx.fillRect(x0 + 20, y0 + 60, TOWER.RW - 40, TOWER.RH - 90); }
      }
      const lv = u.lv; ctx.font = '700 32px F'; ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(74,33,26,.85)'; rr(r.x - 60, r.y - 46, 120, 40, 20); ctx.fill();
      ctx.fillStyle = '#ffe36a'; ctx.fillText((r.vip ? '★ ' : '') + 'Lv ' + lv, r.x, r.y - 16);
      if (S.coins >= suiteCost(i)) { const b = Math.sin(T * 6) * 6, ax = x0 + 36, ay = y0 + 60 + b;
        ctx.fillStyle = '#4fbf3a'; ctx.strokeStyle = '#2f6b24'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(ax, ay - 26); ctx.lineTo(ax + 22, ay); ctx.lineTo(ax + 9, ay); ctx.lineTo(ax + 9, ay + 20); ctx.lineTo(ax - 9, ay + 20); ctx.lineTo(ax - 9, ay); ctx.lineTo(ax - 22, ay); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    } else if (u.st === 'box') {
      const b = Math.abs(Math.sin(T * 4 + i)) * 14; drawSprite('st_box', r.x, r.y - 30 - b, 220, { rot: Math.sin(T * 9) * 0.04 * (Math.sin(T * 1.3) > .6 ? 1 : 0) });
    } else if (r.req != null && U[r.req].st === 'open') {
      drawSlotCard({ x: r.x, y: r.y - 40, w: 300, dish: 'key4', pop: u.pop || 0 }, u.fill, null);
      ctx.font = '700 34px F'; ctx.textAlign = 'center'; ctx.lineWidth = 8; ctx.strokeStyle = '#4a211a'; ctx.fillStyle = '#fff';
      const t = 'Room ' + (r.req + 1) + ' to lvl 10';
      ctx.strokeText(t, r.x, r.y - 70); ctx.fillText(t, r.x, r.y - 70);
    } else { if (IMG.rm_build) { ctx.save(); ctx.globalAlpha = .45; ctx.drawImage(IMG.rm_build, x0, y0, TOWER.RW, TOWER.RH); ctx.restore(); } drawSprite('st_lock', r.x, r.y - 120, 110); }
  });
  if (IMG.roof4) { const w = 1080, h = w * IMG.roof4.height / IMG.roof4.width; ctx.drawImage(IMG.roof4, 0, top - h + 14, w, h); }
}
function suiteAt(x, y) { return SUITES.findIndex(r => Math.abs(x - r.x) < TOWER.RW / 2 && y < r.y && y > r.y - TOWER.RH - 18); }
let selSuite = null;
function openSuiteUpg(i) {
  selected = null; selSuite = i; const r = SUITES[i], el = $('upg');
  el.classList.remove('hidden'); el.style.animation = 'none'; el.offsetHeight; el.style.animation = '';
  let y = r.y - TOWER.RH - 470 + cam; if (y < 230) y = r.y + 40 + cam;
  el.style.left = Math.max(20, Math.min(680, r.x - 190)) + 'px'; el.style.top = y + 'px'; fillSuiteUpg(); sfx('tap');
}
function fillSuiteUpg() {
  const i = selSuite, u = suites()[i], lv = u.lv, r = SUITES[i];
  $('upgLvl').textContent = 'Level ' + lv; $('upgDish').textContent = r.name;
  const ms = MILESTONES.find(m => lv < m) || 200, prev = [0, ...MILESTONES].filter(m => m <= lv).pop();
  $('upgStars').innerHTML = [10, 25, 50].map(m => `<i class="${lv >= m ? 'on' : ''}">★</i>`).join('');
  $('upgBar').style.width = ((lv - prev) / (ms - prev) * 100) + '%';
  $('upgIco').src = A + 'u_coin.png'; $('upgProfit').textContent = fmt(suitePrice(i) * boostMul()); $('upgTime').textContent = suiteStay(i).toFixed(1) + 's';
  const c = suiteCost(i); $('upgCost').textContent = fmt(c); $('upgBuy').classList.toggle('off', S.coins < c);
  const nxt = SUITES.find(o => o.req === i);
  $('upgHint').innerHTML = nxt && lv < 10 ? `Lvl <b style="color:#3aa03a">10</b> opens a new room!` : `lvl ${ms}: x2 profit!`;
}
function buySuiteUpg() {
  const i = selSuite, c = suiteCost(i); if (S.coins < c) { shake($('upgBuy')); return false; }
  S.coins -= c; const u = suites()[i]; u.lv++; u.pop = 1; S.kitty = Math.min(30, S.kitty + 0.5);
  const r = SUITES[i];
  if (MILESTONES.includes(u.lv)) { toast('★ ' + r.name + ' x2 profit!'); burst(r.x, r.y - 150 + cam, 18); sfx('fanfare'); } else sfx('up');
  floatText('+1', r.x, r.y - TOWER.RH + cam, '#8fe35a'); fillSuiteUpg(); refreshHUD(); save(); return true;
}
function openSuiteBox(i) {
  const u = suites()[i], r = SUITES[i]; u.st = 'open'; u.lv = 1; u.pop = 1;
  burst(r.x, r.y - 150 + cam, 14); confettiAt(r.x, r.y - 150 + cam, 40); floatText('NEW ROOM!', r.x, r.y - 260 + cam, '#ffe36a'); sfx('fanfare'); save();
}

/* ---------------- render ---------------- */
function drawSprite(name, x, y, h, opts = {}) {
  if (name && name.startsWith('s2_') && IMG[name]) h = h * IMG[name].height / IMG[name].width;
  const im = IMG[name]; if (!im) return;
  const w = h * im.width / im.height;
  ctx.save(); ctx.translate(x, y);
  if (opts.flip) ctx.scale(-1, 1);
  if (opts.sx || opts.sy) ctx.scale(opts.sx || 1, opts.sy || 1);
  if (opts.rot) ctx.rotate(opts.rot);
  ctx.drawImage(im, -w / 2, -h, w, h);
  ctx.restore();
}
function shadow(x, y, r) { ctx.fillStyle = 'rgba(90,50,30,.22)'; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.32, 0, 0, 7); ctx.fill(); }
function drawCat(e, H) {
  const hopT = T * 11 + e.hop;
  let lift = 0, sx = 1, sy = 1;
  if (e.walking) { lift = Math.abs(Math.sin(hopT)) * 16; const k = Math.cos(hopT * 2) * 0.05; sx = 1 + k; sy = 1 - k; }
  else { const b = Math.sin(T * 3 + e.hop) * 0.025; sx = 1 - b; sy = 1 + b; }
  if (e.sq) { const k = Math.sin(e.sq * Math.PI) * 0.18; sx += k; sy -= k; }
  if (e.state === 'cook') { const c = Math.abs(Math.sin(T * 13)) * 0.06; sx += c; sy -= c; }
  shadow(e.x, e.y, H * 0.34 * (1 - lift / 80));
  drawSprite(e.spr, e.x, e.y - lift, H, { flip: e.face < 0, sx, sy });
  return lift;
}
function bubble(x, y, s, icon) {
  if (s <= 0) return;
  const k = s < 1 ? 1 + Math.sin(s * Math.PI) * 0.25 : 1;
  ctx.save(); ctx.translate(x, y); ctx.scale(k * Math.min(1, s * 1.5), k * Math.min(1, s * 1.5));
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#4a211a'; ctx.lineWidth = 7;
  rr(-52, -100, 104, 92, 30); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-14, -12); ctx.lineTo(0, 12); ctx.lineTo(14, -12); ctx.fill(); ctx.stroke();
  ctx.fillRect(-16, -16, 32, 10);
  if (icon) drawSprite(icon, 0, -22, 70);
  ctx.restore();
}
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function heart(x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = '#ff4f6a'; ctx.strokeStyle = '#4a211a'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(0, 30); ctx.bezierCurveTo(-60, -10, -30, -55, 0, -25); ctx.bezierCurveTo(30, -55, 60, -10, 0, 30); ctx.fill(); ctx.stroke(); ctx.restore();
}
function render() {
  const Lc = L();
  ctx.save(); ctx.translate(0, cam);
  if (Lc.suites) { const g = ctx.createLinearGradient(0, WORLD_TOP, 0, 0); g.addColorStop(0, '#a7c8ff'); g.addColorStop(1, '#cfc6fc'); ctx.fillStyle = g; ctx.fillRect(0, WORLD_TOP - 400, 1080, 402 - WORLD_TOP); }
  ctx.drawImage(IMG[Lc.bg], 0, 0, 1080, 1920);
  if (Lc.suites) drawSuites();
  drawWindows();
  const list = [];
  stations.forEach(st => list.push({ y: st.y, f: () => drawStation(st) }));
  cats.forEach(c => list.push({ y: c.y, f: () => drawCustomer(c) }));
  eggSpots().forEach(e => list.push({ y: e.y, f: () => drawEgg(e) }));
  workers.forEach(w => list.push({ y: w.y + (w.state === 'cook' ? 80 : 0), f: () => drawWorker(w) }));
  list.sort((a, b) => a.y - b.y).forEach(o => o.f());
  // overlays: progress rings + bubbles last
  stations.forEach(st => { if (!st.busy) return;
    const cx = st.x, cy = st.y - st.w * (st.spr.startsWith('s2_') ? 1.38 : 1.12);
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx, cy, 30, 0, 7); ctx.fill();
    ctx.lineWidth = 10; ctx.strokeStyle = '#4fbf3a'; ctx.beginPath(); ctx.arc(cx, cy, 24, -Math.PI / 2, -Math.PI / 2 + st.prog * Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 5; ctx.strokeStyle = '#4a211a'; ctx.beginPath(); ctx.arc(cx, cy, 31, 0, 7); ctx.stroke(); });
  const blocked = cats.some(c => c.state === 'wait') && roomCap() <= 0;
  cats.forEach(c => { if (c.state === 'wait') bubble(c.x + 30, c.y - 165, c.bubble, blocked && !Lc.suites && rooms().some(r => r.s === 2) ? 'h_hk' : DISH[c.dish].icon); });
  if (blocked) {
    const dirty = !Lc.suites && rooms().some(r => r.s === 2);
    const t = Lc.suites ? 'All rooms are busy — build more rooms!' : dirty ? 'No clean rooms — tap the dirty windows!' : 'Hotel is full — guests are waiting';
    const qy = Math.min(...Lc.queue.map(q => q[1])) - 250, p = 1 + Math.sin(T * 5) * 0.03;
    ctx.save(); ctx.translate(540, qy); ctx.scale(p, p); ctx.font = '700 36px F'; ctx.textAlign = 'center';
    const tw = ctx.measureText(t).width + 50; ctx.fillStyle = '#e8364f'; rr(-tw / 2, -32, tw, 60, 30); ctx.fill();
    ctx.lineWidth = 5; ctx.strokeStyle = '#fff'; rr(-tw / 2, -32, tw, 60, 30); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.fillText(t, 0, 10); ctx.restore();
  }
  for (const f of fx) if (f.kind === 'crumb') { const q = f.t / f.life; ctx.fillStyle = `rgba(255,240,180,${1 - q})`; ctx.beginPath(); ctx.arc(f.x + q * 20, f.y - q * 30, 6, 0, 7); ctx.fill(); }
  for (const f of fx) if (f.kind === 'heart') { const q = f.t / f.life; heart(f.x, f.y - q * 60, Math.min(1, q * 5) * (1 - Math.max(0, q - .7) * 3)); }
  ctx.restore();
  if (Lc.suites && cam < 30) { // scroll hint
    const b = Math.abs(Math.sin(T * 3)) * 10, t = 'Swipe down to see your rooms';
    ctx.font = '700 38px F'; ctx.textAlign = 'center'; const tw = ctx.measureText(t).width + 110;
    ctx.fillStyle = 'rgba(74,33,26,.88)'; rr(540 - tw / 2, 222 + b, tw, 66, 33); ctx.fill();
    ctx.fillStyle = '#ffe36a'; ctx.beginPath(); ctx.moveTo(540 - tw / 2 + 32, 268 + b); ctx.lineTo(540 - tw / 2 + 54, 268 + b); ctx.lineTo(540 - tw / 2 + 43, 244 + b); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillText(t, 552, 268 + b); }
}
function plusPath(cx, cy, R, t) {
  const a = t / 2; ctx.beginPath();
  ctx.moveTo(cx - a, cy - R); ctx.lineTo(cx + a, cy - R); ctx.lineTo(cx + a, cy - a); ctx.lineTo(cx + R, cy - a); ctx.lineTo(cx + R, cy + a); ctx.lineTo(cx + a, cy + a);
  ctx.lineTo(cx + a, cy + R); ctx.lineTo(cx - a, cy + R); ctx.lineTo(cx - a, cy + a); ctx.lineTo(cx - R, cy + a); ctx.lineTo(cx - R, cy - a); ctx.lineTo(cx - a, cy - a); ctx.closePath();
}
// compact slot card, like the reference: small white square, pink fill rising, white plus on top
function drawSlotCard(st, fill, label) {
  const S0 = 112, cx = st.x, cy = st.y - st.w * 0.4, x0 = cx - S0 / 2, y0 = cy - S0 / 2;
  const k = 1 + st.pop * 0.12; ctx.save(); ctx.translate(cx, cy); ctx.scale(k, k); ctx.translate(-cx, -cy);
  ctx.fillStyle = 'rgba(74,33,26,.15)'; rr(x0 + 4, y0 + 8, S0, S0, 18); ctx.fill();
  ctx.fillStyle = '#fff'; rr(x0, y0, S0, S0, 18); ctx.fill();
  ctx.save(); rr(x0, y0, S0, S0, 18); ctx.clip();
  const top = y0 + S0 * (1 - fill);
  ctx.fillStyle = '#ff6f98'; ctx.fillRect(x0, top, S0, S0);
  ctx.restore();
  ctx.save(); ctx.setLineDash([10, 7]); ctx.lineWidth = 4; ctx.strokeStyle = '#d9cfc6'; rr(x0 + 5, y0 + 5, S0 - 10, S0 - 10, 14); ctx.stroke(); ctx.restore();
  // plus
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#cfc4ba'; ctx.lineWidth = 3;
  rr(cx - 11, cy - 34, 22, 68, 6); ctx.fill(); ctx.stroke(); rr(cx - 34, cy - 11, 68, 22, 6); ctx.fill(); ctx.stroke();
  ctx.fillRect(cx - 9, cy - 9, 18, 18);
  ctx.restore();
  if (label) {
    ctx.font = '700 40px F';
    const tw = 52 + ctx.measureText(label[0] + ' ' + label[1]).width;
    const hx = cx < 600 ? x0 + S0 + 18 : Math.min(1060 - tw, cx - tw / 2), hy = cx < 600 ? cy + 14 : cy - S0 / 2 - 24;
    drawSprite(DISH[st.dish].icon, hx + 22, hy + 16, 42);
    ctx.textAlign = 'left'; ctx.font = '700 40px F'; ctx.lineWidth = 9; ctx.strokeStyle = '#4a211a'; ctx.fillStyle = '#fff';
    ctx.strokeText(label[0], hx + 52, hy); ctx.fillText(label[0], hx + 52, hy);
    const w = ctx.measureText(label[0] + ' ').width; ctx.fillStyle = label[2] || '#8fe35a';
    ctx.strokeText(label[1], hx + 52 + w, hy); ctx.fillText(label[1], hx + 52 + w, hy);
  }
}
function drawStation(st) {
  const state = stState(st.i);
  const k = 1 + st.pop * 0.15;
  if (state === 'slot') {
    if (st.tut && stState(0) === 'slot') { ctx.save(); ctx.globalAlpha = .35; drawSprite(st.spr, st.x, st.y, st.w); ctx.restore(); return; }
    const lv = S.l.lv[st.dish];
    if (st.req) {
      const tgt = Math.min(1, (lv - 1) / (st.req - 1)); st.fill = st.fill == null ? Math.min(tgt, 0.9) : st.fill + (tgt - st.fill) * 0.08;
      if (tgt >= 1 && st.fill > 0.985) { // gauge filled → station unlocks itself as a surprise box
        S.l.built.push(st.i); st.pop = 1; confettiAt(st.x, st.y - 100, 40); sfx('fanfare'); save();
        setTimeout(() => toast('New station! Tap the box to open'), 300);
      }
      drawSlotCard(st, st.fill, S.loc === 0 ? ['Make it to lvl', String(st.req)] : null);
      if (S.loc !== 0) { const py = st.y - st.w * 0.4 + 82; ctx.font = '700 30px F'; ctx.textAlign = 'center'; const t = 'Lv ' + Math.min(lv, st.req) + '/' + st.req, tw = ctx.measureText(t).width + 30;
        ctx.fillStyle = 'rgba(74,33,26,.85)'; rr(st.x - tw / 2, py - 20, tw, 40, 20); ctx.fill(); ctx.fillStyle = '#ffe36a'; ctx.fillText(t, st.x, py + 10); }
    } else {
      const cost = st.cost || BUILD_COST;
      drawSlotCard(st, 1, null);
      const py = st.y - st.w * 0.4 + 82; ctx.font = '700 32px F'; ctx.textAlign = 'center';
      const tw = ctx.measureText(fmt(cost)).width + 56;
      ctx.fillStyle = S.coins >= cost ? '#4fbf3a' : 'rgba(74,33,26,.85)'; rr(st.x - tw / 2, py - 22, tw, 42, 21); ctx.fill();
      drawSprite('u_coin', st.x - tw / 2 + 20, py + 16, 34); ctx.fillStyle = '#fff'; ctx.fillText(fmt(cost), st.x + 12, py + 10);
    }
    return;
  }
  if (state === 'box') {
    const b = Math.abs(Math.sin(T * 4)) * 14, sq = 1 + Math.sin(T * 8) * 0.03;
    const g = ctx.createRadialGradient(st.x, st.y - 80, 10, st.x, st.y - 80, 170);
    g.addColorStop(0, 'rgba(255,250,200,.85)'); g.addColorStop(1, 'rgba(255,250,200,0)'); ctx.fillStyle = g; ctx.fillRect(st.x - 180, st.y - 260, 360, 360);
    shadow(st.x, st.y, st.w * 0.36);
    drawSprite('st_box', st.x, st.y - b, st.w * 1.15, { sx: 2 - sq, sy: sq, rot: Math.sin(T * 9) * 0.04 * (Math.sin(T * 1.3) > .6 ? 1 : 0) });
    return;
  }
  shadow(st.x, st.y, st.w * 0.42);
  const isPrep = st.spr === 'st_prep' && IMG.st_prep_empty;
  const work = st.busy && IMG[st.spr + '_w'] ? st.spr + '_w' : st.spr;
  const wob = st.busy && st.spr === 's2_washer' ? Math.sin(T * 40) * 0.012 : 0;
  drawSprite(isPrep ? 'st_prep_empty' : work, st.x, st.y + 10, st.w, { sx: k, sy: 2 - k, rot: wob });
  if (isPrep) {
    const H = st.w, bx = st.x + H * BOARD[0], by = st.y - H * BOARD[1];
    const kim = IMG.knife, kw = H * 0.34, kh = kw * kim.height / kim.width;
    if (st.busy && IMG['rb_' + (st.busy.spr || '')]) {
      if (chopPhase() > 0.97) fx.push({ kind: 'crumb', x: bx + rnd(-25, 25), y: by + rnd(0, 25), t: 0, life: 0.35 });
    } else if (st.busy) {
      // knife chops: pivot at the tip, handle rises and falls (anticipation up, fast down)
      const ph = (T * 2.6) % 1, up = ph < 0.6 ? Math.sin(ph / 0.6 * Math.PI / 2) : 1 - Math.pow((ph - 0.6) / 0.4, 2);
      ctx.save(); ctx.translate(bx - kw * 0.15, by + H * 0.05); ctx.rotate(-0.12 - up * 0.55);
      ctx.drawImage(kim, -kw * 0.1, -kh / 2, kw, kh); ctx.restore();
      if (ph > 0.97) fx.push({ kind: 'crumb', x: bx + rnd(-25, 25), y: by + rnd(0, 25), t: 0, life: 0.35 });
    } else {
      ctx.save(); ctx.translate(bx, by + H * 0.04); ctx.rotate(0.35); ctx.drawImage(kim, -kw / 2, -kh / 2, kw, kh); ctx.restore();
    }
  }
  // level badge
  const lv = S.l.lv[st.dish];
  ctx.font = '700 34px F'; ctx.textAlign = 'center';
  const by = st.y + 34; ctx.fillStyle = 'rgba(74,33,26,.85)'; rr(st.x - 44, by - 26, 88, 40, 18); ctx.fill();
  ctx.fillStyle = '#ffe36a'; ctx.fillText('Lv ' + lv, st.x, by + 6);
  if (S.coins >= upCost(st.dish)) {
    const b = Math.sin(T * 6) * 6; const ax = st.x - st.w * 0.45, ay = st.y - st.w * 0.8 + b;
    ctx.fillStyle = '#4fbf3a'; ctx.strokeStyle = '#2f6b24'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(ax, ay - 26); ctx.lineTo(ax + 22, ay); ctx.lineTo(ax + 9, ay); ctx.lineTo(ax + 9, ay + 20); ctx.lineTo(ax - 9, ay + 20); ctx.lineTo(ax - 9, ay); ctx.lineTo(ax - 22, ay); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
}
function eggSpots() {
  const n = S.l.eggs || 0, H = L().home, out = [];
  for (let i = 0; i < n; i++) { const h = H[(S.l.work + i) % H.length]; out.push({ x: h[0] + (i >= H.length ? 40 : 0), y: h[1], i }); }
  return out;
}
let eggOpening = null;
function drawEgg(e) {
  const opening = eggOpening && eggOpening.i === e.i;
  const g = ctx.createRadialGradient(e.x, e.y - 80, 10, e.x, e.y - 80, 150);
  g.addColorStop(0, 'rgba(255,250,200,.8)'); g.addColorStop(1, 'rgba(255,250,200,0)'); ctx.fillStyle = g; ctx.fillRect(e.x - 160, e.y - 240, 320, 320);
  shadow(e.x, e.y, 50);
  const b = opening ? 0 : Math.abs(Math.sin(T * 4 + e.i)) * 14, sq = 1 + Math.sin(T * 8 + e.i) * 0.03;
  const spr = opening && IMG.egg_open ? 'egg_open' : 'egg';
  if (IMG[spr]) drawSprite(spr, e.x, e.y - b, 170, { sx: 2 - sq, sy: sq, rot: opening ? Math.sin(T * 40) * 0.08 : 0 });
  if (!opening) { // yellow arrow like the original
    const ay = e.y - 230 - Math.abs(Math.sin(T * 5)) * 16;
    ctx.fillStyle = '#ffd23a'; ctx.strokeStyle = '#a06a10'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(e.x - 18, ay - 36); ctx.lineTo(e.x + 18, ay - 36); ctx.lineTo(e.x + 18, ay - 6); ctx.lineTo(e.x + 36, ay - 6); ctx.lineTo(e.x, ay + 28); ctx.lineTo(e.x - 36, ay - 6); ctx.lineTo(e.x - 18, ay - 6); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
}
function openEgg(e) {
  if (eggOpening) return; eggOpening = e; sfx('tap');
  setTimeout(() => {
    S.l.eggs--; S.l.work++; eggOpening = null;
    addWorker(false); const w = workers[workers.length - 1]; w.x = e.x; w.y = e.y; w.sq = 1;
    confettiAt(e.x, e.y - 120, 50); floatText('New cat!', e.x, e.y - 260, '#ffe36a'); sfx('fanfare'); save();
  }, 550);
}
function drawCustomer(c) {
  const L3door = L().entry; let fa = 1;
  if (L3door) fa = Math.max(0, Math.min(1, (c.y - L().exit[1]) / 60));
  ctx.save(); ctx.globalAlpha = fa;
  const lift = drawCat(c, c.vip ? 175 : 160);
  ctx.restore();
}
const RIG = { H: 168, shoulder: [-0.16, 0.47], back: [-0.12, 0.40], armLen: 0.42 };
const chopPhase = () => { const ph = (T * 2.6) % 1; return ph < 0.6 ? Math.sin(ph / 0.6 * Math.PI / 2) : 1 - Math.pow((ph - 0.6) / 0.4, 2); };
function drawArm(img, sx, sy, ang, len, knife) {
  const ah = len * img.height / img.width;
  ctx.save(); ctx.translate(sx, sy); ctx.rotate(ang);
  ctx.drawImage(img, -len, -ah / 2, len, ah);
  if (knife && IMG.knife) {
    const k = IMG.knife, kw = len * 0.95, kh = kw * k.height / k.width;
    ctx.translate(-len * 0.86, 0); ctx.rotate(-0.55);
    ctx.drawImage(k, -kw * 0.8, -kh / 2, kw, kh);
    ctx.rotate(0.55); ctx.drawImage(img, -len * 0.14, -ah / 2, len * 0.28, ah); // paw over handle
  }
  ctx.restore();
}
function drawRigCook(w) {
  const st = w.task.st, H = RIG.H, body = IMG['rb_' + w.spr], arm = IMG['ra_' + w.spr];
  const dir = st.x < w.x ? 1 : -1; // 1 = facing left (sprites are drawn facing left)
  const up = chopPhase(), bob = up * 3;
  shadow(w.x, w.y, H * 0.34);
  ctx.save(); ctx.translate(w.x, w.y); ctx.scale(dir, 1);
  const L = H * RIG.armLen, bw = H * 0.82, bh = bw * body.height / body.width;
  // cat's right paw (viewer-left side) holds the knife: shoulder tucked behind the body edge at chest height,
  // so the paw comes out from the side, never from the face. slow lift, fast strike.
  drawArm(arm, -H * 0.27, -H * 0.36 + bob, 0.12 + up * 0.45, H * 0.55, st.spr === 'st_prep');
  ctx.save(); ctx.scale(1 + up * 0.02, 1 - up * 0.02); ctx.drawImage(body, -bw / 2, -bh + bob, bw, bh); ctx.restore();
  ctx.restore();
}
function drawWorker(w) {
  if (w.state === 'cook' && IMG['rb_' + w.spr] && IMG['ra_' + w.spr]) { drawRigCook(w); return; }
  const lift = drawCat(w, 165);
  if (w.carry) drawSprite(DISH[w.carry].icon, w.x, w.y - 150 - lift, 66);
}

/* ---------------- UI ---------------- */
let selected = null, freeTimer = 45, uiAcc = 0;
function addCoins(n) { S.coins += n; bumpCoins(); }
function bumpCoins() { const el = $('coins'); el.textContent = fmt(S.coins); }
function refreshHUD() {
  $('coins').textContent = fmt(S.coins); $('gems').textContent = fmt(S.gems);
  $('incomePct').textContent = Math.round(100 * boostMul() * floorMul()) + '%';
  $('progFill').style.width = Math.max(6, locProgress() * 100).toFixed(1) + '%';
  const done = locProgress() >= 1;
  $('btnNext').classList.toggle('hidden', !(done && S.loc < 3));
  const next = nextManage(); $('manDot').classList.toggle('hidden', !(next.length && S.coins >= next[0].cost));
  $('dailyDot').classList.toggle('hidden', !dailyReady());
  $('locNum').textContent = S.loc + 1; $('hcName').textContent = L().name;
  const pr = locProgress(); $('progTxt').textContent = Math.floor(pr * 100) + '%';
  $('hcStars').innerHTML = [0.25, 0.5, 0.75, 1].map(t => `<i class="${pr >= t ? 'on' : ''}">★</i>`).join('');
  renderTask();
  if (selected != null) fillUpg(); else if (selSuite != null) fillSuiteUpg();
  // live affordability in open lists (coins keep coming in while a popup is open)
  document.querySelectorAll('#cardBody [data-cost]').forEach(b => b.classList.toggle('can', S.coins >= +b.dataset.cost));
}
function tickUI(dt) {
  uiAcc += dt;
  if (Date.now() < S.boostUntil) { $('boostTag').classList.remove('hidden'); const r = Math.ceil((S.boostUntil - Date.now()) / 1000); $('boostTime').textContent = Math.floor(r / 60) + 'm ' + String(r % 60).padStart(2, '0') + 's'; }
  else $('boostTag').classList.add('hidden');
  if ($('btnFree').classList.contains('hidden')) { freeTimer -= dt; if (freeTimer <= 0) { $('btnFree').classList.remove('hidden'); $('freeAmt').textContent = '+' + fmt(freeAmount()); } }
  tutRender();
  if (uiAcc > 0.25) { uiAcc = 0; refreshHUD(); }
}
function freeAmount() { return Math.max(10, Math.round(incomePerSec() * 40)); }

function openUpg(si) {
  selected = si; const st = stations[si]; const el = $('upg');
  el.classList.remove('hidden'); el.style.animation = 'none'; el.offsetHeight; el.style.animation = '';
  let x = st.x - 190, y = st.y - st.w - 520 + cam;
  if (y < 230) y = st.y + 70; // below if no room
  el.style.left = Math.max(20, Math.min(1080 - 400, x)) + 'px'; el.style.top = y + 'px';
  fillUpg(); sfx('tap');
}
function fillUpg() {
  const st = stations[selected];
  if (stState(st.i) === 'slot') {
    $('upgLvl').textContent = DISH[st.dish].name; $('upgDish').textContent = 'New station';
    $('upgStars').innerHTML = ''; $('upgBar').style.width = '0%';
    $('upgIco').src = A + DISH[st.dish].icon + '.png'; $('upgProfit').textContent = fmt(dishPrice(st.dish)); $('upgTime').textContent = dishCook(st.dish).toFixed(1) + 's';
    const bc = st.cost || BUILD_COST; $('upgCost').textContent = fmt(bc); $('upgBuy').classList.toggle('off', S.coins < bc); $('upgHint').textContent = 'Build it!';
    return;
  } const d = st.dish; const lv = S.l.lv[d];
  $('upgLvl').textContent = 'Level ' + lv; $('upgDish').textContent = DISH[d].name;
  const ms = MILESTONES.find(m => lv < m) || 200; const prev = [0, ...MILESTONES].filter(m => m <= lv).pop();
  $('upgStars').innerHTML = [10, 25, 50].map(m => `<i class="${lv >= m ? 'on' : ''}">★</i>`).join('');
  $('upgBar').style.width = ((lv - prev) / (ms - prev) * 100) + '%';
  $('upgIco').src = A + DISH[d].icon + '.png';
  $('upgProfit').textContent = fmt(dishPrice(d) * boostMul()); $('upgTime').textContent = dishCook(d).toFixed(1) + 's';
  const c = upCost(d); $('upgCost').textContent = fmt(c); $('upgBuy').classList.toggle('off', S.coins < c);
  $('upgHint').innerHTML = lv < L().goal ? `Make it to lvl <b style="color:#3aa03a">${Math.min(ms, L().goal)}</b>${ms <= L().goal ? ' — x2 profit!' : ''}` : (ms < 200 ? `lvl ${ms}: x2 profit!` : 'Max star!');
}
function buyUpg() {
  if (selSuite != null) return buySuiteUpg();
  if (selected == null) return false;
  if (stState(selected) === 'slot') return buildStation(selected);
  const d = stations[selected].dish; const c = upCost(d);
  if (S.coins < c) { shake($('upgBuy')); return false; }
  S.coins -= c; S.l.lv[d]++; S.kitty = Math.min(30, S.kitty + 0.5);
  const st = stations[selected]; st.pop = 1;
  const lv = S.l.lv[d];
  if (MILESTONES.includes(lv)) { toast('★ ' + DISH[d].name + ' x2 profit!'); burst(st.x, st.y - 120 + cam, 18); sfx('fanfare'); }
  else sfx('up');
  floatText('+1', st.x, st.y - st.w - 20 + cam, '#8fe35a');
  
  refreshHUD(); save();
  if (locProgress() >= 1 && !S.done.includes('goal' + S.loc)) { S.done.push('goal' + S.loc); setTimeout(() => toast(S.loc < 3 ? 'Location complete! Tap ➜ to move' : 'Pawville complete! 🎉'), 300); }
  return true;
}
function closeUpg() { selected = null; selSuite = null; $('upg').classList.add('hidden'); }

/* ---------------- current task ---------------- */
function taskList() {
  const d0 = L().dishes[0], n = L().name;
  return [
    { t: 'Serve 5 guests', k: 'served', n: 5, rew: 5 },
    { t: 'Upgrade ' + DISH[d0].name + ' to lvl 5', f: () => S.l.lv[d0], n: 5, rew: 10 },
    { t: 'Hire a new cat', f: () => S.l.work, n: 2, rew: 10 },
    { t: 'Serve 25 guests', k: 'served', n: 25, rew: 15 },
    { t: 'Unlock a second station', f: () => S.l.opened.length + (S.l.su ? S.l.su.filter(u => u.st === 'open').length : 0), n: 2, rew: 20 },
    { t: 'Upgrade ' + DISH[d0].name + ' to lvl 25', f: () => S.l.lv[d0], n: 25, rew: 30 },
    { t: 'Complete ' + n, f: () => Math.floor(locProgress() * 100), n: 100, rew: 50 },
  ];
}
function curTask() { const L0 = taskList(), i = S.l.task || 0; return i < L0.length ? L0[i] : null; }
function taskVal(t) { return t.k ? (S.l[t.k] || 0) : t.f(); }
function renderTask() {
  const t = curTask(), el = $('tasks'); if (!t || tut) { el.classList.add('hidden'); return; } el.classList.remove('hidden');
  const v = Math.min(t.n, taskVal(t)), done = v >= t.n;
  $('tkText').textContent = t.t; $('tkFill').style.width = (v / t.n * 100) + '%'; $('tkBox').className = done ? 'ok' : '';
  $('tkClaim').classList.toggle('hidden', !done); $('tkRew').textContent = t.rew; el.classList.toggle('done', done);
}
function claimTask() {
  const t = curTask(); if (!t || taskVal(t) < t.n) return;
  S.gems += t.rew; S.l.task = (S.l.task || 0) + 1; const r = $('tkClaim').getBoundingClientRect();
  burst((r.left + r.width / 2 - offX) / scale, (r.top - offY) / scale, 8, 'u_gem'); sfx('fanfare'); save(); refreshHUD();
}

/* manage */
function nextManage() {
  return L().manage.map((m, i) => ({ m, i, cost: m[3] })).filter(o => !S.l.bought.includes(o.i)).slice(0, 4);
}
function openManage() {
  closeUpg(); $('kitty').classList.remove('hidden');
  $('kittyFill').style.width = (S.kitty / 30 * 100) + '%'; $('kittyGems').textContent = Math.floor(S.kitty);
  showCard('Manage Eatery', () => {
    const list = nextManage();
    if (!list.length) return '<p class="lead">All upgrades bought here! 🐾</p>';
    return list.map(o => `<div class="row"><div class="ic"><img src="${A + o.m[4]}.png"></div><div class="tx"><b>${o.m[1]}</b><small>${o.m[2]}</small></div>
      <button class="price ${S.coins >= o.cost ? 'can' : ''}" data-buy="${o.i}" data-cost="${o.cost}"><img src="${A}u_coin.png">${fmt(o.cost)}</button></div>`).join('');
  });
}
function buyManage(i) {
  const m = L().manage[i]; if (S.coins < m[3]) { toast('Not enough coins'); return; }
  S.coins -= m[3]; S.l.bought.push(i); S.kitty = Math.min(30, S.kitty + 1);
  if (m[0] === 'cust') S.l.cust++;
  if (m[0] === 'work') { S.l.eggs = (S.l.eggs || 0) + 1; setTimeout(() => toast('Tap the present to meet your new cat!'), 700); }
  if (m[0] === 'station') { const st = stations[m[5]]; st.pop = 1; burst(st.x, st.y - 80, 14); setTimeout(() => toast('Tap the box to open it!'), 900); }
  sfx('fanfare'); toast(m[1] + ' ✔'); save(); renderCard();
}

/* card modal infra */
let cardFn = null;
function showCard(title, fn) { cardFn = fn; $('cardTitle').textContent = title; $('modal').classList.remove('hidden'); renderCard(true); }
function renderCard(anim) { if (cardFn) { $('cardBody').innerHTML = cardFn(); if (!anim) $('cardBody').querySelectorAll('.row').forEach(r => r.style.animation = 'none'); } refreshHUD(); }
function closeCard() {
  const m = $('modal'); if (m.classList.contains('hidden')) return;
  m.classList.add('closing'); setTimeout(() => { m.classList.remove('closing'); m.classList.add('hidden'); }, RM ? 0 : 160); $('kitty').classList.add('hidden'); cardFn = null; }

/* paw program shop */
function openPaw() {
  closeUpg();
  showCard('Paw Program', () => {
    const inc = 100 * boostMul();
    return `<div class="banner"><img src="${A}u_coin.png">Final Dish Income: <em>${inc}%</em></div>
    <div class="row"><div class="ic"><img src="${A}u_coin.png"></div><div class="tx"><b>Coin Booster</b><small>x2 income for 10m · <em>${inc * 2 > 200 ? inc : 200}%</em></small></div><button class="price can" data-act="ad">▶ Use</button></div>
    <div class="row"><div class="ic" style="font-size:90px">⏩</div><div class="tx"><b>Income Booster 20m</b><small>Increases to <em>200%</em></small></div><button class="price gem" data-act="b20"><img src="${A}u_gem.png">30</button></div>
    <div class="row"><div class="ic" style="font-size:90px">⏰</div><div class="tx"><b>4 hour time skip</b><small>Get <em>+${fmt(incomePerSec() * 14400 / boostMul())}</em> instantly</small></div><button class="price gem" data-act="skip"><img src="${A}u_gem.png">120</button></div>
    <div class="row"><div class="ic"><img src="${A}w_chef.png"></div><div class="tx"><b>Cat Chef Costume</b><small>Income Increase <em>+33%</em></small></div><button class="price" data-act="soon">Details</button></div>
    <div class="row" style="background:#ffe0f2"><div class="ic"><img src="${A}u_gem.png"></div><div class="tx"><b>Quick Booster Pack</b><small>500 gems + boosters</small></div><button class="price pink" data-act="iap">19.99 PLN</button></div>`;
  });
}
function pawAct(a) {
  if (a === 'ad') { startBoost(10); closeCard(); }
  else if (a === 'b20') { if (S.gems < 30) return toast('Not enough gems'); S.gems -= 30; startBoost(20); closeCard(); }
  else if (a === 'skip') { if (S.gems < 120) return toast('Not enough gems'); S.gems -= 120; const g = incomePerSec() * 14400 / boostMul(); addCoins(g); toast('+' + fmt(g) + ' coins!'); burst(540, 900, 24); closeCard(); }
  else if (a === 'iap') toast('Store purchase — not in prototype');
  else toast('Coming soon');
  save(); refreshHUD();
}
function startBoost(min) { S.boostUntil = Math.max(Date.now(), S.boostUntil) + min * 60000; toast('x2 income for ' + min + ' min!'); sfx('fanfare'); save(); }

/* daily */
function dailyReady() { return S.daily < 7 && Date.now() - S.dailyAt > (S.daily === 0 ? -1 : 20 * 3600 * 1000); }
function openDaily() {
  closeUpg();
  showCard('Daily Rewards', () => {
    let h = '<p class="lead">Log in for 7 days to receive gifts worth of <em>1500 Gems!</em></p><div class="days">';
    for (let d = 1; d <= 6; d++) {
      const cl = d <= S.daily, ready = d === S.daily + 1 && dailyReady();
      h += `<div class="day ${cl ? 'claimed' : ''}"><h4>Day ${d}</h4><img src="${A}u_gem.png"><b>50</b>${ready ? '<button class="green" data-act="claim">Claim</button>' : (cl ? '' : '<small>🐾</small>')}</div>`;
    }
    h += `<div class="day day7"><img src="${A}c_vip.png"><div><h4 style="width:auto;padding:0 30px">Day 7</h4><b style="font-size:40px">Gentlecat Costume</b><small>Income Increase +81%</small></div></div></div>`;
    return h;
  });
}
function claimDaily() { S.daily++; S.dailyAt = Date.now(); S.gems += 50; toast('+50 gems'); sfx('fanfare'); burst(540, 900, 16, 'u_gem'); save(); renderCard(); }

/* map */
function openMap() {
  closeUpg(); $('map').classList.remove('hidden');
  $('mapProg').textContent = S.unlocked + '/7';
  const items = [
    { n: 'Cat Motel', img: 'card_h1.jpg', food: ['h_key'] },
    { n: 'Paw Inn', img: 'card_h2.jpg', food: ['h_key', 'h_towel'] },
    { n: 'Grand Meow Hotel', img: 'card_h3.jpg', food: ['h_key', 'h_towel', 'h_bags'] },
    { n: 'Royal Purrlace', img: 'card_h4.jpg', food: ['h_key', 'h_bell'] },
    { n: 'Coming soon', img: 'card_h3.jpg', food: [], soon: true },
  ];
  $('mapList').innerHTML = items.map((it, i) => {
    const cur = i === S.loc, done = i < S.loc, locked = it.soon || i >= S.unlocked;
    const pct = cur ? Math.floor(locProgress() * 100) : done ? 100 : 0;
    const status = done ? `<div class="mst done"><img src="${A}f_check.png">Completed</div>`
      : cur ? `<div class="mst cur"><span>You are here</span><div class="mbar"><i style="width:${pct}%"></i><b>${pct}%</b></div></div>`
      : `<div class="mst lock"><img src="${A}f_lock.png"><span>${it.soon ? 'Coming soon' : 'Finish ' + items[i - 1].n}</span></div>`;
    return `<div class="loc ${locked ? "locked" : ""} ${cur ? "current" : ""}" data-loc="${i}" style="animation-delay:${i * 0.07}s">
      <div class="num">${i + 1}</div><h3>${it.n}</h3>
      <div class="art"><div class="glow"></div><img src="${A + it.img}"></div>
      ${status}
      <div class="lbl">${locked ? 'Menu' : 'New services!'}</div><div class="food">${it.food.map(f => `<span><img src="${A + f}.png"></span>`).join('')}</div></div>
      ${i < items.length - 1 ? '<div class="path"><i></i><i></i><i></i></div>' : ''}`;
  }).join('');
  requestAnimationFrame(() => { const c = $('mapList').querySelector('.current'); if (c) c.scrollIntoView({ block: 'center' }); });
  sfx('tap');
}
/* move to next location */
function moveNext() {
  if (locProgress() < 1 || S.loc >= 3) return;
  const n = S.loc + 1;
  $('celTitle').textContent = 'Grand Opening!';
  $('celImg').src = A + 'card_h' + (n + 1) + '.jpg';
  $('celSub').textContent = LOCS[n].name + ' — new services!';
  $('celebrate').classList.remove('hidden'); confetti(140); sfx('fanfare');
  S.loc = n; S.unlocked = Math.max(S.unlocked, n + 1); S.l = freshLoc(n);
  S.coins = Math.max(S.coins, [0, 30, 300, 3000][n]); cam = 0; // seed money like the original
  resetWorld(); save(); refreshHUD(); showLocTitle();
}
function showLocTitle() { const t = $('locTitle'); t.innerHTML = `<span class="otl" style="font-size:52px">${L().name}</span>`; t.style.opacity = 1; setTimeout(() => t.style.opacity = 0, 2500); }

/* ---------------- tutorial ---------------- */
let tut = null; // 'build' | 'buildBtn' | 'box' | 'opening' | 'wait' | 'upgrade' | 'upBtn'
const TUT_TEXT = { build: 'Tap here to build your first station!', buildBtn: 'Buy it!', box: 'Tap the surprise box!', upgrade: 'Upgrade your station to earn more!', upBtn: 'Tap to upgrade!' };
const tutShown = () => tut && TUT_TEXT[tut] !== undefined;
function tutStart() { if (S.loc === 0 && !S.done.includes('tut')) { const st = stState(0); tut = st === 'slot' ? 'build' : st === 'box' ? 'box' : 'wait'; } }
function tutNext() {
  if (!tut) return;
  const nx = { build: 'buildBtn', buildBtn: 'box', box: 'opening', opening: 'wait', upgrade: 'upBtn', upBtn: null }[tut];
  tut = nx; if (tut === null) { S.done.push('tut'); save(); }
  tutRender(true);
}
function tutTarget() {
  if (tut === 'buildBtn' || tut === 'upBtn') {
    const r = $('upgBuy').getBoundingClientRect(); if (!r.width) return null;
    return { x: (r.left + r.width / 2 - offX) / scale, y: (r.top + r.height / 2 - offY) / scale, r: r.width / scale / 2 + 16, btn: true };
  }
  const st = stations[0]; return { x: st.x, y: st.y - st.w * 0.45, r: st.w * 0.78 };
}
function tutRender(force) {
  const el = $('tut');
  if (tut && (S.loc !== 0 || S.done.includes('tut'))) tut = null;
  if (tut === 'wait' && S.coins >= upCost(L().dishes[0]) && stationOpen(0)) tut = 'upgrade';
  if (!tutShown()) { el.classList.add('hidden'); return; }
  const t = tutTarget(); if (!t) return;
  el.classList.remove('hidden');
  el.style.background = `radial-gradient(circle at ${t.x}px ${t.y}px, rgba(20,10,5,0) ${t.r}px, rgba(20,10,5,.72) ${t.r + 16}px)`;
  const ring = $('tutRing'); ring.style.left = (t.x - t.r) + 'px'; ring.style.top = (t.y - t.r) + 'px'; ring.style.width = ring.style.height = (t.r * 2) + 'px';
  const paw = $('tutPaw'); paw.style.left = (t.x + t.r * 0.45) + 'px'; paw.style.top = (t.y - t.r * 0.45 - 140) + 'px';
  const tx = $('tutText'); tx.textContent = TUT_TEXT[tut];
  const below = t.y < 900; tx.style.top = (below ? t.y + t.r + 150 : t.y - t.r - 190) + 'px';
}
function tutTap(e) {
  e.preventDefault(); e.stopPropagation();
  const [x, y] = toWorld(e); const t = tutTarget(); if (!t) return;
  if (Math.hypot(x - t.x, y - t.y) > t.r + 10) { $('tutRing').animate([{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 300 }); return; }
  const step = tut;
  if (step === 'build' || step === 'upgrade') { openUpg(0); tutNext(); }
  else if (step === 'buildBtn') buyUpg();
  else if (step === 'box') { tutNext(); openBox(stations[0]); }
  else if (step === 'upBtn') { buyUpg(); tutNext(); }
}

/* ---------------- fx (DOM) ---------------- */
function floatText(txt, x, y, col) {
  const e = document.createElement('div'); e.className = 'float'; e.textContent = txt; e.style.color = col || '#fff';
  e.style.left = x + 'px'; e.style.top = y + 'px'; e.style.transform = 'translate(-50%,0)';
  $('fx').appendChild(e);
  e.animate([{ transform: 'translate(-50%,0) scale(.4)', opacity: 1 }, { transform: 'translate(-50%,-30px) scale(1.15)', offset: .2 }, { transform: 'translate(-50%,-120px) scale(1)', opacity: 0 }], { duration: 1000, easing: 'ease-out' }).onfinish = () => e.remove();
}
function flyCoin(x, y, icon = 'u_coin', target = 'coins') {
  const e = document.createElement('img'); e.src = A + icon + '.png'; e.className = 'flycoin'; $('fx').appendChild(e);
  const tg = target === 'coins' ? [470, 95] : [760, 95];
  const mx = (x + tg[0]) / 2 + rnd(-120, 120), my = Math.min(y, tg[1]) - rnd(0, 200);
  e.animate([{ left: x - 35 + 'px', top: y - 35 + 'px', transform: 'scale(.6)' }, { left: mx + 'px', top: my + 'px', transform: 'scale(1.1)', offset: .45 }, { left: tg[0] - 35 + 'px', top: tg[1] - 35 + 'px', transform: 'scale(.7)' }],
    { duration: 650, easing: 'ease-in' }).onfinish = () => { e.remove(); const p = document.querySelector(target === 'coins' ? '.coinpill' : '.gempill'); p.animate([{ transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 160 }); };
}
function burst(x, y, n, icon = 'u_coin') {
  if (RM) n = Math.min(n, 3);
  for (let i = 0; i < n; i++) {
    const e = document.createElement('img'); e.src = A + icon + '.png'; e.className = 'flycoin'; $('fx').appendChild(e);
    const a = rnd(0, Math.PI * 2), r = rnd(120, 300);
    e.animate([{ left: x - 35 + 'px', top: y - 35 + 'px', transform: 'scale(.3)' }, { left: x - 35 + Math.cos(a) * r + 'px', top: y - 35 + Math.sin(a) * r - 80 + 'px', transform: 'scale(1)', offset: .5 }, { left: (icon === 'u_coin' ? 470 : 760) - 35 + 'px', top: 55 + 'px', transform: 'scale(.6)', opacity: .8 }],
      { duration: 900 + i * 25, easing: 'cubic-bezier(.3,.7,.5,1)' }).onfinish = () => e.remove();
  }
}
function confettiAt(x, y, n) {
  if (RM) return;
  const cols = ['#ff6ea8', '#ffd84a', '#6ee0b4', '#b48cff', '#78beff'];
  for (let i = 0; i < n; i++) {
    const e = document.createElement('div'); e.style.cssText = `position:absolute;left:0;top:0;width:22px;height:10px;background:${pick(cols)};border-radius:3px`;
    $('fx').appendChild(e); const a = rnd(0, 6.28), r = rnd(80, 260);
    e.animate([{ transform: `translate(${x}px,${y}px) rotate(0)` }, { transform: `translate(${x + Math.cos(a) * r}px,${y + Math.sin(a) * r - 120}px) rotate(${rnd(-400, 400)}deg)`, offset: .4 }, { transform: `translate(${x + Math.cos(a) * r * 1.3}px,${y + 300}px) rotate(${rnd(-800, 800)}deg)`, opacity: 0 }], { duration: rnd(900, 1500), easing: 'ease-out' }).onfinish = () => e.remove();
  }
}
function confetti(n) {
  if (RM) return;
  const cols = ['#ff6ea8', '#ffd84a', '#6ee0b4', '#b48cff', '#78beff'];
  for (let i = 0; i < n; i++) {
    const e = document.createElement('div'); e.style.cssText = `position:absolute;width:26px;height:12px;background:${pick(cols)};border-radius:3px;z-index:80`;
    $('fx').appendChild(e); const x = rnd(0, 1080);
    e.animate([{ transform: `translate(${x}px,-40px) rotate(0)` }, { transform: `translate(${x + rnd(-200, 200)}px,1960px) rotate(${rnd(-900, 900)}deg)` }], { duration: rnd(1800, 3500), delay: rnd(0, 700), easing: 'cubic-bezier(.2,.5,.6,1)' }).onfinish = () => e.remove();
  }
}
$('fx').style.zIndex = 85;
let toastT = 0;
function toast(t) { const e = $('toast'); e.textContent = t; e.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('show'), 1800); }
function shake(el) { el.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-12px)' }, { transform: 'translateX(12px)' }, { transform: 'translateX(0)' }], { duration: 220 }); sfx('no'); }

/* ---------------- sound (synth) ---------------- */
let AC = null;
function sfx(k) {
  try {
    if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)();
    const t = AC.currentTime; const seq = { coin: [[1320, .06, .08], [1760, .1, .07]], tap: [[600, .05, .1]], up: [[700, .05, .1], [1050, .08, .1]], no: [[220, .12, .1]], fanfare: [[523, .1, .1], [659, .1, .1], [784, .1, .1], [1047, .25, .1]] }[k] || [];
    let o = 0;
    for (const [f, d, v] of seq) {
      const os = AC.createOscillator(), g = AC.createGain(); os.type = 'triangle'; os.frequency.value = f; os.connect(g); g.connect(AC.destination);
      g.gain.setValueAtTime(0, t + o); g.gain.linearRampToValueAtTime(v, t + o + .01); g.gain.exponentialRampToValueAtTime(.001, t + o + d + .08);
      os.start(t + o); os.stop(t + o + d + .1); o += d * .8;
    }
  } catch (e) { }
}

/* ---------------- input ---------------- */
let scale = 1, offX = 0, offY = 0;
function layout() {
  const app = $('app'); scale = Math.min(innerWidth / 1080, innerHeight / 1920);
  offX = (innerWidth - 1080 * scale) / 2; offY = (innerHeight - 1920 * scale) / 2;
  app.style.transform = `translate(${offX}px,${offY}px) scale(${scale})`;
}
function toScreen(e) { return [(e.clientX - offX) / scale, (e.clientY - offY) / scale]; }
function toWorld(e) { const p = toScreen(e); return [p[0], p[1] - cam]; }
let drag = null;
function stationAt(x, y) {
  let best = null, bd = 1e9;
  stations.forEach(st => { const d = Math.hypot(st.x - x, st.y - st.w * 0.4 - y); if (d < st.w * 0.75 && d < bd) { bd = d; best = st; } });
  return best;
}
function onWorldTap(e) {
  if (tut) return;
  const [x, y] = toWorld(e);
  if (L().suites) { const si = suiteAt(x, y); if (si >= 0) { const u = suites()[si];
    if (u.st === 'box') { closeUpg(); return openSuiteBox(si); }
    if (u.st === 'open') return selSuite === si && !$('upg').classList.contains('hidden') ? closeUpg() : openSuiteUpg(si);
    closeUpg(); toast('Upgrade the room below to lvl 10'); return; } }
  if (tapWindow(x, y)) return;
  const egg = eggSpots().find(g => Math.hypot(g.x - x, g.y - 80 - y) < 110);
  if (egg) { closeUpg(); return openEgg(egg); }
  const st = stationAt(x, y);
  if (!st) return closeUpg();
  tapStation(st);
}
function tapStation(st) {
  const state = stState(st.i);
  if (state === 'box') { closeUpg(); return openBox(st); }
  if (state === 'slot' && !st.tut && !st.cost) { closeUpg(); sfx('no'); return; }
  if (state === 'slot' && st.req) { closeUpg(); st.pop = 1; toast(DISH[st.dish].name + ' lvl ' + st.req + ' unlocks a new station'); sfx('no'); return; }
  selected === st.i ? closeUpg() : openUpg(st.i);
}
function buildStation(i) {
  const bc = stations[i].cost || BUILD_COST;
  if (S.coins < bc) { shake($('upgBuy')); return false; }
  S.coins -= bc; S.l.built.push(i); closeUpg(); stations[i].pop = 1;
  burst(stations[i].x, stations[i].y - 120, 8); sfx('up'); save(); refreshHUD(); if (tut === 'buildBtn') tutNext();
  return false;
}
function openBox(st) {
  if (st.opening) return; st.opening = true; sfx('tap');
  let t0 = performance.now();
  const anim = () => {
    const q = (performance.now() - t0) / 450;
    st.pop = Math.min(1, q);
    if (q < 1) return requestAnimationFrame(anim);
    S.l.opened.push(st.i); st.opening = false; st.pop = 1;
    burst(st.x, st.y - 140, 14); confettiAt(st.x, st.y - 150, 40); floatText('NEW!', st.x, st.y - 260, '#ffe36a'); sfx('fanfare'); save(); if (tut === 'opening') tutNext();
  };
  anim();
}
let holdT = null, holdN = 0;
function holdStart(e) { e.preventDefault(); holdN = 0; if (!buyUpg()) return; const rep = () => { holdN++; if (buyUpg()) holdT = setTimeout(rep, Math.max(60, 260 - holdN * 25)); }; holdT = setTimeout(rep, 380); }
function holdEnd() { clearTimeout(holdT); holdT = null; }

function bind() {
  const wv = $('world');
  wv.addEventListener('pointerdown', e => { drag = { y: toScreen(e)[1], cam, moved: false, t: performance.now(), last: toScreen(e)[1] }; camV = 0; });
  wv.addEventListener('pointermove', e => { if (!drag) return; const y = toScreen(e)[1], dy = y - drag.y;
    if (Math.abs(dy) > 14 && camMax() > 0) { drag.moved = true; if (selected != null || selSuite != null) closeUpg(); }
    if (drag.moved) { const now = performance.now(); camV = (y - drag.last) / Math.max(0.016, (now - drag.t) / 1000); drag.t = now; drag.last = y; cam = Math.max(0, Math.min(camMax(), drag.cam + dy)); } });
  const end = e => { if (!drag) return; const d = drag; drag = null; if (!d.moved) onWorldTap(e); };
  wv.addEventListener('pointerup', end); wv.addEventListener('pointercancel', () => { drag = null; });
  $('tut').addEventListener('pointerdown', tutTap);
  const b = $('upgBuy'); b.addEventListener('pointerdown', holdStart); ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.addEventListener(ev, holdEnd));
  document.querySelectorAll('[data-open]').forEach(el => el.addEventListener('click', ev => {
    ev.stopPropagation(); const k = el.dataset.open; sfx('tap');
    if (k === 'manage') openManage(); else if (k === 'paw') openPaw(); else if (k === 'daily') openDaily(); else if (k === 'map') openMap();
  }));
  $('cardX').onclick = () => { closeCard(); sfx('tap'); };
  $('modal').addEventListener('click', e => { if (e.target.id === 'modal') closeCard(); });
  $('cardBody').addEventListener('click', e => {
    const bt = e.target.closest('[data-buy]'); if (bt) return buyManage(+bt.dataset.buy);
    const a = e.target.closest('[data-act]'); if (!a) return;
    if (a.dataset.act === 'claim') claimDaily(); else pawAct(a.dataset.act);
  });
  $('btnBoost').onclick = () => { startBoost(10); };
  $('btnFree').onclick = () => { const g = freeAmount(); addCoins(g); burst(930, 300, 12); $('btnFree').classList.add('hidden'); freeTimer = 60; sfx('coin'); save(); };
  $('btnNext').onclick = moveNext;
  $('tkClaim').onclick = claimTask;
  $('celBtn').onclick = () => { $('celebrate').classList.add('hidden'); sfx('tap'); };
  $('mapBack').onclick = () => $('map').classList.add('hidden');
  $('mapList').addEventListener('click', e => { const c = e.target.closest('[data-loc]'); if (!c) return; const i = +c.dataset.loc; if (i === S.loc) $('map').classList.add('hidden'); else if (i === S.loc + 1 && locProgress() >= 1) { $('map').classList.add('hidden'); moveNext(); } else toast(i > S.loc ? 'Finish the current location first' : 'Already completed ✔'); });
  addEventListener('resize', layout);
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
  setInterval(save, 5000);
}

/* ---------------- boot ---------------- */
function loadImages() {
  return Promise.all(NAMES.map(n => new Promise(res => { const i = new Image(); i.onload = () => { IMG[n] = i; res(); }; i.onerror = res; i.src = A + n + (n.startsWith('bg_') ? '.jpg' : '.png'); })));
}
let last = 0;
function loop(ts) {
  const dt = Math.min(0.05, (ts - last) / 1000 || 0); last = ts;
  if (!window.__paused) { try { update(dt * (window.__speed || 1)); render(); } catch (e) { if (!loop.warned) { loop.warned = 1; console.error(e); } } }
  requestAnimationFrame(loop);
}
async function boot() {
  layout();
  cv = $('world'); ctx = cv.getContext('2d');
  await document.fonts.load('700 40px F').catch(() => { });
  await loadImages();
  const loaded = load();
  S = loaded || newState();
  if (new URLSearchParams(location.search).has('reset')) S = newState();
  resetWorld(); bind(); refreshHUD();
  // offline earnings
  if (loaded) { const away = Math.min(7200, (Date.now() - S.t) / 1000); if (away > 60) { const g = incomePerSec() * away * 0.5; S.coins += g; setTimeout(() => toast('Welcome back! +' + fmt(g) + ' coins'), 900); } }
  const sp = $('splash');
  const go = () => { sp.remove(); sfx('tap'); showLocTitle(); setTimeout(tutStart, 900); };
  if (new URLSearchParams(location.search).has('nosplash')) go(); else sp.addEventListener('pointerdown', go, { once: true });
  requestAnimationFrame(loop);
  // debug/QA hooks
  window.CK = { S: () => S, give: n => { addCoins(n); refreshHUD(); }, L: () => L(), stations: () => stations, cats: () => cats, workers: () => workers, openUpg, openManage, openPaw, openDaily, openMap, moveNext, buyUpg, closeCard, tut: () => tut, tutTarget, openBox, incomePerSec, locProgress };
}
boot();
