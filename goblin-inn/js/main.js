/* ============================================================
   Bootstrap + game loop. Fixed-step simulation, rAF rendering.
   ============================================================ */
(function () {
  const canvas = document.getElementById('world');
  const loader = document.getElementById('loader'); const bar = document.getElementById('loader-bar');
  let last = 0, acc = 0; const STEP = 1 / 60; let steamT = 0;

  function wireFX() {
    Sim.on('pay', d => { FX.coinBurst(d.i, d.j, d.amount); if (d.tip) FX.text(d.i, d.j - 0.3, STRINGS[Sim.S.settings.lang].tips, '#ffd66b', 13); });
    Sim.on('landed', d => { const def = Sim.genDef(d.id); const sp = Layout.slotPos(def, d.slot); if (def.kind === 'spa') { FX.burst(sp.at[0], sp.at[1], { kind: 'dust', n: 8, color: 'rgba(200,240,255,0.9)', minSp: 20, maxSp: 60, up: 30, gravity: 90 }); } else if (def.kind === 'room') FX.dust(sp.at[0], sp.at[1] + 0.2, 5); });
    Sim.on('upgrade', d => { const r = Layout.rooms[d.id]; FX.burst(r.i0 + 1.5, r.j0 + 1.5, { n: 10, color: '#ffd66b', up: 60, dy: -20 }); FX.text(r.i0 + 1.5, r.j0 + 1.4, '+' + d.n, '#fff', 13); });
    Sim.on('star', d => { const r = Layout.rooms[d.id]; FX.burst(r.i0 + 1.5, r.j0 + 1.5, { n: 22, color: '#ffe08a', up: 90, dy: -30 }); FX.text(r.i0 + 1.5, r.j0 + 1.2, '★', '#ffe08a', 22); });
    Sim.on('unlock', d => { const r = Layout.rooms[d.id]; for (let k = 0; k < 4; k++) setTimeout(() => FX.dust(r.i0 + 0.5 + Math.random() * 2, r.j0 + 0.5 + Math.random() * 2, 10), k * 160); setTimeout(() => FX.burst(r.i0 + 1.5, r.j0 + 1.5, { n: 18, up: 80, dy: -30 }), 700); });
    Sim.on('clean', d => FX.sparkle(d.i, d.j, 7));
    Sim.on('enter', d => { FX.dust(Layout.P.door[0], Layout.P.door[1] + 0.3, 4); });
    Sim.on('checkin', () => { });
    Sim.on('lost', d => FX.text(d.guest.i, d.guest.j, STRINGS[Sim.S.settings.lang].guestLeft, '#ffd0d0', 12));
    Sim.on('served', d => { const def = Sim.genDef(d.id); const sp = Layout.slotPos(def, d.slot); FX.sparkle(sp.at[0], sp.at[1], 5); });
  }

  function sizeStage() {
    const st = document.getElementById('stage'); const vw = window.innerWidth, vh = window.innerHeight;
    if (vw / vh > 0.72) { const h = vh - 24, w = Math.round(h * 9 / 16); st.style.width = w + 'px'; st.style.height = h + 'px'; st.classList.add('framed'); }
    else { st.style.width = vw + 'px'; st.style.height = vh + 'px'; st.classList.remove('framed'); }
  }
  window.Stage = { el: () => document.getElementById('stage'), rect: () => document.getElementById('stage').getBoundingClientRect() };
  function loop(ts) {
    const now = ts / 1000; let dt = Math.min(0.1, now - (last || now)); last = now;
    acc += dt * Sim.S.speed;
    let n = 0; while (acc >= STEP && n < 12) { Sim.step(STEP); acc -= STEP; n++; }
    if (n >= 12) acc = 0;
    // ambient effects
    steamT += dt; if (steamT > 0.18) { steamT = 0; const spa = Sim.S.gens.spa; if (spa && spa.unlocked) { const r = Layout.rooms.spa; FX.steam(r.i0 + 1.75 + (Math.random() - 0.5) * 0.9, r.j0 + 1.45 + (Math.random() - 0.5) * 0.9); } }
    Render.frame(dt * Sim.S.speed);
    UI.tick();
    requestAnimationFrame(loop);
  }

  Assets.load(p => { bar.style.width = (p * 100).toFixed(0) + '%'; }).then(() => {
    sizeStage(); Sim.init(); Render.init(canvas); UI.init(); UI.initDev(); wireFX();
    window.addEventListener('resize', () => { sizeStage(); Render.resize(); UI.layoutButtons(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) Sim.save(); else last = 0; });
    loader.classList.add('hide'); setTimeout(() => loader.remove(), 600);
    requestAnimationFrame(loop);
  });
})();
