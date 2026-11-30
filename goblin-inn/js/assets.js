/* ============================================================
   Asset manifest + loader (BUILD D).
   Sprites come from the ChatGPT sheets supplied by the user (Golden-Hotel style)
   plus two sheets generated in this session (capybara staff / goblin guests,
   front-view wall modules).
   Each entry: file, kind, cw = footprint width in cells on screen (1 cell = TW px),
   fy = footprint depth as a fraction of sprite width (anchor = ground contact point),
   base/opening for wall modules (sprite px).
   ============================================================ */
window.ASSET_SCALE_BASE = 1 / 200;
const A = (file, kind, opt = {}) => Object.assign({ file: `assets/${file}.png`, kind }, opt);
const F = (cw, fy = 1, opt = {}) => Object.assign({ cw, fy }, opt);
window.ASSET_MANIFEST = {
  // ---- walls (front view, mapped onto iso edges) ----
  w_plain: A('w_plain', 'wall'), w_door: A('w_door', 'wall'), w_arch: A('w_arch', 'wall', { opening: { x0: 82, x1: 215, top: 37 } }),
  w_window: A('w_window', 'wall'), w_painting: A('w_painting', 'wall'), w_pictures: A('w_pictures', 'wall'), w_bigwindow: A('w_bigwindow', 'wall'),
  w_entrance: A('w_entrance', 'wall', { opening: { x0: 80, x1: 236, top: 150 } }), w_low: A('w_low', 'wall'), w_lowtile: A('w_lowtile', 'wall'),
  leaf: A('leaf', 'door'), leaf2: A('leaf2', 'door'),
  pillar: A('pillar', 'iso', F(0.62, 0.9)),
  // ---- bedrooms ----
  bed1: A('bed1', 'iso', F(1.55, 1, { pillow: [0.3, 0.3] })), bed2: A('bed2', 'iso', F(1.5, 1, { pillow: [0.3, 0.3] })), bed3: A('bed3', 'iso', F(1.5, 1, { pillow: [0.3, 0.3] })),
  wardrobe: A('wardrobe', 'iso', F(0.95, 0.85)), nightstand: A('nightstand', 'iso', F(0.5, 0.7)), nightstand2: A('nightstand2', 'iso', F(0.48, 0.7)),
  plant_white: A('plant_white', 'iso', F(0.5, 0.45, { sway: true })), plant_terra: A('plant_terra', 'iso', F(0.46, 0.45, { sway: true })), plant_pink: A('plant_pink', 'iso', F(0.52, 0.5, { sway: true })),
  plant_big: A('plant_big', 'iso', F(0.6, 0.4, { sway: true })), plant_small: A('plant_small', 'iso', F(0.36, 0.5, { sway: true })),
  painting1: A('painting1', 'decal', F(0.5)), painting2: A('painting2', 'decal', F(0.46)), painting3: A('painting3', 'decal', F(0.42)), painting4: A('painting4', 'decal', F(0.42)), paw_pic: A('paw_pic', 'decal', F(0.32)), painting_big: A('painting_big', 'decal', F(0.6)),
  wall_lantern: A('wall_lantern', 'decal', F(0.36)), hang_lamp: A('hang_lamp', 'decal', F(0.26)), menu_board: A('menu_board', 'decal', F(0.4)), shelf_plants: A('shelf_plants', 'decal', F(0.6)), cabinet: A('cabinet', 'decal', F(0.5)), utensils: A('utensils', 'decal', F(0.6)), jars: A('jars', 'decal', F(0.45)), key: A('key', 'decal', F(0.28)),
  rug_tan: A('rug_tan', 'iso', F(1.15, 1, { flat: true })), rug_red: A('rug_red', 'iso', F(1.7, 1, { flat: true })), rug_round: A('rug_round', 'iso', F(1.2, 1, { flat: true })), rug_runner: A('rug_runner', 'iso', F(0.6, 1, { flat: true })), rug_round_big: A('rug_round_big', 'iso', F(1.5, 1, { flat: true })),
  floor_lamp: A('floor_lamp', 'iso', F(0.42, 0.45)), bookshelf: A('bookshelf', 'iso', F(0.9, 0.7)), armchair_big: A('armchair_big', 'iso', F(0.95, 0.9)), armchair_red: A('armchair_red', 'iso', F(0.8, 0.9)), armchair_green: A('armchair_green', 'iso', F(0.72, 0.9)),
  sofa3: A('sofa3', 'iso', F(1.7, 1)), sofa2: A('sofa2', 'iso', F(1.2, 1)), table_books: A('table_books', 'iso', F(0.95, 0.9)), side_table: A('side_table', 'iso', F(0.45, 0.8)),
  // ---- café ----
  cafe_counter: A('cafe_counter', 'iso', F(2.1, 1)), coffee_machine: A('coffee_machine', 'iso', F(0.75, 0.9)), stove: A('stove', 'iso', F(1.05, 1)), cafe_table: A('cafe_table', 'iso', F(0.85, 0.9)), cafe_set: A('cafe_set', 'iso', F(1.3, 1)), chairs_green: A('chairs_green', 'iso', F(1.0, 0.9)), table_flowers: A('table_flowers', 'iso', F(0.7, 0.9)),
  tray: A('tray', 'iso', F(0.4, 1)), coffee: A('coffee', 'iso', F(0.3, 1)), cake: A('cake', 'iso', F(0.3, 1)), bell: A('bell', 'iso', F(0.25, 1)),
  // ---- reception / misc ----
  desk: A('desk', 'iso', F(1.55, 1)), desk_big: A('desk_big', 'iso', F(1.6, 1)), cart: A('cart', 'iso', F(0.7, 0.8)), towels: A('towels', 'iso', F(0.42, 1)), suitcase: A('suitcase', 'iso', F(0.42, 1)),
  iso_hot_spring: A('iso_hot_spring', 'iso', { s: 0.6211, anchor: [166.0, 211.0] }), iso_sign: A('iso_sign', 'iso', { s: 0.6289, anchor: [167.0, 239.0] }),
  // ---- garden ----
  fountain: A('fountain', 'iso', F(1.6, 1)), fountain2: A('fountain2', 'iso', F(1.6, 1)), lamp_post: A('lamp_post', 'iso', F(0.34, 0.6)), lamp_post2: A('lamp_post2', 'iso', F(0.3, 0.6)), lantern: A('lantern', 'iso', F(0.4, 0.8)),
  flowerbox: A('flowerbox', 'iso', F(1.0, 1, { sway: true })), flowerbox_big: A('flowerbox_big', 'iso', F(1.1, 1, { sway: true })), bush: A('bush', 'iso', F(0.7, 1, { sway: true })), bush2: A('bush2', 'iso', F(0.85, 1, { sway: true })), bush3: A('bush3', 'iso', F(0.7, 1, { sway: true })),
  flowers_pink: A('flowers_pink', 'iso', F(0.6, 1, { sway: true })), bench: A('bench', 'iso', F(0.95, 0.8)), hedge: A('hedge', 'iso', F(1.3, 1)), hedge2: A('hedge2', 'iso', F(1.1, 1)), hedge_long: A('hedge_long', 'iso', F(1.2, 1)),
  flowerbed: A('flowerbed', 'iso', F(0.95, 1)), flowerbed2: A('flowerbed2', 'iso', F(0.9, 1)), stones: A('stones', 'iso', F(0.9, 1)), grass_tile: A('grass_tile', 'iso', F(1.2, 1, { flat: true })),
  iso_tree_round: A('iso_tree_round', 'iso', { s: 0.6601, anchor: [158.5, 300.0], sway: true }), iso_tree_pine: A('iso_tree_pine', 'iso', { s: 0.6601, anchor: [160.5, 309.0], sway: true }), iso_tree_blossom: A('iso_tree_blossom', 'iso', { s: 0.6601, anchor: [155.5, 300.0], sway: true }),
  // ---- characters: capybara staff (idle + walk), goblin guests (idle + walk), sitting / sleeping poses ----
  capy_reception: A('capy_reception', 'char'), capy_porter: A('capy_porter', 'char'), capy_house: A('capy_house', 'char'), capy_chef: A('capy_chef', 'char'), capy_spa: A('capy_spa', 'char'), capy_manager: A('capy_manager', 'char'),
  capy_reception_walk: A('capy_reception_walk', 'char'), capy_porter_walk: A('capy_porter_walk', 'char'), capy_house_walk: A('capy_house_walk', 'char'), capy_chef_walk: A('capy_chef_walk', 'char'), capy_spa_walk: A('capy_spa_walk', 'char'), capy_manager_walk: A('capy_manager_walk', 'char'),
  capy_chef_tray: A('capy_chef_tray', 'char'), capy_porter_cart: A('capy_porter_cart', 'char', { wide: true }),
  gob_a: A('gob_a', 'char'), gob_b: A('gob_b', 'char'), gob_c: A('gob_c', 'char'), gob_d: A('gob_d', 'char'), gob_e: A('gob_e', 'char'), gob_f: A('gob_f', 'char'),
  gob_a_walk: A('gob_a_walk', 'char'), gob_b_walk: A('gob_b_walk', 'char'), gob_c_walk: A('gob_c_walk', 'char'), gob_d_walk: A('gob_d_walk', 'char'), gob_e_walk: A('gob_e_walk', 'char'), gob_f_walk: A('gob_f_walk', 'char'),
  gob_sit1: A('gob_sit1', 'char', { sit: true }), gob_sit2: A('gob_sit2', 'char', { sit: true }), gob_sit3: A('gob_sit3', 'char', { sit: true }), gob_sleep: A('gob_sleep', 'char', { sleep: true }),
  // ---- UI bitmaps (used by the DOM HUD; listed so they preload) ----
  ui_coin: A('ui_coin', 'ui'), ui_gem: A('ui_gem', 'ui'), ui_star: A('ui_star', 'ui'), ui_bub_bed: A('ui_bub_bed', 'ui'), ui_bub_coffee: A('ui_bub_coffee', 'ui'), ui_bub_up: A('ui_bub_up', 'ui'), ui_bub_check: A('ui_bub_check', 'ui'), ui_alert: A('ui_alert', 'ui'),
};
// character height on screen: staff ≈ 1.55 cells, guests slightly shorter (sprites are ~215 / ~200 px tall)
window.CHAR_HEIGHT_CELLS = 1.12;

