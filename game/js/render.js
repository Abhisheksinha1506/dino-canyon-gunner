'use strict';
// Dino Canyon Gunner — canvas renderer.
// Prehistoric canyon: layered jungle canopy, ferns and vines,
// dappled god-rays, compys/raptors/gunners/KING REX, tracer bullets,
// freezer cryo shots, knife slash, HUD.
const RENDER = (() => {
  const D = DATA, W = D.WORLD.w, H = D.WORLD.h;
  const FX = (typeof window !== 'undefined' ? window.FX : require('./fx.js'));
  let ctx, scroll = 0;
  const FERNS = [];
  for (let i = 0; i < 26; i++) FERNS.push({ x: (i * 83 + 40) % W, y: 330 + ((i * 167) % (H - 380)), s: 0.7 + (i % 4) * 0.18 });

  function init(cv) { ctx = cv.getContext('2d'); }

  function terrain(dt) {
    scroll += dt * 15;
    // canyon depth: dark jungle floor
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#0d2010'); sky.addColorStop(0.4, '#1b3a1b'); sky.addColorStop(1, '#224d22');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    // god-ray shafts
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 5; i++) {
      const rx = ((i * 110 + scroll * 8) % (W + 120)) - 60;
      const rg = ctx.createLinearGradient(rx, 0, rx + 60, H);
      rg.addColorStop(0, 'rgba(255,240,180,0.10)'); rg.addColorStop(1, 'rgba(255,240,180,0)');
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.moveTo(rx, 0); ctx.lineTo(rx + 40, 0); ctx.lineTo(rx + 110, H); ctx.lineTo(rx + 50, H); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    // canopy blobs
    for (let i = 0; i < 30; i++) {
      const cx = (i * 137 + scroll * 0.2) % (W + 80) - 40;
      const cy = 30 + ((i * 89) % 120);
      const cr = 26 + (i % 4) * 10;
      const cg = ctx.createRadialGradient(cx - 6, cy - 6, 4, cx, cy, cr);
      cg.addColorStop(0, i % 3 ? '#2e7d32' : '#388e3c'); cg.addColorStop(1, 'rgba(27,64,27,0)');
      ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(cx, cy, cr, 0, 7); ctx.fill();
    }
    // distant trees
    for (let i = 0; i < 12; i++) {
      const tx = (i * 149 + scroll * 0.4) % (W + 60) - 30;
      const ty = 300 + ((i * 211) % (H - 340));
      const ts = 0.7 + (i % 3) * 0.2;
      ctx.fillStyle = '#3e2723';
      ctx.fillRect(tx - 3 * ts, ty - 6, 6 * ts, 22 * ts);
      ctx.fillStyle = 'rgba(46,125,50,0.9)';
      ctx.beginPath(); ctx.arc(tx, ty - 16 * ts, 17 * ts, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(56,142,60,0.9)';
      ctx.beginPath(); ctx.arc(tx - 5 * ts, ty - 22 * ts, 11 * ts, 0, 7); ctx.fill();
    }
    // ferns / underbrush
    ctx.strokeStyle = '#2e7d32'; ctx.lineWidth = 1.5;
    for (const f of FERNS) {
      const sway = Math.sin(scroll * 0.05 + f.x) * 3;
      ctx.beginPath(); ctx.moveTo(f.x, f.y);
      for (let b = -2; b <= 2; b++) {
        ctx.quadraticCurveTo(f.x + b * 8 * f.s + sway, f.y - 8 * f.s, f.x + b * 12 * f.s + sway * 1.5, f.y - 16 * f.s);
      }
      ctx.stroke();
    }
    // jungle floor texture
    ctx.fillStyle = 'rgba(14,42,16,0.7)';
    for (let i = 0; i < 40; i++) {
      const x = (i * 173 + scroll * 0.3) % W, y = (i * 97) % H;
      ctx.beginPath(); ctx.ellipse(x, y, 14, 6, i, 0, 7); ctx.fill();
    }
    // vines hanging
    ctx.strokeStyle = 'rgba(46,107,46,0.7)'; ctx.lineWidth = 2;
    for (let i = 0; i < 12; i++) {
      const x = (i * 89 + scroll * 0.5) % W;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.quadraticCurveTo(x + 20, H / 2, x - 10 + Math.sin(scroll * 0.03 + i) * 6, H); ctx.stroke();
    }
    // ground shadow
    const gg = ctx.createLinearGradient(0, H - 80, 0, H);
    gg.addColorStop(0, 'rgba(0,0,0,0)'); gg.addColorStop(1, 'rgba(6,16,8,0.6)');
    ctx.fillStyle = gg; ctx.fillRect(0, H - 80, W, 80);
  }

  function draw(s, dt) {
    terrain(dt);
    const st = s.s; if (!st) return;
    const shx = st.shake ? (Math.random() - 0.5) * st.shake * 4 : 0;
    const shy = st.shake ? (Math.random() - 0.5) * st.shake * 4 : 0;
    ctx.save(); ctx.translate(shx, shy);

    // ---- pickups ----
    for (const u of st.powerups) {
      const pulse = 1 + Math.sin(performance.now() / 300 + u.x) * 0.15;
      ctx.globalAlpha = Math.min(1, u.t / 2);
      FX.glow(ctx, u.x, u.y, 16, u.color, 0.6);
      ctx.save(); ctx.translate(u.x, u.y); ctx.scale(pulse, pulse);
      const g = ctx.createRadialGradient(-2, -2, 1, 0, 0, 10);
      g.addColorStop(0, '#fff'); g.addColorStop(0.5, u.color); g.addColorStop(1, 'rgba(0,0,0,0.3)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 9, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.restore();
      ctx.fillStyle = '#000'; ctx.font = 'bold 7px monospace'; ctx.textAlign = 'center';
      ctx.fillText(u.label, u.x, u.y + 2.5);
      ctx.globalAlpha = 1;
    }

    // ---- bullets ----
    for (const b of st.bullets) {
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(Math.atan2(b.vy, b.vx));
      if (b.friendly) {
        if (b.slow) {
          FX.glow(ctx, 0, 0, 12, '#80d8ff', 0.9);
          ctx.strokeStyle = '#80d8ff'; ctx.lineWidth = 3; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(4, 0); ctx.stroke();
          ctx.fillStyle = '#e1f5fe'; ctx.beginPath(); ctx.arc(4, 0, 3, 0, 7); ctx.fill();
          ctx.fillStyle = 'rgba(224,247,255,0.8)';
          ctx.fillRect(-4, -6, 1.5, 3); ctx.fillRect(-1, -8, 1.5, 3); ctx.fillRect(2, -7, 1.5, 3);
        } else {
          FX.glow(ctx, 0, 0, 10, '#ffd54f', 0.9);
          ctx.strokeStyle = '#ffd54f'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(-11, 0); ctx.lineTo(4, 0); ctx.stroke();
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(4, 0, 2.5, 0, 7); ctx.fill();
        }
      } else {
        FX.glow(ctx, 0, 0, 9, '#ff5252', 0.9);
        ctx.fillStyle = '#ff1744'; ctx.beginPath(); ctx.arc(0, 0, 3.5, 0, 7); ctx.fill();
        ctx.fillStyle = '#ffcdd2'; ctx.beginPath(); ctx.arc(-1, 0, 1.5, 0, 7); ctx.fill();
      }
      ctx.restore();
    }

    // ---- enemies ----
    for (const e of st.enemies) {
      if (e.dead) continue;
      const t = D.ENEMIES[e.type];
      const blink = e.hitT > 0 && Math.floor(e.hitT * 18) % 2 === 0;
      const frozen = e.slow > 0;
      const col = blink ? '#fff' : frozen ? '#b3e5fc' : t.color;
      const a = Math.atan2(st.player.y - e.y, st.player.x - e.x);
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath(); ctx.ellipse(e.x, e.y + t.r * 0.8, t.r * 1.1, t.r * 0.4, 0, 0, 7); ctx.fill();
      ctx.save(); ctx.translate(e.x, e.y);
      if (e.type === 'rex') {
        // KING REX: massive theropod
        ctx.rotate(a);
        const rg = ctx.createLinearGradient(-t.r, -t.r * 0.7, t.r, t.r * 0.7);
        rg.addColorStop(0, frozen ? '#b3e5fc' : '#558b2f'); rg.addColorStop(1, frozen ? '#e1f5fe' : '#1b5e20');
        ctx.fillStyle = rg;
        ctx.beginPath(); ctx.ellipse(0, 0, t.r * 1.15, t.r * 0.75, 0, 0, 7); ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 2.5; ctx.stroke();
        // tail
        ctx.beginPath(); ctx.moveTo(-t.r * 1.1, 0); ctx.quadraticCurveTo(-t.r * 1.9, -t.r * 0.4 + Math.sin(st.time * 2) * 6, -t.r * 2.2, 0); ctx.lineTo(-t.r * 1.9, t.r * 0.3); ctx.closePath(); ctx.fill();
        // head + jaw
        ctx.beginPath(); ctx.ellipse(t.r * 0.95, -t.r * 0.35, t.r * 0.5, t.r * 0.38, 0, 0, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = frozen ? '#e1f5fe' : '#33691e';
        ctx.beginPath(); ctx.ellipse(t.r * 1.05, -t.r * 0.1, t.r * 0.42, t.r * 0.16, 0.3, 0, 7); ctx.fill();
        ctx.fillStyle = '#fff';
        for (let i = 0; i < 4; i++) {
          ctx.beginPath(); ctx.moveTo(t.r * (0.75 + i * 0.12), -t.r * 0.2); ctx.lineTo(t.r * (0.82 + i * 0.12), -t.r * 0.05); ctx.lineTo(t.r * (0.9 + i * 0.12), -t.r * 0.2); ctx.fill();
        }
        FX.glow(ctx, t.r * 0.85, -t.r * 0.5, 8, '#ff5252', 0.9);
        ctx.fillStyle = '#ff5252'; ctx.beginPath(); ctx.arc(t.r * 0.85, -t.r * 0.5, 3, 0, 7); ctx.fill();
        ctx.strokeStyle = frozen ? '#b3e5fc' : '#1b5e20'; ctx.lineWidth = 6; ctx.lineCap = 'round';
        const stomp = Math.sin(st.time * 6) * 4;
        ctx.beginPath(); ctx.moveTo(t.r * 0.4, t.r * 0.5); ctx.lineTo(t.r * 0.4 + stomp * 0.4, t.r * 1.3); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-t.r * 0.3, t.r * 0.5); ctx.lineTo(-t.r * 0.3 - stomp * 0.4, t.r * 1.3); ctx.stroke();
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(t.r * 0.7, t.r * 0.2); ctx.lineTo(t.r * 0.85, t.r * 0.55); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(t.r * 0.55, t.r * 0.3); ctx.lineTo(t.r * 0.7, t.r * 0.6); ctx.stroke();
      } else if (e.type === 'raptor') {
        ctx.rotate(a);
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.ellipse(0, 0, t.r * 1.3, t.r * 0.55, 0, 0, 7); ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 2; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-t.r * 1.2, 0); ctx.lineTo(-t.r * 2.1, -t.r * 0.6); ctx.lineTo(-t.r * 2.1, t.r * 0.6); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.arc(t.r * 1.2, -t.r * 0.25, t.r * 0.38, 0, 7); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(t.r * 1.0, -t.r * 0.55); ctx.lineTo(t.r * 1.35, -t.r * 0.9); ctx.lineTo(t.r * 1.5, -t.r * 0.5); ctx.fill();
        ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.lineCap = 'round';
        const lp = Math.sin(st.time * 18 + e.weave) * 4;
        ctx.beginPath(); ctx.moveTo(t.r * 0.5, t.r * 0.3); ctx.lineTo(t.r * 0.5 + lp, t.r * 0.95); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-t.r * 0.4, t.r * 0.3); ctx.lineTo(-t.r * 0.4 - lp, t.r * 0.95); ctx.stroke();
        FX.glow(ctx, t.r * 1.3, -t.r * 0.35, 6, '#ffeb3b', 0.9);
        ctx.fillStyle = '#ffeb3b'; ctx.beginPath(); ctx.arc(t.r * 1.3, -t.r * 0.35, 2, 0, 7); ctx.fill();
      } else if (e.type === 'gunner') {
        ctx.rotate(a);
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.arc(0, 0, t.r, 0, 7); ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = '#4e342e';
        ctx.beginPath(); ctx.ellipse(0, -t.r * 0.6, t.r * 1.05, t.r * 0.28, 0, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.arc(0, -t.r * 0.65, t.r * 0.55, Math.PI, 0); ctx.fill();
        ctx.fillStyle = '#3e2723';
        ctx.fillRect(t.r * 0.1, -t.r * 0.25, t.r * 0.8, t.r * 0.45);
        ctx.fillStyle = '#ff5252';
        ctx.beginPath(); ctx.arc(t.r * 0.6, -t.r * 0.05, 2, 0, 7); ctx.fill();
        ctx.strokeStyle = '#263238'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(t.r * 0.3, t.r * 0.3); ctx.lineTo(t.r * 1.6, t.r * 0.1); ctx.stroke();
      } else {
        // compy: tiny scavenger
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.arc(0, 0, t.r, 0, 7); ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.beginPath(); ctx.arc(t.r * 0.5, -t.r * 0.4, t.r * 0.45, 0, 7); ctx.fill();
        ctx.fillStyle = '#5d4037';
        ctx.beginPath(); ctx.moveTo(t.r * 0.4, -t.r * 0.8); ctx.lineTo(t.r * 0.7, -t.r * 1.2); ctx.lineTo(t.r * 0.9, -t.r * 0.75); ctx.fill();
        ctx.strokeStyle = col; ctx.lineWidth = 1.5;
        const cp = Math.sin(st.time * 20 + e.weave) * 2;
        for (const lx of [-t.r * 0.5, 0, t.r * 0.5]) {
          ctx.beginPath(); ctx.moveTo(lx, t.r * 0.5); ctx.lineTo(lx + cp * 0.4, t.r * 1.0); ctx.stroke();
        }
        ctx.fillStyle = '#ffeb3b';
        ctx.beginPath(); ctx.arc(t.r * 0.6, -t.r * 0.5, 1.5, 0, 7); ctx.fill();
      }
      ctx.restore();
      if (frozen) {
        ctx.strokeStyle = 'rgba(180,230,255,0.7)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(e.x, e.y, t.r + 4, 0, 7); ctx.stroke();
      }
      // hp bar
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(e.x - 14, e.y - t.r - 10, 28, 4);
      ctx.fillStyle = e.hp / e.maxHp > 0.35 ? '#66bb6a' : '#ef5350';
      ctx.fillRect(e.x - 14, e.y - t.r - 10, 28 * Math.max(0, e.hp / e.maxHp), 4);
    }

    // ---- player: Brock the hunter ----
    const p = st.player;
    if (!p.dead) {
      const blink = p.iframes > 0 && Math.floor(p.iframes * 15) % 2 === 0;
      ctx.globalAlpha = blink ? 0.4 : 1;
      const a = Math.atan2(p.aimY - p.y, p.aimX - p.x);
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath(); ctx.ellipse(p.x, p.y + 12, 11, 4.5, 0, 0, 7); ctx.fill();
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(a);
      ctx.fillStyle = '#4a3423';
      ctx.fillRect(-6, 8, 5, 7); ctx.fillRect(1, 8, 5, 7);
      const tg = ctx.createLinearGradient(0, -9, 0, 11);
      tg.addColorStop(0, '#5c7a4a'); tg.addColorStop(1, '#3e5732');
      ctx.fillStyle = tg;
      ctx.beginPath(); ctx.arc(0, 0, D.PLAYER.radius, 0, 7); ctx.fill();
      ctx.strokeStyle = '#2c3f22'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#8d6e63';
      ctx.beginPath(); ctx.ellipse(0, -D.PLAYER.radius * 0.65, D.PLAYER.radius * 1.1, 5, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -D.PLAYER.radius * 0.7, 7, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#bf360c';
      ctx.fillRect(-D.PLAYER.radius, -D.PLAYER.radius * 0.3, D.PLAYER.radius * 2, 4);
      const w = D.PLAYER.guns[p.weapon];
      ctx.strokeStyle = '#37474f'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(24, 0); ctx.stroke();
      ctx.strokeStyle = '#90a4ae'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(14, 6); ctx.stroke();
      if (w.slow) {
        ctx.fillStyle = '#80d8ff';
        ctx.beginPath(); ctx.arc(10, -4, 4, 0, 7); ctx.fill();
      }
      ctx.fillStyle = '#263238';
      ctx.beginPath(); ctx.arc(4, -3, 1.8, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(4, 3, 1.8, 0, 7); ctx.fill();
      ctx.restore();
      if (p.knifeCd <= 0) {
        ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2;
        const ka = a;
        ctx.beginPath(); ctx.arc(p.x, p.y, D.PLAYER.knifeRange * 0.8, ka - 0.7, ka + 0.7); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = 'rgba(255,213,79,0.3)'; ctx.setLineDash([3, 4]);
      ctx.beginPath(); ctx.moveTo(p.x + Math.cos(a) * 16, p.y + Math.sin(a) * 16);
      ctx.lineTo(p.x + Math.cos(a) * 48, p.y + Math.sin(a) * 48); ctx.stroke(); ctx.setLineDash([]);
    }

    // ---- particles ----
    for (const pt of st.parts) {
      ctx.globalAlpha = Math.max(0, Math.min(1, pt.t * 2));
      FX.glow(ctx, pt.x, pt.y, 8, pt.color, 0.5);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - 1.5, pt.y - 1.5, 3, 3);
    }
    ctx.globalAlpha = 1; ctx.restore();
    hud(s);
    if (s.msg && s.msgT > 0) {
      FX.panel(ctx, W / 2 - 130, H - 40, 260, 26, { radius: 8, fill: 'rgba(8,12,8,0.85)', border: '#ffd54f' });
      FX.text(ctx, s.msg, W / 2, H - 24, 12, '#ffd54f', { bold: true });
    }
    FX.vignette(ctx, W, H, 0.35);
  }

  function hud(s) {
    const st = s.s, p = st.player;
    FX.panel(ctx, 0, 0, W, 32, { radius: 0, fill: 'rgba(8,12,8,0.88)', border: 'rgba(102,187,106,0.35)' });
    FX.text(ctx, `BROCK  WAVE ${st.wave}/${D.MISSION.waves}`, 8, 12, 10, '#66bb6a', { align: 'left', bold: true });
    FX.text(ctx, `KILLS ${st.kills}`, 8, 25, 9, '#9ccc65', { align: 'left' });
    FX.text(ctx, `SCORE ${s.score}`, W / 2, 16, 12, '#ffd54f', { bold: true });
    const w = D.PLAYER.guns[p.weapon];
    FX.text(ctx, `${w.name} ${p.weapon === 'pistol' ? '∞' : p.ammo[p.weapon]}`, W - 8, 16, 10, '#b0bec5', { align: 'right' });
    FX.bar(ctx, W - 162, 3, 72, 6, Math.max(0, p.hp / D.PLAYER.maxHp), { fg: p.hp > 30 ? '#66bb6a' : '#ef5350', bg: 'rgba(30,40,20,0.7)' });
    FX.bar(ctx, W - 162, 12, 72, 6, Math.max(0, p.armor / D.PLAYER.maxArmor), { fg: '#42a5f5', bg: 'rgba(20,30,50,0.7)' });
    FX.text(ctx, 'HP', W - 170, 7, 8, '#78909c', { align: 'left' });
    FX.text(ctx, 'AR', W - 170, 16, 8, '#78909c', { align: 'left' });
  }

  return { init, draw, W, H };
})();
if (typeof module !== 'undefined') module.exports = RENDER;
