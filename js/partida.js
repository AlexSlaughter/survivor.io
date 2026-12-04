'use strict';
/*
 * Horda Nocturna — Estado de la partida, jugadores, entrada (teclado, táctil, mando), rejilla espacial, efectos y combate.
 * Scripts clásicos que comparten el ámbito global: el orden de carga está en index.html.
 */

// ---------- Estado ----------
const WMAX = 5, SLOTS = 4;
const PCOLORS = ['#4de1ff', '#ff6fb5', '#ffd166', '#7dff9a'];
// Versiones más oscuras de los colores de jugador para los textos de los menús (fondo claro).
const PTEXT = ['#3f8fb3', '#c9628f', '#b0841f', '#3a9a6c'];
let G = null;
let state = 'menu'; // menu | play | levelup | paused | countdown | over | win

// Suma las bonificaciones del equipo puesto. Cada nivel añade un 50% del valor base.
const itemValue = (v, lvl) => v * (1 + 0.5 * (lvl - 1));
function gearStats(gear) {
  const st = {};
  let weapon = null, weaponLvl = 1;
  if (!gear) return { st, weapon, weaponLvl };
  for (const sl of EQUIP_SLOTS) {
    const it = itemById(gear.equip[sl.id]);
    if (!it) continue;
    const lvl = gear.items[it.id] || 1;
    for (const k in it.stats) st[k] = (st[k] || 0) + itemValue(it.stats[k], lvl);
    if (it.weapon) { weapon = it.weapon; weaponLvl = lvl; }
  }
  return { st, weapon, weaponLvl };
}
const myGear = () => ({ items: S.items, equip: S.equip, pet: S.pet && S.pets[S.pet] ? { id: S.pet, lvl: S.pets[S.pet] } : null });

// `up` son las mejoras de la tienda de quien controla al personaje (en online, las del invitado).
function makePlayer(ch, idx, x, up = S.up, gear = null) {
  const ul = id => Math.floor(+up[id] || 0);
  const m = ch.mods;
  const p = {
    idx, x, y: 0, r: 14 * (ch.mods.size || 1), hp: 100, maxHp: 100, inv: 0, face: { x: 1, y: 0 }, side: 1, walk: 0, ch,
    color: PCOLORS[idx], down: false, reviveT: 0, revives: ul('renacer'), choices: 3 + ul('vision'),
    stats: { dmg: 1, cd: 1, speed: 1, regen: 0, magnet: 1, area: 1, proj: 0, armor: 0, xp: 1, gold: 1, dodge: 0, thorns: 0, leech: 0, luck: 0, mana: 0 },
    weapons: [], passives: {},
    // Cada jugador tiene su propia experiencia y su propio nivel.
    level: 1, xp: 0, xpNext: 5, pending: 0, opts: null, optsSent: false,
    // Una vez por partida se pueden volver a sortear las mejoras de una subida de nivel.
    rerolls: 1,
    // La definitiva se usa una sola vez por partida.
    ultUsed: false,
  };
  const s = p.stats;
  // Personaje
  p.maxHp += m.hp || 0; s.armor += m.armor || 0; s.speed += m.speed || 0; s.magnet += m.magnet || 0;
  s.dmg += m.dmg || 0; s.area += m.area || 0; s.cd *= m.cd || 1; s.regen += m.regen || 0;
  s.gold += m.gold || 0; s.xp += m.xp || 0;
  // Tienda
  s.dmg += 0.05 * ul('poder');
  p.maxHp += 10 * ul('vida');
  s.armor += ul('armadura');
  s.speed += 0.04 * ul('agilidad');
  s.cd *= Math.pow(0.97, ul('recarga'));
  s.magnet += 0.10 * ul('magnetismo');
  s.xp += 0.08 * ul('sabiduria');
  s.gold += 0.06 * ul('codicia');
  // Equipo
  const g = gearStats(gear), q = g.st;
  p.maxHp += q.hp || 0; s.armor += q.armor || 0; s.speed += q.speed || 0; s.dmg += q.dmg || 0;
  s.cd *= 1 - (q.cd || 0); s.area += q.area || 0; s.magnet += q.magnet || 0; s.xp += q.xp || 0;
  s.gold += q.gold || 0; s.regen += q.regen || 0;
  // El ataque principal lo da el arma equipada; sin arma, la pistola básica.
  p.startWeapon = g.weapon || 'basico';
  p.startWeaponLvl = g.weapon ? g.weaponLvl : 1;
  // Mascota: las pasivas suman aquí; las que actúan, en la partida (ver js/mascotas.js).
  const pet = gear && gear.pet && sanitizePet(gear.pet);
  if (pet) {
    p.pet = { id: pet.id, lvl: pet.lvl, x: x - 30, y: 20, t: 1.5 };
    if (pet.id === 'tortuga') { s.armor += pet.lvl >= 4 ? 2 : 1; p.maxHp += 5 * pet.lvl; }
    if (pet.id === 'hada') { s.xp += 0.06 + 0.03 * pet.lvl; s.luck += 0.05 * pet.lvl; }
  }
  p.maxHp = Math.max(1, Math.round(p.maxHp));
  p.hp = p.maxHp;
  return p;
}

