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
  if (win) got.push(R.win);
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
  if (t > (S.best[map.id] || 0)) { S.best[map.id] = t; record = true; }
  if (run && run.endless && t > ((S.st || {}).endBest || 0)) endRecord = true;
  if (win) S.wins[map.id] = (S.wins[map.id] || 0) + 1;
  if (win && hard) { S.hwins = S.hwins || {}; S.hwins[map.id] = (S.hwins[map.id] || 0) + 1; }
  // Los extras de oro (Codicia, objetos, personaje) se suman, pero como mucho doblan lo ganado.
  // Partidas con premio: las primeras del día dan el oro completo; después, la mitad.
  const daily = useDailyRun(t);
  const earned = Math.round(base * map.gold * Math.min(GOLD_MULT_MAX, goldMult) * (hard ? HARDCORE.gold : 1) * daily.factor);
  const stars = awardStars(map, win, t, hard, run ? run.noRevive : false);
  S.gold += earned;
  // En Sin Fin salen muchos jefes: como mucho cuentan 8 para los cofres.
  const loot = rollChests(Math.min(8, bossKills), win, hard);
  const prog = run ? applyRun(run, earned) : { missions: [], achs: [] };
  save();
  if (run) submitScore(run);
  return { earned, record, endRecord, loot, prog, daily, stars, map, newMaps: MAPS.filter(m => lockedBefore.includes(m.id) && mapUnlocked(m)) };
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
  const clean = rows.filter(r => Array.isArray(r) && (WEAPONS[r[0]] || r[0] === 'ult' || PASSIVES[r[0]]) && Number.isFinite(+r[1]) && +r[1] > 0);
  if (!clean.length) return '';
  const total = clean.reduce((a, r) => a + +r[1], 0), top = +clean[0][1];
  const rowsH = clean.map(([id, v, evo], i) => {
    let icon, name, kind;
    if (id === 'ult') { icon = (ch && ch.ult && ch.ult.icon) || '🌟'; name = (ch && ch.ult && ch.ult.name) || 'Definitiva'; kind = 'ult'; }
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
  $('pauseBtn').classList.add('hidden');
  showOnly('end');
}

// Resumen de la partida para el progreso. En local se cuenta lo mejor de los dos jugadores.
function runSummary(win, ps) {
  const best = f => Math.max(0, ...ps.map(f));
  return {
    win, time: G.time, map: G.map.id, hard: !!G.hard, endless: !!G.endless, coop: !!G.coop,
    kills: G.kills, bossKills: G.bossKills, killsBy: G.killsBy,
    level: best(p => p.level), evos: best(p => p.evos || 0), noHit: best(p => p.firstHit ?? G.time),
    char: ps[0].ch.id, noRevive: ps.every(p => !p.revUsed),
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
      t: 'end', win, time: t, levels: G.players.map(p => p.level), kills: G.kills, base, map: map.id, bossKills: G.bossKills, hard: G.hard,
      endless: G.endless, dmg: G.players.map(dmgList), killsBy: G.killsBy,
      evos: G.players.map(p => p.evos || 0), noHit: G.players.map(p => Math.round(p.firstHit ?? t)),
    });
  }
  // En local se ven las barras de los dos jugadores; en online, solo las tuyas.
  r.dmg = mine.map(p => dmgHtml(dmgList(p), p.ch, G.coop && !G.online ? `⚔️ Daño de ${pname(p)} · ${esc(p.ch.name)}` : '')).join('');
  Object.assign(r, { t, level: G.coop ? G.players.map(p => p.level).join(' / ') : G.p.level, kills: G.kills });
  const who = G.online ? '🌐 Online: ' + listNames(G.names) + '<br>'
    : G.coop ? '👥 Cooperativo: ' + G.players.map(p => esc(p.ch.name)).join(' y ') + '<br>' : '';
  showEnd(win, win ? '¡Victoria!' : (G.coop ? 'Habéis caído' : 'Has caído'), who, r);
}
