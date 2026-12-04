'use strict';
/*
 * Horda Nocturna — Definitivas (ultis) de cada personaje: lógica, efectos y dibujo; y el render de cada fotograma.
 * Scripts clásicos que comparten el ámbito global: el orden de carga está en index.html.
 */

// ---------- Ultis ----------
// Cada personaje tiene una definitiva propia que se usa una sola vez por partida (Q / Espacio, Intro para J2,
// LB/RB/Y en el mando o el botón redondo de la pantalla). El anfitrión calcula el daño; el invitado solo ve la
// animación. Efectos de cine (zoom, franjas negras, fotogramas de impacto, congelado) y partículas propias,
// siempre con un número limitado de formas por fotograma para no bajar el rendimiento.
const ULT_DUR = { kraken: 3.2, jackpot: 3.6, charm: 2.8, blitz: 2.5, hole: 3.5, odin: 2.8 };
// La acción empieza cuando se va el cartel (antes, solo se carga el aura).
const ULT_DELAY = 0.9;
const ULT_COL = { kraken: '#4fc3ff', jackpot: '#ffd23f', charm: '#ff6fb5', blitz: '#7ff6ff', hole: '#a86bff', odin: '#ffb347' };
function seeded(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const ultDmg = p => (180 + 1.6 * G.time) * (p.stats.dmg || 1);
// Los jefes reciben como mucho un 7% de su vida por golpe de definitiva.
function ultHit(e, dmg, kx = 0, ky = 0, kb = 0) { hurt(e, e.boss ? Math.min(dmg, e.maxHp * 0.07) : dmg, kx, ky, kb); }
const once = (u, k, t) => (u.t >= t && !u.f[k] ? (u.f[k] = true) : false);
const inScreen = (e, x, y) => !e.dead && Math.abs(e.x - x) < VW / 2 + 40 && Math.abs(e.y - y) < VH / 2 + 40;
const ease = k => 1 - Math.pow(1 - Math.min(1, Math.max(0, k)), 3);
const backOut = k => { k = Math.min(1, Math.max(0, k)); const s = 2.2; return 1 + (s + 1) * Math.pow(k - 1, 3) + s * Math.pow(k - 1, 2); };

// Golpe fuerte: fotograma de impacto (colores invertidos y líneas radiales), temblor y un instante congelado.
function uImpact(x, y, power) {
  G.impact = { t: 0, x, y, p: power, seed: Math.random() * 1e6 | 0 };
  G.shake = Math.max(G.shake, 8 + 10 * power);
  if (power >= 0.8) G.hitstop = Math.max(G.hitstop || 0, 0.045 + 0.04 * power);
}
// Partículas de las ultis (con tope para no saturar).
function upart(o) { const a = G.uparts || (G.uparts = []); if (a.length < 380) { o.max = o.life; a.push(o); } }
function upBurst(x, y, n, o) {
  for (let i = 0; i < n; i++) {
    const a = o.a0 != null ? o.a0 + rand(-o.spread, o.spread) : rand(0, TAU), s = rand(o.s0, o.s1);
    upart({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s + (o.up || 0), g: o.g || 0, life: rand(o.l0, o.l1), size: rand(o.z0, o.z1),
      shape: o.shape, color: Array.isArray(o.color) ? o.color[i % o.color.length] : o.color, rot: rand(0, TAU), vr: rand(-12, 12), drag: o.drag || 0 });
  }
}

function tryUlt(idx) {
  if (!G || state !== 'play') return;
  const p = G.players[idx];
  if (!p || p.down || p.gone || p.ultUsed) return;
  if (G.online === 'guest') {
    // Si el anfitrión no la lanza (aún estaba en su cuenta atrás, ya nos veía caídos...), se puede volver a pedir.
    const now = performance.now();
    if (idx === G.localIdx && !(now - (p.ultReq || 0) < 1500)) { p.ultReq = now; Net.send({ t: 'ult' }); }
    return;
  }
  castUlt(p);
}

function castUlt(p) {
  if (p.ultUsed || p.down || p.gone || !p.ch.ult) return;
  p.ultUsed = true;
  p.inv = Math.max(p.inv, ULT_DUR[p.ch.ult.id] + ULT_DELAY + 0.5);
  const seed = Math.random() * 1e9 | 0;
  startUlt(p.ch.ult.id, p.idx, p.x, p.y, seed, p.face.x, p.face.y, true);
  netOut(['U', p.ch.ult.id, p.idx, Math.round(p.x), Math.round(p.y), seed, r1(p.face.x), r1(p.face.y)]);
  G.slowmo = 0.6;
}

function startUlt(kind, idx, x, y, seed, fx, fy, host) {
  const p = G.players[idx], rnd = seeded(seed);
  const u = { kind, idx, x, y, t: -ULT_DELAY, dur: ULT_DUR[kind], f: {}, host, fx: fx || 1, fy: fy || 0, seed, col: ULT_COL[kind] };
  const near = G.enemies.filter(e => inScreen(e, x, y));
  if (kind === 'kraken') {
    u.tents = [];
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * TAU + rnd() * 0.5, d = 150 + rnd() * 180, tx = x + Math.cos(a) * d, ty = y + Math.sin(a) * d;
      u.tents.push({ x: tx, y: ty, ox: Math.cos(a), oy: Math.sin(a), t0: 0.35 + i * 0.16, len: 125 + rnd() * 55, ph: rnd() * 6 });
    }
  } else if (kind === 'jackpot') {
    u.coins = [];
    for (let i = 0; i < 70; i++) u.coins.push({ x: x + (rnd() - 0.5) * VW * 0.95, y: y + (rnd() - 0.5) * VH * 0.95, t0: 1.1 + i * 0.03, sp: rnd() * 6 });
  } else if (kind === 'charm') {
    u.hearts = near.slice(0, 50).map(e => ({ x: e.x, y: e.y, d: rnd() * 0.4, s: 0.7 + rnd() * 0.6 }));
  } else if (kind === 'blitz') {
    const pts = [[x, y]], pool = near.slice();
    for (let i = 0; i < 9; i++) {
      if (pool.length) { const e = pool.splice(rnd() * pool.length | 0, 1)[0]; pts.push([e.x, e.y]); }
      else pts.push([x + (rnd() - 0.5) * VW * 0.8, y + (rnd() - 0.5) * VH * 0.8]);
    }
    pts.push([x, y]);
    u.pts = pts; u.seg = 1.8 / (pts.length - 1);
    // Rayos que salen de cada punto al pasar el fantasma.
    u.forks = pts.map(() => [0, 1, 2].map(() => ({ a: rnd() * TAU, l: 50 + rnd() * 70 })));
  } else if (kind === 'hole') {
    u.cx = x + u.fx * 170; u.cy = y + u.fy * 170;
    u.stars = Array.from({ length: 22 }, () => ({ a: rnd() * TAU, d: rnd(), s: 0.6 + rnd() }));
  }
  G.ults.push(u);
  G.cutin = { idx, t: 0, ch: p.ch, color: p.color, col: u.col };
  G.camFx = { t: 0, dur: u.dur + ULT_DELAY, amt: kind === 'blitz' || kind === 'charm' ? 0.12 : 0.2 };
  Sound.play('ult', 0.1);
  G.shake = Math.max(G.shake, 6);
  upBurst(x, y - 20, 26, { s0: 120, s1: 380, l0: 0.4, l1: 0.9, z0: 2, z1: 5, shape: 'spark', color: [u.col, '#ffffff'], drag: 3 });
}

function updateUlts(dt) {
  if (G.uparts && G.uparts.length) {
    for (const q of G.uparts) {
      if (q.drag) { const k = Math.max(0, 1 - q.drag * dt); q.vx *= k; q.vy *= k; }
      q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.rot += q.vr * dt; q.life -= dt;
      if (q.to && Math.hypot(q.to[0] - q.x, q.to[1] - q.y) < 18) q.life = 0;
    }
    G.uparts = G.uparts.filter(q => q.life > 0);
  }
  if (!G.ults || !G.ults.length) return;
  for (const u of G.ults) {
    u.t += dt;
    if (u.t >= u.dur) { u.dead = true; continue; }
    const p = G.players[u.idx];
    if (p && !p.down) { u.px = p.x; u.py = p.y; }
    DSRC = p ? { p, id: 'ult' } : null;
    if (u.t >= 0) ULT_TICK[u.kind](u, p, dt);
    // Aura del que lanza la ulti: chispas que suben.
    if (p && !p.down && Math.random() < dt * 30) upart({ x: p.x + rand(-14, 14), y: p.y + rand(-4, 10), vx: rand(-15, 15), vy: rand(-140, -70), g: 0, life: rand(0.4, 0.7), size: rand(2, 4), shape: 'spark', color: u.col, rot: 0, vr: 0 });
  }
  DSRC = null;
  G.ults = G.ults.filter(u => !u.dead);
}

