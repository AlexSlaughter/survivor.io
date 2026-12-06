'use strict';
/*
 * Horda Nocturna — Aparición de enemigos y jefes, su comportamiento y la actualización de cada fotograma.
 * Scripts clásicos que comparten el ámbito global: el orden de carga está en index.html.
 */

// ---------- Aparición de enemigos ----------
// Los enemigos aparecen fuera de la pantalla de un jugador en pie al azar (cada uno ve su zona).
function spawnAround() { const al = alive(); return al.length ? pick(al) : G.players[0]; }
function spawnPos(c = spawnAround()) {
  const a = rand(0, TAU), d = Math.hypot(VW, VH) / 2 + rand(40, 120);
  return [c.x + Math.cos(a) * d, c.y + Math.sin(a) * d];
}

function spawnEnemy(type, m = {}) {
  const t = ETYPES[type], map = G.map;
  const [x, y] = m.pos || spawnPos();
  // Vida: x1,25 al empezar, x5,4 a los 5 min y x12,5 a los 10 min. Daño: +10% por minuto.
  const mins = G.time / 60;
  const hs = 1.25 * (1 + mins * 0.4 + mins * mins * 0.05) * map.hp * G.diffHp * endlessMul();
  const ds = (1 + mins * 0.1) * endlessMul();
  const e = {
    x, y, type, r: t.r * (m.size || 1), hp: t.hp * hs * (m.hp || 1), speed: t.speed * map.speed * (m.speed || 1) * (G.spdMul || 1),
    dmg: t.dmg * ds * (m.dmg || 1), xp: t.xp * (m.xp || 1), color: map.colors[type] || t.color,
    flash: 0, kx: 0, ky: 0, slow: 0, frz: 0, elite: !!m.elite, boss: false, wob: rand(0, TAU),
  };
  if (t.ranged) { e.ranged = t.ranged; e.shotT = rand(1, t.ranged.cd); e.sdmg = t.ranged.dmg * ds; }
  if (t.charge) { e.charge = t.charge; e.shotT = rand(1.5, t.charge.cd); e.mode = 0; }
  if (t.bomb) { e.bomb = t.bomb; e.fuse = -1; e.sdmg = t.bomb.dmg * ds; }
  if (t.summon) { e.summon = t.summon; e.shotT = rand(2, t.summon.cd); }
  if (t.zigzag) e.zig = true;
  if (t.heavy) e.heavy = true;
  e.maxHp = e.hp;
  e.id = ++G.eid; e.born = G.time;
  G.enemies.push(e);
  return e;
}

const BOSS_REF_LVL = [16, 33, 54, 71];
// Sin Fin: a partir del minuto 10, +15% de vida y daño enemigos por cada minuto que pasa.
const endlessMul = () => (G.endless && G.time > 600 ? 1 + (G.time - 600) / 60 * 0.15 : 1);
const ENDLESS_BOSS_EVERY = 120;
function spawnBoss(b) {
  // Aparece a cierta distancia del grupo, por un lado al azar.
  const al = alive(), grp = al.length ? al : G.players.filter(p => !p.gone);
  const cx = grp.reduce((s, p) => s + p.x, 0) / grp.length, cy = grp.reduce((s, p) => s + p.y, 0) / grp.length;
  const an = rand(0, TAU), dd = Math.max(260, Math.min(VW, VH) * 0.42);
  const x = cx + Math.cos(an) * dd, y = cy + Math.sin(an) * dd;
  // La vida del jefe se adapta a lo fuertes que llegáis: el nivel medio comparado con el nivel
  // habitual a esa altura de la partida (x0,9 si vais flojos, x1,5 normal, hasta x2,25 si vais sobrados).
  const lv = al.length ? al.reduce((s, p) => s + p.level, 0) / al.length : 1;
  const refLv = BOSS_REF_LVL[BOSSES.indexOf(b)] || 30;
  const hp = b.hp * G.map.hp * G.diffBoss * 1.5 * Math.max(0.6, Math.min(1.5, lv / refLv)) * endlessMul() * (G.bossRush ? G.brMul : 1);
  const e = {
    x, y, type: 'boss', r: b.r, hp, maxHp: hp, speed: b.speed * G.map.speed, dmg: b.dmg, xp: 60, color: b.color,
    flash: 0, kx: 0, ky: 0, slow: 0, frz: 0, boss: true, final: b.final, name: b.name, shots: b.shots,
    ai: b.ai || 'ring', variant: BOSSES.indexOf(b), shotT: 3, sumT: 2, chT: 4, mode: 0, wob: 0, phase: 0,
  };
  e.id = ++G.eid; e.born = G.time;
  G.enemies.push(e);
  G.boss = e;
  G.shake = 10;
  sfx('boss');
  toast(`⚠ ¡${b.name} ha aparecido!`);
}