// `online` (solo el anfitrión): { map, chars, ups, names, vw, vh } acordados en la sala.
function newGame(online) {
  // Reto semanal: mapa y reglas de la semana. Modo Jefes: solo jefes, uno detrás de otro.
  const week = online ? online.week || null : sel.weekly ? weeklyInfo().rules : null;
  const map = mapById(online ? online.map : week ? weeklyInfo().map.id : S.map), coop = !!online || S.mode === 'local';
  const rush = !week && (online ? !!online.rush : !!S.bossRush);
  const chars = online ? online.chars : [S.char, S.char2], ups = online ? online.ups : [S.up, S.up];
  // En cooperativo local el equipo de la cuenta lo lleva J1; en online, cada uno el suyo.
  const gears = online ? online.gears : [myGear(), null];
  const n = coop ? chars.length : 1;
  const players = [];
  for (let i = 0; i < n; i++) players.push(makePlayer(charById(chars[i]), i, coop ? (i - (n - 1) / 2) * 60 : 0, ups[i], gears[i]));
  G = {
    time: 0, spawnAcc: 0, nextElite: 60, nextSwarm: 45, bossIdx: 0, shake: 0, pending: 0,
    boss: null, opts: [], map, gold: 0, coins: 0, bossKills: 0,
    coop, players, p: players[0], cx: 0, cy: 0,
    kills: 0, chooserP: null, lvShown: null,
    // Con más jugadores aparecen algo más de enemigos (cada uno sube de nivel con lo que recoge),
    // un poco más resistentes, y los jefes aguantan más.
    diffHp: 1 + 0.1 * (n - 1), diffRate: 1 + 0.25 * (n - 1), diffBoss: 1 + 0.6 * (n - 1),
    maxEnemies: 380 + 40 * (n - 1),
    online: online ? 'host' : null, localIdx: 0, names: online ? online.names : null,
    remote: {}, views: online ? online.views : {}, slotOf: [], idxOf: {},
    eid: 0, netEvents: [], netT: 0,
    enemies: [], bullets: [], ebullets: [], gems: [], pickups: [], particles: [], texts: [], effects: [],
    ults: [], slowmo: 0, cutin: null,
    hard: !week && (online ? !!online.hard : !!S.hard), dmgMul: 1,
    bossRush: rush, brIdx: 0, brNext: 3, brMul: 1, week, spdMul: 1, coinMul: 1, noHeal: false, ev: null, evd: null,
    // Modo Sin Fin: tras el Rey del Abismo la partida sigue y cada vez es más difícil.
    endless: !week && !rush && (online ? !!online.endless : !!S.endless), kingDown: false, nextEndBoss: 0, endBosses: 0,
    killsBy: {}, 
  };
  if (G.hard) {
    // Hardcore: más vida, más daño, más enemigos, jefes más duros y sin Renacer.
    G.diffHp *= HARDCORE.hp; G.diffRate *= HARDCORE.rate; G.diffBoss *= HARDCORE.boss; G.dmgMul = HARDCORE.dmg;
    for (const p of players) p.revives = 0;
  }
  // Mapas de pesadilla: sus enemigos pegan más y salen más a menudo.
  G.dmgMul *= map.dmg || 1; G.diffRate *= map.rate || 1;
  for (const p of players) addWeapon(p, p.startWeapon, p.startWeaponLvl);
  if (week) applyWeekRules(week);
  // Modo Jefes: sin hordas no hay experiencia, así que se empieza con varias mejoras.
  if (rush) for (const p of players) rushLevels(p, RUSH_START_LV);
}

