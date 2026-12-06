'use strict';
/*
 * Horda Nocturna — Armas principales y habilidades, subida de nivel y cofres de la partida.
 * Scripts clásicos que comparten el ámbito global: el orden de carga está en index.html.
 */

// ---------- Armas ----------
// ---------- Armas principales ----------
// Daño: +25% por nivel en partida y +15% por cada nivel del objeto equipado.
const mainMul = w => (1 + 0.25 * (w.lvl - 1)) * (1 + 0.15 * ((w.ilvl || 1) - 1));
const aimAt = (p, t) => {
  const a = t ? Math.atan2(t.y - p.y, t.x - p.x) : Math.atan2(p.face.y, p.face.x);
  // Se guarda para dibujar el arma apuntando hacia donde dispara.
  if (t) { p.aimA = a; p.aimT = G.time; }
  return a;
};
const spreadA = (i, n, step) => (i - (n - 1) / 2) * step;
function shootBala(p, a, o) {
  G.bullets.push({
    kind: 'bala', x: p.x, y: p.y, vx: Math.cos(a) * o.spd, vy: Math.sin(a) * o.spd, r: o.r || 4,
    dmg: o.dmg, life: o.life, pierce: o.pierce || 0, hit: new Set(), color: o.color, kb: o.kb ?? 100, shape: o.shape,
  });
}
function explode(b) {
  query(b.x, b.y, b.R, e => {
    const kx = e.x - b.x, ky = e.y - b.y, l = Math.hypot(kx, ky) || 1;
    hurt(e, b.dmg, kx / l, ky / l, 160);
  });
  G.effects.push({ type: 'boom', x: b.x, y: b.y, R: b.R, life: 0.35, max: 0.35 });
  netOut(['x', Math.round(b.x), Math.round(b.y), Math.round(b.R)]);
  G.shake = Math.max(G.shake, 3);
  sfx('boom', 0.05);
}

