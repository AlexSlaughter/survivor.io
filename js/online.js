'use strict';
/*
 * Horda Nocturna — Cooperativo online (anfitrión e invitados) y amigos.
 * Scripts clásicos que comparten el ámbito global: el orden de carga está en index.html.
 */

// ---------- Online ----------
// El anfitrión simula la partida y envía instantáneas ~20 veces por segundo.
// El invitado mueve a su personaje en su pantalla, envía su posición y dibuja el resto interpolado.
const ETYPE_IDS = ['slime', 'murcielago', 'espectro', 'bruto', 'boss', 'escupidor', 'brujo', 'arana', 'lobo', 'calabaza', 'golem', 'invocador'];
const ETYPE_IDX = Object.fromEntries(ETYPE_IDS.map((k, i) => [k, i]));
const PICK_IDS = ['cofre', 'carne', 'iman', 'moneda'];
const BULLET_IDS = ['chispa', 'disco', 'bala', 'cohete', 'meteoro', 'charco'];
const BULLET_IDX = Object.fromEntries(BULLET_IDS.map((k, i) => [k, i]));
const PICK_IDX = { cofre: 0, carne: 1, iman: 2, moneda: 3 };
const r1 = v => Math.round(v * 10) / 10;
let lobby = null;      // { role, remotes: {plaza: datos}, roster: [...] } mientras se prepara la sala
let lastOnline = null; // 'host' | 'guest' tras una partida online (para la revancha)
const listNames = names => {
  const n = names.map(esc);
  return n.length > 1 ? n.slice(0, -1).join(', ') + ' y ' + n[n.length - 1] : n.join('');
};

function makeSnapshot(who, view) {
  // Para un invitado (`who`), solo lo que puede ver él (con el tamaño de su pantalla). Sin `who`,
  // todo lo que pueda verse alrededor de cualquier jugador (con la pantalla más grande de todos).
  const vs = view ? [view] : Object.values(G.views || {});
  const hw = (view ? (view.vw || VW) : Math.max(VW, ...vs.map(v => v.vw || 0))) / 2 + 120;
  const hh = (view ? (view.vh || VH) : Math.max(VH, ...vs.map(v => v.vh || 0))) / 2 + 120;
  const cs = who ? [who] : G.players.filter(p => !p.gone);
  const near = o => cs.some(p => Math.abs(o.x - p.x) < hw && Math.abs(o.y - p.y) < hh);
  const R = Math.round;
  const snap = {
    t: 's', time: G.time, k: G.kills, g: G.gold, sh: r1(G.shake),
    b: G.boss && !G.boss.dead ? [G.boss.name, R(G.boss.hp), R(G.boss.maxHp), G.boss.color] : 0,
    p: G.players.map(p => [r1(p.x), r1(p.y), r1(p.hp), p.maxHp, p.down ? 1 : 0, r1(p.reviveT), r1(p.face.x), r1(p.face.y),
      p.side, r1(p.walk), r1(p.inv), p.revives, Math.round(p.stats.speed * (p.slowT > 0 ? 0.55 : 1) * 100) / 100,
      p.weapons.map(w => [w.id, w.lvl, w.evolved ? 1 : 0, Math.round(w.angle * 100) / 100, w.n || 0, r1(w.R || 0), r1(w.br || 0)]),
      p.passives, p.gone ? 1 : 0, p.level, r1(p.xp), p.xpNext, p.slowT > 0 ? 1 : 0, p.ultUsed ? 1 : 0, p.pet ? p.pet.id : 0]),
    e: [], bu: [], eb: [], gm: [], pk: [], evd: G.evd || 0,
  };
  // Para un invitado, más compacto: posiciones relativas a su jugador (`o`) y cada id como la
  // diferencia con el anterior (los ids van casi seguidos), así cada enemigo ocupa mucho menos.
  const ox = who ? R(who.x) : 0, oy = who ? R(who.y) : 0;
  if (who) snap.o = [ox, oy];
  let lastId = 0;
  for (const e of G.enemies) {
    if (e.dead || (!e.boss && !near(e))) continue;
    // Formato compacto: id, tipo, x, y, banderas (golpeado, élite, jefe, final) y, solo para élites y jefes, radio y vida.
    const f = (e.flash > 0 ? 1 : 0) | (e.elite ? 2 : 0) | (e.boss ? 4 : 0) | (e.final ? 8 : 0) | (isWarn(e) ? 16 : 0) | (e.rage ? 32 : 0) | (e.charmT > 0 ? 64 : 0);
    const row = [who ? e.id - lastId : e.id, ETYPE_IDX[e.type], R(e.x) - ox, R(e.y) - oy, f];
    lastId = e.id;
    if (e.elite || e.boss) row.push(r1(e.r), Math.round(e.hp / e.maxHp * 100) / 100);
    if (e.boss) row.push(e.variant, Math.round((e.ca || 0) * 100) / 100);
    snap.e.push(row);
  }
  G.netTexts = 0;
  for (const b of G.bullets) {
    if (b.dead || !near(b)) continue;
    const k = BULLET_IDX[b.kind];
    snap.bu.push(k === 1 ? [1, R(b.x), R(b.y), 0, 0, r1(b.r), b.ev ? 1 : 0, r1(b.rot), 0, b.skin || 0]
      : k === 4 ? [4, R(b.x), R(b.y), 0, 0, R(b.R), b.ev ? 1 : 0, Math.round(b.t * 100) / 100]
      : k === 5 ? [5, R(b.x), R(b.y), 0, 0, R(b.r), b.ev ? 1 : 0, r1(b.life)]
      : [k, R(b.x), R(b.y), R(b.vx), R(b.vy), r1(b.r), b.ev ? 1 : 0, 0, b.color || 0, b.shape || 0]);
  }
  for (const b of G.ebullets) if (!b.dead && near(b)) snap.eb.push(b.web ? [R(b.x) - ox, R(b.y) - oy, R(b.vx), R(b.vy), b.r, b.color, 1] : [R(b.x) - ox, R(b.y) - oy, R(b.vx), R(b.vy), b.r, b.color]);
  for (const g of G.gems) if (!g.dead && near(g)) snap.gm.push(g.v === 1 ? [R(g.x), R(g.y)] : [R(g.x), R(g.y), g.v]);
  for (const k of G.pickups) if (!k.dead && near(k)) snap.pk.push([PICK_IDX[k.type], R(k.x), R(k.y), r1(k.t)]);
  return snap;
}