const alive = () => G.players.filter(p => !p.down);
function nearestPlayer(x, y) {
  let best = null, bd = Infinity;
  for (const p of G.players) {
    if (p.down) continue;
    const d = dist2(x, y, p.x, p.y);
    if (d < bd) { bd = d; best = p; }
  }
  return best;
}
const hasWeapon = (p, id) => p.weapons.find(w => w.id === id);
const addWeapon = (p, id, ilvl = 1) => p.weapons.push({ id, lvl: 1, t: 0.3, evolved: false, angle: 0, ilvl });
function addPassive(p, id) { p.passives[id] = (p.passives[id] || 0) + 1; PASSIVES[id].apply(p); }
const canEvolve = (p, w) => !w.evolved && w.lvl >= WMAX && !!p.passives[WEAPONS[w.id].evo];
function heal(p, n) { if (G.noHeal) return; p.hp = Math.min(p.maxHp, p.hp + n); addText(p.x, p.y - 24, '+' + n, '#6fffb0'); }
const pname = p => `J${p.idx + 1}`;
const ptag = p => (G.coop ? pname(p) + ': ' : '');

// ---------- Entrada ----------
// Teclado: en solitario WASD y flechas; en cooperativo J1 usa WASD y J2 las flechas.
// Táctil: en cooperativo, la mitad izquierda de la pantalla es de J1 y la derecha de J2.
// Mandos: el primero es de J1 y el segundo de J2.
const keys = {};
const newJoy = () => ({ active: false, id: null, ox: 0, oy: 0, x: 0, y: 0 });
const joys = [newJoy(), newJoy()];
const releaseJoys = () => { for (const j of joys) j.active = false; };
addEventListener('keydown', e => {
  keys[e.code] = true;
  if (e.code === 'Escape' || e.code === 'KeyP') togglePause();
  if (G && state === 'play' && !e.repeat) {
    const two = G.coop && !G.online;
    if (e.code === 'KeyQ' || e.code === 'Space') { e.preventDefault(); tryUlt(two ? 0 : G.localIdx || 0); }
    if (['Enter', 'NumpadEnter', 'ShiftRight', 'Numpad0'].includes(e.code)) tryUlt(two ? 1 : G.localIdx || 0);
  }
  if (state === 'levelup') {
    const i = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code);
    if (i >= 0) pickIndex(i);
    if (e.code === 'KeyR') rerollPick();
  }
  if ((state === 'over' || state === 'win') && e.code === 'Enter' && !(e.target instanceof HTMLButtonElement)) retry();
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; releaseJoys(); });
canvas.addEventListener('pointerdown', e => {
  if (state !== 'play' && state !== 'countdown') return;
  const ub = ultButtons.find(b => Math.hypot(e.clientX - b.x, e.clientY - b.y) < b.R);
  if (ub) { tryUlt(ub.idx); return; }
  // En cooperativo local, cada jugador usa su mitad de la pantalla partida.
  const second = splitSide() ? e.clientX >= W / 2 : e.clientY >= H / 2;
  const j = joys[G.coop && !G.online && second ? 1 : 0];
  if (j.active) return;
  j.active = true; j.id = e.pointerId;
  j.ox = j.x = e.clientX; j.oy = j.y = e.clientY;
  try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* nada */ }
});
canvas.addEventListener('pointermove', e => {
  const j = joys.find(q => q.active && q.id === e.pointerId);
  if (!j) return;
  j.x = e.clientX; j.y = e.clientY;
  // El joystick sigue al dedo si se aleja demasiado.
  const dx = j.x - j.ox, dy = j.y - j.oy, l = Math.hypot(dx, dy);
  if (l > JR * 1.6) { j.ox = j.x - dx / l * JR * 1.6; j.oy = j.y - dy / l * JR * 1.6; }
});
const endJoy = e => { for (const j of joys) if (j.id === e.pointerId) j.active = false; };
canvas.addEventListener('pointerup', endJoy);
canvas.addEventListener('pointercancel', endJoy);
canvas.addEventListener('contextmenu', e => e.preventDefault());

