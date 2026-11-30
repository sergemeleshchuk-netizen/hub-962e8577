/* ============================================================
   BUILD D layout — one "box" hotel like the Golden Hotel reference.
   Grid: i → screen lower-right, j → screen lower-left.
   Building 12×12 cells: three 3×3 bedrooms along the back wall (j=0),
   a column of 3×3 rooms along the left wall (i=0): royal suite, garden room,
   café, spa. Lobby 9×9 in front with the reception desk by the right wall,
   lounge sofas in the middle, entrance on the right facade, garden around.
   Doors sit in the room FRONT walls (facing the lobby), tall enough for the
   characters; navigation goes only through doorways.
   ============================================================ */
window.ISO = { TW: 60, TH: 35 };
window.toScreen = (i, j) => ({ x: (i - j) * ISO.TW / 2, y: (i + j) * ISO.TH / 2 });

window.Layout = (function () {
  const key = (i, j) => `${i},${j}`;
  const cells = new Map();      // footprint: key → {type, room}
  const rooms = {};
  const W = 12, H = 12;

  /* room slots: ['T', i0] = along the back wall (door in the i-wall at j=3, side 'L' for the sim),
                 ['S', j0] = along the left wall (door in the j-wall at i=3, side 'R') */
  const allRooms = GENERATORS.map(g => ({ id: g.id, kind: g.kind, slot: g.slot }));
  for (const rd of allRooms) {
    const r = Object.assign({}, rd, { n: 3 });
    if (rd.slot[0] === 'T') { r.i0 = rd.slot[1]; r.j0 = 0; r.side = 'L'; r.doorWall = 'i'; r.door = [r.i0 + 2, 3]; r.inside = [r.i0 + 2, 2.35]; r.outside = [r.i0 + 2, 3.7]; }
    else { r.i0 = 0; r.j0 = rd.slot[1]; r.side = 'R'; r.doorWall = 'j'; r.door = [3, r.j0 + 2]; r.inside = [2.35, r.j0 + 2]; r.outside = [3.7, r.j0 + 2]; }
    if (r.kind === 'cafe' || r.kind === 'spa') { r.open = true; r.door = [3, r.j0 + 1.5]; r.inside = [2.3, r.j0 + 1.5]; r.outside = [3.7, r.j0 + 1.5]; }   // open front (counter-height wall) instead of a door
    rooms[r.id] = r;
    for (let di = 0; di < 3; di++) for (let dj = 0; dj < 3; dj++) cells.set(key(r.i0 + di, r.j0 + dj), { type: r.kind, room: r.id });
  }
  const lobby = { i0: 3, j0: 3, n: 9, id: 'lobby', kind: 'lobby' };
  for (let di = 0; di < 9; di++) for (let dj = 0; dj < 9; dj++) cells.set(key(3 + di, 3 + dj), { type: 'lobby' });
  // garden path from the entrance (facade i=12, j∈[9,11)) to the spawn point
  const path = [[12, 9], [12, 10], [13, 9], [13, 10], [14, 10], [14, 11], [15, 11], [15, 12], [16, 12]];
  for (const c of path) cells.set(key(c[0], c[1]), { type: 'path' });
  const inside = (i, j) => { const c = cells.get(key(i, j)); return c && c.type !== 'path'; };

  /* ---- points ---- */
  const P = {
    spawn: [16.8, 13.0],
    outsideDoor: [12.9, 10.0], door: [12.0, 10.0], insideDoor: [11.2, 10.0],
    desk: [10.6, 5.2], receptionist: [11.0, 4.55],
    queue: [[9.6, 5.2], [9.6, 6.1], [9.6, 7.0], [9.7, 7.9]],   // in front of the desk (head first)
    escort: [8.4, 5.0],                                      // checked-in guests wait for a porter here
    porterHome: [[10.6, 7.6], [11.2, 8.3], [10.4, 8.6]],
    hkHome: [[4.0, 10.4], [4.9, 10.9], [4.0, 11.3]],
    managerHome: [7.5, 10.5],
    seats: [[6.05, 6.1], [7.0, 6.1], [6.05, 8.72], [7.0, 8.72]],      // lounge sofas (two 3-seaters face each other; the far one is seen from behind)
    lobbyMid: [7.5, 7.5],
    wander: [[5.0, 5.0], [8.5, 9.5], [4.5, 8.5], [10.2, 10.3], [8.0, 4.2], [5.5, 11.0]],
  };

  /* ---- waypoint graph ---- */
  const nodes = [], edges = []; const N = {};
  const add = (i, j, tag) => { nodes.push({ i, j, tag }); return nodes.length - 1; };
  const link = (a, b) => edges.push([a, b]);
  // lobby lattice: a loose grid of nodes connected to neighbours
  const lat = {}; const LAT = [4.2, 6.0, 7.8, 9.6, 11.2];
  for (const a of LAT) for (const b of LAT) lat[a + ',' + b] = add(a, b, 'lat');
  for (let x = 0; x < LAT.length; x++) for (let y = 0; y < LAT.length; y++) {
    const n = lat[LAT[x] + ',' + LAT[y]];
    if (x + 1 < LAT.length) link(n, lat[LAT[x + 1] + ',' + LAT[y]]);
    if (y + 1 < LAT.length) link(n, lat[LAT[x] + ',' + LAT[y + 1]]);
    if (x + 1 < LAT.length && y + 1 < LAT.length) link(n, lat[LAT[x + 1] + ',' + LAT[y + 1]]);
    if (x + 1 < LAT.length && y > 0) link(n, lat[LAT[x + 1] + ',' + LAT[y - 1]]);
  }
  const nearestLat = (i, j) => { let b = null, bd = Infinity; for (const a of LAT) for (const c of LAT) { const d = Math.hypot(a - i, c - j); if (d < bd) { bd = d; b = lat[a + ',' + c]; } } return b; };
  N.spine = P.wander.map((p, k) => { const n = add(p[0], p[1], 'wander' + k); link(n, nearestLat(p[0], p[1])); return n; });
  N.lobbyMid = add(P.lobbyMid[0], P.lobbyMid[1], 'lobbyMid'); link(N.lobbyMid, nearestLat(7.5, 7.5)); link(N.lobbyMid, lat['6,6']); link(N.lobbyMid, lat['7.8,7.8']);
  N.lobbyIn = N.lobbyMid;
  N.escort = add(P.escort[0], P.escort[1], 'escort'); link(N.escort, lat['7.8,4.2']); link(N.escort, lat['9.6,4.2']); link(N.escort, lat['7.8,6']);
  N.queue = []; P.queue.forEach((q, k) => { const n = add(q[0], q[1], 'queue' + k); link(n, lat['9.6,' + (k < 2 ? 6 : 7.8)]); if (k) link(n, N.queue[k - 1]); N.queue.push(n); });
  link(N.queue[0], lat['9.6,4.2']);
  N.insideDoor = add(P.insideDoor[0], P.insideDoor[1], 'insideDoor'); link(N.insideDoor, lat['11.2,9.6']); link(N.insideDoor, lat['9.6,9.6']); link(N.insideDoor, lat['11.2,11.2']);
  N.door = add(P.door[0], P.door[1], 'door'); link(N.door, N.insideDoor);
  N.outsideDoor = add(P.outsideDoor[0], P.outsideDoor[1], 'outsideDoor'); link(N.outsideDoor, N.door);
  const g1 = add(13.6, 10.4, 'g1'), g2 = add(14.6, 11.5, 'g2'), g3 = add(15.6, 12.5, 'g3'); link(N.outsideDoor, g1); link(g1, g2); link(g2, g3);
  N.spawn = add(P.spawn[0], P.spawn[1], 'spawn'); link(g3, N.spawn);
  N.porter = P.porterHome.map((p, k) => { const n = add(p[0], p[1], 'porter' + k); link(n, lat['11.2,7.8']); link(n, lat['9.6,7.8']); return n; });
  N.hk = P.hkHome.map((p, k) => { const n = add(p[0], p[1], 'hk' + k); link(n, lat['4.2,9.6']); link(n, lat['4.2,11.2']); return n; });
  N.room = {};
  for (const id in rooms) {
    const r = rooms[id];
    const nOut = add(r.outside[0], r.outside[1], 'out_' + id); link(nOut, nearestLat(r.outside[0], r.outside[1]));
    if (r.side === 'L') { link(nOut, lat[(r.i0 + 0.2 < 4.2 ? 4.2 : LAT.find(v => v >= r.i0 + 1) || 11.2) + ',4.2']); }
    const nDoor = add(r.door[0], r.door[1], 'door_' + id); link(nDoor, nOut);
    const nIn = add(r.inside[0], r.inside[1], 'in_' + id); link(nIn, nDoor);
    N.room[id] = { out: nOut, door: nDoor, entry: nIn };
  }
  // lounge seats hang off the lobby lattice
  N.seats = P.seats.map((s, k) => { const n = add(s[0], s[1] + (k < 2 ? 0.9 : -0.8), 'seat' + k); link(n, N.lobbyMid); link(n, nearestLat(s[0], s[1] + (k < 2 ? 0.9 : -0.8))); return n; });
  const adj = nodes.map(() => []); for (const [a, b] of edges) { adj[a].push(b); adj[b].push(a); }
  const dist = (a, b) => Math.hypot(nodes[a].i - nodes[b].i, nodes[a].j - nodes[b].j);
  function findPath(from, to) {
    const n = nodes.length, d = new Array(n).fill(Infinity), prev = new Array(n).fill(-1), done = new Array(n).fill(false); d[from] = 0;
    for (let it = 0; it < n; it++) { let u = -1, best = Infinity; for (let v = 0; v < n; v++) if (!done[v] && d[v] < best) { best = d[v]; u = v; } if (u < 0 || u === to) break; done[u] = true; for (const v of adj[u]) { const nd = d[u] + dist(u, v); if (nd < d[v]) { d[v] = nd; prev[v] = u; } } }
    const out = []; let c = to; while (c !== -1) { out.push(c); c = prev[c]; } out.reverse(); return out[0] === from ? out : [from, to];
  }
  // nearest node, but never a node on the other side of a wall (rooms vs lobby)
  const regionOfPt = (i, j) => { const c = cells.get(key(Math.floor(i), Math.floor(j))); return c ? (c.room || c.type) : 'out'; };
  const nearestNode = (i, j) => { const reg = regionOfPt(i, j); let b = 0, bd = Infinity; nodes.forEach((n, idx) => { const nr = regionOfPt(n.i, n.j); let dd = Math.hypot(n.i - i, n.j - j); if (nr !== reg && !n.tag.startsWith('door')) dd += 3; if (dd < bd) { bd = dd; b = idx; } }); return b; };

  const KMAX = P.wander.length - 1;

  /* ---- furniture & service slots (relative to room corner) ---- */
  const CAFE_TABLES = [[2.35, 0.55], [2.35, 2.5]];
  function furniture(gen, st) {
    const r = rooms[gen.id]; const T = r.side === 'L'; const tier = st.tier; const cap = gen.cap; const list = [];
    const F = (sprite, ri, rj, opt) => list.push(Object.assign({ sprite, i: r.i0 + ri, j: r.j0 + rj }, opt));
    if (gen.kind === 'room') {
      const bed = ['bed1', 'bed2', 'bed3'][tier - 1];
      // headboard of the bed sprite points to screen upper-left (-i): beds lean against the i=i0 wall
      const beds = cap > 1 ? [[0.95, 0.75], [0.95, 2.05]] : [[0.95, 1.1]];
      for (let s = 0; s < cap; s++) F(bed, beds[s][0], beds[s][1], { slot: s, bed: true, id: gen.id });
      F(tier >= 2 ? 'nightstand2' : 'nightstand', 0.35, cap > 1 ? 1.4 : 0.4, {});
      if (cap === 1) F('rug_tan', 1.9, 1.3, { flat: true });
      if (tier >= 2) F('plant_white', T ? 2.55 : 2.5, T ? 0.5 : 0.45, {});
      if (tier >= 3) F('floor_lamp', T ? 2.55 : 2.45, T ? 2.3 : 2.5, {});
      F(tier >= 3 ? 'painting2' : 'painting1', T ? 1.2 : 0.0, T ? 0.0 : 1.5, { wallDecal: true, wall: T ? 'i' : 'j' });
      if (cap === 1 && gen.id !== 'royal') F('wardrobe', 2.4, 0.55, {});
      if (gen.id === 'royal') { F('armchair_big', 2.25, 2.3, {}); F('bookshelf', 2.4, 0.6, {}); F('rug_round', 1.9, 1.5, { flat: true }); }
      if (gen.id === 'garden') { F('flowerbox', 1.6, 2.6, {}); F('plant_pink', 2.6, 2.6, {}); }
      if (gen.id === 'family') { F('cabinet', 2.5, 0.05, { wallDecal: true, wall: 'i', s: 0.9 }); }
    } else if (gen.kind === 'cafe') {
      F('stove', 0.5, 0.55, {}); F('coffee_machine', 0.45, 2.45, {}); F('cafe_counter', 1.3, 1.5, {});
      F('utensils', 0.0, 1.5, { wallDecal: true, wall: 'j' }); F('jars', 0.0, 0.6, { wallDecal: true, wall: 'j', s: 0.9 }); F('menu_board', 0.0, 2.4, { wallDecal: true, wall: 'j', s: 0.8 });
      for (let s = 0; s < 2; s++) F('cafe_table', CAFE_TABLES[s][0], CAFE_TABLES[s][1], { slot: s, seat: true, id: gen.id });
      if (tier >= 2) F('plant_small', 2.6, 0.4, {});
    } else if (gen.kind === 'spa') {
      F('iso_hot_spring', 1.5, 1.45, { pool: true, id: gen.id, s: 1.7 });
      F('towels', 0.45, 0.45, {}); F('plant_terra', 0.45, 2.6, {}); F('lantern', 2.6, 0.5, {}); if (tier >= 2) F('flowers_pink', 2.6, 2.6, {});
      F('paw_pic', 0.0, 1.2, { wallDecal: true, wall: 'j', s: 0.8 });
    }
    return list;
  }
  function slotPos(gen, s) {
    const r = rooms[gen.id];
    if (gen.kind === 'room') { const beds = gen.cap > 1 ? [[0.95, 0.75], [0.95, 2.05]] : [[0.95, 1.1]]; const b = beds[s]; return { at: [r.i0 + b[0] + 0.15, r.j0 + b[1]], approach: [r.i0 + b[0] + 1.1, r.j0 + b[1] + 0.1] }; }
    if (gen.kind === 'cafe') { const t = CAFE_TABLES[s]; const dj = s === 0 ? 0.55 : -0.55; return { at: [r.i0 + t[0] + 0.1, r.j0 + t[1] + dj], approach: [r.i0 + t[0] + 0.1, r.j0 + t[1] + dj * 1.7] }; }
    const sp = [[1.25, 1.1], [1.85, 1.75]][s]; return { at: [r.i0 + sp[0], r.j0 + sp[1]], approach: [r.i0 + 2.5, r.j0 + 1.5] };
  }
  function staffPos(gen) { const r = rooms[gen.id]; if (gen.kind === 'cafe') return [r.i0 + 0.75, r.j0 + 1.5]; if (gen.kind === 'spa') return [r.i0 + 2.45, r.j0 + 2.5]; return null; }
  function cafeDeliver(gen, s) { const r = rooms[gen.id]; const t = CAFE_TABLES[s]; return [r.i0 + t[0] - 0.7, r.j0 + t[1] + (s === 0 ? 0.3 : -0.3)]; }

  const decor = [
    // reception corner (right wall)
    { sprite: 'desk', i: P.desk[0], j: P.desk[1] }, { sprite: 'cart', i: 10.9, j: 3.6 }, { sprite: 'plant_big', i: 11.5, j: 6.6 }, { sprite: 'key', i: 11.9, j: 4.2, wallDecal: true, wall: 'j', s: 0.5 },
    { sprite: 'painting_big', i: 7.0, j: 3.0, wallDecal: true, wall: 'i', s: 0.6 }, { sprite: 'wall_lantern', i: 3.0, j: 7.0, wallDecal: true, wall: 'j', s: 0.55 },
    // lounge: two sofas facing each other + table + rug
    { sprite: 'rug_red', i: 6.6, j: 7.6, flat: true, s: 1.1 },
    { sprite: 'sofa3', i: 6.5, j: 6.2, seatIdx: 0, seats: [0, 1] }, { sprite: 'sofa3', i: 6.5, j: 8.9, seatIdx: 2, seats: [2, 3], flip: true },
    { sprite: 'table_books', i: 6.5, j: 7.55 }, { sprite: 'floor_lamp', i: 8.3, j: 6.0 }, { sprite: 'plant_white', i: 4.6, j: 7.6 },
    { sprite: 'armchair_red', i: 8.6, j: 8.4 }, { sprite: 'side_table', i: 8.7, j: 9.3 }, { sprite: 'bookshelf', i: 3.5, j: 3.6 },
    // hallway along the rooms
    { sprite: 'plant_terra', i: 3.5, j: 10.5 }, { sprite: 'flowerbox', i: 5.6, j: 3.5 }, { sprite: 'plant_white', i: 9.5, j: 3.5 }, { sprite: 'bench', i: 7.5, j: 11.4 }, { sprite: 'lantern', i: 11.5, j: 11.4 },
    // garden: fountain at the left corner, benches, lamp posts, hedges, trees behind the back walls
    { sprite: 'fountain', i: 6.2, j: 14.6, s: 1.15 }, { sprite: 'bench', i: 8.9, j: 13.4 }, { sprite: 'bench', i: 3.8, j: 13.6 }, { sprite: 'lamp_post', i: 10.6, j: 13.2 }, { sprite: 'lamp_post', i: 2.0, j: 13.4 },
    { sprite: 'flowerbed', i: 7.6, j: 13.2 }, { sprite: 'flowerbed2', i: 4.9, j: 13.2 }, { sprite: 'hedge', i: 9.8, j: 14.8 }, { sprite: 'hedge2', i: 2.6, j: 15.2 }, { sprite: 'stones', i: 8.2, j: 15.6 },
    { sprite: 'bush', i: 11.6, j: 14.0 }, { sprite: 'flowers_pink', i: 12.6, j: 12.6 },
    { sprite: 'lamp_post2', i: 13.6, j: 9.0 }, { sprite: 'lamp_post2', i: 13.4, j: 11.6 }, { sprite: 'flowerbox_big', i: 14.2, j: 8.4 }, { sprite: 'bush2', i: 13.2, j: 7.0 }, { sprite: 'bush3', i: 15.6, j: 10.4 }, { sprite: 'flowerbed', i: 16.2, j: 11.6 },
    { sprite: 'hedge_long', i: 13.0, j: 5.5 }, { sprite: 'hedge_long', i: 13.0, j: 3.5 },
    { sprite: 'iso_tree_round', i: 1.0, j: -1.3, s: 1.2 }, { sprite: 'iso_tree_blossom', i: 5.0, j: -1.3, s: 1.2 }, { sprite: 'iso_tree_pine', i: 8.5, j: -1.2, s: 1.15 }, { sprite: 'iso_tree_round', i: 11.5, j: -1.3, s: 1.2 },
    { sprite: 'iso_tree_blossom', i: -1.3, j: 2.5, s: 1.2 }, { sprite: 'iso_tree_round', i: -1.3, j: 6.5, s: 1.15 }, { sprite: 'iso_tree_pine', i: -1.2, j: 10.0, s: 1.15 }, { sprite: 'bush', i: -0.8, j: 12.6 },
    { sprite: 'iso_tree_round', i: 0.6, j: 15.8, s: 1.1 }, { sprite: 'iso_tree_blossom', i: 12.0, j: 16.2, s: 1.1 }, { sprite: 'iso_tree_pine', i: 15.0, j: 4.6, s: 1.1 }, { sprite: 'iso_tree_round', i: 17.2, j: 8.6, s: 1.1 }, { sprite: 'iso_tree_blossom', i: 17.6, j: 13.8, s: 1.0 },
  ];

  return { W, H, KMAX, cells, rooms, lobby, path, inside, P, nodes, edges, N, findPath, nearestNode, furniture, slotPos, staffPos, cafeDeliver, decor, key, CAFE_TABLES };
})();