// Anfitrión: los efectos y avisos van por el canal fiable (no pueden perderse) y cada invitado
// recibe su propia instantánea por el canal rápido, comprimida y numerada.
function sendSnapshots() {
  const ev = G.netEvents.splice(0);
  if (ev.length) Net.send({ t: 'ev', ev });
  G.snapN = (G.snapN || 0) + 1;
  for (const slot of Net.openSlots()) {
    const idx = G.idxOf[slot], p = idx != null && G.players[idx];
    if (!p || p.gone) continue;
    const snap = makeSnapshot(p, G.views[slot]);
    snap.n = G.snapN;
    Net.sendFast(slot, snap, true);
  }
}

function viewPlayer(ch, idx, x) {
  return {
    idx, x, y: 0, px: x, py: 0, tx: x, ty: 0, r: 14 * (ch.mods.size || 1), hp: 100, maxHp: 100, inv: 0, face: { x: 1, y: 0 }, side: 1, walk: 0,
    ch, color: PCOLORS[idx], down: false, reviveT: 0, revives: 0, stats: { speed: 1 }, weapons: [], passives: {},
    level: 1, xp: 0, xpNext: 5,
  };
}

function startGuest(m) {
  Sound.init();
  lastOnline = 'guest';
  const n = m.chars.length;
  G = {
    online: 'guest', localIdx: m.you || 1, coop: true, map: mapById(m.map), names: m.names, hard: !!m.hard, endless: !!m.endless,
    bossRush: !!m.rush, week: Array.isArray(m.week) ? m.week.filter(r => WEEK_RULES[r]) : null, evd: null,
    time: 0, kills: 0, gold: 0, shake: 0, boss: null, cx: 0, cy: 0,
    players: m.chars.map((c, i) => viewPlayer(charById(c), i, (i - (n - 1) / 2) * 60)),
    ults: [], cutin: null,
    enemies: [], emap: new Map(), bullets: [], ebullets: [], gems: [], pickups: [], particles: [], texts: [], effects: [],
    snapT: performance.now(), snapDt: 0.05, sendT: 0, guestOpts: null, opts: [],
  };
  G.p = G.players[G.localIdx];
  beginPlay();
  toast(`🌐 Jugando con ${listNames(m.names.filter((_, i) => i !== G.localIdx))}` + (isTouch ? ' · arrastra el dedo para moverte' : ''), true);
}

