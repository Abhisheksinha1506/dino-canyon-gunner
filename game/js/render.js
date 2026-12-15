'use strict';
/* Dino Canyon Gunner renderer: a top-down jungle canyon floor with ferns,
   a creek, boulders and a canopy that darkens the edges. Compies, raptors,
   poacher gunners and the King Rex are drawn as shaded, animated sprites;
   frozen beasts frost over. Tracers, knife slashes, explosions and blood
   splats complete it. Reads the state and draws it; it never changes the
   rules.

   The stage stays 480 x 640 at a fixed shape, because game.js turns mouse
   positions into stage positions with that size. */
const RENDER = (() => {
  const D = DATA, W = D.WORLD.w, H = D.WORLD.h;
  const TAU = Math.PI * 2;
  const INK = '#08140a';
  const FONT = "'Trebuchet MS',Verdana,sans-serif";
  const rnd = n => FX.rnd(n);
  const SPRITE_SCALE = 1.25; // sprites drawn a little larger than their hit circles, for readability
  const calmQuery = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  const look = { last: 0, world: null, enemies: new Set(), bullets: new WeakSet(), decals: [], hp: 0, hurt: 0, flash: 0 };
  let ctx;

  function init(cv) { ctx = cv.getContext('2d'); }

  /** Sizes the canvas to its CSS box (kept at the stage's shape) and maps the 480 x 640 stage onto it. */
  function begin() {
    const c = ctx.canvas, ratio = Math.min(2, window.devicePixelRatio || 1), r = c.getBoundingClientRect();
    const pw = Math.max(1, Math.round((r.width || W) * ratio)), ph = Math.max(1, Math.round((r.height || H) * ratio));
    if (c.width !== pw || c.height !== ph) { c.width = pw; c.height = ph; }
    const v = FX.view, now = performance.now() / 1000;
    v.dt = Math.min(0.05, look.last ? now - look.last : 0); look.last = now;
    v.t += v.dt; v.calm = calmQuery.matches;
    v.k = Math.min(pw / W, ph / H); v.x = 0; v.y = 0; v.w = W; v.h = H;
    ctx.setTransform(v.k, 0, 0, v.k, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    return v;
  }

  /** One cached canvas per key; rebuilt, and the old one dropped, when the scale changes. */
  const layers = {};
  function layer(key, w, h, paint) {
    const scale = FX.view.k, hit = layers[key];
    if (hit && hit.k === scale) return hit.canvas;
    const c = document.createElement('canvas');
    c.width = Math.ceil(w * scale); c.height = Math.ceil(h * scale);
    const g = c.getContext('2d'); g.scale(scale, scale); g.lineJoin = 'round'; g.lineCap = 'round';
    paint(g, w, h);
    layers[key] = { k: scale, canvas: c };
    return c;
  }

  // ---------- canyon floor (painted once) ----------
  function fern(g, x, y, s, col) {
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * TAU + rnd(x + i) * 0.4;
      g.save(); g.translate(x, y); g.rotate(a);
      g.fillStyle = col; FX.disc(g, s * 0.55, 0, s * 0.55, s * 0.16); g.fill();
      g.strokeStyle = 'rgba(0,0,0,.2)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(0, 0); g.lineTo(s, 0); g.stroke();
      g.restore();
    }
  }
  function paintFloor(g) {
    g.fillStyle = FX.fade(g, 0, 0, W * 0.4, H, ['#3f5f2a', '#2f4d22', '#26401c']); g.fillRect(0, 0, W, H);
    for (let i = 0; i < 1200; i++) { g.fillStyle = rnd(i) > 0.5 ? 'rgba(160,200,90,.10)' : 'rgba(10,25,5,.14)'; g.fillRect(rnd(i * 3) * W, rnd(i * 7) * H, 1.6, 1.6); }
    // dirt trails
    g.strokeStyle = 'rgba(120,90,50,.55)'; g.lineWidth = 34;
    g.beginPath(); g.moveTo(W * 0.5, H); g.bezierCurveTo(W * 0.3, H * 0.7, W * 0.7, H * 0.4, W * 0.45, 30); g.stroke();
    g.strokeStyle = 'rgba(150,115,70,.35)'; g.lineWidth = 18; g.stroke();
    // creek
    g.strokeStyle = '#1d5a6b'; g.lineWidth = 22;
    g.beginPath(); g.moveTo(0, H * 0.62); g.bezierCurveTo(W * 0.3, H * 0.55, W * 0.6, H * 0.75, W, H * 0.66); g.stroke();
    g.strokeStyle = 'rgba(120,210,230,.35)'; g.lineWidth = 3; g.setLineDash([10, 14]); g.stroke(); g.setLineDash([]);
    // canyon walls at the sides
    for (const side of [0, 1]) for (let y = 30; y < H; y += 30) {
      const w = 16 + rnd(y + side * 7) * 18, x = side ? W - w : 0;
      g.fillStyle = '#6d5a43'; FX.box(g, x - 6, y, w + 12, 36, 10); g.fill();
      g.fillStyle = 'rgba(255,230,190,.12)'; g.fillRect(side ? x + 2 : x + w - 6, y + 6, 4, 22);
    }
    // boulders, ferns and fallen logs
    for (let i = 0; i < 10; i++) {
      const x = 40 + rnd(i * 17) * (W - 80), y = 60 + rnd(i * 23) * (H - 120), r = 6 + rnd(i) * 10;
      FX.disc(g, x + 3, y + 4, r, r * 0.6); g.fillStyle = 'rgba(0,0,0,.3)'; g.fill();
      FX.disc(g, x, y, r, r * 0.85); g.fillStyle = FX.fade(g, x - r, y - r, x + r, y + r, ['#a1a08f', '#6b6a5c']); g.fill();
    }
    for (let i = 0; i < 26; i++) fern(g, rnd(i * 31) * W, 40 + rnd(i * 37) * (H - 60), 9 + rnd(i * 3) * 8, rnd(i * 5) > 0.5 ? '#4f8a35' : '#3c7029');
    for (const [x, y, a] of [[110, 200, 0.4], [360, 470, -0.3]]) {
      g.save(); g.translate(x, y); g.rotate(a); FX.box(g, -40, -7, 80, 14, 7); g.fillStyle = '#5d4030'; g.fill();
      g.fillStyle = '#7a5640'; FX.disc(g, 40, 0, 5, 7); g.fill(); g.restore();
    }
  }
  function paintCanopy(g) {
    const vg = g.createRadialGradient(W / 2, H / 2, 170, W / 2, H / 2, 430); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(4,14,4,.65)');
    g.fillStyle = vg; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 18; i++) { // overhanging leaves at the edges
      const side = i % 4, k = rnd(i * 9);
      const x = side === 0 ? 0 : side === 1 ? W : k * W, y = side === 2 ? 30 : side === 3 ? H : k * H;
      g.fillStyle = `rgba(20,55,18,${0.6 + rnd(i) * 0.3})`; FX.disc(g, x, y, 26 + rnd(i * 4) * 30, 18 + rnd(i * 6) * 16); g.fill();
    }
  }

  // ---------- sprites ----------
  function frost(e) { return e.slow > 0; }
  function body(fill, e, blink) { return blink ? '#fff' : frost(e) ? FX.fade(ctx, -12, -12, 12, 12, ['#e1f5fe', '#81d4fa']) : fill; }
  function brock(p) {
    const a = Math.atan2(p.aimY - p.y, p.aimX - p.x), gun = p.weapon;
    FX.shadow(ctx, p.x, p.y + 7, 13, 6, 0.35);
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(a);
    const len = gun === 'sniper' ? 26 : gun === 'shotgun' ? 20 : gun === 'rifle' ? 22 : gun === 'freezer' ? 18 : 14;
    ctx.fillStyle = gun === 'freezer' ? '#4fc3f7' : '#263238'; ctx.fillRect(6, -2.5, len, 5);
    if (gun === 'freezer') { FX.disc(ctx, 6 + len, 0, 3.5); ctx.fillStyle = '#e1f5fe'; ctx.fill(); }
    ctx.fillStyle = '#ffccbc'; FX.disc(ctx, 9, 3, 3); ctx.fill();
    FX.disc(ctx, 0, 0, 11, 10); FX.ink(ctx, FX.fade(ctx, -10, -10, 10, 10, ['#64b5f6', '#1565c0']), 2, INK);
    ctx.fillStyle = '#5d4037'; ctx.fillRect(-9, -2, 18, 4);                                                     // strap
    FX.disc(ctx, 0, 0, 6.5); FX.ink(ctx, '#3e5f2a', 1.5, INK);                                                  // helmet
    ctx.fillStyle = '#2e4a1f'; FX.disc(ctx, -1, -1, 3); ctx.fill();
    ctx.restore();
    if (p.knifeCd > D.PLAYER.knifeCd - 0.15) { // knife slash arc
      const f = (p.knifeCd - (D.PLAYER.knifeCd - 0.15)) / 0.15;
      ctx.strokeStyle = `rgba(255,255,255,${f})`; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(p.x, p.y, D.PLAYER.knifeRange, a - 0.8, a + 0.8); ctx.stroke();
    }
  }
  function compy(e, t, blink) {
    const tp = D.ENEMIES.compy, p = look.world.player, a = Math.atan2(p.y - e.y, p.x - e.x), r = tp.r, run = FX.view.calm ? 0 : Math.sin(t * 22 + e.weave) * 0.4;
    FX.shadow(ctx, e.x, e.y + 4, r + 2, 3, 0.3);
    ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(a);
    ctx.strokeStyle = blink ? '#fff' : '#6d4c41'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-r * 0.6, 0); ctx.quadraticCurveTo(-r * 1.6, run * r, -r * 2.2, 0); ctx.stroke();
    FX.disc(ctx, 0, 0, r * 0.9, r * 0.6); FX.ink(ctx, body('#a1887f', e, blink), 1.5, INK);
    FX.disc(ctx, r * 0.9, 0, r * 0.45, r * 0.38); FX.ink(ctx, body('#bcaaa4', e, blink), 1.5, INK);
    ctx.fillStyle = '#000'; FX.disc(ctx, r * 1.05, -r * 0.15, 1); ctx.fill();
    ctx.restore();
  }
  function raptor(e, t, blink) {
    const tp = D.ENEMIES.raptor, p = look.world.player, a = Math.atan2(p.y - e.y, p.x - e.x), r = tp.r, run = FX.view.calm ? 0 : Math.sin(t * 16 + e.weave);
    FX.shadow(ctx, e.x, e.y + 6, r * 1.5, 5, 0.3);
    ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(a);
    ctx.fillStyle = body('#2e7d32', e, blink); // legs
    ctx.fillRect(-r * 0.2, -r * 0.7 + run * 3, r * 0.5, 3); ctx.fillRect(-r * 0.2, r * 0.7 - 3 - run * 3, r * 0.5, 3);
    FX.poly(ctx, [-r * 0.8, -r * 0.35, -r * 2.4, run * 2, -r * 0.8, r * 0.35]); FX.ink(ctx, body('#43a047', e, blink), 1.5, INK); // tail
    FX.disc(ctx, 0, 0, r * 1.1, r * 0.55); FX.ink(ctx, body(FX.fade(ctx, 0, -r, 0, r, ['#81c784', '#388e3c']), e, blink), 2, INK);
    ctx.fillStyle = 'rgba(27,94,32,.6)'; for (let i = -1; i <= 1; i++) ctx.fillRect(i * r * 0.35 - 1, -r * 0.45, 2.5, r * 0.9);
    FX.box(ctx, r * 0.8, -r * 0.3, r * 0.95, r * 0.6, r * 0.25); FX.ink(ctx, body('#66bb6a', e, blink), 1.5, INK);    // head
    ctx.fillStyle = '#ffeb3b'; FX.disc(ctx, r * 1.2, -r * 0.18, 1.6); ctx.fill(); FX.disc(ctx, r * 1.2, r * 0.18, 1.6); ctx.fill();
    ctx.restore();
  }
  function gunner(e, t, blink) {
    const tp = D.ENEMIES.gunner, p = look.world.player, a = Math.atan2(p.y - e.y, p.x - e.x), r = tp.r;
    FX.shadow(ctx, e.x, e.y + 6, r + 2, 5, 0.3);
    ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(a);
    ctx.fillStyle = '#212121'; ctx.fillRect(5, -2, 20, 4); ctx.fillStyle = '#5d4037'; ctx.fillRect(3, -2.5, 8, 5);
    FX.disc(ctx, 0, 0, r, r * 0.9); FX.ink(ctx, body(FX.fade(ctx, -r, -r, r, r, ['#8d6e63', '#4e342e']), e, blink), 2, INK);
    FX.disc(ctx, 0, 0, r * 0.75); FX.ink(ctx, body('#c8a165', e, blink), 1.5, INK);                             // safari hat
    FX.disc(ctx, 0, 0, r * 0.4); ctx.fillStyle = blink ? '#fff' : '#a1824a'; ctx.fill();
    ctx.restore();
  }
  function rex(e, t, blink) {
    const tp = D.ENEMIES.rex, p = look.world.player, a = Math.atan2(p.y - e.y, p.x - e.x), r = tp.r, step = FX.view.calm ? 0 : Math.sin(t * 6);
    FX.shadow(ctx, e.x, e.y + r * 0.5, r * 1.6, r * 0.6, 0.4);
    ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(a);
    ctx.fillStyle = body('#2e5016', e, blink);
    FX.disc(ctx, -r * 0.1, -r * 0.65 + step * 3, r * 0.35, r * 0.22); ctx.fill(); FX.disc(ctx, -r * 0.1, r * 0.65 - step * 3, r * 0.35, r * 0.22); ctx.fill(); // feet
    FX.poly(ctx, [-r * 0.6, -r * 0.4, -r * 2.2, step * 4, -r * 0.6, r * 0.4]); FX.ink(ctx, body('#3f6b1f', e, blink), 2, INK);  // tail
    FX.disc(ctx, 0, 0, r * 0.95, r * 0.62); FX.ink(ctx, body(FX.fade(ctx, 0, -r, 0, r, ['#7cb342', '#33691e']), e, blink), 2.5, INK);
    ctx.fillStyle = 'rgba(20,50,10,.5)'; for (let i = -2; i <= 2; i++) { FX.disc(ctx, i * r * 0.25, 0, 2.5, r * 0.4); ctx.fill(); }
    ctx.fillStyle = body('#558b2f', e, blink); ctx.fillRect(r * 0.5, -r * 0.42, r * 0.25, 4); ctx.fillRect(r * 0.5, r * 0.42 - 4, r * 0.25, 4); // tiny arms
    FX.box(ctx, r * 0.7, -r * 0.38, r * 0.95, r * 0.76, r * 0.3); FX.ink(ctx, body('#689f38', e, blink), 2.5, INK);  // head
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(r * 1.1, -r * 0.3); for (let i = 0; i < 5; i++) ctx.lineTo(r * (1.15 + i * 0.1), -r * (0.3 + (i % 2) * 0.08)); ctx.stroke();
    ctx.fillStyle = '#ff6f00'; FX.disc(ctx, r * 1.05, -r * 0.22, 2.6); ctx.fill(); FX.disc(ctx, r * 1.05, r * 0.22, 2.6); ctx.fill();
    ctx.restore();
  }
  const SPRITES = { compy, raptor, gunner, rex };

  function powerup(u, t) {
    const bob = FX.view.calm ? 0 : Math.sin(t * 4 + u.x) * 2;
    ctx.globalAlpha = Math.min(1, u.t / 2);
    FX.shadow(ctx, u.x, u.y + 9, 9, 3, 0.3);
    FX.glow(ctx, u.x, u.y + bob, 20, u.color, 0.5);
    FX.box(ctx, u.x - 10, u.y - 9 + bob, 20, 16, 4); FX.ink(ctx, FX.fade(ctx, 0, u.y - 9, 0, u.y + 7, ['#fff', u.color]), 1.5, INK);
    ctx.fillStyle = INK;
    if (u.type === 'hp') { ctx.fillRect(u.x - 1.5, u.y - 6 + bob, 3, 10); ctx.fillRect(u.x - 5, u.y - 2.5 + bob, 10, 3); }
    else if (u.type === 'armor') { FX.poly(ctx, [u.x - 5, u.y - 6 + bob, u.x + 5, u.y - 6 + bob, u.x + 5, u.y - 1 + bob, u.x, u.y + 5 + bob, u.x - 5, u.y - 1 + bob]); ctx.fill(); }
    else { for (let i = -1; i <= 1; i++) ctx.fillRect(u.x + i * 4 - 1, u.y - 5 + bob, 2.5, 9); }
    FX.text(ctx, u.label, u.x, u.y + 16 + bob, { size: 8, weight: 900, font: FONT, color: '#fff', line: INK, width: 2.5 });
    ctx.globalAlpha = 1;
  }

  // ---------- events seen between frames ----------
  function track(st) {
    if (look.world !== st) { look.world = st; look.enemies = new Set(st.enemies); look.decals = []; look.hp = st.player.hp + st.player.armor; FX.clear(); }
    for (const b of st.bullets) if (!look.bullets.has(b)) {
      look.bullets.add(b);
      if (b.friendly) { look.flash = 0.06; FX.burst(3, 60, { x: b.x, y: b.y, life: 0.12, size: 2, color: b.slow ? '#b3e5fc' : '#ffe082', kind: 'spark' }); }
    }
    const now = new Set(st.enemies.filter(e => !e.dead));
    for (const e of look.enemies) if (!now.has(e)) {
      const r = D.ENEMIES[e.type].r, big = e.type === 'rex';
      FX.burst(big ? 50 : 16, big ? 200 : 120, { x: e.x, y: e.y, life: big ? 0.9 : 0.5, size: big ? 6 : 3, color: '#c62828', kind: 'chunk', drag: 3 });
      FX.burst(big ? 20 : 6, 40, { x: e.x, y: e.y, life: 1, size: big ? 14 : 7, grow: 14, color: 'rgba(60,80,40,.5)', kind: 'smoke', drag: 2 });
      look.decals.push({ x: e.x, y: e.y, r: r * (big ? 1.6 : 1.2), a: rnd(e.x + e.y) * TAU });
      if (look.decals.length > 40) look.decals.shift();
    }
    look.enemies = now;
    const hp = st.player.hp + st.player.armor;
    if (hp < look.hp) look.hurt = 0.35;
    look.hp = hp;
  }

  // ---------- frame ----------
  function draw(s, dt) {
    const v = begin();
    ctx.drawImage(layer('floor', W, H, paintFloor), 0, 0, W, H);
    const st = s.s; if (!st) return;
    track(st);
    const t = st.time;
    const sh = st.shake && !v.calm ? st.shake : 0;
    ctx.save(); ctx.translate((Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh);
    for (const d of look.decals) {
      ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(d.a); ctx.fillStyle = 'rgba(110,10,10,.45)';
      FX.disc(ctx, 0, 0, d.r, d.r * 0.7); ctx.fill(); FX.disc(ctx, d.r * 0.9, d.r * 0.3, d.r * 0.25); ctx.fill(); FX.disc(ctx, -d.r * 0.7, -d.r * 0.5, d.r * 0.2); ctx.fill();
      ctx.restore();
    }
    for (const u of st.powerups) powerup(u, t);
    for (const e of st.enemies) {
      if (e.dead) continue;
      const blink = e.hitT > 0 && Math.floor(e.hitT * 18) % 2 === 0, tp = D.ENEMIES[e.type];
      ctx.save(); ctx.translate(e.x, e.y); ctx.scale(SPRITE_SCALE, SPRITE_SCALE); ctx.translate(-e.x, -e.y);
      (SPRITES[e.type] || compy)(e, t, blink);
      ctx.restore();
      if (frost(e)) FX.glow(ctx, e.x, e.y, tp.r * 2.2, '#81d4fa', 0.35);
      const w = e.type === 'rex' ? 70 : 26;
      FX.bar(ctx, e.x - w / 2, e.y - tp.r * SPRITE_SCALE - 12, w, e.type === 'rex' ? 7 : 5, e.hp / e.maxHp, e.hp / e.maxHp > 0.35 ? ['#b9f6ca', '#43a047'] : ['#ff8a80', '#c62828']);
    }
    const p = st.player;
    if (!p.dead) {
      const blink = p.iframes > 0 && Math.floor(p.iframes * 15) % 2 === 0;
      if (!blink) { ctx.save(); ctx.translate(p.x, p.y); ctx.scale(SPRITE_SCALE, SPRITE_SCALE); ctx.translate(-p.x, -p.y); brock(p); ctx.restore(); }
      const a = Math.atan2(p.aimY - p.y, p.aimX - p.x);
      if (look.flash > 0) { FX.glow(ctx, p.x + Math.cos(a) * 26, p.y + Math.sin(a) * 26, 18, p.weapon === 'freezer' ? '#b3e5fc' : '#ffe082', 0.9); look.flash -= v.dt; }
      ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.5;
      FX.disc(ctx, p.aimX, p.aimY, 8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(p.aimX - 12, p.aimY); ctx.lineTo(p.aimX - 4, p.aimY); ctx.moveTo(p.aimX + 4, p.aimY); ctx.lineTo(p.aimX + 12, p.aimY);
      ctx.moveTo(p.aimX, p.aimY - 12); ctx.lineTo(p.aimX, p.aimY - 4); ctx.moveTo(p.aimX, p.aimY + 4); ctx.lineTo(p.aimX, p.aimY + 12); ctx.stroke();
    }
    for (const b of st.bullets) {
      const col = b.friendly ? (b.slow ? '#b3e5fc' : '#fff8e1') : '#ff8a80', len = 0.03;
      ctx.strokeStyle = b.friendly ? (b.slow ? 'rgba(129,212,250,.4)' : 'rgba(255,224,130,.35)') : 'rgba(255,82,82,.35)'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - b.vx * len, b.y - b.vy * len); ctx.stroke();
      ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.stroke();
      if (!b.friendly) { FX.disc(ctx, b.x, b.y, 3); ctx.fillStyle = '#ff5252'; ctx.fill(); }
    }
    for (const pt of st.parts) { ctx.globalAlpha = Math.max(0, Math.min(1, pt.t * 2)); ctx.fillStyle = pt.color; FX.disc(ctx, pt.x, pt.y, 2); ctx.fill(); }
    ctx.globalAlpha = 1;
    FX.particles(ctx);
    ctx.restore();
    ctx.drawImage(layer('canopy', W, H, paintCanopy), 0, 0, W, H);
    if (!v.calm) { // drifting seeds in the light
      ctx.fillStyle = '#f0f4c3';
      for (let i = 0; i < 24; i++) { const x = (rnd(i) * W + v.t * (8 + rnd(i * 3) * 14)) % W, y = (rnd(i * 7) * H + Math.sin(v.t * 0.7 + i) * 14 + H) % H; ctx.globalAlpha = 0.3; ctx.fillRect(x, y, 2, 2); }
      ctx.globalAlpha = 1;
    }
    if (look.hurt > 0) { ctx.fillStyle = `rgba(200,20,20,${look.hurt})`; ctx.fillRect(0, 0, W, H); look.hurt = Math.max(0, look.hurt - v.dt); }
    hud(s);
    if (s.msg && s.msgT > 0 && s.msgT < 900) {
      ctx.globalAlpha = Math.min(1, s.msgT * 2);
      ctx.font = `900 14px ${FONT}`; const tw = ctx.measureText(s.msg).width + 30;
      FX.box(ctx, W / 2 - tw / 2, H - 46, tw, 28, 14); FX.ink(ctx, 'rgba(8,20,8,.85)', 1.5, 'rgba(165,214,167,.6)');
      FX.text(ctx, s.msg, W / 2, H - 31.5, { size: 14, weight: 900, font: FONT, color: '#ffd54f' });
      ctx.globalAlpha = 1;
    }
  }

  function hud(s) {
    const st = s.s, p = st.player, gun = D.PLAYER.guns[p.weapon];
    ctx.fillStyle = FX.fade(ctx, 0, 0, 0, 34, ['rgba(14,28,12,.96)', 'rgba(8,16,8,.9)']); ctx.fillRect(0, 0, W, 34);
    ctx.fillStyle = '#5d7a3a'; ctx.fillRect(0, 34, W, 1.5);
    FX.text(ctx, 'BROCK', 10, 12, { size: 11, weight: 900, font: FONT, align: 'left', color: '#a5d6a7' });
    for (let i = 0; i < D.MISSION.waves; i++) { FX.box(ctx, 10 + i * 13, 22, 10, 6, 3); ctx.fillStyle = i < st.wave - 1 ? '#66bb6a' : i === st.wave - 1 ? '#ffd54f' : '#2e4a24'; ctx.fill(); }
    FX.text(ctx, `kills ${st.kills}`, 80, 25, { size: 10, weight: 700, font: FONT, align: 'left', color: '#c5e1a5' });
    FX.text(ctx, String(s.score).padStart(6, '0'), W / 2, 17, { size: 18, weight: 900, font: FONT, color: '#ffd54f', line: INK, width: 3 });
    FX.text(ctx, 'HP', W - 186, 9, { size: 8, weight: 900, font: FONT, align: 'left', color: '#c5e1a5' });
    FX.text(ctx, 'AR', W - 186, 19, { size: 8, weight: 900, font: FONT, align: 'left', color: '#90caf9' });
    FX.bar(ctx, W - 172, 4, 80, 8, p.hp / D.PLAYER.maxHp, p.hp > 30 ? ['#b9f6ca', '#43a047'] : ['#ff8a80', '#c62828']);
    FX.bar(ctx, W - 172, 14, 80, 8, p.armor / D.PLAYER.maxArmor, ['#bbdefb', '#1e88e5']);
    const ammo = p.weapon === 'pistol' ? '∞' : String(p.ammo[p.weapon]);
    FX.text(ctx, gun.name, W - 10, 11, { size: 10, weight: 900, font: FONT, align: 'right', color: '#eceff1', fit: 82 });
    FX.text(ctx, ammo, W - 10, 25, { size: 12, weight: 900, font: FONT, align: 'right', color: p.weapon === 'freezer' ? '#81d4fa' : '#ffe082' });
  }

  /** Win and lose panel over the last frame. */
  function overlay(title, sub, color) {
    ctx.fillStyle = 'rgba(4,10,4,.5)'; ctx.fillRect(0, 0, W, H);
    FX.box(ctx, 50, 220, W - 100, 160, 16); FX.ink(ctx, 'rgba(10,22,10,.92)', 2, color);
    FX.text(ctx, title, W / 2, 268, { size: 28, weight: 900, font: FONT, color, line: INK, width: 5, fit: W - 130 });
    FX.text(ctx, sub, W / 2, 306, { size: 15, weight: 700, font: FONT, color: '#eceff1' });
    ctx.globalAlpha = FX.view.calm ? 1 : 0.65 + Math.sin(FX.view.t * 3) * 0.35;
    FX.text(ctx, 'Press Enter', W / 2, 346, { size: 15, weight: 900, font: FONT, color: '#ffd54f' });
    ctx.globalAlpha = 1;
  }

  function title() {
    const v = begin(), t = v.t;
    ctx.drawImage(layer('floor', W, H, paintFloor), 0, 0, W, H);
    ctx.drawImage(layer('canopy', W, H, paintCanopy), 0, 0, W, H);
    ctx.fillStyle = 'rgba(4,12,4,.55)'; ctx.fillRect(0, 0, W, H);
    // the King Rex's head looming
    ctx.save(); ctx.translate(W / 2, 140); const sway = v.calm ? 0 : Math.sin(t) * 0.04; ctx.rotate(sway);
    FX.glow(ctx, 0, 0, 150, '#ff6f00', 0.2);
    FX.box(ctx, -86, -50, 172, 100, 40); FX.ink(ctx, FX.fade(ctx, 0, -50, 0, 50, ['#8bc34a', '#33691e']), 4, INK);
    ctx.fillStyle = '#1b2e0e'; FX.box(ctx, -70, 18, 140, 22, 10); ctx.fill();
    ctx.fillStyle = '#fff'; for (let i = 0; i < 9; i++) { FX.poly(ctx, [-62 + i * 15, 18, -55 + i * 15, 31, -48 + i * 15, 18]); ctx.fill(); }
    ctx.fillStyle = '#ff6f00'; FX.disc(ctx, -42, -16, 10, 7); ctx.fill(); FX.disc(ctx, 42, -16, 10, 7); ctx.fill();
    ctx.fillStyle = '#000'; FX.disc(ctx, -42, -16, 2.5, 6); ctx.fill(); FX.disc(ctx, 42, -16, 2.5, 6); ctx.fill();
    ctx.restore();
    FX.text(ctx, 'DINO CANYON', W / 2, 250, { size: 44, weight: 900, font: FONT, color: '#9ccc65', line: INK, width: 7 });
    FX.text(ctx, 'GUNNER', W / 2, 296, { size: 38, weight: 900, font: FONT, color: '#ffd54f', line: INK, width: 6 });
    FX.text(ctx, 'Five waves of dinosaurs · the canyon has teeth', W / 2, 330, { size: 13, weight: 700, font: FONT, color: '#c5e1a5', line: INK, width: 3 });
    FX.box(ctx, 44, 356, W - 88, 152, 14); FX.ink(ctx, 'rgba(8,18,8,.88)', 1.5, 'rgba(156,204,101,.5)');
    ['WASD move · mouse aim · Space / click fire · K knife', 'Q weapon: pistol / shotgun / rifle / sniper / freezer', 'Freezer shots slow the beasts', '5 waves — the last one is the King Rex']
      .forEach((l, i) => FX.text(ctx, l, W / 2, 384 + i * 30, { size: 13, font: FONT, color: '#eceff1', fit: W - 110 }));
    ctx.globalAlpha = v.calm ? 1 : 0.65 + Math.sin(t * 3) * 0.35;
    FX.text(ctx, 'Press Enter to hunt', W / 2, 570, { size: 20, weight: 900, font: FONT, color: '#ffd54f', line: INK, width: 4 });
    ctx.globalAlpha = 1;
  }

  return { init, draw, title, overlay };
})();
if (typeof module !== 'undefined') module.exports = RENDER;
