/* Golden Years Haven v4: isometric idle hotel, playable. Two modes:
   ORIGINAL = balance Location_W1_L7 (balance.js: 10 props, 116 upgrades); QUICK = playable-ad pace, 5 levels per zone.
   Art: ChatGPT (hotel in 3 states, characters, UI kit). Scene logic shared with the concept video (video creatives/CatHotel-ISO/scripted).
   v4: luggage trolley and coffee bar stand along the outer walls; the spa is entered through a glass sliding door (assets/zones_v4, meta_v4.js). */
'use strict';
const W = 1080, H = 1920, SC = 1080 / 1024, OY = 150;
const cv = document.getElementById('c'), ctx = cv.getContext('2d');

/* ---------- balance: ORIGINAL ---------- */
const IDS = Array.from({ length: 10 }, (_, i) => 'L7_Prop' + (i + 1));
const segOf = (pi, L) => { let r = BAL_P[IDS[pi]][0]; for (const x of BAL_P[IDS[pi]]) if (x[0] <= L) r = x; return r; };
const nextSeg = (pi, L) => BAL_P[IDS[pi]].find(x => x[0] > L);
function oPrice(pi, L) { const e = BAL_P[IDS[pi]].find(r => r[0] === L && r[1] > 0); if (e) return e[1]; const s = segOf(pi, L); return s[7] * Math.exp(s[8] * L); }
function oIncome(pi, L) {
  const e = BAL_P[IDS[pi]].find(r => r[0] === L && !r[6] && r[2] > 0); if (e) return e[2];
  const s = segOf(pi, L), n = nextSeg(pi, L);
  if (n && n[9] > 0) return s[9] * Math.pow(n[9] / s[9], (L - s[0]) / (n[0] - s[0]));
  return s[9] * Math.exp(s[10] * (L - s[0]));
}
/* ---------- balance: QUICK (5 levels, whole hotel in a few minutes) ---------- */
const QOPEN = [5, 30, 80, 170, 320, 550, 900, 1400, 2200, 3400];
const qPrice = (pi, L) => L === 1 ? QOPEN[pi] : Math.max(2, Math.round(QOPEN[pi] * 0.4 * (L - 1)));
const qIncome = (pi, L) => Math.max(2, Math.round(QOPEN[pi] * 0.26 * (1 + 0.5 * (L - 1))));
const MODES = {
  quick: { key: 'quick', title: 'Quick', maxLv: 5, rich: 3, start: 5, walk: 270, take: 0.35 },
  orig: { key: 'orig', title: 'Original', maxLv: 250, rich: 25, start: +BAL_C.StartSC, walk: 150, take: 1 },
};
const SUF = ['', 'K', 'M', 'B', 'T', 'aa', 'ab', 'ac', 'ad', 'ae', 'af', 'ag'];
function fmt(n) {
  if (n < 1000) return Math.floor(n + 1e-6).toString();
  let i = 0; while (n >= 1000 && i < SUF.length - 1) { n /= 1000; i++; }
  return (n >= 100 ? n.toFixed(0) : n >= 10 ? n.toFixed(1) : n.toFixed(2)).replace(/\.0+$|(\.\d*?)0+$/, '$1') + SUF[i];
}

/* ---------- world layout (px of the 1024x1536 hotel art) ---------- */
const LW = [322, 1170], LA = [310, 1090], LB = [305, 1000], RW = [700, 1170], RA = [716, 1090], RB = [722, 1000];
const PROPS = [
  { id: 'p1', name: 'Standard Room', icon: 'ic_std', kind: 'room', label: [98, 500], route: [LW, LA, LB, [356, 962], [322, 890], [262, 800], [236, 757]] },
  { id: 'p2', name: 'Luggage Service', icon: 'ic_luggage', kind: 'svc', label: [136, 828], work: [262, 968], wface: ['f', true] },
  { id: 'p3', name: 'Comfort Room', icon: 'ic_comfort', kind: 'room', label: [232, 410], route: [LW, LA, LB, [430, 975], [500, 900], [500, 645], [366, 648]] },
  { id: 'p4', name: 'Dry Cleaning', icon: 'ic_dry', kind: 'svc', label: [378, 646], work: [472, 852] },
  { id: 'p5', name: 'Deluxe Room', icon: 'ic_deluxe', kind: 'room', label: [366, 312], route: [LW, LA, LB, [430, 975], [500, 900], [500, 640], [472, 573]] },
  { id: 'p6', name: 'Housekeeping', icon: 'ic_house', kind: 'svc', label: [616, 676], work: [546, 870] },
  { id: 'p7', name: 'Luxury Suite', icon: 'ic_lux', kind: 'room', label: [738, 322], route: [RW, RA, RB, [600, 975], [522, 900], [522, 640], [592, 642]] },
  { id: 'p8', name: 'Room Service', icon: 'ic_rs', kind: 'svc', label: [852, 842], work: [752, 935], wface: ['f', false] },
  { id: 'p9', name: 'Royal Penthouse', icon: 'ic_royal', kind: 'room', label: [908, 425], route: [RW, RA, RB, [655, 975], [700, 880], [736, 758]] },
  { id: 'p10', name: 'Spa', icon: 'ic_spa', kind: 'spa', label: [592, 300], route: [LW, LA, LB, [430, 975], [500, 900], [500, 640], [514, 550]] },      // ends in front of the glass sliding door
];
const WAIT = [[482, 1198], [546, 1198], [420, 1204], [608, 1204]];      // 4 spots at the desk, the rest queue down the path
for (let k = 0; k < 16; k++) WAIT.push([484 + (k % 2) * 58, 1262 + Math.floor(k / 2) * 42]);
const DELIVER = [[548, 1038], [600, 1030], [500, 1036]];
const RECEP = [[438, 1040], [574, 1044], [372, 1046]];
const HOMES = [[404, 938], [588, 934], [648, 1004], [452, 900], [540, 952], [606, 884], [380, 884], [500, 1002]];
const STAFF_SP = ['bell', 'maid', 'waiter'];
const GUESTS = ['p0', 'p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7'];
const CS = 0.375;
const BIG = [2, 4, 6, 8];       // v2: big-bed rooms take families only; Standard (0) takes single guests only; one stay per room at a time

/* ---------- assets ---------- */
const IMG = {};
const load = (k, src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => { IMG[k] = i; res(); }; i.onerror = () => rej(new Error('img ' + src)); i.src = src; });
const UI_LIST = ['ic_std', 'ic_comfort', 'ic_deluxe', 'ic_lux', 'ic_royal', 'ic_luggage', 'ic_dry', 'ic_house', 'ic_rs', 'ic_spa', 'coin', 'gem', 'heart', 'key', 'lock', 'chest', 'chest_open', 'gift', 'up', 'puff',
  'hud_wide', 'hud_pill', 'bubble', 'tab_orange', 'tab_cream', 'btn_blue', 'btn_green', 'panel', 'bar_track', 'bar_fill', 'hand_A', 'i_gear', 'i_close', 'i_sound', 'i_home', 'i_quick', 'i_orig', 'i_fast', 'i_reset'];