const MAIN_UPDATE = {
  basico(w, dt, p, s) {
    w.t -= dt;
    if (w.t > 0) return;
    const t = nearest(p.x, p.y, 1, 480)[0];
    if (!t) { w.t = 0.15; return; }
    w.t = (0.95 - 0.05 * (w.lvl - 1)) * s.cd;
    const n = 1 + (w.lvl >= 3 ? 1 : 0) + (w.lvl >= 5 ? 1 : 0) + s.proj, a = aimAt(p, t);
    for (let i = 0; i < n; i++) shootBala(p, a + spreadA(i, n, 0.12), { spd: 520, dmg: 13 * mainMul(w) * s.dmg, life: 1.0, color: '#ffe9a8' });
    sfx('pew', 0.08);
  },
  revolver(w, dt, p, s) {
    w.t -= dt;
    if (w.t > 0) return;
    const t = nearest(p.x, p.y, 1, 520)[0];
    if (!t) { w.t = 0.15; return; }
    w.t = (0.85 - 0.05 * (w.lvl - 1)) * s.cd;
    const n = 1 + (w.lvl >= 4 ? 1 : 0) + s.proj, a = aimAt(p, t);
    for (let i = 0; i < n; i++) shootBala(p, a + spreadA(i, n, 0.1), { spd: 620, r: 5, dmg: 19 * mainMul(w) * s.dmg, life: 1.0, pierce: 1, color: '#ffcf7a', kb: 160 });
    sfx('pew', 0.08);
  },
  escopeta(w, dt, p, s) {
    w.t -= dt;
    if (w.t > 0) return;
    const t = nearest(p.x, p.y, 1, 280)[0];
    if (!t) { w.t = 0.12; return; }
    w.t = (1.15 - 0.05 * (w.lvl - 1)) * s.cd;
    const n = 5 + (w.lvl >= 3 ? 1 : 0) + (w.lvl >= 5 ? 1 : 0) + s.proj * 2, a = aimAt(p, t);
    for (let i = 0; i < n; i++) {
      shootBala(p, a + spreadA(i, n, 0.6 / (n - 1)) + rand(-0.04, 0.04),
        { spd: 650 * rand(0.9, 1.1), r: 3.5, dmg: 11 * mainMul(w) * s.dmg, life: 0.34, color: '#ffd27a', kb: 260 });
    }
    G.shake = Math.max(G.shake, 2);
    sfx('shotgun', 0.1);
  },
  subfusil(w, dt, p, s) {
    w.t -= dt;
    if (w.t > 0) return;
    const t = nearest(p.x, p.y, 1, 430)[0];
    if (!t) { w.t = 0.1; return; }
    w.t = (0.13 - 0.008 * (w.lvl - 1)) * s.cd;
    const n = 1 + s.proj, a = aimAt(p, t);
    for (let i = 0; i < n; i++) shootBala(p, a + spreadA(i, n, 0.15) + rand(-0.14, 0.14), { spd: 650, r: 3, dmg: 7 * mainMul(w) * s.dmg, life: 0.7, color: '#bfe9ff', kb: 40 });
    sfx('smg', 0.07);
  },
  francotirador(w, dt, p, s) {
    w.t -= dt;
    if (w.t > 0) return;
    // Apunta primero a los enemigos más resistentes (élites y jefes).
    const cand = [];
    for (const e of G.enemies) if (!e.dead && dist2(p.x, p.y, e.x, e.y) < 780 * 780) cand.push(e);
    if (!cand.length) { w.t = 0.15; return; }
    cand.sort((a, b) => b.maxHp - a.maxHp || dist2(p.x, p.y, a.x, a.y) - dist2(p.x, p.y, b.x, b.y));
    w.t = (1.9 - 0.1 * (w.lvl - 1)) * s.cd;
    const n = 1 + s.proj;
    for (let i = 0; i < n; i++) {
      const t = cand[i % cand.length];
      shootBala(p, aimAt(p, t), { spd: 1400, r: 5, dmg: 98 * mainMul(w) * s.dmg, life: 0.65, pierce: 99, color: '#9dffef', kb: 220 });
    }
    G.shake = Math.max(G.shake, 3);
    sfx('sniper', 0.1);
  },
  katana(w, dt, p, s) {
    w.t -= dt;
    if (w.t > 0) return;
    const R = (95 + (w.lvl >= 3 ? 15 : 0) + (w.lvl >= 5 ? 15 : 0)) * s.area;
    const t = nearest(p.x, p.y, 1, R + 20)[0];
    if (!t) { w.t = 0.1; return; }
    w.t = (0.75 - 0.04 * (w.lvl - 1)) * s.cd;
    const arcs = 1 + s.proj, arc = 2.2, dmg = 16 * mainMul(w) * s.dmg, base = aimAt(p, t);
    for (let k = 0; k < arcs; k++) {
      const a = base + k * TAU / arcs;
      query(p.x, p.y, R, e => {
        let da = Math.atan2(e.y - p.y, e.x - p.x) - a;
        da = Math.atan2(Math.sin(da), Math.cos(da));
        if (Math.abs(da) > arc / 2) return;
        const kx = e.x - p.x, ky = e.y - p.y, l = Math.hypot(kx, ky) || 1;
        hurt(e, dmg, kx / l, ky / l, 220);
      });
      G.effects.push({ type: 'slash', x: p.x, y: p.y, a, R, arc, life: 0.22, max: 0.22 });
      netOut(['k', Math.round(p.x), Math.round(p.y), r1(a), Math.round(R), arc]);
    }
    sfx('slash', 0.1);
  },
  lanzacohetes(w, dt, p, s) {
    w.t -= dt;
    if (w.t > 0) return;
    const n = 1 + (w.lvl >= 4 ? 1 : 0) + s.proj;
    const targets = nearest(p.x, p.y, n, 650);
    if (!targets.length) { w.t = 0.2; return; }
    w.t = (2.1 - 0.1 * (w.lvl - 1)) * s.cd;
    const R = 70 * s.area * (1 + (w.lvl >= 3 ? 0.2 : 0) + (w.lvl >= 5 ? 0.2 : 0));
    for (let i = 0; i < n; i++) {
      const a = aimAt(p, targets[i % targets.length]) + (i >= targets.length ? rand(-0.3, 0.3) : 0);
      G.bullets.push({ kind: 'cohete', x: p.x, y: p.y, vx: Math.cos(a) * 380, vy: Math.sin(a) * 380, r: 6, dmg: 25 * mainMul(w) * s.dmg, R, life: 2.2 });
    }
    sfx('launch', 0.1);
  },
  espada_pixel(w, dt, p, s) {
    w.t -= dt;
    if (w.t > 0) return;
    const R = (85 + (w.lvl >= 3 ? 12 : 0) + (w.lvl >= 5 ? 12 : 0)) * s.area;
    const t = nearest(p.x, p.y, 1, R + 20)[0];
    if (!t) { w.t = 0.1; return; }
    w.t = (0.55 - 0.03 * (w.lvl - 1)) * s.cd;
    const arcs = 1 + s.proj, arc = 1.6, base = aimAt(p, t), dmg = 7.5 * mainMul(w) * s.dmg;
    for (let k = 0; k < arcs; k++) {
      const a = base + k * TAU / arcs;
      query(p.x, p.y, R, e => {
        let da = Math.atan2(e.y - p.y, e.x - p.x) - a;
        da = Math.atan2(Math.sin(da), Math.cos(da));
        if (Math.abs(da) > arc / 2) return;
        const kx = e.x - p.x, ky = e.y - p.y, l = Math.hypot(kx, ky) || 1;
        const crit = Math.random() < 0.2;  // 20% crítico
        hurt(e, crit ? dmg * 2 : dmg, kx / l, ky / l, 180, false, crit);
      });
      G.effects.push({ type: 'slash', x: p.x, y: p.y, a, R, arc, life: 0.18, max: 0.18, color: '#7fe8ff' });
      netOut(['k', Math.round(p.x), Math.round(p.y), r1(a), Math.round(R), arc, '#7fe8ff']);
    }
    sfx('slash', 0.1);
  },
  shuriken(w, dt, p, s) {
    w.t -= dt;
    if (w.t > 0) return;
    const t = nearest(p.x, p.y, 1, 480)[0];
    if (!t) { w.t = 0.15; return; }
    w.t = (0.95 - 0.05 * (w.lvl - 1)) * s.cd;
    const n = 3 + (w.lvl >= 3 ? 1 : 0) + (w.lvl >= 5 ? 1 : 0) + s.proj, a = aimAt(p, t);
    for (let i = 0; i < n; i++) shootBala(p, a + spreadA(i, n, 0.18), { spd: 470, r: 6, dmg: 7 * mainMul(w) * s.dmg, life: 1.1, pierce: 2, color: '#cfd8dc', kb: 80, shape: 'star' });
    sfx('slash', 0.1);
  },
  escudo(w, dt, p, s) {
    w.t -= dt;
    if (w.t > 0) return;
    const t = nearest(p.x, p.y, 1, 450)[0];
    if (!t) { w.t = 0.15; return; }
    w.t = (1.3 - 0.06 * (w.lvl - 1)) * s.cd;
    const n = 1 + (w.lvl >= 4 ? 1 : 0) + s.proj, base = aimAt(p, t);
    for (let i = 0; i < n; i++) {
      const a = base + spreadA(i, n, 0.5);
      G.bullets.push({
        kind: 'disco', skin: 'shield', ev: false, owner: p, x: p.x, y: p.y, vx: Math.cos(a), vy: Math.sin(a), spd: 560,
        t: 0, out: 0.55, r: 15 * Math.sqrt(s.area), dmg: 38 * mainMul(w) * s.dmg, hits: new Map(), life: 5, rot: 0,
      });
    }
    sfx('disc', 0.1);
  },
  martillo(w, dt, p, s) {
    w.t -= dt;
    if (w.t > 0) return;
    const R = (105 + (w.lvl >= 3 ? 15 : 0) + (w.lvl >= 5 ? 15 : 0)) * s.area;
    if (!nearest(p.x, p.y, 1, R)[0]) { w.t = 0.1; return; }
    w.t = (1.55 - 0.07 * (w.lvl - 1)) * s.cd;
    const dmg = 13 * mainMul(w) * s.dmg;
    for (let k = 0; k <= s.proj; k++) {
      // Con proyectiles extra golpea otra vez un instante después.
      later(k * 0.18, () => {
        if (p.down) return;
        query(p.x, p.y, R, e => {
          const kx = e.x - p.x, ky = e.y - p.y, l = Math.hypot(kx, ky) || 1;
          hurt(e, dmg, kx / l, ky / l, 320);
        });
        G.effects.push({ type: 'ring', x: p.x, y: p.y, R, life: 0.4, max: 0.4 });
        netOut(['r', Math.round(p.x), Math.round(p.y), Math.round(R)]);
        G.shake = Math.max(G.shake, 5);
        sfx('boom', 0.05);
      });
    }
  },
  // Katana Nichirin: tajo amplio de agua, más rápido que la katana normal.
  nichirin(w, dt, p, s) {
    w.t -= dt;
    if (w.t > 0) return;
    const R = (100 + (w.lvl >= 3 ? 15 : 0) + (w.lvl >= 5 ? 15 : 0)) * s.area;
    const t = nearest(p.x, p.y, 1, R + 20)[0];
    if (!t) { w.t = 0.1; return; }
    w.t = (0.7 - 0.04 * (w.lvl - 1)) * s.cd;
    const arcs = 1 + s.proj, arc = 2.6, dmg = 13 * mainMul(w) * s.dmg, base = aimAt(p, t);
    for (let k = 0; k < arcs; k++) {
      const a = base + k * TAU / arcs;
      query(p.x, p.y, R, e => {
        let da = Math.atan2(e.y - p.y, e.x - p.x) - a;
        da = Math.atan2(Math.sin(da), Math.cos(da));
        if (Math.abs(da) > arc / 2) return;
        const kx = e.x - p.x, ky = e.y - p.y, l = Math.hypot(kx, ky) || 1;
        hurt(e, dmg, kx / l, ky / l, 200);
      });
      G.effects.push({ type: 'slash', x: p.x, y: p.y, a, R, arc, life: 0.24, max: 0.24, color: '#5ad1ff' });
      netOut(['k', Math.round(p.x), Math.round(p.y), r1(a), Math.round(R), arc, '#5ad1ff']);
    }
    sfx('slash', 0.1);
  },
  // Puño elástico: un brazo que se estira en línea recta y golpea a todo lo que hay en el camino.
  gomu(w, dt, p, s) {
    w.t -= dt;
    if (w.t > 0) return;
    const R = (230 + (w.lvl >= 3 ? 40 : 0) + (w.lvl >= 5 ? 40 : 0)) * s.area, hh = 18 * Math.sqrt(s.area);
    const tg = nearest(p.x, p.y, 1, R)[0];
    if (!tg) { w.t = 0.12; return; }
    w.t = (0.9 - 0.04 * (w.lvl - 1)) * s.cd;
    const dmg = 12 * mainMul(w) * s.dmg, a0 = aimAt(p, tg);
    for (let k = 0; k <= s.proj; k++) {
      const a = a0 + spreadA(k, s.proj + 1, 0.35), ux = Math.cos(a), uy = Math.sin(a);
      query(p.x + ux * R / 2, p.y + uy * R / 2, R / 2 + hh, e => {
        const rx = e.x - p.x, ry = e.y - p.y, along = rx * ux + ry * uy, across = Math.abs(rx * uy - ry * ux);
        if (along < -e.r || along > R + e.r || across > hh + e.r) return;
        hurt(e, dmg, ux, uy, 240);
      });
      G.effects.push({ type: 'punch', x: p.x, y: p.y, a, R, life: 0.28, max: 0.28 });
      netOut(['p', Math.round(p.x), Math.round(p.y), r1(a), Math.round(R)]);
    }
    sfx('slash', 0.1);
  },
  // Destello Negro: golpe a tu alrededor; uno de cada cuatro es un destello que hace daño x2,5.
  destello(w, dt, p, s) {
    w.t -= dt;
    if (w.t > 0) return;
    const R = (90 + (w.lvl >= 3 ? 12 : 0) + (w.lvl >= 5 ? 12 : 0)) * s.area;
    if (!nearest(p.x, p.y, 1, R)[0]) { w.t = 0.1; return; }
    w.t = (1.1 - 0.05 * (w.lvl - 1)) * s.cd;
    for (let k = 0; k <= s.proj; k++) {
      const crit = Math.random() < 0.25, dmg = 12 * mainMul(w) * s.dmg * (crit ? 2.5 : 1), col = crit ? '#ff2d55' : '#6a5acd';
      later(k * 0.16, () => {
        if (p.down) return;
        query(p.x, p.y, R, e => {
          const kx = e.x - p.x, ky = e.y - p.y, l = Math.hypot(kx, ky) || 1;
          hurt(e, dmg, kx / l, ky / l, crit ? 320 : 180, false, crit);
        });
        G.effects.push({ type: 'ring', x: p.x, y: p.y, R, life: 0.35, max: 0.35, color: col });
        netOut(['r', Math.round(p.x), Math.round(p.y), Math.round(R), col]);
        if (crit) G.shake = Math.max(G.shake, 5);
        sfx('boom', 0.05);
      });
    }
  },
  // Balón: un chut potente que atraviesa a tres enemigos y los aparta mucho.
  balon(w, dt, p, s) {
    w.t -= dt;
    if (w.t > 0) return;
    const t = nearest(p.x, p.y, 1, 500)[0];
    if (!t) { w.t = 0.15; return; }
    w.t = (0.9 - 0.04 * (w.lvl - 1)) * s.cd;
    const n = 1 + (w.lvl >= 4 ? 1 : 0) + s.proj, a = aimAt(p, t);
    for (let i = 0; i < n; i++) shootBala(p, a + spreadA(i, n, 0.22), { spd: 560, r: 8, dmg: 15 * mainMul(w) * s.dmg, life: 1.1, pierce: 3, color: '#ffffff', kb: 320, shape: 'ball' });
    sfx('disc', 0.1);
  },
  onda_ki(w, dt, p, s) {
    w.t -= dt;
    if (w.t > 0) return;
    const t = nearest(p.x, p.y, 1, 650)[0];
    if (!t) { w.t = 0.2; return; }
    w.t = (1.5 - 0.06 * (w.lvl - 1)) * s.cd;
    const n = 1 + s.proj, a = aimAt(p, t), r = (15 + (w.lvl >= 3 ? 4 : 0) + (w.lvl >= 5 ? 4 : 0)) * Math.sqrt(s.area);
    for (let i = 0; i < n; i++) shootBala(p, a + spreadA(i, n, 0.25), { spd: 600, r, dmg: 88 * mainMul(w) * s.dmg, life: 1.4, pierce: 99, color: '#7fdbff', kb: 200, shape: 'ki' });
    G.shake = Math.max(G.shake, 3);
    sfx('sniper', 0.1);
  },
};