function spawner(dt) {
  const t = G.time;
  if (G.bossRush) { rushSpawner(); return; }
  if (G.bossIdx < BOSSES.length && t >= BOSSES[G.bossIdx].at) spawnBoss(BOSSES[G.bossIdx++]);
  // Sin Fin: después del Rey, un jefe cada 2 minutos (cada cuarto es otro Rey del Abismo).
  if (G.endless && G.bossIdx >= BOSSES.length) {
    if (!G.nextEndBoss) G.nextEndBoss = BOSSES[BOSSES.length - 1].at + ENDLESS_BOSS_EVERY;
    if (t >= G.nextEndBoss) {
      G.nextEndBoss += ENDLESS_BOSS_EVERY;
      G.endBosses++;
      spawnBoss(G.endBosses % 4 === 0 ? BOSSES[BOSSES.length - 1] : pick(BOSSES.slice(0, -1)));
    }
  }

  const rate = Math.min(1.2 + t / 22, 30) * (G.boss ? 0.5 : 1) * G.diffRate;
  G.spawnAcc += rate * dt;
  // Sorteo ponderado entre los enemigos que ya han aparecido (ver SPAWNS en data.js).
  const pool = SPAWNS.filter(r => t >= r[1]);
  const total = pool.reduce((a, r) => a + r[2], 0);
  const pickType = () => { let r = Math.random() * total; for (const q of pool) { r -= q[2]; if (r <= 0) return q[0]; } return pool[0][0]; };
  while (G.spawnAcc >= 1) {
    G.spawnAcc--;
    if (G.enemies.length < G.maxEnemies) spawnEnemy(pickType());
  }

  if (t >= G.nextElite) {
    G.nextElite += 60;
    // Con 3 o más jugadores salen dos élites.
    const ne = G.players.length >= 3 ? 2 : 1;
    // Desde el minuto 6, los élites son gólems.
    for (let i = 0; i < ne; i++) {
      if (t >= 360) spawnEnemy('golem', { hp: 4, size: 1.35, xp: 6, elite: true, speed: 1.3, dmg: 1.3 });
      else spawnEnemy('bruto', { hp: 8, size: 1.5, xp: 10, elite: true, speed: 1.15, dmg: 1.5 });
    }
    if (!G.boss) { toast('¡Ha aparecido un enemigo élite!'); sfx('warn'); }
  }
  if (t >= G.nextSwarm) {
    G.nextSwarm += 45;
    // Un enjambre alrededor de cada jugador en pie (más pequeño si hay varios).
    const n = Math.round((16 + Math.floor(t / 30)) * (G.players.length > 1 ? 0.6 : 1));
    const type = t > 240 ? 'espectro' : 'murcielago';
    const d = Math.hypot(VW, VH) / 2 + 40;
    for (const c of alive()) {
      for (let i = 0; i < n && G.enemies.length < G.maxEnemies; i++) {
        const a = i / n * TAU;
        spawnEnemy(type, { pos: [c.x + Math.cos(a) * d, c.y + Math.sin(a) * d] });
      }
    }
  }
}