function applySnapshot(sn) {
  // Por el canal rápido pueden llegar desordenadas: se ignora cualquiera más vieja que la última.
  if (sn.n != null) { if (sn.n <= (G.snapN || 0)) return; G.snapN = sn.n; }
  const now = performance.now();
  // Intervalo entre instantáneas, suavizado: con datos móviles llegan a ritmo irregular y, sin
  // suavizar, los enemigos irían a saltos.
  G.snapDt = G.snapDt * 0.75 + Math.max(0.04, Math.min(0.25, (now - G.snapT) / 1000)) * 0.25;
  G.snapT = now;
  G.time = sn.time; G.kills = sn.k; G.gold = sn.g;
  G.evd = sn.evd || null;
  G.shake = Math.max(G.shake, sn.sh || 0);
  G.boss = sn.b ? { name: sn.b[0], hp: sn.b[1], maxHp: sn.b[2], color: sn.b[3], dead: false } : null;
  sn.p.forEach((v, i) => {
    const p = G.players[i];
    if (!p) return;
    const [x, y, hp, maxHp, down, reviveT, fx, fy, side, walk, inv, revives, speed, weapons, passives, gone, level, xp, xpNext, slowed, ultUsed, petId] = v;
    if (!petId || !petById(petId)) p.pet = null;
    else if (!p.pet || p.pet.id !== petId) p.pet = { id: petId, x: null, y: null };
    p.ultUsed = !!ultUsed;
    p.slowT = slowed ? 1 : 0;
    p.gone = !!gone;
    const wasDown = p.down;
    Object.assign(p, {
      hp, maxHp, down: !!down, reviveT, inv, revives, passives, level: level || 1, xp: xp || 0, xpNext: xpNext || 5,
      weapons: weapons.map(w => ({ id: w[0], lvl: w[1], evolved: !!w[2], angle: w[3], n: w[4], R: w[5], br: w[6] })),
    });
    p.stats.speed = speed;
    if (i === G.localIdx) {
      // Nuestra posición la decide esta pantalla, salvo si estamos caídos o muy desincronizados.
      if (p.down || wasDown || dist2(p.x, p.y, x, y) > 300 * 300) { p.x = x; p.y = y; }
    } else {
      p.px = p.x; p.py = p.y; p.tx = x; p.ty = y;
      if (dist2(p.x, p.y, x, y) > 400 * 400) { p.px = x; p.py = y; }
      p.face = { x: fx, y: fy }; p.side = side; p.walk = walk;
    }
  });
  const seen = new Set(), list = [];
  const [ox, oy] = sn.o || [0, 0];
  let lastId = 0;
  for (const v of sn.e) {
    let [id, ti, x, y, f, r, hpk, variant, ca] = v;
    if (sn.o) { id += lastId; lastId = id; x += ox; y += oy; }
    let e = G.emap.get(id);
    if (!e) { e = { id, x, y, wob: rand(0, TAU), flash: 0, born: sn.time }; G.emap.set(id, e); }
    e.px = e.x; e.py = e.y; e.tx = x; e.ty = y;
    if (dist2(e.x, e.y, x, y) > 300 * 300) { e.px = x; e.py = y; }
    e.type = ETYPE_IDS[ti]; e.elite = !!(f & 2); e.boss = !!(f & 4); e.final = !!(f & 8); e.warn = !!(f & 16); e.rage = !!(f & 32); e.charm = !!(f & 64);
    e.variant = variant ?? -1; e.ca = ca || 0;
    e.r = r || ETYPES[e.type].r;
    if (f & 1) e.flash = 0.08;
    e.hp = hpk ?? 1; e.maxHp = 1;
    e.color = e.boss ? (G.boss ? G.boss.color : '#8a5cff') : G.map.colors[e.type] || ETYPES[e.type].color;
    seen.add(id); list.push(e);
  }
  const me = G.players[G.localIdx];
  for (const [id, e] of [...G.emap]) {
    if (seen.has(id)) continue;
    // Si desaparece cerca de nosotros, es que ha muerto: animación de muerte.
    if (me && !e.boss && Math.abs(e.x - me.x) < VW / 2 && Math.abs(e.y - me.y) < VH / 2) dieFx(e);
    G.emap.delete(id);
  }
  G.enemies = list;
  G.bullets = sn.bu.map(v => {
    const b = { kind: BULLET_IDS[v[0]], x: v[1], y: v[2], vx: v[3], vy: v[4], r: v[5], ev: !!v[6], rot: v[7], color: v[8] || '#fff', shape: v[9] || null, skin: v[9] || null };
    if (b.kind === 'meteoro') { b.R = b.r; b.t = v[7]; b.max = 0.6; }
    else if (b.kind === 'charco') b.life = v[7];
    return b;
  });
  G.ebullets = sn.eb.map(v => ({ x: v[0] + ox, y: v[1] + oy, vx: v[2], vy: v[3], r: v[4], color: v[5], web: v[6] || 0 }));
  G.gems = sn.gm.map(v => ({ x: v[0], y: v[1], v: v[2] || 1 }));
  G.pickups = sn.pk.map(v => ({ type: PICK_IDS[v[0]], x: v[1], y: v[2], t: v[3] }));
  for (const ev of sn.ev || []) applyEvent(ev);
}

function applyEvent(ev) {
  switch (ev[0]) {
    case 's': Sound.play(ev[1], ev[2]); break;
    case 't': if (S.cfg.dmg || !DMG_COLS.has(ev[4])) addText(ev[1], ev[2], ev[3], ev[4]); break;
    case 'b': burst(ev[1], ev[2], ev[3], ev[4], ev[5]); break;
    case 'm': toast(ev[1]); break;
    case 'C': chestNotice(ev[5], ev[1], ev[2], ev[3], ev[4], true); break;
    case 'd': deathAlert(ev[1], ev[2], true); break;
    case 'z': G.effects.push({ type: 'bolt', x: ev[1], y: ev[2], R: ev[3], life: 0.3, max: 0.3, seed: ev[4], ev: !!ev[5] }); break;
    case 'k': G.effects.push({ type: 'slash', x: ev[1], y: ev[2], a: ev[3], R: ev[4], arc: ev[5], color: ev[6], life: 0.22, max: 0.22 }); break;
    case 'r': G.effects.push({ type: 'ring', x: ev[1], y: ev[2], R: ev[3], color: ev[4], life: 0.4, max: 0.4 }); break;
    case 'p': G.effects.push({ type: 'punch', x: ev[1], y: ev[2], a: ev[3], R: ev[4], life: 0.28, max: 0.28 }); break;
    case 'x': G.effects.push({ type: 'boom', x: ev[1], y: ev[2], R: ev[3], life: 0.35, max: 0.35 }); break;
    case 'w': G.effects.push({ type: 'whip', x: ev[1], y: ev[2], a: ev[3], R: ev[4], h: ev[5], ev: !!ev[6], life: 0.25, max: 0.25 }); break;
    case 'U': if (!ULT_DUR[ev[1]] || !G.players[ev[2]]) break; startUlt(ev[1], ev[2], ev[3], ev[4], ev[5], ev[6], ev[7], false); break;
    case 'c': G.effects.push({ type: 'chain', pts: ev[1], ev: !!ev[2], life: 0.25, max: 0.25 }); break;
    case 'i': G.effects.push({ type: 'ice', x: ev[1], y: ev[2], R: ev[3], life: 0.45, max: 0.45 }); break;
  }
}