const W_UPDATE = {
  chispa(w, dt, p, s) {
    w.t -= dt;
    if (w.t > 0) return;
    const lv = w.lvl, ev = w.evolved;
    const n = (ev ? 4 : [1, 2, 2, 2, 3][lv - 1]) + s.proj;
    const targets = nearest(p.x, p.y, n, 520);
    if (!targets.length) { w.t = 0.15; return; }
    w.t = (ev ? 0.55 : 1.1 - lv * 0.07) * s.cd;
    const dmg = (12 + 5 * lv) * (ev ? 1.8 : 1) * s.dmg;
    const spd = ev ? 560 : 440;
    for (let i = 0; i < n; i++) {
      const t = targets[i % targets.length];
      const a = Math.atan2(t.y - p.y, t.x - p.x) + (i >= targets.length ? rand(-0.3, 0.3) : 0);
      G.bullets.push({
        kind: 'chispa', ev, x: p.x, y: p.y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
        r: (ev ? 7 : 5) * Math.sqrt(s.area), dmg, life: 1.4,
        pierce: ev ? 3 : (lv >= 4 ? 1 : 0), hit: new Set(),
      });
    }
    sfx('shoot', 0.08);
  },
  orbe(w, dt, p, s) {
    const lv = w.lvl, ev = w.evolved;
    w.n = (ev ? 6 : [1, 2, 3, 3, 4][lv - 1]) + s.proj;
    w.R = (ev ? 100 : 66 + lv * 4 + (lv >= 4 ? 8 : 0)) * s.area;
    w.br = (ev ? 13 : 10) * Math.sqrt(s.area);
    w.angle += (ev ? 4.4 : 3.6) * dt;
    const dmg = (10 + 4 * lv) * (ev ? 2.2 : 1) * s.dmg;
    for (let i = 0; i < w.n; i++) {
      const a = w.angle + i / w.n * TAU;
      const bx = p.x + Math.cos(a) * w.R, by = p.y + Math.sin(a) * w.R;
      query(bx, by, w.br, e => {
        if (G.time - (e.orbT || -9) < 0.4) return;
        e.orbT = G.time;
        const kx = e.x - p.x, ky = e.y - p.y, l = Math.hypot(kx, ky) || 1;
        hurt(e, dmg, kx / l, ky / l, 200);
      });
    }
  },
  halo(w, dt, p, s) {
    const lv = w.lvl, ev = w.evolved;
    w.R = (45 + 12 * lv) * s.area * (ev ? 1.5 : 1);
    if (ev) query(p.x, p.y, w.R, e => { e.slow = 0.2; });
    w.t -= dt;
    if (w.t > 0) return;
    w.t = 0.5 * s.cd;
    const dmg = (2 + 3 * lv) * (ev ? 3 : 1) * s.dmg;
    query(p.x, p.y, w.R, e => hurt(e, dmg));
  },
  rayo(w, dt, p, s) {
    w.t -= dt;
    if (w.t > 0) return;
    const lv = w.lvl, ev = w.evolved;
    const vis = G.enemies.filter(e => !e.dead && Math.abs(e.x - p.x) < VW / 2 + 20 && Math.abs(e.y - p.y) < VH / 2 + 20);
    if (!vis.length) { w.t = 0.3; return; }
    w.t = (2.3 - lv * 0.18) * s.cd * (ev ? 0.7 : 1);
    const n = (ev ? 5 : [1, 1, 2, 2, 3][lv - 1]) + s.proj;
    const dmg = (14 + 8 * lv) * (ev ? 1.2 : 1) * s.dmg;
    const R = 38 * s.area * (ev ? 1.5 : 1);
    shuffle(vis);
    for (let i = 0; i < n; i++) {
      const t = vis[i % vis.length], tx = t.x, ty = t.y;
      const seed = Math.random() * 1000 | 0;
      G.effects.push({ type: 'bolt', x: tx, y: ty, R, life: 0.3, max: 0.3, seed, ev });
      netOut(['z', Math.round(tx), Math.round(ty), R, seed, ev ? 1 : 0]);
      query(tx, ty, R, e => hurt(e, dmg));
    }
    G.shake = Math.max(G.shake, 2);
    sfx('zap', 0.1);
  },
  disco(w, dt, p, s) {
    w.t -= dt;
    if (w.t > 0) return;
    const lv = w.lvl, ev = w.evolved;
    // Se lanza hacia el enemigo más cercano.
    const tg = nearest(p.x, p.y, 1, 480)[0];
    if (!tg) { w.t = 0.15; return; }
    w.t = (2.0 - lv * 0.12 - (lv >= 4 ? 0.15 : 0)) * s.cd * (ev ? 0.8 : 1);
    const n = (ev ? 4 : [1, 1, 2, 2, 3][lv - 1]) + s.proj;
    const base = aimAt(p, tg);
    const dmg = (8 + 4 * lv) * (ev ? 1.4 : 1) * s.dmg;
    const r = 12 * s.area * (ev ? 1.5 : 1);
    for (let i = 0; i < n; i++) {
      const a = ev ? base + i / n * TAU : base + (i - (n - 1) / 2) * 0.35;
      G.bullets.push({
        kind: 'disco', ev, owner: p, x: p.x, y: p.y, vx: Math.cos(a), vy: Math.sin(a), spd: ev ? 520 : 440,
        t: 0, out: 0.6, r, dmg, hits: new Map(), life: 5, rot: 0,
      });
    }
    sfx('disc', 0.1);
  },
};

