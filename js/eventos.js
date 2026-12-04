'use strict';
/*
 * Horda Nocturna — Variedad en las partidas: eventos en mitad de la partida (círculo que se cierra,
 * lluvia de meteoritos y cofre dorado custodiado), Modo Jefes, reto semanal y emotes en online.
 * Scripts clásicos que comparten el ámbito global: el orden de carga está en index.html.
 */

// ---------- Eventos en mitad de la partida ----------
// Cada cierto tiempo (nunca con un jefe en pantalla ni justo antes de uno) pasa algo distinto.
// La lógica corre en el anfitrión; los invitados solo dibujan `G.evd`, que llega en la instantánea.
const EVENTS = {
  ring: { name: 'El círculo se cierra', icon: '⭕', desc: '¡Quédate dentro del círculo!' },
  meteor: { name: 'Lluvia de meteoritos', icon: '☄️', desc: '¡Esquiva las zonas rojas!' },
  guard: { name: 'Cofre dorado custodiado', icon: '💰', desc: 'Derrota a sus guardianes para abrirlo' },
};
const EVENT_FIRST = 80, EVENT_EVERY = 125;
function groupCenter() {
  const al = alive(), grp = al.length ? al : G.players.filter(p => !p.gone);
  return [grp.reduce((s, p) => s + p.x, 0) / grp.length, grp.reduce((s, p) => s + p.y, 0) / grp.length];
}
function updateEvent(dt) {
  if (G.bossRush) return;
  if (G.nextEvent == null) G.nextEvent = EVENT_FIRST;
  if (G.ev) { EVENT_TICK[G.ev.k](G.ev, dt); return; }
  if (G.time < G.nextEvent) return;
  // Con un jefe vivo, o si falta poco para el siguiente, se espera un poco.
  const nb = G.bossIdx < BOSSES.length ? BOSSES[G.bossIdx].at : Infinity;
  if (G.boss || nb - G.time < 35) { G.nextEvent = G.time + 10; return; }
  const ks = Object.keys(EVENTS).filter(k => k !== G.lastEv);
  const k = pick(ks);
  G.lastEv = k;
  G.ev = { k, t: 0 };
  EVENT_START[k](G.ev);
  const d = EVENTS[k];
  toast(`${d.icon} ${d.name}: ${d.desc}`);
  sfx('warn');
}
function endEvent() {
  G.ev = null; G.evd = null;
  G.nextEvent = G.time + EVENT_EVERY;
}
const EVENT_START = {
  ring(ev) {
    [ev.x, ev.y] = groupCenter();
    ev.r0 = Math.max(480, Math.min(VW, VH) * 0.62); ev.r1 = 210; ev.shrink = 18; ev.hold = 9; ev.hit = 0;
    G.evd = { k: 'ring', x: ev.x, y: ev.y, R: ev.r0 };
  },
  meteor(ev) {
    ev.dur = 14; ev.next = 0; ev.m = [];
    G.evd = { k: 'meteor', m: [] };
  },
  guard(ev) {
    const [cx, cy] = groupCenter(), a = rand(0, TAU), d = Math.max(420, Math.min(VW, VH) * 0.7);
    ev.x = cx + Math.cos(a) * d; ev.y = cy + Math.sin(a) * d; ev.dur = 60;
    const pool = SPAWNS.filter(r => G.time >= r[1]).map(r => r[0]).filter(t => t !== 'invocador');
    ev.ids = [];
    const ring = (n, R, f) => { for (let i = 0; i < n; i++) { const an = i / n * TAU; ev.ids.push(f([ev.x + Math.cos(an) * R, ev.y + Math.sin(an) * R]).id); } };
    ring(1, 0, pos => spawnEnemy(G.time >= 360 ? 'golem' : 'bruto', { pos, hp: 5, size: 1.4, xp: 8, elite: true, speed: 0.7 }));
    ring(10, 90, pos => spawnEnemy(pick(pool), { pos, hp: 2, xp: 2, speed: 0.6 }));
    G.evd = { k: 'guard', x: ev.x, y: ev.y, lock: 1 };
  },
};
const EVENT_TICK = {
  ring(ev, dt) {
    ev.t += dt;
    const k = Math.min(1, ev.t / ev.shrink), R = ev.r0 + (ev.r1 - ev.r0) * (1 - (1 - k) * (1 - k));
    G.evd.R = R;
    // Fuera del círculo, el gas hace daño cada medio segundo.
    ev.hit -= dt;
    if (ev.hit <= 0) {
      ev.hit = 0.5;
      for (const p of G.players) if (!p.down && !p.gone && dist2(p.x, p.y, ev.x, ev.y) > R * R) damagePlayer(p, Math.max(3, p.maxHp * 0.04));
    }
    if (ev.t >= ev.shrink + ev.hold) {
      // Premio por aguantar: un cofre y monedas en el centro.
      G.pickups.push({ type: 'cofre', x: ev.x, y: ev.y, t: 0 });
      for (let i = 0; i < 16; i++) dropCoin(ev.x + rand(-70, 70), ev.y + rand(-70, 70));
      toast('⭕ ¡Has resistido el círculo! Hay un cofre en el centro');
      sfx('chest');
      endEvent();
    }
  },
  meteor(ev, dt) {
    ev.t += dt;
    ev.next -= dt;
    if (ev.t < ev.dur && ev.next <= 0) {
      ev.next = 0.3;
      const al = alive();
      if (al.length) {
        const p = pick(al), a = rand(0, TAU), d = rand(0, 260);
        ev.m.push({ x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d, w: 1.15 });
      }
    }
    for (const m of ev.m) {
      m.w -= dt;
      if (m.w > 0 || m.done) continue;
      m.done = true;
      const R = 72;
      for (const p of G.players) if (!p.down && !p.gone && dist2(p.x, p.y, m.x, m.y) < (R + p.r) ** 2) damagePlayer(p, 10 + p.maxHp * 0.1);
      query(m.x, m.y, R + 30, e => {
        if (e.dead || dist2(e.x, e.y, m.x, m.y) > (R + e.r) ** 2) return;
        hurt(e, e.boss ? 0 : Math.max(40, e.maxHp * 0.7), 0, 0, 0, true);
      });
      if (Math.random() < 0.35) dropCoin(m.x, m.y);
      burst(m.x, m.y, '#ff8a3d', 26, 260);
      G.effects.push({ type: 'ring', x: m.x, y: m.y, R, color: '#ffb347', life: 0.4, max: 0.4 });
      netOut(['r', Math.round(m.x), Math.round(m.y), R, '#ffb347']);
      G.shake = Math.max(G.shake, 5);
      sfx('boom', 0.08);
    }
    ev.m = ev.m.filter(m => !m.done);
    G.evd.m = ev.m.map(m => [Math.round(m.x), Math.round(m.y), Math.round(m.w * 100) / 100]);
    if (ev.t >= ev.dur && !ev.m.length) {
      toast('☄️ La lluvia de meteoritos ha pasado');
      endEvent();
    }
  },
  guard(ev, dt) {
    ev.t += dt;
    const left = ev.ids.filter(id => G.enemies.some(e => e.id === id && !e.dead)).length;
    if (!left) {
      // Abierto: dos cofres de partida y una lluvia de monedas.
      for (let i = 0; i < 2; i++) G.pickups.push({ type: 'cofre', x: ev.x + (i ? 26 : -26), y: ev.y, t: 0 });
      for (let i = 0; i < 30; i++) dropCoin(ev.x + rand(-90, 90), ev.y + rand(-90, 90));
      burst(ev.x, ev.y, '#ffd75e', 40, 280);
      toast('💰 ¡Cofre dorado abierto! Recoge el botín');
      sfx('chest');
      endEvent();
    } else if (ev.t >= ev.dur) {
      toast('💨 El cofre dorado ha desaparecido');
      endEvent();
    }
  },
};

