'use strict';
/*
 * Horda Nocturna — Final de la partida: guardar el resultado, recompensas y pantalla de fin.
 * Scripts clásicos que comparten el ámbito global: el orden de carga está en index.html.
 */

// Guarda el resultado de una partida en el progreso de esta cuenta.
// Botín: cada jefe derrotado (hay 4) da un 30% de conseguir un objeto nuevo (o subir uno que ya tienes).
// Botín de la partida: ya no da objetos sueltos, sino cofres que se abren en Equipo → Cofres.
function rollChests(bossKills, win, hard) {
  const R = hard ? RUN_CHESTS.hard : RUN_CHESTS.normal, got = [];
  // El jefe final cuenta para la victoria, no para la probabilidad de cofre.
  const kills = win ? Math.max(0, bossKills - 1) : bossKills;
  for (let i = 0; i < kills; i++) if (Math.random() < R.bossChance) got.push(R.boss);
  if (win && Math.random() < (R.winChance ?? 1)) got.push(R.win);
  S.chests = S.chests || {};
  for (const id of got) S.chests[id] = Math.min(99, (S.chests[id] || 0) + 1);
  return got.map(id => CHESTS.find(c => c.id === id));
}

// `run`: resumen de la partida para las estadísticas, el bestiario, las misiones, los logros
// y la clasificación ({ win, time, map, hard, endless, coop, kills, bossKills, level, evos, noHit, killsBy, char }).
const GOLD_MULT_MAX = 2;
function recordRun(win, t, map, base, goldMult, bossKills = 0, hard = false, run = null) {
  const lockedBefore = MAPS.filter(m => !mapUnlocked(m)).map(m => m.id);
  let record = false, endRecord = false;
  // El Modo Jefes y el reto semanal no cuentan para los récords, las victorias ni las estrellas del mapa.
  const special = !!(run && (run.rush || run.weekly));
  if (!special) {
    if (t > (S.best[map.id] || 0)) { S.best[map.id] = t; record = true; }
    if (win) S.wins[map.id] = (S.wins[map.id] || 0) + 1;
    if (win && hard) { S.hwins = S.hwins || {}; S.hwins[map.id] = (S.hwins[map.id] || 0) + 1; }
  }
  if (run && run.endless && t > ((S.st || {}).endBest || 0)) endRecord = true;
  const weekRw = run && run.weekly ? recordWeekly(win, t) : null;
  // Los extras de oro (Codicia, objetos, personaje) se suman, pero como mucho doblan lo ganado.
  // Partidas con premio: las primeras del día dan el oro completo; después, la mitad.
  const daily = useDailyRun(t);
  const earned = Math.round(base * map.gold * Math.min(GOLD_MULT_MAX, goldMult) * (hard ? HARDCORE.gold : 1) * daily.factor);
  const stars = special ? [] : awardStars(map, win, t, hard, run ? run.noRevive : false);
  S.gold += earned;
  // En Sin Fin y en el Modo Jefes salen muchos jefes: como mucho cuentan 4 para los cofres.
  const loot = rollChests(Math.min(4, bossKills), win, hard);
  const prog = run ? applyRun(run, earned) : { missions: [], achs: [] };
  save();
  if (run) submitScore(run);
  return { earned, record, endRecord, loot, prog, daily, stars, map, weekRw, rush: !!(run && run.rush), weekly: !!(run && run.weekly), newMaps: MAPS.filter(m => lockedBefore.includes(m.id) && mapUnlocked(m)) };
}