const ULT_TICK = {
  kraken(u, p) {
    u.tents.forEach((k, i) => {
      if (!once(u, 's' + i, k.t0 + 0.45)) return;
      const hx = k.x + k.ox * k.len * 0.55, hy = k.y + k.oy * k.len * 0.4;
      if (i === 0 || i === u.tents.length - 1) uImpact(hx, hy, 0.8); else G.shake = Math.max(G.shake, 9);
      upBurst(hx, hy, 16, { a0: -Math.PI / 2, spread: 1.1, s0: 200, s1: 480, g: 1100, l0: 0.5, l1: 0.9, z0: 3, z1: 6, shape: 'drop', color: ['#bff0ff', '#7fd3ff', '#ffffff'] });
      if (!u.host) return;
      query(hx, hy, 105, e => ultHit(e, ultDmg(p), k.ox, k.oy, 320));
      sfx('boom', 0.06);
    });
  },
  jackpot(u, p) {
    const mx = u.px ?? u.x, my = (u.py ?? u.y) - 130;
    if (once(u, 'win', 1.0)) {
      uImpact(mx, my, 1);
      upBurst(mx, my, 90, { a0: -Math.PI / 2, spread: 1.4, s0: 250, s1: 620, g: 700, l0: 1.0, l1: 1.8, z0: 4, z1: 8, shape: 'confetti', color: ['#ff4d6a', '#ffd23f', '#5ef08f', '#4fc3ff', '#c38bff', '#ffffff'], drag: 1.2 });
      upBurst(mx, my, 26, { a0: -Math.PI / 2, spread: 0.8, s0: 300, s1: 560, g: 900, l0: 0.9, l1: 1.4, z0: 7, z1: 10, shape: 'coin', color: '#ffd23f' });
      if (u.host) sfx('evolve', 0.2);
    }
    for (let i = 0; i < u.coins.length; i++) {
      const c = u.coins[i];
      if (!once(u, 'c' + i, c.t0 + 0.45)) continue;
      if (i % 2 === 0) upBurst(c.x, c.y, 4, { a0: -Math.PI / 2, spread: 1.3, s0: 90, s1: 200, g: 500, l0: 0.25, l1: 0.45, z0: 2, z1: 3, shape: 'spark', color: '#fff3a0' });
      if (!u.host) continue;
      query(c.x, c.y, 55, e => ultHit(e, ultDmg(p) * 0.55));
      if (i % 6 === 0) sfx('gem', 0.03);
    }
    if (u.host && once(u, 'gold', 3.1)) for (let i = 0; i < 18; i++) dropCoin(u.x + rand(-160, 160), u.y + rand(-120, 120));
  },
  charm(u, p) {
    if (!once(u, 'hit', 0.2)) return;
    const cx = u.px ?? u.x, cy = u.py ?? u.y;
    uImpact(cx, cy, 1.1);
    upBurst(cx, cy - 20, 50, { s0: 200, s1: 700, l0: 0.6, l1: 1.1, z0: 5, z1: 10, shape: 'star', color: ['#ffffff', '#ffe4f2', '#ffd75e'], drag: 2 });
    upBurst(cx, cy - 20, 24, { s0: 150, s1: 450, l0: 0.8, l1: 1.3, z0: 8, z1: 14, shape: 'heart', color: ['#ff5fa8', '#ff8cc6'], drag: 2, up: -60 });
    if (!u.host) return;
    let pops = 0;
    for (const e of G.enemies) {
      if (!inScreen(e, u.x, u.y)) continue;
      const raw = ultDmg(p) * 1.2, d = e.boss ? Math.min(raw, e.maxHp * 0.07) : raw;
      hurt(e, d, 0, 0, 0, true);
      addText(e.x + rand(-6, 6), e.y - e.r - 8, '💖' + Math.round(d), '#ff6fb5');
      if (e.dead) {
        // Los que caen estallan en corazones.
        if (pops++ < 45) upBurst(e.x, e.y, 3, { s0: 80, s1: 220, l0: 0.6, l1: 1.0, z0: 6, z1: 10, shape: 'heart', color: ['#ff5fa8', '#ff8cc6'], up: -80, drag: 2 });
      } else if (e.boss) e.slow = Math.max(e.slow, 3);
      else { e.charmT = 5; e.frz = 0; e.fuse = -1; e.mode = 0; e.dashT = 0; }
    }
  },
  blitz(u, p) {
    for (let i = 1; i < u.pts.length; i++) {
      if (!once(u, 'g' + i, 0.15 + i * u.seg)) continue;
      const [x0, y0] = u.pts[i - 1], [x1, y1] = u.pts[i];
      upBurst(x1, y1, 14, { s0: 150, s1: 420, l0: 0.25, l1: 0.5, z0: 2, z1: 4, shape: 'spark', color: ['#ffffff', '#9ff7ff', '#5ad1ff'], drag: 2 });
      G.shake = Math.max(G.shake, 6);
      if (!u.host) continue;
      const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
      query((x0 + x1) / 2, (y0 + y1) / 2, L / 2 + 40, e => {
        const rx = e.x - x0, ry = e.y - y0, along = rx * ux + ry * uy, across = rx * uy - ry * ux;
        if (along < -30 || along > L + 30 || Math.abs(across) > 48 + e.r) return;
        ultHit(e, ultDmg(p) * 0.7, Math.sign(across) * uy, -Math.sign(across) * ux, 260);
      });
      sfx('zap', 0.05);
    }
    // Tajo final: todo lo que tocó el rayo estalla a la vez.
    if (once(u, 'cut', 2.0)) {
      uImpact(u.x, u.y, 1.2);
      for (let i = 1; i < u.pts.length - 1; i++) upBurst(u.pts[i][0], u.pts[i][1], 6, { s0: 100, s1: 300, l0: 0.3, l1: 0.6, z0: 2, z1: 4, shape: 'spark', color: '#ffffff', drag: 2 });
      if (u.host) {
        for (let i = 1; i < u.pts.length - 1; i++) query(u.pts[i][0], u.pts[i][1], 70, e => ultHit(e, ultDmg(p) * 0.5));
        sfx('slash', 0.05);
      }
    }
  },
  hole(u, p, dt) {
    if (u.t > 0.2 && u.t < 2.6) {
      // Rocas y restos que se traga el agujero.
      if (Math.random() < dt * 22) {
        const a = rand(0, TAU), d = rand(300, 420), sx = u.cx + Math.cos(a) * d, sy = u.cy + Math.sin(a) * d;
        const sp = rand(260, 420), dx = u.cx - sx, dy = u.cy - sy, l = Math.hypot(dx, dy);
        upart({ x: sx, y: sy, vx: dx / l * sp - dy / l * 120, vy: dy / l * sp + dx / l * 120, g: 0, life: 1.6, size: rand(4, 8), shape: 'rock', color: '#6b5a7a', rot: rand(0, TAU), vr: rand(-8, 8), to: [u.cx, u.cy] });
      }
      if (u.host) {
        query(u.cx, u.cy, 440, e => {
          if (e.boss) return;
          const dx = u.cx - e.x, dy = u.cy - e.y, d = Math.hypot(dx, dy) || 1, sp = Math.min(d, (120 + 420 * (1 - d / 460)) * dt);
          e.x += dx / d * sp; e.y += dy / d * sp;
        });
        u.tick = (u.tick || 0) - dt;
        if (u.tick <= 0) { u.tick = 0.25; query(u.cx, u.cy, 95, e => ultHit(e, ultDmg(p) * 0.12)); }
      }
    }
    if (once(u, 'boom', 2.75)) {
      uImpact(u.cx, u.cy, 1.3);
      upBurst(u.cx, u.cy, 70, { s0: 250, s1: 900, l0: 0.6, l1: 1.2, z0: 3, z1: 7, shape: 'star', color: ['#ffffff', '#ff9a3d', '#ff5fd2', '#8f6bff', '#7ff6ff'], drag: 1.5 });
      if (!u.host) return;
      query(u.cx, u.cy, 320, e => {
        const kx = e.x - u.cx, ky = e.y - u.cy, l = Math.hypot(kx, ky) || 1;
        ultHit(e, ultDmg(p) * 1.3, kx / l, ky / l, 520);
      });
      sfx('boom', 0.05);
    }
  },
  odin(u, p) {
    if (once(u, 'slam', 0.85)) {
      uImpact(u.x, u.y, 1.4);
      upBurst(u.x, u.y, 40, { a0: -Math.PI / 2, spread: 1.3, s0: 300, s1: 700, g: 1300, l0: 0.7, l1: 1.2, z0: 5, z1: 11, shape: 'rock', color: ['#8a7560', '#6b5a48', '#a8927a'] });
      upBurst(u.x, u.y, 30, { s0: 200, s1: 500, l0: 0.6, l1: 1.0, z0: 10, z1: 18, shape: 'dust', color: '#cbb89c', drag: 3 });
      upBurst(u.x, u.y, 24, { s0: 300, s1: 800, l0: 0.3, l1: 0.6, z0: 2, z1: 4, shape: 'spark', color: ['#ffffff', '#ffd27a'], drag: 2 });
      if (u.host) {
        query(u.x, u.y, 360, e => {
          const kx = e.x - u.x, ky = e.y - u.y, l = Math.hypot(kx, ky) || 1;
          ultHit(e, ultDmg(p) * 1.3, kx / l, ky / l, 600);
          if (!e.boss) e.frz = Math.max(e.frz, 1.2);
        });
        sfx('boom', 0.05);
      }
    }
    for (let i = 0; i < 6; i++) {
      if (!once(u, 'b' + i, 1.0 + i * 0.09) || !u.host) continue;
      const t = nearest(u.x, u.y, 8, 420)[i];
      if (!t) continue;
      const seed = Math.random() * 1000 | 0, R = 60;
      G.effects.push({ type: 'bolt', x: t.x, y: t.y, R, life: 0.3, max: 0.3, seed, ev: true });
      netOut(['z', Math.round(t.x), Math.round(t.y), R, seed, 1]);
      query(t.x, t.y, R, e => ultHit(e, ultDmg(p) * 0.5));
      sfx('zap', 0.05);
    }
  },
};