// Enemigos en la pantalla de un jugador.
const visibleTo = p => G.enemies.filter(e => !e.dead && Math.abs(e.x - p.x) < VW / 2 + 20 && Math.abs(e.y - p.y) < VH / 2 + 20);

Object.assign(W_UPDATE, {
  dagas(w, dt, p, s) {
    w.t -= dt;
    if (w.t > 0) return;
    const lv = w.lvl, ev = w.evolved;
    w.t = (ev ? 0.32 : 0.62 - lv * 0.04) * s.cd;
    const n = (ev ? 5 : [1, 2, 2, 2, 3][lv - 1]) + s.proj;
    const dmg = (9 + 4 * lv) * (ev ? 1.5 : 1) * s.dmg, a = Math.atan2(p.face.y, p.face.x);
    for (let i = 0; i < n; i++) {
      // Las dagas salen en paralelo, separadas unos píxeles, hacia donde mira el jugador.
      const off = spreadA(i, n, 9), ox = -Math.sin(a) * off, oy = Math.cos(a) * off;
      G.bullets.push({
        kind: 'bala', x: p.x + ox, y: p.y + oy, vx: Math.cos(a) * 640, vy: Math.sin(a) * 640, r: 4,
        dmg, life: 0.85, pierce: ev ? 2 : lv >= 4 ? 1 : 0, hit: new Set(), color: '#dfe7f0', kb: 60, shape: 'knife',
      });
    }
    sfx('shoot', 0.1);
  },
  latigo(w, dt, p, s) {
    w.t -= dt;
    if (w.t > 0) return;
    const lv = w.lvl, ev = w.evolved;
    const R = (95 + 12 * lv) * s.area * (ev ? 1.35 : 1), hh = 26 * Math.sqrt(s.area) * (ev ? 1.3 : 1);
    // Azota hacia el enemigo más cercano a su alcance (y, desde Nv. 3, también en sentido contrario).
    const tg = nearest(p.x, p.y, 1, R + 20)[0];
    if (!tg) { w.t = 0.12; return; }
    w.t = (1.35 - lv * 0.07 - (lv >= 4 ? 0.1 : 0)) * s.cd * (ev ? 0.85 : 1);
    const dmg = (16 + 7 * lv) * (ev ? 1.8 : 1) * s.dmg, a0 = aimAt(p, tg);
    const dirs = ev || lv >= 3 ? [a0, a0 + Math.PI] : [a0];
    let healed = 0;
    for (const a of dirs) {
      const ux = Math.cos(a), uy = Math.sin(a);
      query(p.x + ux * R / 2, p.y + uy * R / 2, R / 2 + hh, e => {
        const rx = e.x - p.x, ry = e.y - p.y, along = rx * ux + ry * uy, across = Math.abs(rx * uy - ry * ux);
        if (along < -e.r || along > R + e.r || across > hh + e.r) return;
        hurt(e, dmg, ux, uy, 140);
        // Evolucionado, cura un poco por cada enemigo azotado.
        if (ev && healed < 5) { healed++; p.hp = Math.min(p.maxHp, p.hp + 1); }
      });
      G.effects.push({ type: 'whip', x: p.x, y: p.y, a, R, h: hh, ev, life: 0.25, max: 0.25 });
      netOut(['w', Math.round(p.x), Math.round(p.y), Math.round(a * 100) / 100, Math.round(R), Math.round(hh), ev ? 1 : 0]);
    }
    sfx('slash', 0.1);
  },
  meteoro(w, dt, p, s) {
    w.t -= dt;
    if (w.t > 0) return;
    const lv = w.lvl, ev = w.evolved;
    const vis = visibleTo(p);
    if (!vis.length) { w.t = 0.3; return; }
    w.t = (3.0 - lv * 0.2) * s.cd * (ev ? 0.9 : 1);
    const n = (ev ? 4 : [1, 1, 2, 2, 2][lv - 1]) + s.proj;
    const R = (55 + 5 * lv + (lv >= 4 ? 10 : 0)) * s.area * (ev ? 1.25 : 1);
    const dmg = (20 + 8 * lv) * (ev ? 1.2 : 1) * s.dmg;
    shuffle(vis);
    for (let i = 0; i < n; i++) {
      const t = vis[i % vis.length];
      G.bullets.push({ kind: 'meteoro', x: t.x + rand(-15, 15), y: t.y + rand(-15, 15), vx: 0, vy: 0, r: R, R, dmg, t: 0.6, max: 0.6, life: 9, ev });
    }
  },
  hielo(w, dt, p, s) {
    w.t -= dt;
    if (w.t > 0) return;
    const lv = w.lvl, ev = w.evolved;
    w.t = (3.2 - lv * 0.15 - (lv >= 5 ? 0.3 : 0)) * s.cd * (ev ? 0.8 : 1);
    const R = (85 + 10 * lv + (lv >= 3 ? 10 : 0)) * s.area * (ev ? 1.4 : 1);
    const dmg = (8 + 5 * lv) * (ev ? 2 : 1) * s.dmg, slow = 1.5 + (lv >= 2 ? 1 : 0) + 0.2 * lv;
    query(p.x, p.y, R, e => {
      hurt(e, dmg);
      e.slow = Math.max(e.slow, slow);
      // Evolucionada, congela del todo (los jefes solo se ralentizan).
      if (ev && !e.boss) e.frz = Math.max(e.frz, 1.2);
    });
    G.effects.push({ type: 'ice', x: p.x, y: p.y, R, life: 0.45, max: 0.45 });
    netOut(['i', Math.round(p.x), Math.round(p.y), Math.round(R)]);
    sfx('zap', 0.1);
  },
  veneno(w, dt, p, s) {
    w.t -= dt;
    if (w.t > 0) return;
    const lv = w.lvl, ev = w.evolved;
    const ts = nearest(p.x, p.y, 6, 380);
    if (!ts.length) { w.t = 0.3; return; }
    w.t = (2.6 - lv * 0.12) * s.cd * (ev ? 0.8 : 1);
    const n = (ev ? 3 : [1, 1, 1, 2, 2][lv - 1]) + s.proj;
    const R = (38 + 4 * lv + (lv >= 3 ? 8 : 0) + (lv >= 5 ? 6 : 0)) * s.area * (ev ? 1.3 : 1);
    const dmg = (4 + 2.5 * lv) * (ev ? 1.4 : 1) * s.dmg;
    for (let i = 0; i < n; i++) {
      const t = ts[i % ts.length];
      G.bullets.push({ kind: 'charco', x: t.x + rand(-20, 20), y: t.y + rand(-20, 20), vx: 0, vy: 0, r: R, dmg, life: 3 + (lv >= 3 ? 1 : 0) + (ev ? 1 : 0), tick: 0, ev });
    }
    sfx('disc', 0.15);
  },
});