// ---------- Actualización ----------
const REVIVE_TIME = 3;
// Cada jugador tiene su cámara centrada en su personaje (en local, con la pantalla partida),
// así que pueden separarse libremente.
function updatePlayers(dt) {
  for (const p of G.players) {
    if (p.gone) continue;
    if (p.down) {
      const helper = G.players.find(q => q !== p && !q.down && dist2(q.x, q.y, p.x, p.y) < 55 * 55);
      if (helper) {
        p.reviveT += dt;
        if (p.reviveT >= REVIVE_TIME) {
          p.down = false; p.reviveT = 0; p.hp = p.maxHp * 0.4; p.inv = 2;
          burst(p.x, p.y, '#b6ffcf', 40, 260);
          sfx('revive');
          toast(`💚 ${pname(helper)} ha reanimado a ${pname(p)}`);
        }
      } else p.reviveT = Math.max(0, p.reviveT - dt * 0.5);
      continue;
    }
    if (G.online === 'host' && p.idx !== G.localIdx) {
      // El invitado mueve a su personaje en su propia pantalla y nos envía la posición.
      const r = G.remote[p.idx];
      if (r) { p.x = r.x; p.y = r.y; p.face = { x: r.fx, y: r.fy }; p.side = r.side; p.walk = r.walk; }
      p.inv -= dt; p.slowT = (p.slowT || 0) - dt; p.manaT = (p.manaT || 0) - dt;
      if (p.stats.regen && !G.noHeal) p.hp = Math.min(p.maxHp, p.hp + p.stats.regen * dt);
      continue;
    }
    const { dx, dy } = inputDir(p.idx);
    // Las telarañas de la Reina Araña ralentizan un rato.
    const sp = 170 * p.stats.speed * (p.slowT > 0 ? 0.55 : 1);
    p.x += dx * sp * dt; p.y += dy * sp * dt;
    if (dx || dy) {
      const l = Math.hypot(dx, dy);
      p.face = { x: dx / l, y: dy / l };
      if (Math.abs(dx) > 0.1) p.side = Math.sign(dx);
      p.walk += dt * 10;
    }
    p.inv -= dt; p.slowT = (p.slowT || 0) - dt; p.manaT = (p.manaT || 0) - dt;
    if (p.stats.regen && !G.noHeal) p.hp = Math.min(p.maxHp, p.hp + p.stats.regen * dt);
  }
  // Punto de referencia (para la mirada de los enemigos): el jugador de esta pantalla.
  G.cx = G.p.x; G.cy = G.p.y;
}

