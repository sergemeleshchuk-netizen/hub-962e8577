'use strict';
/* Cat Hotel — "Purrfect Resort" on the Frogs Kitchen Location_W1_L7 balance (balance.js), re-themed for a hotel:
   odd props = SERVICES made at staff stations (or by bellhops), even props = ROOM TYPES stacked as tower floors.
   Prop worktops (1/2/3/4 at lvl 1/10/50/100) = service workplaces or number of rooms of that type. */
const A = 'assets/';
const $ = id => document.getElementById(id);
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];

const PROPS = [
  { id: 'L7_Prop1', kind: 'room', name: 'Cozy Room', icon: 'ic_std', room: 'rm_std' },
  { id: 'L7_Prop2', kind: 'svc', name: 'Luggage Service', icon: 'h_bags', st: 's2_cart', stw: 's2_cart_w' },
  { id: 'L7_Prop3', kind: 'room', name: 'Comfort Room', icon: 'ic_cmf', room: 'rm_cmf' },
  { id: 'L7_Prop4', kind: 'svc', name: 'Dry Cleaning', icon: 'v4', st: 's4' },
  { id: 'L7_Prop5', kind: 'room', name: 'Family Room', icon: 'ic_fam', room: 'rm_fam' },
  { id: 'L7_Prop6', kind: 'svc', name: 'Housekeeping', icon: 'v3', st: 'st_hk' },
  { id: 'L7_Prop7', kind: 'room', name: 'Luxury Suite', icon: 'ic_vip', room: 'rm_vip' },
  { id: 'L7_Prop8', kind: 'svc', name: 'Room Service', icon: 'v2', st: 'st_rs' },
  { id: 'L7_Prop9', kind: 'room', name: 'Royal Penthouse', icon: 'ic_ph', room: 'rm_ph' },
  { id: 'L7_Prop10', kind: 'svc', name: 'Paw Spa', icon: 'v8', st: 's8' },
];
// the reception desk is decor: bellhops check guests in there and hand out the key instantly (no generator, no wait)
// reception: two low counter halves with a passage to the elevator in the middle; bellhops stand behind, guests walk up to the front
const COUNTER = { y: 1250, behind: 1252, front: 1372 }; // staff stand right behind the counter (it hides their legs)
const SPOTS = [260, 390, 690, 820].map(x => ({ x, y: COUNTER.front }));
// low reception counter, two halves with a passage to the elevator; the outer ends curl TOWARD the viewer
function counterPath(side) { // side -1 = left half, +1 = right half
  const g = 470, e = 200, R = 85, y = COUNTER.y, X = v => 540 + side * (540 - v);
  ctx.beginPath(); ctx.moveTo(X(g), y); ctx.lineTo(X(e), y);
  ctx.arc(X(e), y + R, R, side < 0 ? -Math.PI / 2 : -Math.PI / 2, side < 0 ? -Math.PI : 0, side < 0);
}
function drawCounter() {
  const H = 52; // front panel height (knee-high for a cat)
  for (const side of [-1, 1]) {
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.translate(0, H + 8); counterPath(side); ctx.lineWidth = 64; ctx.strokeStyle = 'rgba(70,30,60,.18)'; ctx.stroke(); ctx.restore(); // floor shadow
    for (let d = H; d >= 0; d -= 3) { ctx.save(); ctx.lineCap = 'butt'; ctx.translate(0, d); counterPath(side); ctx.lineWidth = 56; ctx.strokeStyle = d > H - 6 ? '#e8b64a' : d < 6 ? '#5a2e17' : '#8e4fa8'; ctx.stroke(); ctx.restore(); }
    ctx.save(); ctx.lineCap = 'butt'; ctx.translate(0, H * 0.55); counterPath(side); ctx.lineWidth = 50; ctx.setLineDash([60, 26]); ctx.strokeStyle = 'rgba(255,214,90,.55)'; ctx.stroke(); ctx.restore();
    ctx.save(); ctx.lineCap = 'butt'; counterPath(side); ctx.lineWidth = 62; ctx.strokeStyle = '#5a2e17'; ctx.stroke(); ctx.lineWidth = 54; ctx.strokeStyle = '#fbe9cf'; ctx.stroke();
    ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.translate(0, -12); counterPath(side); ctx.stroke(); ctx.restore();
  }
  drawSprite('h_bell', 330, COUNTER.y + 14, 0, { w: 54 }); drawSprite('h_bell', 750, COUNTER.y + 14, 0, { w: 54 });
}
const WAITER_FOOD = JSON.parse(BAL_C.WaiterCookedFood.replace(/'/g, '"'));
const C = { startSC: +BAL_C.StartSC, coeffA: +BAL_C.IncomeCoeffA, seats0: +BAL_C.StartSeatCount, speed: +BAL_C.WorkerBaseMoveSpeed };
const PX = 115, ENJOY = 2.0;
/* ---------- balance math ---------- */
function segOf(pi, L) { const R = BAL_P[PROPS[pi].id]; let s = R[0]; for (const r of R) if (r[0] <= L) s = r; return s; }
function nextSeg(pi, L) { return BAL_P[PROPS[pi].id].find(r => r[0] > L); }
// price to reach level L (from L-1); L=1 = unlock
function priceTo(pi, L) {
  const R = BAL_P[PROPS[pi].id], exact = R.find(r => r[0] === L && r[1] > 0);
  if (exact) return exact[1];
  const s = segOf(pi, L - 1 >= 1 ? L : 1); return s[7] * Math.exp(s[8] * L);
}
// income per serving at level L (before multipliers). Fixed rows use Income; formula rows interpolate
// geometrically between milestone IncomeBase values (last segment grows by exp(IncomeExponent)).
function incomeAt(pi, L) {
  const R = BAL_P[PROPS[pi].id], exact = R.find(r => r[0] === L && !r[6] && r[2] > 0);
  if (exact) return exact[2];
  const s = segOf(pi, L), n = nextSeg(pi, L);
  if (n && n[9] > 0) return s[9] * Math.pow(n[9] / s[9], (L - s[0]) / (n[0] - s[0]));
  return s[9] * Math.exp(s[10] * (L - s[0]));
}
const worktopsAt = (pi, L) => L < 1 ? 0 : segOf(pi, L)[3];
const baseTime = pi => BAL_P[PROPS[pi].id][0][4];
const MILES = [...new Set(BAL_P.L7_Prop1.filter(r => r[6] || r[5]).map(r => r[0]))].filter(l => l >= 10);
const MAXLV = 250;

/* ---------- state ---------- */
const SAVE = 'cathotel_h7_v3';
let S;
function fresh() { return { coins: C.startSC, gems: 0, lv: PROPS.map(() => 0), up: [], boostUntil: 0, t: Date.now(), done: [], eggs: [] }; }
function load() { try { const s = JSON.parse(localStorage.getItem(SAVE)); if (s && s.lv) return s; } catch (e) { } return null; }
function save() { S.t = Date.now(); try { localStorage.setItem(SAVE, JSON.stringify(S)); } catch (e) { } }
const bought = () => S.up.map(i => BAL_U[i - 1]);
function eff() {
  const e = { seats: C.seats0, waiters: 1, workers: 1, spd: PROPS.map(() => 1), inc: PROPS.map(() => 1), all: 1, wSpd: 1, waSpd: 1 };
  for (const [, t, p, v] of bought()) {
    const pi = PROPS.findIndex(o => o.id === p);
    if (t === 'ExtraCustomer') e.seats += v;
    else if (t === 'ExtraWorker') p === 'Waiter' ? e.waiters += v : e.workers += v;
    else if (t === 'PropSpeed') e.spd[pi] *= v;
    else if (t === 'PropIncome') e.inc[pi] *= v;
    else if (t === 'WorkerSpeedBonus') p === 'Waiter' ? e.waSpd += v : e.wSpd += v;
    else if (t === 'AllPropIncome') e.all *= v;
  }
  e.seats = Math.min(20, e.seats); return e;
}
let E;
const boost = () => Date.now() < S.boostUntil ? 2 : 1;
const serveIncome = pi => incomeAt(pi, S.lv[pi]) * E.inc[pi] * E.all * C.coeffA * boost();
const cookTime = pi => baseTime(pi) / E.spd[pi];
const SUF = ['', 'K', 'M', 'B', 'T', 'aa', 'ab', 'ac', 'ad', 'ae', 'af', 'ag'];
function fmt(n) {
  if (n < 1000) return n < 10 && n % 1 ? n.toFixed(1) : Math.floor(n).toString();
  let i = 0; while (n >= 1000 && i < SUF.length - 1) { n /= 1000; i++; }
  return (n >= 100 ? n.toFixed(0) : n >= 10 ? n.toFixed(1) : n.toFixed(2)).replace(/\.?0+$/, '') + SUF[i];
}

/* ---------- world layout ----------
   tower (room floors) above y=384 · lobby 384..1960 (elevator 540,1015 · seats on carpet) · staff floor 1960..2460 */
const VIEW_H = 1690;
const TOWER = { base: 384, FH: 236, RW: 210, RH: 190, xs: [118, 336, 744, 962], shaft: [452, 628], door: 776 }; // shaft = exact width of the lobby elevator doors, centred on x=540
const ROOM_PI = PROPS.map((p, i) => i).filter(i => PROPS[i].kind === 'room');
const floorOf = pi => ROOM_PI.indexOf(pi);
const roomPos = (pi, k) => ({ x: TOWER.xs[k], y: TOWER.base - floorOf(pi) * TOWER.FH });
const WORLD_TOP = TOWER.base - ROOM_PI.length * TOWER.FH - 330, WORLD_BOT = 1725; // bottom = gold line on the lobby carpet
const ELEV = { x: 540, y: 1020 }, LOBBY_Y = 1420; // guests stay in the zone in front of the counter
const SEATS = [{ x: 880, y: 1150 }, { x: 985, y: 1150 }, { x: 775, y: 1150 }]; [1475, 1555].forEach(y => [324, 411, 498, 585, 672, 759, 846, 933, 237].forEach(x => SEATS.push({ x, y })));

// hand-over shelf in the counter passage: service staff drop items from the lobby side, bellhops take them from behind
const PICK_Y = 1265, PICKUP = [505, 575].map(x => ({ x, item: null, res: false }));
const SVC_X = [140, 340, 540, 740, 940];
const STATIONS = PROPS.map((p, i) => p.kind !== 'svc' ? null : { pi: i, x: SVC_X[(i - 1) / 2], y: 1715, w: 128, busy: [], pop: 0 });
const SIDES = [-90, 1170]; // guests walk in/out along LOBBY_Y and never cross the counter line
/* ---------- entities ---------- */
let cats = [], staff = [], fx = [], T = 0, cam = -560, camV = 0;
const IMG = {};
const CUST = ['c_ginger', 'c_cream', 'c_grey', 'c_calico', 'c_tux', 'c_siam', 'c_white', 'c_brown'];
const rooms = PROPS.map(() => [null, null, null, null]); // occupant per room slot
const homeOf = (role, n) => role === 'waiter' ? { x: [300, 400, 690, 800, 210, 900, 350][n % 7], y: COUNTER.behind } : { x: 240 + (n % 5) * 200, y: 1628 };
function addStaff(role, at) {
  const n = staff.filter(s => s.role === role).length, home = homeOf(role, n);
  staff.push({ role, spr: role === 'waiter' ? pick(['w_ginger', 'w_grey']) : 'w_chef', x: at ? at.x : home.x, y: at ? at.y : home.y, home, task: null, carry: null, state: 'idle', t: 0, face: -1, hop: Math.random() * 6, sq: 0 });
}
function syncStaff() {
  for (const role of ['waiter', 'worker']) {
    const want = role === 'waiter' ? E.waiters : E.workers, have = staff.filter(s => s.role === role).length + S.eggs.filter(e => e.role === role).length;
    for (let k = have; k < want; k++) { const h = homeOf(role, have + (k - have)); S.eggs.push({ role, x: h.x + rnd(-20, 20), y: h.y + (role === 'waiter' ? 30 : 0) }); }
  }
}
const speedPx = s => C.speed * PX * (s.role === 'waiter' ? E.waSpd : E.wSpd);
function moveTo(e, x, y, dt, sp) {
  const dx = x - e.x, dy = y - e.y, d = Math.hypot(dx, dy); e.walking = false;
  if (d < 4) { e.x = x; e.y = y; return true; }
  const s = Math.min(d, sp * dt); e.x += dx / d * s; e.y += dy / d * s; if (Math.abs(dx) > 2) e.face = dx > 0 ? 1 : -1; e.walking = true; return false;
}
const openProps = () => PROPS.map((p, i) => i).filter(i => S.lv[i] > 0);
const roomCount = pi => worktopsAt(pi, S.lv[pi]);
const freeRoom = pi => { for (let k = 0; k < roomCount(pi); k++) if (!rooms[pi][k]) return k; return -1; };

/* guest flow: side → armchair → "?" → bellhop checks in & takes request →
   ROOM: wait for a free room of that type → elevator → stay (prop time) → pay → elevator → leave sideways
   SERVICE: staff/bellhop prepares it → bellhop brings it → guest enjoys → pays → leaves sideways */
let spawnT = 0.5;
function spawnCustomer() {
  const lobby = cats.filter(c => ['walk', 'ask', 'wait', 'roomwait', 'enjoy'].includes(c.state)).length;
  const usedSpots = new Set(cats.filter(c => c.spot != null).map(c => c.spot));
  const free = SPOTS.map((p, i) => i).filter(i => !usedSpots.has(i));
  if (!free.length || lobby >= Math.max(1, E.seats) || !openProps().length) return;
  const k = pick(free), sx = pick(SIDES);
  cats.push({ spr: pick(CUST), x: sx, y: LOBBY_Y, spot: k, seat: null, state: 'walk', next: 'ask', path: [{ x: sx < 0 ? 40 : 1040, y: LOBBY_Y }, SPOTS[k]], hop: Math.random() * 6, face: 1, sq: 0, b: 0, a: 1 });
}
const freeSeat = () => { const used = new Set(cats.filter(c => c.seat != null).map(c => c.seat)); for (let i = 0; i < E.seats; i++) if (!used.has(i)) return i; return -1; };
const KEYDESK = { x: 140, y: 1490 }; // key cabinet: front-left of the lobby
const LIFT_GATE = { x: 540, y: COUNTER.front - 6 }; // guests step into the passage and are taken up by the lift
function toLift(c) { const back = c.y < COUNTER.y; c.spot = null; c.seat = null; c.state = 'toLift'; c.path = back ? [{ x: 540, y: c.y }, LIFT_GATE] : [{ x: c.x, y: LOBBY_Y }, { x: LIFT_GATE.x, y: LOBBY_Y }, LIFT_GATE]; }
function goWait(c, st) { // sit down in an armchair to wait; if none is free, keep waiting at the counter
  const s = freeSeat(); if (s < 0) { c.state = st; return; }
  c.seat = s; c.spot = null; c.state = 'walk'; c.next = st; const P = SEATS[s]; c.path = P.y < COUNTER.y ? [{ x: c.x, y: LOBBY_Y }, { x: 540, y: LOBBY_Y }, { x: 540, y: P.y }, P] : [{ x: c.x, y: LOBBY_Y }, P];
}
const leaveSide = c => { const sx = pick(SIDES); const back = c.y < COUNTER.y; c.spot = null; c.seat = null; c.state = 'leave'; c.path = [...(back ? [{ x: 540, y: c.y }, { x: 540, y: LOBBY_Y + 20 }] : [{ x: c.x, y: LOBBY_Y + 20 }]), { x: sx, y: LOBBY_Y + 20 }]; };
function freeWorktop(pi) { return STATIONS[pi] && STATIONS[pi].busy.length < roomCount(pi); }
const pickupFree = () => PICKUP.find(c => !c.item && !c.res);

function update(dt) {
  T += dt; E = eff();
  spawnT -= dt; if (spawnT <= 0) { spawnCustomer(); spawnT = rnd(0.6, 1.4); }
  syncStaff();
  for (const c of cats) {
    if (c.state === 'walk' || c.state === 'leave' || c.state === 'toLift' || c.state === 'fromLift') {
      if (moveTo(c, c.path[0].x, c.path[0].y, dt, C.speed * PX)) { c.path.shift(); if (!c.path.length) {
        if (c.state === 'leave') c.dead = true;
        else if (c.state === 'toLift') { c.state = 'ride'; c.t = 0.8; }
        else if (c.state === 'fromLift') leaveSide(c);
        else { c.state = c.next || 'ask'; c.face = -1; } } }
      if (c.state === 'toLift') c.a = c.path.length <= 1 ? Math.max(0, Math.min(1, Math.hypot(c.x - LIFT_GATE.x, c.y - LIFT_GATE.y) / 50)) : 1; else if (c.state === 'fromLift') c.a = Math.min(1, c.a + dt * 3);
    } else if (c.state === 'roomwait') { const k = freeRoom(c.order); if (k >= 0) { rooms[c.order][k] = c; c.room = k; toLift(c); } }
    else if (c.state === 'ride') { c.t -= dt; if (c.t <= 0) { c.state = 'stay'; c.t = cookTime(c.order); c.T = c.t; } }
    else if (c.state === 'stay') { c.t -= dt; if (c.t <= 0) { pay(c, roomPos(c.order, c.room).x, roomPos(c.order, c.room).y - 120); rooms[c.order][c.room] = null; c.state = 'down'; c.t = 0.8; } }
    else if (c.state === 'down') { c.t -= dt; if (c.t <= 0) { c.x = LIFT_GATE.x; c.y = LIFT_GATE.y; c.a = 0; c.state = 'fromLift'; c.path = [{ x: LIFT_GATE.x, y: LOBBY_Y }]; } }
    else if (c.state === 'enjoy') { c.t -= dt; if (c.t <= 0) leaveSide(c); }
    c.b = (c.state === 'ask' || c.state === 'wait' || c.state === 'roomwait') ? Math.min(1, c.b + dt * 5) : 0; c.sq = Math.max(0, c.sq - dt * 4);
  }
  cats = cats.filter(c => !c.dead);
  for (const s of staff) {
    s.sq = Math.max(0, s.sq - dt * 4); const sp = speedPx(s);
    if (s.state === 'idle') { pickTask(s); if (s.state === 'idle') moveTo(s, s.home.x, s.home.y, dt, sp); continue; }
    const k = s.task;
    if (s.state === 'go') { if (moveTo(s, k.x, k.y, dt, sp)) { s.state = 'act'; s.t = k.dur; if (k.face) s.face = k.face; } }
    else if (s.state === 'act') { s.t -= dt; if (k.st) k.st.prog = 1 - s.t / k.dur; if (s.t <= 0) k.done(s); }
  }
  STATIONS.forEach(st => st && (st.pop = Math.max(0, st.pop - dt * 3)));
  fx.forEach(f => f.t += dt); fx = fx.filter(f => f.t < f.life);
  if (!drag) { cam += camV * dt; camV *= Math.pow(0.03, dt); }
  cam = Math.max(-(WORLD_BOT - VIEW_H), Math.min(-WORLD_TOP, cam));
}
function pay(c, x, y) {
  const p = serveIncome(c.order); S.coins += p; c.sq = 1;
  fx.push({ k: 'heart', x, y: y - 40, t: 0, life: 0.9 }); floatText('+' + fmt(p), x, y - 80 + cam); flyCoin(x, y + cam); sfx('coin');
}
function stationSpot(pi, slot) { const st = STATIONS[pi]; return { x: st.x + (slot % 2 ? 1 : -1) * (st.w * 0.66 + Math.floor(slot / 2) * 36), y: st.y + 6 }; }
function cook(s, pi, then) {
  const st = STATIONS[pi], slot = [0, 1, 2, 3].find(i => !st.busy.includes(i)); st.busy.push(slot);
  const p = stationSpot(pi, slot), rec = { prog: 0, slot };
  s.task = { x: p.x, y: p.y, dur: cookTime(pi), face: p.x < st.x ? 1 : -1, st: rec, done: () => { st.busy.splice(st.busy.indexOf(slot), 1); st.pop = 1; s.carry = pi; then(s); } };
  st.rings = st.rings || {}; st.rings[slot] = rec; s.state = 'go';
}
function pickTask(s) {
  if (s.role === 'waiter') {
    const c = cats.find(c => c.state === 'ask' && !c.claim);
    if (c) { c.claim = s; s.task = { x: c.x, y: COUNTER.behind, dur: 1, done: () => takeOrder(s, c) }; s.state = 'go'; return; }
    const slot = PICKUP.find(k => k.item && !k.claim);
    if (slot) { slot.claim = s; s.task = { x: slot.x, y: COUNTER.behind, dur: 0.6, done: () => { s.carry = slot.item.pi; const cu = slot.item.c; slot.item = null; slot.claim = null; deliverTo(s, cu); } }; s.state = 'go'; return; }
    
  } else {
    const w = cats.find(c => c.state === 'wait' && !c.job && freeWorktop(c.order));
    if (w && pickupFree()) {
      w.job = s; const cs = pickupFree(); cs.res = true;
      cook(s, w.order, () => { s.task = { x: cs.x, y: COUNTER.front + 40, dur: 0.5, done: () => { cs.res = false; cs.item = { pi: s.carry, c: w }; s.carry = null; s.state = 'idle'; s.task = null; } }; s.state = 'go'; });
    }
  }
}
function takeOrder(s, c) {
  const o = openProps(); c.order = o[Math.floor(Math.random() * o.length)]; c.claim = null; s.state = 'idle'; s.task = null;
  if (PROPS[c.order].kind === 'room') { c.key = 1; floatText('🔑', c.x, c.y - 170 + cam); sfx('tap'); const k = freeRoom(c.order); if (k >= 0) { rooms[c.order][k] = c; c.room = k; toLift(c); } else goWait(c, 'roomwait'); }
  else c.state = 'wait'; // service guests wait right at the counter; bellhops serve them across it
}
function deliverTo(s, c) {
  s.task = { x: c.x, y: COUNTER.behind, dur: 0.3, done: () => { pay(c, c.x, c.y - 150); c.state = 'enjoy'; c.t = ENJOY; s.carry = null; s.state = 'idle'; s.task = null; s.sq = 1; } }; s.state = 'go';
}
/* ---------- rendering ---------- */
let cv, ctx;
function drawSprite(n, x, y, h, o = {}) {
  const im = IMG[n]; if (!im) return; let w = h * im.width / im.height; if (o.w) { w = o.w; h = o.w * im.height / im.width; }
  ctx.save(); ctx.translate(x, y); if (o.flip) ctx.scale(-1, 1); if (o.sx) ctx.scale(o.sx, o.sy); if (o.rot) ctx.rotate(o.rot);
  if (o.a != null) ctx.globalAlpha *= o.a; ctx.drawImage(im, -w / 2, -h, w, h); ctx.restore();
}
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
const shadow = (x, y, r) => { ctx.fillStyle = 'rgba(90,50,30,.2)'; ctx.beginPath(); ctx.ellipse(x, y, r, r * .32, 0, 0, 7); ctx.fill(); };
function drawCat(e, H) {
  let lift = 0, sx = 1, sy = 1; const h = T * 11 + e.hop;
  if (e.walking) { lift = Math.abs(Math.sin(h)) * 14; const k = Math.cos(h * 2) * .05; sx = 1 + k; sy = 1 - k; } else { const b = Math.sin(T * 3 + e.hop) * .025; sx = 1 - b; sy = 1 + b; }
  if (e.sq) { const k = Math.sin(e.sq * Math.PI) * .18; sx += k; sy -= k; }
  if (e.state === 'act' && e.task && e.task.st) { const c = Math.abs(Math.sin(T * 12)) * .06; sx += c; sy -= c; }
  ctx.save(); if (e.a != null) ctx.globalAlpha = e.a;
  shadow(e.x, e.y, H * .32);
  // sprites are painted facing LEFT: mirror when walking right so cats always look where they go
  drawSprite(e.spr, e.x, e.y - lift, H, { flip: e.face > 0, sx, sy }); ctx.restore(); return lift;
}
function bubble(x, y, s, icon, txt) {
  if (s <= 0) return; ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#8a4a26'; ctx.lineWidth = 6; rr(-46, -92, 92, 82, 26); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-12, -12); ctx.lineTo(0, 10); ctx.lineTo(12, -12); ctx.fill(); ctx.stroke(); ctx.fillRect(-14, -16, 28, 9);
  if (icon) drawSprite(icon, 0, -20, 0, { w: 66 }); else { ctx.fillStyle = '#8a4a26'; ctx.font = '700 54px F'; ctx.textAlign = 'center'; ctx.fillText(txt, 0, -32); }
  ctx.restore();
}
function priceTag(x, y, price) {
  ctx.font = '700 32px F'; ctx.textAlign = 'center'; const t = fmt(price), tw = ctx.measureText(t).width + 62;
  ctx.fillStyle = S.coins >= price ? '#4fbf3a' : 'rgba(90,46,23,.88)'; rr(x - tw / 2, y - 24, tw, 48, 24); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; rr(x - tw / 2, y - 24, tw, 48, 24); ctx.stroke();
  drawSprite('u_coin', x - tw / 2 + 24, y + 18, 38); ctx.fillStyle = '#fff'; ctx.fillText(t, x + 14, y + 11);
}
function upArrow(ax, ay) { ctx.fillStyle = '#4fbf3a'; ctx.strokeStyle = '#2f6b24'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(ax, ay - 24); ctx.lineTo(ax + 20, ay); ctx.lineTo(ax + 8, ay); ctx.lineTo(ax + 8, ay + 18); ctx.lineTo(ax - 8, ay + 18); ctx.lineTo(ax - 8, ay); ctx.lineTo(ax - 20, ay); ctx.closePath(); ctx.fill(); ctx.stroke(); }
const canBuy = pi => S.lv[pi] < MAXLV && (S.lv[pi] > 0 || pi === 0 || S.lv[pi - 1] > 0) && S.coins >= priceTo(pi, S.lv[pi] + 1);
function drawTower() {
  const top = TOWER.base - ROOM_PI.length * TOWER.FH;
  // sky above lobby + building body
  const g = ctx.createLinearGradient(0, WORLD_TOP, 0, 0); g.addColorStop(0, '#a7c8ff'); g.addColorStop(1, '#cfc6fc'); ctx.fillStyle = g; ctx.fillRect(0, WORLD_TOP - 300, 1080, 302 - WORLD_TOP);
  ctx.fillStyle = '#e9d6f2'; ctx.fillRect(10, top, 1060, TOWER.base - top);
  const [s0, s1] = TOWER.shaft, sw = s1 - s0;
  const bot = TOWER.base; // shaft lives in the tower only; the cabin parks on the ground floor of the tower, right above the lobby doors
  if (IMG.shaft4) { const th = sw * IMG.shaft4.height / IMG.shaft4.width; for (let y = top; y < bot; y += th - 1) ctx.drawImage(IMG.shaft4, s0, y, sw, Math.min(th, bot - y + 1)); }
  const riders = cats.filter(c => c.state === 'ride' || c.state === 'down');
  if (IMG.lift4) { const lh = sw * IMG.lift4.height / IMG.lift4.width; let y = bot - lh;
    if (riders.length) { const c = riders[0], fy = roomPos(c.order, c.room).y - 6 - lh, q = 1 - Math.max(0, c.t) / 0.8; y = c.state === 'ride' ? bot - lh + (fy - (bot - lh)) * q : fy + ((bot - lh) - fy) * q; }
    ctx.drawImage(IMG.lift4, s0, y, sw, lh); }
  ROOM_PI.forEach(pi => {
    const f = floorOf(pi), by = TOWER.base - f * TOWER.FH, lv = S.lv[pi], n = roomCount(pi), prevOpen = pi === 0 || S.lv[pi - 1] > 0;
    for (let k = 0; k < 4; k++) {
      const x = TOWER.xs[k], img = k < n ? PROPS[pi].room : 'rm_build';
      ctx.save(); if (k >= n) ctx.globalAlpha = lv ? .55 : .4; drawSprite(img, x, by, 0, { w: TOWER.RW }); ctx.restore();
      const c = rooms[pi][k];
      if (c && c.state === 'stay') { const bob = Math.sin(T * 2 + k) * 3; drawSprite(c.spr, x + 18, by - 26 + bob, 112, { flip: k > 1 });
        ctx.fillStyle = 'rgba(90,46,23,.8)'; rr(x - 70, by - TOWER.RH + 30, 140, 18, 9); ctx.fill(); ctx.fillStyle = '#8fe35a'; rr(x - 68, by - TOWER.RH + 32, Math.max(0, 136 * (1 - c.t / c.T)), 14, 7); ctx.fill(); }
      if (lv && k >= n) { const need = [1, 10, 50, 100][k]; ctx.font = '700 26px F'; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(90,46,23,.85)'; rr(x - 62, by - 120, 124, 38, 19); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText('Lv ' + need, x, by - 93); }
    }
    // floor sign on the elevator shaft
    const mx = (s0 + s1) / 2, my = by - TOWER.FH + 46;
    if (lv) { ctx.font = '700 28px F'; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(90,46,23,.9)'; rr(mx - 56, my - 22, 112, 40, 20); ctx.fill(); ctx.fillStyle = '#ffe36a'; ctx.fillText('Lv ' + lv, mx, my + 7);
      if (canBuy(pi)) upArrow(mx + 82, my + 4); }
    else if (prevOpen) { ctx.font = '700 34px F'; ctx.textAlign = 'center'; ctx.lineWidth = 8; ctx.strokeStyle = '#5a2e17'; ctx.fillStyle = '#fff'; ctx.strokeText(PROPS[pi].name, 540, by - 128); ctx.fillText(PROPS[pi].name, 540, by - 128); priceTag(540, by - 72, priceTo(pi, 1)); }
    else drawSprite('lock', 540, by - 60, 86);
    ctx.fillStyle = '#c9a7d6'; ctx.fillRect(10, by - 4, 1060, 8);
  });
  if (IMG.roof4) { const w = 1080, h = w * IMG.roof4.height / IMG.roof4.width; ctx.drawImage(IMG.roof4, 0, top - h + 14, w, h); }
}
function render() {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#e9cfa8'; ctx.fillRect(0, 0, 1080, 1920);
  ctx.save(); ctx.translate(0, cam);
  if (IMG.bg_h4) ctx.drawImage(IMG.bg_h4, 0, 384, 1080, 1536, 0, 384, 1080, 1536);
  drawTower();
  // staff floor below the lobby

  SEATS.forEach((p, i) => { if (i < E.seats) drawSprite('chair', p.x, p.y + 12, 0, { w: 86 }); });
  const L = [];
  STATIONS.forEach(st => st && L.push({ y: st.y, f: () => drawStation(st) }));
  L.push({ y: COUNTER.y + 40, f: () => { drawCounter(); PICKUP.forEach(k => { if (k.item) drawSprite(PROPS[k.item.pi].icon, k.x, PICK_Y, 0, { w: 58 }); }); } });
  L.push({ y: KEYDESK.y, f: () => { shadow(KEYDESK.x, KEYDESK.y, 60); drawSprite('s2_desk', KEYDESK.x, KEYDESK.y + 8, 0, { w: 140 }); } });
  cats.forEach(c => { if (['walk', 'ask', 'wait', 'roomwait', 'enjoy', 'toLift', 'fromLift', 'leave'].includes(c.state)) L.push({ y: c.y + (c.seat != null && c.state !== 'walk' ? 22 : 0), f: () => drawCat(c, 132) }); });
  staff.forEach(s => L.push({ y: s.y, f: () => { const l = drawCat(s, 140); if (s.carry != null) drawSprite(PROPS[s.carry].icon, s.x, s.y - 150 - l, 0, { w: 64 }); } }));
  S.eggs.forEach((e, i) => L.push({ y: e.y, f: () => drawEgg(e, i) }));
  L.sort((a, b) => a.y - b.y).forEach(o => o.f());
  STATIONS.forEach(st => { if (!st || !st.rings) return; Object.values(st.rings).forEach(r => { if (!st.busy.includes(r.slot)) return; const p = stationSpot(st.pi, r.slot), cx = p.x, cy = st.y - st.w * 1.4;
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx, cy, 26, 0, 7); ctx.fill(); ctx.lineWidth = 9; ctx.strokeStyle = '#4fbf3a'; ctx.beginPath(); ctx.arc(cx, cy, 20, -Math.PI / 2, -Math.PI / 2 + Math.min(1, r.prog) * Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 5; ctx.strokeStyle = '#8a4a26'; ctx.beginPath(); ctx.arc(cx, cy, 27, 0, 7); ctx.stroke(); }); });
  cats.forEach(c => { if (c.key && (c.state === 'roomwait' || c.state === 'toLift')) drawSprite('h_key', c.x - 40, c.y - 100 + Math.sin(T * 5) * 4, 0, { w: 54 }); });
  cats.forEach(c => { if (c.state === 'ask') bubble(c.x + 30, c.y - 140, c.b, null, '?'); if (c.state === 'wait' || c.state === 'roomwait') bubble(c.x + 30, c.y - 140, c.b, PROPS[c.order].icon); });
  fx.forEach(f => { if (f.k === 'heart') { const q = f.t / f.life, s = Math.min(1, q * 5) * (1 - Math.max(0, q - .7) * 3); ctx.save(); ctx.translate(f.x, f.y - q * 60); ctx.scale(s, s); ctx.fillStyle = '#ff4f6a'; ctx.strokeStyle = '#8a4a26'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, 26); ctx.bezierCurveTo(-52, -8, -26, -48, 0, -22); ctx.bezierCurveTo(26, -48, 52, -8, 0, 26); ctx.fill(); ctx.stroke(); ctx.restore(); } });
  ctx.restore();
  // edge hints: something to buy off-screen
  const offUp = ROOM_PI.some(pi => canBuy(pi) && TOWER.base - floorOf(pi) * TOWER.FH + cam < 40);
  const offDown = STATIONS.some(st => st && canBuy(st.pi) && st.y - 100 + cam > VIEW_H);
  ctx.font = '700 34px F'; ctx.textAlign = 'center';
  const hint = (t, y) => { const b = Math.abs(Math.sin(T * 3)) * 8, tw = ctx.measureText(t).width + 60; ctx.fillStyle = 'rgba(90,46,23,.88)'; rr(540 - tw / 2, y - 31 + b, tw, 60, 30); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(t, 540, y + 10 + b); };
  if (!tut && offUp) hint('▲ Rooms to build above', 300);
}
function drawStation(st) {
  const pi = st.pi, lv = S.lv[pi], k = 1 + st.pop * .12, P = PROPS[pi];
  if (lv === 0) {
    const prevOpen = pi === 0 || S.lv[pi - 1] > 0;
    drawSprite(P.st, st.x, st.y, 0, { w: st.w, a: prevOpen ? .45 : .2 });
    if (!prevOpen) { drawSprite('lock', st.x, st.y - 70, 80); return; }
    priceTag(st.x, st.y - 92, priceTo(pi, 1)); return;
  }
  shadow(st.x, st.y, st.w * .42);
  const spr = st.busy.length && P.stw && IMG[P.stw] ? P.stw : P.st;
  drawSprite(spr, st.x, st.y + 8, 0, { w: st.w * k, sx: 1, sy: 2 - k });
  const n = roomCount(pi); for (let i = 0; i < 4; i++) { ctx.fillStyle = i < n ? (st.busy.length > i ? '#4fbf3a' : '#fff') : 'rgba(90,46,23,.25)'; ctx.strokeStyle = '#8a4a26'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(st.x - 36 + i * 24, st.y + 52, 8, 0, 7); ctx.fill(); ctx.stroke(); }
  ctx.font = '700 30px F'; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(90,46,23,.88)'; rr(st.x - 50, st.y + 6, 100, 36, 18); ctx.fill(); ctx.fillStyle = '#ffe36a'; ctx.fillText('Lv ' + lv, st.x, st.y + 34);
  if (canBuy(pi)) upArrow(st.x - st.w * .45, st.y - st.w * 1.1 + Math.sin(T * 6) * 6);
}
function drawEgg(e, i) {
  const b = Math.abs(Math.sin(T * 4 + i)) * 12; shadow(e.x, e.y, 46); drawSprite('egg', e.x, e.y - b, 140);
  const ay = e.y - 190 - Math.abs(Math.sin(T * 5)) * 14; ctx.fillStyle = '#ffd23a'; ctx.strokeStyle = '#a06a10'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(e.x - 16, ay - 32); ctx.lineTo(e.x + 16, ay - 32); ctx.lineTo(e.x + 16, ay - 6); ctx.lineTo(e.x + 32, ay - 6); ctx.lineTo(e.x, ay + 24); ctx.lineTo(e.x - 32, ay - 6); ctx.lineTo(e.x - 16, ay - 6); ctx.closePath(); ctx.fill(); ctx.stroke();
}
/* ---------- UI ---------- */
let sel = null;
function anchorOf(pi) {
  if (PROPS[pi].kind === 'room') { const by = TOWER.base - floorOf(pi) * TOWER.FH; return { x: 540, top: by - TOWER.FH + cam, bot: by + cam }; }
  const st = STATIONS[pi]; return { x: st.x, top: st.y - st.w * 1.3 + cam, bot: st.y + 70 + cam };
}
function openUpg(pi) {
  sel = pi; const a = anchorOf(pi), el = $('upg'); el.classList.remove('hidden'); el.style.animation = 'none'; el.offsetHeight; el.style.animation = '';
  let y = a.top - 500; if (y < 240) y = a.bot + 20; y = Math.max(240, Math.min(y, VIEW_H - 540));
  el.style.left = Math.max(20, Math.min(640, a.x - 210)) + 'px'; el.style.top = y + 'px'; fillUpg(); sfx('tap');
}
function fillUpg() {
  const pi = sel, lv = S.lv[pi], P = PROPS[pi], room = P.kind === 'room';
  $('upgName').textContent = P.name;
  $('upgWtIco').textContent = room ? '🛏' : '🛠';
  if (lv === 0) { $('upgLvl').textContent = room ? 'New floor' : 'New service'; $('upgStars').innerHTML = ''; $('upgBar').style.width = '0%'; $('upgBarTxt').textContent = 'Unlock';
    $('upgProfit').textContent = fmt(incomeAt(pi, 1) * E.inc[pi] * E.all * boost()); $('upgTime').textContent = cookTime(pi).toFixed(1) + 's'; $('upgWt').textContent = 1;
    const c = priceTo(pi, 1); $('upgCost').textContent = fmt(c); $('upgBuy').classList.toggle('off', S.coins < c);
    $('upgHint').textContent = room ? 'Guests get a key at check-in and pay on check-out' : 'Staff prepare it, bellhops deliver'; return; }
  $('upgLvl').textContent = 'Level ' + lv;
  const nm = MILES.find(m => lv < m) || MAXLV, pm = [1, ...MILES].filter(m => m <= lv).pop();
  $('upgStars').innerHTML = MILES.slice(0, 8).map(m => `<i class="${lv >= m ? 'on' : ''}">★</i>`).join('');
  $('upgBar').style.width = Math.min(100, (lv - pm) / (nm - pm) * 100) + '%'; $('upgBarTxt').textContent = lv + ' / ' + nm;
  $('upgProfit').textContent = fmt(serveIncome(pi)); $('upgTime').textContent = cookTime(pi).toFixed(1) + 's'; $('upgWt').textContent = roomCount(pi);
  if (lv >= MAXLV) { $('upgCost').textContent = 'MAX'; $('upgBuy').classList.add('off'); $('upgHint').textContent = 'Max level'; return; }
  const c = priceTo(pi, lv + 1); $('upgCost').textContent = fmt(c); $('upgBuy').classList.toggle('off', S.coins < c);
  const nw = worktopsAt(pi, nm) > worktopsAt(pi, lv);
  $('upgHint').innerHTML = `Lvl <b style="color:#2a9a2a">${nm}</b>: ${nw ? (room ? '+1 room · ' : '+1 workplace · ') : ''}+1 💎`;
}
function buyUpg() {
  if (sel == null) return false; const pi = sel, lv = S.lv[pi]; if (lv >= MAXLV) return false;
  if (lv === 0 && pi > 0 && S.lv[pi - 1] === 0) { toast('Unlock ' + PROPS[pi - 1].name + ' first'); return false; }
  const c = priceTo(pi, lv + 1); if (S.coins < c) { shake($('upgBuy')); return false; }
  S.coins -= c; S.lv[pi]++; if (STATIONS[pi]) STATIONS[pi].pop = 1;
  const a = anchorOf(pi), row = BAL_P[PROPS[pi].id].find(r => r[0] === S.lv[pi]), room = PROPS[pi].kind === 'room';
  if (lv === 0) { burst(a.x, a.bot - 120, 12); toast(PROPS[pi].name + (room ? ' floor built!' : ' unlocked!')); sfx('fanfare'); }
  else if (row && row[5]) { S.gems += row[5]; toast('★ Lvl ' + S.lv[pi] + (worktopsAt(pi, S.lv[pi]) > worktopsAt(pi, lv) ? (room ? ' · new room!' : ' · new workplace!') : '') + ' +' + row[5] + ' 💎'); burst(a.x, a.bot - 120, 12, 'u_gem'); sfx('fanfare'); }
  else sfx('up');
  floatText('+1', a.x, a.top + 40, '#8fe35a'); fillUpg(); save(); tutStep(); return true;
}
function closeUpg() { sel = null; $('upg').classList.add('hidden'); }
let cardFn = null;
function showCard(t, fn) { closeUpg(); cardFn = fn; $('cardTitle').textContent = t; $('modal').classList.remove('hidden'); renderCard(true); }
function renderCard(anim) { if (!cardFn) return; $('cardBody').innerHTML = cardFn(); if (!anim) $('cardBody').querySelectorAll('.row').forEach(r => r.style.animation = 'none'); }
function closeCard() { $('modal').classList.add('hidden'); cardFn = null; }
function upText(u) {
  const [, t, p, v] = u, pi = PROPS.findIndex(o => o.id === p), P = PROPS[pi], room = P && P.kind === 'room';
  if (t === 'ExtraCustomer') return ['Lobby armchairs', '+' + v + ' guest seat' + (v > 1 ? 's' : '') + ' in the lobby', 'chair'];
  if (t === 'ExtraWorker') return p === 'Waiter' ? ['Hire bellhop', '+' + v + ' bellhop', 'w_ginger'] : ['Hire staff', '+' + v + ' service cat', 'w_chef'];
  if (t === 'PropSpeed') return room ? ['Quick turnover: ' + P.name, 'x' + v + ' faster stays', P.icon] : ['Faster ' + P.name, 'x' + v + ' speed', P.icon];
  if (t === 'PropIncome') return room ? [P.name + ' rate', 'x' + v + ' room price', P.icon] : [P.name + ' tips', 'x' + v + ' income', P.icon];
  if (t === 'WorkerSpeedBonus') return [(p === 'Waiter' ? 'Bellhop' : 'Staff') + ' sneakers', '+' + Math.round(v * 100) + '% walk speed', p === 'Waiter' ? 'w_grey' : 'w_chef'];
  if (t === 'AllPropIncome') return ['Five-star rating', 'x' + v + ' ALL income', 'u_coin'];
}
const nextUps = () => BAL_U.filter(u => !S.up.includes(u[0])).slice(0, 5);
function openManage() {
  showCard('Upgrades', () => {
    const L = nextUps(); if (!L.length) return '<p class="lead">All 116 upgrades bought! 🏆</p>';
    return L.map(u => { const [a, b, ic] = upText(u); const lock = u[1].startsWith('Prop') && S.lv[PROPS.findIndex(o => o.id === u[2])] === 0;
      return `<div class="row"><div class="ic"><img src="${A + ic}.png"></div><div class="tx"><b>${a}</b><small>${b}</small><div class="meta">#${u[0]} ${u[1]}</div></div>
      <button class="price ${S.coins >= u[4] && !lock ? 'can' : ''}" data-buy="${u[0]}" data-cost="${u[4]}">${lock ? '🔒' : `<img src="${A}u_coin.png">` + fmt(u[4])}</button></div>`; }).join('');
  });
}
function buyLoc(id) {
  const u = BAL_U[id - 1]; if (u[1].startsWith('Prop') && S.lv[PROPS.findIndex(o => o.id === u[2])] === 0) return toast('Unlock it first');
  if (S.coins < u[4]) return toast('Not enough coins');
  S.coins -= u[4]; S.up.push(id); E = eff(); sfx('fanfare'); toast(upText(u)[0] + ' ✔');
  if (u[1] === 'ExtraWorker') setTimeout(() => toast('Tap the present to meet your new cat!'), 700);
  if (S.up.length === BAL_U.length) toast('Hotel complete! 🏆 Large chest');
  save(); renderCard();
}
function openStats() {
  const e = eff();
  showCard('Statistics', () => `<div class="stat"><span>Income (est.)</span><b>${fmt(estIncome())}/s</b></div>
    <div class="stat"><span>Lobby armchairs</span><b>${e.seats} / 20</b></div><div class="stat"><span>Bellhops</span><b>${e.waiters}</b></div><div class="stat"><span>Service staff</span><b>${e.workers}</b></div>
    <div class="stat"><span>Global multiplier</span><b>x${e.all}</b></div><div class="stat"><span>Upgrades</span><b>${S.up.length} / ${BAL_U.length}</b></div>
    ${PROPS.map((p, i) => `<div class="stat"><span>${p.kind === 'room' ? '🛏' : '🛎'} ${p.name}</span><b>${S.lv[i] ? 'Lv ' + S.lv[i] + ' · ' + fmt(serveIncome(i)) + ' · ' + cookTime(i).toFixed(1) + 's · x' + roomCount(i) : '—'}</b></div>`).join('')}`);
}
function openDebug() {
  showCard('Test tools', () => `<p class="lead">Balance: Location_W1_L7 (Frogs Kitchen) on hotel theme</p><div class="dbg">
   <button data-d="t1">Speed x1</button><button data-d="t5">Speed x5</button><button data-d="t20">Speed x20</button><button data-d="c">+10x coins</button><button data-d="r">Reset progress</button></div>`);
}
function estIncome() { let s = 0; const o = openProps(); if (!o.length) return 0; o.forEach(i => s += serveIncome(i) * roomCount(i) / (cookTime(i) + 4)); return s / o.length * Math.min(1, E.seats / 3); }
function refreshHUD() {
  $('coins').textContent = fmt(S.coins); $('gems').textContent = fmt(S.gems); $('ips').textContent = fmt(estIncome()) + '/s';
  const pr = S.up.length / BAL_U.length; $('progFill').style.width = Math.max(4, pr * 100) + '%'; $('progTxt').textContent = S.up.length + '/' + BAL_U.length;
  $('hcStars').innerHTML = [.25, .5, .75, 1].map(t => `<i class="${pr >= t ? 'on' : ''}">★</i>`).join('');
  const n = nextUps()[0]; $('manDot').classList.toggle('hidden', !(n && S.coins >= n[4]));
  document.querySelectorAll('#cardBody [data-cost]').forEach(b => b.classList.toggle('can', S.coins >= +b.dataset.cost && !b.textContent.includes('🔒')));
  if (Date.now() < S.boostUntil) { $('boostTag').classList.remove('hidden'); const r = Math.ceil((S.boostUntil - Date.now()) / 1000); $('boostTime').textContent = Math.floor(r / 60) + 'm ' + String(r % 60).padStart(2, '0') + 's'; } else $('boostTag').classList.add('hidden');
  if (sel != null) fillUpg();
  tutStep();
}

/* ---------- tutorial ---------- */
let tut = null;
function tutStep() {
  if (S.done.includes('tut')) { tut = null; return; }
  if (S.lv[0] >= 2) { S.done.push('tut'); tut = null; return; }
  tut = S.lv[0] === 0 || S.coins >= priceTo(0, 2) ? (sel === 0 ? 'buy' : 'st') : null;
}
function tutTarget() {
  if (tut === 'buy') { const r = $('upgBuy').getBoundingClientRect(); return { x: (r.left + r.width / 2 - offX) / scale, y: (r.top + r.height / 2 - offY) / scale, r: r.width / scale / 2 + 14 }; }
  const a = anchorOf(0); return { x: 540, y: (a.top + a.bot) / 2, r: 150 };
}
function tutRender() {
  const el = $('tut'); if (!tut || !$('modal').classList.contains('hidden')) { el.classList.add('hidden'); return; }
  const t = tutTarget(); el.classList.remove('hidden');
  el.style.background = `radial-gradient(circle at ${t.x}px ${t.y}px, rgba(20,10,5,0) ${t.r}px, rgba(20,10,5,.72) ${t.r + 16}px)`;
  const ring = $('tutRing'); ring.style.left = (t.x - t.r) + 'px'; ring.style.top = (t.y - t.r) + 'px'; ring.style.width = ring.style.height = (t.r * 2) + 'px';
  const paw = $('tutPaw'); paw.style.left = (t.x + t.r * .45) + 'px'; paw.style.top = (t.y - t.r * .45 - 140) + 'px';
  const tx = $('tutText'); tx.textContent = tut === 'buy' ? 'Buy it!' : S.lv[0] === 0 ? 'Build your first room!' : 'Upgrade the room to earn more!'; tx.style.top = (t.y > 900 ? t.y - t.r - 200 : t.y + t.r + 150) + 'px';
}
function tutTap(e) {
  e.preventDefault(); e.stopPropagation(); const [x, y] = toScreen(e), t = tutTarget();
  if (Math.hypot(x - t.x, y - t.y) > t.r + 10) return;
  if (tut === 'st') { openUpg(0); tutStep(); } else if (tut === 'buy') { buyUpg(); tutStep(); }
}

/* ---------- fx & sound ---------- */
function floatText(t, x, y, col) { const e = document.createElement('div'); e.className = 'float'; e.textContent = t; e.style.color = col || '#fff'; e.style.left = x + 'px'; e.style.top = y + 'px'; $('fx').appendChild(e);
  e.animate([{ transform: 'translate(-50%,0) scale(.5)', opacity: 1 }, { transform: 'translate(-50%,-30px) scale(1.1)', offset: .2 }, { transform: 'translate(-50%,-110px) scale(1)', opacity: 0 }], { duration: 950, easing: 'ease-out' }).onfinish = () => e.remove(); }
function flyCoin(x, y) { if (RM) return; const e = document.createElement('img'); e.src = A + 'u_coin.png'; e.className = 'flycoin'; $('fx').appendChild(e);
  e.animate([{ left: x - 35 + 'px', top: y - 35 + 'px', transform: 'scale(.6)' }, { left: (x + 470) / 2 + 'px', top: Math.min(y, 90) - 120 + 'px', transform: 'scale(1)', offset: .45 }, { left: 435 + 'px', top: 60 + 'px', transform: 'scale(.6)' }], { duration: 650, easing: 'ease-in' }).onfinish = () => e.remove(); }
function burst(x, y, n, icon = 'u_coin') { if (RM) n = 3; for (let i = 0; i < n; i++) { const e = document.createElement('img'); e.src = A + icon + '.png'; e.className = 'flycoin'; $('fx').appendChild(e); const a = rnd(0, 6.28), r = rnd(100, 260);
  e.animate([{ left: x - 35 + 'px', top: y - 35 + 'px', transform: 'scale(.3)' }, { left: x - 35 + Math.cos(a) * r + 'px', top: y - 35 + Math.sin(a) * r - 60 + 'px', transform: 'scale(1)', offset: .5 }, { left: '435px', top: '60px', transform: 'scale(.6)', opacity: .8 }], { duration: 900 + i * 20, easing: 'cubic-bezier(.3,.7,.5,1)' }).onfinish = () => e.remove(); } }
let toastT; function toast(t) { const e = $('toast'); e.textContent = t; e.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('show'), 1800); }
function shake(el) { el.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-10px)' }, { transform: 'translateX(10px)' }, { transform: 'translateX(0)' }], { duration: 200 }); sfx('no'); }
let AC; function sfx(k) { try { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); const t = AC.currentTime, q = { coin: [[1320, .06, .06], [1760, .1, .05]], tap: [[600, .05, .08]], up: [[700, .05, .08], [1050, .08, .08]], no: [[220, .12, .08]], fanfare: [[523, .1, .08], [659, .1, .08], [784, .1, .08], [1047, .25, .08]] }[k] || []; let o = 0;
  for (const [f, d, v] of q) { const os = AC.createOscillator(), g = AC.createGain(); os.type = 'triangle'; os.frequency.value = f; os.connect(g); g.connect(AC.destination); g.gain.setValueAtTime(0, t + o); g.gain.linearRampToValueAtTime(v, t + o + .01); g.gain.exponentialRampToValueAtTime(.001, t + o + d + .08); os.start(t + o); os.stop(t + o + d + .1); o += d * .8; } } catch (e) { } }