// Armas nuevas: cadena, torbellino, minas, espíritus y pisotón.
Object.assign(W_UPDATE, {
  cadena(w, dt, p, s) {
    w.t -= dt;
    if (w.t > 0) return;
    const lv = w.lvl, ev = w.evolved;
    const first = nearest(p.x, p.y, 1, 420)[0];
    if (!first) { w.t = 0.2; return; }
    w.t = (1.8 - 0.1 * lv - (lv >= 5 ? 0.15 : 0)) * s.cd * (ev ? 0.65 : 1);
    const jumps = (ev ? 8 : [3, 4, 4, 5, 5][lv - 1]) + s.proj;
    const dmg = (14 + 6 * lv + (lv >= 3 ? 5 : 0)) * (ev ? 1.8 : 1) * s.dmg, hop = (150 + (lv >= 3 ? 40 : 0)) * Math.sqrt(s.area);
    const hit = new Set(), pts = [Math.round(p.x), Math.round(p.y)];
    let cur = first;
    for (let i = 0; i < jumps && cur; i++) {
      hit.add(cur); pts.push(Math.round(cur.x), Math.round(cur.y));
      const cx = cur.x, cy = cur.y;
      hurt(cur, dmg);
      // Evolucionada, aturde un instante (los jefes no).
      if (ev && !cur.boss) cur.frz = Math.max(cur.frz, 0.4);
      let nx = null, nd = hop * hop;
      query(cx, cy, hop, e => { if (hit.has(e)) return; const d = dist2(e.x, e.y, cx, cy); if (d < nd) { nd = d; nx = e; } });
      cur = nx;
    }
    G.effects.push({ type: 'chain', pts, ev, life: 0.25, max: 0.25 });
    netOut(['c', pts, ev ? 1 : 0]);
    sfx('zap', 0.1);
  },
  torbellino(w, dt, p, s) {
    w.t -= dt;
    if (w.t > 0) return;
    const lv = w.lvl, ev = w.evolved;
    const tg = nearest(p.x, p.y, 1, 450)[0];
    if (!tg) { w.t = 0.2; return; }
    w.t = (2.8 - 0.12 * lv - (lv >= 5 ? 0.25 : 0)) * s.cd * (ev ? 0.8 : 1);
    const n = (ev ? 3 : [1, 1, 2, 2, 2][lv - 1]) + s.proj, a0 = aimAt(p, tg);
    const r = (18 + (lv >= 4 ? 6 : 0)) * Math.sqrt(s.area) * (ev ? 1.35 : 1);
    const dmg = (6 + 3 * lv) * (ev ? 1.5 : 1) * s.dmg;
    for (let i = 0; i < n; i++) {
      const a = a0 + spreadA(i, n, 0.5);
      G.bullets.push({
        kind: 'bala', x: p.x, y: p.y, vx: Math.cos(a) * 150, vy: Math.sin(a) * 150, r, dmg,
        life: 3.2 + (lv >= 4 ? 1 : 0) + (ev ? 1 : 0), pierce: 1e9, hit: new Set(), hits: new Map(), rehit: 0.4,
        color: ev ? '#c9a3ff' : '#dff1ff', kb: 40, shape: 'tornado', ev, slow: ev ? 0.8 : 0,
      });
    }
    sfx('disc', 0.15);
  },
  minas(w, dt, p, s) {
    w.t -= dt;
    if (w.t > 0) return;
    const lv = w.lvl, ev = w.evolved;
    w.t = (2.4 - 0.1 * lv - (lv >= 5 ? 0.25 : 0)) * s.cd * (ev ? 0.7 : 1);
    const n = (ev ? 3 : [1, 1, 1, 2, 2][lv - 1]) + s.proj;
    const R = (60 + 5 * lv + (lv >= 3 ? 15 : 0)) * s.area * (ev ? 1.3 : 1);
    const dmg = (18 + 7 * lv) * (ev ? 1.25 : 1) * s.dmg;
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU), d = rand(25, 90);
      G.bullets.push({
        kind: 'bala', x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d, vx: 0, vy: 0, r: 11, R, dmg,
        life: 10, pierce: 0, hit: new Set(), color: '#ff4d4d', kb: 0, shape: 'mine', ev, mine: true, arm: 0.5,
      });
    }
    sfx('disc', 0.2);
  },
  espiritus(w, dt, p, s) {
    w.t -= dt;
    if (w.t > 0) return;
    const lv = w.lvl, ev = w.evolved;
    if (!nearest(p.x, p.y, 1, 500).length) { w.t = 0.2; return; }
    w.t = (1.45 - 0.07 * lv) * s.cd * (ev ? 0.7 : 1);
    const n = (ev ? 4 : [1, 2, 2, 3, 3][lv - 1]) + s.proj;
    const dmg = (12 + 5 * lv + (lv >= 3 ? 6 : 0)) * (ev ? 1.6 : 1) * s.dmg;
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU + rand(-0.3, 0.3);
      G.bullets.push({
        kind: 'bala', x: p.x, y: p.y, vx: Math.cos(a) * 280, vy: Math.sin(a) * 280, spd: 300, home: true, seek: 0,
        r: 7 * Math.sqrt(s.area), dmg, life: 3, pierce: ev ? 2 : lv >= 5 ? 1 : 0, hit: new Set(),
        color: ev ? '#ff7ab8' : '#9ff0ff', kb: 60, shape: 'wisp', ev, owner: p, leech: ev ? 1 : 0,
      });
    }
    sfx('shoot', 0.12);
  },
  terremoto(w, dt, p, s) {
    w.t -= dt;
    if (w.t > 0) return;
    const lv = w.lvl, ev = w.evolved;
    const R = (110 + 12 * lv + (lv >= 3 ? 15 : 0)) * s.area * (ev ? 1.3 : 1);
    if (!nearest(p.x, p.y, 1, R + 20).length) { w.t = 0.2; return; }
    w.t = (3.2 - 0.15 * lv - (lv >= 2 ? 0.15 : 0) - (lv >= 4 ? 0.15 : 0)) * s.cd * (ev ? 0.75 : 1);
    const dmg = (10 + 5 * lv) * (ev ? 1.5 : 1) * s.dmg;
    query(p.x, p.y, R, e => {
      const kx = e.x - p.x, ky = e.y - p.y, l = Math.hypot(kx, ky) || 1;
      hurt(e, dmg, kx / l, ky / l, 260);
      e.slow = Math.max(e.slow, 1.2);
      // Evolucionado, aturde (los jefes solo se ralentizan).
      if (ev && !e.boss) e.frz = Math.max(e.frz, 0.8);
    });
    const col = ev ? '#ffb347' : '#c58a4a';
    G.effects.push({ type: 'ring', x: p.x, y: p.y, R, color: col, life: 0.4, max: 0.4 });
    netOut(['r', Math.round(p.x), Math.round(p.y), Math.round(R), col]);
    burst(p.x, p.y, '#8b6a45', 12, 200);
    G.shake = Math.max(G.shake, 5);
    sfx('boom', 0.1);
  },
});