const getPads = () => Array.from((navigator.getGamepads && navigator.getGamepads()) || []).filter(Boolean);
const padPrev = [];
// Start pausa; A/B/X/Y eligen la mejora 1-4; RB vuelve a sortearlas.
function pollPads() {
  getPads().forEach((pad, i) => {
    const now = pad.buttons.map(b => b.pressed), prev = padPrev[i] || [];
    const hit = k => now[k] && !prev[k];
    padPrev[i] = now;
    if (hit(9)) togglePause();
    if (G && state === 'play' && (hit(3) || hit(4) || hit(5))) tryUlt(G.coop && !G.online ? i : G.localIdx || 0);
    if (state === 'levelup') {
      for (let k = 0; k < 4; k++) if (hit(k)) { pickIndex(k); break; }
      if (hit(5)) rerollPick();
    }
  });
}

function inputDir(idx) {
  let dx = 0, dy = 0;
  // En solitario y en online, el jugador de esta pantalla usa todos los controles.
  const solo = !G.coop || !!G.online;
  if (solo || idx === 0) {
    if (keys.KeyW) dy -= 1;
    if (keys.KeyS) dy += 1;
    if (keys.KeyA) dx -= 1;
    if (keys.KeyD) dx += 1;
  }
  if (solo || idx === 1) {
    if (keys.ArrowUp) dy -= 1;
    if (keys.ArrowDown) dy += 1;
    if (keys.ArrowLeft) dx -= 1;
    if (keys.ArrowRight) dx += 1;
  }
  const j = joys[solo ? 0 : idx];
  if (j.active) {
    const jx = j.x - j.ox, jy = j.y - j.oy, l = Math.hypot(jx, jy);
    if (l > 6) { const m = Math.min(l, JR) / JR; dx += jx / l * m; dy += jy / l * m; }
  }
  const pads = getPads(), pad = solo ? pads[0] : pads[idx];
  if (pad) {
    const ax = pad.axes[0] || 0, ay = pad.axes[1] || 0;
    if (Math.hypot(ax, ay) > 0.2) { dx += ax; dy += ay; }
    const b = k => pad.buttons[k] && pad.buttons[k].pressed;
    if (b(12)) dy -= 1;
    if (b(13)) dy += 1;
    if (b(14)) dx -= 1;
    if (b(15)) dx += 1;
  }
  const l = Math.hypot(dx, dy);
  if (l > 1) { dx /= l; dy /= l; }
  return { dx, dy };
}

// ---------- Rejilla espacial ----------
const CELL = 80;
const grid = new Map();
const gkey = (cx, cy) => (cx + 50000) * 100000 + (cy + 50000);
function buildGrid() {
  grid.clear();
  for (const e of G.enemies) {
    if (e.dead) continue;
    const k = gkey(Math.floor(e.x / CELL), Math.floor(e.y / CELL));
    let c = grid.get(k);
    if (!c) { c = []; grid.set(k, c); }
    c.push(e);
  }
}
function query(x, y, r, cb) {
  const R = r + 50;
  const x0 = Math.floor((x - R) / CELL), x1 = Math.floor((x + R) / CELL);
  const y0 = Math.floor((y - R) / CELL), y1 = Math.floor((y + R) / CELL);
  for (let cx = x0; cx <= x1; cx++) {
    for (let cy = y0; cy <= y1; cy++) {
      const c = grid.get(gkey(cx, cy));
      if (!c) continue;
      for (const e of c) {
        if (e.dead) continue;
        const rr = r + e.r, dx = e.x - x, dy = e.y - y;
        if (dx * dx + dy * dy < rr * rr) cb(e);
      }
    }
  }
}
function nearest(x, y, n, maxD) {
  const arr = [], m2 = maxD * maxD;
  for (const e of G.enemies) {
    if (e.dead) continue;
    const d = dist2(x, y, e.x, e.y);
    if (d < m2) arr.push([d, e]);
  }
  arr.sort((a, b) => a[0] - b[0]);
  return arr.slice(0, n).map(a => a[1]);
}

