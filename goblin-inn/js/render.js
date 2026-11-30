/* ============================================================
   BUILD D renderer: "box" isometric hotel, Golden-Hotel style.
   - tile-based painter's algorithm (cell by cell; walls before contents; a wall
     sorts in front of anything behind its line, so nothing clips through walls)
   - walls = front-view modules sheared onto the iso edges, with a drawn top face
     (thickness) so the building reads as solid 3D; room fronts carry tall doors
   - swinging door leaves (affine-mapped, rotate about a vertical hinge)
   - characters: idle/walk sprite pairs + squash & stretch, sit/sleep poses
   - procedural floors, AO strips, soft shadows, pinch-zoom + drag camera
   ============================================================ */
window.Render = (function () {
  const { TW, TH } = ISO; const L = Layout; const S = () => Sim.S;
  const PAL = { cream: '#F6E7C9', honey: '#C89A69', chestnut: '#876047', sage: '#91AC70', forest: '#537C5D', peach: '#E5A178', mint: '#86BFB4', gold: '#EDBD57' };
  const WALL_H = TW * 1.62, PART_H = TW * 1.22, DOOR_H = TW * 1.5, LOW_H = TW * 0.5, ENTR_H = TW * 1.9;   // wall heights in world px (scaled by cam.s): exterior back walls / partitions facing the camera / door pieces / garden walls / entrance
  let canvas, ctx, W = 390, H = 844, dpr = 1, cam = { s: 1, ox: 0, oy: 0, fit: 1 }, ground = null, groundDirty = true, camDirty = true;
  let viewTop = 96, viewBottom = 128, time = 0;
  const bedSquash = {}, genAnim = {}, buildAnim = {};
  const easeOutBack = t => { const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
  const easeOutElastic = t => t === 0 ? 0 : t === 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (2 * Math.PI / 3)) + 1;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------- doors (opened by proximity) ---------- */
  const doors = [];
  function buildDoors() {
    doors.length = 0;
    for (const id in L.rooms) {
      const r = L.rooms[id];
      if (r.open) { doors.push({ id, wall: 'j', line: 3, seg: [r.j0 + 1, r.j0 + 2], center: [3, r.j0 + 1.5], open: 0, perp: [-1, 0], sprite: null, leaf: null, gap: true, h: LOW_H }); continue; }
      if (r.side === 'L') doors.push({ id, wall: 'i', line: 3, seg: [r.i0 + 1, r.i0 + 3], center: [r.i0 + 2, 3], open: 0, perp: [0, -1], sprite: 'w_arch', leaf: 'leaf', h: DOOR_H });
      else doors.push({ id, wall: 'j', line: 3, seg: [r.j0 + 1, r.j0 + 3], center: [3, r.j0 + 2], open: 0, perp: [-1, 0], sprite: 'w_arch', leaf: 'leaf', h: DOOR_H });
    }
    doors.push({ id: 'entrance', wall: 'j', line: 12, seg: [9, 12], center: [12, 10.5], open: 0, perp: [-1, 0], sprite: 'w_entrance', leaf: 'leaf2', double: true, h: ENTR_H });
  }

  function init(c) {
    canvas = c; ctx = c.getContext('2d'); buildDoors(); buildWalls(); buildHeads(); resize(); initGestures();
    Sim.on('landed', d => { bedSquash[d.id + ':' + d.slot] = 1; });
    Sim.on('upgrade', d => { genAnim[d.id] = { t: 0, kind: d.kind }; });
    Sim.on('unlock', d => { buildAnim[d.id] = 0; groundDirty = true; });
    Sim.on('reset', () => { groundDirty = true; });
  }
  function resize() {
    dpr = Math.min(3, window.devicePixelRatio || 1); const st = document.getElementById('stage'); W = st.clientWidth || window.innerWidth; H = st.clientHeight || window.innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    fitCamera(); groundDirty = true;
  }
  function worldBounds() {
    const pts = [[-0.6, -0.4], [12.6, -0.4], [-1.0, 14.6], [12.4, 16.2], [16.4, 12.8], [14.6, 3.6]];
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const [i, j] of pts) { const p = toScreen(i, j); minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y); }
    return { minX: minX - 10, maxX: maxX + 10, minY: minY - WALL_H * 0.9, maxY: maxY + 10 };
  }
  function fitCamera() {
    const b = worldBounds(); const availW = W - 6, availH = H - viewTop - viewBottom;
    const s = Math.min(availW / (b.maxX - b.minX), availH / (b.maxY - b.minY), 1.6);
    cam.fit = s;
    // default view: a bit closer than "fit", centred on the building (the garden edges are reachable by panning)
    const bw = toScreen(12, 0).x - toScreen(0, 12).x; cam.s = Math.min(s * 2.6, Math.max(s, (availW + 4) / bw));
    const c = toScreen(6.4, 6.4); cam.ox = W / 2 - c.x * cam.s; cam.oy = viewTop + availH * 0.5 - c.y * cam.s; camDirty = true;
  }
  const w2s = (i, j) => { const p = toScreen(i, j); return { x: p.x * cam.s + cam.ox, y: p.y * cam.s + cam.oy }; };

  /* ---------- gestures ---------- */
  function initGestures() {
    const ptrs = new Map(); let last = null, pinch0 = null;
    const clampCam = () => { const b = worldBounds(); cam.s = clamp(cam.s, cam.fit, cam.fit * 2.6);
      const cx = W / 2, cy = (viewTop + H - viewBottom) / 2; const wx = (b.minX + b.maxX) / 2, wy = (b.minY + b.maxY) / 2; const hw = (b.maxX - b.minX) / 2 * cam.s, hh = (b.maxY - b.minY) / 2 * cam.s;
      cam.ox = clamp(cam.ox, cx - wx * cam.s - Math.max(0, hw - W / 2 + 10), cx - wx * cam.s + Math.max(0, hw - W / 2 + 10));
      cam.oy = clamp(cam.oy, cy - wy * cam.s - Math.max(0, hh - (H - viewTop - viewBottom) / 2), cy - wy * cam.s + Math.max(0, hh - (H - viewTop - viewBottom) / 2)); camDirty = true; groundDirty = true; };
    const zoomAt = (f, x, y) => { const rc = canvas.getBoundingClientRect(); x -= rc.left; y -= rc.top; const ns = clamp(cam.s * f, cam.fit, cam.fit * 2.6); const k = ns / cam.s; cam.ox = x - (x - cam.ox) * k; cam.oy = y - (y - cam.oy) * k; cam.s = ns; clampCam(); };
    canvas.addEventListener('pointerdown', e => { ptrs.set(e.pointerId, [e.clientX, e.clientY]); last = [e.clientX, e.clientY]; pinch0 = null; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', e => {
      if (!ptrs.has(e.pointerId)) return; ptrs.set(e.pointerId, [e.clientX, e.clientY]);
      if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; if (pinch0) zoomAt(d / pinch0, mx, my); pinch0 = d; }
      else if (last) { cam.ox += e.clientX - last[0]; cam.oy += e.clientY - last[1]; last = [e.clientX, e.clientY]; clampCam(); }
    });
    const up = e => { ptrs.delete(e.pointerId); last = null; pinch0 = null; }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('wheel', e => { e.preventDefault(); zoomAt(e.deltaY < 0 ? 1.1 : 0.9, e.clientX, e.clientY); }, { passive: false });
    canvas.addEventListener('dblclick', () => { fitCamera(); groundDirty = true; });
  }

  /* ---------- ground ---------- */
  function diamond(c, ci, cj, size) {
    const a = w2s(ci - size / 2, cj - size / 2), b = w2s(ci + size / 2, cj - size / 2), d = w2s(ci + size / 2, cj + size / 2), e = w2s(ci - size / 2, cj + size / 2);
    c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.lineTo(d.x, d.y); c.lineTo(e.x, e.y); c.closePath();
  }
  let seed = 7; const srand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  function floorCell(c, i, j, type, accent) {
    const s = cam.s; seed = (i * 73 + j * 151 + 11) % 2147483647 || 3;
    if (type === 'lobby') { const t = 0.95 + srand() * 0.05; c.fillStyle = `rgb(${Math.round(238 * t)},${Math.round(214 * t)},${Math.round(178 * t)})`; diamond(c, i + 0.5, j + 0.5, 1); c.fill(); c.strokeStyle = 'rgba(150,105,70,0.25)'; c.lineWidth = 1.3 * s; c.stroke(); diamond(c, i + 0.5, j + 0.5, 0.8); c.strokeStyle = 'rgba(255,255,255,0.3)'; c.lineWidth = 1 * s; c.stroke(); return; }
    if (type === 'path') { c.fillStyle = '#dcc7a2'; diamond(c, i + 0.5, j + 0.5, 1); c.fill(); c.fillStyle = '#eadcb9'; diamond(c, i + 0.5, j + 0.5, 0.72); c.fill(); c.strokeStyle = 'rgba(120,90,60,0.25)'; c.lineWidth = 1 * s; c.stroke(); return; }
    if (type === 'spa') { c.fillStyle = '#d3dbd0'; diamond(c, i + 0.5, j + 0.5, 1); c.fill(); c.strokeStyle = 'rgba(90,120,110,0.3)'; c.lineWidth = 1.2 * s; c.stroke(); for (let k = 0; k < 2; k++) { diamond(c, i + 0.25 + k * 0.5, j + 0.25 + (k ? 0 : 0.5), 0.42); c.fillStyle = 'rgba(255,255,255,0.2)'; c.fill(); } return; }
    const base = type === 'cafe' ? [226, 176, 112] : [216, 162, 104]; const t = 0.96 + srand() * 0.07;
    c.fillStyle = `rgb(${Math.round(base[0] * t)},${Math.round(base[1] * t)},${Math.round(base[2] * t)})`; diamond(c, i + 0.5, j + 0.5, 1); c.fill();
    if (accent) { c.save(); c.globalAlpha = 0.14; c.fillStyle = accent; diamond(c, i + 0.5, j + 0.5, 1); c.fill(); c.restore(); }
    c.save(); diamond(c, i + 0.5, j + 0.5, 1); c.clip(); c.strokeStyle = 'rgba(120,70,30,0.28)'; c.lineWidth = 1 * s;
    for (let k = 1; k < 4; k++) { const a = w2s(i, j + k / 4), b = w2s(i + 1, j + k / 4); c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); }
    c.strokeStyle = 'rgba(255,230,190,0.35)'; for (let k = 0; k < 4; k++) { const off = srand(); const a = w2s(i + off * 0.5, j + k / 4 + 0.02), b = w2s(i + off * 0.5 + 0.5, j + k / 4 + 0.02); c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); }
    c.restore(); c.strokeStyle = 'rgba(120,70,30,0.35)'; c.lineWidth = 1.2 * s; diamond(c, i + 0.5, j + 0.5, 1); c.stroke();
  }
  function buildGround() {
    if (!ground) ground = document.createElement('canvas');
    ground.width = canvas.width; ground.height = canvas.height; const c = ground.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#a3c07e'); g.addColorStop(0.5, '#95b574'); g.addColorStop(1, '#7fa367'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    const rg = c.createRadialGradient(W * 0.45, H * 0.3, 20, W * 0.45, H * 0.3, H * 0.9); rg.addColorStop(0, 'rgba(255,240,200,0.28)'); rg.addColorStop(1, 'rgba(255,240,200,0)'); c.fillStyle = rg; c.fillRect(0, 0, W, H);
    seed = 11;
    for (let k = 0; k < 40; k++) { const x = srand() * W, y = srand() * H, r = 18 + srand() * 46; const pg = c.createRadialGradient(x, y, 0, x, y, r); pg.addColorStop(0, 'rgba(70,120,70,0.16)'); pg.addColorStop(1, 'rgba(70,120,70,0)'); c.fillStyle = pg; c.fillRect(x - r, y - r, 2 * r, 2 * r); }
    for (let k = 0; k < 36; k++) { const x = srand() * W, y = srand() * H, r = 12 + srand() * 30; const pg = c.createRadialGradient(x, y, 0, x, y, r); pg.addColorStop(0, 'rgba(230,240,170,0.22)'); pg.addColorStop(1, 'rgba(230,240,170,0)'); c.fillStyle = pg; c.fillRect(x - r, y - r, 2 * r, 2 * r); }
    c.lineCap = 'round'; c.lineWidth = 1.6 * cam.s;
    for (let k = 0; k < 320; k++) { const x = srand() * W, y = srand() * H; c.strokeStyle = srand() < 0.5 ? 'rgba(90,150,80,0.5)' : 'rgba(170,205,120,0.5)'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (srand() - 0.5) * 6, y - 5 - srand() * 5); c.stroke(); }
    for (let k = 0; k < 60; k++) { const x = srand() * W, y = srand() * H; c.fillStyle = ['#f7d9e3', '#fff3c4', '#ffffff', '#f4b6c2'][k % 4]; c.beginPath(); c.arc(x, y, 1.6 * cam.s, 0, 7); c.fill(); }
    // soft drop shadow of the whole building on the grass
    { const p = [w2s(0, 0), w2s(12, 0), w2s(12.6, 12.6), w2s(0, 12)]; c.save(); c.filter = `blur(${10 * cam.s}px)`; c.fillStyle = 'rgba(40,60,30,0.28)'; c.beginPath(); c.moveTo(p[0].x, p[0].y + 6 * cam.s); for (const q of p.slice(1)) c.lineTo(q.x, q.y + 8 * cam.s); c.closePath(); c.fill(); c.restore(); }
    const cells = [...L.cells.entries()].map(([k, v]) => { const [i, j] = k.split(',').map(Number); return { i, j, v }; }).sort((a, b) => (a.i + a.j) - (b.i + b.j));
    for (const { i, j, v } of cells) {
      let accent = null, type = v.type;
      if (v.room) { const st = S().gens[v.room]; const def = Sim.genDef(v.room); if (!st.unlocked) { c.save(); c.globalAlpha = 0.5; floorCell(c, i, j, 'lobby', null); c.restore(); continue; } accent = def.accent; }
      floorCell(c, i, j, type === 'room' ? 'room' : type, accent);
    }
    { const lp = w2s(7.5, 7.5); const lg = c.createRadialGradient(lp.x, lp.y, 0, lp.x, lp.y, 170 * cam.s); lg.addColorStop(0, 'rgba(255,236,190,0.28)'); lg.addColorStop(1, 'rgba(255,236,190,0)'); c.fillStyle = lg; c.fillRect(0, 0, W, H); }
    for (const e of wallEdges) if (!e.low) { const d = e.type === 'i' ? [0, 1] : [1, 0]; aoStrip(c, e.from, e.to, d, 0.45, e.exterior ? 0.22 : 0.15); }
    for (const def of GENERATORS) {
      const st = S().gens[def.id]; if (st.unlocked) continue; const r = L.rooms[def.id];
      c.save(); c.setLineDash([5 * cam.s, 4 * cam.s]); c.lineWidth = 2 * cam.s; c.strokeStyle = 'rgba(135,96,71,0.7)'; diamond(c, r.i0 + 1.5, r.j0 + 1.5, 2.6); c.fillStyle = 'rgba(246,231,201,0.25)'; c.fill(); c.stroke(); c.restore();
    }
    groundDirty = false;
  }

  /* ---------- sprite primitives ---------- */
  function drawSprite(sprite, i, j, opt = {}) {
    const m = ASSET_MANIFEST[sprite]; const im = opt.image || Assets.img[sprite]; if (!im || !m || !m.w) return;
    const base = ASSET_SCALE_BASE * TW * cam.s * (m.s || 1) * (opt.s || 1);
    const p = w2s(i, j); const sx = base * (opt.scaleX || 1) * (opt.flip ? -1 : 1), sy = base * (opt.scaleY || 1);
    ctx.save(); ctx.translate(p.x + (opt.dx || 0), p.y + (opt.dy || 0)); if (opt.rot) ctx.rotate(opt.rot); ctx.scale(sx, sy);
    if (opt.alpha != null) ctx.globalAlpha = opt.alpha; if (opt.filter) ctx.filter = opt.filter;
    const ax = opt.ax != null ? opt.ax : m.anchor[0], ay = opt.ay != null ? opt.ay : m.anchor[1]; ctx.drawImage(im, -ax, -ay); ctx.restore();
  }
  function shadow(i, j, rx, ry, a = 0.18) {
    const p = w2s(i, j); const R = rx * cam.s * 1.35; ctx.save(); ctx.translate(p.x, p.y); ctx.scale(1, ry / rx);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R); g.addColorStop(0, `rgba(60,40,20,${a * 1.1})`); g.addColorStop(0.55, `rgba(60,40,20,${a * 0.6})`); g.addColorStop(1, 'rgba(60,40,20,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.fill(); ctx.restore();
  }
  function aoStrip(c, from, to, dir, depth = 0.45, alpha = 0.22) {
    const n = 6; for (let k = 0; k < n; k++) { const t0 = depth * k / n, t1 = depth * (k + 1) / n; const a = alpha * (1 - k / n) * (1 - k / n);
      const p0 = w2s(from[0] + dir[0] * t0, from[1] + dir[1] * t0), p1 = w2s(to[0] + dir[0] * t0, to[1] + dir[1] * t0), p2 = w2s(to[0] + dir[0] * t1, to[1] + dir[1] * t1), p3 = w2s(from[0] + dir[0] * t1, from[1] + dir[1] * t1);
      c.fillStyle = `rgba(70,45,25,${a})`; c.beginPath(); c.moveTo(p0.x, p0.y); c.lineTo(p1.x, p1.y); c.lineTo(p2.x, p2.y); c.lineTo(p3.x, p3.y); c.closePath(); c.fill(); }
  }

  /* wall module mapped onto an iso edge. A = screen-left end, B = screen-right end (world coords). heightPx in screen px. */
  function wallTransform(sprite, A, B, opt = {}) {
    const m = ASSET_MANIFEST[sprite]; const a = w2s(A[0], A[1]), b = w2s(B[0], B[1]);
    const sx = (b.x - a.x) / m.w; const sy = opt.heightPx / m.h; const k = (b.y - a.y) / (b.x - a.x);
    return { sx, sy, k, e: a.x, f: a.y - m.h * sy, m, a, b };
  }
  function drawWall(sprite, A, B, opt = {}) {
    const im = Assets.img[sprite]; const T = wallTransform(sprite, A, B, opt); if (!im || !T.m.w) return;
    ctx.save();
    if (opt.clipX) { ctx.beginPath(); ctx.rect(opt.clipX[0], -1e4, opt.clipX[1] - opt.clipX[0], 2e4); ctx.clip(); }
    ctx.setTransform(dpr * T.sx, dpr * T.k * T.sx, 0, dpr * T.sy, dpr * T.e, dpr * T.f);
    if (opt.alpha != null) ctx.globalAlpha = opt.alpha;
    if (opt.mirror) { ctx.translate(T.m.w, 0); ctx.scale(-1, 1); }
    ctx.drawImage(im, 0, 0); ctx.restore();
    // side shading: j-walls (facing screen-left) a touch darker, i-walls lit
    if (opt.shade) { ctx.save(); if (opt.clipX) { ctx.beginPath(); ctx.rect(opt.clipX[0], -1e4, opt.clipX[1] - opt.clipX[0], 2e4); ctx.clip(); } ctx.fillStyle = opt.shade; ctx.beginPath(); ctx.moveTo(T.a.x, T.a.y); ctx.lineTo(T.b.x, T.b.y); ctx.lineTo(T.b.x, T.b.y - opt.heightPx); ctx.lineTo(T.a.x, T.a.y - opt.heightPx); ctx.closePath(); ctx.fill(); ctx.restore(); }
  }
  /* top face (thickness) of a wall unit: a thin parallelogram above the wall, offset to the back */
  function drawWallTop(e, hPx) {
    const t = 0.16; const back = e.type === 'i' ? [0, -t] : [-t, 0];
    const A = w2s(e.from[0], e.from[1]), B = w2s(e.to[0], e.to[1]), A2 = w2s(e.from[0] + back[0], e.from[1] + back[1]), B2 = w2s(e.to[0] + back[0], e.to[1] + back[1]);
    ctx.save(); ctx.fillStyle = e.low ? '#ead9bd' : '#f7ebd3'; ctx.strokeStyle = 'rgba(120,85,55,0.35)'; ctx.lineWidth = 1 * cam.s;
    ctx.beginPath(); ctx.moveTo(A.x, A.y - hPx); ctx.lineTo(B.x, B.y - hPx); ctx.lineTo(B2.x, B2.y - hPx); ctx.lineTo(A2.x, A2.y - hPx); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  }
  /* door leaf: rotates about a vertical hinge. hinge/far are world points, hPx = leaf height in screen px. half: 0/1 = left/right half of a double-leaf image */
  function drawLeaf(sprite, hinge, far, hPx, flip, half) {
    const im = Assets.img[sprite]; const m = ASSET_MANIFEST[sprite]; if (!im || !m.w) return;
    const a = w2s(hinge[0], hinge[1]), b = w2s(far[0], far[1]); const srcW = half == null ? m.w : m.w / 2, srcX = half ? m.w / 2 : 0;
    const ax = (b.x - a.x) / srcW, bx = (b.y - a.y) / srcW, d = hPx / m.h;
    ctx.save(); ctx.setTransform(dpr * ax, dpr * bx, 0, dpr * d, dpr * a.x, dpr * (a.y - hPx));
    if (flip) { ctx.translate(srcW, 0); ctx.scale(-1, 1); }
    ctx.drawImage(im, srcX, 0, srcW, m.h, 0, 0, srcW, m.h); ctx.restore();
  }
  function drawDoorPiece(door, e, hPx) {
    const wall = door.wall, line = door.line, [a0, a1] = door.seg;
    let A, B, mirror = false;
    if (wall === 'i') { A = [a0, line]; B = [a1, line]; } else { A = [line, a1]; B = [line, a0]; }
    const T = wallTransform(door.sprite, A, B, { heightPx: hPx });
    const x0 = w2s(e.from[0], e.from[1]).x, x1 = w2s(e.to[0], e.to[1]).x; const clipX = [Math.min(x0, x1), Math.max(x0, x1)];
    const segIndex = wall === 'i' ? e.u - a0 : a1 - 1 - e.u;
    const m = ASSET_MANIFEST[door.sprite]; const op = m.opening;
    const frac = x => mirror ? 1 - x / m.w : x / m.w;
    const along = wall === 'i' ? [1, 0] : [0, -1];
    const P = f => [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f];
    const f0 = frac(op.x0), f1 = frac(op.x1); const lo = Math.min(f0, f1), hi = Math.max(f0, f1);
    const leafH = (m.h - op.top) * T.sy; const theta = door.open * 1.45; const perp = door.perp; const len = a1 - a0;
    const hingeSeg = Math.min(len - 1, Math.floor(lo * len));
    if (door.leaf && segIndex === hingeSeg) {
      const wFull = (hi - lo) * Math.hypot(B[0] - A[0], B[1] - A[1]);
      if (door.double) {
        const wHalf = wFull / 2; const hL = P(lo), hR = P(hi);
        const farL = [hL[0] + (along[0] * Math.cos(theta) + perp[0] * Math.sin(theta)) * wHalf, hL[1] + (along[1] * Math.cos(theta) + perp[1] * Math.sin(theta)) * wHalf];
        const farR = [hR[0] + (-along[0] * Math.cos(theta) + perp[0] * Math.sin(theta)) * wHalf, hR[1] + (-along[1] * Math.cos(theta) + perp[1] * Math.sin(theta)) * wHalf];
        drawLeaf(door.leaf, hL, farL, leafH, false, 0); drawLeaf(door.leaf, farR, hR, leafH, false, 1);
      } else {
        const hL = P(lo); const far = [hL[0] + (along[0] * Math.cos(theta) + perp[0] * Math.sin(theta)) * wFull, hL[1] + (along[1] * Math.cos(theta) + perp[1] * Math.sin(theta)) * wFull];
        drawLeaf(door.leaf, hL, far, leafH, false);
      }
    }
    drawWall(door.sprite, A, B, { mirror, heightPx: hPx, clipX, shade: e.type === 'j' ? 'rgba(80,50,30,0.10)' : null });
  }

  /* ---------- static wall edges ---------- */
  const wallEdges = [];
  function buildWalls() {
    wallEdges.length = 0;
    const regionOf = (i, j) => { const c = L.cells.get(L.key(i, j)); if (!c || c.type === 'path') return null; return c.room || c.type; };
    const addUnit = (type, line, u, sprite, pieceA, pieceB, opt = {}) => {
      const from = type === 'i' ? [u, line] : [line, u], to = type === 'i' ? [u + 1, line] : [line, u + 1];
      wallEdges.push(Object.assign({ type, line, u, from, to, sprite, pieceA, pieceB, h: WALL_H }, opt));
    };
    const doorOnEdge = (type, line, u) => doors.find(d => d.wall === type && d.line === line && u >= d.seg[0] && u < d.seg[1]);
    const deco = ['w_window', 'w_pictures', 'w_painting', 'w_window', 'w_painting', 'w_pictures', 'w_window'];
    for (const [k, v] of L.cells) {
      if (v.type === 'path') continue; const [i, j] = k.split(',').map(Number); const me = regionOf(i, j);
      // back edges of this cell
      for (const [type, line, u, ni, nj] of [['j', i, j, i - 1, j], ['i', j, i, i, j - 1]]) {
        const nb = regionOf(ni, nj); if (nb === me) continue;
        const d = doorOnEdge(type, line, u);
        if (d && d.gap) continue;                                   // open front: no wall in the gap cell
        if (d) { addUnit(type, line, u, d.sprite, d.seg[0], d.seg[1], { door: d, h: d.h }); continue; }
        const openRoom = (L.rooms[nb] && L.rooms[nb].open && me === 'lobby') || (L.rooms[me] && L.rooms[me].open && nb === 'lobby');
        if (openRoom) { const a0 = Math.floor(u / 3) * 3; addUnit(type, line, u, 'w_low', a0, a0 + 3, { low: true, h: LOW_H }); continue; }   // counter-height wall around the open front
        if (nb == null) {   // exterior back wall
          const r = L.rooms[me]; const a0 = type === 'i' ? r.i0 : r.j0; const n = GENERATORS.findIndex(g => g.id === me);
          if (type === 'i') { if (u < a0 + 2) addUnit(type, line, u, deco[n % deco.length], a0, a0 + 2, { exterior: true }); else addUnit(type, line, u, 'w_plain', a0 + 2, a0 + 3, { exterior: true }); }
          else { if (u >= a0 + 1) addUnit(type, line, u, deco[(n + 1) % deco.length], a0 + 1, a0 + 3, { exterior: true }); else addUnit(type, line, u, 'w_plain', a0, a0 + 1, { exterior: true }); }
          continue;
        }
        // partition (room ↔ room or room ↔ lobby outside the door piece): lower than the exterior so the rooms stay readable
        addUnit(type, line, u, 'w_plain', u, u + 1, { h: PART_H });
      }
      // front edges: low garden walls on the facade (lobby + exterior sides of rooms), entrance piece
      for (const [type, line, u, ni, nj] of [['j', i + 1, j, i + 1, j], ['i', j + 1, i, i, j + 1]]) {
        const nb = regionOf(ni, nj); if (nb != null) continue;
        const d = doorOnEdge(type, line, u);
        if (d) { addUnit(type, line, u, d.sprite, d.seg[0], d.seg[1], { door: d, h: d.h, front: true }); continue; }
        const a0 = Math.floor(u / 3) * 3;
        addUnit(type, line, u, type === 'j' ? 'w_lowtile' : 'w_low', a0, a0 + 3, { low: true, front: true, h: LOW_H });
      }
    }
  }
  function drawEdge(e) {
    const hPx = e.h * cam.s;
    if (e.door) { drawDoorPiece(e.door, e, hPx); if (!e.low) drawWallTop(e, hPx); return; }
    const A0 = e.type === 'i' ? [e.pieceA, e.line] : [e.line, e.pieceB], B0 = e.type === 'i' ? [e.pieceB, e.line] : [e.line, e.pieceA];
    const x0 = w2s(e.from[0], e.from[1]).x, x1 = w2s(e.to[0], e.to[1]).x; const clipX = [Math.min(x0, x1), Math.max(x0, x1)];
    drawWall(e.sprite, A0, B0, { heightPx: hPx, clipX, shade: e.type === 'j' ? 'rgba(80,50,30,0.10)' : null });
    drawWallTop(e, hPx);
  }

  /* ---------- scene assembly ---------- */
  function collect() {
    const items = []; const st = S();
    const push = (i, j, layer, fn, wall) => items.push({ ci: Math.floor(i), cj: Math.floor(j), i, j, layer, fn, wall });
    for (const e of wallEdges) { const ci = e.type === 'i' ? e.u : e.line, cj = e.type === 'i' ? e.line : e.u; push(ci, cj, 0, () => drawEdge(e), { type: e.type, line: e.line }); }
    for (const [pi, pj] of [[0, 0], [12, 0], [0, 12], [12, 12], [3, 3]]) push(pi, pj, 0.5, () => drawSprite('pillar', pi, pj, {}));
    for (const def of GENERATORS) {
      const g = st.gens[def.id]; const r = L.rooms[def.id];
      if (!g.unlocked) { push(r.i0 + 1.5, r.j0 + 1.5, 2, () => { shadow(r.i0 + 1.5, r.j0 + 1.55, 12, 5, 0.14); drawSprite('iso_sign', r.i0 + 1.5, r.j0 + 1.55, { s: 0.9 }); }); continue; }
      const furn = L.furniture(def, g); let k = 0;
      for (const f of furn) { const idx = k++; push(f.i, f.j, f.flat ? 1 : 2, () => drawFurniture(def, g, f, idx)); }
    }
    const seats = Sim.seatCount();
    for (const d of L.decor) { if (d.seatIdx != null && d.seatIdx >= seats) continue; push(d.i, d.j, d.flat ? 1 : 2, () => drawDecor(d)); }
    for (const ch of st.guests.concat(st.staff)) { if (ch.anim === 'sleep' || ch.anim === 'soak') continue; push(ch.i, ch.j, ch.anim === 'sit' ? (ch.seat != null && ch.seat >= 2 ? 1.8 : 2.2) : 2, () => drawChar(ch)); }
    items.sort((A, B) => {
      const sa = A.ci + A.cj, sb = B.ci + B.cj; if (sa !== sb) return sa - sb;
      if (A.wall && !B.wall) return behind(B, A.wall) ? 1 : -1;
      if (B.wall && !A.wall) return behind(A, B.wall) ? -1 : 1;
      if (A.layer !== B.layer) return A.layer - B.layer;
      return (A.i + A.j) - (B.i + B.j);
    });
    return items;
  }
  const behind = (it, wall) => wall.type === 'i' ? it.j < wall.line : it.i < wall.line;

  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  const decalDy = () => -WALL_H * 0.5 * cam.s;
  function drawDecor(d) {
    const m = ASSET_MANIFEST[d.sprite]; if (!m) return; const sway = m.sway ? Math.sin(time * 1.3 + d.i * 3 + d.j) * 0.02 : 0;
    if (d.wallDecal) { drawSprite(d.sprite, d.i, d.j, { s: d.s, dy: decalDy(), ay: m.h / 2, flip: d.wall === 'j' }); return; }
    if (!d.flat) shadow(d.i, d.j, 12 * (m.cw || 1) * (d.s || 1), 5 * (m.cw || 1) * (d.s || 1), 0.14);
    drawSprite(d.sprite, d.i, d.j, { s: d.s, rot: sway, flip: d.flip });
  }
  function drawFurniture(def, g, f, idx) {
    const key = def.id + ':' + f.slot; let scaleX = 1, scaleY = 1; const m = ASSET_MANIFEST[f.sprite]; if (!m) return;
    const ua = genAnim[def.id];
    if (ua) { const t = clamp((ua.t - idx * 0.05) / 0.55, 0, 1); if (ua.t < 0.18) { scaleY *= 1 - 0.12 * Math.sin(ua.t / 0.18 * Math.PI); scaleX *= 1 + 0.08 * Math.sin(ua.t / 0.18 * Math.PI); } else { const e = easeOutElastic(t); scaleX *= 0.75 + 0.25 * e; scaleY *= 0.75 + 0.25 * e; } }
    const ba = buildAnim[def.id]; if (ba != null) { const t = clamp((ba - 0.25 - idx * 0.06) / 0.5, 0, 1); const e = easeOutBack(t); scaleX *= e; scaleY *= e; if (t <= 0) return; }
    const sq = bedSquash[key]; if (f.bed && sq > 0) { const k = Math.sin(sq * Math.PI); scaleY *= 1 - 0.13 * k * (1 - sq * 0.5); scaleX *= 1 + 0.08 * k; }
    const slot = f.slot != null ? g.slots[f.slot] : null; let filter = null; if (slot && slot.state === 'dirty') filter = 'saturate(0.45) brightness(0.92)';
    if (f.wallDecal) { drawSprite(f.sprite, f.i, f.j, { s: f.s, dy: decalDy(), ay: m.h / 2, scaleX, scaleY, flip: f.wall === 'j' }); return; }
    const sway = m.sway ? Math.sin(time * 1.4 + f.i * 2 + f.j * 3) * 0.025 : 0;
    if (!f.flat) shadow(f.i, f.j, 13 * (m.cw || f.s || 1), 5.5 * (m.cw || f.s || 1), f.pool ? 0.08 : 0.15);
    if (f.pool) drawPoolRipples(f, g);
    drawSprite(f.sprite, f.i, f.j, { s: f.s, scaleX, scaleY, filter, rot: sway });
    if (slot && slot.guest != null) { const guest = S().guests.find(x => x.id === slot.guest); if (guest && (guest.anim === 'sleep' || guest.anim === 'soak')) drawOccupant(guest, f, m); }
    if (slot && slot.state === 'dirty') drawDirtyMark(f.i, f.j);
    if (slot && (slot.state === 'busy' || slot.state === 'cleaning')) drawRing(f.i, f.j, slot.progress, slot.state === 'cleaning' ? PAL.mint : '#8BC34A', f.pool ? -26 : -46);
    if (slot && slot.state === 'busy' && def.kind === 'room') drawZzz(f.i, f.j, slot.guest);
    if (slot && slot.state === 'busy' && def.kind === 'cafe' && slot.progress > 0.45) { const t = clamp((slot.progress - 0.45) / 0.12, 0, 1); drawSprite('tray', f.i, f.j, { s: 0.8 * easeOutBack(t), dy: -22 * cam.s }); }
  }
  /* sleeping guest = the "goblin asleep under a blanket" pose placed on the bed; soaking guest = tucked-in head in the pool */
  const heads = {};
  function buildHeads() {
    for (const k of Object.keys(ASSET_MANIFEST)) { const m = ASSET_MANIFEST[k]; if (m.kind !== 'char' || m.sit || m.sleep) continue; const im = Assets.img[k]; if (!m.w) continue; const h = Math.round(m.h * 0.5);
      const c = document.createElement('canvas'); c.width = m.w; c.height = h; const x = c.getContext('2d'); x.drawImage(im, 0, 0); const g = x.createLinearGradient(0, h * 0.6, 0, h); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)'); x.globalCompositeOperation = 'destination-out'; x.fillStyle = g; x.fillRect(0, 0, m.w, h); heads[k] = c; }
  }
  function drawOccupant(guest, f, m) {
    const breathe = 1 + 0.03 * Math.sin(time * 2 + guest.id);
    if (f.pool) { const head = heads[guest.sprite]; const gm = ASSET_MANIFEST[guest.sprite]; if (!head) return; const sp = L.slotPos(Sim.genDef(f.id), guest.slot); const bob = Math.sin(time * 1.6 + guest.id) * 1.5; drawSprite(guest.sprite, sp.at[0], sp.at[1], { image: head, s: 0.8, scaleY: breathe, dy: (-4 + bob) * cam.s, ay: gm.h * 0.5, ax: gm.w / 2 }); return; }
    const px = m.pillow ? m.pillow[0] : 0.3, py = m.pillow ? m.pillow[1] : 0.3; const base = ASSET_SCALE_BASE * TW * cam.s * (m.s || 1) * (f.s || 1);
    const dx = (px * m.w - m.anchor[0]) * base + 14 * cam.s, dy = (py * m.h - m.anchor[1]) * base + 2 * cam.s;
    drawSprite('gob_sleep', f.i, f.j, { s: 1.05, scaleY: breathe, dx, dy, rot: -0.1 });
  }
  function drawPoolRipples(f, g) { const busy = g.slots.filter(s => s.state === 'busy').length; if (!busy) return; const p = w2s(f.i, f.j); ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.2 * cam.s; for (let k = 0; k < 3; k++) { const t = ((time * 0.5 + k / 3) % 1); ctx.globalAlpha = (1 - t) * 0.6; ctx.beginPath(); ctx.ellipse(p.x, p.y - 7 * cam.s, (9 + t * 30) * cam.s, (4.5 + t * 15) * cam.s, 0, 0, 7); ctx.stroke(); } ctx.restore(); }
  function drawDirtyMark(i, j) { const p = w2s(i, j); const s = cam.s; ctx.save(); ctx.translate(p.x, p.y - 40 * s + Math.sin(time * 3) * 1.5 * s); ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.beginPath(); ctx.arc(0, 0, 8 * s, 0, 7); ctx.fill(); ctx.strokeStyle = '#8c7a66'; ctx.lineWidth = 1.5 * s; ctx.lineCap = 'round'; ctx.beginPath(); for (let k = -1; k <= 1; k++) { ctx.moveTo(-4.5 * s, k * 2.8 * s); ctx.quadraticCurveTo(-2 * s, k * 2.8 * s - 2 * s, 0, k * 2.8 * s); ctx.quadraticCurveTo(2 * s, k * 2.8 * s + 2 * s, 4.5 * s, k * 2.8 * s); } ctx.stroke(); ctx.restore(); }
  function drawRing(i, j, prog, color, dyPx) { const p = w2s(i, j); const s = cam.s; const r = 6.5 * s; const y = p.y + dyPx * s; ctx.save(); ctx.lineCap = 'round'; ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.arc(p.x, y, r + 2.4 * s, 0, 7); ctx.fill(); ctx.strokeStyle = '#e6dcc8'; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.arc(p.x, y, r, 0, 7); ctx.stroke(); ctx.strokeStyle = color; ctx.beginPath(); ctx.arc(p.x, y, r, -Math.PI / 2, -Math.PI / 2 + prog * Math.PI * 2); ctx.stroke(); ctx.restore(); }
  function drawZzz(i, j, gid) { const p = w2s(i, j); const s = cam.s; ctx.save(); ctx.textAlign = 'center'; for (let k = 0; k < 2; k++) { const t = ((time * 0.45 + k * 0.5 + (gid || 0) * 0.13) % 1); ctx.globalAlpha = (1 - t) * 0.9; ctx.fillStyle = '#5a6f9a'; ctx.font = `700 ${11 * s * (0.6 + t * 0.7)}px Fredoka, sans-serif`; ctx.fillText('z', p.x + (12 + t * 12) * s, p.y - (44 + t * 22) * s); } ctx.restore(); }

  function charSprite(ch) {
    if (ch.anim === 'sit' && ch.sitSprite) return ch.sitSprite;
    if (ch.anim === 'walk') { if (ch.carry === 'tray' && ASSET_MANIFEST.capy_chef_tray && ch.sprite === 'capy_chef') return 'capy_chef_tray'; const w = ch.sprite + '_walk'; if (ASSET_MANIFEST[w] && (Math.floor(ch.walkT * 2.6) % 2 === 0)) return w; }
    return ch.sprite;
  }
  function drawChar(ch) {
    const spr = charSprite(ch); const m = ASSET_MANIFEST[spr]; if (!m) return; let scaleX = 1, scaleY = 1, dy = 0, rot = 0; const t = ch.animT;
    switch (ch.anim) {
      case 'idle': scaleY = 1 + 0.02 * Math.sin(t * 2.2); scaleX = 1 - 0.012 * Math.sin(t * 2.2); break;
      case 'walk': { const ph = Math.sin(ch.walkT * 8.2); const bob = Math.abs(ph); dy = -bob * 3 * cam.s; rot = ph * 0.05; scaleY = 1 + 0.04 * bob; scaleX = 1 - 0.03 * bob; break; }
      case 'wait': rot = Math.sin(t * 1.5) * 0.04; scaleY = 1 + 0.02 * Math.sin(t * 2); break;
      case 'work': { const b = Math.max(0, Math.sin(t * 9)); scaleY = 1 + 0.07 * b; scaleX = 1 - 0.05 * b; dy = -b * 2 * cam.s; break; }
      case 'happy': case 'jump': { const h = (ch.jumpH || 0); dy = -h * 24 * cam.s; scaleY = 1 + 0.12 * h; scaleX = 1 - 0.08 * h; break; }
      case 'sit': scaleY = 1 + 0.015 * Math.sin(t * 2); dy = 2 * cam.s; break;
    }
    if (ch.anim === 'happy' && !ch.jumpH) { const b = Math.abs(Math.sin(t * 7)); dy = -b * 5 * cam.s; scaleY = 1 + 0.1 * b; scaleX = 1 - 0.06 * b; }
    if (ch.squash > 0) { scaleY *= 1 - 0.2 * ch.squash; scaleX *= 1 + 0.15 * ch.squash; }
    const sc = (ch.scale || 1); if (ch.anim !== 'sit') shadow(ch.i, ch.j, 10 * sc, 4 * sc, 0.17 * (1 - (ch.jumpH || 0) * 0.6));
    const hue = ch.kind === 'staff' ? Sim.costume().hue : 0;
    drawSprite(spr, ch.i, ch.j, { s: sc, scaleX, scaleY, dy, rot, flip: ch.facing > 0, filter: hue ? `hue-rotate(${hue}deg)` : null });
    if (ch.bubble) drawBubble(ch, dy);
    if (ch.carry && ch.carry !== 'tray' || (ch.carry === 'tray' && spr !== 'capy_chef_tray')) { const f = ch.facing; drawSprite(ch.carry, ch.i, ch.j, { s: 0.9, dx: f * 10 * cam.s, dy: (-2 + (ch.anim === 'walk' ? Math.abs(Math.sin(ch.walkT * 8.2)) * -2 : 0)) * cam.s, rot: f * 0.06 }); }
  }
  function drawBubble(ch, dy) {
    const p = w2s(ch.i, ch.j); const s = cam.s; const m = ASSET_MANIFEST[charSprite(ch)]; const h = m.h * ASSET_SCALE_BASE * TW * s * (m.s || 1) * (ch.scale || 1);
    const bx = p.x + 8 * s, by = p.y - h - 12 * s + (dy || 0); const wob = Math.sin(time * 3 + ch.id) * 1.2 * s;
    const icon = ch.bubble === 'angry' ? 'ui_alert' : (ch.bubble.icon === 'food' || (Sim.genDef(ch.bubble.icon) && Sim.genDef(ch.bubble.icon).kind === 'cafe')) ? 'ui_bub_coffee' : (ch.bubble.icon === 'spa' || (Sim.genDef(ch.bubble.icon) && Sim.genDef(ch.bubble.icon).kind === 'spa')) ? 'ui_bub_check' : 'ui_bub_bed';
    const im = Assets.img[icon]; const mm = ASSET_MANIFEST[icon]; if (!im || !mm.w) return;
    const sz = (icon === 'ui_alert' ? 22 : 30) * s; const k = Math.min(sz / mm.w, sz / mm.h);
    ctx.save(); ctx.globalAlpha = 0.97; ctx.drawImage(im, bx - mm.w * k / 2, by - mm.h * k + wob, mm.w * k, mm.h * k); ctx.restore();
  }
  function drawOverlays() {
    const st = S();
    for (const def of GENERATORS) { const c = Sim.congestion(def.id); if (c <= 0) continue; const r = L.rooms[def.id]; ctx.save(); ctx.globalAlpha = 0.2 + 0.16 * Math.sin(time * 3); ctx.fillStyle = '#f0a33b'; diamond(ctx, r.i0 + 1.5, r.j0 + 1.5, 3); ctx.fill(); ctx.restore(); }
    for (const def of GENERATORS) { const g = st.gens[def.id]; if (g.highlight <= 0) continue; const r = L.rooms[def.id]; const a = 0.5 + 0.5 * Math.sin(time * 6); ctx.save(); ctx.lineWidth = 3 * cam.s; ctx.strokeStyle = `rgba(237,189,87,${0.45 + 0.5 * a})`; diamond(ctx, r.i0 + 1.5, r.j0 + 1.5, 3.1); ctx.stroke(); ctx.restore(); }
    if (st.settings.showQueues) { ctx.save(); for (const sp of L.P.queue.concat(L.P.seats)) { const p = w2s(sp[0], sp[1]); ctx.strokeStyle = 'rgba(237,189,87,0.75)'; ctx.setLineDash([3, 3]); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(p.x, p.y, 8 * cam.s, 3.5 * cam.s, 0, 0, 7); ctx.stroke(); } ctx.restore(); }
    if (st.settings.showPaths) { ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.5; for (const [a, b] of L.edges) { const A = w2s(L.nodes[a].i, L.nodes[a].j), B = w2s(L.nodes[b].i, L.nodes[b].j); ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.stroke(); } ctx.fillStyle = '#fff'; for (const n of L.nodes) { const P = w2s(n.i, n.j); ctx.beginPath(); ctx.arc(P.x, P.y, 2.5, 0, 7); ctx.fill(); } ctx.restore(); }
  }
  function updateDoors(dt) {
    const chars = S().guests.concat(S().staff);
    for (const d of doors) {
      if (!d.leaf) continue; let target = 0; for (const c of chars) { if (c.anim === 'sleep' || c.anim === 'soak') continue; const dd = Math.hypot(c.i - d.center[0], c.j - d.center[1]); if (dd < (d.double ? 1.1 : 0.85)) { target = 1; break; } }
      const k = target > d.open ? 1 - Math.exp(-dt * 9) : 1 - Math.exp(-dt * 5); d.open += (target - d.open) * k;
    }
  }

  function frame(dt) {
    time += dt;
    for (const k in bedSquash) { bedSquash[k] -= dt * 2.2; if (bedSquash[k] <= 0) delete bedSquash[k]; }
    for (const k in genAnim) { genAnim[k].t += dt; if (genAnim[k].t > 1.2) delete genAnim[k]; }
    for (const k in buildAnim) { buildAnim[k] += dt * 0.9; if (buildAnim[k] > 1.6) delete buildAnim[k]; }
    for (const g of Object.values(S().gens)) if (g.highlight > 0) g.highlight -= dt;
    for (const ch of S().guests.concat(S().staff)) { if (ch.squash > 0) ch.squash -= dt * 4; }
    updateDoors(dt);
    if (groundDirty || !ground) buildGround();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(ground, 0, 0, W, H);
    const items = collect(); for (const it of items) it.fn();
    drawOverlays();
    FX.draw(ctx, cam, dt, time);
    const vg = ctx.createRadialGradient(W / 2, H * 0.45, H * 0.35, W / 2, H * 0.45, H * 0.85); vg.addColorStop(0, 'rgba(40,60,30,0)'); vg.addColorStop(1, 'rgba(30,45,25,0.26)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  }
  return { init, resize, frame, w2s, cam: () => cam, WALL_H, setViewPads: (t, b) => { viewTop = t; viewBottom = b; fitCamera(); groundDirty = true; }, markGroundDirty: () => { groundDirty = true; }, camDirty: () => { const d = camDirty; camDirty = false; return d; }, PAL, rr, size: () => ({ W, H }), doors };
})();