async function loadAll() {
  const jobs = [load('base', 'assets/base_closed_v4.jpg')];
  for (const d of ['door_frame', 'door_leafL', 'door_leafR', 'door_in_s1', 'door_in_s2']) jobs.push(load(d, `assets/zones_v4/${d}.png`));
  for (const z in META.zones) for (const s of [1, 2]) jobs.push(load(z + '_s' + s, `assets/zones_v4/${z}_s${s}.png`));
  for (const o in META.occ) jobs.push(load('occ_' + o, `assets/zones_v4/occ_${o}.png`));
  for (const c of [...GUESTS, 'bell', 'maid', 'waiter', 'recep']) for (const p of ['f', 'fa', 'fb', 'b', 'ba', 'bb']) jobs.push(load(c + '_' + p, `assets/sprites/${c}_${p}.png`));
  for (const u of UI_LIST) jobs.push(load(u, `assets/ui/${u}.png`));
  await Promise.all(jobs); try { await document.fonts.load('700 30px Fredoka'); await document.fonts.load('600 30px Fredoka'); } catch (e) { }
}
const rnd = Math.random, pick = a => a[Math.floor(rnd() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const eOut = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3), eIO = t => { t = clamp(t, 0, 1); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const eBack = t => { t = clamp(t, 0, 1); const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };

/* ---------- state ---------- */
let M = MODES.quick;
const S = { t: 0 };
const SAVE = m => 'goldenyears_v1_' + m;
const PREF = 'goldenyears_v1_pref';
let pref = { mode: 'quick', mute: false };
try { Object.assign(pref, JSON.parse(localStorage.getItem(PREF) || '{}')); } catch (e) { }
const savePref = () => { try { localStorage.setItem(PREF, JSON.stringify(pref)); } catch (e) { } };
function fresh() { return { coins: M.start, gems: 0, lv: Array(10).fill(0), up: [], boostUntil: 0, done: {}, taps: 0 }; }
let G = fresh();
function save() { try { localStorage.setItem(SAVE(M.key), JSON.stringify(G)); } catch (e) { } }
function loadSave() { G = fresh(); try { const d = JSON.parse(localStorage.getItem(SAVE(M.key)) || 'null'); if (d && Array.isArray(d.lv)) Object.assign(G, d); } catch (e) { } }
let D = {};                 // derived from upgrades
function derive() {
  D = { seats: 4, recep: 1, workers: 3, pSpeed: Array(10).fill(1), pInc: Array(10).fill(1), allInc: 1, wWalk: 0, rWalk: 0 };
  if (M.key !== 'orig') return;
  D.seats = +BAL_C.StartSeatCount; D.workers = 1;
  for (const id of G.up) { const u = BAL_U.find(x => x[0] === id); if (!u) continue; const [, type, tg, v] = u, pi = IDS.indexOf(tg);
    if (type === 'ExtraCustomer') D.seats = Math.min(20, D.seats + v); else if (type === 'ExtraWorker') { if (tg === 'Waiter') D.recep += v; else D.workers += v; }
    else if (type === 'PropSpeed') D.pSpeed[pi] *= v; else if (type === 'PropIncome') D.pInc[pi] *= v; else if (type === 'AllPropIncome') D.allInc *= v;
    else if (type === 'WorkerSpeedBonus') { if (tg === 'Waiter') D.rWalk += v; else D.wWalk += v; } }
}
const price = (pi, L) => M.key === 'orig' ? oPrice(pi, L) : qPrice(pi, L);
const boost = () => G.boostUntil > Date.now() ? 2 : 1;
const income = pi => (M.key === 'orig' ? oIncome(pi, G.lv[pi]) * D.pInc[pi] * D.allInc : qIncome(pi, G.lv[pi])) * boost();
const svcTime = pi => M.key === 'orig' ? BAL_P[IDS[pi]][0][4] / D.pSpeed[pi] : 1.3 + pi * 0.14;
const worktops = pi => G.lv[pi] < 1 ? 0 : M.key === 'orig' ? segOf(pi, G.lv[pi])[3] : 2;
const rate = () => G.lv.reduce((a, L, pi) => a + (L > 0 ? income(pi) * worktops(pi) / svcTime(pi) : 0), 0) * 0.5;
const openProps = () => PROPS.map((p, i) => i).filter(i => G.lv[i] > 0);
const nextLocked = () => G.lv.findIndex(l => l === 0);
const stageOf = pi => G.lv[pi] >= M.rich ? 2 : G.lv[pi] > 0 ? 1 : 0;
const gemsAt = (pi, L) => M.key === 'orig' ? (BAL_P[IDS[pi]].find(r => r[0] === L && r[5] > 0) || [0, 0, 0, 0, 0, 0])[5] : (L === M.rich || L === M.maxLv ? 1 : 0);

/* ---------- sound (tiny synth) ---------- */
let AC = null;
function beep(f, d, v = 0.12, type = 'sine', when = 0, f2) {
  if (pref.mute || !AC) return; const t = AC.currentTime + when, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + d + 0.02);
}
let lastCoin = 0;
const SFX = {
  tap: () => beep(740, 0.06, 0.1, 'triangle'), no: () => beep(180, 0.12, 0.1, 'square', 0, 120),
  coin: () => { if (S.t - lastCoin < 0.12) return; lastCoin = S.t; beep(1568, 0.12, 0.07); beep(2093, 0.16, 0.07, 'sine', 0.07); },
  buy: () => [523, 659, 784, 1047].forEach((f, i) => beep(f, 0.18, 0.11, 'triangle', i * 0.06)), up: () => { beep(659, 0.12, 0.1, 'triangle'); beep(880, 0.16, 0.1, 'triangle', 0.06); },
  rich: () => [1047, 1319, 1568, 2093, 2637].forEach((f, i) => beep(f, 0.3, 0.08, 'sine', i * 0.07)),
  fanfare: () => [[523, 659, 784], [587, 740, 880], [659, 784, 1047]].forEach((ch, i) => ch.forEach(f => beep(f, i === 2 ? 0.6 : 0.22, 0.07, 'triangle', i * 0.2))),
};

/* ---------- actors ---------- */
const walk = pts => ({ k: 'walk', pts: pts.map(p => p.slice()), i: 0 });
const sleep = d => ({ k: 'sleep', d }), call = fn => ({ k: 'call', fn }), until = fn => ({ k: 'until', fn }), fade = d => ({ k: 'fade', d });
function mkActor(sp, x, y) { return { sp, x, y, q: [], face: 'f', flip: false, dist: 0, moving: false, alpha: 1, vis: true, bubble: null, bT: 0, born: S.t + rnd() * 9 }; }
function stepActor(a, DT) {
  a.moving = false; let guard = 0;
  while (a.q.length && guard++ < 8) {
    const s = a.q[0];
    if (s.k === 'walk') {
      const p = s.pts[s.i]; if (!p) { a.q.shift(); continue; }
      const dx = p[0] - a.x, dy = p[1] - a.y, d = Math.hypot(dx, dy), st = M.walk * (a.speed || 1) * DT;
      if (d <= st) { a.x = p[0]; a.y = p[1]; s.i++; a.dist += d; if (s.i >= s.pts.length) a.q.shift(); a.moving = true; break; }
      a.x += dx / d * st; a.y += dy / d * st; a.dist += st; a.moving = true;
      a.face = dy >= -0.15 * d ? 'f' : 'b'; a.flip = a.face === 'f' ? dx < 0 : dx > 0; break;
    }
    if (s.k === 'sleep') { s.d -= DT; if (s.d <= 0) { a.q.shift(); continue; } break; }
    if (s.k === 'call') { a.q.shift(); s.fn(a); continue; }
    if (s.k === 'until') { if (s.fn(a)) { a.q.shift(); continue; } break; }
    if (s.k === 'fade') { a.alpha = clamp(a.alpha + s.d * DT / 0.08, 0, 1); if (a.alpha === 0 || a.alpha === 1) { a.vis = a.alpha > 0; a.q.shift(); continue; } break; }
  }
}
function stepMate(m, DT) {
  const L = m.lead; if (L.dead) { m.dead = true; return; }
  m.alpha = L.alpha; let tx, ty;
  if (L.moving) { L.trail.push([L.x, L.y]); while (L.trail.length > 1 && Math.hypot(L.trail[0][0] - L.x, L.trail[0][1] - L.y) > 30) L.trail.shift(); tx = L.trail[0][0]; ty = L.trail[0][1]; }
  else { L.trail.length = 0; tx = L.x + 24; ty = L.y + 14; }
  const dx = tx - m.x, dy = ty - m.y, d = Math.hypot(dx, dy), st = M.walk * 1.12 * DT;
  if (d > 1.2) { if (d <= st) { m.x = tx; m.y = ty; } else { m.x += dx / d * st; m.y += dy / d * st; } m.dist += Math.min(d, st); m.moving = true; m.face = dy >= -0.15 * d ? 'f' : 'b'; m.flip = m.face === 'f' ? dx < 0 : dx > 0; }
  else { m.moving = false; m.face = L.face; m.flip = L.flip; }
}
const setBubble = icon => call(a => { a.bubble = icon; a.bT = S.t; });
function pay(pi, wx, wy, mult = 1) {   // a room stay pays for all its places, so the earning pace stays as in the balance
  const amt = income(pi) * mult; G.coins += amt; const [sx, sy] = w2s(wx, wy);
  S.fx.push({ k: 'float', sx, sy: sy + 10, text: '+' + fmt(amt), t0: S.t });
  for (let i = 0; i < 3; i++) S.fx.push({ k: 'fly', sx: sx + (i - 1) * 16, sy: sy - 30, arc: 0.7, t0: S.t + i * 0.06, dur: 0.55 });
  SFX.coin();
}
function roomFor(pref_, fam) {       // room type with a free place (preferred first), or -1
  const ok = i => PROPS[i].kind === 'spa' ? S.seats[i] < worktops(i) : S.seats[i] < 1 && (fam ? BIG.includes(i) : i === 0);
  const rooms = openProps().filter(i => PROPS[i].kind !== 'svc' && ok(i)); if (!rooms.length) return -1;
  return pref_ !== undefined && rooms.includes(pref_) ? pref_ : pick(rooms);
}
function roomPlan(g, want) {
  g.q.push(setBubble('key'), sleep(0.25), until(a => (a.room = roomFor(want, !!a.mate)) >= 0), call(a => {
    const pi = a.room, P = PROPS[pi], R = P.route, back = R.slice().reverse().slice(1), d = svcTime(pi);
    S.seats[pi]++; S.wait[a.slot] = null; a.slot = -1; a.bubble = null; a.q.push(walk(R));
    if (P.kind === 'spa') {       // the glass door slides open, the guest walks in, the door closes behind
      const inside = [META.door.mid, META.door.base - 34];
      a.q.push(call(() => S.doorHold++), until(() => S.door > 0.9), walk([inside]), fade(-1), call(x => { S.doorHold--; S.busy[pi].push({ t0: S.t, d, g: x }); }), sleep(d),
        call(x => { S.busy[pi] = S.busy[pi].filter(b => b.g !== x); S.seats[pi]--; S.doorHold++; }), until(() => S.door > 0.9), fade(1), call(x => pay(pi, x.x, x.y - 70)),
        walk([R[R.length - 1]]), call(() => S.doorHold--));
    } else {
      a.q.push(fade(-1), call(x => S.busy[pi].push({ t0: S.t, d, g: x })), sleep(d),
        call(x => { S.busy[pi] = S.busy[pi].filter(b => b.g !== x); S.seats[pi]--; pay(pi, META.zones[P.id].cx, META.zones[P.id].cy, worktops(pi)); }), fade(1));
    }
    a.q.push(walk(back), walk([[510, 1245], [510, 1340], [510 + (rnd() - .5) * 60, 1600]]), call(x => x.dead = true));
  }));
}
function spawnGuest() {
  const used = S.wait.filter(Boolean).length; if (used >= D.seats) return;
  const slot = S.wait.findIndex((w, i) => !w && i < WAIT.length); if (slot < 0) return;
  const g = mkActor(pick(GUESTS), 510 + (rnd() - .5) * 30, 1600); g.slot = slot; S.wait[slot] = g;
  const open = openProps(), want = S.newest >= 0 && rnd() < 0.5 ? S.newest : pick(open); g.want = want;
  if (BIG.includes(want) || (want !== 0 && BIG.some(i => G.lv[i] > 0) && rnd() < 0.4)) {   // family: a second guest follows the first
    const m = mkActor(pick(GUESTS.filter(sp => sp !== g.sp)), g.x + 22, g.y + 26); m.lead = g; g.mate = m; g.trail = []; S.guests.push(m); }
  g.q.push(walk(slot < 4 ? [[510, 1340], WAIT[slot]] : [WAIT[slot]]),
    until(a => { if (a.slot < 4) return true; const f = [0, 1, 2, 3].find(i => !S.wait[i]); if (f === undefined || S.wait.some((o, i) => o && i >= 4 && o.born2 < a.born2)) return false; S.wait[a.slot] = null; a.slot = f; S.wait[f] = a; a.q.splice(1, 0, walk([WAIT[f]])); return true; }),
    call(a => { a.face = 'b'; a.flip = false; }), setBubble(PROPS[want].icon), until(() => S.recBusy < D.recep), call(() => S.recBusy++), sleep(M.take), call(() => S.recBusy--));
  g.born2 = S.t;
  if (PROPS[want].kind === 'svc') g.q.push(call(a => S.svcQ.push({ pi: want, g: a })), until(a => a.served), setBubble('heart'), sleep(0.4), call(a => roomPlan(a)));
  else g.q.push(call(a => roomPlan(a, want)));
  S.guests.push(g);
}
function stepStaff() {
  for (const req of S.svcQ.slice()) {
    const P = PROPS[req.pi]; if (S.busy[req.pi].length >= worktops(req.pi)) continue;
    const w = S.staff.find(s => s.role === 'worker' && !s.job); if (!w) continue;
    S.svcQ.splice(S.svcQ.indexOf(req), 1); w.job = req; const d = svcTime(req.pi), dl = DELIVER[S.staff.indexOf(w) % DELIVER.length], n = S.busy[req.pi].length;
    const b = { t0: -1, d, g: w }; S.busy[req.pi].push(b);
    w.q.push(walk([[P.work[0] + n * 16, P.work[1] + n * 9]]), call(a => { a.face = P.wface ? P.wface[0] : 'b'; a.flip = P.wface ? P.wface[1] : P.work[0] < META.zones[P.id].cx; b.t0 = S.t; }), sleep(d),
      call(a => { S.busy[req.pi] = S.busy[req.pi].filter(x => x !== b); a.carry = P.icon; }), walk([dl]), call(a => { a.face = 'f'; a.flip = false; }), sleep(0.25),
      call(a => { a.carry = null; req.g.served = true; pay(req.pi, req.g.x, req.g.y - 50); }), walk([w.home]), call(a => { a.job = null; a.face = 'f'; a.flip = false; }));
  }
}
function syncStaff(instant) {
  const want = [];
  for (let i = 0; i < Math.min(D.recep, RECEP.length); i++) want.push({ id: 'r' + i, sp: 'recep', role: 'recep', home: RECEP[i] });
  const anySvc = PROPS.some((p, i) => p.kind === 'svc' && G.lv[i] > 0);
  if (anySvc) for (let i = 0; i < Math.min(D.workers, HOMES.length); i++) want.push({ id: 'w' + i, sp: STAFF_SP[i % 3], role: 'worker', home: HOMES[i] });
  for (const o of want) if (!S.staff.find(s => s.id === o.id)) {
    const here = instant || o.role === 'recep', a = mkActor(o.sp, here ? o.home[0] : 510, here ? o.home[1] : 1600); Object.assign(a, o);
    if (o.role === 'recep') a.sc = 1.12; else a.speed = 1;
    if (!here) a.q.push(walk([[510, 1245], RW, RA, RB, o.home]), call(x => { x.face = 'f'; x.flip = false; }));
    S.staff.push(a);
  }
}

/* ---------- player actions ---------- */
function zoneFx(pi, kind) {
  const z = META.zones[PROPS[pi].id]; S.zfx[pi] = { t0: S.t };
  for (let i = 0; i < 6; i++) S.fx.push({ k: 'puff', wx: z.cx + (rnd() - .5) * z.w * 0.7, wy: z.cy + (rnd() - .5) * z.h * 0.5, t0: S.t + rnd() * 0.08, dur: 0.32 + rnd() * 0.14, sz: 60 + rnd() * 60 });
  if (kind === 'rich') for (let i = 0; i < 14; i++) S.fx.push({ k: 'star', wx: z.cx + (rnd() - .5) * z.w * 0.8, wy: z.cy + (rnd() - .5) * z.h * 0.7, t0: S.t + 0.1 + rnd() * 0.5, dur: 0.6 + rnd() * 0.3, sz: 10 + rnd() * 16 });
  S.dirty = true;
}
function tapZone(pi, quiet) {       // open or upgrade; returns true if something was bought
  const L = G.lv[pi];
  if (L === 0 && pi !== nextLocked()) { if (!quiet) { S.shake[pi] = S.t; SFX.no(); } return false; }
  if (L >= M.maxLv) return false;
  const c = price(pi, L + 1); if (G.coins < c) { if (!quiet) { S.shake[pi] = S.t; SFX.no(); } return false; }
  const st0 = stageOf(pi); G.coins -= c; G.lv[pi]++; G.taps++; S.pop[pi] = S.t;
  const g = gemsAt(pi, G.lv[pi]); if (g) { G.gems += g; S.gemPop = S.t; }
  if (L === 0) { S.newest = pi; zoneFx(pi, 'open'); syncStaff(false); SFX.buy(); const n = nextLocked(); if (n >= 0) focus(n); }
  else if (stageOf(pi) !== st0) { zoneFx(pi, 'rich'); SFX.rich(); } else SFX.up();
  if (!G.done.complete && G.lv.every(l => l > 0)) { G.done.complete = 1; S.banner = { t0: S.t + 0.9 }; }
  save(); return true;
}
const upName = u => { const [, type, tg, v] = u, P = PROPS[IDS.indexOf(tg)];
  return type === 'ExtraCustomer' ? ['Guest seats +' + v, 'key'] : type === 'ExtraWorker' ? [tg === 'Waiter' ? 'Receptionist +' + v : 'Staff +' + v, 'gift']
    : type === 'PropSpeed' ? [P.name + ' x' + v + ' speed', P.icon] : type === 'PropIncome' ? [P.name + ' income x' + v, P.icon]
      : type === 'WorkerSpeedBonus' ? [(tg === 'Waiter' ? 'Reception' : 'Staff') + ' speed +' + Math.round(v * 100) + '%', 'i_fast'] : ['All income x' + v, 'coin']; };
const nextUps = () => BAL_U.filter(u => !G.up.includes(u[0])).slice(0, 5);
function buyUp(u) { if (G.coins < u[4]) { SFX.no(); return; } G.coins -= u[4]; G.up.push(u[0]); derive(); syncStaff(false); S.upPop = { id: u[0], t0: S.t }; SFX.buy(); save(); }
function setMode(key, fromHome) {
  if (!fromHome) save(); M = MODES[key]; pref.mode = key; savePref(); loadSave(); derive(); resetScene(); }
function resetScene() {
  Object.assign(S, { guests: [], staff: [], wait: Array(WAIT.length).fill(null), svcQ: [], busy: Array.from({ length: 10 }, () => []), seats: Array(10).fill(0), recBusy: 0, door: 0, doorHold: 0, fx: [], zfx: Array(10).fill(null),
    pop: Array(10).fill(-9), shake: Array(10).fill(-9), newest: -1, nextSpawn: S.t + 0.4, dirty: true, modal: null, banner: null, coinPop: -9, gemPop: -9, shown: G.coins, hold: null, upPop: null });
  syncStaff(true);
  cam.z = 1.5; ptrs.clear(); gest = null; { const n = nextLocked(); focus(n >= 0 ? n : 4, true); }
}

/* ---------- drawing ---------- */
const cam = { z: 1.5, x: 360, y: 960, tx: null, ty: null }, ZMIN = 1, ZMAX = 2;
function clampCam() { const hw = W / (2 * cam.z), hh = H / (2 * cam.z); cam.x = clamp(cam.x, hw, W - hw); cam.y = clamp(cam.y, hh, H - hh); }
function setZoom(z, px, py) { z = clamp(z, ZMIN, ZMAX); const bx = (px - W / 2) / cam.z + cam.x, by = (py - H / 2) / cam.z + cam.y; cam.z = z; cam.x = bx - (px - W / 2) / z; cam.y = by - (py - H / 2) / z; clampCam(); }
function focus(pi, snap) { const l = PROPS[pi].label, hw = W / (2 * cam.z), hh = H / (2 * cam.z); cam.tx = clamp(l[0] * SC, hw, W - hw); cam.ty = clamp(cam.z <= 1.55 ? 960 : l[1] * SC + OY + 130, hh, H - hh);
  if (snap) { cam.x = cam.tx; cam.y = cam.ty; cam.tx = cam.ty = null; } }
const w2s = (x, y) => [(x * SC - cam.x) * cam.z + W / 2, (y * SC + OY - cam.y) * cam.z + H / 2];
const BROWN = '#6b3a1c';
function txt(s, x, y, size, fill, opt = {}) {
  ctx.font = `${opt.w || 700} ${size}px Fredoka, sans-serif`; ctx.textAlign = opt.align || 'center'; ctx.textBaseline = 'middle';
  if (opt.stroke) { ctx.lineJoin = 'round'; ctx.lineWidth = opt.sw || size * 0.22; ctx.strokeStyle = opt.stroke; ctx.strokeText(s, x, y); }
  ctx.fillStyle = fill; ctx.fillText(s, x, y);
}
function txtFit(s, x, y, size, maxW, fill, opt = {}) { ctx.font = `${opt.w || 700} ${size}px Fredoka, sans-serif`; const m = ctx.measureText(s).width; txt(s, x, y, m > maxW ? size * maxW / m : size, fill, opt); }
function img(k, x, y, w, h, a) { const i = IMG[k]; if (h === undefined) h = w * i.height / i.width; if (a !== undefined) ctx.globalAlpha = a; ctx.drawImage(i, x, y, w, h); if (a !== undefined) ctx.globalAlpha = 1; }
function imgC(k, cx, cy, w, sc = 1, a) { const i = IMG[k], ww = w * sc, hh = ww * i.height / i.width; img(k, cx - ww / 2, cy - hh / 2, ww, hh, a); }
function panel9(x, y, w, h) {       // panel art: ribbon top and rounded bottom keep their shape, the middle stretches
  const im = IMG.panel, k = w / im.width, st = 168, sb = 64, dt = st * k, db = sb * k;
  ctx.drawImage(im, 0, 0, im.width, st, x, y, w, dt); ctx.drawImage(im, 0, st, im.width, im.height - st - sb, x, y + dt - 1, w, h - dt - db + 2); ctx.drawImage(im, 0, im.height - sb, im.width, sb, x, y + h - db, w, db);
}
let UIB = [];                         // tap targets of the current frame: {x,y,w,h,fn,hold}
const btn = (x, y, w, h, fn, hold, world) => UIB.push({ x, y, w, h, fn, hold, world });   // world = part of the scene: tap on release, drag pans the camera

const layer = document.createElement('canvas'); layer.width = 1024; layer.height = 1536; const lx = layer.getContext('2d');
function bakeWorld() {              // static world: base + settled zone patches (re-baked when a zone changes)
  lx.drawImage(IMG.base, 0, 0);
  PROPS.forEach((p, i) => { const st = stageOf(i), z = META.zones[p.id], f = S.zfx[i], anim = f && S.t - f.t0 < 0.45; const s = anim ? st - 1 : st; if (s > 0) lx.drawImage(IMG[p.id + '_s' + s], z.x, z.y); });
  lx.drawImage(IMG['door_in_s' + Math.max(1, stageOf(9))], META.door.in[0], META.door.in[1]);
  S.dirty = false;
}
function drawDoor() {            // two leaves slide into the frame posts, the gold frame stays on top
  const d = META.door, [x0, y0, x1, y1] = d.in, sl = eIO(S.door) * (d.mid - x0 - 4);
  ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.clip();
  ctx.drawImage(IMG.door_leafL, x0 - sl, y0); ctx.drawImage(IMG.door_leafR, d.mid + sl, y0); ctx.restore();
  ctx.drawImage(IMG.door_frame, d.x, d.y);
}
function drawActor(a) {
  if (a.alpha <= 0) return;
  const walkF = ['a', '', 'b', ''][Math.floor(a.dist / 15) % 4], im = IMG[a.sp + '_' + a.face + (a.moving ? walkF : '')], k = CS * (a.sc || 1), w = im.width * k, h = im.height * k;
  const bob = a.moving ? (walkF ? -2 : 0) : Math.sin((S.t + a.born) * 2.6) * 0.9;
  ctx.globalAlpha = a.alpha * 0.22; ctx.fillStyle = '#3a2410'; ctx.beginPath(); ctx.ellipse(a.x, a.y - 1, 17, 6.5, 0, 0, 7); ctx.fill();
  ctx.globalAlpha = a.alpha; ctx.save(); ctx.translate(a.x, a.y + bob); if (a.flip) ctx.scale(-1, 1);
  ctx.scale(1, a.moving ? 1 : 1 + Math.sin((S.t + a.born) * 2.6) * 0.012); ctx.drawImage(im, -w / 2, -h + 3, w, h); ctx.restore(); ctx.globalAlpha = 1;
}
function drawWorld() {
  if (S.dirty) bakeWorld();
  ctx.setTransform(cam.z, 0, 0, cam.z, W / 2 - cam.x * cam.z, H / 2 - cam.y * cam.z);
  // garden above and below the art: mirrored strips, so the HUD and the tabs sit on foliage
  ctx.save(); ctx.translate(0, OY); ctx.scale(SC, -SC); ctx.drawImage(layer, 0, 0, 1024, 150, 0, 0, 1024, 150); ctx.restore();
  ctx.save(); ctx.translate(0, OY + 1536 * SC * 2); ctx.scale(SC, -SC); ctx.drawImage(layer, 0, 1380, 1024, 156, 0, 1380, 1024, 156); ctx.restore();
  ctx.transform(SC, 0, 0, SC, 0, OY); ctx.drawImage(layer, 0, 0);
  PROPS.forEach((p, i) => {
    const f = S.zfx[i]; if (!f) return; const k = (S.t - f.t0) / 0.45, st = stageOf(i), z = META.zones[p.id];
    if (k >= 1) { S.zfx[i] = null; S.dirty = true; ctx.drawImage(IMG[p.id + '_s' + st], z.x, z.y); return; }
    const sc = 0.9 + 0.1 * eBack(k); ctx.save(); ctx.globalAlpha = eOut(k * 1.6); ctx.translate(z.x + z.w / 2, z.y + z.h); ctx.scale(sc, sc); ctx.drawImage(IMG[p.id + '_s' + st], -z.w / 2, -z.h); ctx.restore();
  });
  const list = [];
  for (const g of S.guests) if (g.alpha > 0) list.push({ y: g.y, a: g });
  for (const s of S.staff) list.push({ y: s.y, a: s });
  for (const o in META.occ) list.push({ y: META.occ[o].base, o });
  list.push({ y: META.door.base, door: true });
  list.sort((p, q) => p.y - q.y);
  for (const it of list) { if (it.a) drawActor(it.a); else if (it.door) drawDoor(); else { const o = META.occ[it.o]; ctx.drawImage(IMG['occ_' + it.o], o.x, o.y); } }
  for (const f of S.fx) {
    const k = (S.t - f.t0) / (f.dur || 1); if (k < 0 || k > 1) continue;
    if (f.k === 'puff') { const s = f.sz * (0.5 + eOut(k) * 0.9); ctx.globalAlpha = (1 - k) * 0.95; ctx.drawImage(IMG.puff, f.wx - s / 2, f.wy - s / 2 - k * 18, s, s * IMG.puff.height / IMG.puff.width); ctx.globalAlpha = 1; }
    if (f.k === 'star') { const s = f.sz * Math.sin(k * Math.PI); ctx.save(); ctx.translate(f.wx, f.wy - k * 20); ctx.rotate(k * 1.5); ctx.fillStyle = '#fff7b0'; ctx.shadowColor = '#ffd84a'; ctx.shadowBlur = 12;
      ctx.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? s * 0.32 : s, a = i * Math.PI / 4; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.fill(); ctx.restore(); }
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}
function bubbleIcon(sx, sy, icon, k) { const sc = eBack(clamp(k / 0.22, 0, 1)), w = 78 * sc; if (sc <= 0) return; img('bubble', sx - w / 2, sy - w * 0.66, w, w * 0.66); imgC(icon, sx, sy - w * 0.39, 40 * sc); }
function layoutLabels() {
  const nl = nextLocked(), items = [];
  PROPS.forEach((p, i) => {
    const [ax, ay] = w2s(...p.label), L = G.lv[i];
    if (ax < -80 || ax > W + 80 || ay < 150 || ay > H - 40) { items.push({ i, off: true }); return; }   // outside the camera view
    if (L === 0 && i !== nl) { items.push({ i, lock: true, x: ax, y: ay }); return; }
    const bw = 166, bh = bw * 0.655, ex = S.busy[i].length ? Math.min(2, S.busy[i].length) * 18 + 8 : 0;
    items.push({ i, x: ax, y: ay, w: bw + 8, top: bh, bot: ex + 4 });
  });
  const B = items.filter(o => !o.lock && !o.off), fit = o => { o.x = clamp(o.x, o.w / 2 + 6, W - o.w / 2 - 6); };
  B.forEach(fit);
  for (let n = 0; n < 8; n++) for (let a = 0; a < B.length; a++) for (let b = a + 1; b < B.length; b++) {
    const p = B[a], q = B[b], ox = (p.w + q.w) / 2 - Math.abs(p.x - q.x), oy = Math.min(p.y + p.bot, q.y + q.bot) - Math.max(p.y - p.top, q.y - q.top);
    if (ox <= 0 || oy <= 0) continue;
    if (ox < oy) { const d = ox / 2 * (p.x <= q.x ? -1 : 1); p.x += d; q.x -= d; } else { const d = oy / 2 * (p.y <= q.y ? -1 : 1); p.y += d; q.y -= d; }
    fit(p); fit(q);
  }
  return items;
}
function drawLabels() {
  for (const g of S.fx) { if (g.k !== 'float') continue; const k = (S.t - g.t0) / 0.9; if (k < 0 || k > 1) continue; ctx.globalAlpha = clamp(3 - k * 3, 0, 1); txt(g.text, g.sx, g.sy - eOut(k) * 46, 38, '#fff6c9', { stroke: '#7a3b06', sw: 9 }); ctx.globalAlpha = 1; }
  for (const o of layoutLabels()) {
    if (o.off) continue;
    const i = o.i, p = PROPS[i], L = G.lv[i], z = META.zones[p.id];
    const zp = w2s(z.x, z.y), zr = [zp[0], zp[1], z.w * SC * cam.z, z.h * SC * cam.z];
    if (o.lock) { imgC('lock', o.x, o.y - 26, 46, 1, 0.92); btn(zr[0], zr[1], zr[2], zr[3], () => tapZone(i), false, true); continue; }
    const sh = clamp(1 - (S.t - S.shake[i]) / 0.3, 0, 1), sx = o.x + Math.sin(S.t * 60) * 7 * sh, sy = o.y;
    const pop = 1 + 0.22 * Math.max(0, 1 - (S.t - S.pop[i]) / 0.3) * Math.sin(clamp((S.t - S.pop[i]) / 0.3, 0, 1) * Math.PI);
    const max = L >= M.maxLv, can = !max && G.coins >= price(i, L + 1), pulse = L === 0 && can ? 1 + 0.06 * Math.sin(S.t * 9) : 1, sc = pop * pulse, bw = 166 * sc, bh = bw * 0.655;
    ctx.save(); ctx.translate(sx, sy); if (L === 0 && can) { ctx.shadowColor = '#ffe45c'; ctx.shadowBlur = 26; }
    img('bubble', -bw / 2, -bh, bw, bh); ctx.shadowBlur = 0; const cy = -bh * 0.585;
    if (L === 0) { imgC(p.icon, -bw * 0.27, cy, 50 * sc); imgC('coin', 0, cy, 28 * sc); txtFit(fmt(price(i, 1)), bw * 0.11, cy + 1, 27 * sc, bw * 0.34, can ? '#1f7a08' : '#8a6a4e', { align: 'left' }); }
    else {
      imgC(p.icon, -bw * 0.27, cy, 52 * sc); txtFit(max ? 'MAX' : 'Lv ' + L, bw * 0.14, cy - 13 * sc, 25 * sc, bw * 0.5, max ? '#c2571a' : BROWN);
      if (max) txtFit('+' + fmt(income(i)), bw * 0.14, cy + 13 * sc, 21 * sc, bw * 0.5, '#1f7a08');
      else { imgC('coin', -bw * 0.02, cy + 14 * sc, 21 * sc); txtFit(fmt(price(i, L + 1)), bw * 0.07, cy + 14 * sc, 21 * sc, bw * 0.38, can ? '#1f7a08' : '#8a6a4e', { align: 'left' }); }
      if (can) imgC('up', bw * 0.44, -bh * 0.93 + Math.sin(S.t * 6 + i) * 2.5, 40 * sc);
    }
    ctx.restore();
    S.busy[i].slice(0, 2).forEach((b, n) => { if (b.t0 < 0) return; const k = clamp((S.t - b.t0) / b.d, 0, 1), w = 96, h = w * 0.14, x = o.x - w / 2, y = sy + 5 + n * (h + 4);
      img('bar_track', x, y, w, h); ctx.save(); ctx.beginPath(); ctx.rect(x, y, w * (0.06 + 0.94 * k), h); ctx.clip(); img('bar_fill', x, y, w, h); ctx.restore(); });
    const act = q => tapZone(i, q); btn(zr[0], zr[1], zr[2], zr[3], act, true, true); if (i === 9) { const dp = w2s(META.door.x, META.door.y); btn(dp[0], dp[1], 119 * SC * cam.z, 120 * SC * cam.z, act, true, true); } btn(o.x - 90, sy - 116, 180, 124, act, true, true);
  }
  for (const a of [...S.guests, ...S.staff]) { if (a.alpha < 0.5) continue; const [sx, sy] = w2s(a.x, a.y - 92); if (a.bubble) bubbleIcon(sx, sy, a.bubble, S.t - a.bT); else if (a.carry) bubbleIcon(sx, sy, a.carry, 1); }
}
const COIN_HUD = [606, 74];
function drawHUD() {
  img('hud_wide', 18, 22, 470, 106); txt('Golden Years Haven', 252, 56, 31, BROWN);
  const n = openProps().length; img('bar_track', 60, 80, 300, 30); ctx.save(); ctx.beginPath(); ctx.rect(60, 80, 300 * Math.max(0.05, n / 10), 30); ctx.clip(); img('bar_fill', 60, 80, 300, 30); ctx.restore(); txt(n + '/10', 418, 95, 27, BROWN);
  const cp = 1 + 0.12 * Math.max(0, 1 - (S.t - S.coinPop) / 0.18);
  img('hud_pill', 560, 22, 300, 106); imgC('coin', COIN_HUD[0], COIN_HUD[1], 64 * cp); txtFit(fmt(S.shown), 744, 62, 40, 190, BROWN);
  const r = rate(); txt('+' + (r < 10 ? r.toFixed(1) : fmt(r)) + '/s' + (boost() > 1 ? '  x2' : ''), 744, 100, 22, '#1f7a08', { w: 600 });
  const gp = 1 + 0.3 * Math.max(0, 1 - (S.t - S.gemPop) / 0.3); img('hud_pill', 876, 22, 188, 106); imgC('gem', 922, 75, 54 * gp); txt(String(G.gems), 1000, 76, 36, BROWN);
  // settings + mode chip
  img('tab_cream', 20, 146, 118, 100); imgC('i_gear', 79, 196, 66); btn(14, 140, 132, 112, () => { S.modal = { k: 'set', t0: S.t }; SFX.tap(); });
  img('hud_pill', 148, 162, 236, 68); imgC(M.key === 'quick' ? 'i_quick' : 'i_orig', 190, 196, 44); txtFit(M.title, 222, 197, 28, 140, BROWN, { align: 'left' });
  // bottom
  if (M.key === 'quick') { img('hud_wide', 190, 1772, 700, 116); imgC('key', 262, 1830, 62); txt(n < 10 ? 'Open all 10 rooms and services' : 'Hotel complete! Max out every room', 574, 1830, 30, BROWN, { w: 600 }); return; }
  const left = G.boostUntil - Date.now(), tabs = [['Hotel', 'ic_std', 'tab_orange', '#fff'], ['Upgrades', 'up', 'tab_cream', BROWN], [left > 0 ? Math.floor(left / 60000) + ':' + String(Math.floor(left / 1000) % 60).padStart(2, '0') : 'x2 Boost', 'coin', 'tab_cream', BROWN]];
  const dot = nextUps().length && G.coins >= nextUps()[0][4];
  tabs.forEach(([name, ic, plate, col], i) => {
    const cx = 180 + i * 360; ctx.save(); ctx.translate(cx, 1830); img(plate, -160, -62, 320, 124); imgC(ic, -92, -2, 76); txt(name, 44, 0, 35, col, i === 0 ? { stroke: '#a8520a', sw: 7 } : {});
    if (i === 1 && dot) { ctx.fillStyle = '#e8322d'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(138, -48, 16 + Math.sin(S.t * 7) * 1.5, 0, 7); ctx.fill(); ctx.stroke(); }
    ctx.restore();
    btn(cx - 160, 1768, 320, 124, () => { SFX.tap(); if (i === 0) S.modal = null; if (i === 1) S.modal = { k: 'up', t0: S.t }; if (i === 2) { G.boostUntil = Math.max(Date.now(), G.boostUntil) + 600000; save(); SFX.up(); } });
  });
}
function modalFrame(title, hh) {
  const m = S.modal, k = eBack((S.t - m.t0) / 0.25), a = clamp((S.t - m.t0) / 0.18, 0, 1);
  UIB = []; btn(0, 0, W, H, () => { }); ctx.fillStyle = `rgba(30,18,6,${0.55 * a})`; ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = a; ctx.save(); ctx.translate(540, 940); ctx.scale(k, k); panel9(-470, -hh / 2, 940, hh); txt(title, 0, -hh / 2 + 96, 50, '#fff', { stroke: '#a8520a', sw: 10 });
  imgC('i_close', 424, -hh / 2 + 190, 92); ctx.restore(); ctx.globalAlpha = 1;
  btn(540 + 366, 940 - hh / 2 + 190 - 58, 116, 116, () => { S.modal = null; SFX.tap(); });
  return a;
}
function drawUpgrades() {
  const a = modalFrame('Upgrades', 1120); ctx.globalAlpha = a; const ups = nextUps();
  txt('Bought ' + G.up.length + ' / ' + BAL_U.length, 540, 668, 30, BROWN, { w: 600 });
  if (!ups.length) txt('All upgrades bought!', 540, 940, 44, '#1f7a08');
  ups.forEach((u, i) => {
    const y = 770 + i * 138, [nm, ic] = upName(u), can = G.coins >= u[4];
    img('hud_wide', 120, y - 60, 840, 120); imgC(ic, 190, y, 74); txtFit(nm, 244, y, 33, 420, BROWN, { align: 'left' });
    if (!can) ctx.filter = 'grayscale(1) opacity(0.6)'; img('btn_green', 706, y - 44, 236, 88); ctx.filter = 'none';
    imgC('coin', 748, y, 40); txtFit(fmt(u[4]), 838, y + 1, 32, 130, '#fff', { stroke: can ? '#2c7a0c' : '#777', sw: 6 });
    btn(700, y - 50, 248, 100, () => buyUp(u));
  });
  ctx.globalAlpha = 1;
}
function drawSettings() {
  const a = modalFrame('Settings', 1240); ctx.globalAlpha = a;
  const big = (x, y, w, on, icon, label, fn) => { img(on ? 'tab_orange' : 'tab_cream', x, y, w, 132); imgC(icon, x + 70, y + 64, 78); txtFit(label, x + 118, y + 66, 36, w - 140, on ? '#fff' : BROWN, on ? { align: 'left', stroke: '#a8520a', sw: 7 } : { align: 'left' }); btn(x, y, w, 132, () => { SFX.tap(); fn(); }); };
  txt('Mode', 540, 640, 34, BROWN);
  big(120, 672, 410, M.key === 'quick', 'i_quick', 'Quick', () => setMode('quick')); big(550, 672, 410, M.key === 'orig', 'i_orig', 'Original', () => setMode('orig'));
  txt(M.key === 'quick' ? 'Playable-ad pace: 5 levels per zone, a few minutes' : 'Full balance W1_L7: 250 levels, 116 upgrades', 540, 842, 28, BROWN, { w: 600 });
  txt('Game speed (test)', 540, 912, 34, BROWN);
  [1, 5, 20].forEach((v, i) => big(120 + i * 286, 946, 268, S.speed === v, 'i_fast', 'x' + v, () => { S.speed = v; }));
  big(120, 1112, 410, false, 'coin', 'More coins', () => { const nl = nextLocked(), need = nl >= 0 ? price(nl, 1) : 0; G.coins = Math.max(G.coins * 10, need * 1.2, 100); save(); });
  big(550, 1112, 410, !pref.mute, 'i_sound', pref.mute ? 'Sound off' : 'Sound on', () => { pref.mute = !pref.mute; savePref(); });
  big(120, 1278, 410, false, 'i_reset', 'Reset', () => { G = fresh(); save(); derive(); resetScene(); });
  big(550, 1278, 410, false, 'i_home', 'Home', () => { save(); S.modal = null; ProtoKit.home(); });
  ctx.globalAlpha = 1;
}
function drawBanner() {
  const b = S.banner; if (!b || S.t < b.t0) return; if (!b.snd) { b.snd = 1; SFX.fanfare(); }
  let a = clamp((S.t - b.t0) / 0.3, 0, 1), k = eBack((S.t - b.t0) / 0.4);
  if (b.claim !== undefined) { const c = (S.t - b.claim - 0.25) / 0.25; if (c >= 1) { S.banner = null; return; } if (c > 0) { a = 1 - c; k = 1 - 0.2 * eIO(c); } }
  UIB = []; btn(0, 0, W, H, () => { }); ctx.fillStyle = `rgba(30,18,6,${0.55 * a})`; ctx.fillRect(0, 0, W, H);
  const op = S.t - b.t0 - 1.1;
  ctx.save(); ctx.globalAlpha = a; ctx.translate(540, 940); ctx.scale(k, k);
  img('panel', -420, -330, 840, 680); txt('Hotel Complete!', 0, -258, 50, '#fff', { stroke: '#a8520a', sw: 10 }); txt('All 10 rooms and services are open', 0, -104, 35, BROWN, { w: 600 });
  if (op >= 0) { const ra = clamp(op / 0.3, 0, 1); ctx.save(); ctx.beginPath(); ctx.rect(-380, -66, 760, 262); ctx.clip(); ctx.translate(0, 56); ctx.rotate(S.t * 0.5); for (let i = 0; i < 12; i++) { ctx.rotate(Math.PI / 6); const g = ctx.createLinearGradient(0, 0, 0, -340); g.addColorStop(0, `rgba(255,214,90,${0.6 * ra})`); g.addColorStop(1, 'rgba(255,214,90,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-46, -340); ctx.lineTo(46, -340); ctx.fill(); } ctx.restore(); }
  const shake = op < 0 ? Math.sin(S.t * 30) * 3 : 0; ctx.save(); ctx.rotate(shake * 0.012); imgC(op >= 0 ? 'chest_open' : 'chest', shake, 56, 230, op >= 0 ? 1 + 0.18 * Math.max(0, 1 - op / 0.3) : 1); ctx.restore();
  txt('Reward: Large Chest  +20', 0, 190, 32, '#c2571a'); imgC('gem', 222, 190, 40);
  const on = op >= 0.3; if (!on) ctx.filter = 'grayscale(1) opacity(0.55)'; img('btn_green', -160, 220, 320, 106); ctx.filter = 'none'; txt('Claim', 0, 273, 42, '#fff', { stroke: on ? '#2c7a0c' : '#777', sw: 8 });
  ctx.restore(); ctx.globalAlpha = 1;
  if (on && b.claim === undefined) btn(380, 1150, 320, 120, () => { b.claim = S.t; G.gems += 20; S.gemPop = S.t; save(); SFX.buy(); for (let i = 0; i < 16; i++) S.fx.push({ k: 'fly', sx: 540 + (rnd() - .5) * 150, sy: 990 + (rnd() - .5) * 80, arc: 0.4 + rnd(), t0: S.t + 0.05 + i * 0.04, dur: 0.6 }); });
}
function drawFx() {
  for (const f of S.fx) { const k = (S.t - f.t0) / (f.dur || 0.9); if (k < 0 || k > 1) continue;
    if (f.k === 'fly') { const e = eIO(k), x = lerp(f.sx, COIN_HUD[0], e), y = lerp(f.sy, COIN_HUD[1], e) - Math.sin(k * Math.PI) * 120 * f.arc; imgC('coin', x, y, 46 * (1 - 0.25 * k)); if (k > 0.93) S.coinPop = S.t; }
    if (f.k === 'ring') { ctx.strokeStyle = `rgba(255,255,255,${0.85 * (1 - k)})`; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(f.sx, f.sy, 14 + k * 48, 0, 7); ctx.stroke(); } }
}
function drawHint() {              // tutorial hand: first purchase and first upgrade only
  if (S.modal || S.banner || G.taps >= 2) return; const pi = G.lv[0] === 0 ? 0 : 0; if (G.coins < price(pi, G.lv[pi] + 1)) return;
  const [x, y] = w2s(...PROPS[pi].label), im = IMG.hand_A, k = 0.5 + 0.5 * Math.sin(S.t * 5), sc = (170 / im.width) * (1 - 0.08 * k);
  ctx.save(); ctx.translate(x + 30, y - 20 + k * 14); ctx.rotate(-0.5); ctx.scale(sc, sc); ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 12; ctx.drawImage(im, -371, -10); ctx.restore();
}
function render() {
  UIB = []; drawWorld(); drawLabels(); drawHUD(); drawHint();
  if (S.modal) (S.modal.k === 'up' ? drawUpgrades : drawSettings)();
  drawBanner(); drawFx();
}

/* ---------- loop ---------- */
function simStep(DT) {
  S.t += DT;
  if (S.t >= S.nextSpawn && openProps().length) { spawnGuest(); const n = openProps().length; S.nextSpawn = S.t + (M.key === 'orig' ? (0.35 + rnd() * 0.45) / (1 + 0.08 * n) + 0.25 : 0.55 + rnd() * 0.5); }
  stepStaff(); for (const g of S.guests) g.lead ? stepMate(g, DT) : stepActor(g, DT);
  for (const s of S.staff) { s.speed = 1 + (s.role === 'recep' ? D.rWalk : D.wWalk); stepActor(s, DT); }
  S.guests = S.guests.filter(g => !g.dead);
  S.door = clamp(S.door + (S.doorHold > 0 ? 1 : -1) * DT / 0.32, 0, 1);
  const d = G.coins - S.shown; S.shown = Math.abs(d) < Math.max(0.5, Math.abs(G.coins) * 1e-4) ? G.coins : S.shown + d * (1 - Math.exp(-DT * 9));
  S.fx = S.fx.filter(f => S.t - f.t0 < (f.dur || 0.9) + 0.6);
  if (S.hold && S.t >= S.hold.next) { if (S.hold.fn() === false) S.hold = null; else { S.hold.n++; S.hold.next = S.t + Math.max(0.05, 0.16 - S.hold.n * 0.012) * S.speed; } }
}
let last = 0, acc = 0, running = false, saveT = 0;
function frame(ts) {
  if (!running) return; const dt = Math.min(0.1, (ts - last) / 1000 || 0); last = ts; acc += dt * S.speed; let n = 0;
  while (acc >= 1 / 60 && n++ < 240) { simStep(1 / 60); acc -= 1 / 60; } if (n >= 240) acc = 0;
  if (cam.tx !== null && !gest) { const k = Math.min(1, dt * 5); cam.x += (cam.tx - cam.x) * k; cam.y += (cam.ty - cam.y) * k; if (Math.hypot(cam.tx - cam.x, cam.ty - cam.y) < 1.5) cam.tx = cam.ty = null; }
  if (gest && gest.b && gest.b.hold && !gest.moved && !gest.fired && ts - gest.t0 > 380) { gest.fired = true; const b = gest.b; if (b.fn()) S.hold = { fn: () => b.fn(true) || false, next: S.t + 0.12 * S.speed, n: 0 }; }
  render(); if (ts - saveT > 5000) { saveT = ts; save(); }
  requestAnimationFrame(frame);
}
function pointer(e) {
  const r = cv.getBoundingClientRect(), sc = Math.min(r.width / W, r.height / H), ox = r.left + (r.width - W * sc) / 2, oy = r.top + (r.height - H * sc) / 2;
  return [(e.clientX - ox) / sc, (e.clientY - oy) / sc];
}
const ptrs = new Map(); let gest = null;
cv.addEventListener('pointerdown', e => {
  e.preventDefault(); if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (er) { } } else if (AC.state === 'suspended') AC.resume();
  const [x, y] = pointer(e); let wb = null;
  if (ptrs.size === 0) for (let i = UIB.length - 1; i >= 0; i--) { const b = UIB[i]; if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
    if (b.world) { wb = b; break; }
    S.fx.push({ k: 'ring', sx: x, sy: y, t0: S.t, dur: 0.4 }); const ok = b.fn();
    if (b.hold && ok) S.hold = { fn: () => b.fn(true) || false, next: S.t + 0.4 * S.speed, n: 0 }; return; } }
  if (S.modal || S.banner) return;
  ptrs.set(e.pointerId, [x, y]); try { cv.setPointerCapture(e.pointerId); } catch (er) { }
  cam.tx = cam.ty = null;
  if (ptrs.size === 1) gest = { x, y, cx: cam.x, cy: cam.y, moved: false, b: wb, t0: performance.now() };
  else if (ptrs.size === 2) { const [p, q] = [...ptrs.values()]; gest = { moved: true, pinch: Math.hypot(p[0] - q[0], p[1] - q[1]) || 1, z: cam.z }; S.hold = null; }
});
cv.addEventListener('pointermove', e => {
  if (!ptrs.has(e.pointerId) || !gest) return; const [x, y] = pointer(e); ptrs.set(e.pointerId, [x, y]);
  if (gest.pinch && ptrs.size >= 2) { const [p, q] = [...ptrs.values()]; setZoom(gest.z * Math.hypot(p[0] - q[0], p[1] - q[1]) / gest.pinch, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); }
  else if (!gest.pinch && !gest.fired) { const dx = x - gest.x, dy = y - gest.y; if (!gest.moved && Math.hypot(dx, dy) > 14) gest.moved = true; if (gest.moved) { cam.x = gest.cx - dx / cam.z; cam.y = gest.cy - dy / cam.z; clampCam(); } }
});
function endPtr(e) {
  if (!ptrs.has(e.pointerId)) return; const [x, y] = ptrs.get(e.pointerId); ptrs.delete(e.pointerId);
  if (ptrs.size === 0) { const g = gest; gest = null; if (g && !g.moved && !g.fired && g.b && e.type === 'pointerup') { S.fx.push({ k: 'ring', sx: x, sy: y, t0: S.t, dur: 0.4 }); g.b.fn(); } }
  else { const q = [...ptrs.values()][0]; gest = { x: q[0], y: q[1], cx: cam.x, cy: cam.y, moved: true }; }
}
cv.addEventListener('pointerup', endPtr); cv.addEventListener('pointercancel', endPtr);
cv.addEventListener('wheel', e => { if (!running || S.modal) return; e.preventDefault(); const [x, y] = pointer(e); cam.tx = cam.ty = null; setZoom(cam.z * Math.exp(-e.deltaY * 0.001), x, y); }, { passive: false });
for (const ev of ['pointerup', 'pointercancel']) cv.addEventListener(ev, () => { S.hold = null; });
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });

/* ---------- boot (ProtoKit: loader, home, ?level=1) ---------- */
const homeEl = document.getElementById('home');
const ready = loadAll();
function startGame(mode) { S.speed = 1; setMode(mode || pref.mode, true); homeEl.classList.remove('on'); return ready.then(() => { if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } }); }
ProtoKit.init({ slug: 'goldenyears', name: 'Golden Years Haven', icon: 'icon.png', iconEmoji: '🏨', accent: '#c9862b', levels: 1,
  startLevel() { return startGame(window.__mode); }, showHome() { running = false; homeEl.classList.add('on'); } });