// Los espíritus giran poco a poco hacia el enemigo más cercano que aún no hayan golpeado.
function steer(b, dt) {
  if (!b.tg || b.tg.dead || b.hit.has(b.tg)) {
    b.tg = null;
    b.seek -= dt;
    if (b.seek > 0) return;
    b.seek = 0.2;
    b.tg = nearest(b.x, b.y, 5, 420).find(e => !b.hit.has(e)) || null;
    if (!b.tg) return;
  }
  const cur = Math.atan2(b.vy, b.vx), d0 = Math.atan2(b.tg.y - b.y, b.tg.x - b.x) - cur;
  const d = Math.atan2(Math.sin(d0), Math.cos(d0)), a = cur + Math.max(-7 * dt, Math.min(7 * dt, d));
  b.vx = Math.cos(a) * b.spd; b.vy = Math.sin(a) * b.spd;
}

Object.assign(W_UPDATE, MAIN_UPDATE);

// ---------- Subida de nivel ----------
// ¿Le queda alguna mejora por elegir (arma o pasiva nueva, o subir una que ya tiene)?
function hasUpgrades(p) {
  if (p.weapons.some(w => !w.evolved && w.lvl < WMAX)) return true;
  if (p.weapons.length < SLOTS && Object.keys(WEAPONS).some(id => !WEAPONS[id].main && !hasWeapon(p, id))) return true;
  const owned = Object.keys(p.passives);
  if (owned.some(id => p.passives[id] < PASSIVES[id].max)) return true;
  return owned.length < SLOTS && Object.keys(PASSIVES).some(id => !p.passives[id]);
}
// Con todo al máximo no se abre el menú: cada nivel ganado cura 40 de vida de golpe.
function autoHealLevels(p) {
  if (!(p.pending > 0) || p.gone || p.opts || hasUpgrades(p)) return;
  const n = p.pending;
  p.pending = 0;
  heal(p, 40 * n);
  addText(p.x, p.y - 42, n > 1 ? `🍖 ×${n}` : '🍖', '#ffd75e');
  sfx('level');
}

function buildOptions(p, count) {
  const o = [];
  for (const w of p.weapons) if (!w.evolved && w.lvl < WMAX) o.push({ k: 'w', id: w.id });
  if (p.weapons.length < SLOTS) for (const id in WEAPONS) if (!WEAPONS[id].main && !hasWeapon(p, id)) o.push({ k: 'nw', id });
  const owned = Object.keys(p.passives);
  for (const id of owned) if (p.passives[id] < PASSIVES[id].max) o.push({ k: 'p', id });
  if (owned.length < SLOTS) for (const id in PASSIVES) if (!p.passives[id]) o.push({ k: 'np', id });
  // Sorteo: todas pesan lo mismo; solo lo que salió en la subida anterior pesa menos,
  // para que no se repitan siempre las mismas.
  const key = q => (q.k === 'w' || q.k === 'nw' ? 'w:' : 'p:') + q.id;
  const recent = p.recentOpts || {};
  const pool = shuffle(o).map(q => ({ q, wt: recent[key(q)] ? 0.3 : 1 }));
  const r = [];
  while (r.length < count && pool.length) {
    // Todas las mejoras tienen la misma probabilidad (sin forzar la mezcla de armas y pasivas).
    const cand = pool;
    let x = Math.random() * cand.reduce((a, c) => a + c.wt, 0), ch = cand[cand.length - 1];
    for (const c of cand) { x -= c.wt; if (x <= 0) { ch = c; break; } }
    r.push(ch.q);
    pool.splice(pool.indexOf(ch), 1);
  }
  p.recentOpts = {};
  for (const q of r) p.recentOpts[key(q)] = true;
  if (!r.length) r.push({ k: 'heal' });
  return r;
}