// ----- Dibujo de las ultis -----
// Rayo en zigzag (determinista con la semilla para que no tiemble demasiado).
function jagged(x0, y0, x1, y1, n, amp, rnd) {
  ctx.moveTo(x0, y0);
  for (let i = 1; i < n; i++) { const k = i / n; ctx.lineTo(x0 + (x1 - x0) * k + (rnd() - 0.5) * amp, y0 + (y1 - y0) * k + (rnd() - 0.5) * amp); }
  ctx.lineTo(x1, y1);
}
function magicCircle(x, y, R, t, col, a) {
  ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.55);
  ctx.globalAlpha = a; ctx.strokeStyle = col; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.stroke();
  ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, R * 0.86, 0, TAU); ctx.stroke();
  ctx.rotate(t * 0.8);
  ctx.beginPath();
  for (let i = 0; i < 6; i++) { const a0 = i / 6 * TAU, a1 = ((i + 2) % 6) / 6 * TAU; ctx.moveTo(Math.cos(a0) * R * 0.86, Math.sin(a0) * R * 0.86); ctx.lineTo(Math.cos(a1) * R * 0.86, Math.sin(a1) * R * 0.86); }
  ctx.stroke();
  ctx.rotate(-t * 1.6);
  ctx.fillStyle = col; ctx.font = `900 ${R * 0.13}px ${FONT_U}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const runes = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃ';
  for (let i = 0; i < 12; i++) { const an = i / 12 * TAU; ctx.save(); ctx.translate(Math.cos(an) * R * 0.93, Math.sin(an) * R * 0.93); ctx.rotate(an + Math.PI / 2); ctx.fillText(runes[i], 0, 0); ctx.restore(); }
  ctx.restore(); ctx.globalAlpha = 1;
}

function drawUltsGround() {
  if (!G.ults) return;
  for (const u of G.ults) {
    const t = u.t, p = G.players[u.idx];
    // Aura bajo el que lanza la ulti.
    if (p && !p.down) {
      const k = Math.max(0, Math.min(1, (t + ULT_DELAY) * 4, (u.dur - t) * 3)), pu = 0.5 + 0.5 * Math.sin(t * 14);
      ctx.globalAlpha = 0.55 * k; ctx.strokeStyle = u.col; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(p.x, p.y + p.r * 0.95, p.r * (1.6 + pu * 0.3), p.r * (0.55 + pu * 0.1), 0, 0, TAU); ctx.stroke();
      ctx.globalAlpha = 0.18 * k; ctx.fillStyle = u.col;
      ctx.beginPath(); ctx.ellipse(p.x, p.y + p.r * 0.95, p.r * 2.2, p.r * 0.75, 0, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1;
    }
    if (t < 0) continue;
    if (u.kind === 'kraken') {
      const a = Math.min(1, t * 3, (u.dur - t) * 2);
      ctx.save(); ctx.translate(u.x, u.y); ctx.scale(1, 0.55);
      ctx.globalAlpha = 0.55 * a; ctx.fillStyle = '#0a3352';
      ctx.beginPath(); ctx.arc(0, 0, 170, 0, TAU); ctx.fill();
      ctx.rotate(-t * 4);
      ctx.strokeStyle = '#7fd3ff'; ctx.lineWidth = 4; ctx.globalAlpha = 0.75 * a;
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(0, 0, 36 + i * 28, i, i + 3.4); ctx.stroke(); }
      ctx.strokeStyle = '#e8fbff'; ctx.lineWidth = 2;
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(0, 0, 50 + i * 28, i + 3.6, i + 4.6); ctx.stroke(); }
      ctx.restore();
      // Ojo gigante del kraken que se abre en el centro del remolino.
      const open = Math.min(ease((t - 0.25) / 0.35), Math.max(0, (u.dur - 0.3 - t) / 0.3)) * (t > 0.25 ? 1 : 0);
      if (open > 0.02) {
        const ew = 70, eh = 34 * open, look = Math.sin(t * 2) * 14;
        ctx.save(); ctx.translate(u.x, u.y);
        ctx.globalAlpha = a;
        ctx.fillStyle = '#ffe14d'; ctx.beginPath(); ctx.ellipse(0, 0, ew, eh, 0, 0, TAU); ctx.fill(); ink(4);
        ctx.fillStyle = '#ff9a1a'; ctx.beginPath(); ctx.ellipse(look, 0, ew * 0.42, Math.min(eh, 30), 0, 0, TAU); ctx.fill();
        ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(look, 0, 7, Math.min(eh * 0.9, 26), 0, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.arc(look - 12, -eh * 0.35, 5, 0, TAU); ctx.fill();
        ctx.restore(); ctx.globalAlpha = 1;
      }
      for (const k of u.tents) {
        const lt = t - k.t0 + 0.2;
        if (lt < 0) continue;
        const pa = Math.min(1, lt * 4, (u.dur - t) * 3);
        ctx.globalAlpha = 0.75 * pa; ctx.fillStyle = '#0b2f4a';
        ctx.beginPath(); ctx.ellipse(k.x, k.y, 48, 19, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#9fe2ff'; ctx.lineWidth = 2;
        for (let i = 0; i < 2; i++) { const rp = ((lt * 50 + i * 15) % 30); ctx.beginPath(); ctx.ellipse(k.x, k.y, 48 + rp, 19 + rp * 0.4, 0, 0, TAU); ctx.stroke(); }
        ctx.globalAlpha = 1;
      }
    } else if (u.kind === 'hole') {
      const a = Math.min(1, t * 2), R = 280 * a * (t < 2.75 ? 1 : Math.max(0, 1 - (t - 2.75) * 3));
      ctx.globalAlpha = 0.4; ctx.fillStyle = '#12051f';
      ctx.beginPath(); ctx.arc(u.cx, u.cy, R, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
      // Anillos de gravedad que se cierran hacia el centro.
      if (t < 2.75) for (let i = 0; i < 4; i++) {
        const k = 1 - ((t * 0.9 + i / 4) % 1);
        ctx.strokeStyle = `rgba(190,140,255,${0.5 * (1 - k)})`; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(u.cx, u.cy, 60 + k * 320, (60 + k * 320) * 0.7, 0, 0, TAU); ctx.stroke();
      }
    } else if (u.kind === 'odin') {
      magicCircle(u.x, u.y, 230, t, '#ffcf6a', Math.min(1, t * 3, (u.dur - t) * 2) * 0.8);
      if (t > 0.85) {
        // Grietas de fuego en el suelo que se van apagando.
        const k = 1 - (t - 0.85) / (u.dur - 0.85), rnd = seeded(7);
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        for (const [w, c] of [[9 * k + 2, `rgba(255,90,30,${0.5 * k})`], [4 * k + 1, `rgba(255,220,120,${0.95 * k})`]]) {
          const r2 = seeded(7);
          ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath();
          for (let i = 0; i < 14; i++) {
            let a = i / 14 * TAU + r2() * 0.3, x = u.x, y = u.y;
            ctx.moveTo(x, y);
            for (let j = 0; j < 6; j++) { a += (r2() - 0.5) * 0.7; x += Math.cos(a) * 58; y += Math.sin(a) * 58 * 0.6; ctx.lineTo(x, y); }
          }
          ctx.stroke();
        }
        void rnd;
        ctx.lineCap = 'butt';
        ctx.fillStyle = `rgba(40,25,15,${0.55 * k})`;
        ctx.beginPath(); ctx.ellipse(u.x, u.y, 100, 44, 0, 0, TAU); ctx.fill();
      } else {
        const k = t / 0.85;
        ctx.fillStyle = `rgba(0,0,0,${0.15 + 0.4 * k})`;
        ctx.beginPath(); ctx.ellipse(u.x, u.y, 40 + 80 * k, (40 + 80 * k) * 0.4, 0, 0, TAU); ctx.fill();
      }
    }
  }
}

function heartPath(x, y, s) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.35);
  ctx.bezierCurveTo(x - s * 1.1, y - s * 0.4, x - s * 0.5, y - s * 1.1, x, y - s * 0.45);
  ctx.bezierCurveTo(x + s * 0.5, y - s * 1.1, x + s * 1.1, y - s * 0.4, x, y + s * 0.35);
}

function drawTentacle(k, t, dur) {
  const lt = t - k.t0;
  if (lt < 0) return;
  // Sube (0-0.35 s), se retuerce y golpea el suelo hacia fuera (0.45 s) y se hunde al final.
  const rise = backOut(lt / 0.35), slam = ease((lt - 0.3) / 0.15), sink = Math.max(0, 1 - (dur - t) * 3);
  const L = k.len * rise * (1 - sink), N = 12, phi = slam * Math.PI / 2;
  const pts = [];
  let x = k.x, y = k.y;
  for (let i = 0; i <= N; i++) {
    const s = i / N, a = phi * Math.pow(s, 0.6) + Math.sin(t * 9 + s * 5 + k.ph) * 0.35 * (1 - slam) * s;
    const vx = k.ox * Math.sin(a), vy = -Math.cos(a) + k.oy * Math.sin(a) * 0.7;
    pts.push([x, y, (1 - s) * 14 + 3]);
    x += vx * L / N; y += vy * L / N;
  }
  ctx.fillStyle = INK;
  for (const [px, py, r] of pts) { ctx.beginPath(); ctx.arc(px, py, r + 2.4, 0, TAU); ctx.fill(); }
  ctx.fillStyle = '#8e3fc2';
  for (const [px, py, r] of pts) { ctx.beginPath(); ctx.arc(px, py, r, 0, TAU); ctx.fill(); }
  ctx.fillStyle = '#c98af0';
  for (const [px, py, r] of pts) { ctx.beginPath(); ctx.arc(px - r * 0.3, py - r * 0.3, r * 0.45, 0, TAU); ctx.fill(); }
  ctx.fillStyle = '#ffe1f7';
  for (let i = 1; i < pts.length - 1; i += 2) { const [px, py, r] = pts[i]; ctx.beginPath(); ctx.arc(px + r * 0.35, py + r * 0.2, r * 0.3, 0, TAU); ctx.fill(); }
  if (lt > 0.42 && lt < 0.75) {
    const s = (lt - 0.42) / 0.33;
    ctx.strokeStyle = `rgba(200,245,255,${1 - s})`; ctx.lineWidth = 8 * (1 - s) + 1;
    ctx.beginPath(); ctx.ellipse(k.x + k.ox * k.len * 0.55, k.y + k.oy * k.len * 0.4, 30 + 110 * s, (30 + 110 * s) * 0.5, 0, 0, TAU); ctx.stroke();
  }
}

function drawSlot(x, y, t) {
  const w = 160, h = 98;
  ctx.save(); ctx.translate(x, y);
  const pop = backOut(t / 0.35) * (t > 3.25 ? Math.max(0, 1 - (t - 3.25) * 4) : 1);
  const jig = t > 0.95 && t < 1.3 ? Math.sin(t * 90) * 0.06 : 0;
  ctx.rotate(jig); ctx.scale(pop, pop);
  // Rayos dorados detrás cuando sale el premio.
  if (t > 1.0) {
    const k = Math.min(1, (t - 1.0) * 3);
    ctx.save(); ctx.rotate(t * 1.2);
    for (let i = 0; i < 14; i++) {
      ctx.fillStyle = i % 2 ? `rgba(255,220,90,${0.35 * k})` : `rgba(255,255,255,${0.22 * k})`;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 260, i / 14 * TAU, (i + 0.45) / 14 * TAU); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  ctx.fillStyle = INK; rr(-w / 2 - 4, -h / 2 - 4, w + 8, h + 8, 16); ctx.fill();
  const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2); g.addColorStop(0, '#ffe27a'); g.addColorStop(1, '#c47a12');
  ctx.fillStyle = g; rr(-w / 2, -h / 2, w, h, 13); ctx.fill();
  const syms = ['🍒', '💎', '🔔', '🍋', '7'];
  for (let i = 0; i < 3; i++) {
    const cx = -50 + i * 50, stop = 0.5 + i * 0.2, land = t - stop;
    ctx.fillStyle = '#fffaf0'; rr(cx - 21, -28, 42, 56, 7); ctx.fill();
    ctx.font = `900 32px ${FONT_U}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (land < 0) {
      const s = syms[Math.floor(t * 22 + i * 2) % syms.length];
      ctx.globalAlpha = 0.85; ctx.fillStyle = INK; ctx.fillText(s, cx, ((t * 640 + i * 40) % 56) - 28 + 10); ctx.globalAlpha = 1;
    } else {
      const b = 1 + Math.max(0, 0.4 - land) * 1.5;
      ctx.save(); ctx.translate(cx, 2); ctx.scale(b, b);
      ctx.fillStyle = t > 1.0 ? `hsl(${(t * 400 + i * 60) % 360},90%,50%)` : '#e0222f'; ctx.fillText('7', 0, 0);
      ctx.restore();
    }
  }
  ctx.fillStyle = '#e0222f'; rr(-w / 2 + 8, -h / 2 - 24, w - 16, 22, 8); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = `900 14px ${FONT_U}`;
  ctx.fillText(t > 0.95 ? '¡¡JACKPOT!!' : 'SUERTE…', 0, -h / 2 - 13);
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * TAU, on = (Math.floor(t * (t > 1 ? 24 : 12)) + i) % 2;
    ctx.fillStyle = on ? '#fff6b0' : '#a35a10';
    ctx.beginPath(); ctx.arc(Math.cos(a) * (w / 2 + 2), Math.sin(a) * (h / 2 + 2), 3.4, 0, TAU); ctx.fill();
  }
  ctx.restore();
  // Letrero «777» que salta encima.
  if (t > 1.0 && t < 3.3) {
    const k = backOut((t - 1.0) / 0.3), fade = Math.min(1, (3.3 - t) * 3);
    ctx.save(); ctx.translate(x, y - 105 - Math.sin(t * 6) * 6); ctx.scale(k, k); ctx.rotate(Math.sin(t * 7) * 0.08);
    ctx.globalAlpha = fade; ctx.font = `700 58px ${FONT_D}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 9; ctx.strokeStyle = INK; ctx.strokeText('777!', 0, 0);
    ctx.fillStyle = `hsl(${(t * 300) % 360},95%,60%)`; ctx.fillText('777!', 0, 0);
    ctx.restore(); ctx.globalAlpha = 1;
  }
}

function drawHammer(x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = INK; rr(-11, -190, 22, 175, 8); ctx.fill();
  ctx.fillStyle = '#7a4a26'; rr(-8, -188, 16, 171, 6); ctx.fill();
  ctx.fillStyle = '#4e2e16';
  for (let i = 0; i < 8; i++) ctx.fillRect(-8, -175 + i * 18, 16, 5);
  ctx.fillStyle = '#e8b84a'; ctx.beginPath(); ctx.arc(0, -196, 12, 0, TAU); ctx.fill(); ink(3);
  ctx.fillStyle = INK; rr(-74, -34, 148, 76, 12); ctx.fill();
  const g = ctx.createLinearGradient(0, -30, 0, 38); g.addColorStop(0, '#e6ebf5'); g.addColorStop(0.5, '#8a93a6'); g.addColorStop(1, '#4b5263');
  ctx.fillStyle = g; rr(-70, -30, 140, 68, 10); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fillRect(-64, -25, 128, 6);
  ctx.strokeStyle = '#7fe9ff'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-40, -12); ctx.lineTo(-30, 18); ctx.lineTo(-22, -12);
  ctx.moveTo(-6, -14); ctx.lineTo(-6, 22); ctx.moveTo(-6, 4); ctx.lineTo(8, -8);
  ctx.moveTo(26, -12); ctx.lineTo(40, 4); ctx.lineTo(26, 20);
  ctx.stroke(); ctx.lineCap = 'butt';
  ctx.restore();
}

function drawUparts() {
  if (!G.uparts) return;
  for (const q of G.uparts) {
    if (!inView(q.x, q.y, 30)) continue;
    const a = Math.min(1, q.life / q.max * 2.2);
    ctx.globalAlpha = a; ctx.fillStyle = q.color; ctx.strokeStyle = q.color;
    const s = q.size;
    switch (q.shape) {
      case 'spark':
        ctx.lineWidth = s; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(q.x - q.vx * 0.04, q.y - q.vy * 0.04); ctx.stroke(); ctx.lineCap = 'butt';
        break;
      case 'drop': {
        const an = Math.atan2(q.vy, q.vx);
        ctx.beginPath(); ctx.ellipse(q.x, q.y, s * 1.8, s * 0.8, an, 0, TAU); ctx.fill();
        break;
      }
      case 'confetti':
        ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.rot); ctx.scale(Math.cos(q.rot * 1.7), 1);
        ctx.fillRect(-s / 2, -s * 0.3, s, s * 0.6); ctx.restore();
        break;
      case 'coin':
        ctx.beginPath(); ctx.ellipse(q.x, q.y, Math.abs(Math.cos(q.rot)) * s + 1.5, s, 0, 0, TAU); ctx.fill(); ink(1.6);
        break;
      case 'rock':
        ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.rot);
        ctx.beginPath(); ctx.moveTo(-s, -s * 0.6); ctx.lineTo(s * 0.4, -s); ctx.lineTo(s, s * 0.3); ctx.lineTo(-s * 0.2, s); ctx.closePath();
        paint(q.color, 1.6); ctx.restore();
        break;
      case 'dust':
        ctx.globalAlpha = a * 0.35; ctx.beginPath(); ctx.arc(q.x, q.y, s * (1.6 - q.life / q.max * 0.6), 0, TAU); ctx.fill();
        break;
      case 'star':
        ctx.beginPath();
        for (let i = 0; i < 8; i++) { const rr2 = i % 2 ? s * 0.3 : s, an = i / 8 * TAU + q.rot; ctx.lineTo(q.x + Math.cos(an) * rr2, q.y + Math.sin(an) * rr2); }
        ctx.closePath(); ctx.fill();
        break;
      case 'heart':
        heartPath(q.x, q.y, s); ctx.fill(); ink(1.6);
        break;
    }
  }
  ctx.globalAlpha = 1;
}

function drawUlts() {
  if (!G.ults) return;
  for (const u of G.ults) {
    const t = u.t;
    if (t < 0) continue;
    if (u.kind === 'kraken') {
      for (const k of u.tents) drawTentacle(k, t, u.dur);
    } else if (u.kind === 'jackpot') {
      drawSlot(u.px ?? u.x, (u.py ?? u.y) - 130, t);
      for (const c of u.coins) {
        const lt = t - c.t0;
        if (lt < 0 || lt > 0.8) continue;
        if (lt < 0.45) {
          const k = lt / 0.45, cy = c.y - 380 * (1 - k * k), w = Math.abs(Math.cos(t * 10 + c.sp)) * 12 + 2;
          ctx.strokeStyle = 'rgba(255,220,90,.4)'; ctx.lineWidth = 7;
          ctx.beginPath(); ctx.moveTo(c.x, cy - 46); ctx.lineTo(c.x, cy); ctx.stroke();
          ctx.beginPath(); ctx.ellipse(c.x, cy, w, 13, 0, 0, TAU); ctx.fillStyle = '#ffd23f'; ctx.fill(); ink(2);
          ctx.fillStyle = '#fff6b0'; ctx.beginPath(); ctx.ellipse(c.x - w * 0.3, cy - 4, w * 0.25, 3, 0, 0, TAU); ctx.fill();
        } else {
          const k = (lt - 0.45) / 0.35;
          ctx.strokeStyle = `rgba(255,230,120,${1 - k})`; ctx.lineWidth = 5 * (1 - k) + 1;
          ctx.beginPath(); ctx.ellipse(c.x, c.y, 10 + 55 * k, (10 + 55 * k) * 0.5, 0, 0, TAU); ctx.stroke();
        }
      }
    } else if (u.kind === 'charm') {
      const cx = u.px ?? u.x, cy = u.py ?? u.y, a = Math.max(0, 1 - t / u.dur);
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(t * 0.9);
      const L = Math.max(VW, VH) * 0.9;
      for (let i = 0; i < 18; i++) {
        ctx.fillStyle = i % 2 ? `rgba(255,150,210,${0.3 * a})` : `rgba(255,240,180,${0.3 * a})`;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, L, i / 18 * TAU, (i + 0.5) / 18 * TAU); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
      // Corazón gigante que sale como onda expansiva (dos veces).
      for (let i = 0; i < 2; i++) {
        const w = ease((t - 0.15 - i * 0.25) / 0.9);
        if (w <= 0 || w >= 1) continue;
        heartPath(cx, cy - 10 + w * 60, 40 + w * L * 0.55);
        ctx.strokeStyle = `rgba(255,110,190,${1 - w})`; ctx.lineWidth = 16 * (1 - w) + 2; ctx.stroke();
      }
      // Destello en forma de estrella y destellos de lente.
      const s = (t < 0.3 ? backOut(t / 0.3) : a) * 130;
      ctx.fillStyle = `rgba(255,255,255,${0.95 * a})`;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) { const rr2 = i % 2 ? s * 0.1 : s, an = i / 8 * TAU + t * 1.5; ctx.lineTo(cx + Math.cos(an) * rr2, cy - 24 + Math.sin(an) * rr2); }
      ctx.closePath(); ctx.fill();
      for (let i = 1; i <= 5; i++) {
        ctx.fillStyle = `rgba(${i % 2 ? '255,180,230' : '180,220,255'},${0.25 * a})`;
        ctx.beginPath(); ctx.arc(cx + i * 55, cy - 24 + i * 32, 8 + (i % 3) * 10, 0, TAU); ctx.fill();
      }
      // Corazón que late sobre la cabeza.
      const beat = 1 + Math.max(0, Math.sin(t * 12)) * 0.25;
      heartPath(cx, cy - 70, 22 * beat * Math.min(1, t * 5) * (a > 0.15 ? 1 : a / 0.15));
      ctx.fillStyle = '#ff3d8b'; ctx.fill(); ink(3);
      for (const h of u.hearts) {
        const lt = t - 0.2 - h.d;
        if (lt < 0) continue;
        const k = Math.min(1, lt / 1.6);
        ctx.globalAlpha = 1 - k;
        heartPath(h.x + Math.sin(lt * 6) * 8, h.y - 20 - k * 80, 13 * h.s * (0.6 + backOut(lt / 0.25) * 0.4));
        ctx.fillStyle = '#ff5fa8'; ctx.fill(); ink(2);
      }
      ctx.globalAlpha = 1;
    } else if (u.kind === 'blitz') {
      const p = G.players[u.idx], head = (t - 0.15) / u.seg;
      if (head <= 0) continue;
      const n = Math.min(u.pts.length - 1, head), i0 = Math.floor(n), fr = n - i0;
      const pos = i0 >= u.pts.length - 1 ? u.pts[u.pts.length - 1]
        : [u.pts[i0][0] + (u.pts[i0 + 1][0] - u.pts[i0][0]) * fr, u.pts[i0][1] + (u.pts[i0 + 1][1] - u.pts[i0][1]) * fr];
      const fade = t < 2.0 ? 1 : Math.max(0, 1 - (t - 2.0) * 2.2), flash = t >= 2.0 && t < 2.15 ? 1 : 0;
      const rnd = seeded(u.seed + Math.floor(t * 20));
      const trail = () => {
        ctx.beginPath(); ctx.moveTo(u.pts[0][0], u.pts[0][1]);
        for (let i = 1; i <= i0 && i < u.pts.length; i++) ctx.lineTo(u.pts[i][0] + (rnd() - 0.5) * 8, u.pts[i][1] + (rnd() - 0.5) * 8);
        ctx.lineTo(pos[0], pos[1]);
      };
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.strokeStyle = flash ? '#ffffff' : `rgba(60,200,255,${0.35 * fade})`; ctx.lineWidth = flash ? 40 : 30; trail(); ctx.stroke();
      ctx.strokeStyle = `rgba(160,245,255,${0.85 * fade})`; ctx.lineWidth = 11; trail(); ctx.stroke();
      ctx.strokeStyle = `rgba(255,255,255,${fade})`; ctx.lineWidth = 4; trail(); ctx.stroke();
      // Rayos ramificados en cada punto alcanzado.
      ctx.strokeStyle = `rgba(200,250,255,${0.9 * fade})`; ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = 1; i <= Math.min(i0, u.pts.length - 1); i++) {
        const age = t - (0.15 + i * u.seg);
        if (age > 0.35 && t < 2.0) continue;
        for (const fk of u.forks[i]) {
          const [px, py] = u.pts[i];
          jagged(px, py, px + Math.cos(fk.a) * fk.l, py + Math.sin(fk.a) * fk.l, 5, 22, rnd);
        }
      }
      ctx.stroke();
      ctx.lineCap = 'butt'; ctx.lineJoin = 'miter';
      if (p && head < u.pts.length - 1) {
        const prev = u.pts[Math.max(0, i0)], dirx = pos[0] - prev[0], sd = dirx >= 0 ? 1 : -1;
        for (let k = 4; k >= 1; k--) {
          const nn = Math.max(0, n - k * 0.1), j0 = Math.floor(nn), jf = nn - j0;
          if (j0 >= u.pts.length - 1) continue;
          const qx = u.pts[j0][0] + (u.pts[j0 + 1][0] - u.pts[j0][0]) * jf, qy = u.pts[j0][1] + (u.pts[j0 + 1][1] - u.pts[j0][1]) * jf;
          ctx.globalAlpha = 0.12 * (5 - k);
          drawHero(qx, qy, p.r, p.ch, { x: sd, y: 0, side: sd, walk: t * 30, mv: true }, 0, false);
        }
        // Separación de colores (cian y magenta) alrededor del fantasma principal.
        ctx.globalAlpha = 0.35; drawHero(pos[0] - 5, pos[1], p.r, p.ch, { x: sd, y: 0, side: sd, walk: t * 30, mv: true }, 0, false);
        ctx.globalAlpha = 0.35; drawHero(pos[0] + 5, pos[1], p.r, p.ch, { x: sd, y: 0, side: sd, walk: t * 30, mv: true }, 0, false);
        ctx.globalAlpha = 0.95; drawHero(pos[0], pos[1], p.r, p.ch, { x: sd, y: 0, side: sd, walk: t * 30, mv: true }, 0, false);
        ctx.globalAlpha = 1;
      }
      // Tajo de anime que cruza la pantalla al final.
      if (t > 1.95 && t < 2.45) {
        const k = (t - 1.95) / 0.5, L = Math.max(VW, VH);
        ctx.save(); ctx.translate(u.x, u.y); ctx.rotate(-0.5);
        for (let i = -1; i <= 1; i++) {
          const w = (i ? 5 : 12) * (1 - k);
          ctx.fillStyle = `rgba(255,255,255,${1 - k})`;
          ctx.beginPath(); ctx.moveTo(-L * ease(k * 3), i * 26 - w); ctx.lineTo(L * ease(k * 3), i * 26); ctx.lineTo(-L * ease(k * 3), i * 26 + w); ctx.fill();
        }
        ctx.restore();
      }
    } else if (u.kind === 'hole') {
      const grow = backOut(t / 0.45), shrink = t < 2.6 ? 1 : t < 2.75 ? 1 - (t - 2.6) / 0.15 : 0, R = 62 * grow * shrink;
      ctx.strokeStyle = 'rgba(210,170,255,.75)'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i < 28; i++) {
        const ph = (t * 0.9 + i / 28) % 1, d = (1 - ph) * 330 * Math.min(1, shrink + 0.01) + R, a = i * 2.4 + ph * 5;
        const x = u.cx + Math.cos(a) * d, y = u.cy + Math.sin(a) * d * 0.75;
        ctx.moveTo(x, y); ctx.lineTo(x - Math.sin(a) * 16, y + Math.cos(a) * 11);
      }
      ctx.stroke(); ctx.lineCap = 'butt';
      if (R > 1) {
        ctx.save(); ctx.translate(u.cx, u.cy); ctx.scale(1, 0.42); ctx.rotate(t * 3.2);
        for (let i = 0; i < 4; i++) {
          ctx.strokeStyle = ['#ffb35a', '#ff5fd2', '#8f6bff', '#7ff6ff'][i]; ctx.lineWidth = 10 - i * 2;
          ctx.beginPath(); ctx.arc(0, 0, R * (1.6 + i * 0.35), i * 1.7, i * 1.7 + 4.4); ctx.stroke();
        }
        ctx.restore();
        ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(u.cx, u.cy, R, 0, TAU); ctx.fill();
        // Estrellas dentro del agujero.
        ctx.fillStyle = '#ffffff';
        for (const s of u.stars) {
          const a = s.a + t * (1 + s.d), d = s.d * R * 0.85;
          ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t * 4 + s.a));
          ctx.beginPath(); ctx.arc(u.cx + Math.cos(a) * d, u.cy + Math.sin(a) * d, s.s, 0, TAU); ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.strokeStyle = '#f2e6ff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(u.cx, u.cy, R + 3, 0, TAU); ctx.stroke();
        // Chistera mágica flotando encima, del revés.
        const hy = u.cy - R - 50 + Math.sin(t * 5) * 7;
        ctx.save(); ctx.translate(u.cx, hy); ctx.rotate(Math.PI + Math.sin(t * 3) * 0.25); ctx.scale(grow, grow);
        ctx.beginPath(); ctx.rect(-24, -32, 48, 40); paint('#22202e', 3);
        ctx.fillStyle = '#c0392b'; ctx.fillRect(-24, -2, 48, 8);
        ctx.beginPath(); ctx.ellipse(0, 8, 36, 8, 0, 0, TAU); paint('#22202e', 3);
        ctx.restore();
      }
      if (t >= 2.75) {
        // Supernova: destello y anillos de arcoíris.
        const k = (t - 2.75) / 0.75;
        ctx.fillStyle = `rgba(255,245,255,${Math.max(0, 0.9 - k * 1.3)})`;
        ctx.beginPath(); ctx.arc(u.cx, u.cy, 40 + 320 * ease(k), 0, TAU); ctx.fill();
        const cols = ['#ff4d6a', '#ff9a3d', '#ffd23f', '#5ef08f', '#4fc3ff', '#a86bff'];
        for (let i = 0; i < cols.length; i++) {
          const kk = ease(k * 1.2 - i * 0.05);
          ctx.strokeStyle = cols[i]; ctx.globalAlpha = Math.max(0, 1 - k); ctx.lineWidth = 8;
          ctx.beginPath(); ctx.arc(u.cx, u.cy, 60 + 360 * kk + i * 10, 0, TAU); ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
    } else if (u.kind === 'odin') {
      if (t < 0.85) {
        const k = t / 0.85, y = u.y - 680 * (1 - k * k * k);
        // Rayos que caen alrededor antes del golpe.
        const rnd = seeded(u.seed + Math.floor(t * 12));
        ctx.strokeStyle = 'rgba(170,235,255,.9)'; ctx.lineWidth = 2.5;
        ctx.beginPath();
        for (let i = 0; i < 3; i++) { const bx = u.x + (rnd() - 0.5) * 380, by = u.y + (rnd() - 0.5) * 200; jagged(bx + (rnd() - 0.5) * 60, by - 420, bx, by, 7, 40, rnd); }
        ctx.stroke();
        // Estela del martillo.
        ctx.fillStyle = 'rgba(255,230,160,.25)';
        ctx.beginPath(); ctx.moveTo(u.x - 70, y - 40); ctx.lineTo(u.x + 70, y - 40); ctx.lineTo(u.x + 30, y - 360); ctx.lineTo(u.x - 30, y - 360); ctx.fill();
        drawHammer(u.x, y - 40, 1.15);
      } else {
        const k = (t - 0.85) / (u.dur - 0.85);
        ctx.globalAlpha = Math.max(0, 1 - Math.max(0, k - 0.5) * 2);
        drawHammer(u.x, u.y - 30 - 26 * Math.max(0, Math.sin(Math.min(1, k * 5) * Math.PI)) * (1 - k), 1.15);
        ctx.globalAlpha = 1;
        for (let i = 0; i < 3; i++) {
          const kk = k * 1.6 - i * 0.2;
          if (kk <= 0 || kk >= 1) continue;
          ctx.strokeStyle = `rgba(255,220,140,${1 - kk})`; ctx.lineWidth = 18 * (1 - kk) + 2;
          ctx.beginPath(); ctx.ellipse(u.x, u.y, 60 + 400 * kk, (60 + 400 * kk) * 0.6, 0, 0, TAU); ctx.stroke();
        }
      }
    }
  }
  drawUparts();
}

// Efectos de pantalla: franjas negras, tinte, oscurecer, truenos y fotograma de impacto.
function camZoom() {
  const c = G.camFx;
  if (!c) return 1;
  const k = c.t / c.dur;
  const env = k < 0.1 ? ease(k / 0.1) : k > 0.78 ? 1 - ease((k - 0.78) / 0.22) : 1;
  return 1 + c.amt * env;
}
function drawUltScreen(dt, vs) {
  if (G.camFx) { G.camFx.t += dt; if (G.camFx.t >= G.camFx.dur) G.camFx = null; }
  const u = G.ults && G.ults[G.ults.length - 1];
  if (u) {
    const t = Math.max(0, u.t), env = Math.max(0, Math.min(1, (u.t + ULT_DELAY) * 5, (u.dur - u.t) * 3));
    // Oscurecer según la ulti (el rayo «para el tiempo»; el martillo nubla el cielo; el agujero se come la luz).
    let dark = 0, tint = null, ta = 0;
    if (u.kind === 'blitz') dark = t < 2.0 ? 0.5 : Math.max(0, 0.5 - (t - 2.0) * 2);
    else if (u.kind === 'odin') dark = t < 0.85 ? 0.45 * Math.min(1, t * 3) : 0.45 * Math.max(0, 1 - (t - 0.85) * 1.2);
    else if (u.kind === 'hole') dark = 0.45 * env;
    else if (u.kind === 'kraken') { tint = '30,120,200'; ta = 0.14 * env; }
    else if (u.kind === 'charm') { tint = '255,110,190'; ta = (0.12 + 0.08 * Math.sin(t * 10)) * env; }
    else if (u.kind === 'jackpot' && t > 1) { tint = '255,210,60'; ta = 0.1 * env * (0.6 + 0.4 * Math.sin(t * 16)); }
    if (dark) { ctx.fillStyle = `rgba(4,2,16,${dark})`; ctx.fillRect(0, 0, W, H); }
    if (ta > 0) { ctx.fillStyle = `rgba(${tint},${ta})`; ctx.fillRect(0, 0, W, H); }
    // Truenos que parpadean tras el martillazo.
    if (u.kind === 'odin' && t > 0.85 && t < 1.5 && Math.floor(t * 30) % 5 === 0) { ctx.fillStyle = 'rgba(220,240,255,.35)'; ctx.fillRect(0, 0, W, H); }
    // Franjas de cine.
    const bh = H * 0.075 * env;
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, bh); ctx.fillRect(0, H - bh, W, bh);
  }
  const im = G.impact;
  if (im) {
    im.t += dt;
    if (im.t > 0.26) G.impact = null;
    else {
      if (im.t < 0.05) {
        ctx.globalCompositeOperation = 'difference'; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
        ctx.globalCompositeOperation = 'source-over';
      } else if (im.t < 0.09) { ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(0, 0, W, H); }
      // Líneas radiales desde el punto del golpe.
      const v = vs[0], Z = ZOOM * camZoom(), sx = v.x + (im.x - G.scrCam[0]) * Z, sy = v.y + (im.y - G.scrCam[1]) * Z;
      const k = im.t / 0.26, rnd = seeded(im.seed), Lm = Math.hypot(W, H);
      ctx.strokeStyle = `rgba(255,255,255,${(1 - k) * 0.9})`; ctx.lineCap = 'round';
      for (let i = 0; i < 32; i++) {
        const a = rnd() * TAU, r0 = 70 + k * 260 + rnd() * 80;
        ctx.lineWidth = 1.5 + rnd() * 4 * im.p;
        ctx.beginPath(); ctx.moveTo(sx + Math.cos(a) * r0, sy + Math.sin(a) * r0); ctx.lineTo(sx + Math.cos(a) * (r0 + Lm * 0.5), sy + Math.sin(a) * (r0 + Lm * 0.5)); ctx.stroke();
      }
      ctx.lineCap = 'butt';
    }
  }
}

// Cartel de la definitiva (estilo anime): fondo con líneas de velocidad, dos franjas, el personaje brillando
// por encima de la franja y el nombre del ataque que cae de golpe.
function drawCutin(dt) {
  const c = G.cutin;
  if (!c) return;
  c.t += dt;
  const D = 1.0;
  if (c.t > D) { G.cutin = null; return; }
  const inK = ease(c.t / 0.14), outK = c.t > D - 0.18 ? ease((c.t - (D - 0.18)) / 0.18) : 0;
  const cy = H * 0.42, bh = Math.min(180, H * 0.3), off = (1 - inK) * W - outK * W * 1.3;
  ctx.save();
  // Destello al empezar y fondo oscuro con líneas de velocidad radiales.
  ctx.fillStyle = `rgba(0,0,0,${0.45 * (1 - outK)})`; ctx.fillRect(0, 0, W, H);
  if (c.t < 0.07) { ctx.fillStyle = `rgba(255,255,255,${1 - c.t / 0.07})`; ctx.fillRect(0, 0, W, H); }
  const rnd = seeded(Math.floor(c.t * 24) + 3);
  ctx.strokeStyle = `rgba(255,255,255,${0.22 * (1 - outK)})`; ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 40; i++) { const a = rnd() * TAU, r0 = 80 + rnd() * 200; ctx.moveTo(W / 2 + Math.cos(a) * r0, cy + Math.sin(a) * r0); ctx.lineTo(W / 2 + Math.cos(a) * W, cy + Math.sin(a) * W); }
  ctx.stroke();
  // Franja de acento (entra desde el otro lado).
  ctx.save(); ctx.translate(-off * 0.8, 0);
  ctx.fillStyle = c.col;
  ctx.beginPath(); ctx.moveTo(-40, cy - bh / 2 + 6); ctx.lineTo(W + 40, cy - bh / 2 - 66); ctx.lineTo(W + 40, cy - bh / 2 - 48); ctx.lineTo(-40, cy - bh / 2 + 24); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-40, cy + bh / 2 + 44); ctx.lineTo(W + 40, cy + bh / 2 - 28); ctx.lineTo(W + 40, cy + bh / 2 - 14); ctx.lineTo(-40, cy + bh / 2 + 58); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.translate(off, 0);
  ctx.beginPath(); ctx.moveTo(-40, cy - bh / 2 + 30); ctx.lineTo(W + 40, cy - bh / 2 - 30); ctx.lineTo(W + 40, cy + bh / 2 - 30); ctx.lineTo(-40, cy + bh / 2 + 30); ctx.closePath();
  ctx.fillStyle = INK; ctx.fill();
  ctx.save(); ctx.clip();
  const g = ctx.createLinearGradient(0, 0, W, 0); g.addColorStop(0, c.ch.cloak); g.addColorStop(0.6, c.color); g.addColorStop(1, c.col);
  ctx.fillStyle = g; ctx.globalAlpha = 0.9; ctx.fillRect(-40, cy - bh, W + 80, bh * 2); ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 22; i++) { const y = cy - bh / 2 + ((i * 37 + c.t * 900) % bh), x = ((i * 173 + c.t * 2600) % (W + 300)) - 150; ctx.moveTo(x, y); ctx.lineTo(x + 120 + (i % 3) * 70, y - 6); }
  ctx.stroke();
  // Icono gigante y translúcido de la ulti.
  ctx.globalAlpha = 0.18; ctx.font = `${bh * 1.1}px ${FONT_U}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(c.ch.ult.icon, W * 0.78, cy - 10); ctx.globalAlpha = 1;
  ctx.restore();
  // Personaje: sale por encima de la franja, brillando.
  const im = IMGS[c.ch.id], ph = bh * 1.45, pop = backOut(Math.min(1, c.t / 0.25));
  ctx.save();
  ctx.translate(W * 0.17, cy + bh * 0.5); ctx.scale(pop, pop); ctx.rotate(-0.06 + Math.sin(c.t * 3) * 0.02);
  if (im) {
    const pw = ph * im.width / im.height, dir = HERO_IMG_DIR[c.ch.id] || 1;
    ctx.scale(dir, 1);
    ctx.shadowColor = c.col; ctx.shadowBlur = 24;
    ctx.drawImage(im, -pw / 2, -ph, pw, ph);
    ctx.shadowBlur = 0;
  } else drawHero(0, -bh * 0.3, bh * 0.26, c.ch, { x: 1, y: 0, side: 1, walk: 0 }, 0, false);
  ctx.restore();
  // Nombre del ataque: cae de golpe con temblor.
  const u = c.ch.ult, slam = c.t < 0.26 ? 1 + (1 - ease((c.t - 0.1) / 0.16)) * 1.6 : 1;
  const shk = c.t > 0.24 && c.t < 0.42 ? (Math.random() - 0.5) * 8 : 0;
  const fs = Math.min(58, W * 0.075);
  if (c.t > 0.1) {
    ctx.save(); ctx.translate(W * 0.36 + shk, cy - fs * 0.15 + shk); ctx.scale(slam, slam);
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    ctx.font = `700 ${fs}px ${FONT_D}`;
    ctx.lineWidth = 10; ctx.strokeStyle = INK; ctx.strokeText(u.name.toUpperCase(), 0, 0);
    ctx.fillStyle = '#fff6d8'; ctx.fillText(u.name.toUpperCase(), 0, 0);
    ctx.restore();
    const subA = Array.from(`${u.icon} ${c.ch.name} ${c.ch.title}`);
    const sub = { slice: (a, b) => subA.slice(a, b).join(''), length: subA.length }, nch = Math.max(0, Math.floor(Math.min(1, (c.t - 0.24) / 0.25) * sub.length));
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.font = `900 ${Math.max(13, fs * 0.34)}px ${FONT_U}`;
    ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.strokeText(sub.slice(0, nch), W * 0.36, cy + fs * 0.62);
    ctx.fillStyle = '#ffd75e'; ctx.fillText(sub.slice(0, nch), W * 0.36, cy + fs * 0.62);
  }
  ctx.restore();
}