// ---------- Efectos ----------
// En online, el anfitrión apunta los efectos (sonidos, textos, partículas, avisos) para enviarlos al invitado.
function netOut(ev) { if (G && G.online === 'host' && G.netEvents.length < 300) G.netEvents.push(ev); }
const sfxLast = {};
function sfx(name, gap = 0.03) {
  Sound.play(name, gap);
  if (G && G.online === 'host') {
    const t = performance.now() / 1000;
    if (t - (sfxLast[name] || 0) >= gap) { sfxLast[name] = t; netOut(['s', name, gap]); }
  }
}
const DMG_COL = '#ffffff', BIG_COL = '#ffcf4d', CRIT_COL = '#ff4d6d';
const DMG_COLS = new Set([DMG_COL, BIG_COL, CRIT_COL]);
// `netOnly`: solo se envía a los invitados (el anfitrión tiene los números de daño desactivados).
function addText(x, y, txt, color, netOnly) {
  const big = color === CRIT_COL;
  if (!netOnly && G.texts.length < 90) G.texts.push({ x, y, txt, color, big, life: big ? 0.9 : 0.7 });
  // Como mucho 30 números de daño por instantánea para no saturar la conexión.
  if (G.online === 'host' && (G.netTexts = (G.netTexts || 0) + 1) <= 30) netOut(['t', Math.round(x), Math.round(y), txt, color]);
}
function burst(x, y, color, n, speed = 120) {
  netOut(['b', Math.round(x), Math.round(y), color, n, speed]);
  const cap = PART_CAP[qual()] || 400;
  if (qual() !== 'alta') n = Math.ceil(n * (qual() === 'baja' ? 0.35 : 0.6));
  for (let i = 0; i < n && G.particles.length < cap; i++) {
    const a = rand(0, TAU), s = rand(speed * 0.3, speed);
    G.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(0.3, 0.6), max: 0.6, color, size: rand(2, 4) });
  }
}
// Aviso grande (aparte del toast, para que no lo tape otro mensaje) cuando cae un compañero.
let alertTimer = 0;
function deathAlert(msg, sub, localOnly) {
  if (!localOnly) netOut(['d', msg, sub]);
  const t = $('deathAlert');
  t.innerHTML = '';
  const b = document.createElement('b'); b.textContent = msg; t.appendChild(b);
  if (sub) { const s = document.createElement('small'); s.textContent = sub; t.appendChild(s); }
  t.classList.remove('hidden');
  t.style.animation = 'none'; void t.offsetWidth; t.style.animation = '';
  clearTimeout(alertTimer);
  alertTimer = setTimeout(() => t.classList.add('hidden'), 3800);
}
let toastTimer = 0;
function toast(msg, localOnly) {
  if (!localOnly) netOut(['m', msg]);
  const t = $('toast');
  t.textContent = msg;
  t.classList.remove('hidden');
  t.style.animation = 'none'; void t.offsetWidth; t.style.animation = '';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.add('hidden'), 2600);
}