function updateEnemies(dt) {
  const far = Math.hypot(VW, VH) * 0.9 + 200;
  const damp = Math.min(1, dt * 10);
  for (const e of G.enemies) {
    if (e.dead) continue;
    const tg = nearestPlayer(e.x, e.y) || G.players[0];
    const dx = tg.x - e.x, dy = tg.y - e.y, d = Math.hypot(dx, dy) || 1;
    if (!e.boss && !e.elite && d > far) {
      // Reubica enemigos que quedaron muy lejos de todos los jugadores delante de uno de ellos.
      const c = spawnAround(), a = Math.atan2(c.y - e.y, c.x - e.x), nd = Math.hypot(VW, VH) / 2 + 60;
      e.x = c.x + Math.cos(a) * nd; e.y = c.y + Math.sin(a) * nd;
      continue;
    }
    let sp = e.speed * (e.frz > 0 ? 0 : e.slow > 0 ? 0.5 : 1);
    e.slow -= dt; e.frz -= dt; e.flash -= dt; e.wob += dt * 6;
    let mx = dx / d, my = dy / d;
    if (e.charmT > 0) {
      // Enamorado (ulti de Alex): se aleja de ti tambaleándose, sin atacar ni hacer daño al tocarte.
      e.charmT -= dt;
      const w = Math.sin(e.wob * 0.8 + e.id) * 0.9, c = Math.cos(w), s = Math.sin(w);
      const ax = -mx, ay = -my, csp = e.speed * 0.65;
      e.x += ((ax * c - ay * s) * csp + e.kx) * dt;
      e.y += ((ax * s + ay * c) * csp + e.ky) * dt;
      e.kx -= e.kx * damp; e.ky -= e.ky * damp;
      continue;
    }
    if (e.zig) {
      // Zigzag: el rumbo oscila a los lados.
      const z = Math.sin(e.wob * 0.7) * 0.9, c = Math.cos(z), sn = Math.sin(z);
      [mx, my] = [mx * c - my * sn, mx * sn + my * c];
    }
    if (e.charge) {
      // Embestida: 0 = persigue, 1 = se prepara (brilla), 2 = embiste en línea recta.
      const C = e.charge;
      e.shotT -= dt;
      if (e.mode === 0 && e.shotT <= 0 && d < C.range && e.frz <= 0) { e.mode = 1; e.modeT = C.wind; e.ca = Math.atan2(dy, dx); }
      if (e.mode === 1) {
        sp = 0; e.modeT -= dt;
        if (e.modeT <= 0) { e.mode = 2; e.modeT = C.time; e.dashT = 1; }
      } else if (e.mode === 2) {
        sp = e.frz > 0 ? 0 : C.speed; mx = Math.cos(e.ca); my = Math.sin(e.ca); e.modeT -= dt;
        if (e.modeT <= 0) { e.mode = 0; e.dashT = 0; e.shotT = C.cd * rand(0.85, 1.15); }
      }
    }
    if (e.bomb) {
      // Bomba: al llegar a tu lado enciende la mecha; explota aunque te alejes.
      const B = e.bomb;
      if (e.fuse < 0 && d < B.range + tg.r) { e.fuse = B.fuse; sfx('warn', 0.3); }
      if (e.fuse >= 0) {
        sp *= 0.35; e.fuse -= dt;
        if (e.fuse <= 0) { bombBlast(e); continue; }
      }
    }
    if (e.summon) {
      const S_ = e.summon;
      if (d < S_.range * 0.6) sp = -sp * 0.6; else if (d < S_.range * 0.9) sp = 0;
      e.shotT -= dt;
      if (e.shotT <= 0 && d < S_.range + 120) { e.shotT = S_.cd * rand(0.85, 1.15); summonAround(e, S_.type, S_.n); }
    }
    if (e.ranged) {
      // Los tiradores se paran a su alcance, pero ya no huyen: si te acercas, puedes alcanzarlos.
      const R = e.ranged.range;
      if (d < R * 0.85 && d > R * 0.4) sp = 0;
      e.shotT -= dt;
      if (e.shotT <= 0 && d < R + 60 && e.frz <= 0) {
        e.shotT = e.ranged.cd * rand(0.85, 1.15);
        enemyShoot(e, Math.atan2(dy, dx));
      }
    }
    e.x += (mx * sp + e.kx) * dt;
    e.y += (my * sp + e.ky) * dt;
    e.kx -= e.kx * damp; e.ky -= e.ky * damp;

    if (!e.boss) {
      query(e.x, e.y, e.r, o => {
        if (o === e) return;
        const sx = e.x - o.x, sy = e.y - o.y, sd = Math.hypot(sx, sy) || 0.01;
        const ov = e.r + o.r - sd;
        if (ov > 0) { const push = (o.boss ? ov : ov * 0.5) * 0.5; e.x += sx / sd * push; e.y += sy / sd * push; }
      });
    }
    for (const p of G.players) {
      if (!p.down && dist2(e.x, e.y, p.x, p.y) < (e.r + p.r) ** 2) damagePlayer(p, e.dmg);
    }
    if (e.boss) bossAI(e, dt, tg, dx / d, dy / d, d);
  }
}

function bombBlast(e) {
  const R = e.bomb.R;
  for (const p of G.players) if (!p.down && dist2(e.x, e.y, p.x, p.y) < (R + p.r) ** 2) damagePlayer(p, e.sdmg);
  G.effects.push({ type: 'boom', x: e.x, y: e.y, R, life: 0.35, max: 0.35 });
  netOut(['x', Math.round(e.x), Math.round(e.y), R]);
  G.shake = Math.max(G.shake, 5);
  sfx('boom', 0.05);
  // Se destruye sin dar experiencia ni botín.
  e.dead = true;
  burst(e.x, e.y, e.color, 14, 200);
}

function summonAround(e, type, n) {
  for (let i = 0; i < n && G.enemies.length < G.maxEnemies; i++) {
    const a = rand(0, TAU);
    const m = spawnEnemy(type, { pos: [e.x + Math.cos(a) * (e.r + 14), e.y + Math.sin(a) * (e.r + 14)] });
    m.xp = 0.5;
  }
  burst(e.x, e.y, '#5fe0c0', 10, 140);
  sfx('warn', 0.3);
}

function enemyShoot(e, a) {
  const r = e.ranged, n = r.n;
  // Tope de balas enemigas en pantalla: con muchos tiradores juntos ya no se forma una cortina imposible.
  if (G.ebullets.length > 45) { e.shotT = Math.max(e.shotT, 1); return; }
  for (let i = 0; i < n; i++) {
    const ang = a + spreadA(i, n, r.spread);
    G.ebullets.push({ x: e.x, y: e.y, vx: Math.cos(ang) * r.spd, vy: Math.sin(ang) * r.spd, r: 5, dmg: e.sdmg * (e.elite ? 1.5 : 1), life: 3, color: r.color });
  }
  e.flash = 0.06;
  sfx('pew', 0.12);
}