// Daño hecho por cada arma de un jugador: [[id, daño, evolucionada], ...] de mayor a menor.
function dmgList(p) {
  const by = p.dmgBy || {};
  return Object.keys(by).filter(id => by[id] >= 1)
    .map(id => { const w = p.weapons.find(x => x.id === id); return [id, Math.round(by[id]), w && w.evolved ? 1 : 0]; })
    .sort((a, b) => b[1] - a[1]).slice(0, 10);
}
const fmtNum = n => n >= 1e6 ? (n / 1e6).toFixed(1).replace('.', ',') + ' M' : n >= 1e4 ? Math.round(n / 1e3) + ' k' : String(n);
// Barras con el daño de cada arma (`ch`: personaje, para el nombre de su definitiva).
function dmgHtml(rows, ch, title) {
  if (!Array.isArray(rows) || !rows.length) return '';
  const clean = rows.filter(r => Array.isArray(r) && (WEAPONS[r[0]] || r[0] === 'ult' || PASSIVES[r[0]] || petDmgInfo(r[0])) && Number.isFinite(+r[1]) && +r[1] > 0);
  if (!clean.length) return '';
  const total = clean.reduce((a, r) => a + +r[1], 0), top = +clean[0][1];
  const rowsH = clean.map(([id, v, evo], i) => {
    let icon, name, kind;
    if (petDmgInfo(id)) { const pi = petDmgInfo(id); icon = pi.icon; name = pi.name; kind = 'pet'; }
    else if (id === 'ult') { icon = (ch && ch.ult && ch.ult.icon) || '🌟'; name = (ch && ch.ult && ch.ult.name) || 'Definitiva'; kind = 'ult'; }
    else if (WEAPONS[id]) { const d = WEAPONS[id]; icon = d.icon; name = evo && d.evoName ? d.evoName : d.name; kind = d.main ? 'main' : evo ? 'evo' : 'w'; }
    else { icon = PASSIVES[id].icon; name = PASSIVES[id].name; kind = 'p'; }
    const pct = Math.round(+v / total * 100);
    return `<div class="dmrow k-${kind}" style="--i:${i}"><span class="dmic">${icon}</span><div class="dmmid"><div class="dmnm"><b>${esc(name)}</b><small>${fmtNum(+v)} · ${pct}%</small></div>` +
      `<div class="dmbar"><i style="width:${Math.max(2, +v / top * 100).toFixed(1)}%"></i></div></div></div>`;
  }).join('');
  return `<div class="edmg"><div class="edmgT">${title || '⚔️ Daño por arma'}</div>${rowsH}</div>`;
}