function describe(p, o) {
  // kind/cur/max/evo sirven para pintar la tarjeta (color por tipo y barra de niveles).
  if (o.k === 'heal') return { icon: '🍖', title: 'Festín', lvl: '', isNew: false, desc: 'Recupera 40 de vida.', hint: '', kind: 'heal' };
  if (o.k === 'w' || o.k === 'nw') {
    const d = WEAPONS[o.id], w = hasWeapon(p, o.id), nl = w ? w.lvl + 1 : 1, ps = d.evo && PASSIVES[d.evo];
    return {
      icon: d.icon, title: d.name, lvl: w ? `Nv. ${nl}` : '¡Nuevo!', isNew: !w,
      desc: w ? d.up[nl - 2] : d.desc,
      hint: nl === WMAX && ps ? `Evoluciona con ${ps.icon} ${ps.name}` : d.main ? 'Ataque principal' : '',
      kind: 'w', cur: nl, max: WMAX, evo: !!(nl === WMAX && ps),
    };
  }
  const d = PASSIVES[o.id], l = p.passives[o.id] || 0;
  const evoW = Object.keys(WEAPONS).filter(k => WEAPONS[k].evo === o.id);
  return {
    icon: d.icon, title: d.name, lvl: l ? `Nv. ${l + 1}` : '¡Nuevo!', isNew: !l, desc: d.desc,
    hint: evoW.length ? `Objeto clave de ${evoW.map(k => WEAPONS[k].icon + ' ' + WEAPONS[k].name).join(' y ')}` : '',
    kind: 'p', cur: l + 1, max: d.max,
  };
}

function applyOption(p, o) {
  if (o.k === 'heal') heal(p, 40);
  else if (o.k === 'nw') addWeapon(p, o.id);
  else if (o.k === 'w') hasWeapon(p, o.id).lvl++;
  else addPassive(p, o.id);
}

// Pinta las tarjetas de mejora (las usan el anfitrión y el invitado).
function renderChoices(titleHtml, descs, onPick, rerolls = 0) {
  $('lvTitle').innerHTML = titleHtml;
  const box = $('choices');
  choicesRender++;
  box.classList.remove('picking');
  box.innerHTML = '';
  descs.forEach((d, i) => {
    const b = document.createElement('button');
    // En online, las tarjetas del invitado vienen del anfitrión: todo el texto se escapa.
    const kind = ['w', 'p', 'heal'].includes(d.kind) ? d.kind : 'w';
    b.className = `card k-${kind}${d.isNew ? ' is-new' : ''}${d.evo ? ' is-evo' : ''}`;
    b.style.setProperty('--i', i);
    // Barra de niveles: los ya conseguidos llenos y el que se gana ahora brillando.
    let pips = '';
    const dmax = Math.min(10, Math.floor(+d.max) || 0), dcur = Math.floor(+d.cur) || 0;
    if (dmax > 1 && dcur) {
      for (let n = 1; n <= dmax; n++) pips += `<span class="cpip${n < dcur ? ' full' : n === dcur ? ' next' : ''}"></span>`;
      pips = `<div class="cpips" aria-label="Nivel ${dcur} de ${dmax}">${pips}</div>`;
    }
    const tag = d.evo ? '⭐ Evoluciona' : kind === 'heal' ? 'Curación' : kind === 'p' ? 'Objeto' : 'Arma';
    b.innerHTML =
      `<span class="key">${i + 1}</span><span class="ktag">${tag}</span>` +
      `<div class="icon"><span>${esc(d.icon)}</span></div>` +
      `<div class="body"><div class="title">${esc(d.title)}</div>` +
      (d.lvl ? `<span class="lvl${d.isNew ? ' new' : ''}">${esc(d.lvl)}</span>` : '') + pips +
      `<div class="desc">${esc(d.desc)}</div>${d.hint ? `<div class="hint">${esc(d.hint)}</div>` : ''}</div>`;
    b.addEventListener('click', () => onPick(i));
    box.appendChild(b);
  });
  // Botón para volver a sortear (una vez por partida).
  const rb = document.createElement('button');
  rb.className = 'reroll';
  rb.disabled = !(rerolls > 0);
  rb.innerHTML = rerolls > 0 ? '🎲 Cambiar opciones <span class="key">R</span>' : '🎲 Cambio de opciones ya usado';
  if (rerolls > 0) rb.addEventListener('click', () => rerollPick());
  box.appendChild(rb);
  // Evita elegir sin querer con un toque que venía del juego.
  box.style.pointerEvents = 'none';
  setTimeout(() => { box.style.pointerEvents = ''; }, 250);
  showOnly('levelup');
}
function showWaiting(text, color) {
  $('lvTitle').innerHTML = `<span style="color:${color || '#6c62c4'}">${text}</span>`;
  choicesRender++;
  $('choices').classList.remove('picking');
  $('choices').innerHTML = '<p class="sub waiting">⏳</p>';
  showOnly('levelup');
}

// Al subir de nivel la partida se detiene y cada jugador con mejoras pendientes elige las suyas
// (en online, todos a la vez, cada uno en su pantalla; en local, por orden en la pantalla compartida).
function openLevelUp() {
  state = 'levelup';
  releaseJoys();
  sfx('level');
  for (const p of G.players) if (!p.gone && p.pending > 0 && !p.opts) p.opts = buildOptions(p, p.choices);
  showLevelUp();
}