function bossRing(e, n, spd, dmg, color, extra) {
  e.phase += 0.3;
  for (let i = 0; i < n && G.ebullets.length < 300; i++) {
    const a = i / n * TAU + e.phase;
    G.ebullets.push(Object.assign({ x: e.x, y: e.y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, r: 7, dmg, life: 5, color }, extra));
  }
}
function bossFan(e, a, n, step, spd, dmg, color, r = 8) {
  for (let i = 0; i < n && G.ebullets.length < 300; i++) {
    const ang = a + spreadA(i, n, step);
    G.ebullets.push({ x: e.x, y: e.y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, r, dmg, life: 4, color });
  }
}

// Los jefes atacan a menudo y, con la mitad
// de la vida, se enfurecen: aún más rápidos, más proyectiles y se mueven más deprisa.
const BOSS_PACE = 1.35, BOSS_RAGE_PACE = 1.75;
function bossAI(e, dt, tg, ux, uy) {
  const aim = Math.atan2(uy, ux);
  if (!e.rage && e.hp < e.maxHp * 0.5) {
    e.rage = true;
    if (e.speed) e.speed *= 1.25;
    if (e.saveSpeed) e.saveSpeed *= 1.25;
    e.flash = 0.3; G.shake = Math.max(G.shake, 8);
    burst(e.x, e.y, e.color, 30, 220);
    toast(`💢 ¡${e.name} se enfurece!`);
    sfx('warn');
  }
  const pace = e.rage ? BOSS_RAGE_PACE : BOSS_PACE, extra = e.rage ? 4 : 0;
  // Los temporizadores de ataque corren más deprisa (los avisos del dragón duran lo mismo).
  const tdt = dt * pace;
  e.shotT -= tdt;
  if (e.ai === 'summon') {
    // Reina Araña: crías cada pocos segundos y anillos de telaraña que ralentizan.
    e.sumT -= tdt;
    if (e.sumT <= 0) { e.sumT = 5; summonAround(e, 'arana', 2 + G.players.length + (e.rage ? 2 : 0)); }
    if (e.shotT <= 0) { e.shotT = 2.8; bossRing(e, e.shots + extra, 150, 10, '#e8eaf5', { web: 1, r: 8 }); }
    return;
  }
  if (e.ai === 'charge') {
    // Dragón de Hueso: se prepara (brilla), embiste y escupe fuego en abanico al acabar.
    e.chT -= tdt;
    if (e.mode === 0 && e.chT <= 0) { e.mode = 1; e.modeT = 0.9; e.ca = aim; e.saveSpeed = e.saveSpeed || e.speed; e.speed = 0; }
    else if (e.mode === 1) {
      e.modeT -= dt;
      if (e.modeT <= 0) { e.mode = 2; e.modeT = 0.75; }
    } else if (e.mode === 2) {
      const sp = e.frz > 0 ? 0 : 520;
      // Contrarresta el movimiento normal (velocidad 0) y avanza recto.
      e.x += Math.cos(e.ca) * sp * dt; e.y += Math.sin(e.ca) * sp * dt;
      e.modeT -= dt;
      if (e.modeT <= 0) {
        e.mode = 0; e.chT = 4.5; e.speed = e.saveSpeed;
        bossFan(e, aim, e.shots + (e.rage ? 2 : 0), 0.16, 210, 16, '#ffb347', 9);
        G.shake = Math.max(G.shake, 6); sfx('boom', 0.1);
      }
    }
    if (e.mode === 0 && e.shotT <= 0) { e.shotT = 3.2; bossRing(e, 10 + extra, 150, 13, e.color); }
    return;
  }
  if (e.shotT > 0) return;
  e.shotT = e.final ? 1.8 : 2.6;
  bossRing(e, e.shots + extra, 160, e.final ? 18 : 12, e.color);
  // Además, todos los jefes de anillos lanzan una ráfaga dirigida (el Rey, más grande).
  if (e.ai === 'king') bossFan(e, aim, e.rage ? 5 : 3, 0.15, 230, 22, '#ffd75e');
  else bossFan(e, aim, e.rage ? 3 : 1, 0.18, 220, 14, e.color);
}