function updateGuest(dt) {
  const k = Math.min(1, (performance.now() - G.snapT) / 1000 / G.snapDt);
  for (const e of G.enemies) {
    e.x = e.px + (e.tx - e.px) * k; e.y = e.py + (e.ty - e.py) * k;
    e.wob += dt * 6; e.flash -= dt;
  }
  for (const p of G.players) {
    if (p.idx !== G.localIdx) { p.x = p.px + (p.tx - p.px) * k; p.y = p.py + (p.ty - p.py) * k; }
    for (const w of p.weapons) if (w.id === 'orbe') w.angle += (w.evolved ? 4.4 : 3.6) * dt;
  }
  for (const b of G.bullets) {
    if (b.kind === 'meteoro') b.t = Math.max(0, b.t - dt);
    else if (b.kind === 'charco') b.life -= dt;
    else { b.x += b.vx * dt; b.y += b.vy * dt; b.rot += dt * 18; }
  }
  for (const b of G.ebullets) { b.x += b.vx * dt; b.y += b.vy * dt; }
  for (const q of G.pickups) q.t += dt;

  const me = G.players[G.localIdx];
  if (state === 'play' && !me.down) {
    const { dx, dy } = inputDir(G.localIdx);
    const sp = 170 * me.stats.speed;
    me.x += dx * sp * dt; me.y += dy * sp * dt;
    if (dx || dy) {
      const l = Math.hypot(dx, dy);
      me.face = { x: dx / l, y: dy / l };
      if (Math.abs(dx) > 0.1) me.side = Math.sign(dx);
      me.walk += dt * 10;
    }
  }
  G.cx = me.x; G.cy = me.y;
  G.sendT -= dt;
  if (G.sendT <= 0) {
    G.sendT = 1 / 30;
    G.inN = (G.inN || 0) + 1;
    Net.sendFast(null, { t: 'in', n: G.inN, x: r1(me.x), y: r1(me.y), fx: r1(me.face.x), fy: r1(me.face.y), side: me.side, walk: r1(me.walk) });
  }
  updateFx(dt);
  updateUlts(dt);
  for (const a of [G.particles, G.texts, G.effects]) compact(a);
  G.shake = Math.max(0, G.shake - dt * 30);
  Sound.setMode(G.boss ? 'boss' : 'calm');
}

function guestChoose(i) {
  Sound.play('click');
  Net.send({ t: 'pick', i });
  G.guestOpts = null;
  showWaiting('Aplicando mejora…');
}

function guestEnd(m) {
  state = m.win ? 'win' : 'over';
  releaseJoys();
  Sound.stopMusic();
  Sound.play(m.win ? 'win' : 'lose');
  const map = mapById(m.map);
  // Los datos vienen del anfitrión: solo números válidos (un valor raro no debe estropear el guardado).
  const num = (v, max) => { v = +v; return Number.isFinite(v) ? Math.max(0, Math.min(max, v)) : 0; };
  const time = num(m.time, 36000), base = Math.floor(num(m.base, 1000000));
  const level = Math.floor(num(m.levels && m.levels[G.localIdx], 999)) || 1;
  const bossKills = Math.floor(num(m.bossKills, 99)), at = (k, max) => Math.floor(num(Array.isArray(m[k]) ? m[k][G.localIdx] : 0, max));
  const killsBy = {};
  for (const b of BESTIARY) { const n = Math.floor(num(m.killsBy && m.killsBy[b.id], 1e7)); if (n) killsBy[b.id] = n; }
  const run = {
    win: !!m.win, time, map: map.id, hard: !!m.hard, endless: !!m.endless, coop: true, rush: !!m.rush, weekly: !!m.week,
    kills: Math.floor(num(m.kills, 1e7)), bossKills, killsBy, level, evos: at('evos', 20), noHit: at('noHit', 36000),
    char: S.char,
    // Sin Renacer: si al terminar le quedan todos los que tenía (en Hardcore no hay).
    noRevive: (() => { const me = G.players[G.localIdx]; return !!me && me.revives >= (m.hard ? 0 : upLvl('renacer')); })(),
  };
  const r = recordRun(!!m.win, time, map, base, 1 + 0.06 * upLvl('codicia') + (gearStats(myGear()).st.gold || 0), bossKills, !!m.hard, run);
  r.hard = !!m.hard; r.endless = !!m.endless;
  Object.assign(r, { t: time, bossKills, level, kills: Math.floor(num(m.kills, 1e7)) });
  const me = G.players[G.localIdx];
  r.dmg = dmgHtml(Array.isArray(m.dmg) ? m.dmg[G.localIdx] : null, me && me.ch);
  $('retryBtn').classList.add('hidden');
  showEnd(m.win, m.win ? '¡Victoria!' : 'Habéis caído', '🌐 Online: ' + listNames(G.names) + '<br>', r,
    '<br><span id="endWait" class="sub">Esperando a que el anfitrión decida si jugáis otra vez…</span>');
}

// Mensajes recibidos. En el anfitrión, `slot` es la plaza del invitado que lo envía.
Net.onMessage = (m, slot) => {
  if (m.t === 'hello') return onHello(m, slot);
  if (m.t === 'roster') { if (lobby) { lobby.roster = m.list; renderLobby(); } return; }
  if (m.t === 'start') return startGuest(m);
  if (!G) return;
  if (G.online === 'guest') {
    switch (m.t) {
      case 's': applySnapshot(m); break;
      case 'ev': for (const ev of m.ev) applyEvent(ev); break;
      case 'lvl':
        if (state !== 'levelup') Sound.play('level');
        state = 'levelup'; releaseJoys();
        G.guestOpts = Array.isArray(m.opts) ? m.opts.slice(0, 4) : null; G.guestRr = +m.rr || 0;
        renderChoices(`¡<span style="color:${PTEXT[G.localIdx]}">Subes al nivel ${Math.floor(+m.lv) || ''}</span>!`, Array.isArray(m.opts) ? m.opts.slice(0, 4) : [], pickIndex, G.guestRr);
        break;
      case 'wait': {
        if (state !== 'levelup') Sound.play('level');
        state = 'levelup'; releaseJoys(); G.guestOpts = null;
        const who = [].concat(m.who).filter(i => Number.isInteger(i) && G.names[i] != null);
        showWaiting(`Esperando a que ${listNames(who.map(i => G.names[i]))} ${who.length > 1 ? 'elijan sus mejoras' : 'elija su mejora'}…`, PTEXT[who[0] || 0]);
        break;
      }
      case 'go': if (state === 'levelup') startCountdown(); break;
      case 'paused': guestSetPaused(m.on); break;
      case 'resume': if (state === 'paused') startCountdown(); break;
      case 'end': guestEnd(m); break;
      case 'emo': showEmote(m.p, m.i); break;
    }
  } else if (G.online === 'host') {
    const idx = G.idxOf[slot];
    if (idx == null) return;
    switch (m.t) {
      case 'in': if (!(m.n < ((G.remote[idx] || {}).n || 0))) G.remote[idx] = m; break;
      case 'view': G.views[slot] = { vw: m.vw, vh: m.vh }; break;
      case 'pausereq': togglePause(); break;
      case 'pick': choose(G.players[idx], m.i); break;
      case 'reroll': reroll(G.players[idx]); break;
      case 'ult': if (state === 'play') castUlt(G.players[idx]); break;
      case 'emo': if (EMOTES[m.i]) { showEmote(idx, m.i); Net.send({ t: 'emo', p: idx, i: m.i }); } break;
    }
  }
};