// Dibujo (en el mundo, para el anfitrión y los invitados).
function drawEventGround() {
  const d = G.evd;
  if (!d) return;
  const now = performance.now() / 1000;
  ctx.save();
  if (d.k === 'ring') {
    // Fuera del círculo, todo teñido de gas morado.
    ctx.fillStyle = 'rgba(150, 40, 200, .22)';
    ctx.beginPath();
    ctx.rect(camX - 50, camY - 50, CVW + 100, CVH + 100);
    ctx.arc(d.x, d.y, d.R, 0, TAU, true);
    ctx.fill();
    ctx.strokeStyle = `rgba(220, 120, 255, ${0.7 + 0.3 * Math.sin(now * 6)})`;
    ctx.lineWidth = 5; ctx.setLineDash([18, 10]); ctx.lineDashOffset = -now * 40;
    ctx.beginPath(); ctx.arc(d.x, d.y, d.R, 0, TAU); ctx.stroke();
  } else if (d.k === 'meteor') {
    for (const [x, y, w] of d.m || []) {
      const k = Math.max(0, Math.min(1, 1 - w / 1.15));
      ctx.fillStyle = `rgba(255, 60, 40, ${0.12 + 0.2 * k})`;
      ctx.beginPath(); ctx.arc(x, y, 72, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(255, 90, 60, .8)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, 72 * k, 0, TAU); ctx.stroke();
    }
  } else if (d.k === 'guard') {
    ctx.fillStyle = 'rgba(255, 215, 94, .12)';
    ctx.beginPath(); ctx.arc(d.x, d.y, 130, 0, TAU); ctx.fill();
  }
  ctx.restore();
}
function drawEventTop() {
  const d = G.evd;
  if (!d) return;
  const now = performance.now() / 1000;
  ctx.save();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (d.k === 'meteor') {
    // El meteorito cae desde arriba a la derecha sobre su zona.
    for (const [x, y, w] of d.m || []) {
      const k = Math.max(0, Math.min(1, 1 - w / 1.15)), off = (1 - k) * 260;
      ctx.strokeStyle = 'rgba(255, 180, 80, .5)'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(x + off + 40, y - off - 70); ctx.lineTo(x + off, y - off); ctx.stroke();
      ctx.fillStyle = '#ff7a2f'; ctx.shadowColor = '#ffb347'; ctx.shadowBlur = 14;
      ctx.beginPath(); ctx.arc(x + off, y - off, 13, 0, TAU); ctx.fill();
      ctx.shadowBlur = 0;
    }
  } else if (d.k === 'guard') {
    const bob = Math.sin(now * 3) * 3;
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(d.x, d.y + 22, 26, 8, 0, 0, TAU); ctx.fill();
    ctx.shadowColor = '#ffd75e'; ctx.shadowBlur = 24;
    ctx.font = `44px ${FONT_U}`; ctx.fillText('💰', d.x, d.y + bob);
    ctx.shadowBlur = 0;
    if (d.lock) { ctx.font = `22px ${FONT_U}`; ctx.fillText('🔒', d.x + 20, d.y - 22 + bob); }
  }
  ctx.restore();
}
// Flecha en el borde de la pantalla que señala el cofre dorado si no se ve.
function drawEventArrow(v) {
  const d = G.evd;
  if (!d || d.k !== 'guard') return;
  const Z = v.w / CVW, sx = v.x + (d.x - camX) * Z, sy = v.y + (d.y - camY) * Z;
  const m = 40;
  if (sx > v.x + m && sx < v.x + v.w - m && sy > v.y + m && sy < v.y + v.h - m) return;
  const cx = v.x + v.w / 2, cy = v.y + v.h / 2, a = Math.atan2(sy - cy, sx - cx);
  const k = Math.min((v.w / 2 - m) / Math.abs(Math.cos(a) || 1e-6), (v.h / 2 - m) / Math.abs(Math.sin(a) || 1e-6));
  const x = cx + Math.cos(a) * k, y = cy + Math.sin(a) * k;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(22,18,43,.75)'; ctx.beginPath(); ctx.arc(0, 0, 20, 0, TAU); ctx.fill();
  ctx.font = `20px ${FONT_U}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('💰', 0, 1);
  ctx.rotate(a);
  ctx.fillStyle = '#ffd75e'; ctx.beginPath(); ctx.moveTo(30, 0); ctx.lineTo(20, -8); ctx.lineTo(20, 8); ctx.closePath(); ctx.fill();
  ctx.restore();
}

// ---------- Modo Jefes ----------
// Solo jefes, uno detrás de otro (dos vueltas a los cuatro, la segunda más dura). Sin hordas:
// al empezar y tras cada jefe se ganan mejoras directamente.
const RUSH_BOSSES = 8, RUSH_START_LV = 5, RUSH_LV_PER_BOSS = 4;
function rushLevels(p, n) {
  for (let i = 0; i < n; i++) { p.level++; p.xpNext = xpFor(p.level); p.pending++; }
}
function rushSpawner() {
  if (G.boss || G.brIdx >= RUSH_BOSSES || G.time < G.brNext) return;
  const round = Math.floor(G.brIdx / BOSSES.length);
  G.brMul = 0.3 * (1 + 0.7 * round);
  spawnBoss(BOSSES[G.brIdx % BOSSES.length]);
  G.brIdx++;
}
function onRushKill() {
  if (G.bossKills >= RUSH_BOSSES) { endGame(true); return; }
  G.brNext = G.time + 5;
  for (const p of G.players) if (!p.gone) rushLevels(p, RUSH_LV_PER_BOSS);
  toast(`👹 Jefe ${G.bossKills}/${RUSH_BOSSES} derrotado · +${RUSH_LV_PER_BOSS} mejoras · el siguiente llega en 5 s`);
}

// ---------- Reto semanal ----------
// Cada semana (de lunes a domingo) toca el mismo mapa y las mismas reglas a todo el mundo.
const WEEK_RULES = {
  half:   { icon: '💔', name: 'Media vida', desc: 'Empiezas con la mitad de vida máxima', bad: true },
  fast:   { icon: '💨', name: 'Horda veloz', desc: 'Los enemigos van un 30% más rápido', bad: true },
  swarm:  { icon: '👾', name: 'Marea', desc: 'Aparecen un 50% más de enemigos', bad: true },
  glass:  { icon: '🔪', name: 'Cañón de cristal', desc: 'Haces +50% de daño, pero recibes +50%', bad: true },
  noheal: { icon: '🚫', name: 'Sin curación', desc: 'No hay carne ni regeneración', bad: true },
  magnet: { icon: '🧲', name: 'Imán gigante', desc: 'Recoges desde el triple de distancia' },
  rich:   { icon: '🪙', name: 'Fiebre del oro', desc: 'Las monedas valen el doble' },
  wise:   { icon: '📖', name: 'Sabiduría', desc: '+30% de experiencia' },
};
const WEEK_REWARD = { c: 'plata' };
const weekLetters = key => key.replace(/\D/g, '').split('').map(d => 'abcdefghij'[+d]).join('');
function weeklyInfo(key = weekKey()) {
  const rnd = seeded(strHash('reto' + key));
  const maps = MAPS.filter(m => !isNightmare(m));
  const map = maps[Math.floor(rnd() * maps.length)];
  const bad = Object.keys(WEEK_RULES).filter(k => WEEK_RULES[k].bad), good = Object.keys(WEEK_RULES).filter(k => !WEEK_RULES[k].bad);
  const r1 = bad.splice(Math.floor(rnd() * bad.length), 1)[0], r2 = bad[Math.floor(rnd() * bad.length)];
  const r3 = good[Math.floor(rnd() * good.length)];
  return { key, map, rules: [r1, r2, r3], board: 'w' + weekLetters(key) };
}
// Lo jugado esta semana: { k: semana, done: ganado y premio dado, best: mejor tiempo }.
function weekState() {
  const w = S.wk && S.wk.k === weekKey() ? S.wk : { k: weekKey(), done: false, best: 0 };
  return w;
}
// Aplica las reglas del reto a la partida que empieza.
function applyWeekRules(rules) {
  for (const r of rules) {
    if (r === 'half') for (const p of G.players) { p.maxHp = Math.max(1, Math.round(p.maxHp / 2)); p.hp = p.maxHp; }
    if (r === 'fast') G.spdMul = (G.spdMul || 1) * 1.3;
    if (r === 'swarm') G.diffRate *= 1.5;
    if (r === 'glass') { G.dmgMul *= 1.5; for (const p of G.players) p.stats.dmg *= 1.5; }
    if (r === 'noheal') { G.noHeal = true; for (const p of G.players) p.stats.regen = 0; }
    if (r === 'magnet') for (const p of G.players) p.stats.magnet *= 3;
    if (r === 'rich') G.coinMul = 2;
    if (r === 'wise') for (const p of G.players) p.stats.xp *= 1.3;
  }
}
const sel = { weekly: false };
function openWeekly() {
  const w = weeklyInfo(), st = weekState();
  const end = new Date(weekStart()); end.setDate(end.getDate() + 7);
  const days = Math.max(1, Math.ceil((end - Date.now()) / 864e5));
  $('wkBody').innerHTML =
    `<div class="wkMap" style="--wacc:${w.map.accent}"><span class="wkIsle"></span><div><small>Mapa de la semana</small><b>${w.map.emoji} ${esc(w.map.name)}</b></div></div>` +
    `<div class="wkRules">${w.rules.map(r => { const R = WEEK_RULES[r]; return `<div class="wkRule${R.bad ? ' bad' : ' good'}"><span>${R.icon}</span><div><b>${R.name}</b><small>${R.desc}</small></div></div>`; }).join('')}</div>` +
    `<p class="sub">Gana la partida para conseguir <b>${rwLabel(WEEK_REWARD)}</b> (una vez por semana). Tu mejor marca sale en la clasificación del reto. Quedan <b>${days} ${days === 1 ? 'día' : 'días'}</b>.</p>` +
    `<p class="wkState">${st.done ? '✅ ¡Reto superado esta semana!' : st.best ? `Tu mejor tiempo: <b>${fmtTime(st.best)}</b>` : 'Aún no lo has intentado'}</p>`;
  const art = islandArt(w.map), c = document.createElement('canvas');
  c.width = art.width; c.height = art.height; c.getContext('2d').drawImage(art, 0, 0);
  $('wkBody').querySelector('.wkIsle').appendChild(c);
  $('weekly').classList.remove('hidden');
}
function playWeekly() {
  $('weekly').classList.add('hidden');
  sel.weekly = true;
  renderSelect(); showOnly('select');
}
// Al terminar una partida del reto: mejor marca y premio la primera vez que se gana.
function recordWeekly(win, t) {
  const st = weekState();
  if (t > st.best) st.best = Math.round(t);
  let rw = null;
  if (win && !st.done) { st.done = true; rw = WEEK_REWARD; grantReward(rw); }
  S.wk = st;
  return rw;
}

// ---------- Emotes (online) ----------
const EMOTES = [['🆘', '¡Ayuda!'], ['📍', '¡Aquí!'], ['👍', '¡Bien!'], ['🎉', '¡GG!']];
let emoteCd = 0;
function sendEmote(i) {
  if (!G || !G.online || !EMOTES[i] || performance.now() < emoteCd) return;
  emoteCd = performance.now() + 1500;
  $('emoteBar').classList.add('hidden');
  if (G.online === 'host') { showEmote(0, i); Net.send({ t: 'emo', p: 0, i }); }
  else Net.send({ t: 'emo', i });
}
function showEmote(idx, i) {
  if (!G || !G.players[idx] || !EMOTES[i]) return;
  (G.emotes || (G.emotes = {}))[idx] = { i, t: performance.now() };
  Sound.play('tick');
}
// Bocadillo sobre el personaje que lo envió.
function drawEmotes() {
  if (!G.emotes) return;
  const now = performance.now();
  for (const idx in G.emotes) {
    const e = G.emotes[idx], p = G.players[idx], age = (now - e.t) / 1000;
    if (!p || age > 2.6) { delete G.emotes[idx]; continue; }
    const a = Math.min(1, age * 6, (2.6 - age) * 3), y = p.y - p.r - 40 - Math.min(1, age * 5) * 8;
    const [ic, txt] = EMOTES[e.i];
    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = `800 13px ${FONT_U}`;
    const w = ctx.measureText(txt).width + 40;
    ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.strokeStyle = PCOLORS[p.idx] || '#fff'; ctx.lineWidth = 2.5;
    rr(p.x - w / 2, y - 15, w, 30, 15); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(p.x - 6, y + 14); ctx.lineTo(p.x, y + 22); ctx.lineTo(p.x + 6, y + 14); ctx.fill();
    ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    ctx.font = `16px ${FONT_U}`; ctx.fillText(ic, p.x - w / 2 + 8, y + 1);
    ctx.font = `800 13px ${FONT_U}`; ctx.fillStyle = INK; ctx.fillText(txt, p.x - w / 2 + 30, y + 1);
    ctx.restore();
  }
}
$('emoteBtn').addEventListener('click', () => { Sound.play('click'); $('emoteBar').classList.toggle('hidden'); });
$('emoteBar').addEventListener('click', e => { const b = e.target.closest('button[data-e]'); if (b) sendEmote(+b.dataset.e); });
addEventListener('keydown', e => {
  if (!G || !G.online || state !== 'play') return;
  const i = ['Digit5', 'Digit6', 'Digit7', 'Digit8'].indexOf(e.code);
  if (i >= 0) sendEmote(i);
});

// Botones del reto semanal.
$('wkClose').addEventListener('click', () => { Sound.play('click'); $('weekly').classList.add('hidden'); });
$('wkPlay').addEventListener('click', () => { Sound.init(); Sound.play('click'); playWeekly(); });
$('weeklyBtn').addEventListener('click', () => { Sound.init(); Sound.play('click'); openWeekly(); });
