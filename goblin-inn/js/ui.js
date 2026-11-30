/* ============================================================
   BUILD D UI — Golden-Hotel skin over the Frogs-Kitchen loop: profile (level / XP),
   coin & gem pills, bubbles above rooms, station cards, bottom tabs
   (Hotel · Services · Upgrades · Statistics), Manage list, booster + perks,
   statistics / hotel chain / uniforms, offline earnings.
   ============================================================ */
window.UI = (function () {
  const $ = s => document.querySelector(s); const S = () => Sim.S; const T = k => STRINGS[S().settings.lang][k] || k; const L = () => S().settings.lang;
  const fmt = FX.fmt; let buyMode = 1; let openGen = null; let sortMode = 'afford'; let coinBounceT = 0; let hintTimer = null; let sheetMode = '';
  const el = {}; const coin = () => `<img class="ci" src="assets/ui_coin.png" alt="">`; const gem = () => `<img class="ci" src="assets/ui_gem.png" alt="">`;
  const star = on => `<i class="star ${on ? 'on' : ''}"></i>`;

  function init() {
    ['coins', 'gems', 'mult', 'sheet', 'sheet-body', 'backdrop', 'hint', 'card', 'prog', 'prog-label', 'badge-manage', 'badge-perks', 'modal', 'lvl', 'xp', 'xp-label', 'pstars', 'hotel-name'].forEach(id => el[id] = $('#' + id)); el.btns = $('#gen-buttons');
    $('#btn-settings').onclick = openSettings; $('#gem-pill').onclick = openPerks; $('#btn-boost-top').onclick = e => { e.stopPropagation(); openPerks(); }; $('#coin-pill').onclick = openRooms;
    const tg = (mode, fn) => () => { if (sheetMode === mode) closeSheet(); else fn(); }; $('#tab-chain').onclick = tg('chain', openChain); $('#tab-rooms').onclick = tg('rooms', openRooms); $('#tab-perks').onclick = tg('perks', openPerks); $('#tab-manage').onclick = tg('manage', openManage);
    el.backdrop.onclick = closeSheet; $('#sheet-close').onclick = closeSheet;
    el.card.querySelector('.card-close').onclick = closeCard;
    buildGenButtons();
    Sim.on('upgrade', () => { refreshAll(); if (openGen) renderCard(openGen); });
    Sim.on('unlock', () => { buildGenButtons(); refreshAll(); closeCard(); toast(T('hint4')); });
    Sim.on('reset', () => { buildGenButtons(); refreshAll(); closeSheet(); closeCard(); });
    Sim.on('location', () => { buildGenButtons(); refreshAll(); closeSheet(); closeCard(); Render.markGroundDirty(); });
    Sim.on('manage', () => { refreshAll(); if (sheetMode === 'manage') renderManage(); });
    Sim.on('hint', step => showHint(step));
    Sim.on('star', d => toast('★ ' + Sim.genDef(d.id).name[L()] + ' +' + CONFIG.gemsPerStar + ' 💎'.replace('💎', '')));
    FX.setCoinTarget(0, 0, () => { coinBounceT = 1; });
    applyLang(); refreshAll(); layoutButtons();
    if (S().hints.step >= 1) hideHint();
    if (S().offline) showOffline();
  }
  function applyLang() { $('#tab-chain span').textContent = T('hotels'); $('#tab-rooms span').textContent = T('rooms'); $('#tab-manage span').textContent = T('manage'); $('#tab-perks span').textContent = T('perksTab'); }

  /* ---------- world buttons (hit areas only; chips above rooms show level) ---------- */
  function buildGenButtons() {
    el.btns.innerHTML = '';
    for (const def of GENERATORS) {
      const hit = document.createElement('div'); hit.className = 'gen-hit'; hit.dataset.id = def.id; hit.onclick = e => { e.stopPropagation(); openCard(def.id); };
      const chip = document.createElement('button'); chip.className = 'gbtn'; chip.dataset.id = def.id; chip.onclick = e => { e.stopPropagation(); openCard(def.id); };
      el.btns.appendChild(hit); el.btns.appendChild(chip);
    }
    refreshGenButtons();
  }
  function refreshGenButtons() {
    const st = S();
    for (const def of GENERATORS) {
      const g = st.gens[def.id]; const b = el.btns.querySelector(`.gbtn[data-id="${def.id}"]`); if (!b) continue;
      if (g.unlocked) { const p = Sim.incPrice(def, g); const ok = st.coins >= p; const sig = (ok ? 'ok' : 'no') + g.lvl; if (b.dataset.sig === sig) continue; b.dataset.sig = sig; b.className = 'gbtn up' + (ok ? '' : ' off'); b.innerHTML = `<img src="assets/${ok ? 'ui_bub_up' : (def.kind === 'cafe' ? 'ui_bub_coffee' : 'ui_bub_bed')}.png" alt=""><span class="lbl">${T('level')} ${g.lvl + 1}</span>`; }
      else { const ok = st.coins >= def.unlockCost; const sig = 'b' + (ok ? 'ok' : 'no'); if (b.dataset.sig === sig) continue; b.dataset.sig = sig; b.className = 'gbtn build' + (ok ? ' ready' : ' off'); b.innerHTML = `<img src="assets/ui_bub_check.png" alt=""><span class="lbl">${T('build')} ${fmt(def.unlockCost)}${coin()}</span>`; }
    }
  }
  function layoutButtons() {
    const cam = Render.cam();
    for (const def of GENERATORS) {
      const r = Layout.rooms[def.id]; const b = el.btns.querySelector(`.gbtn[data-id="${def.id}"]`); const hit = el.btns.querySelector(`.gen-hit[data-id="${def.id}"]`); if (!b) continue;
      const locked = !S().gens[def.id].unlocked; const top = Render.w2s(r.i0 + (locked ? 1.9 : 1.5), r.j0 + (locked ? 1.9 : 1.5)); b.style.left = top.x + 'px'; b.style.top = (top.y - Render.WALL_H * (locked ? 0.45 : 0.75) * cam.s) + 'px';
      const c = Render.w2s(r.i0 + 1.5, r.j0 + 1.5); const a = Render.w2s(r.i0, r.j0 + 1.5), bb = Render.w2s(r.i0 + 3, r.j0 + 1.5); const w = bb.x - a.x;
      hit.style.left = (c.x - w / 2) + 'px'; hit.style.top = (c.y - w * 0.28 - 10) + 'px'; hit.style.width = w + 'px'; hit.style.height = (w * 0.56 + 10) + 'px';
    }
    if (openGen) positionCard(openGen);
  }

  /* ---------- station card (Frogs Kitchen style) ---------- */
  function openCard(id) { openGen = id; S().gens[id].highlight = 1.5; el.card.classList.add('open'); renderCard(id); positionCard(id); }
  function closeCard() { openGen = null; el.card.classList.remove('open'); }
  function positionCard(id) {
    const r = Layout.rooms[id]; const p = Render.w2s(r.i0 + 1.5, r.j0 + 1.5); const { W, H } = Render.size(); const cw = el.card.offsetWidth || 230, ch = el.card.offsetHeight || 150;
    let x = p.x - cw / 2, y = p.y - ch - Render.WALL_H * 0.8 * Render.cam().s; x = Math.max(8, Math.min(W - cw - 8, x)); if (y < 70) y = p.y + 30; if (y + ch > H - 120) y = H - 120 - ch;
    el.card.style.left = x + 'px'; el.card.style.top = y + 'px';
  }
  function renderCard(id) {
    const def = Sim.genDef(id), g = S().gens[id], st = S(); const body = el.card.querySelector('.card-body');
    if (!g.unlocked) {
      body.innerHTML = `<div class="c-title"><b>${def.name[L()]}</b></div><div class="c-row"><span>${fmt(def.basePay)}${coin()} ${T('perGuest')}</span><span>${def.baseTime.toFixed(1)}s</span></div><button class="cbtn ${st.coins >= def.unlockCost ? '' : 'off'}" data-act="build">${T('build')} · ${fmt(def.unlockCost)}${coin()}</button>`;
      body.querySelector('.cbtn').onclick = () => { if (!Sim.unlock(id)) shake(body.querySelector('.cbtn')); }; return;
    }
    const n = buyMode === 'max' ? Sim.maxAffordable(def, g) : buyMode; const price = Sim.incPrice(def, g, Math.max(1, n)); const ok = n > 0 && st.coins >= price;
    const stars = Sim.stars(g); const toStar = CONFIG.starEvery - (g.lvl % CONFIG.starEvery);
    body.innerHTML = `
      <div class="c-title"><span class="c-lv">${T('level')} ${g.lvl + 1}</span><b>${def.name[L()]}</b></div>
      <div class="c-stars">${[0, 1, 2, 3].map(k => star(k < stars)).join('')}<span class="c-next">+${toStar} ${T('toStar')}</span></div>
      <div class="c-row"><span>${coin()} ${fmt(Sim.payout(def, g))} → <b>${fmt(Sim.payout(def, g, g.lvl + Math.max(1, n)))}</b></span><span>⏱ ${Sim.duration(def).toFixed(1)}s</span></div>
      <div class="c-modes"><button data-m="1" class="${buyMode === 1 ? 'on' : ''}">x1</button><button data-m="10" class="${buyMode === 10 ? 'on' : ''}">x10</button><button data-m="max" class="${buyMode === 'max' ? 'on' : ''}">${T('max')}</button></div>
      <button class="cbtn ${ok ? '' : 'off'}" data-act="inc">${n > 1 ? 'x' + n + ' · ' : ''}${fmt(price)}${coin()}</button>`;
    body.querySelectorAll('.c-modes button').forEach(b => b.onclick = () => { buyMode = b.dataset.m === 'max' ? 'max' : +b.dataset.m; renderCard(id); });
    const btn = body.querySelector('.cbtn'); btn.onclick = () => { press(btn); if (!Sim.buyIncome(id, buyMode)) shake(btn); };
  }
  function press(b) { b.classList.remove('pressed'); void b.offsetWidth; b.classList.add('pressed'); }
  function shake(b) { if (!b) return; b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); }

  /* ---------- HUD ---------- */
  let lastCoins = -1, lastGems = -1;
  function refreshHUD() {
    const st = S(); const c = Math.floor(st.coins); if (c !== lastCoins) { el.coins.textContent = fmt(c); lastCoins = c; }
    if (st.gems !== lastGems) { el.gems.textContent = st.gems; lastGems = st.gems; }
    const m = Sim.globalMult(); el.mult.textContent = Math.round(m * 100) + '%'; el.mult.classList.toggle('boost', Sim.boosterActive());
    const pr = Sim.locationProgress(); el.prog.style.width = (pr * 100).toFixed(1) + '%';
    const unlocked = GENERATORS.filter(g => st.gens[g.id].unlocked).length; el['prog-label'].textContent = `${st.location + 1}: ${LOCATIONS[st.location].name[L()]} · ${unlocked}/${GENERATORS.length}`;
    const nm = Sim.nextManage(1)[0]; el['badge-manage'].classList.toggle('show', !!nm && st.coins >= nm.cost);
    const now = Date.now(); const boostReady = now >= st.booster.cd; const perkOk = PERKS.some((p, idx) => !st.perks.includes(p.id) && st.gems >= p.cost && (idx < 3 || st.perks.includes(PERKS[idx - 3].id)));
    el['badge-perks'].classList.toggle('show', boostReady || perkOk);
    const total = GENERATORS.reduce((a, g) => a + (st.gens[g.id].unlocked ? st.gens[g.id].lvl : 0), 0); const lvl = 1 + Math.floor(total / 25) + st.location * 7; const xp = total % 25;
    if (el.lvl.textContent !== String(lvl)) el.lvl.textContent = lvl; el.xp.style.width = (xp / 25 * 100).toFixed(0) + '%'; el['xp-label'].textContent = `${xp} / 25 XP`;
    const stars = Math.min(4, Math.floor(unlocked * 4 / GENERATORS.length)); const starsHtml = [0, 1, 2, 3].map(k => star(k < stars)).join(''); if (el.pstars.innerHTML !== starsHtml) el.pstars.innerHTML = starsHtml;
    el['hotel-name'].textContent = LOCATIONS[st.location].name[L()];
    if (sheetMode === 'perks' && (S().time - (tick.boostT || 0) > 1)) { tick.boostT = S().time; const bc = el['sheet-body'].querySelector('.boost-card'); if (bc) renderBoostCard(bc); }
    if (coinBounceT > 0) { coinBounceT -= 0.08; const sc = 1 + 0.18 * Math.sin(coinBounceT * Math.PI); $('#coin-pill').style.transform = `scale(${sc})`; if (coinBounceT <= 0) $('#coin-pill').style.transform = ''; }
  }
  const mmss = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  function refreshAll() { refreshHUD(); refreshGenButtons(); layoutButtons(); }
  function tick() {
    refreshHUD(); if (Render.camDirty()) layoutButtons();
    if (S().time - (tick.last || 0) > 0.4) { tick.last = S().time; refreshGenButtons(); if (openGen) renderCard(openGen); if (sheetMode === 'rooms') renderRooms(true); if (sheetMode === 'manage') renderManage(true); }
    const r = $('#coin-pill').getBoundingClientRect(); const sr = Stage.rect(); FX.setCoinTarget(r.left - sr.left + 18, r.top - sr.top + r.height / 2, () => { coinBounceT = 1; });
  }

  /* ---------- sheets ---------- */
  function openSheet(mode) { sheetMode = mode; el.sheet.classList.add('open'); el.backdrop.classList.add('open'); closeCard(); document.querySelectorAll('.tab').forEach(t => t.classList.toggle('on', t.dataset.mode === mode)); }
  function closeSheet() { sheetMode = ''; el.sheet.classList.remove('open'); el.backdrop.classList.remove('open'); document.querySelectorAll('.tab').forEach(t => t.classList.remove('on')); }
  const thumb = def => def.kind === 'room' ? ['bed1', 'bed2', 'bed3'][S().gens[def.id].tier - 1] : def.kind === 'cafe' ? 'cafe_counter' : 'iso_hot_spring';

  function openManage() { openSheet('manage'); renderManage(); }
  function renderManage(light) {
    const st = S(); const items = Sim.nextManage(4);
    const summary = `<div class="staff-row"><span><img src="assets/capy_porter.png"> ×${Sim.workerCount()}</span><span><img src="assets/capy_house.png"> ×${Sim.hkCount()}</span><span><img src="assets/sofa2.png"> ×${Sim.seatCount()}</span><span><img src="assets/gob_a.png"> +${Sim.manageCount('guests') + Sim.perkSum('guests')}</span></div>`;
    const rows = items.map(m => `<div class="row"><div class="r-thumb"><img src="assets/${m.icon}.png" alt=""></div><div class="r-info"><div class="r-name">${m.name[L()]}</div><div class="r-meta">${m.desc[L()]}</div></div><button class="ubtn ${st.coins >= m.cost ? '' : 'off'}" data-id="${m.id}"><b>${fmt(m.cost)}${coin()}</b></button></div>`).join('');
    const html = `<h2 class="ov-title">${T('manageTitle')}</h2>${summary}<div class="rows">${rows || `<p class="fine">${T('bought')}</p>`}</div>`;
    if (light && el['sheet-body'].dataset.sig === html) return; el['sheet-body'].dataset.sig = html; el['sheet-body'].innerHTML = html;
    el['sheet-body'].querySelectorAll('.ubtn').forEach(b => b.onclick = () => { press(b); if (!Sim.buyManage(b.dataset.id)) shake(b); });
  }
  function openRooms() { openSheet('rooms'); renderRooms(); }
  function renderRooms(light) {
    const st = S();
    let list = GENERATORS.map(def => { const g = st.gens[def.id]; return { def, g, price: g.unlocked ? Sim.incPrice(def, g) : def.unlockCost, inc: Sim.incomePerSec(def.id), cong: Sim.congestion(def.id), afford: st.coins >= (g.unlocked ? Sim.incPrice(def, g) : def.unlockCost) }; });
    if (sortMode === 'afford') list.sort((a, b) => (b.afford - a.afford) || (a.price - b.price)); if (sortMode === 'cheap') list.sort((a, b) => a.price - b.price); if (sortMode === 'income') list.sort((a, b) => b.inc - a.inc); if (sortMode === 'congest') list.sort((a, b) => b.cong - a.cong);
    const chipNames = { afford: L() === 'ru' ? 'Доступно' : 'Affordable', cheap: L() === 'ru' ? 'Дешевле' : 'Cheapest', income: L() === 'ru' ? 'Доход' : 'Income', congest: L() === 'ru' ? 'Загружено' : 'Congested' };
    const chips = Object.keys(chipNames).map(m => `<button class="chip ${sortMode === m ? 'on' : ''}" data-s="${m}">${chipNames[m]}</button>`).join('');
    const rows = list.map(({ def, g, price, inc, cong, afford }) => `<div class="row ${g.unlocked ? '' : 'locked'} ${cong ? 'amber' : ''}" data-id="${def.id}"><div class="r-thumb"><img src="assets/${thumb(def)}.png" alt=""></div><div class="r-info"><div class="r-name">${def.name[L()]} ${g.unlocked ? `<span class="badge">${T('level')} ${g.lvl + 1}</span>${[0, 1, 2, 3].map(k => star(k < Sim.stars(g))).join('')}` : `<span class="badge gray">${T('locked')}</span>`}</div><div class="r-meta">${g.unlocked ? `+${inc.toFixed(1)}${T('perSec')} · ${Sim.duration(def).toFixed(1)}s · ${g.slots.filter(s => s.state !== 'free').length}/${def.cap}` : `${fmt(def.basePay)}${coin()} ${T('perGuest')}`}</div></div><button class="ubtn small ${afford ? '' : 'off'}" data-id="${def.id}"><span>${g.unlocked ? T('upgrade') : T('build')}</span><b>${fmt(price)}${coin()}</b></button></div>`).join('');
    const html = `<h2 class="ov-title">${T('rooms')}</h2><div class="chips">${chips}</div><div class="rows">${rows}</div>`;
    if (light && el['sheet-body'].dataset.sig === html) return; el['sheet-body'].dataset.sig = html; el['sheet-body'].innerHTML = html;
    el['sheet-body'].querySelectorAll('.chip').forEach(b => b.onclick = () => { sortMode = b.dataset.s; renderRooms(); });
    el['sheet-body'].querySelectorAll('.row .ubtn').forEach(b => b.onclick = e => { e.stopPropagation(); press(b); const id = b.dataset.id; const ok = S().gens[id].unlocked ? Sim.buyIncome(id, 1) : Sim.unlock(id); if (!ok) shake(b); S().gens[id].highlight = 1.2; });
    el['sheet-body'].querySelectorAll('.row').forEach(r => r.onclick = () => { closeSheet(); openCard(r.dataset.id); });
  }
  function openPerks() {
    openSheet('perks'); const st = S();
    const cells = PERKS.map((p, idx) => { const owned = st.perks.includes(p.id); const locked = idx >= 3 && !st.perks.includes(PERKS[idx - 3].id); return `<button class="perk ${owned ? 'owned' : ''} ${locked ? 'locked' : ''}" data-id="${p.id}"><b>${p.name[L()]}</b><span>${p.desc[L()]}</span><em>${owned ? '✓' : locked ? '🔒'.replace('🔒', '•') : p.cost + ' '}${owned || locked ? '' : gem()}</em></button>`; }).join('');
    el['sheet-body'].innerHTML = `<h2 class="ov-title"><img src="assets/ui_bub_up.png" alt="">${T('perksTab')}</h2><div class="boost-card"></div><h2 class="ov-title">${T('perksTitle')} <span class="pill-gem">${st.gems}${gem()}</span></h2><div class="perks">${cells}</div><p class="fine">${L() === 'ru' ? 'Самоцветы дают звёзды станций (каждые 25 уровней) и новые станции.' : 'Gems come from station stars (every 25 levels) and new stations.'}</p>`;
    renderBoostCard(el['sheet-body'].querySelector('.boost-card'));
    el['sheet-body'].querySelectorAll('.perk').forEach(b => b.onclick = () => { if (Sim.buyPerk(b.dataset.id)) openPerks(); else shake(b); });
  }
  function renderBoostCard(bc) {
    const st = S(); const now = Date.now(); const mins = Math.round(CONFIG.booster.duration / 60 * (Sim.perkSum('booster') ? 2 : 1));
    let state = 'ready', lbl = '+' + mins + ' ' + (L() === 'ru' ? 'мин' : 'min'); if (now < st.booster.until) { state = 'active'; lbl = mmss(st.booster.until - now); } else if (now < st.booster.cd) { state = 'cd'; lbl = T('boosterCd') + ' ' + mmss(st.booster.cd - now); }
    const html = `<div class="x2">x2</div><div class="binfo"><b>${L() === 'ru' ? 'Бустер дохода' : 'Income booster'}</b><span>${state === 'active' ? T('boosterOn') + ' · ' + lbl : state === 'cd' ? lbl : (L() === 'ru' ? 'Удвоить доход на ' : 'Double income for ') + mins + (L() === 'ru' ? ' мин' : ' min')}</span></div><button class="ubtn ${state === 'ready' ? '' : 'off'}" id="btn-boost"><b>${state === 'ready' ? (L() === 'ru' ? 'Включить' : 'Start') : lbl}</b></button>`;
    if (bc.dataset.sig !== html) { bc.dataset.sig = html; bc.innerHTML = html; bc.classList.toggle('active', state === 'active'); bc.querySelector('#btn-boost').onclick = () => { if (Sim.startBooster()) { toast(T('boosterOn')); renderBoostCard(bc); } }; }
  }
  function openChain() {
    openSheet('chain'); const st = S();
    const locs = LOCATIONS.map((loc, k) => `<div class="row ${k === st.location ? 'current' : k < st.location ? 'done' : 'locked'}"><div class="r-thumb loc" style="background:${loc.sky}"></div><div class="r-info"><div class="r-name">${k + 1}: ${loc.name[L()]} ${k === st.location ? `<span class="badge">${Math.round(Sim.locationProgress() * 100)}%</span>` : k < st.location ? '<span class="badge">✓</span>' : `<span class="badge gray">${T('locked')}</span>`}</div><div class="r-meta">${L() === 'ru' ? 'Доход' : 'Income'} ×${loc.mult}</div></div></div>`).join('');
    const move = `<button class="ubtn wide ${Sim.canMove() ? '' : 'off'}" id="btn-move"><span>${T('nextHotel')}</span><b>${Sim.canMove() ? '→' : T('needAll')}</b></button><p class="fine">${T('nextHotelDesc')}</p>`;
    const cost = COSTUMES.map(c => { const owned = (st.ownedCostumes || ['none']).includes(c.id); const eq = st.costume === c.id; return `<div class="row"><div class="r-thumb"><img src="assets/capy_porter.png" style="filter:hue-rotate(${c.hue}deg)"></div><div class="r-info"><div class="r-name">${c.name[L()]}</div><div class="r-meta">+${Math.round(c.income * 100)}% ${T('income')}</div></div><button class="ubtn small ${eq ? 'off' : (owned || st.gems >= c.cost) ? '' : 'off'}" data-c="${c.id}"><span>${eq ? T('equipped') : owned ? T('equip') : ''}</span><b>${eq || owned ? '' : c.cost + ' '}${eq || owned ? '' : gem()}</b></button></div>`; }).join('');
    const ru = L() === 'ru'; const inc = Sim.totalIncome();
    const stats = `<div class="stat-grid"><div class="stat"><b>${fmt(st.totalEarned)}</b><span>${ru ? 'всего заработано' : 'total earned'}</span></div><div class="stat"><b>${st.served}</b><span>${T('served')}</span></div><div class="stat"><b>${st.lost}</b><span>${T('lost')}</span></div><div class="stat"><b>${inc.toFixed(1)}</b><span>${ru ? 'монет/сек' : 'coins/sec'}</span></div><div class="stat"><b>${Sim.workerCount() + Sim.hkCount() + 2 + (st.gens.cafe.unlocked ? 1 : 0) + (st.gens.spa.unlocked ? 1 : 0)}</b><span>${ru ? 'персонал' : 'staff'}</span></div><div class="stat"><b>${Math.round(Sim.globalMult() * 100)}%</b><span>${ru ? 'множитель' : 'multiplier'}</span></div></div>`;
    const unlocked = GENERATORS.filter(g => st.gens[g.id].unlocked).length; const lvlSum = GENERATORS.reduce((a, g) => a + st.gens[g.id].lvl, 0);
    const tasks = [[ru ? 'Улучшить номера (10 ур.)' : 'Upgrade the rooms (10 lv.)', lvlSum >= 10], [ru ? 'Обслужить 10 гостей' : 'Serve 10 guests', st.served >= 10], [ru ? 'Заработать 5K монет' : 'Earn 5K coins', st.totalEarned >= 5000], [ru ? 'Открыть кафе' : 'Open the café', st.gens.cafe.unlocked], [ru ? 'Открыть все станции' : 'Unlock all stations', unlocked === GENERATORS.length]];
    const tasksHtml = `<div class="tasks"><h3><img src="assets/ui_paw.png" style="width:18px;height:18px" alt=""> ${ru ? 'Текущие задачи' : 'Current tasks'}</h3>${tasks.map(([n, d]) => `<div class="task ${d ? 'done' : ''}"><i></i>${n}</div>`).join('')}</div>`;
    el['sheet-body'].innerHTML = `<h2 class="ov-title"><img src="assets/ui_star.png" alt="">${T('hotels')}</h2>${stats}${tasksHtml}<h2 class="ov-title">${T('locationsTitle')}</h2><div class="rows">${locs}</div>${move}<h2 class="ov-title" style="margin-top:14px">${T('costumesTitle')}</h2><div class="rows">${cost}</div>`;
    $('#btn-move').onclick = () => { if (Sim.moveToNext()) toast(LOCATIONS[S().location].name[L()] + '!'); };
    el['sheet-body'].querySelectorAll('[data-c]').forEach(b => b.onclick = () => { if (Sim.buyCostume(b.dataset.c)) openChain(); else shake(b); });
  }
  function openSettings() {
    openSheet('settings'); const st = S();
    el['sheet-body'].innerHTML = `<h2 class="ov-title">${T('settings')}</h2>
      <div class="srow"><span>${T('lang')}</span><div class="seg"><button data-l="ru" class="${st.settings.lang === 'ru' ? 'on' : ''}">RU</button><button data-l="en" class="${st.settings.lang === 'en' ? 'on' : ''}">EN</button></div></div>
      <div class="srow"><span>Капибары-гости / capybara guests</span><label class="sw"><input type="checkbox" id="sw-capy" ${st.settings.capyGuests ? 'checked' : ''}><i></i></label></div>
      <div class="srow"><span>${T('dev')}</span><label class="sw"><input type="checkbox" id="sw-dev" ${$('#dev').classList.contains('show') ? 'checked' : ''}><i></i></label></div>
      <div class="srow"><span>${T('served')} / ${T('lost')}</span><b>${st.served} / ${st.lost}</b></div>
      <button class="danger" id="btn-reset">${T('reset')}</button><p class="fine">Goblin Inn · build D · prototype balance</p>`;
    el['sheet-body'].querySelectorAll('.seg button').forEach(b => b.onclick = () => { st.settings.lang = b.dataset.l; Sim.save(); applyLang(); openSettings(); refreshAll(); });
    $('#sw-capy').onchange = e => { st.settings.capyGuests = e.target.checked; Sim.save(); }; $('#sw-dev').onchange = e => $('#dev').classList.toggle('show', e.target.checked);
    $('#btn-reset').onclick = () => { Sim.reset(); closeSheet(); };
  }
  function showOffline() {
    const st = S(); el.modal.innerHTML = `<div class="modal-card"><h2>${T('welcomeBack')}</h2><p>${T('offlineEarned')}</p><div class="big">${fmt(Math.floor(st.offline))}${coin()}</div><button class="ubtn wide" id="btn-collect"><b>${T('collect')}</b></button></div>`; el.modal.classList.add('open');
    $('#btn-collect').onclick = () => { const amt = st.offline; Sim.collectOffline(); el.modal.classList.remove('open'); for (let k = 0; k < 6; k++) setTimeout(() => FX.coinBurst(7.5, 7.5, amt / 6), k * 90); };
  }
  function initDev() {
    const d = $('#dev'); const st = S();
    d.querySelector('[data-d="reset"]').onclick = () => Sim.reset(); d.querySelector('[data-d="coins"]').onclick = () => { st.coins += 5000; st.gems += 50; refreshAll(); };
    d.querySelector('[data-d="unlock"]').onclick = () => { for (const g of GENERATORS) Sim.unlock(g.id, true); }; d.querySelector('[data-d="early"]').onclick = () => Sim.reset('early'); d.querySelector('[data-d="adv"]').onclick = () => Sim.reset('advanced');
    d.querySelectorAll('[data-sp]').forEach(b => b.onclick = () => { st.speed = +b.dataset.sp; d.querySelectorAll('[data-sp]').forEach(x => x.classList.toggle('on', x === b)); });
    d.querySelector('#dev-rate').oninput = e => { st.arrivalMul = +e.target.value; d.querySelector('#dev-rate-v').textContent = 'x' + st.arrivalMul; };
    d.querySelector('#dev-q').onchange = e => { st.settings.showQueues = e.target.checked; }; d.querySelector('#dev-p').onchange = e => { st.settings.showPaths = e.target.checked; }; d.querySelector('#dev-close').onclick = () => d.classList.remove('show');
    let taps = 0, tt = 0; $('#mult').addEventListener('click', () => { const now = Date.now(); if (now - tt > 1200) taps = 0; tt = now; if (++taps >= 5) { d.classList.add('show'); taps = 0; } });
  }
  function showHint(step) { const key = { 0.5: 'hint1', 1: 'hint2', 2: 'hint3', 3: 'hint4' }[step]; if (!key) return; el.hint.textContent = T(key); el.hint.classList.add('show'); clearTimeout(hintTimer); hintTimer = setTimeout(hideHint, step === 0.5 ? 5000 : 6500); if (step === 1) { const b = el.btns.querySelector('.gbtn[data-id="basic"]'); b && b.classList.add('pulse'); } if (step === 2) el.btns.querySelectorAll('.gbtn').forEach(b => b.classList.remove('pulse')); }
  function hideHint() { el.hint.classList.remove('show'); }
  function toast(msg) { el.hint.textContent = msg; el.hint.classList.add('show'); clearTimeout(hintTimer); hintTimer = setTimeout(hideHint, 3000); }
  return { init, initDev, tick, refreshAll, layoutButtons, closeSheet, closeCard, openCard, toast };
})();