// ---------- Combate ----------
// Quién hace el daño que se está aplicando ({ p, id }: jugador y arma, 'ult' o 'espinas').
// Sirve para las estadísticas de daño por arma del final de la partida.
let DSRC = null;
function creditDmg(e, dmg) {
  if (!DSRC || !DSRC.p) return;
  const by = DSRC.p.dmgBy || (DSRC.p.dmgBy = {});
  by[DSRC.id] = (by[DSRC.id] || 0) + Math.min(dmg, Math.max(0, e.hp));
}
// Números de daño: blanco normal, amarillo los golpes fuertes y rojo grande los críticos.
function hurt(e, dmg, kx = 0, ky = 0, kb = 0, quiet = false, crit = false) {
  if (e.dead) return;
  creditDmg(e, dmg);
  e.hp -= dmg; e.flash = 0.08;
  if (kb && !e.boss && !e.dashT) { const f = e.heavy ? 0.2 : e.elite ? 0.3 : 1; e.kx += kx * kb * f; e.ky += ky * kb * f; }
  if (!quiet) {
    // En online los números van a los invitados aunque el anfitrión los tenga desactivados.
    if (S.cfg.dmg || G.online === 'host') {
      const txt = crit ? Math.round(dmg) + '!' : Math.round(dmg);
      addText(e.x + rand(-6, 6), e.y - e.r, txt, crit ? CRIT_COL : dmg >= 60 ? BIG_COL : DMG_COL, !S.cfg.dmg);
    }
    sfx('hit', 0.05);
  }
  if (e.hp <= 0) kill(e);
}

function kill(e) {
  e.dead = true;
  if (!e.boss) dieFx(e);
  G.kills++;
  const bk = e.boss ? 'boss' + (e.variant ?? 3) : e.type;
  G.killsBy[bk] = (G.killsBy[bk] || 0) + 1;
  sfx('kill', 0.04);
  burst(e.x, e.y, e.color, e.boss ? 50 : e.elite ? 20 : 6, e.boss ? 260 : 120);
  dropGem(e.x, e.y, e.xp);
  if (e.elite || e.boss) G.pickups.push({ type: 'cofre', x: e.x, y: e.y, t: 0 });
  else {
    // Trébol de la Suerte: el mejor del grupo multiplica las probabilidades de botín.
    const lk = 1 + Math.max(0, ...G.players.map(p => p.stats.luck || 0));
    const r = Math.random();
    if (r < 0.010 * lk) { if (!G.noHeal) G.pickups.push({ type: 'carne', x: e.x, y: e.y, t: 0 }); }
    else if (r < 0.014 * lk) G.pickups.push({ type: 'iman', x: e.x, y: e.y, t: 0 });
    else if (r < 0.05 * lk) dropCoin(e.x, e.y);
  }
  // Colmillo Vampírico: cura a quien esté cerca.
  for (const p of G.players) {
    if (p.down || !p.stats.leech || dist2(p.x, p.y, e.x, e.y) > 450 * 450) continue;
    if (!G.noHeal && Math.random() < p.stats.leech) p.hp = Math.min(p.maxHp, p.hp + 3);
  }
  if (e.boss) {
    // Si quedaba otro jefe vivo, su barra sigue en pantalla.
    if (G.boss === e) G.boss = G.enemies.find(o => o.boss && !o.dead) || null;
    G.shake = 14; G.bossKills++;
    if (G.bossRush) onRushKill();
    else if (e.final && !G.endless) endGame(true);
    else if (e.final && !G.kingDown) {
      // Sin Fin: la victoria ya está asegurada, pero la horda sigue.
      G.kingDown = true;
      toast('👑 ¡Rey del Abismo derrotado! Victoria asegurada… pero la horda no se detiene ♾️');
      sfx('win');
    } else {
      toast(`¡Has derrotado a ${e.name}!`);
    }
  }
}

// Limita las monedas en el suelo: si hay demasiadas, suma su valor a una existente.
function dropCoin(x, y) {
  if (G.coins >= 120) {
    const c = G.pickups.find(k => k.type === 'moneda' && !k.dead);
    if (c) { c.v += G.coinMul || 1; return; }
  }
  G.coins++;
  G.pickups.push({ type: 'moneda', x, y, t: 0, mag: false, sp: 0, v: G.coinMul || 1 });
}

