'use strict';
(function () {
  const cv = document.getElementById('game');
  RENDER.init(cv);
  const s = SIM.create();
  const inp = { up: false, down: false, left: false, right: false, fire: false, mouseFire: false, weaponKey: false, knife: false, aimX: 0, aimY: 0 };
  const keys = {};
  function sync() {
    inp.up = !!(keys.KeyW || keys.ArrowUp); inp.down = !!(keys.KeyS || keys.ArrowDown);
    inp.left = !!(keys.KeyA || keys.ArrowLeft); inp.right = !!(keys.KeyD || keys.ArrowRight);
    inp.fire = !!keys.Space; inp.mouseFire = mouse.down;
  }
  window.addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (e.code === 'KeyQ') inp.weaponKey = true;
    if (e.code === 'KeyK' || e.code === 'KeyV' || e.code === 'ShiftLeft') inp.knife = true;
    if (e.code === 'Enter' && (s.phase === 'title' || s.phase === 'win' || s.phase === 'lose')) SIM.start(s);
    sync();
  });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; sync(); });
  const mouse = { down: false };
  cv.addEventListener('mousemove', (e) => {
    const r = cv.getBoundingClientRect();
    inp.aimX = (e.clientX - r.left) * (480 / r.width);
    inp.aimY = (e.clientY - r.top) * (640 / r.height);
  });
  cv.addEventListener('mousedown', () => { mouse.down = true; sync(); });
  window.addEventListener('mouseup', () => { mouse.down = false; sync(); });
  function title() {
    RENDER.draw({ s: null }, 0);
    const ctx = cv.getContext('2d');
    ctx.fillStyle = 'rgba(6,10,6,0.8)'; ctx.fillRect(0, 0, 480, 640);
    FX.panel(ctx, 50, 100, 380, 400, { radius: 20, fill: 'rgba(10,20,10,0.92)', border: 'rgba(102,187,106,0.5)' });
    FX.text(ctx, 'DINO CANYON', 240, 168, 34, '#66bb6a', { bold: true, stroke: true });
    FX.text(ctx, 'GUNNER', 240, 206, 26, '#a5d6a7', { bold: true, stroke: true });
    FX.text(ctx, '— five waves of dinosaurs —', 240, 238, 12, '#ffd54f', { bold: true });
    FX.text(ctx, 'The canyon has teeth', 240, 262, 11, '#b0bec5');
    FX.text(ctx, 'WASD move · mouse aim · SPACE/click fire · K knife', 240, 310, 11, '#eceff1');
    FX.text(ctx, 'Q weapon: pistol/shotgun/rifle/sniper/freezer', 240, 330, 11, '#eceff1');
    FX.text(ctx, 'FREEZER shots slow the beasts', 240, 350, 11, '#80d8ff');
    FX.text(ctx, '5 waves — last one is the KING REX', 240, 370, 11, '#eceff1');
    FX.text(ctx, 'PRESS ENTER', 240, 448, 14, '#ffd54f', { bold: true });
  }
  function overlay(t, sub, color) {
    const ctx = cv.getContext('2d');
    FX.panel(ctx, 60, 236, 360, 168, { radius: 16, fill: 'rgba(8,14,8,0.92)', border: color });
    FX.text(ctx, t, 240, 292, 24, color, { bold: true, stroke: true });
    FX.text(ctx, sub, 240, 326, 14, '#eceff1');
    FX.text(ctx, 'ENTER', 240, 356, 12, '#ffd54f', { bold: true });
  }
  let last = performance.now();
  function frame(now) {
    const dt = (now - last) / 1000; last = now;
    if (s.phase === 'title') title();
    else {
      SIM.step(s, inp, dt); RENDER.draw(s, dt);
      if (s.phase === 'win') overlay('THE JUNGLE IS YOURS', `SCORE ${s.score}`, '#66bb6a');
      if (s.phase === 'lose') overlay('EXTINCT', `SCORE ${s.score}`, '#ef5350');
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
