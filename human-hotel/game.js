'use strict';
/* Cat Hotel — "Purrfect Resort" on the Frogs Kitchen Location_W1_L7 balance (balance.js), re-themed for a hotel:
   odd props = SERVICES made at staff stations (or by bellhops), even props = ROOM TYPES stacked as tower floors.
   Prop worktops (1/2/3/4 at lvl 1/10/50/100) = service workplaces or number of rooms of that type. */
const A = 'assets/';
const $ = id => document.getElementById(id);
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];

const PROPS = [
  { id: 'L7_Prop1', kind: 'room', name: 'Standard Room', icon: 'i_std', room: 'rw_std' },
  { id: 'L7_Prop2', kind: 'svc', name: 'Luggage Service', icon: 'i_luggage', st: 'st_luggage' },
  { id: 'L7_Prop3', kind: 'room', name: 'Comfort Room', icon: 'i_cmf_b', room: 'rw_comfort' },
  { id: 'L7_Prop4', kind: 'svc', name: 'Dry Cleaning', icon: 'i_dry', st: 'st_dry' },
  { id: 'L7_Prop5', kind: 'room', name: 'Deluxe Room', icon: 'i_comfort', room: 'rw_deluxe' },
  { id: 'L7_Prop6', kind: 'svc', name: 'Housekeeping', icon: 'i_house', st: 'st_house' },
  { id: 'L7_Prop7', kind: 'room', name: 'Luxury Suite', icon: 'i_lux', room: 'rw_lux' },
  { id: 'L7_Prop8', kind: 'svc', name: 'Room Service', icon: 'i_rs', st: 'st_rs2' },
  { id: 'L7_Prop9', kind: 'room', name: 'Royal Penthouse', icon: 'i_royal', room: 'rw_royal' },
  { id: 'L7_Prop10', kind: 'svc', name: 'Paw Spa', icon: 'i_spa', st: 'st_spa' },
];
// the reception desk is decor: bellhops check guests in there and hand out the key instantly (no generator, no wait)
// reception: two low counter halves with a passage to the elevator in the middle; bellhops stand behind, guests walk up to the front
// GUEST side = behind the counter (between the elevator wall and the counter); STAFF side = in front of it, inside the curled ends
const COUNTER = { y: 1250, guest: 1212, staff: 1340 };
const SPOTS = [260, 390, 690, 820].map(x => ({ x, y: COUNTER.guest }));
const GUEST_Y = 1140; // guests enter/leave through the side arches along this line
// reception counter = one long emerald-marble sprite (creative style); guests stand BEHIND it, bellhops in FRONT of it
const CTR = { w: 720, bot: 1330 };
function drawCounter() {
  const im = IMG.counter_guest; if (!im) return; const h = CTR.w * im.height / im.width;
  ctx.fillStyle = 'rgba(60,40,20,.2)'; rr(540 - CTR.w / 2 + 6, CTR.bot - 22, CTR.w - 12, 34, 16); ctx.fill();
  ctx.drawImage(im, 540 - CTR.w / 2, CTR.bot - h, CTR.w, h);
  drawSprite('bell2', 300, CTR.bot - h * .52, 0, { w: 46 }); drawSprite('bell2', 780, CTR.bot - h * .52, 0, { w: 46 });
}
// gold U-shaped staff counter on the navy carpet: service stations sit on its bottom bar, staff work inside the U
const UBAR = { w: 1064, h: 236, bot: 1690, top: 1632, work: 1572 }; // raised 40px so the level dots stay above the bottom bar
function drawUCounter() { const im = IMG.counter_staff; if (!im) return; ctx.fillStyle = 'rgba(10,10,40,.28)'; rr(14, UBAR.bot - 20, 1052, 34, 16); ctx.fill(); ctx.drawImage(im, 540 - UBAR.w / 2, UBAR.bot - UBAR.h, UBAR.w, UBAR.h); }
const WAITER_FOOD = JSON.parse(BAL_C.WaiterCookedFood.replace(/'/g, '"'));
const C = { startSC: +BAL_C.StartSC, coeffA: +BAL_C.IncomeCoeffA, seats0: +BAL_C.StartSeatCount, speed: +BAL_C.WorkerBaseMoveSpeed };
const PX = 115, ENJOY = 2.0;
const PH = 170, SH = 200; // staff sprites are drawn slimmer/longer, so they get a taller box to match the guests' head and body size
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
const SAVE = 'humanhotel_hub_v1';
let S;
function fresh() { return { coins: C.startSC, gems: 0, lv: PROPS.map(() => 0), lv2: PROPS.map(() => 0), up: [], boostUntil: 0, t: Date.now(), done: [], eggs: [] }; }
function load() { try { const s = JSON.parse(localStorage.getItem(SAVE)); if (s && s.lv) return s; } catch (e) { } return null; }
// old saves had ONE level per floor (right room from Lv 50): split it into left (max 50) + right (from 1)
function migrate(s) { if (!s.lv2) { s.lv2 = s.lv.map(() => 0); PROPS.forEach((p, i) => { if (p.kind === 'room' && s.lv[i] >= ROOM_LMAX) { s.lv2[i] = Math.max(1, s.lv[i] - ROOM_LMAX); s.lv[i] = ROOM_LMAX; } }); } return s; }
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
/* every floor has two rooms with SEPARATE levels: left room S.lv (1..50), right room S.lv2 (opens free at left Lv 50, 1..200).
   The right room continues the floor's balance curve: right Lv R = balance level 50 + R (price, income, gems). */
const ROOM_LMAX = 50;
const isRoom = pi => PROPS[pi].kind === 'room';
const lvOf = (pi, side = 0) => side ? (S.lv2[pi] || 0) : S.lv[pi];
const effLv = (side, l) => side ? ROOM_LMAX + l : l; // level on the balance curve
const maxLv = (pi, side = 0) => isRoom(pi) ? ROOM_LMAX : MAXLV;
const roomSlots = (pi, side) => { const l = lvOf(pi, side); return l >= 10 ? 2 : l >= 1 ? 1 : 0; };
const serveIncome = (pi, side = 0) => incomeAt(pi, effLv(side, lvOf(pi, side))) * E.inc[pi] * E.all * C.coeffA * boost();
const cookTime = pi => baseTime(pi) / E.spd[pi];
const SUF = ['', 'K', 'M', 'B', 'T', 'aa', 'ab', 'ac', 'ad', 'ae', 'af', 'ag'];
function fmt(n) {
  if (n < 1000) return n < 10 && n % 1 ? n.toFixed(1) : Math.floor(n).toString();
  let i = 0; while (n >= 1000 && i < SUF.length - 1) { n /= 1000; i++; }
  return (n >= 100 ? n.toFixed(0) : n >= 10 ? n.toFixed(1) : n.toFixed(2)).replace(/\.0+$|(\.\d*?)0+$/, '$1') + SUF[i];
}

/* ---------- world layout ----------
   tower (room floors) above y=384 · lobby 384..1960 (elevator 540,1015 · seats on carpet) · staff floor 1960..2460 */
const VIEW_H = 1690;
// each floor = ONE wide room left of the shaft and ONE wide room right of it (opens for free at Lv 50), with an upgrade tile centred above each room
const TOWER = { base: 561, FH: 204, RW: 428, RH: 206, cx: [227, 853], shaft: [452, 628], door: 776 };
/* two columns of rooms beside the shaft. The room being built/upgraded is always at the bottom (row 0, right above the lobby);
   a room that reaches Lv 50 (100%) slides UP, older finished rooms above it, and the next room type takes the bottom spot. */
const activeIdx = side => { const i = ROOM_PI.findIndex(pi => lvOf(pi, side) < ROOM_LMAX); return i < 0 ? ROOM_PI.length : i; };
function rowOf(pi, side) { const n = ROOM_PI.length, idx = ROOM_PI.indexOf(pi), a = activeIdx(side);
  if (a >= n) return n - 1 - idx; if (idx > a) return null; return a - idx; }
const ROWA = {};
const rowAnim = (pi, side) => { const r = rowOf(pi, side), k = pi + '_' + side; if (r == null) return null; if (ROWA[k] == null) ROWA[k] = r; return ROWA[k]; };
const activeRoom = side => { const a = activeIdx(side); return a < ROOM_PI.length ? ROOM_PI[a] : null; }; // shaft = exact width of the lobby elevator doors, centred on x=540
const ROOM_PI = PROPS.map((p, i) => i).filter(i => PROPS[i].kind === 'room');
const floorOf = pi => ROOM_PI.indexOf(pi);
// guest slots: k 0,1 stand in the LEFT room (2nd place from Lv 10), k 2,3 in the RIGHT room (Lv 50 / Lv 100) = same worktops as the balance
// guests meditate right in front of the CENTRE of the bed (bed centres measured on the room art, as a share of the room width)
const BEDS = { rw_std: [.13, .38], rw_comfort: [.27], rw_deluxe: [.27], rw_lux: [.25], rw_royal: [.24] };
function roomPos(pi, k) {
  const side = k < 2 ? 0 : 1, beds = BEDS[PROPS[pi].room] || [.27], x0 = TOWER.cx[side] - TOWER.RW / 2, y = TOWER.base - (rowAnim(pi, side) || 0) * TOWER.FH;
  if (beds.length > 1) return { x: x0 + TOWER.RW * beds[k % 2], y };                         // twin room: one guest per bed
  const mate = rooms[pi] && rooms[pi][k % 2 ? k - 1 : k + 1], both = mate && (mate.state === 'stay' || (mate.state === 'down' && !mate.picked));
  return { x: x0 + TOWER.RW * beds[0] + (both ? (k % 2 ? 34 : -34) : 0), y };               // one bed: centre, or side by side when two guests share it
}
// look of a room: -1 = closed (renovation), 0..5 = shabby → luxurious, +1 stage every 10 levels (left 1..50, right 50..100)
const roomTier = (pi, side) => { const lv = lvOf(pi, side); return lv < 1 ? -1 : Math.min(5, Math.floor(lv / 10)); };
const WORLD_TOP = TOWER.base - ROOM_PI.length * TOWER.FH - 330, WORLD_BOT = 1725; // bottom = gold line on the lobby carpet
const ELEV = { x: 540, y: 1045 }, LOBBY_Y = GUEST_Y;
const SEATS = []; [1100, 1160].forEach(y => [985, 890, 795, 700, 95, 190, 285, 380].forEach(x => SEATS.push({ x, y }))); [985, 95].forEach(x => [1225, 1290].forEach(y => SEATS.push({ x, y })));

// hand-over shelf in the counter passage: service staff drop items from the lobby side, bellhops take them from behind
const PICK_Y = 1265, PICKUP = [505, 575].map(x => ({ x, item: null, res: false }));
const SVC_X = [140, 340, 540, 740, 940];
const STATIONS = PROPS.map((p, i) => p.kind !== 'svc' ? null : { pi: i, x: SVC_X[(i - 1) / 2], y: 1675, w: 128, busy: [], pop: 0 });
const SIDES = [-90, 1170]; // guests walk in/out along LOBBY_Y and never cross the counter line
/* ---------- entities ---------- */
let cats = [], staff = [], fx = [], T = 0, cam = -560, camV = 0, camTo = null;
const IMG = {};
const CUST = ['g_ginger', 'g_grey', 'g_old', 'g_calico', 'g_tux', 'g_siam', 'g_dad', 'g_teen'];
const PORTERS = ['p_green', 'p_yellow', 'p_red'], WORKERS = ['w_maid', 'w_waiter', 'w_laundry', 'w_spa']; // hire order
const rooms = PROPS.map(() => [null, null, null, null]); // occupant per room slot
const homeOf = (role, n) => role === 'waiter' ? { x: [300, 400, 690, 800, 210, 880, 350][n % 7], y: COUNTER.staff } : { x: 240 + (n % 5) * 200, y: UBAR.work };
function addStaff(role, at) {
  const n = staff.filter(s => s.role === role).length, home = homeOf(role, n);
  staff.push({ role, spr: role === 'waiter' ? PORTERS[n % 3] : WORKERS[n % 4], x: at ? at.x : home.x, y: at ? at.y : home.y, home, task: null, carry: null, state: 'idle', t: 0, face: -1, hop: Math.random() * 6, sq: 0 });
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
const roomCount = pi => isRoom(pi) ? roomSlots(pi, 0) + roomSlots(pi, 1) : worktopsAt(pi, S.lv[pi]);
// fill rooms evenly: first an empty LEFT room, then an empty RIGHT room, only then the second place in each
const SLOT_ORDER = [0, 2, 1, 3];
const freeRoom = pi => { for (const k of SLOT_ORDER) if ((k % 2) < roomSlots(pi, k < 2 ? 0 : 1) && !rooms[pi][k]) return k; return -1; };
// check a guest with a key into ANY free room: the type they asked for first, otherwise any other open room type
function tryRoom(c) {
  const cand = [c.order, ...ROOM_PI.filter(pi => pi !== c.order)].filter(pi => PROPS[pi].kind === 'room' && S.lv[pi] > 0);
  for (const pi of cand) { const k = freeRoom(pi); if (k >= 0) { c.order = pi; rooms[pi][k] = c; c.room = k; toLift(c); return true; } }
  return false;
}
// after a service (luggage, dry cleaning...) the guest does NOT leave: they get a key and go up, or wait for a free room
function keyAfterService(c) {
  const open = ROOM_PI.filter(pi => S.lv[pi] > 0); if (!open.length) return leaveSide(c);
  c.order = pick(open); c.key = 1; c.job = null; floatText('🔑', c.x, c.y - 200 + cam); sfx('tap');
  if (!tryRoom(c)) goWait(c, 'roomwait');
}

/* guest flow: side → armchair → "?" → bellhop checks in & takes request →
   ROOM: wait for a free room of that type → elevator → stay (prop time) → pay → elevator → leave sideways
   SERVICE: staff prepares it → brings it → guest pays → then gets a KEY like a room guest (any free room, else waits) */
/* ---------- elevator: ONE cabin, FIFO queue, eased travel, no teleports ----------
   up job:   cabin goes to the lobby, guest boards, cabin rides to the guest's floor, guest steps into the room
   down job: cabin rides to the floor, guest boards, cabin rides down, guest steps out into the lobby */
const LIFT = { y: null, from: 0, to: 0, t: 0, dur: 0, wait: 0, queue: [], mode: 'idle', step: 0, doors: 0 };
const liftH = () => IMG.lift5 ? (TOWER.shaft[1] - TOWER.shaft[0]) * IMG.lift5.height / IMG.lift5.width : 150;
const LIFT_FLOOR = 10; // the cabin's floor sits on the lower gold line of each floor slab
const liftPark = () => TOWER.base + LIFT_FLOOR - liftH();
const liftFloorY = c => TOWER.base - (rowOf(c.order, c.room < 2 ? 0 : 1) || 0) * TOWER.FH + LIFT_FLOOR - liftH();
const ease = q => q < .5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2;
function liftGo(y) { LIFT.from = LIFT.y; LIFT.to = y; LIFT.t = 0; LIFT.dur = Math.abs(y - LIFT.y) < 1 ? 0 : 0.35 + Math.abs(y - LIFT.y) / 1100; }
/* batch elevator: takes EVERYONE waiting at the lobby doors (up to LIFT_CAP), drops them floor by floor going up,
   picks up checked-out guests on its way, and brings them all down together */
const LIFT_CAP = 4;
const upWaiting = () => cats.filter(c => c.state === 'ride' && !c.inCab && !c.inside && !c.path.length);
const downReq = () => cats.filter(c => c.state === 'down' && !c.picked);
const riders = () => cats.filter(c => c.inCab);
function liftNext() { // choose the next stop for the cabin
  const R = riders(), up = R.filter(c => c.state === 'ride'), cur = LIFT.y, near = list => list.reduce((a, b) => Math.abs(b - cur) < Math.abs(a - cur) ? b : a);
  if (up.length) { LIFT.mode = 'move'; LIFT.target = near(up.map(liftFloorY)); liftGo(LIFT.target); return; }
  const dq = downReq(); if (dq.length && R.length < LIFT_CAP) { LIFT.mode = 'move'; LIFT.target = near(dq.map(liftFloorY)); liftGo(LIFT.target); return; }
  if (R.length || upWaiting().length) { LIFT.mode = 'move'; LIFT.target = liftPark(); liftGo(LIFT.target); return; }
  LIFT.mode = 'idle';
}
function liftUpdate(dt) {
  if (LIFT.y == null) { LIFT.y = liftPark(); LIFT.mode = 'idle'; }
  if (LIFT.dur > 0) { LIFT.t = Math.min(LIFT.dur, LIFT.t + dt); LIFT.y = LIFT.from + (LIFT.to - LIFT.from) * ease(LIFT.t / LIFT.dur); if (LIFT.t < LIFT.dur) return; LIFT.dur = 0; LIFT.y = LIFT.to; }
  if (LIFT.wait > 0) { LIFT.wait -= dt; return; }
  const atLobby = Math.abs(LIFT.y - liftPark()) < 1;
  if (LIFT.mode === 'idle') { if (upWaiting().length || downReq().length) { if (atLobby && upWaiting().length) { LIFT.mode = 'lobby'; LIFT.step = 0; } else liftNext(); } else if (!atLobby) liftGo(liftPark()); return; }
  if (LIFT.mode === 'move') {
    // a floor stop (the bottom row of rooms is at the same height as the lobby stop): guests of this floor step out into their rooms, checked-out guests of this floor step in
    const y = LIFT.y;
    riders().forEach(c => { if (c.state === 'ride' && Math.abs(liftFloorY(c) - y) < 2) { c.inCab = 0; c.state = 'stay'; c.t = cookTime(c.order); c.T = c.t; } });
    downReq().forEach(c => { if (riders().length < LIFT_CAP && Math.abs(liftFloorY(c) - y) < 2) { c.picked = 1; c.inCab = 1; rooms[c.order][c.room] = null; } });
    if (atLobby && (riders().some(c => c.state === 'down') || upWaiting().length)) { LIFT.mode = 'lobby'; LIFT.step = 0; return; }
    LIFT.wait = .35; LIFT.mode = 'next'; return; }
  if (LIFT.mode === 'next') { liftNext(); return; }
  if (LIFT.mode === 'lobby') {
    if (LIFT.step === 0) { // arrived guests become visible in the cabin, doors open
      riders().filter(c => c.state === 'down').forEach((c, i) => { c.inCab = 0; c.inside = 1; c.state = 'exit'; c.x = LIFT_GATE.x; c.y = LIFT_GATE.y; c.a = 1; c.walking = false; });
      LIFT.hold = 0; LIFT.doors = 9; LIFT.step = 1; return; }
    if (LIFT.step === 1) { if (liftDoor < .95) return; const ex = cats.filter(c => c.state === 'exit'); ex.forEach((c, i) => { c.inside = 0; c.state = 'fromLift'; c.x = LIFT_GATE.x + (i - (ex.length - 1) / 2) * 30; c.path = [{ x: c.x, y: GUEST_Y - 10 + i * 8 }]; });
      LIFT.wait = ex.length ? .45 : 0; LIFT.step = 2; return; }
    if (LIFT.step === 2) { const w = upWaiting().slice(0, LIFT_CAP); w.forEach(c => { c.inside = 1; c.walking = false; c.face = -1; }); LIFT.wait = w.length ? .55 : 0; LIFT.step = w.length ? 3 : 9; return; }
    if (LIFT.step === 3) { LIFT.doors = 0; LIFT.hold = 1; LIFT.step = 4; return; }
    if (LIFT.step === 4) { if (liftDoor > .02) return; cats.forEach(c => { if (c.inside && c.state === 'ride') { c.inside = 0; c.inCab = 1; } }); LIFT.hold = 0; liftNext(); return; }
    LIFT.doors = .6; LIFT.mode = 'next'; LIFT.wait = .3; return; }
}
let spawnT = 0.5;
function spawnCustomer() {
  // a steady stream: guests come while there is a free place at the counter OR a free armchair to queue in
  const usedSpots = new Set(cats.filter(c => c.spot != null).map(c => c.spot));
  const free = SPOTS.map((p, i) => i).filter(i => !usedSpots.has(i));
  if (!openProps().length) return;
  const sx = pick(SIDES), o = openProps(), base = { spr: pick(CUST), x: sx, y: GUEST_Y, seat: null, order: o[Math.floor(Math.random() * o.length)], hop: Math.random() * 6, face: 1, sq: 0, b: 0, a: 1 };
  // nobody may wait in the armchairs while a counter place is free, so new guests go to the counter first
  if (free.length && !cats.some(c => c.state === 'queue' || (c.state === 'walk' && c.next === 'queue'))) {
    const k = pick(free); cats.push({ ...base, spot: k, state: 'walk', next: 'ask', path: [{ x: sx < 0 ? 40 : 1040, y: GUEST_Y }, { x: SPOTS[k].x, y: GUEST_Y }, SPOTS[k]] }); return; }
  const s = freeSeat(); if (s < 0) return;            // counter busy → sit down in an armchair and wait for your turn
  const P = SEATS[s]; cats.push({ ...base, spot: null, seat: s, state: 'walk', next: 'queue', path: [{ x: sx < 0 ? 40 : 1040, y: GUEST_Y }, { x: P.x, y: GUEST_Y }, P] });
}
const freeSeat = () => { const used = new Set(cats.filter(c => c.seat != null).map(c => c.seat)); for (let i = 0; i < E.seats; i++) if (!used.has(i)) return i; return -1; };
const KEYDESK = { x: 84, y: 1402 }; // key cabinet: front-left of the lobby
const LIFT_GATE = { x: 540, y: ELEV.y }; // the lobby elevator doors
function toLift(c) { c.spot = null; c.seat = null; c.state = 'toLift';
  const n = cats.filter(o => o !== c && (o.state === 'toLift' || (o.state === 'ride' && !o.inCab))).length, dx = [0, -60, 60, -120, 120, -30, 30][n % 7], dy = n > 2 ? 30 : 0;
  c.path = [{ x: c.x, y: GUEST_Y }, { x: 540 + dx, y: GUEST_Y }, { x: LIFT_GATE.x + dx, y: LIFT_GATE.y + 40 + dy }]; }
function goWait(c, st) { // sit down in an armchair to wait; if none is free, keep waiting at the counter
  const s = freeSeat(); if (s < 0) { c.state = st; return; }
  c.seat = s; c.spot = null; c.state = 'walk'; c.next = st; const P = SEATS[s]; c.path = [{ x: c.x, y: GUEST_Y }, { x: P.x, y: GUEST_Y }, P];
}
const leaveSide = c => { const sx = pick(SIDES); c.spot = null; c.seat = null; c.state = 'leave'; c.path = [{ x: c.x, y: GUEST_Y }, { x: sx, y: GUEST_Y }]; };
function freeWorktop(pi) { return STATIONS[pi] && STATIONS[pi].busy.length < roomCount(pi); }
const pickupFree = () => PICKUP.find(c => !c.item && !c.res);

function update(dt) {
  T += dt; E = eff();
  spawnT -= dt; if (spawnT <= 0) { spawnCustomer(); spawnT = rnd(0.35, 0.8) / (1 + openProps().length * 0.08); }
  syncStaff(); liftUpdate(dt); LIFT.doors = Math.max(0, LIFT.doors - dt);
  for (const c of cats) {
    if (c.state === 'walk' || c.state === 'leave' || c.state === 'toLift' || c.state === 'fromLift') {
      if (moveTo(c, c.path[0].x, c.path[0].y, dt, C.speed * PX)) { c.path.shift(); if (!c.path.length) {
        if (c.state === 'leave') c.dead = true;
        else if (c.state === 'toLift') { c.state = 'ride'; c.face = -1; }
        else if (c.state === 'fromLift') leaveSide(c);
        else { c.state = c.next || 'ask'; c.face = -1; } } }
      c.a = 1;
    } else if (c.state === 'roomwait') tryRoom(c);
    else if (c.state === 'queue') { c.qt = (c.qt || 0) + dt; }
    else if (c.state === 'stay') { c.t -= dt; if (c.t <= 0) { pay(c, roomPos(c.order, c.room).x, roomPos(c.order, c.room).y - 120); c.state = 'down'; c.picked = 0; } }
    else if (c.state === 'enjoy') { c.t -= dt; if (c.t <= 0) keyAfterService(c); }
    c.w = (c.state === 'ask' || c.state === 'wait' || c.state === 'roomwait') ? (c.w || 0) + dt : 0;
    c.b = (c.state === 'ask' || c.state === 'wait' || c.state === 'roomwait') ? Math.min(1, c.b + dt * 5) : 0; c.sq = Math.max(0, c.sq - dt * 4);
  }
  cats = cats.filter(c => !c.dead);
  { const used = new Set(cats.filter(c => c.spot != null).map(c => c.spot)), free = SPOTS.map((p, i) => i).filter(i => !used.has(i));
    const q = cats.filter(c => c.state === 'queue').sort((a, b) => (b.qt || 0) - (a.qt || 0));
    while (free.length && q.length) { const c = q.shift(), k = free.splice(free.indexOf(free.reduce((a, b) => Math.abs(SPOTS[a].x - c.x) < Math.abs(SPOTS[b].x - c.x) ? a : b)), 1)[0];
      c.seat = null; c.spot = k; c.state = 'walk'; c.next = 'ask'; c.path = [{ x: c.x, y: GUEST_Y }, { x: SPOTS[k].x, y: GUEST_Y }, SPOTS[k]]; } }
  for (const s of staff) {
    s.sq = Math.max(0, s.sq - dt * 4); const sp = speedPx(s);
    if (s.state === 'idle') { pickTask(s); if (s.state === 'idle') moveTo(s, s.home.x, s.home.y, dt, sp); continue; }
    const k = s.task;
    if (s.state === 'go') { if (moveTo(s, k.x, k.y, dt, sp)) { s.state = 'act'; s.t = k.dur; if (k.face) s.face = k.face; } }
    else if (s.state === 'act') { s.t -= dt; if (k.st) k.st.prog = 1 - s.t / k.dur; if (s.t <= 0) k.done(s); }
  }
  STATIONS.forEach(st => st && (st.pop = Math.max(0, st.pop - dt * 3)));
  for (const k in roomPop) roomPop[k] = Math.max(0, roomPop[k] - dt * 2);
  for (const side of [0, 1]) for (const pi of ROOM_PI) { const k = pi + '_' + side, r = rowOf(pi, side); if (r == null) { delete ROWA[k]; continue; } if (ROWA[k] == null) ROWA[k] = r; const d = r - ROWA[k]; ROWA[k] = Math.abs(d) < .005 ? r : ROWA[k] + d * Math.min(1, dt * 3.5); }
  if (camTo != null && !drag) { cam += (camTo - cam) * Math.min(1, dt * 4); if (Math.abs(camTo - cam) < 2) camTo = null; }
  fx.forEach(f => f.t += dt); fx = fx.filter(f => f.t < f.life);
  if (!drag) { cam += camV * dt; camV *= Math.pow(0.03, dt); }
  cam = Math.max(-(WORLD_BOT - VIEW_H), Math.min(-WORLD_TOP, cam));
}
function pay(c, x, y) {
  const p = serveIncome(c.order, isRoom(c.order) && c.room >= 2 ? 1 : 0); S.coins += p; c.sq = 1;
  fx.push({ k: 'coins', x, y: y - 40, t: 0, life: 0.95, p: Array.from({ length: 6 }, () => ({ vx: rnd(-1.2, 1.2), vy: rnd(1.3, 2.3), s: rnd(.75, 1.05), r: rnd(0, 6) })) }); floatText('+' + fmt(p), x, y - 80 + cam); flyCoin(x, y + cam); sfx('coin');
}
function stationSpot(pi, slot) { const st = STATIONS[pi]; return { x: st.x + (slot % 2 ? 1 : -1) * (st.w * 0.66 + Math.floor(slot / 2) * 36), y: UBAR.work }; }
function cook(s, pi, then) {
  const st = STATIONS[pi], slot = [0, 1, 2, 3].find(i => !st.busy.includes(i)); st.busy.push(slot);
  const p = stationSpot(pi, slot), rec = { prog: 0, slot };
  s.task = { x: p.x, y: p.y, dur: cookTime(pi), face: p.x < st.x ? 1 : -1, st: rec, done: () => { st.busy.splice(st.busy.indexOf(slot), 1); st.pop = 1; s.carry = pi; then(s); } };
  st.rings = st.rings || {}; st.rings[slot] = rec; s.state = 'go';
}
function pickTask(s) {
  if (s.role === 'waiter') {
    const c = cats.find(c => c.state === 'ask' && !c.claim);
    if (c) { c.claim = s; s.task = { x: c.x, y: COUNTER.staff, dur: 1, done: () => takeOrder(s, c) }; s.state = 'go'; return; }
    
  } else {
    const w = cats.find(c => c.state === 'wait' && !c.job && freeWorktop(c.order));
    if (w) { w.job = s; cook(s, w.order, () => deliverTo(s, w)); }
  }
}
function takeOrder(s, c) {
  if (S.lv[c.order] === 0) { const o = openProps(); c.order = o[Math.floor(Math.random() * o.length)]; } c.claim = null; s.state = 'idle'; s.task = null;
  if (PROPS[c.order].kind === 'room') { c.key = 1; floatText('🔑', c.x, c.y - 200 + cam); sfx('tap'); if (!tryRoom(c)) goWait(c, 'roomwait'); }
  else c.state = 'wait'; // service guests wait right at the counter; bellhops serve them across it
}
function deliverTo(s, c) {
  s.task = { x: c.x, y: COUNTER.staff, dur: 0.3, done: () => { pay(c, c.x, c.y - 180); c.state = 'enjoy'; c.t = ENJOY; s.carry = null; s.state = 'idle'; s.task = null; s.sq = 1; } }; s.state = 'go';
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
  if (e.state === 'act' && e.task && e.task.st) { const c = Math.sin(T * 3.5 + e.hop) * .015; sx -= c; sy += c; } // calm 'working' breathing, no jitter
  ctx.save(); if (e.a != null) ctx.globalAlpha = e.a;
  shadow(e.x, e.y, H * .32);
  // walk cycle from drawn frames: step A → passing (standing) → step B → passing, with a small bob on each step
  if (e.walking && IMG[e.spr + '_wa'] && IMG[e.spr + '_wb']) { const f = Math.floor((T * 7 + e.hop) % 4), b = f % 2 ? 0 : 5, n = f === 0 ? e.spr + '_wa' : f === 2 ? e.spr + '_wb' : e.spr;
    drawSprite(n, e.x, e.y - b, H, { flip: e.face > 0 }); ctx.restore(); return b; }
  // sprites are painted facing LEFT: mirror when walking right so cats always look where they go
  drawSprite(e.spr, e.x, e.y - lift, H, { flip: e.face > 0, sx, sy }); ctx.restore(); return lift;
}
const isSeated = c => c.seat != null && c.state !== 'walk' && !!IMG[c.spr + '_s'];
function drawSeated(c) { // guest sits in the armchair facing us and breathes slowly
  const b = Math.sin(T * 2.2 + c.hop) * .015; drawSprite(c.spr + '_s', c.x, c.y + 6, 132, { sx: 1 - b * .5, sy: 1 + b }); return 0; }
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
const canBuy = (pi, side = 0) => { const l = lvOf(pi, side); if (l >= maxLv(pi, side)) return false; if (side ? l < 1 : !(l > 0 || pi === 0 || S.lv[pi - 1] > 0)) return false; return S.coins >= priceTo(pi, effLv(side, l + 1)); };
/* ---------- tower facade: cream marble wall like the lobby, rooms seen through gold-framed openings ---------- */
let MARBLE = null;
function marblePattern() {
  if (MARBLE) return MARBLE; const c = document.createElement('canvas'); c.width = c.height = 320; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 320, 320); gr.addColorStop(0, '#f6e8cc'); gr.addColorStop(.5, '#efdcb9'); gr.addColorStop(1, '#f4e3c3'); g.fillStyle = gr; g.fillRect(0, 0, 320, 320);
  let sd = 7; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  g.lineCap = 'round'; for (let i = 0; i < 9; i++) { g.strokeStyle = `rgba(190,150,100,${.06 + R() * .08})`; g.lineWidth = .8 + R() * 1.6; g.beginPath(); let x = R() * 320, y = R() * 320; g.moveTo(x, y);
    for (let j = 0; j < 4; j++) { const nx = x + (R() - .3) * 140, ny = y + (R() - .5) * 140; g.quadraticCurveTo(x + (R() - .5) * 90, y + (R() - .5) * 90, nx, ny); x = nx; y = ny; } g.stroke(); }
  return (MARBLE = ctx.createPattern(c, 'repeat'));
}
const holePath = (x, h, by, inset = 9, ch = 27) => { const x0 = x - TOWER.RW / 2 + inset, x1 = x + TOWER.RW / 2 - inset, y0 = by - 6 - h + inset, y1 = by - 6;
  ctx.moveTo(x0, y1); ctx.lineTo(x0, y0 + ch); ctx.lineTo(x0 + ch, y0); ctx.lineTo(x1 - ch, y0); ctx.lineTo(x1, y0 + ch); ctx.lineTo(x1, y1); ctx.closePath(); };
function drawFacade(by, holes) {
  const yt = by - TOWER.FH + 6, [s0, s1] = TOWER.shaft;
  ctx.save(); ctx.beginPath(); ctx.rect(10, yt, s0 - 10, by - yt); ctx.rect(s1, yt, 1070 - s1, by - yt); holes.forEach(o => holePath(o.x, o.h, by));
  ctx.fillStyle = marblePattern(); ctx.fill('evenodd');
  // soft light from above on each floor, slightly darker toward the slab below
  const sh = ctx.createLinearGradient(0, yt, 0, by); sh.addColorStop(0, 'rgba(255,250,235,.18)'); sh.addColorStop(1, 'rgba(120,80,40,.10)'); ctx.fillStyle = sh; ctx.fill('evenodd'); ctx.restore();
  holes.forEach(o => {
    // depth: the wall casts a shadow into the opening (top and sides)
    ctx.save(); ctx.beginPath(); holePath(o.x, o.h, by); ctx.clip();
    const x0 = o.x - TOWER.RW / 2, y0 = by - 6 - o.h;
    let g = ctx.createLinearGradient(0, y0 + 9, 0, y0 + 40); g.addColorStop(0, 'rgba(50,25,10,.38)'); g.addColorStop(1, 'rgba(50,25,10,0)'); ctx.fillStyle = g; ctx.fillRect(x0, y0, TOWER.RW, 40);
    g = ctx.createLinearGradient(x0 + 9, 0, x0 + 30, 0); g.addColorStop(0, 'rgba(50,25,10,.25)'); g.addColorStop(1, 'rgba(50,25,10,0)'); ctx.fillStyle = g; ctx.fillRect(x0, y0, 30, o.h);
    g = ctx.createLinearGradient(x0 + TOWER.RW - 9, 0, x0 + TOWER.RW - 30, 0); g.addColorStop(0, 'rgba(50,25,10,.25)'); g.addColorStop(1, 'rgba(50,25,10,0)'); ctx.fillStyle = g; ctx.fillRect(x0 + TOWER.RW - 30, y0, 30, o.h); ctx.restore();
    drawHoleFrame(o.x, o.h, by);
  });
  // pilasters: green marble with gold edges at the tower sides and along the elevator shaft
  const pil = (x, w) => { ctx.fillStyle = '#1f5a44'; ctx.fillRect(x, yt, w, by - yt); ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect(x + 3, yt, 3, by - yt); ctx.fillStyle = '#e2b24a'; ctx.fillRect(x, yt, 3, by - yt); ctx.fillRect(x + w - 3, yt, 3, by - yt); };
  pil(10, 18); pil(1052, 18); ctx.fillStyle = '#e2b24a'; ctx.fillRect(s0 - 6, yt, 6, by - yt); ctx.fillRect(s1, yt, 6, by - yt);
}
function drawHoleFrame(x, h, by) { // gold molding around a room opening (same family as the lobby frames)
  ctx.save(); ctx.lineJoin = 'round'; ctx.beginPath(); holePath(x, h, by, 4, 30);
  ctx.lineWidth = 15; ctx.strokeStyle = '#6b3d14'; ctx.stroke(); ctx.lineWidth = 11; ctx.strokeStyle = '#d9a53a'; ctx.stroke();
  ctx.lineWidth = 3; ctx.strokeStyle = '#ffe9a3'; ctx.translate(0, -2); ctx.stroke(); ctx.restore(); }
function drawCornice(by) { // floor slab: gold – green marble – gold, like the lobby's top band; it stops at the elevator shaft so the cabin glides freely
  const [s0, s1] = TOWER.shaft;
  for (const [x0, x1] of [[10, s0 - 6], [s1 + 6, 1070]]) { const w = x1 - x0;
    ctx.fillStyle = '#5a3412'; ctx.fillRect(x0, by - 9, w, 20); ctx.fillStyle = '#e9b93f'; ctx.fillRect(x0, by - 8, w, 5);
    ctx.fillStyle = '#1f5a44'; ctx.fillRect(x0, by - 3, w, 8); ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(x0, by - 3, w, 2);
    ctx.fillStyle = '#e9b93f'; ctx.fillRect(x0, by + 5, w, 4); ctx.fillStyle = '#ffe39a'; ctx.fillRect(x0, by - 8, w, 1.5); }
}
function drawTower() {
  const top = TOWER.base - ROOM_PI.length * TOWER.FH;
  // sky above lobby + building body
  const g = ctx.createLinearGradient(0, WORLD_TOP, 0, 0); g.addColorStop(0, '#8fb6f2'); g.addColorStop(1, '#f4d9b8'); ctx.fillStyle = g; ctx.fillRect(0, WORLD_TOP - 300, 1080, 302 - WORLD_TOP);
  ctx.fillStyle = '#f1e2c6'; ctx.fillRect(10, top, 1060, TOWER.base - top); ctx.fillStyle = '#1f5a44'; ctx.fillRect(10, top, 14, TOWER.base - top); ctx.fillRect(1056, top, 14, TOWER.base - top);
  const [s0, s1] = TOWER.shaft, sw = s1 - s0;
  const bot = TOWER.base; // shaft lives in the tower only; the cabin parks on the ground floor of the tower, right above the lobby doors
  if (IMG.shaft5) { // one continuous glass shaft: only the clean middle of the tile (no gold bars), so nothing divides the cabin's path
    const im = IMG.shaft5, sy0 = Math.round(im.height * .1), sh = Math.round(im.height * .8), th = sw * sh / im.width;
    const sb = bot + 30; // the shaft continues down to the lobby's gold band
    for (let y = top; y < sb; y += th - 1) { const hh = Math.min(th, sb - y + 1); ctx.drawImage(im, 0, sy0, im.width, sh * hh / th, s0, y, sw, hh); } }
  if (IMG.lift5) { const lh = liftH(); ctx.drawImage(IMG.lift5, s0, LIFT.y == null ? bot - lh : LIFT.y, sw, lh); }
  const n = ROOM_PI.length, shown = [];
  for (const side of [0, 1]) for (const pi of ROOM_PI) { const ra = rowAnim(pi, side); if (ra == null) continue;
    const tier = roomTier(pi, side), lv = S.lv[pi], gate = pi === 0 || S.lv[pi - 1] > 0;
    const name = tier >= 0 ? PROPS[pi].room + '_' + tier : !side ? PROPS[pi].room + '_0' : 'rw_build', im = IMG[name];
    shown.push({ pi, side, ra, by: TOWER.base - ra * TOWER.FH, x: TOWER.cx[side], tier, name, h: im ? TOWER.RW * im.height / im.width : 185, a: tier >= 0 ? 1 : !side ? (gate ? .62 : .42) : .5, gate, lv }); }
  shown.forEach(o => { const pop = roomPop[o.pi + '_' + o.side] || 0, k = 1 + Math.sin(pop * Math.PI) * .05; ctx.save(); ctx.globalAlpha = o.a; drawSprite(o.name, o.x, o.by - 6, 0, { w: TOWER.RW, sx: k, sy: k }); ctx.restore(); });
  const still = o => Math.abs(o.ra - Math.round(o.ra)) < .01;
  for (let r = 0; r < n; r++) { const by = TOWER.base - r * TOWER.FH; drawFacade(by, shown.filter(o => still(o) && Math.round(o.ra) === r)); }
  // rooms sliding up: drawn over the wall with their own gold frame
  shown.filter(o => !still(o)).forEach(o => { ctx.save(); ctx.globalAlpha = o.a; drawSprite(o.name, o.x, o.by - 6, 0, { w: TOWER.RW }); ctx.restore(); drawHoleFrame(o.x, o.h, o.by); });
  shown.forEach(o => {
    if (o.side && o.tier < 0) { ctx.font = '700 28px F'; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(90,46,23,.88)'; rr(o.x - 120, o.by - 120, 240, 46, 23); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText('Opens at Lv 50', o.x, o.by - 88, 228); }
    if (!o.side && !o.lv && !o.gate) drawSprite('lock2', o.x, o.by - 60, 90);
    if (o.tier >= 5 && still(o) && o.ra > 0) { ctx.font = '700 22px F'; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(90,46,23,.85)'; rr(o.x + TOWER.RW / 2 - 92, o.by - 44, 76, 28, 14); ctx.fill(); ctx.fillStyle = '#ffe36a'; ctx.fillText('MAX', o.x + TOWER.RW / 2 - 54, o.by - 23); }
  });
  for (const pi of ROOM_PI) for (let k = 0; k < 4; k++) { const c = rooms[pi][k]; if (!c || !(c.state === 'stay' || (c.state === 'down' && !c.picked))) continue; const P = roomPos(pi, k), x = P.x, by = P.y;
      // the guest rests: sits in a lotus pose at the bed and slowly breathes
      const br = Math.sin(T * 1.6 + k * 1.3) * .025, med = IMG[c.spr + '_m'];
      if (med) drawSprite(c.spr + '_m', x, by - 16, 96, { sx: 1 - br * .5, sy: 1 + br }); else drawSprite(c.spr, x, by - 20, 122, { flip: k % 2 === 0 });
      ctx.fillStyle = 'rgba(90,46,23,.8)'; rr(x - 52, by - 136, 104, 16, 8); ctx.fill(); ctx.fillStyle = '#8fe35a'; rr(x - 50, by - 134, c.state === 'stay' ? Math.max(0, 100 * (1 - c.t / c.T)) : 100, 12, 6); ctx.fill(); }
  for (let r = 0; r < n; r++) drawCornice(TOWER.base - r * TOWER.FH);
  if (IMG.roof5) { const w = 1080, h = w * IMG.roof5.height / IMG.roof5.width; ctx.drawImage(IMG.roof5, 0, top - h + 10, w, h); }
}
const LOBBY_BTN = [{ x: 330, y: 712 }, { x: 750, y: 712 }];
const roomTile = (pi, side = 0) => LOBBY_BTN[side];
const roomPop = {};
function drawTile(x, y, icon, a, glow, on, s = 112) {
  const p = 1 + (glow ? Math.sin(T * 5) * .04 : 0);
  ctx.save(); ctx.translate(x, y); ctx.scale(p, p); ctx.globalAlpha = a;
  if (glow || on) { ctx.shadowColor = on ? '#fff3a0' : '#ffd23a'; ctx.shadowBlur = 34; }
  ctx.fillStyle = '#fff8e6'; rr(-s / 2, -s / 2, s, s, 22); ctx.fill(); ctx.shadowBlur = 0;
  ctx.lineWidth = 7; ctx.strokeStyle = glow || on ? '#f2b62a' : '#b98a3e'; rr(-s / 2, -s / 2, s, s, 22); ctx.stroke();
  const ii = IMG[icon], iw = ii ? Math.min(s * .76, s * .74 * ii.width / ii.height) : 0; drawSprite(icon, 0, ii ? iw * ii.height / ii.width / 2 : 0, 0, { w: iw }); ctx.restore();
}
function render() {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#34345c'; ctx.fillRect(0, 0, 1080, 1920);
  ctx.save(); ctx.translate(0, cam);
  if (IMG.bg_lobby) ctx.drawImage(IMG.bg_lobby, 0, TOWER.base);
  drawTower();
  // staff floor below the lobby

  drawLift(); drawLobbyButtons(); // the gold U-counter under the stations was removed: stations stand on the carpet
  const L = [];
  STATIONS.forEach(st => st && L.push({ y: st.y, f: () => drawStation(st) }));
  L.push({ y: CTR.bot, f: drawCounter });
  L.push({ y: 1408, f: () => { shadow(1000, 1408, 56); drawSprite('d_table2', 1000, 1416, 0, { w: 124 }); } });
  [[352, 1052], [728, 1052]].forEach(([x, y]) => L.push({ y, f: () => { shadow(x, y, 40); drawSprite('d_palm', x, y + 6, 0, { w: 104 }); } }));
  L.push({ y: KEYDESK.y, f: () => { shadow(KEYDESK.x, KEYDESK.y, 62); drawSprite('st_keys', KEYDESK.x, KEYDESK.y + 8, 0, { w: 132 }); } });
  // front-facing armchairs: sorted with people so the front row correctly hides the one behind
  SEATS.forEach((p, i) => { if (i < E.seats) L.push({ y: p.y - 1, f: () => drawSprite('chair_f', p.x, p.y + 14, 0, { w: 104 }) }); });
  cats.forEach(c => { if (['walk', 'ask', 'wait', 'roomwait', 'queue', 'enjoy', 'toLift', 'fromLift', 'leave'].includes(c.state) || (c.state === 'ride' && !c.inside && !c.inCab)) L.push({ y: c.y + (isSeated(c) ? 0.5 : 0), f: () => isSeated(c) ? drawSeated(c) : drawCat(c, PH) }); });
  staff.forEach(s => L.push({ y: s.y, f: () => { const l = drawCat(s, SH); if (s.carry != null) drawSprite(PROPS[s.carry].icon, s.x, s.y - SH - 8 - l, 0, { w: 66 }); } }));
  S.eggs.forEach((e, i) => L.push({ y: e.y, f: () => drawEgg(e, i) }));
  L.sort((a, b) => a.y - b.y).forEach(o => o.f());
  STATIONS.forEach(st => { if (!st || !st.rings) return; Object.values(st.rings).forEach(r => { if (!st.busy.includes(r.slot)) return; const p = stationSpot(st.pi, r.slot), cx = p.x, cy = UBAR.work - 200;
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx, cy, 26, 0, 7); ctx.fill(); ctx.lineWidth = 9; ctx.strokeStyle = '#4fbf3a'; ctx.beginPath(); ctx.arc(cx, cy, 20, -Math.PI / 2, -Math.PI / 2 + Math.min(1, r.prog) * Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 5; ctx.strokeStyle = '#8a4a26'; ctx.beginPath(); ctx.arc(cx, cy, 27, 0, 7); ctx.stroke(); }); });
  cats.forEach(c => { if (c.key && (c.state === 'roomwait' || c.state === 'toLift')) drawSprite('i_key', c.x - 44, c.y - (isSeated(c) ? 118 : 150) + Math.sin(T * 5) * 4, 0, { w: 56 }); });
    // a room guest asks for a KEY (not a picture of the room); service guests show the service icon
  const want = c => PROPS[c.order].kind === 'room' ? 'i_key' : PROPS[c.order].icon;
  cats.forEach(c => { if (isSeated(c)) return; if (c.state === 'ask' || c.state === 'wait' || (c.state === 'roomwait' && !c.key)) bubble(c.x + 26, c.y - (isSeated(c) ? 138 : 168), c.b, c.w > 14 && Math.floor(T * 1.2) % 2 ? 'i_angry' : want(c)); });
  fx.forEach(f => { if (f.k === 'coins') { const q = f.t / f.life; f.p.forEach(o => { const t = Math.min(1, q * 1.15), x = f.x + o.vx * t * 90, y = f.y - (o.vy * t - 1.6 * t * t) * 120; ctx.save(); ctx.globalAlpha = 1 - Math.max(0, q - .65) / .35; drawSprite('u_coin', x, y + 22, 0, { w: 44 * o.s, sx: Math.cos(T * 9 + o.r), sy: 1 }); ctx.restore(); }); } });
  ctx.restore();
  // edge hints: something to buy off-screen
  const offUp = false;
  
  ctx.font = '700 34px F'; ctx.textAlign = 'center';
  const hint = (t, y) => { const b = Math.abs(Math.sin(T * 3)) * 8, tw = ctx.measureText(t).width + 60; ctx.fillStyle = 'rgba(90,46,23,.88)'; rr(540 - tw / 2, y - 31 + b, tw, 60, 30); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(t, 540, y + 10 + b); };
  if (!tut && offUp) hint('▲ Rooms to build above', 300);
}
function drawStation(st) {
  const pi = st.pi, lv = S.lv[pi], k = 1 + st.pop * .12, P = PROPS[pi], by = UBAR.top, tile = stTile(st), prevOpen = pi === 0 || S.lv[pi - 1] > 0;
  if (lv === 0) {
    drawSprite(P.st, st.x, by, 0, { w: st.w, a: prevOpen ? .5 : .22 });
    if (!prevOpen) { drawSprite('lock2', st.x, by - 44, 76); return; }
    drawTile(tile.x, tile.y, P.icon, .8, canBuy(pi), sel === pi, 84); priceTag(st.x, UBAR.bot - 26, priceTo(pi, 1)); return;
  }
  shadow(st.x, by, st.w * .4);
  const wob = 0;
  drawSprite(P.st, st.x, by + 4, 0, { w: st.w * k, sx: 1 + wob, sy: 2 - k - wob });
  // tappable icon tile above the station (same rule as the room tiles): pulses and glows when affordable
  drawTile(tile.x, tile.y, P.icon, 1, canBuy(pi), sel === pi, 84);
  if (canBuy(pi)) upArrow(tile.x + 58, tile.y - 22 + Math.sin(T * 6) * 5);
  ctx.font = '700 26px F'; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(90,46,23,.9)'; rr(st.x - 46, UBAR.bot - 50, 92, 34, 17); ctx.fill(); ctx.fillStyle = '#ffe36a'; ctx.fillText('Lv ' + lv, st.x, UBAR.bot - 24);
  const n = roomCount(pi); for (let i = 0; i < 4; i++) { ctx.fillStyle = i < n ? (st.busy.length > i ? '#4fbf3a' : '#fff') : 'rgba(90,46,23,.3)'; ctx.strokeStyle = '#8a4a26'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(st.x - 30 + i * 20, UBAR.bot - 6, 7, 0, 7); ctx.fill(); ctx.stroke(); }
}
const stTile = st => ({ x: st.x, y: UBAR.top - 196 });
// lobby elevator sprite (art-deco, creative style): doors open while a guest steps in or out; key icon on the panel above the doors
// lobby elevator: the two gold door leaves slide apart / together (eased), revealing the cabin behind them
let liftDoor = 0, liftDoorT = 0;
function drawLobbyButtons() { // upgrade buttons for the two rooms being built (bottom row), on the lobby wall beside the elevator
  for (const side of [0, 1]) { const pi = activeRoom(side), t = LOBBY_BTN[side]; if (pi == null) continue;
    const sl = lvOf(pi, side), gate = pi === 0 || S.lv[pi - 1] > 0;
    if (side && sl < 1) { drawTile(t.x, t.y, PROPS[pi].icon, .45, false, false, 100); ctx.font = '700 22px F'; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(90,46,23,.9)'; rr(t.x - 62, t.y + 48, 124, 32, 16); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText('🔒 Lv 50', t.x, t.y + 72); continue; }
    if (!side && !sl && !gate) { drawTile(t.x, t.y, PROPS[pi].icon, .45, false, false, 100); drawSprite('lock2', t.x, t.y + 30, 60); continue; }
    drawTile(t.x, t.y, PROPS[pi].icon, sl ? 1 : .75, canBuy(pi, side), sel === pi && selSide === side, 100);
    if (sl) { ctx.font = '700 24px F'; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(90,46,23,.92)'; rr(t.x - 46, t.y + 48, 92, 32, 16); ctx.fill(); ctx.fillStyle = '#ffe36a'; ctx.fillText('Lv ' + sl, t.x, t.y + 72);
      if (canBuy(pi, side)) upArrow(t.x + 70, t.y - 22 + Math.sin(T * 6) * 5); }
    else priceTag(t.x, t.y + 70, priceTo(pi, 1));
  }
}
function drawLift() {
  const want = LIFT.hold ? 0 : LIFT.doors > 0 || cats.some(c => c.state === 'fromLift' && c.y < GUEST_Y - 25) ? 1 : 0;
  const now = performance.now() / 1000, dt = Math.min(.05, now - (liftDoorT || now)); liftDoorT = now;
  liftDoor += Math.sign(want - liftDoor) * Math.min(Math.abs(want - liftDoor), dt * 2.2);  // ~0.45 s to open or close
  const op = IMG.elevator_open, cl = IMG.elevator_closed; if (!op || !cl) return;
  const w = 236, k = w / op.width, h = op.height * k, x0 = 540 - w / 2, y0 = LIFT_GATE.y + 4 - h;
  ctx.drawImage(op, x0, y0, w, h);                                   // frame + cabin interior
  { const ins = cats.filter(c => c.inside), n = ins.length; ctx.save(); ctx.beginPath(); ctx.rect(x0 + 52 * k, y0 + 148 * k, 102 * k, 202 * k); ctx.clip();
    ins.forEach((c, i) => { const ox = n > 1 ? (i - (n - 1) / 2) * Math.min(34, 80 / (n - 1)) : 0; c.walking = false; drawCat({ ...c, x: 540 + ox, y: y0 + 344 * k - (n > 2 && i % 2 ? 8 : 0), face: -1 }, PH * (n > 1 ? .82 : .9)); });
    ctx.restore(); }
  const e = liftDoor < .5 ? 2 * liftDoor * liftDoor : 1 - Math.pow(-2 * liftDoor + 2, 2) / 2;  // ease in-out
  const D = { x0: 52, x1: 154, y0: 148, y1: 350, mid: 103 }, half = D.mid - D.x0;
  if (e < .999) { ctx.save(); ctx.beginPath(); ctx.rect(x0 + D.x0 * k, y0 + D.y0 * k, (D.x1 - D.x0) * k, (D.y1 - D.y0) * k); ctx.clip();
    ctx.drawImage(cl, D.x0, D.y0, half, D.y1 - D.y0, x0 + (D.x0 - e * half) * k, y0 + D.y0 * k, half * k, (D.y1 - D.y0) * k);
    ctx.drawImage(cl, D.mid, D.y0, D.x1 - D.mid, D.y1 - D.y0, x0 + (D.mid + e * (D.x1 - D.mid)) * k, y0 + D.y0 * k, (D.x1 - D.mid) * k, (D.y1 - D.y0) * k);
    ctx.restore(); }
}
function drawEgg(e, i) {
  const b = Math.abs(Math.sin(T * 4 + i)) * 12; shadow(e.x, e.y, 46); drawSprite('gift', e.x, e.y - b, 116);
  const ay = e.y - 190 - Math.abs(Math.sin(T * 5)) * 14; ctx.fillStyle = '#ffd23a'; ctx.strokeStyle = '#a06a10'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(e.x - 16, ay - 32); ctx.lineTo(e.x + 16, ay - 32); ctx.lineTo(e.x + 16, ay - 6); ctx.lineTo(e.x + 32, ay - 6); ctx.lineTo(e.x, ay + 24); ctx.lineTo(e.x - 32, ay - 6); ctx.lineTo(e.x - 16, ay - 6); ctx.closePath(); ctx.fill(); ctx.stroke();
}
/* ---------- UI ---------- */
let sel = null, selSide = 0;
function anchorOf(pi) {
  if (PROPS[pi].kind === 'room') { const t = roomTile(pi, selSide); return { x: t.x, top: t.y - 60 + cam, bot: t.y + 90 + cam }; }
  const st = STATIONS[pi]; return { x: st.x, top: UBAR.top - 250 + cam, bot: UBAR.bot + 20 + cam };
}
function openUpg(pi, side = 0) {
  sel = pi; selSide = side; const a = anchorOf(pi), el = $('upg'); el.classList.remove('hidden'); el.style.animation = 'none'; el.offsetHeight; el.style.animation = '';
  let y = a.top - 500; if (y < 240) y = a.bot + 20; y = Math.max(240, Math.min(y, VIEW_H - 540));
  el.style.left = Math.max(20, Math.min(640, a.x - 210)) + 'px'; el.style.top = y + 'px'; fillUpg(); sfx('tap');
}
function fillUpg() {
  const pi = sel, P = PROPS[pi], room = P.kind === 'room', side = room ? selSide : 0, lv = lvOf(pi, side), mxl = maxLv(pi, side);
  $('upgName').textContent = P.name + (room ? (side ? ' · right' : ' · left') : '');
  $('upgWtIco').textContent = room ? '🛏' : '🛠';
  if (lv === 0) { $('upgLvl').textContent = room ? 'New floor' : 'New service'; $('upgStars').innerHTML = ''; $('upgBar').style.width = '0%'; $('upgBarTxt').textContent = 'Unlock';
    $('upgProfit').textContent = fmt(incomeAt(pi, 1) * E.inc[pi] * E.all * boost()); $('upgTime').textContent = cookTime(pi).toFixed(1) + 's'; $('upgWt').textContent = 1;
    const c = priceTo(pi, 1); $('upgCost').textContent = fmt(c); $('upgBuy').classList.toggle('off', S.coins < c);
    $('upgHint').textContent = room ? 'Guests get a key at check-in and pay on check-out' : 'Staff prepare it, bellhops deliver'; return; }
  $('upgLvl').textContent = 'Level ' + lv;
  const off = effLv(side, 0), el = off + lv, nmE = MILES.find(m => el < m) || MAXLV, pmE = [1, ...MILES].filter(m => m <= el).pop();
  const nm = Math.min(mxl, nmE - off), pm = Math.max(1, pmE - off);
  $('upgStars').innerHTML = MILES.slice(0, 8).map(m => `<i class="${el >= m ? 'on' : ''}">★</i>`).join('');
  $('upgBar').style.width = Math.min(100, (lv - pm) / Math.max(1, nm - pm) * 100) + '%'; $('upgBarTxt').textContent = lv + ' / ' + nm;
  $('upgProfit').textContent = fmt(serveIncome(pi, side)); $('upgTime').textContent = cookTime(pi).toFixed(1) + 's'; $('upgWt').textContent = room ? roomSlots(pi, side) : roomCount(pi);
  if (lv >= mxl) { $('upgCost').textContent = 'MAX'; $('upgBuy').classList.add('off'); $('upgHint').textContent = room && !side ? 'Fully renovated · the right room keeps growing' : 'Max level'; return; }
  const c = priceTo(pi, effLv(side, lv + 1)); $('upgCost').textContent = fmt(c); $('upgBuy').classList.toggle('off', S.coins < c);
  if (!room) { const nw = worktopsAt(pi, nmE) > worktopsAt(pi, el); $('upgHint').innerHTML = `Lvl <b style="color:#2a9a2a">${nm}</b>: ${nw ? '+1 workplace · ' : ''}+1 💎`; return; }
  const G = v => `Lvl <b style="color:#2a9a2a">${v}</b>: `, h = [];
  if (lv < 50) h.push(G(Math.floor(lv / 10) * 10 + 10) + 'nicer room' + (lv < 10 ? ' · +1 guest' : '') + (!side && lv >= 40 ? ' · right room opens' : ''));
  const gem = BAL_P[P.id].find(r => r[0] > el && r[5]); if (gem && gem[0] - off <= mxl) h.push(G(gem[0] - off) + '+' + gem[5] + ' 💎');
  $('upgHint').innerHTML = h.slice(0, 2).join('<br>');
}
function buyUpg() {
  if (sel == null) return false; const pi = sel, room = isRoom(pi), side = room ? selSide : 0, lv = lvOf(pi, side); if (lv >= maxLv(pi, side)) return false;
  if (!side && lv === 0 && pi > 0 && S.lv[pi - 1] === 0) { toast('Unlock ' + PROPS[pi - 1].name + ' first'); return false; }
  if (side && lv === 0) return false;
  const c = priceTo(pi, effLv(side, lv + 1)); if (S.coins < c) { shake($('upgBuy')); return false; }
  const t0 = room ? roomTier(pi, side) : 0;
  S.coins -= c; if (side) S.lv2[pi] = lv + 1; else S.lv[pi]++; if (STATIONS[pi]) STATIONS[pi].pop = 1;
  const nl = lv + 1, a = anchorOf(pi), row = BAL_P[PROPS[pi].id].find(r => r[0] === effLv(side, nl));
  let msg = null;
  if (room && roomTier(pi, side) !== t0 && lv > 0) { roomPop[pi + '_' + side] = 1; burst(TOWER.cx[side], TOWER.base - 90 + cam, 8); msg = nl >= ROOM_LMAX ? PROPS[pi].name + ' finished! It moves up' : PROPS[pi].name + ' looks nicer!'; sfx('fanfare'); }
  if (room && !side && nl === ROOM_LMAX && !S.lv2[pi]) { S.lv2[pi] = 1; roomPop[pi + '_1'] = 1; burst(TOWER.cx[1], TOWER.base - 90 + cam, 12); msg = 'Right room opened! Upgrade it separately'; sfx('fanfare'); }
  if (lv === 0) { burst(a.x, a.bot - 120, 12); toast(PROPS[pi].name + (room ? ' floor built!' : ' unlocked!')); sfx('fanfare'); }
  else if (row && row[5]) { S.gems += row[5]; toast((msg ? msg + ' · ' : '★ Lvl ' + nl + ' · ') + (room ? '' : worktopsAt(pi, nl) > worktopsAt(pi, lv) ? 'new workplace · ' : '') + '+' + row[5] + ' 💎'); burst(a.x, a.bot - 120, 12, 'u_gem'); sfx('fanfare'); }
  else if (msg) toast(msg); else sfx('up');
  floatText('+1', a.x, a.top + 40, '#8fe35a'); if (room && nl >= ROOM_LMAX) closeUpg(); else fillUpg(); save(); tutStep(); return true;
}
function closeUpg() { sel = null; $('upg').classList.add('hidden'); }
let cardFn = null;
function showCard(t, fn) { closeUpg(); cardFn = fn; $('cardTitle').textContent = t; $('modal').classList.remove('hidden'); renderCard(true); }
function renderCard(anim) { if (!cardFn) return; $('cardBody').innerHTML = cardFn(); if (!anim) $('cardBody').querySelectorAll('.row').forEach(r => r.style.animation = 'none'); }
function closeCard() { $('modal').classList.add('hidden'); cardFn = null; }
function upText(u) {
  const [, t, p, v] = u, pi = PROPS.findIndex(o => o.id === p), P = PROPS[pi], room = P && P.kind === 'room';
  if (t === 'ExtraCustomer') return ['Lobby armchairs', '+' + v + ' guest seat' + (v > 1 ? 's' : '') + ' in the lobby', 'chair_f'];
  if (t === 'ExtraWorker') return p === 'Waiter' ? ['Hire bellhop', '+' + v + ' bellhop', PORTERS[eff().waiters % 3]] : ['Hire staff', '+' + v + ' staff member', WORKERS[eff().workers % 4]];
  if (t === 'PropSpeed') return room ? ['Quick turnover: ' + P.name, 'x' + v + ' faster stays', P.icon] : ['Faster ' + P.name, 'x' + v + ' speed', P.icon];
  if (t === 'PropIncome') return room ? [P.name + ' rate', 'x' + v + ' room price', P.icon] : [P.name + ' tips', 'x' + v + ' income', P.icon];
  if (t === 'WorkerSpeedBonus') return [(p === 'Waiter' ? 'Bellhop' : 'Staff') + ' sneakers', '+' + Math.round(v * 100) + '% walk speed', p === 'Waiter' ? 'p_green' : 'w_maid'];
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
  if (u[1] === 'ExtraWorker') setTimeout(() => toast('Tap the present to meet your new staff!'), 700);
  if (S.up.length === BAL_U.length) toast('Hotel complete! 🏆 Large chest');
  save(); renderCard();
}
function openStats() {
  const e = eff();
  showCard('Statistics', () => `<div class="stat"><span>Income (est.)</span><b>${fmt(estIncome())}/s</b></div>
    <div class="stat"><span>Lobby armchairs</span><b>${e.seats} / 20</b></div><div class="stat"><span>Bellhops</span><b>${e.waiters}</b></div><div class="stat"><span>Service staff</span><b>${e.workers}</b></div>
    <div class="stat"><span>Global multiplier</span><b>x${e.all}</b></div><div class="stat"><span>Upgrades</span><b>${S.up.length} / ${BAL_U.length}</b></div>
    ${PROPS.map((p, i) => `<div class="stat"><span>${p.kind === 'room' ? '🛏' : '🛎'} ${p.name}</span><b>${S.lv[i] ? 'Lv ' + S.lv[i] + (isRoom(i) && lvOf(i, 1) ? ' + ' + lvOf(i, 1) : '') + ' · ' + fmt(serveIncome(i)) + ' · ' + cookTime(i).toFixed(1) + 's · x' + roomCount(i) : '—'}</b></div>`).join('')}`);
}
function openDebug() {
  showCard('Test tools', () => `<p class="lead">Balance: Location_W1_L7 (Frogs Kitchen) on hotel theme</p><div class="dbg">
   <button data-d="t1">Speed x1</button><button data-d="t5">Speed x5</button><button data-d="t20">Speed x20</button><button data-d="k">+100K coins</button><button data-d="m">+1M coins</button><button data-d="n">+50M coins</button><button data-d="b">+1B coins</button><button data-d="q">+100 trilliard coins</button><button data-d="c">+10x coins</button><button data-d="u">Reset upgrades</button><button data-d="r">Reset progress</button></div>`);
}
function estIncome() { let s = 0; const o = openProps(); if (!o.length) return 0; o.forEach(i => s += isRoom(i) ? (serveIncome(i, 0) * roomSlots(i, 0) + (lvOf(i, 1) ? serveIncome(i, 1) * roomSlots(i, 1) : 0)) / (cookTime(i) + 4) : serveIncome(i) * roomCount(i) / (cookTime(i) + 4)); return s / o.length * Math.min(1, E.seats / 3); }
function refreshHUD() {
  PROPS.forEach((p, i) => { if (p.kind === 'room') { if (S.lv[i] >= ROOM_LMAX) { if (S.lv[i] > ROOM_LMAX) S.lv[i] = ROOM_LMAX; if (!S.lv2[i]) S.lv2[i] = 1; } if (S.lv2[i] > ROOM_LMAX) S.lv2[i] = ROOM_LMAX; } });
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
  const t = roomTile(0); return { x: t.x, y: t.y + cam + 10, r: 90 };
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
  const ei = S.eggs.findIndex(g => Math.hypot(g.x - x, g.y - 60 - y) < 100);
  if (ei >= 0) { const g = S.eggs.splice(ei, 1)[0]; addStaff(g.role, g); floatText('New staff!', g.x, g.y - 210 + cam, '#ffe36a'); burst(g.x, g.y - 100 + cam, 8); sfx('fanfare'); save(); return; }
  for (const side of [0, 1]) { const t = LOBBY_BTN[side], pi = activeRoom(side); if (pi == null || Math.abs(x - t.x) > 70 || y < t.y - 64 || y > t.y + 90) continue;
    if (side && lvOf(pi, 1) < 1) return toast('Opens when the ' + PROPS[pi].name + ' on the left reaches Lv 50');
    if (!side && S.lv[pi] === 0 && pi > 0 && S.lv[pi - 1] === 0) return toast('Unlock ' + PROPS[pi - 1].name + ' first');
    return sel === pi && selSide === side ? closeUpg() : openUpg(pi, side); }
  const st = STATIONS.find(s => s && Math.abs(x - s.x) < s.w * .55 && y < UBAR.bot + 20 && y > UBAR.top - 250);
  if (st) { if (S.lv[st.pi] === 0 && st.pi > 0 && S.lv[st.pi - 1] === 0) return toast('Unlock ' + PROPS[st.pi - 1].name + ' first'); return sel === st.pi ? closeUpg() : openUpg(st.pi); }
  closeUpg();
}
function bind() {
  const w = $('world');
  w.addEventListener('pointerdown', e => { camTo = null; drag = { y: toScreen(e)[1], cam, moved: false, t: performance.now(), last: toScreen(e)[1] }; camV = 0; });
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
    if (k[0] === 't') { window.__speed = +k.slice(1); toast('Time x' + k.slice(1)); } else if (k === 'q') { S.coins += 1e23; toast('+100 trilliard coins'); save(); refreshHUD(); } else if (k === 'b') { S.coins += 1e9; toast('+1B coins'); save(); refreshHUD(); } else if (k === 'n') { S.coins += 50000000; toast('+50M coins'); save(); refreshHUD(); } else if (k === 'm') { S.coins += 1000000; toast('+1M coins'); save(); refreshHUD(); } else if (k === 'k') { S.coins += 100000; toast('+100K coins'); save(); refreshHUD(); } else if (k === 'c') { S.coins = Math.max(100, S.coins * 10); toast('Coins x10'); } else if (k === 'u') { S.up = []; S.eggs = []; save(); location.reload(); } else if (k === 'r') { localStorage.removeItem(SAVE); location.reload(); } });
  $('btnBoost').onclick = () => { S.boostUntil = Math.max(Date.now(), S.boostUntil) + 600000; toast('x2 income for 10 min!'); sfx('fanfare'); save(); };
  addEventListener('resize', layout); setInterval(save, 5000);
}

/* ---------- boot ---------- */
const IMGS = ['bg_lobby', 'counter_guest', 'counter_staff', 'elevator_closed', 'elevator_open', 'd_chair', 'chair_f', 'd_palm', 'd_table2', 'lock2', 'gift', 'u_coin', 'u_gem', 'rw_build', 'bell2', 'st_keys', 'roof5', 'shaft5', 'lift5', 'i_key', 'i_angry', ...CUST, ...CUST.map(n => n + '_m'), ...CUST.map(n => n + '_s'), ...[...CUST, ...PORTERS, ...WORKERS].flatMap(n => [n + '_wa', n + '_wb']), ...PORTERS, ...WORKERS,
  ...PROPS.map(p => p.icon), ...PROPS.filter(p => p.st).map(p => p.st), ...PROPS.filter(p => p.room).flatMap(p => [0, 1, 2, 3, 4, 5].map(i => p.room + '_' + i))];
function loadImgs() { return Promise.all(IMGS.map(n => new Promise(r => { const i = new Image(); i.onload = () => { IMG[n] = i; r(); }; i.onerror = r; i.src = A + n + (n.startsWith('bg') ? '.jpg' : '.png'); }))); }
let last = 0, ui = 0;
function loop(ts) { const dt = Math.min(.05, (ts - last) / 1000 || 0); last = ts; const sp = window.__speed || 1;
  try { for (let k = 0; k < Math.ceil(sp / 4); k++) update(dt * sp / Math.ceil(sp / 4)); render(); tutRender(); ui += dt; if (ui > .25) { ui = 0; refreshHUD(); } } catch (e) { if (!loop.w) { loop.w = 1; console.error(e); } }
  requestAnimationFrame(loop); }
async function boot() {
  layout(); cv = $('world'); ctx = cv.getContext('2d');
  await document.fonts.load('700 40px F').catch(() => { }); await loadImgs();
  S = (new URLSearchParams(location.search).has('reset') ? null : load()) || fresh(); migrate(S);  E = eff();
  for (const r of ['waiter', 'worker']) { const n = (r === 'waiter' ? E.waiters : E.workers) - S.eggs.filter(g => g.role === r).length; for (let k = 0; k < Math.max(1, n); k++) addStaff(r, null); }
  cam = -(WORLD_BOT - VIEW_H); // start with the whole lobby + all service stations on screen
  bind(); syncStaff(); tutStep(); refreshHUD(); requestAnimationFrame(loop);
  window.CK = { lift: () => LIFT, S: () => S, E: () => eff(), priceTo, incomeAt, worktopsAt, openUpg, buyUpg, buyLoc, cats: () => cats, staff: () => staff, give: n => S.coins += n, PROPS, STATIONS, rooms, setCam: v => cam = v };
}
boot();