Net.onState = (st, info) => {
  const slot = info && info.slot;
  if (st === 'waiting') lobbyStatus('Comparte este código con tus amigos (hasta 3). Esperando a que se unan…');
  else if (st === 'connecting') { if (Net.role === 'guest') lobbyStatus('Conectando…'); }
  else if (st === 'open') {
    if (Net.role === 'host') { Net.sendTo(slot, myHello()); sendRoster(); }
    else { Net.send(myHello()); lobbyStatus('Conectado. Esperando al anfitrión…'); }
  } else if (st === 'failed') {
    lobbyStatus(Net.hasTurn()
      ? 'No se ha podido conectar. Revisad vuestra conexión a Internet y volved a intentarlo.'
      : 'No se ha podido conectar: vuestras redes no permiten la conexión directa (pasa casi siempre con datos móviles). Probad los dos con wifi, o configurad un servidor TURN (ver README).', true);
  } else if (st === 'error') {
    lobbyStatus('Error con la sala: ' + Cloud.message(info) + ' (revisa las reglas de Firestore, ver README).', true);
  } else if (st === 'closed') onDisconnect(slot);
};

addEventListener('resize', () => { if (G && G.online === 'guest') Net.send({ t: 'view', vw: VW, vh: VH }); });

function myName() { return (Cloud.user && Cloud.user.name) || 'Jugador'; }
// Versión del protocolo online: si anfitrión e invitado no coinciden, uno tiene la página sin actualizar.
const NET_VER = 4;
function myHello() { return { t: 'hello', nv: NET_VER, uid: Cloud.user ? Cloud.user.uid : '', name: myName(), char: S.char, up: S.up, items: S.items, equip: S.equip, pet: myGear().pet, vw: VW, vh: VH }; }

function lobbyStatus(text, err) {
  const el = $('lobbyStatus');
  el.textContent = text;
  el.classList.toggle('err', !!err);
}
// Lista de jugadores de la sala, en orden (J1 = anfitrión).
function hostRoster() {
  const slots = Object.keys(lobby.remotes).sort();
  return [{ name: myName(), char: S.char }, ...slots.map(k => ({ name: lobby.remotes[k].name, char: lobby.remotes[k].char }))];
}
function sendRoster() {
  if (!lobby || lobby.role !== 'host') return;
  Net.send({ t: 'roster', list: hostRoster() });
  renderLobby();
}
function renderLobby() {
  if (!lobby) return;
  const host = lobby.role === 'host';
  const rows = host ? hostRoster() : (lobby.roster || []);
  const out = [];
  for (let i = 0; i < Net.MAX_PLAYERS; i++) {
    const r = rows[i];
    out.push(`<div class="lp" style="border-color:${PTEXT[i]}"><b style="color:${PTEXT[i]}">J${i + 1}${i === 0 ? ' · anfitrión' : ''}</b> ` +
      (r ? `${esc(r.name)} — ${esc(charById(r.char).name)}` : '<span class="sub">plaza libre…</span>') + '</div>');
  }
  $('lobbyPlayers').innerHTML = out.join('');
  renderLobbyFriends();
  const guests = host ? Object.keys(lobby.remotes).length : 0;
  $('lobbyStart').classList.toggle('hidden', !(host && guests > 0));
  if (host && guests > 0 && !G) lobbyStatus(`Jugadores: ${guests + 1}/${Net.MAX_PLAYERS}. Pulsa «¡Comenzar!» cuando estéis listos, o espera a más amigos.`);
}

function onHello(m, slot) {
  if (!lobby) lobby = { role: Net.role, remotes: {}, roster: [] };
  if ((+m.nv || 1) !== NET_VER) {
    lobbyStatus('Uno de vosotros tiene una versión antigua del juego. Recargad la página los dos y volved a entrar en la sala.', true);
    Sound.play('error');
    if (lobby.role === 'host') return;
  }
  if (lobby.role === 'host') {
    lobby.remotes[slot] = { uid: String(m.uid || ''), name: String(m.name || 'Jugador').slice(0, 40), char: m.char, up: sanitizeUp(m.up), gear: Object.assign(sanitizeGear(m.items, m.equip), { pet: sanitizePet(m.pet) }), vw: +m.vw || 0, vh: +m.vh || 0 };
    sendRoster();
    if ((state === 'over' || state === 'win') && lastOnline === 'host') $('retryBtn').classList.remove('hidden');
  } else lobbyStatus(`Conectado con ${String(m.name || 'el anfitrión')}. Esperando a que empiece la partida…`);
}

