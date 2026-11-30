/* ============================================================
   BUILD D simulation — Frogs Kitchen loop adapted to a hotel:
   guests queue at the desk (wish bubble) → receptionist checks in →
   porter escorts to the room → stay → pay → optional café / spa → leave.
   No room free → lounge sofa (seat capacity) → patience → leaves angry.
   Workers: porters, housekeepers, receptionist, chef, spa attendant, manager.
   ============================================================ */
window.Sim = (function () {
  const C = CONFIG, L = Layout;
  const listeners = {}; const on = (ev, fn) => (listeners[ev] = listeners[ev] || []).push(fn); const emit = (ev, d) => (listeners[ev] || []).forEach(f => f(d));
  const rnd = (a, b) => a + Math.random() * (b - a); const pick = a => a[Math.floor(Math.random() * a.length)];
  const S = {
    coins: C.startCoins, gems: 0, totalEarned: 0, time: 0, speed: 1, arrivalMul: 1, nextGuest: 2.5, nextId: 1,
    gens: {}, guests: [], staff: [], manage: [], perks: [], costume: 'none', location: 0,
    booster: { until: 0, cd: 0 }, lastSeen: Date.now(), served: 0, lost: 0, hints: { step: 0 },
    settings: { lang: 'ru', capyGuests: false, showQueues: false, showPaths: false }, offline: null,
    queue: [], reception: { busy: null, t: 0 },
  };
  const genDef = id => GENERATORS.find(g => g.id === id);

  /* ---------- derived economy ---------- */
  const has = (list, id) => list.includes(id);
  const manageCount = k => S.manage.reduce((n, id) => { const m = MANAGE.find(x => x.id === id); return n + (m && m.effect[k] ? m.effect[k] : 0); }, 0);
  const manageHas = (k, v) => S.manage.some(id => { const m = MANAGE.find(x => x.id === id); return m && m.effect[k] === v; });
  const perkSum = k => S.perks.reduce((n, id) => { const p = PERKS.find(x => x.id === id); return n + (p && p.effect[k] ? p.effect[k] : 0); }, 0);
  const boosterActive = () => Date.now() < S.booster.until;
  const costume = () => COSTUMES.find(c => c.id === S.costume) || COSTUMES[0];
  const globalMult = () => LOCATIONS[S.location].mult * (1 + perkSum('income')) * (1 + costume().income) * (boosterActive() ? C.booster.mult : 1);
  const stars = st => Math.floor(st.lvl / C.starEvery);
  const payout = (g, st, lvl = st.lvl) => g.basePay * Math.pow(C.incomeGrowth, lvl) * Math.pow(C.starMult, Math.floor(lvl / C.starEvery)) * (manageHas('price', g.id) ? 3 : 1) * globalMult();
  const duration = (g) => g.baseTime * (manageHas('quick', g.id) ? 0.6 : 1);
  const incPrice = (g, st, n = 1) => { let p = 0; for (let k = 0; k < n; k++) p += g.basePrice * Math.pow(C.priceGrowth, st.lvl + k); return p; };
  const maxAffordable = (g, st) => { let c = S.coins, l = st.lvl, n = 0; while (c >= g.basePrice * Math.pow(C.priceGrowth, l) && n < 1000) { c -= g.basePrice * Math.pow(C.priceGrowth, l); l++; n++; } return n; };
  const workerCount = () => C.baseWorkers + manageCount('workers');
  const hkCount = () => C.baseHousekeepers + manageCount('housekeepers');
  const seatCount = () => Math.min(4, C.baseSeats + manageCount('seats'));
  const queueCount = () => C.baseQueue + 1;
  const workerSpeed = () => C.escortSpeedBase * (1 + C.workerSpeedStep * manageCount('speed')) * (1 + perkSum('speedPct'));
  const guestInterval = () => rnd(C.arrival.min, C.arrival.max) / ((1 + 0.3 * (manageCount('guests') + perkSum('guests'))) * S.arrivalMul);
  const checkInTime = () => C.checkInTime / (1 + 0.5 * manageCount('checkin'));
  const patience = () => C.patience * (1 + perkSum('patience'));
  function incomePerSec(id) { const st = S.gens[id]; const t0 = S.time - C.incomeWindow; let s = 0; for (const e of st.log) if (e[0] >= t0) s += e[1]; return s / C.incomeWindow; }
  const totalIncome = () => Object.keys(S.gens).reduce((a, id) => a + incomePerSec(id), 0);
  // theoretical income (for offline earnings): sum payout/duration per slot × 0.5 utilisation
  const estIncome = () => GENERATORS.reduce((a, g) => { const st = S.gens[g.id]; return st.unlocked ? a + payout(g, st) / (duration(g) + 4) * g.cap * 0.6 : a; }, 0);
  function congestion(id) { const st = S.gens[id]; if (!st.unlocked) return 0; const busy = st.slots.filter(s => s.state !== 'free').length / st.slots.length; return busy > 0.99 && (S.queue.length >= 2 || S.guests.some(g => g.state === 'seated')) ? 1 : 0; }
  const locationProgress = () => GENERATORS.reduce((a, g) => a + Math.min(C.starEvery, S.gens[g.id].unlocked ? S.gens[g.id].lvl : 0), 0) / (GENERATORS.length * C.starEvery);
  const canMove = () => GENERATORS.every(g => S.gens[g.id].unlocked && S.gens[g.id].lvl >= C.starEvery) && S.location < LOCATIONS.length - 1;

  /* ---------- generator state ---------- */
  function initGens() { for (const g of GENERATORS) { S.gens[g.id] = { id: g.id, unlocked: g.unlockCost === 0, lvl: 0, tier: 1, slots: [], log: [], highlight: 0, orders: [] }; refreshSlots(g.id); } }
  function refreshSlots(id) { const st = S.gens[id], g = genDef(id); while (st.slots.length < g.cap) st.slots.push({ state: 'free', guest: null, progress: 0 }); }
  const tierFor = lvl => lvl >= 50 ? 3 : lvl >= 25 ? 2 : 1;

  /* ---------- transactions ---------- */
  function buyIncome(id, n = 1) {
    const g = genDef(id), st = S.gens[id]; if (!st.unlocked) return false;
    if (n === 'max') n = maxAffordable(g, st); if (!n) return false;
    const p = incPrice(g, st, n); if (S.coins < p) return false;
    const s0 = stars(st); S.coins -= p; st.lvl += n; const oldTier = st.tier; st.tier = tierFor(st.lvl);
    if (stars(st) > s0) { S.gems += C.gemsPerStar * (stars(st) - s0); emit('star', { id, stars: stars(st) }); }
    emit('upgrade', { id, n, tierChanged: oldTier !== st.tier }); hint(2); save(); return true;
  }
  function unlock(id, free = false) {
    const g = genDef(id), st = S.gens[id]; if (st.unlocked) return false; if (!free) { if (S.coins < g.unlockCost) return false; S.coins -= g.unlockCost; }
    st.unlocked = true; refreshSlots(id); S.gems += C.gemsPerUnlock; ensureStaff(); emit('unlock', { id }); hint(3); save(); return true;
  }
  function buyManage(id) { const m = MANAGE.find(x => x.id === id); if (!m || has(S.manage, id) || S.coins < m.cost) return false; S.coins -= m.cost; S.manage.push(id); ensureStaff(); emit('manage', { id }); save(); return true; }
  const nextManage = (n = 4) => MANAGE.filter(m => !has(S.manage, m.id)).slice(0, n);
  function buyPerk(id) { const p = PERKS.find(x => x.id === id); const idx = PERKS.indexOf(p); if (!p || has(S.perks, id) || S.gems < p.cost) return false; if (idx >= 3 && !has(S.perks, PERKS[idx - 3].id)) return false; S.gems -= p.cost; S.perks.push(id); emit('perk', { id }); save(); return true; }
  function buyCostume(id) { const c = COSTUMES.find(x => x.id === id); if (!c) return false; if (!S.ownedCostumes) S.ownedCostumes = ['none']; if (!S.ownedCostumes.includes(id)) { if (S.gems < c.cost) return false; S.gems -= c.cost; S.ownedCostumes.push(id); } S.costume = id; save(); emit('costume', { id }); return true; }
  function startBooster() { const now = Date.now(); if (now < S.booster.until || now < S.booster.cd) return false; const dur = C.booster.duration * (perkSum('booster') ? 2 : 1) * 1000; S.booster.until = now + dur; S.booster.cd = now + dur + C.booster.cooldown * 1000; save(); emit('booster'); return true; }
  function moveToNext() { if (!canMove()) return false; S.location++; S.coins = C.startCoins; S.totalEarned = 0; S.manage = []; for (const g of GENERATORS) { const st = S.gens[g.id]; st.unlocked = g.unlockCost === 0; st.lvl = 0; st.tier = 1; st.slots = []; st.log = []; refreshSlots(g.id); } S.guests = []; S.queue = []; S.staff = []; S.reception = { busy: null, t: 0 }; ensureStaff(); emit('location'); save(); return true; }
  function collectOffline() { if (!S.offline) return; S.coins += S.offline; S.totalEarned += S.offline; S.offline = null; save(); }

  /* ---------- characters ---------- */
  function makeChar(kind, sprite, pos, extra) { return Object.assign({ id: S.nextId++, kind, sprite, i: pos[0], j: pos[1], vi: 0, vj: 0, speed: 1.7, path: [], pathIdx: 0, state: 'idle', timer: 0, facing: 1, anim: 'idle', animT: Math.random() * 10, squash: 0, carry: null, walkT: 0, bubble: null }, extra || {}); }
  function ensureStaff() {
    const of = r => S.staff.filter(s => s.role === r);
    if (!of('reception').length) S.staff.push(makeChar('staff', STAFF_SPRITES.reception, L.P.receptionist, { role: 'reception', home: L.P.receptionist, facing: 1 }));
    if (!of('manager').length) S.staff.push(makeChar('staff', STAFF_SPRITES.manager, L.P.managerHome, { role: 'manager', home: L.P.managerHome, speed: 1.1, wanderT: 3 }));
    while (of('porter').length < workerCount()) { const k = of('porter').length; S.staff.push(makeChar('staff', STAFF_SPRITES.porter, L.P.porterHome[k % 3], { role: 'porter', homeIdx: k % 3, home: L.P.porterHome[k % 3], job: null })); }
    while (of('house').length < hkCount()) { const k = of('house').length; S.staff.push(makeChar('staff', STAFF_SPRITES.house, L.P.hkHome[k % 3], { role: 'house', homeIdx: k % 3, home: L.P.hkHome[k % 3], job: null })); }
    for (const g of GENERATORS) {
      if (g.kind === 'cafe' && S.gens[g.id].unlocked && !of('chef').length) S.staff.push(makeChar('staff', STAFF_SPRITES.chef, L.staffPos(g), { role: 'chef', home: L.staffPos(g), gen: g.id, job: null }));
      if (g.kind === 'spa' && S.gens[g.id].unlocked && !of('spa').length) S.staff.push(makeChar('staff', STAFF_SPRITES.spa, L.staffPos(g), { role: 'spa', home: L.staffPos(g), gen: g.id }));
    }
    for (const s of S.staff) if (s.role === 'porter' || s.role === 'house') s.speed = workerSpeed();
  }
  function setPath(ch, toNode, finalPt, fromPt) {
    const from = L.nearestNode(ch.i, ch.j); const nodes = L.findPath(from, toNode).map(n => [L.nodes[n].i, L.nodes[n].j]);
    if (nodes.length > 1 && Math.hypot(nodes[0][0] - ch.i, nodes[0][1] - ch.j) < 0.2) nodes.shift();
    if (finalPt) nodes.push(finalPt); ch.path = nodes; ch.pathIdx = 0; ch.anim = 'walk';
  }
  function moveAlong(ch, dt) {
    if (ch.pathIdx >= ch.path.length) { ch.vi *= 0.6; ch.vj *= 0.6; return true; }
    const t = ch.path[ch.pathIdx]; const dx = t[0] - ch.i, dy = t[1] - ch.j; const d = Math.hypot(dx, dy); const last = ch.pathIdx === ch.path.length - 1;
    if (d < (last ? 0.06 : 0.2)) { ch.pathIdx++; if (ch.pathIdx >= ch.path.length) { ch.i = t[0]; ch.j = t[1]; ch.vi = ch.vj = 0; return true; } return false; }
    const sp = ch.speed * (last ? Math.min(1, 0.35 + d * 1.8) : 1); const k = 1 - Math.exp(-dt * 9);
    ch.vi += (dx / d * sp - ch.vi) * k; ch.vj += (dy / d * sp - ch.vj) * k; return false;
  }
  function separation(dt) {
    const all = S.guests.concat(S.staff).filter(c => c.anim === 'walk');
    for (let a = 0; a < all.length; a++) for (let b = a + 1; b < all.length; b++) { const A = all[a], B = all[b]; if (A.follow === B.id || B.follow === A.id) continue; let dx = B.i - A.i, dy = B.j - A.j; const d = Math.hypot(dx, dy); const R = 0.36; if (d < R && d > 1e-4) { const f = (R - d) / R * 1.4 * dt; dx /= d; dy /= d; A.i -= dx * f; A.j -= dy * f; B.i += dx * f; B.j += dy * f; } }
  }

  /* ---------- queue ---------- */
  function queueSpot(idx) { return L.P.queue[Math.min(idx, L.P.queue.length - 1)]; }
  function reflowQueue() { S.queue.forEach((g, idx) => { if (g.qIdx !== idx) { g.qIdx = idx; if (g.state === 'queue' || g.state === 'toQueue') { g.state = 'toQueue'; setPath(g, L.N.queue[Math.min(idx, 3)]); } } }); }
  function leaveQueue(g) { const k = S.queue.indexOf(g); if (k >= 0) { S.queue.splice(k, 1); reflowQueue(); } }

  /* ---------- guests ---------- */
  function spawnGuest() {
    const skin = S.settings.capyGuests && Math.random() < 0.35 ? pick(GUEST_SKINS.capy) : pick(GUEST_SKINS.goblin);
    const g = makeChar('guest', skin, L.P.spawn, { state: 'arrive', visited: [], carry: skin === 'gob_c' ? null : 'suitcase', speed: rnd(1.5, 1.9), scale: rnd(0.92, 1.06), wait: 0, wish: 'bed', sitSprite: pick(['gob_sit1', 'gob_sit2', 'gob_sit3']) });
    setPath(g, L.N.insideDoor); S.guests.push(g);
  }
  const freeSlot = id => { const st = S.gens[id]; return st.unlocked ? st.slots.findIndex(s => s.state === 'free') : -1; };
  function reserve(g, id) { const s = freeSlot(id); if (s < 0) return false; S.gens[id].slots[s] = { state: 'reserved', guest: g.id, progress: 0 }; g.gen = id; g.slot = s; return true; }
  function chooseRoom() { const avail = GENERATORS.filter(x => x.kind === 'room' && freeSlot(x.id) >= 0); if (!avail.length) return null; const w = avail.map(x => 1 + 0.3 * GENERATORS.indexOf(x)); let r = Math.random() * w.reduce((a, b) => a + b, 0); for (let k = 0; k < avail.length; k++) { r -= w[k]; if (r <= 0) return avail[k].id; } return avail[avail.length - 1].id; }
  function chooseExtra(g) { const opts = GENERATORS.filter(x => (x.kind === 'cafe' || x.kind === 'spa') && !g.visited.includes(x.id) && freeSlot(x.id) >= 0); if (!opts.length || Math.random() > 0.65) return null; return pick(opts).id; }
  function leave(g, angry) { leaveQueue(g); if (g.seat != null) g.seat = null; g.state = 'leaving'; g.carry = 'suitcase'; g.bubble = angry ? 'angry' : null; g.follow = null; setPath(g, L.N.spawn); if (angry) { S.lost++; emit('lost', { guest: g }); } }
  function assignRoom(g, id) { reserve(g, id); g.wish = genDef(id).wish; g.bubble = { icon: id }; g.state = 'toEscort'; setPath(g, L.N.escort); emit('assigned', { guest: g, id }); }
  function toSeat(g) { const used = new Set(S.guests.filter(x => x.seat != null && x !== g).map(x => x.seat)); const free = []; for (let k = 0; k < seatCount(); k++) if (!used.has(k)) free.push(k); if (!free.length) return false; g.seat = pick(free); g.state = 'toSeat'; g.wait = 0; setPath(g, L.N.seats[g.seat], [L.P.seats[g.seat][0], L.P.seats[g.seat][1] + 0.05]); return true; }
  function goService(g) { const def = genDef(g.gen); const sp = L.slotPos(def, g.slot); g.state = 'toRoom'; g.bubble = null; setPath(g, L.N.room[g.gen].entry, sp.approach); g.visited.push(g.gen); }

  function updateGuest(g, dt) {
    g.animT += dt;
    switch (g.state) {
      case 'arrive': if (moveAlong(g, dt)) { if (S.queue.length >= queueCount()) { leave(g, true); break; } S.queue.push(g); g.qIdx = S.queue.length - 1; g.state = 'toQueue'; g.bubble = { icon: 'bed' }; setPath(g, L.N.queue[Math.min(g.qIdx, 3)]); emit('enter', { guest: g }); } break;
      case 'toQueue': if (moveAlong(g, dt)) { g.state = 'queue'; g.anim = 'wait'; g.facing = -1; } g.wait += dt; if (g.wait > patience()) leave(g, true); break;
      case 'queue': g.wait += dt; if (g.wait > patience()) { leave(g, true); } break;
      case 'checkIn': break;   // handled by reception
      case 'toSeat': if (moveAlong(g, dt)) { g.state = 'seated'; g.anim = 'sit'; g.facing = 1; } break;
      case 'seated': { g.wait += dt; const id = chooseRoom(); if (id) { g.seat = null; assignRoom(g, id); } else if (g.wait > patience() * 1.6) leave(g, true); } break;
      case 'toEscort': if (moveAlong(g, dt)) { g.state = 'waitPorter'; g.anim = 'wait'; g.facing = 1; } break;
      case 'waitPorter': g.wait += dt; break;    // porter picks it up
      case 'escorted': { const p = S.staff.find(s => s.id === g.follow); g.escT = (g.escT || 0) + dt; const nearDoor = Math.hypot(g.i - L.rooms[g.gen].door[0], g.j - L.rooms[g.gen].door[1]) < 1.3; if (!p || p.job !== g.id || g.escT > 40) { goService(g); g.follow = null; break; } moveAlong(g, dt); if ((p.state === 'escortDone' && (g.pathIdx >= g.path.length || nearDoor))) { g.follow = null; const def = genDef(g.gen); const sp = L.slotPos(def, g.slot); g.state = 'toRoom'; setPath(g, L.N.room[g.gen].entry, sp.approach); g.visited.push(g.gen); } } break;
      case 'toRoom': if (moveAlong(g, dt)) { const def = genDef(g.gen); const sp = L.slotPos(def, g.slot); g.state = 'land'; g.timer = 0.42; g.landFrom = [g.i, g.j]; g.landTo = sp.at; g.anim = 'jump'; g.carry = null; emit('land', { guest: g, id: g.gen }); } break;
      case 'land': { g.timer -= dt; const t = 1 - Math.max(0, g.timer) / 0.42; g.i = g.landFrom[0] + (g.landTo[0] - g.landFrom[0]) * t; g.j = g.landFrom[1] + (g.landTo[1] - g.landFrom[1]) * t; g.jumpH = Math.sin(t * Math.PI) * 0.9;
        if (g.timer <= 0) { g.jumpH = 0; const st = S.gens[g.gen], def = genDef(g.gen); st.slots[g.slot].state = 'busy'; g.state = 'service'; g.anim = def.kind === 'room' ? 'sleep' : def.kind === 'spa' ? 'soak' : 'sit'; g.timer = duration(def); g.total = g.timer; if (def.kind === 'cafe') { g.state = 'ordering'; g.bubble = { icon: 'food' }; st.orders.push({ guest: g.id, slot: g.slot }); } emit('landed', { guest: g, id: g.gen, slot: g.slot }); } } break;
      case 'ordering': break;   // chef delivers → 'service'
      case 'service': { g.timer -= dt; const st = S.gens[g.gen]; const sl = st.slots[g.slot]; sl.progress = 1 - g.timer / g.total;
        if (g.timer <= 0) { const def = genDef(g.gen); let amt = payout(def, st); const tip = Math.random() < perkSum('tip'); if (tip) amt *= 2; S.coins += amt; S.totalEarned += amt; S.served++; st.log.push([S.time, amt]); if (st.log.length > 400) st.log.shift();
          sl.state = def.kind === 'room' ? 'dirty' : 'free'; sl.guest = null; sl.progress = 0; sl.dirtyAt = S.time; emit('pay', { id: g.gen, slot: g.slot, amount: amt, i: g.i, j: g.j, guest: g, tip }); hint(1);
          g.state = 'leaveBed'; g.timer = 0.35; g.anim = 'happy'; const sp = L.slotPos(def, g.slot); g.landFrom = [g.i, g.j]; g.landTo = sp.approach; } } break;
      case 'leaveBed': { g.timer -= dt; const t = 1 - Math.max(0, g.timer) / 0.35; g.i = g.landFrom[0] + (g.landTo[0] - g.landFrom[0]) * t; g.j = g.landFrom[1] + (g.landTo[1] - g.landFrom[1]) * t; g.jumpH = Math.sin(t * Math.PI) * 0.7;
        if (g.timer <= 0) { g.jumpH = 0; const ex = chooseExtra(g); if (ex && reserve(g, ex)) { g.gen = ex; g.bubble = { icon: genDef(ex).wish }; goService(g); } else leave(g, false); } } break;
      case 'leaving': if (moveAlong(g, dt)) g.dead = true; break;
    }
  }

  /* ---------- reception ---------- */
  function updateReception(dt) {
    const R = S.reception;
    if (R.busy) { const g = S.guests.find(x => x.id === R.busy); if (!g || g.state !== 'checkIn') { R.busy = null; return; } R.t -= dt; if (R.t <= 0) { R.busy = null; leaveQueue(g); const id = chooseRoom(); if (id) assignRoom(g, id); else if (!toSeat(g)) { leave(g, true); } } return; }
    const head = S.queue[0]; if (head && head.state === 'queue') { head.state = 'checkIn'; R.busy = head.id; R.t = checkInTime(); emit('checkin', { guest: head }); }
  }

  /* ---------- staff ---------- */
  function updateStaff(s, dt) {
    s.animT += dt;
    if (s.role === 'reception') { s.anim = S.reception.busy ? 'work' : 'idle'; return; }
    if (s.role === 'manager') { if (s.state === 'idle') { s.wanderT -= dt; if (s.wanderT <= 0) { s.state = 'walk'; setPath(s, L.N.spine[Math.floor(rnd(0, L.KMAX + 1))]); } } else if (moveAlong(s, dt)) { s.state = 'idle'; s.anim = 'idle'; s.wanderT = rnd(2.5, 6); } return; }
    if (s.role === 'porter') {
      if (!s.job) {
        const g = S.guests.find(x => x.state === 'waitPorter' && !x.porter);
        if (g) { g.porter = s.id; s.job = g.id; s.state = 'toGuest'; s.carry = 'suitcase'; setPath(s, L.N.escort, [g.i + 0.35, g.j + 0.2]); }
        else if (s.state !== 'home' && s.state !== 'toHome') { s.state = 'toHome'; setPath(s, L.N.porter[s.homeIdx]); }
      }
      if (s.state === 'toGuest' && moveAlong(s, dt)) { const g = S.guests.find(x => x.id === s.job); if (!g) { s.job = null; s.state = 'idle'; return; } s.state = 'escorting'; g.state = 'escorted'; g.follow = s.id; g.carry = null; g.speed = s.speed * 0.98; setPath(s, L.N.room[g.gen].door); setPath(g, L.N.room[g.gen].door, [L.rooms[g.gen].door[0] + (L.rooms[g.gen].side === 'L' ? -0.3 : 0), L.rooms[g.gen].door[1] + (L.rooms[g.gen].side === 'L' ? 0 : -0.3)]); g.path.unshift([s.i - 0.1, s.j - 0.1]); }
      else if (s.state === 'escorting' && moveAlong(s, dt)) { s.state = 'escortDone'; s.anim = 'happy'; s.timer = 0.6; }
      else if (s.state === 'escortDone') { s.timer -= dt; const g = S.guests.find(x => x.id === s.job); if (s.timer <= 0 && (!g || g.state !== 'escorted' || s.timer < -4)) { s.job = null; s.carry = null; s.state = 'toHome'; setPath(s, L.N.porter[s.homeIdx]); } }
      else if (s.state === 'toHome' && moveAlong(s, dt)) { s.state = 'home'; s.anim = 'idle'; s.facing = -1; }
      return;
    }
    if (s.role === 'house') {
      if (!s.job) {
        let best = null, bd = Infinity;
        for (const g of GENERATORS) { const st = S.gens[g.id]; st.slots.forEach((sl, k) => { if (sl.state === 'dirty') { const p = L.slotPos(g, k).approach; const d = Math.hypot(p[0] - s.i, p[1] - s.j) * 0.3 + (S.time - (sl.dirtyAt || 0)) * -1; if (d < bd) { bd = d; best = { id: g.id, slot: k }; } } }); }   // oldest dirty bed first (distance is a tie-breaker) — no room starves
        if (best) { S.gens[best.id].slots[best.slot].state = 'cleaning'; s.job = best; s.state = 'toJob'; s.carry = 'towels'; setPath(s, L.N.room[best.id].entry, L.slotPos(genDef(best.id), best.slot).approach); }
        else if (s.state !== 'home' && s.state !== 'toHome') { s.state = 'toHome'; setPath(s, L.N.hk[s.homeIdx]); }
      }
      if (s.state === 'toJob' && moveAlong(s, dt)) { s.state = 'clean'; s.timer = C.cleanTime; s.anim = 'work'; s.facing = L.rooms[s.job.id].side === 'L' ? -1 : 1; }
      else if (s.state === 'clean') { s.timer -= dt; const sl = S.gens[s.job.id].slots[s.job.slot]; sl.progress = 1 - s.timer / C.cleanTime; if (s.timer <= 0) { sl.state = 'free'; sl.progress = 0; emit('clean', { id: s.job.id, slot: s.job.slot, i: s.i, j: s.j }); s.job = null; s.carry = null; s.anim = 'idle'; s.state = 'idle'; } }
      else if (s.state === 'toHome' && moveAlong(s, dt)) { s.state = 'home'; s.anim = 'idle'; s.facing = 1; }
      return;
    }
    if (s.role === 'chef') {
      const st = S.gens[s.gen]; const def = genDef(s.gen);
      if (!s.job) { const o = st.orders.shift(); if (o) { s.job = o; s.state = 'cook'; s.timer = C.cookTime * (manageHas('quick', 'cafe') ? 0.6 : 1); s.anim = 'work'; } else if (s.state !== 'home' && s.state !== 'toHome') { s.state = 'toHome'; setPath(s, L.nearestNode(s.home[0], s.home[1]), s.home); } }
      if (s.state === 'cook') { s.timer -= dt; const g = S.guests.find(x => x.id === s.job.guest); if (!g || g.state !== 'ordering') { s.job = null; s.state = 'idle'; return; } if (s.timer <= 0) { s.state = 'deliver'; s.carry = 'tray'; setPath(s, L.nearestNode(s.home[0], s.home[1]), L.cafeDeliver(def, s.job.slot)); } }
      else if (s.state === 'deliver' && moveAlong(s, dt)) { const g = S.guests.find(x => x.id === s.job.guest); if (g && g.state === 'ordering') { g.state = 'service'; g.bubble = null; g.timer = C.eatTime; g.total = g.timer; emit('served', { id: s.gen, slot: s.job.slot }); } s.carry = null; s.job = null; s.state = 'toHome'; setPath(s, L.nearestNode(s.home[0], s.home[1]), s.home); }
      else if (s.state === 'toHome' && moveAlong(s, dt)) { s.state = 'home'; s.anim = 'idle'; s.facing = 1; }
      return;
    }
    if (s.role === 'spa') { const st = S.gens[s.gen]; s.anim = st.slots.some(sl => sl.state === 'busy') ? 'work' : 'idle'; }
  }

  function hint(step) { if (S.hints.step < step) { S.hints.step = step; emit('hint', step); } }

  /* ---------- main step ---------- */
  function step(dt) {
    S.time += dt; S.nextGuest -= dt;
    if (S.nextGuest <= 0) { if (S.queue.length < queueCount() + 2) spawnGuest(); S.nextGuest = guestInterval(); }
    for (const g of S.guests) updateGuest(g, dt);
    updateReception(dt);
    for (const s of S.staff) updateStaff(s, dt);
    separation(dt);
    for (const c of S.guests.concat(S.staff)) if (c.anim === 'walk') { c.i += c.vi * dt; c.j += c.vj * dt; if (Math.abs(c.vi - c.vj) > 0.05) c.facing = (c.vi - c.vj) > 0 ? 1 : -1; c.walkT += dt * Math.hypot(c.vi, c.vj); }
    S.guests = S.guests.filter(g => !g.dead);
    S.saveAcc = (S.saveAcc || 0) + dt; if (S.saveAcc > 6) { S.saveAcc = 0; save(); }
    if (S.hints.step === 0 && S.time > 0.5) hint(0.5);
  }

  /* ---------- persistence ---------- */
  function save() {
    S.lastSeen = Date.now();
    try { localStorage.setItem(C.saveKey, JSON.stringify({ coins: S.coins, gems: S.gems, totalEarned: S.totalEarned, served: S.served, lost: S.lost, hints: S.hints, settings: S.settings, manage: S.manage, perks: S.perks, costume: S.costume, ownedCostumes: S.ownedCostumes || ['none'], location: S.location, booster: S.booster, lastSeen: S.lastSeen, gens: Object.fromEntries(Object.entries(S.gens).map(([k, v]) => [k, { unlocked: v.unlocked, lvl: v.lvl }])) })); } catch (e) { }
  }
  function load() {
    try {
      const raw = localStorage.getItem(C.saveKey); if (!raw) return false; const d = JSON.parse(raw);
      Object.assign(S, { coins: d.coins, gems: d.gems || 0, totalEarned: d.totalEarned || 0, served: d.served || 0, lost: d.lost || 0, hints: d.hints || { step: 0 }, manage: d.manage || [], perks: d.perks || [], costume: d.costume || 'none', ownedCostumes: d.ownedCostumes || ['none'], location: d.location || 0, booster: d.booster || { until: 0, cd: 0 } });
      Object.assign(S.settings, d.settings || {});
      for (const id in d.gens) if (S.gens[id]) { Object.assign(S.gens[id], d.gens[id]); S.gens[id].tier = tierFor(S.gens[id].lvl); S.gens[id].slots = []; refreshSlots(id); }
      const away = (Date.now() - (d.lastSeen || Date.now())) / 1000;
      if (away > 60) { const earned = estIncome() * Math.min(away, C.offlineCap) * C.offlineRate * (1 + perkSum('offline')); if (earned >= 1) S.offline = earned; }
      return true;
    } catch (e) { return false; }
  }
  function reset(preset) {
    Object.assign(S, { coins: C.startCoins, gems: 0, totalEarned: 0, served: 0, lost: 0, time: 0, guests: [], staff: [], queue: [], reception: { busy: null, t: 0 }, hints: { step: 0 }, nextGuest: 2, manage: [], perks: [], costume: 'none', ownedCostumes: ['none'], location: 0, booster: { until: 0, cd: 0 }, offline: null });
    initGens();
    if (preset === 'advanced') { S.coins = 50000; S.gems = 120; S.totalEarned = 200000; S.manage = MANAGE.slice(0, 7).map(m => m.id); for (const g of GENERATORS) { const st = S.gens[g.id]; st.unlocked = true; st.lvl = [52, 40, 30, 26, 18, 12, 5][GENERATORS.indexOf(g)]; st.tier = tierFor(st.lvl); refreshSlots(g.id); } S.hints.step = 4; }
    ensureStaff(); save(); emit('reset');
  }
  function init() { initGens(); if (!load()) save(); ensureStaff(); }

  return { S, on, emit, init, step, reset, save, genDef, incPrice, payout, duration, stars, maxAffordable, incomePerSec, totalIncome, estIncome, congestion, buyIncome, unlock, buyManage, nextManage, buyPerk, buyCostume, startBooster, boosterActive, moveToNext, canMove, locationProgress, collectOffline, workerCount, hkCount, seatCount, queueCount, globalMult, costume, perkSum, manageCount, manageHas, ensureStaff, tierFor, freeSlot };
})();