// Botón de la definitiva (uno por jugador de esta pantalla).
let ultButtons = [];
function drawUltButtons(vs) {
  ultButtons = [];
  if (state !== 'play' && state !== 'countdown') return;
  for (const v of vs) {
    const p = v.p;
    if (!p.ch.ult || p.gone) continue;
    const R = 30, x = v.x + v.w - R - 18 - SAFE.r, y = v.y + v.h - R - 18 - (v.y + v.h >= H ? SAFE.b : 0) - 40;
    const ready = !p.ultUsed && !p.down, pulse = 0.5 + 0.5 * Math.sin(performance.now() / 180);
    ctx.save();
    if (ready) {
      const now = performance.now() / 1000;
      ctx.fillStyle = `rgba(255,200,80,${0.25 + 0.25 * pulse})`;
      ctx.beginPath(); ctx.arc(x, y, R + 8 + pulse * 4, 0, TAU); ctx.fill();
      // Chispas que giran alrededor del botón.
      ctx.fillStyle = '#fff3b0';
      for (let i = 0; i < 3; i++) { const a = now * 3 + i / 3 * TAU; ctx.beginPath(); ctx.arc(x + Math.cos(a) * (R + 10), y + Math.sin(a) * (R + 10), 2.5, 0, TAU); ctx.fill(); }
    }
    ctx.fillStyle = ready ? '#3a1d5c' : 'rgba(22,18,43,.7)'; ctx.strokeStyle = ready ? '#ffd75e' : 'rgba(200,190,255,.3)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.globalAlpha = ready ? 1 : 0.35;
    ctx.font = `${R}px ${FONT_U}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(p.ch.ult.icon, x, y + 2);
    ctx.globalAlpha = 1;
    ctx.font = `900 10px ${FONT_U}`; ctx.lineWidth = 3; ctx.strokeStyle = INK;
    const lab = ready ? (isTouch ? 'ULTI' : (G.coop && !G.online && p.idx === 1 ? 'ULTI · Intro' : 'ULTI · Q')) : 'USADA';
    ctx.strokeText(lab, x, y + R + 10); ctx.fillStyle = ready ? '#ffd75e' : '#aaa'; ctx.fillText(lab, x, y + R + 10);
    ctx.restore();
    ultButtons.push({ x, y, R: R + 8, idx: p.idx });
  }
}

function screenViews() {
  if (G.coop && !G.online && G.players.length > 1) {
    const sd = splitSide();
    return G.players.map((p, i) => sd ? { x: i * W / 2, y: 0, w: W / 2, h: H, p } : { x: 0, y: i * H / 2, w: W, h: H / 2, p });
  }
  return [{ x: 0, y: 0, w: W, h: H, p: G.p }];
}

function render(dt) {
  ctx = mainCtx;
  if (!G) { renderMenuBg(dt); return; }
  followPets(dt);
  ctx.fillStyle = G.map.bg;
  ctx.fillRect(0, 0, W, H);
  const shk = S.cfg.shake ? G.shake : 0;
  const sx = shk > 0 ? rand(-shk, shk) : 0, sy = shk > 0 ? rand(-shk, shk) : 0;
  const vs = screenViews();
  for (const v of vs) {
    // Zoom de cine durante las ultis.
    const Z = ZOOM * camZoom();
    CVW = v.w / Z; CVH = v.h / Z;
    camX = v.p.x - CVW / 2 + sx; camY = v.p.y - CVH / 2 + sy;
    if (v === vs[0]) G.scrCam = [camX, camY];
    ctx.save();
    if (vs.length > 1) { ctx.beginPath(); ctx.rect(v.x, v.y, v.w, v.h); ctx.clip(); }
    ctx.translate(v.x, v.y);
    ctx.scale(Z, Z);
    ctx.translate(-camX, -camY);
    drawGround();
    drawGroundFx();
    drawEventGround();
    drawUltsGround();
    drawWeaponsWorld();
    drawGems();
    drawPickups();
    for (const e of G.enemies) if (inView(e.x, e.y, e.r * 2 + 20)) drawEnemy(e);
    drawPets();
    drawPlayers();
    drawOrbs();
    drawBullets();
    drawEffects();
    drawUlts();
    drawFx();
    drawEventTop();
    drawEmotes();
    if (qual() !== 'baja') drawAmbient(G.map);
    ctx.restore();
    drawMoonlight(v);
    drawMates(v);
    drawVignette(v);
    drawEventArrow(v);
  }
  if (vs.length > 1) {
    ctx.fillStyle = 'rgba(8,8,20,.95)';
    if (vs[1].x > 0) ctx.fillRect(W / 2 - 3, 0, 6, H); else ctx.fillRect(0, H / 2 - 3, W, 6);
    ctx.fillStyle = 'rgba(200,190,255,.35)';
    if (vs[1].x > 0) ctx.fillRect(W / 2 - 1, 0, 2, H); else ctx.fillRect(0, H / 2 - 1, W, 2);
  }
  drawUltScreen(dt, vs);
  drawHUD(vs);
  drawUltButtons(vs);
  drawCutin(dt);
}