async function hostRoom() {
  lobby = { role: 'host', remotes: {}, roster: [] };
  $('lobbyCode').classList.add('hidden');
  lobbyStatus('Creando sala…');
  renderLobby();
  showOnly('lobby');
  try {
    Net.setTurn(await Cloud.turn());
    const code = await Net.host(Cloud.rooms);
    if (!code) return;
    $('lobbyCode').textContent = code;
    $('lobbyCode').classList.remove('hidden');
    lobby.code = code;
    loadFriends();
  } catch (e) {
    lobbyStatus('No se pudo crear la sala: ' + Cloud.message(e), true);
  }
}

async function joinRoom(invited) {
  const code = typeof invited === 'string' ? invited : $('joinCode').value.trim().toUpperCase();
  if (!/^[A-Z0-9]{5}$/.test(code)) {
    $('onlineMsg').textContent = 'Escribe el código de 5 caracteres de la sala.';
    $('onlineMsg').classList.add('err');
    Sound.play('error');
    return;
  }
  lobby = { role: 'guest', remotes: {}, roster: [] };
  $('lobbyCode').textContent = code;
  $('lobbyCode').classList.remove('hidden');
  lobbyStatus('Buscando la sala…');
  renderLobby();
  showOnly('lobby');
  try { Net.setTurn(await Cloud.turn()); await Net.join(Cloud.rooms, code); }
  catch (e) { lobbyStatus(Cloud.message(e), true); }
}

function hostStart() {
  if (!lobby) return;
  const slots = Net.openSlots().filter(k => lobby.remotes[k]);
  if (!slots.length) return;
  // Ya no entra nadie más: se borra la sala, se cierran las plazas libres y se retiran las invitaciones.
  Net.closeRoom();
  // Quien está conectado pero no llegó a presentarse (o tiene otra versión) se queda fuera: se le
  // desconecta para que no se quede esperando en la sala para siempre.
  for (const k of Net.openSlots()) if (!lobby.remotes[k]) Net.drop(k);
  withdrawInvites();
  const rs = slots.map(k => lobby.remotes[k]);
  const online = {
    map: sel.weekly ? weeklyInfo().map.id : S.map,
    week: sel.weekly ? weeklyInfo().rules : null,
    rush: !sel.weekly && !!S.bossRush,
    chars: [S.char, ...rs.map(r => charById(r.char).id)],
    ups: [S.up, ...rs.map(r => r.up)],
    gears: [myGear(), ...rs.map(r => r.gear)],
    names: [myName(), ...rs.map(r => r.name)],
    hard: !!S.hard,
    endless: !!S.endless,
    views: Object.fromEntries(slots.map(k => [k, { vw: lobby.remotes[k].vw, vh: lobby.remotes[k].vh }])),
  };
  Sound.init();
  newGame(online);
  G.slotOf = [null, ...slots];
  G.idxOf = Object.fromEntries(slots.map((k, i) => [k, i + 1]));
  lastOnline = 'host';
  slots.forEach((k, i) => Net.sendTo(k, { t: 'start', map: online.map, chars: online.chars, names: online.names, you: i + 1, hard: G.hard, endless: G.endless, rush: G.bossRush, week: G.week }));
  beginPlay();
  toast(`🌐 Jugando con ${listNames(rs.map(r => r.name))}` + (isTouch ? ' · arrastra el dedo para moverte' : ''), true);
}

function onDisconnect(slot) {
  const playing = G && G.online && !['over', 'win'].includes(state);
  if (Net.role === 'host' && lobby) delete lobby.remotes[slot];
  if (playing && G.online === 'host') {
    // Ese jugador desaparece de la partida; el resto sigue.
    const idx = G.idxOf[slot];
    const p = idx != null && G.players[idx];
    if (p && !p.gone) {
      p.gone = true; p.down = true; p.hp = 0;
      delete G.remote[idx]; delete G.views[slot];
      toast(`🔌 ${G.names[idx]} se ha desconectado.`);
      p.opts = null; p.pending = 0;
      if (!alive().length) endGame(false);
      else if (state === 'levelup') showLevelUp();
    }
    sendRoster();
  } else if (playing && G.online === 'guest') {
    state = 'over';
    releaseJoys(); Sound.stopMusic(); Sound.resume();
    $('end').classList.remove('win');
    $('end').classList.add('lose');
    $('endTitle').textContent = 'Conexión perdida';
    $('endTitle').style.color = '';
    $('endStats').innerHTML = '<div class="ehero"><div class="emedal"><span>🔌</span></div><p class="esub">Se ha perdido la conexión con el anfitrión.</p></div>';
    $('retryBtn').classList.add('hidden');
    $('pauseBtn').classList.add('hidden');
    showOnly('end');
    lastOnline = null;
  } else if (state === 'over' || state === 'win') {
    if (Net.role === 'guest') {
      const w = $('endWait');
      if (w) w.textContent = 'El anfitrión ha salido de la partida.';
      lastOnline = null;
    } else sendRoster();
  } else if (lobby) {
    if (Net.role === 'host') { sendRoster(); lobbyStatus('Un jugador ha salido de la sala.', true); }
    else lobbyStatus('Se ha perdido la conexión con la sala.', true);
  }
}

function leaveOnline() {
  withdrawInvites();
  Net.close();
  lobby = null; lastOnline = null;
}

// ---------- Amigos ----------
// Cada jugador con cuenta tiene un código de amigo de 6 caracteres. Los amigos aparecen en la
// sala online para invitarlos con un toque; al invitado le sale un aviso con «Unirse».
const INVITE_MS = 10 * 60 * 1000; // una invitación caduca a los 10 minutos
const inGame = () => ['play', 'levelup', 'paused', 'countdown'].includes(state);
const socialOn = () => !!(Cloud.configured && Cloud.user && Cloud.social);
// Con la hora del servidor: si el reloj del móvil va adelantado, la invitación no caduca antes de tiempo.
const inviteAlive = i => Cloud.social.now() - i.at < INVITE_MS;