// Pantalla de fin: cabecera de victoria o derrota, fichas con los datos, oro que sube contando
// y una lista de recompensas (mapas nuevos, cofres, hardcore).
function showEnd(win, title, info, r, extra) {
  const end = $('end');
  end.classList.toggle('win', !!win);
  end.classList.toggle('lose', !win);
  $('endTitle').textContent = title;
  $('endTitle').style.color = '';
  const stat = (ic, val, lb, badge) =>
    `<div class="estat"><span class="eic">${ic}</span><b>${val}</b><small>${lb}</small>${badge ? `<span class="ebadge">${badge}</span>` : ''}</div>`;
  const rewards = [
    ...(r.stars || []).map(i => ['star', '⭐', `¡Estrella ${i + 1} en ${r.map.name}!`, `${STAR_INFO[i]} · recoge su premio en el mapa de islas`]),
    ...(r.weekRw ? [['week', '🗓️', '¡Reto semanal superado!', `${rwLabel(r.weekRw)} · ábrelo en 🎒 Equipo → Cofres`]] : []),
    ...(r.weekly && !r.weekRw ? [['week', '🗓️', 'Reto semanal', weekState().done ? 'Ya lo superaste esta semana' : `Tu mejor tiempo: ${fmtTime(weekState().best)}`]] : []),
    ...(r.rush ? [['rush', '👹', 'Modo Jefes', `${r.bossKills || 0}/${RUSH_BOSSES} jefes derrotados`]] : []),
    ...r.newMaps.map(m => ['map', m.emoji, `¡Nuevo mapa: ${m.name}!`, 'Ya puedes jugarlo']),
    ...(r.daily ? [r.daily.factor < 1
      ? ['daily low', '🪫', 'Sin partidas con premio hoy', `Oro a la mitad · mañana tienes ${DAILY_RUNS} más`]
      : ['daily', '🔋', `Partida con premio (${r.daily.used}/${DAILY_RUNS} hoy)`, r.daily.counted ? 'Oro completo' : 'Oro completo · las de menos de 1 minuto no gastan partida']] : []),
    ...(r.loot || []).map(c => ['chest', c.icon, c.name, 'Ábrelo gratis en 🎒 Equipo → Cofres']),
    ...(r.hard ? [['hard', '💀', 'Modo Hardcore', `Oro ×${HARDCORE.gold}`]] : []),
    ...(r.endless ? [['endless', '♾️', 'Modo Sin Fin', r.endRecord ? '¡Nuevo récord de supervivencia!' : `Tu récord: ${fmtTime((S.st || {}).endBest || r.t)}`]] : []),
    ...((r.prog && r.prog.achs) || []).map(a => ['ach', a.icon, `¡Logro: ${a.name}!`, `Recoge ${rwLabel(a.rw)} en 🎯 Retos`]),
    ...((r.prog && r.prog.missions) || []).map(m => ['quest', missionIcon(m), 'Misión completada', `${missionText(m)} · recógela en 🎯 Retos`]),
  ];
  const who = (info || '').replace(/(<br>)+$/, '');
  $('endStats').innerHTML =
    `<div class="ehero"><div class="emedal"><span>${win ? '👑' : '💀'}</span></div>` +
    `<p class="esub">${win ? (r.endless ? `El Rey cayó y aguantaste hasta el ${fmtTime(r.t)}.` : 'El Rey del Abismo ha sido derrotado.') : 'La horda te ha superado… ¡a la próxima!'}</p></div>` +
    (who ? `<div class="ewho">${who}</div>` : '') +
    `<div class="estats">${stat('⏱', fmtTime(r.t), 'Tiempo', r.record ? '🏆 Récord' : '')}${stat('⭐', r.level, 'Nivel')}${stat('☠', r.kills, 'Bajas')}</div>` +
    `<div class="egold"><span class="egic">🪙</span><div><b>+<span id="endGold">0</span></b><small>Oro ganado · total ${S.gold}</small></div></div>` +
    (r.dmg || '') +
    (rewards.length ? `<div class="erewards">${rewards.map(([k, ic, nm, sub], i) =>
      `<div class="ereward ${k}" style="--i:${i}"><span class="eric">${ic}</span><div><b>${nm}</b><small>${sub}</small></div></div>`).join('')}</div>` : '') +
    (extra || '');
  // El oro ganado sube contando.
  const goldEl = $('endGold'), total = r.earned, t0 = performance.now();
  const reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const step = now => {
    if (!goldEl.isConnected) return;
    const k = reduced ? 1 : Math.min(1, (now - t0 - 350) / 900);
    goldEl.textContent = Math.round(total * (k <= 0 ? 0 : 1 - Math.pow(1 - k, 3)));
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
  if (!reduced) endFx(win, total);
  $('pauseBtn').classList.add('hidden');
  $('emoteBtn').classList.add('hidden'); $('emoteBar').classList.add('hidden');
  showOnly('end');
}

// Animaciones de la pantalla final: confeti al ganar y monedas que vuelan de la medalla al oro.
function endFx(win, gold) {
  const panel = $('end').querySelector('.panel');
  panel.querySelectorAll('.confetti').forEach(c => c.remove());
  if (win) {
    const box = document.createElement('div');
    box.className = 'confetti';
    const cols = ['#ffd75e', '#ff6fb5', '#4de1ff', '#7dff9a', '#c095f0', '#ff8a3d'];
    for (let i = 0; i < 46; i++) {
      const c = document.createElement('i');
      c.style.cssText = `left:${rand(0, 100)}%;background:${pick(cols)};--d:${rand(0, 0.9).toFixed(2)}s;--t:${rand(1.6, 2.8).toFixed(2)}s;--r:${rand(-540, 540) | 0}deg;--x:${rand(-60, 60) | 0}px`;
      box.appendChild(c);
    }
    panel.appendChild(box);
    setTimeout(() => box.remove(), 4200);
  }
  if (!gold) return;
  const from = panel.querySelector('.emedal'), to = panel.querySelector('.egold .egic'), goldBox = panel.querySelector('.egold');
  if (!from || !to) return;
  const n = Math.min(16, 4 + Math.floor(gold / 60));
  setTimeout(() => {
    if (!from.isConnected) return;
    const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
    const ax = a.left + a.width / 2, ay = a.top + a.height / 2, bx = b.left + b.width / 2, by = b.top + b.height / 2;
    for (let i = 0; i < n; i++) {
      const c = document.createElement('span');
      c.className = 'flycoin'; c.textContent = '🪙';
      document.body.appendChild(c);
      const mx = (ax + bx) / 2 + rand(-120, 120), my = Math.min(ay, by) - rand(20, 90);
      const anim = c.animate([
        { transform: `translate(${ax}px, ${ay}px) scale(.4)`, opacity: 0 },
        { transform: `translate(${mx}px, ${my}px) scale(1.15)`, opacity: 1, offset: 0.45 },
        { transform: `translate(${bx}px, ${by}px) scale(.7)`, opacity: 1 },
      ], { duration: 700, delay: i * 55, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'both' });
      anim.onfinish = () => {
        c.remove();
        goldBox.classList.remove('bump'); void goldBox.offsetWidth; goldBox.classList.add('bump');
        if (i % 3 === 0) Sound.play('coin');
      };
    }
  }, 300);
}

// Resumen de la partida para el progreso. En local se cuenta lo mejor de los dos jugadores.
function runSummary(win, ps) {
  const best = f => Math.max(0, ...ps.map(f));
  return {
    win, time: G.time, map: G.map.id, hard: !!G.hard, endless: !!G.endless, coop: !!G.coop,
    kills: G.kills, bossKills: G.bossKills, killsBy: G.killsBy,
    level: best(p => p.level), evos: best(p => p.evos || 0), noHit: best(p => p.firstHit ?? G.time),
    char: ps[0].ch.id, noRevive: ps.every(p => !p.revUsed), rush: !!G.bossRush, weekly: !!G.week,
  };
}

function endGame(win) {
  if (state === 'over' || state === 'win') return;
  // Sin Fin: si el Rey del Abismo ya cayó, la partida cuenta como victoria aunque luego caigas.
  win = !!win || !!(G.endless && G.kingDown);
  state = win ? 'win' : 'over';
  releaseJoys();
  Sound.stopMusic();
  Sound.play(win ? 'win' : 'lose');
  const t = G.time, map = G.map;
  const base = G.gold + Math.floor(t / 10) + G.bossKills * 40 + (win ? 120 : 0);
  const mine = G.online ? [G.players[0]] : G.players.filter(p => !p.gone);
  const r = recordRun(win, t, map, base, G.players[0].stats.gold, G.bossKills, G.hard, runSummary(win, mine));
  r.hard = G.hard; r.endless = G.endless;
  if (G.online === 'host') {
    Net.send({
      t: 'end', win, time: t, rush: G.bossRush, week: !!G.week, levels: G.players.map(p => p.level), kills: G.kills, base, map: map.id, bossKills: G.bossKills, hard: G.hard,
      endless: G.endless, dmg: G.players.map(dmgList), killsBy: G.killsBy,
      evos: G.players.map(p => p.evos || 0), noHit: G.players.map(p => Math.round(p.firstHit ?? t)),
    });
  }
  // En local se ven las barras de los dos jugadores; en online, solo las tuyas.
  r.dmg = mine.map(p => dmgHtml(dmgList(p), p.ch, G.coop && !G.online ? `⚔️ Daño de ${pname(p)} · ${esc(p.ch.name)}` : '')).join('');
  Object.assign(r, { t, bossKills: G.bossKills, level: G.coop ? G.players.map(p => p.level).join(' / ') : G.p.level, kills: G.kills });
  const who = G.online ? '🌐 Online: ' + listNames(G.names) + '<br>'
    : G.coop ? '👥 Cooperativo: ' + G.players.map(p => esc(p.ch.name)).join(' y ') + '<br>' : '';
  showEnd(win, win ? '¡Victoria!' : (G.coop ? 'Habéis caído' : 'Has caído'), who, r);
}
