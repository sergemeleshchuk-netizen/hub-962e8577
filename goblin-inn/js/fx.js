/* ============================================================
   FX: coins, particles, floating text, steam, construction dust.
   World-space particles use grid coords; screen-space use px.
   ============================================================ */
window.FX = (function () {
  const parts = []; const coins = []; const texts = []; let coinTarget = { x: 60, y: 40 }; let onCoinArrive = null; let reduced = false;
  try { reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { }
  const rnd = (a, b) => a + Math.random() * (b - a);
  const easeIn = t => t * t * t;

  function setCoinTarget(x, y, cb) { coinTarget = { x, y }; onCoinArrive = cb; }

  /* coins burst from a world point, arc, then fly to the HUD counter */
  function coinBurst(i, j, amount) {
    const n = Math.min(7, 2 + Math.round(Math.log2(amount + 1)));
    for (let k = 0; k < n; k++) coins.push({ i, j, t: -k * 0.06, vx: rnd(-30, 30), vy: rnd(-90, -50), phase: 0, x: 0, y: 0, ox: 0, oy: 0, s: rnd(0.8, 1.1) });
    if (!reduced) texts.push({ i, j, txt: '+' + fmt(amount), t: 0, life: 1.1, color: '#f7c948', size: 13 });
  }
  function fmt(n) { return n >= 1e6 ? (n / 1e6).toFixed(2) + 'M' : n >= 1e4 ? (n / 1e3).toFixed(1) + 'K' : n >= 100 ? Math.round(n) : (Math.round(n * 10) / 10); }
  function burst(i, j, opt = {}) {
    const n = reduced ? 0 : (opt.n || 12);
    for (let k = 0; k < n; k++) {
      const a = rnd(0, Math.PI * 2), sp = rnd(opt.minSp || 20, opt.maxSp || 70);
      parts.push({ kind: opt.kind || 'star', i, j, x: rnd(-6, 6), y: rnd(-6, 6) + (opt.dy || 0), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (opt.up || 40), t: 0, life: rnd(0.45, 0.9), color: opt.color || '#ffd66b', r: rnd(2, 4.5) * (opt.scale || 1), g: opt.gravity != null ? opt.gravity : 120 });
    }
  }
  function dust(i, j, n = 8) { burst(i, j, { kind: 'dust', n, color: 'rgba(230,214,180,0.85)', minSp: 10, maxSp: 35, up: 10, gravity: -10, scale: 1.8 }); }
  function steam(i, j) { if (reduced) return; parts.push({ kind: 'steam', i, j, x: rnd(-14, 14), y: rnd(-6, 0), vx: rnd(-4, 4), vy: rnd(-16, -10), t: 0, life: rnd(1.8, 2.8), r: rnd(5, 9), g: -4 }); }
  function sparkle(i, j, n = 6) { burst(i, j, { kind: 'spark', n, color: '#bff5ea', minSp: 8, maxSp: 30, up: 25, gravity: 10, dy: -20 }); }
  function text(i, j, txt, color = '#fff', size = 12) { texts.push({ i, j, txt, t: 0, life: 1.2, color, size }); }

  function draw(ctx, cam, dt, time) {
    const w2s = (i, j) => { const p = toScreen(i, j); return { x: p.x * cam.s + cam.ox, y: p.y * cam.s + cam.oy }; };
    const s = cam.s;
    // particles
    for (let k = parts.length - 1; k >= 0; k--) {
      const p = parts[k]; p.t += dt; if (p.t > p.life) { parts.splice(k, 1); continue; }
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      const o = w2s(p.i, p.j); const a = 1 - p.t / p.life; const x = o.x + p.x * s, y = o.y + p.y * s;
      ctx.save(); ctx.globalAlpha = p.kind === 'steam' ? a * 0.35 : a;
      if (p.kind === 'star') { ctx.fillStyle = p.color; star(ctx, x, y, p.r * s * (0.6 + a * 0.6), p.t * 6); }
      else { ctx.fillStyle = p.kind === 'steam' ? 'rgba(255,255,255,0.9)' : p.color; ctx.beginPath(); ctx.arc(x, y, p.r * s * (p.kind === 'steam' ? (0.6 + p.t * 0.5) : (0.5 + a * 0.7)), 0, 7); ctx.fill(); }
      ctx.restore();
    }
    // coins
    const im = Assets.img.coins; const cm = ASSET_MANIFEST.coins;
    for (let k = coins.length - 1; k >= 0; k--) {
      const c = coins[k]; c.t += dt; if (c.t < 0) continue;
      let x, y, sc = c.s;
      if (c.phase === 0) {
        // parabolic hop in world space (px offsets)
        c.vy += 260 * dt; c.ox += c.vx * dt; c.oy += c.vy * dt;
        const o = w2s(c.i, c.j); x = o.x + c.ox * s; y = o.y - 20 * s + c.oy * s;
        if (c.t > 0.42 || reduced) { c.phase = 1; c.x = x; c.y = y; c.t = 0; }
      } else {
        const T = reduced ? 0.01 : 0.55; const t = Math.min(1, c.t / T); const e = easeIn(t);
        const mx = (c.x + coinTarget.x) / 2 + 40, my = Math.min(c.y, coinTarget.y) - 60;
        x = (1 - e) * (1 - e) * c.x + 2 * (1 - e) * e * mx + e * e * coinTarget.x; y = (1 - e) * (1 - e) * c.y + 2 * (1 - e) * e * my + e * e * coinTarget.y;
        sc *= (1 - e * 0.55);
        if (t >= 1) { coins.splice(k, 1); onCoinArrive && onCoinArrive(); continue; }
      }
      const sz = 16 * sc * Math.max(0.7, s);
      if (im && cm.w) ctx.drawImage(im, x - sz / 2, y - sz / 2, sz, sz * cm.h / cm.w); else { ctx.fillStyle = '#f2c14e'; ctx.beginPath(); ctx.arc(x, y, sz / 2, 0, 7); ctx.fill(); }
    }
    // floating texts
    ctx.textAlign = 'center';
    for (let k = texts.length - 1; k >= 0; k--) {
      const t = texts[k]; t.t += dt; if (t.t > t.life) { texts.splice(k, 1); continue; }
      const o = w2s(t.i, t.j); const p = t.t / t.life; const y = o.y - (34 + p * 34) * s; const a = p < 0.7 ? 1 : 1 - (p - 0.7) / 0.3; const pop = p < 0.15 ? 0.6 + 0.4 * (p / 0.15) : 1;
      ctx.save(); ctx.globalAlpha = a; ctx.font = `700 ${t.size * Math.max(0.85, s) * pop}px Fredoka, sans-serif`; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(80,50,20,0.55)'; ctx.lineJoin = 'round'; ctx.strokeText(t.txt, o.x, y); ctx.fillStyle = t.color; ctx.fillText(t.txt, o.x, y); ctx.restore();
    }
  }
  function star(ctx, x, y, r, rot) { ctx.beginPath(); for (let k = 0; k < 10; k++) { const rr = k % 2 ? r * 0.45 : r; const a = rot + k * Math.PI / 5; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); }
  return { coinBurst, burst, dust, steam, sparkle, text, draw, setCoinTarget, fmt, reduced: () => reduced };
})();