function updateBullets(dt) {
  for (const b of G.bullets) {
    DSRC = b.src || null;
    b.life -= dt;
    if (b.life <= 0) { if (b.kind === 'cohete') explode(b); b.dead = true; continue; }
    if (b.kind === 'meteoro') {
      b.t -= dt;
      if (b.t <= 0) { b.dead = true; explode(b); }
      continue;
    }
    if (b.kind === 'charco') {
      b.tick -= dt;
      if (b.tick <= 0) {
        b.tick = 0.5;
        // Los charcos no se acumulan: cada enemigo recibe veneno como mucho cada 0,45 s.
        query(b.x, b.y, b.r, e => {
          if (G.time - (e.poisT || -9) < 0.45) return;
          e.poisT = G.time;
          hurt(e, b.dmg, 0, 0, 0, true); e.flash = 0.08; if (b.ev) e.slow = Math.max(e.slow, 0.6);
        });
      }
      continue;
    }
    if (b.kind === 'bala') {
      if (b.mine) {
        // Mina: tras armarse, explota en cuanto la pisa un enemigo.
        b.arm -= dt;
        if (b.arm <= 0) query(b.x, b.y, b.r + 4, () => { if (!b.dead) { b.dead = true; explode(b); } });
        continue;
      }
      if (b.home) steer(b, dt);
      b.x += b.vx * dt; b.y += b.vy * dt;
      query(b.x, b.y, b.r, e => {
        if (b.dead) return;
        if (b.rehit) {
          // Golpea varias veces al mismo enemigo, con una pausa entre golpes.
          if (G.time - (b.hits.get(e) ?? -9) < b.rehit) return;
          b.hits.set(e, G.time);
        } else {
          if (b.hit.has(e)) return;
          b.hit.add(e);
        }
        const l = Math.hypot(b.vx, b.vy) || 1;
        hurt(e, b.dmg, b.vx / l, b.vy / l, b.kb);
        if (b.slow) e.slow = Math.max(e.slow, b.slow);
        if (b.leech && !b.owner.down) b.owner.hp = Math.min(b.owner.maxHp, b.owner.hp + b.leech);
        if (--b.pierce < 0) b.dead = true;
      });
    } else if (b.kind === 'cohete') {
      b.x += b.vx * dt; b.y += b.vy * dt;
      query(b.x, b.y, b.r, () => { if (!b.dead) { b.dead = true; explode(b); } });
    } else if (b.kind === 'chispa') {
      b.x += b.vx * dt; b.y += b.vy * dt;
      query(b.x, b.y, b.r, e => {
        if (b.dead || b.hit.has(e)) return;
        b.hit.add(e);
        const l = Math.hypot(b.vx, b.vy);
        hurt(e, b.dmg, b.vx / l, b.vy / l, 120);
        if (--b.pierce < 0) b.dead = true;
      });
    } else if (b.kind === 'disco') {
      const p = b.owner;
      b.t += dt; b.rot += dt * 18;
      if (b.t < b.out) {
        const sp = b.spd * (1 - b.t / b.out) + 40;
        b.x += b.vx * sp * dt; b.y += b.vy * sp * dt;
      } else {
        const dx = p.x - b.x, dy = p.y - b.y, d = Math.hypot(dx, dy) || 1;
        const sp = 200 + (b.t - b.out) * 700;
        b.x += dx / d * sp * dt; b.y += dy / d * sp * dt;
        if (d < p.r + b.r) { b.dead = true; continue; }
      }
      query(b.x, b.y, b.r, e => {
        if (G.time - (b.hits.get(e) ?? -9) < 0.35) return;
        b.hits.set(e, G.time);
        const kx = e.x - b.x, ky = e.y - b.y, l = Math.hypot(kx, ky) || 1;
        hurt(e, b.dmg, kx / l, ky / l, 150);
      });
    }
  }
}

function updateEBullets(dt) {
  for (const b of G.ebullets) {
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
    if (b.life <= 0) { b.dead = true; continue; }
    for (const p of G.players) {
      if (!p.down && dist2(b.x, b.y, p.x, p.y) < (b.r + p.r) ** 2) {
        if (b.web && p.inv <= 0) p.slowT = 1.6;
        damagePlayer(p, b.dmg); b.dead = true; break;
      }
    }
  }
}