// Llega una invitación nueva: sonido, vibración y título de la pestaña parpadeando si no se está mirando.
// Durante una partida no se interrumpe: sale un aviso pequeño y el cartel con «Unirse» al terminar.
function inviteArrived(inv) {
  if (inGame()) toast(`📨 ${inv.name} te invita a su partida online (podrás unirte al terminar)`, true);
  Sound.play('level');
  try { navigator.vibrate && navigator.vibrate([120, 80, 120]); } catch (e) { /* nada */ }
  if (document.hidden) flashTitle(`📨 ${inv.name} te invita`);
}
let titleTimer = 0;
function flashTitle(msg) {
  const base = document.title.replace(/^📨 .* · /, '');
  let on = false;
  clearInterval(titleTimer);
  titleTimer = setInterval(() => {
    if (!document.hidden) { clearInterval(titleTimer); document.title = base; return; }
    on = !on; document.title = on ? `${msg} · ${base}` : base;
  }, 1000);
}

function stopSocial() {
  social.unsub.forEach(u => { try { u(); } catch (e) { /* nada */ } });
  social.unsub = []; clearInterval(social.timer);
  Object.assign(social, { uid: null, reqs: [], invites: [], friends: null, seenReqs: null, confirm: null });
  if (Cloud.social) Cloud.social.reset();
  updateFriendsBadge(); updateInviteCard();
}
async function startSocial() {
  const uid = Cloud.user.uid;
  social.uid = uid;
  try { await Cloud.social.ensure(); }
  catch (e) { if (social.uid === uid) { social.error = Cloud.message(e); renderFriends(); } return; }
  if (social.uid !== uid) return;
  social.error = '';
  // Escucha en directo que, si falla, se vuelve a abrir a los 20 s (en vez de quedarse muda).
  const watch = (fn, cb) => {
    let unsub = null, retry = 0;
    const open = () => {
      unsub = fn(list => {
        if (list) { cb(list); return; }
        try { unsub && unsub(); } catch (e) { /* nada */ }
        clearTimeout(retry);
        retry = setTimeout(() => { if (social.uid === uid) open(); }, 20000);
      });
    };
    open();
    social.unsub.push(() => { clearTimeout(retry); unsub && unsub(); });
  };
  watch(Cloud.social.watchRequests, list => {
    // Aviso cuando llega una solicitud nueva (no las que ya estaban al entrar).
    if (social.seenReqs && !inGame()) {
      const nw = list.find(r => !social.seenReqs[r.uid]);
      if (nw) { toast(`👥 ${nw.name || 'Alguien'} quiere ser tu amigo`, true); Sound.play('click'); }
    }
    social.seenReqs = Object.fromEntries(list.map(r => [r.uid, 1]));
    social.reqs = list;
    updateFriendsBadge(); renderFriends();
  });
  social.unsub.push(Cloud.social.watchFriends(() => loadFriends()));
  watch(Cloud.social.watchInvites, list => {
    const fresh = list.filter(inviteAlive);
    const nw = fresh.find(i => !social.invites.some(o => o.uid === i.uid && o.room === i.room));
    social.invites = fresh;
    if (nw) inviteArrived(nw);
    updateInviteCard();
  });
  // Señal de «conectado» cada minuto y refresco de quién está conectado.
  social.timer = setInterval(() => {
    if (document.hidden || !socialOn()) return;
    Cloud.social.ping().catch(() => {});
    if (!$('friends').classList.contains('hidden') || (lobby && lobby.code && !G)) loadFriends();
    social.invites = social.invites.filter(inviteAlive);
    updateInviteCard();
  }, 60000);
  renderFriends();
}
addEventListener('cloud', () => {
  const uid = Cloud.user ? Cloud.user.uid : null;
  if (uid === social.uid) return;
  stopSocial();
  if (uid && Cloud.social) startSocial();
});
document.addEventListener('visibilitychange', () => { if (!document.hidden && socialOn() && Cloud.social.code) Cloud.social.ping().catch(() => {}); });

async function loadFriends() {
  if (!socialOn() || social.loading) return;
  social.loading = true;
  try { social.friends = await Cloud.social.friends(); }
  catch (e) { social.error = Cloud.message(e); }
  social.loading = false;
  renderFriends(); renderLobbyFriends();
}

function updateFriendsBadge() {
  const n = social.reqs.length, b = $('friendsBadge');
  b.textContent = n; b.classList.toggle('hidden', !n);
}
function seenText(f) {
  if (f.online) return 'Conectado';
  if (!f.seen) return 'Desconectado';
  const m = Math.floor((Cloud.social.now() - f.seen) / 60000);
  return m < 60 ? `Hace ${Math.max(1, m)} min` : m < 1440 ? `Hace ${Math.floor(m / 60)} h` : `Hace ${Math.floor(m / 1440)} d`;
}
const friendRow = (f, btn) => `<div class="fr${f.online ? ' on' : ''}"><span class="dot"></span>` +
  `<span class="frname"><b>${esc(f.name)}</b><small>${seenText(f)}</small></span>${btn}</div>`;