function showLevelUp() {
  const choosing = G.players.filter(p => p.opts && !p.gone);
  if (!choosing.length) {
    // Tras elegir, la misma cuenta atrás de 3 s que al reanudar, para recolocarse.
    G.lvShown = null; startCountdown();
    if (G.online === 'host') Net.send({ t: 'go' });
    return;
  }
  const lvlTitle = p => `¡${G.coop ? `<span style="color:${PTEXT[p.idx]}">${G.online ? 'Subes' : pname(p) + ' sube'}</span>` : 'Subes'} al nivel ${p.level - p.pending + 1}!`;
  if (G.online === 'host') {
    const who = choosing.map(p => p.idx);
    for (const p of G.players) {
      if (p.idx === G.localIdx || p.gone) continue;
      const slot = G.slotOf[p.idx];
      if (p.opts) {
        if (!p.optsSent) { p.optsSent = true; Net.sendTo(slot, { t: 'lvl', lv: p.level - p.pending + 1, opts: p.opts.map(o => describe(p, o)), rr: p.rerolls }); }
      } else Net.sendTo(slot, { t: 'wait', who });
    }
    const me = G.p;
    if (me.opts) {
      if (G.lvShown !== me.opts) { G.lvShown = me.opts; G.chooserP = me; renderChoices(lvlTitle(me), me.opts.map(o => describe(me, o)), pickIndex, me.rerolls); }
    } else {
      G.lvShown = null;
      showWaiting(`Esperando a que ${listNames(choosing.map(p => G.names[p.idx]))} ${choosing.length > 1 ? 'elijan sus mejoras' : 'elija su mejora'}…`, PTEXT[choosing[0].idx]);
    }
    return;
  }
  const p = G.chooserP = choosing[0];
  if (G.lvShown === p.opts) return;
  G.lvShown = p.opts;
  renderChoices(lvlTitle(p) + (G.coop ? ` <span class="sub">(${esc(p.ch.name)})</span>` : ''), p.opts.map(o => describe(p, o)), pickIndex, p.rerolls);
}

// Vuelve a sortear las mejoras que se están eligiendo en esta pantalla (si aún le queda el cambio).
function rerollPick() {
  if (state !== 'levelup' || !G || pickAnim) return;
  if (G.online === 'guest') {
    if (!G.guestOpts || !(G.guestRr > 0)) return;
    Sound.play('click');
    G.guestOpts = null; G.guestRr = 0;
    Net.send({ t: 'reroll' });
    showWaiting('Cambiando opciones…');
    return;
  }
  reroll(G.online === 'host' ? G.p : G.chooserP);
}
function reroll(p) {
  if (state !== 'levelup' || !p || !p.opts || !(p.rerolls > 0)) return;
  if (p.idx === G.localIdx || !G.online) Sound.play('click');
  p.rerolls--;
  p.opts = buildOptions(p, p.choices);
  p.optsSent = false;
  showLevelUp();
}

// Elige la mejora i (teclas 1-4, botones del mando o toque), si le toca a esta pantalla.
// Antes de aplicarla, la tarjeta elegida hace una animación y las demás se apartan.
let pickAnim = 0, choicesRender = 0;
function canPick(i) {
  if (state !== 'levelup' || !G) return false;
  if (G.online === 'guest') return !!(G.guestOpts && G.guestOpts[i]);
  const p = G.online === 'host' ? G.p : G.chooserP;
  return !!(p && p.opts && p.opts[i]);
}
function pickIndex(i) {
  if (pickAnim || !canPick(i)) return;
  const box = $('choices'), cards = box.querySelectorAll('.card');
  if (!cards[i]) { doPick(i); return; }
  const reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const token = choicesRender;
  box.classList.add('picking');
  cards.forEach((c, k) => c.classList.add(k === i ? 'picked' : 'dismissed'));
  pickAnim = setTimeout(() => {
    pickAnim = 0;
    // Si mientras tanto se pintaron otras opciones (p. ej. llegó un mensaje online), no se aplica.
    if (token === choicesRender && canPick(i)) doPick(i);
  }, reduced ? 120 : 480);
}
function doPick(i) {
  if (G.online === 'guest') { guestChoose(i); return; }
  const p = G.online === 'host' ? G.p : G.chooserP;
  if (p) choose(p, i);
}

function choose(p, i) {
  if (state !== 'levelup' || !p || !p.opts || !p.opts[i]) return;
  if (p.idx === G.localIdx || !G.online) Sound.play('click');
  applyOption(p, p.opts[i]);
  p.opts = null; p.optsSent = false;
  p.pending--;
  if (p.pending > 0 && !p.gone) {
    if (hasUpgrades(p)) p.opts = buildOptions(p, p.choices);
    else autoHealLevels(p);
  }
  showLevelUp();
}

// Los cofres (de élites y jefes) mejoran a todo el equipo: cada jugador recibe su propia mejora.
// El oro extra se cuenta una sola vez.
function openChestTeam() {
  G.gold += 10;
  G.players.filter(p => !p.gone).forEach((p, i) => openChest(p, i === 0 ? 10 : 0));
}
// `goldBonus` solo sirve para el aviso: el oro ya lo suma openChestTeam una vez.
function openChest(p, goldBonus) {
  const gt = goldBonus ? ` · +${goldBonus} 🪙` : '';
  const ev = p.weapons.find(w => canEvolve(p, w));
  if (ev) {
    ev.evolved = true;
    p.evos = (p.evos || 0) + 1;
    G.shake = 8;
    burst(p.x, p.y, '#ffd75e', 40, 260);
    sfx('evolve');
    chestNotice(p, 'evo', WEAPONS[ev.id].icon, WEAPONS[ev.id].evoName, `¡${WEAPONS[ev.id].name} ha evolucionado!${gt}`);
    return;
  }
  sfx('chest');
  const ups = [];
  for (const w of p.weapons) if (!w.evolved && w.lvl < WMAX) ups.push({ k: 'w', id: w.id });
  for (const id in p.passives) if (p.passives[id] < PASSIVES[id].max) ups.push({ k: 'p', id });
  if (ups.length) {
    const o = pick(ups), d = describe(p, o);
    applyOption(p, o);
    chestNotice(p, 'up', d.icon, `${d.title} · ${d.lvl}`, d.desc + gt);
  } else {
    heal(p, 50);
    chestNotice(p, 'heal', '🍖', '+50 de vida', 'Ya lo tienes todo al máximo' + gt);
  }
}

// Aviso grande (sin pausar) con lo que ha dado un cofre de la partida. En online se envía a los invitados.
function chestNotice(p, kind, icon, title, sub, localOnly) {
  const who = typeof p === 'string' ? p : G.coop ? ((G.names && G.names[p.idx]) || pname(p)) : '';
  if (!localOnly) netOut(['C', kind, icon, title, sub, who]);
  const box = $('chestPops');
  while (box.children.length >= 3) box.firstChild.remove();
  const c = document.createElement('div');
  c.className = 'chest-pop k-' + kind;
  const head = document.createElement('div');
  head.className = 'cp-head';
  head.textContent = (kind === 'evo' ? '✨ ¡EVOLUCIÓN!' : '🎁 Cofre') + (who ? ' · ' + who : '');
  const ic = document.createElement('div'); ic.className = 'cp-ic'; ic.textContent = icon;
  const tt = document.createElement('div'); tt.className = 'cp-tt'; tt.textContent = title;
  const sb = document.createElement('div'); sb.className = 'cp-sb'; sb.textContent = sub;
  const txt = document.createElement('div'); txt.append(head, tt, sb);
  c.append(ic, txt);
  box.appendChild(c);
  setTimeout(() => c.classList.add('out'), kind === 'evo' ? 3400 : 2600);
  setTimeout(() => c.remove(), kind === 'evo' ? 3800 : 3000);
}