/* ---------- input ---------- */
let scale = 1, offX = 0, offY = 0, drag = null;
function layout() { scale = Math.min(innerWidth / 1080, innerHeight / 1920); offX = (innerWidth - 1080 * scale) / 2; offY = (innerHeight - 1920 * scale) / 2; $('app').style.transform = `translate(${offX}px,${offY}px) scale(${scale})`; }
const toScreen = e => [(e.clientX - offX) / scale, (e.clientY - offY) / scale];
function tapWorld(e) {
  const [sx, sy] = toScreen(e), x = sx, y = sy - cam;
  const ei = S.eggs.findIndex(g => Math.hypot(g.x - x, g.y - 70 - y) < 100);
  if (ei >= 0) { const g = S.eggs.splice(ei, 1)[0]; addStaff(g.role, g); floatText('New cat!', g.x, g.y - 210 + cam, '#ffe36a'); burst(g.x, g.y - 100 + cam, 8); sfx('fanfare'); save(); return; }
  const fl = ROOM_PI.find(pi => { const by = TOWER.base - floorOf(pi) * TOWER.FH; return y < by && y > by - TOWER.FH; });
  if (fl != null) { if (S.lv[fl] === 0 && fl > 0 && S.lv[fl - 1] === 0) return toast('Unlock ' + PROPS[fl - 1].name + ' first'); return sel === fl ? closeUpg() : openUpg(fl); }
  const st = STATIONS.find(s => s && Math.abs(x - s.x) < s.w * .55 && y < s.y + 50 && y > s.y - s.w * 1.3);
  if (st) { if (S.lv[st.pi] === 0 && st.pi > 0 && S.lv[st.pi - 1] === 0) return toast('Unlock ' + PROPS[st.pi - 1].name + ' first'); return sel === st.pi ? closeUpg() : openUpg(st.pi); }
  closeUpg();
}
function bind() {
  const w = $('world');
  w.addEventListener('pointerdown', e => { drag = { y: toScreen(e)[1], cam, moved: false, t: performance.now(), last: toScreen(e)[1] }; camV = 0; });
  w.addEventListener('pointermove', e => { if (!drag) return; const y = toScreen(e)[1], dy = y - drag.y; if (Math.abs(dy) > 14) { drag.moved = true; if (sel != null) closeUpg(); }
    if (drag.moved) { const n = performance.now(); camV = (y - drag.last) / Math.max(.016, (n - drag.t) / 1000); drag.t = n; drag.last = y; cam = drag.cam + dy; } });
  w.addEventListener('pointerup', e => { const d = drag; drag = null; if (d && !d.moved) tapWorld(e); });
  w.addEventListener('pointercancel', () => drag = null);
  $('tut').addEventListener('pointerdown', tutTap);
  const b = $('upgBuy'); let ht = null, hn = 0;
  b.addEventListener('pointerdown', e => { e.preventDefault(); hn = 0; if (!buyUpg()) return; const rep = () => { hn++; if (buyUpg()) ht = setTimeout(rep, Math.max(50, 240 - hn * 25)); }; ht = setTimeout(rep, 360); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(v => b.addEventListener(v, () => clearTimeout(ht)));
  document.querySelectorAll('[data-open]').forEach(el => el.addEventListener('click', ev => { ev.stopPropagation(); sfx('tap'); const k = el.dataset.open; if (k === 'manage') openManage(); else if (k === 'stats') openStats(); else if (k === 'debug') openDebug(); }));
  $('cardX').onclick = closeCard; $('modal').addEventListener('click', e => { if (e.target.id === 'modal') closeCard(); });
  $('cardBody').addEventListener('click', e => { const b = e.target.closest('[data-buy]'); if (b) return buyLoc(+b.dataset.buy);
    const d = e.target.closest('[data-d]'); if (!d) return; const k = d.dataset.d;
    if (k[0] === 't') { window.__speed = +k.slice(1); toast('Time x' + k.slice(1)); } else if (k === 'c') { S.coins = Math.max(100, S.coins * 10); toast('Coins x10'); } else if (k === 'r') { localStorage.removeItem(SAVE); location.reload(); } });
  $('btnBoost').onclick = () => { S.boostUntil = Math.max(Date.now(), S.boostUntil) + 600000; toast('x2 income for 10 min!'); sfx('fanfare'); save(); };
  addEventListener('resize', layout); setInterval(save, 5000);
}

/* ---------- boot ---------- */
const IMGS = ['bg_h4', 'chair', 'lock', 'egg', 'u_coin', 'u_gem', 'rm_build', 'h_bell', 's2_desk', 'roof4', 'shaft4', 'lift4', ...CUST, 'w_ginger', 'w_grey', 'w_chef',
  ...PROPS.map(p => p.icon), ...PROPS.filter(p => p.st).flatMap(p => [p.st, p.stw].filter(Boolean)), ...PROPS.filter(p => p.room).map(p => p.room)];
function loadImgs() { return Promise.all(IMGS.map(n => new Promise(r => { const i = new Image(); i.onload = () => { IMG[n] = i; r(); }; i.onerror = r; i.src = A + n + (n.startsWith('bg') ? '.jpg' : '.png'); }))); }
let last = 0, ui = 0;
function loop(ts) { const dt = Math.min(.05, (ts - last) / 1000 || 0); last = ts; const sp = window.__speed || 1;
  try { for (let k = 0; k < Math.ceil(sp / 4); k++) update(dt * sp / Math.ceil(sp / 4)); render(); tutRender(); ui += dt; if (ui > .25) { ui = 0; refreshHUD(); } } catch (e) { if (!loop.w) { loop.w = 1; console.error(e); } }
  requestAnimationFrame(loop); }
async function boot() {
  layout(); cv = $('world'); ctx = cv.getContext('2d');
  await document.fonts.load('700 40px F').catch(() => { }); await loadImgs();
  S = (new URLSearchParams(location.search).has('reset') ? null : load()) || fresh(); E = eff();
  for (const r of ['waiter', 'worker']) { const n = (r === 'waiter' ? E.waiters : E.workers) - S.eggs.filter(g => g.role === r).length; for (let k = 0; k < Math.max(1, n); k++) addStaff(r, null); }
  cam = -(WORLD_BOT - VIEW_H); // start with the whole lobby + all service stations on screen
  bind(); syncStaff(); tutStep(); refreshHUD(); requestAnimationFrame(loop);
  window.CK = { S: () => S, E: () => eff(), priceTo, incomeAt, worktopsAt, openUpg, buyUpg, buyLoc, cats: () => cats, staff: () => staff, give: n => S.coins += n, PROPS, STATIONS, rooms, setCam: v => cam = v };
}
boot();