document.getElementById('homeIcon').appendChild(ProtoKit.iconTile(132));
document.getElementById('bQuick').onclick = () => { window.__mode = 'quick'; ProtoKit.play(1); };
document.getElementById('bOrig').onclick = () => { window.__mode = 'orig'; ProtoKit.play(1); };
window.__game = {
  bounds() { const r = cv.getBoundingClientRect(), p = document.getElementById('phone').getBoundingClientRect(), sc = Math.min(r.width / W, r.height / H), ox = r.left - p.left + (r.width - W * sc) / 2, oy = r.top - p.top + (r.height - H * sc) / 2;
    return { left: ox, top: oy + (OY + 170 * SC) * sc, right: ox + W * sc, bottom: oy + (OY + 1360 * SC) * sc }; },
  load() { return startGame(window.__mode); }, focus, get cam() { return { z: cam.z, x: cam.x, y: cam.y }; },
  label(pi) { const r = cv.getBoundingClientRect(), sc = Math.min(r.width / W, r.height / H), ox = r.left + (r.width - W * sc) / 2, oy = r.top + (r.height - H * sc) / 2, q = w2s(...PROPS[pi].label); return { x: ox + q[0] * sc, y: oy + (q[1] - 50) * sc }; },
  get door() { return { open: S.door, hold: S.doorHold }; },
  parties: () => S.guests.filter(g => !g.lead).map(g => ({ room: g.room, fam: !!g.mate, in: g.alpha === 0 })), get state() { return { mode: M.key, G, S, D }; }, tapZone, setMode,
  bot(on) { clearInterval(window.__bot); if (on) window.__bot = setInterval(() => { for (let i = 0; i < 10; i++) if (tapZone(i, true)) return; if (M.key === 'orig') { const u = nextUps()[0]; if (u && G.coins >= u[4]) buyUp(u); } if (S.banner && S.banner.claim === undefined && S.t > S.banner.t0 + 1.5) S.banner.claim = S.t; }, 120); },
};