function frMsg(text, err) { const m = $('frMsg'); m.textContent = text; m.classList.toggle('err', !!err); }
function renderFriends() {
  const ok = socialOn();
  $('frNeedLogin').classList.toggle('hidden', ok);
  $('frBody').classList.toggle('hidden', !ok);
  if (!ok) return;
  $('frMyCode').textContent = Cloud.social.code || '······';
  $('frReqs').innerHTML = social.reqs.length ? '<h3 class="frhead">Solicitudes</h3>' + social.reqs.map(r =>
    `<div class="fr req"><span class="frname"><b>${esc(r.name || 'Jugador')}</b><small>quiere ser tu amigo</small></span>` +
    `<button class="primary" data-acc="${esc(r.uid)}">✔ Aceptar</button><button data-dec="${esc(r.uid)}" aria-label="Rechazar">✕</button></div>`).join('') : '';
  const fs = social.friends;
  const n = fs ? fs.filter(f => f.online).length : 0;
  $('frList').innerHTML = `<h3 class="frhead">Tus amigos${fs && fs.length ? ` · <span class="frcount">${n} conectado${n === 1 ? '' : 's'}</span>` : ''}</h3>` +
    (social.error && !fs ? `<p class="msg err">${esc(social.error)}</p>` :
      !fs ? '<p class="sub">Cargando…</p>' :
      !fs.length ? '<p class="sub">Todavía no tienes amigos añadidos. ¡Comparte tu código!</p>' :
      fs.map(f => friendRow(f, social.confirm === f.uid
        ? `<button class="danger" data-rm="${esc(f.uid)}">¿Quitar?</button>`
        : `<button class="ghost" data-rm="${esc(f.uid)}" aria-label="Quitar amigo">✕</button>`)).join(''));
}

// Lista de amigos dentro de la sala (solo el anfitrión, cuando ya tiene código).
function renderLobbyFriends() {
  const box = $('lobbyInvite');
  const show = !!(lobby && lobby.role === 'host' && lobby.code && socialOn() && !G);
  box.classList.toggle('hidden', !show);
  if (!show) return;
  const fs = social.friends, inv = lobby.invited || {};
  const inRoom = new Set(Object.values(lobby.remotes).map(r => r.uid).filter(Boolean));
  $('lobbyFriends').innerHTML = !fs ? '<p class="sub">Cargando amigos…</p>'
    : !fs.length ? '<p class="sub">Aún no tienes amigos. Añádelos en <b>👥 Amigos</b> con su código, o pásales el código de la sala.</p>'
    : fs.map(f => friendRow(f, inRoom.has(f.uid) ? '<span class="frtag">✔ En la sala</span>'
        : inv[f.uid] ? `<button class="ghost" data-inv="${esc(f.uid)}" disabled>✔ Invitado</button>`
        : `<button class="primary" data-inv="${esc(f.uid)}">📨 Invitar</button>`)).join('');
}

async function inviteFriend(uid) {
  if (!lobby || !lobby.code) return;
  const f = (social.friends || []).find(x => x.uid === uid);
  lobby.invited = lobby.invited || {};
  lobby.invited[uid] = true;
  renderLobbyFriends();
  try {
    await Cloud.social.invite(uid, lobby.code);
    toast(`📨 Invitación enviada a ${f ? f.name : 'tu amigo'}`, true);
  } catch (e) {
    if (lobby && lobby.invited) delete lobby.invited[uid];
    renderLobbyFriends();
    lobbyStatus('No se pudo invitar: ' + Cloud.message(e), true);
    Sound.play('error');
  }
}
// Al empezar la partida o salir de la sala, se borran las invitaciones pendientes.
function withdrawInvites() {
  if (!lobby || !lobby.invited || !socialOn()) return;
  for (const uid of Object.keys(lobby.invited)) Cloud.social.uninvite(uid).catch(() => {});
  lobby.invited = {};
}

// Aviso flotante «X te invita a su partida» (no sale durante una partida).
function updateInviteCard() {
  const card = $('inviteCard');
  if (!card) return;
  const inv = socialOn() && !inGame() && social.invites
    .filter(i => !social.dismissed[i.uid + i.room] && !(lobby && lobby.code === i.room))
    .sort((a, b) => b.at - a.at)[0];
  if (!inv) { card.classList.add('hidden'); card.dataset.key = ''; return; }
  const key = inv.uid + inv.room;
  if (card.dataset.key === key && !card.classList.contains('hidden')) return;
  card.dataset.key = key;
  card.innerHTML = `<div class="ictext"><span class="icicon">📨</span><span><b>${esc(inv.name)}</b> te invita a su partida online</span></div>` +
    `<div class="icbtns"><button class="primary" id="invJoin">🔗 Unirse</button><button id="invNo" aria-label="Ignorar">✕</button></div>`;
  card.classList.remove('hidden');
  card.style.animation = 'none'; void card.offsetWidth; card.style.animation = '';
  $('invJoin').onclick = () => {
    Sound.init(); Sound.play('click');
    social.dismissed[key] = true;
    Cloud.social.dropInvite(inv.uid).catch(() => {});
    if (Net.role) leaveOnline();
    S.mode = 'online'; save();
    joinRoom(inv.room);
  };
  $('invNo').onclick = () => {
    Sound.play('click');
    social.dismissed[key] = true;
    Cloud.social.dropInvite(inv.uid).catch(() => {});
    updateInviteCard();
  };
}

async function addFriend() {
  const code = $('frAdd').value.trim().toUpperCase();
  if (!/^[A-Z0-9]{6}$/.test(code)) { frMsg('El código de amigo tiene 6 caracteres.', true); Sound.play('error'); return; }
  frMsg('Buscando…');
  try {
    const r = await Cloud.social.add(code);
    $('frAdd').value = '';
    frMsg(r === 'accepted' ? '✔ ¡Ya sois amigos!' : '✔ Solicitud enviada. Cuando la acepte, aparecerá en tu lista.');
    Sound.play('buy');
    if (r === 'accepted') loadFriends();
  } catch (e) { frMsg(Cloud.message(e), true); Sound.play('error'); }
}
function openFriends() {
  frMsg(''); social.confirm = null;
  renderFriends(); showOnly('friends');
  loadFriends();
}