window.Assets = {
  img: {}, ready: false,
  load(onProgress) {
    const keys = Object.keys(ASSET_MANIFEST); let done = 0;
    return Promise.all(keys.map(k => new Promise(res => {
      const im = new Image();
      im.onload = () => { done++; onProgress && onProgress(done / keys.length); res(); };
      im.onerror = () => { console.warn('asset missing', k); done++; res(); };
      im.src = ASSET_MANIFEST[k].file; this.img[k] = im;
    }))).then(() => {
      for (const k of keys) {
        const m = ASSET_MANIFEST[k], im = this.img[k]; m.w = im.naturalWidth || 1; m.h = im.naturalHeight || 1;
        if (m.kind === 'wall' || m.kind === 'door') { m.base = [[0, m.h], [m.w, m.h]]; m.anchor = [0, 0]; continue; }
        if (m.kind === 'char') { const target = CHAR_HEIGHT_CELLS * 200 * (m.sit ? 0.78 : m.sleep ? 0.62 : m.wide ? 0.82 : 1); m.s = m.s || target / m.h; m.anchor = m.anchor || [m.w / 2, m.h * 0.97]; continue; }
        if (m.cw) { m.s = m.cw * 200 / m.w; const fy = m.fy == null ? 1 : m.fy; m.anchor = m.anchor || [m.w / 2, m.flat ? m.h / 2 : m.h - (ISO.TH / ISO.TW) * 0.5 * m.w * fy]; continue; }
        if (!m.anchor) m.anchor = [m.w / 2, m.h - 0.29 * m.w];
      }
      this.ready = true;
    });
  }
};