// Atrae un objeto hacia el jugador en pie más cercano (según su radio de recogida).
function attract(g, dt) {
  const p = nearestPlayer(g.x, g.y);
  if (!p) return;
  const mr = 80 * p.stats.magnet;
  if (!g.mag && dist2(g.x, g.y, p.x, p.y) < mr * mr) g.mag = true;
  if (!g.mag) return;
  const dx = p.x - g.x, dy = p.y - g.y, d = Math.hypot(dx, dy) || 1;
  g.sp += 1100 * dt;
  const step = Math.min(d, (180 + g.sp) * dt);
  g.x += dx / d * step; g.y += dy / d * step;
}
const touching = (k, reach) => G.players.find(p => !p.down && dist2(k.x, k.y, p.x, p.y) < (p.r + reach) ** 2);

function updateGems(dt) {
  for (const g of G.gems) {
    attract(g, dt);
    const p = touching(g, 6);
    if (p) { g.dead = true; gainXp(g.v, p); sfx('gem', 0.035); }
  }
}

function updatePickups(dt) {
  for (const k of G.pickups) {
    k.t += dt;
    if (k.type === 'moneda') attract(k, dt);
    const p = touching(k, 16);
    if (!p) continue;
    k.dead = true;
    if (k.type === 'carne') { heal(p, 30); sfx('coin'); }
    else if (k.type === 'iman') {
      for (const g of G.gems) g.mag = true;
      for (const c of G.pickups) if (c.type === 'moneda') c.mag = true;
      sfx('chest');
      toast('🧲 ¡Todos los cristales vienen a ti!');
    } else if (k.type === 'cofre') openChestTeam();
    else if (k.type === 'moneda') { G.gold += k.v; G.coins--; sfx('coin', 0.05); }
  }
}

function updateFx(dt) {
  const damp = Math.min(1, dt * 4);
  for (const q of G.particles) {
    q.x += q.vx * dt; q.y += q.vy * dt; q.vx -= q.vx * damp; q.vy -= q.vy * damp;
    q.life -= dt; if (q.life <= 0) q.dead = true;
  }
  for (const t of G.texts) { t.y -= 32 * dt; t.life -= dt; if (t.life <= 0) t.dead = true; }
  for (const f of G.effects) { f.life -= dt; if (f.life <= 0) f.dead = true; }
}

// Acciones retrasadas con el reloj de la partida (no con setTimeout): en pausa se detienen
// y no pueden caer en otra partida.
function later(delay, fn) { (G.later || (G.later = [])).push({ t: G.time + delay, fn, src: DSRC }); }
function runLater() {
  if (!G.later || !G.later.length) return;
  const due = G.later.filter(x => x.t <= G.time);
  if (!due.length) return;
  G.later = G.later.filter(x => x.t > G.time);
  for (const x of due) { DSRC = x.src; x.fn(); }
  DSRC = null;
}

function update(dt) {
  // Instante congelado tras un golpe fuerte de ulti.
  if (G.hitstop > 0) { G.hitstop -= dt; return; }
  // Cámara lenta un instante al lanzar una definitiva.
  if (G.slowmo > 0) { G.slowmo -= dt; dt *= 0.4; }
  G.time += dt;
  runLater();
  buildGrid();
  updatePlayers(dt);
  spawner(dt);
  updateEvent(dt);
  updateEnemies(dt);
  buildGrid();
  for (const p of G.players) {
    if (p.down) continue;
    for (const w of p.weapons) {
      const src = { p, id: w.id }, nb = G.bullets.length;
      DSRC = src;
      W_UPDATE[w.id](w, dt, p, p.stats);
      // Las balas que acaba de disparar esta arma se apuntan a ella.
      for (let i = nb; i < G.bullets.length; i++) G.bullets[i].src = src;
    }
    DSRC = null;
  }
  updatePets(dt);
  updateBullets(dt);
  updateUlts(dt);
  updateEBullets(dt);
  updateGems(dt);
  updatePickups(dt);
  updateFx(dt);
  for (const a of [G.enemies, G.bullets, G.ebullets, G.gems, G.pickups, G.particles, G.texts, G.effects]) compact(a);
  G.shake = Math.max(0, G.shake - dt * 30);
  Sound.setMode(G.boss ? 'boss' : 'calm');
  if (state === 'play') for (const p of G.players) autoHealLevels(p);
  if (state === 'play' && G.players.some(p => p.pending > 0 && !p.gone)) openLevelUp();
}