function dropGem(x, y, v) {
  if (G.gems.length > 320) { pick(G.gems).v += v; return; }
  G.gems.push({ x: x + rand(-4, 4), y: y + rand(-4, 4), v, mag: false, sp: 0 });
}

// Cada jugador sube de nivel con la experiencia que recoge él mismo.
const xpFor = lvl => Math.floor(4 + lvl * 5 + Math.pow(lvl, 1.5));
function gainXp(v, p) {
  if (p.gone) return;
  p.xp += v * p.stats.xp;
  while (p.xp >= p.xpNext) {
    p.xp -= p.xpNext;
    p.level++;
    p.xpNext = xpFor(p.level);
    p.pending++;
  }
}

function damagePlayer(p, d) {
  if (p.down || p.inv > 0 || state !== 'play') return;
  const st = p.stats;
  // Capa Sombría: a veces esquivas el golpe.
  if (st.dodge && Math.random() < st.dodge) { p.inv = 0.3; addText(p.x, p.y - 26, '¡Esquivado!', '#b8c7ff'); return; }
  // Cristal de Maná: el escudo, si está cargado, bloquea el golpe entero.
  if (st.mana && (p.manaT || 0) <= 0) {
    p.manaT = 15 - 2 * st.mana; p.inv = 0.5;
    addText(p.x, p.y - 26, '¡Bloqueado!', '#9fd0ff');
    burst(p.x, p.y, '#9fd0ff', 14, 160);
    sfx('zap', 0.1);
    return;
  }
  // Cota de Espinas: devuelve daño a lo que te rodea.
  if (st.thorns) {
    const prevSrc = DSRC;
    DSRC = { p, id: 'espinas' };
    query(p.x, p.y, 110, e => {
      const kx = e.x - p.x, ky = e.y - p.y, l = Math.hypot(kx, ky) || 1;
      // Escala con el nivel del jugador para no quedarse corta cuando los enemigos ganan vida.
      hurt(e, st.thorns * st.dmg * (1 + 0.08 * p.level), kx / l, ky / l, 260);
    });
    DSRC = prevSrc;
    G.effects.push({ type: 'ring', x: p.x, y: p.y, R: 110, color: '#7bc96f', life: 0.4, max: 0.4 });
    netOut(['r', Math.round(p.x), Math.round(p.y), 110, '#7bc96f']);
  }
  // Modo Hardcore: todo pega más. La armadura resta daño, pero cada golpe hace al menos el 30%.
  d *= G.dmgMul || 1;
  const dmg = Math.max(1, d * 0.3, d - p.stats.armor);
  p.hp -= dmg; p.inv = 0.5;
  // Para el logro «Intocable»: cuánto se ha aguantado sin recibir ningún golpe.
  if (p.firstHit == null) p.firstHit = G.time;
  G.shake = Math.max(G.shake, 6);
  addText(p.x, p.y - 26, '-' + Math.round(dmg), '#ff5c6c');
  burst(p.x, p.y, '#ff5c6c', 8);
  sfx('hurt', 0.15);
  if (p.hp > 0) return;
  if (p.revives > 0) {
    p.revives--; p.revUsed = true;
    p.hp = p.maxHp * 0.5; p.inv = 2.5;
    query(p.x, p.y, 260, e => { if (!e.boss) hurt(e, 99999, 0, 0, 0, true); });
    for (const b of G.ebullets) b.dead = true;
    burst(p.x, p.y, '#fff7c2', 60, 320);
    G.shake = 12;
    sfx('revive');
    toast(`🕊️ ${ptag(p)}¡Renaces de tus cenizas!`);
  } else if (G.coop && alive().length > 1) {
    // En cooperativo, el jugador cae y su compañero puede reanimarlo.
    p.hp = 0; p.down = true; p.reviveT = 0;
    burst(p.x, p.y, p.color, 30, 200);
    sfx('warn');
    deathAlert(`💀 ¡${(G.names && G.names[p.idx]) || pname(p)} ha muerto!`, 'Quédate a su lado para reanimarlo');
  } else {
    p.hp = 0; p.down = true;
    endGame(false);
  }
}
