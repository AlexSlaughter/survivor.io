'use strict';
/*
 * Horda Nocturna — Misiones, logros, pantalla de Retos, bestiario y clasificación.
 * Scripts clásicos que comparten el ámbito global: el orden de carga está en index.html.
 */

// ---------- Misiones diarias y semanales ----------
const pad2 = n => String(n).padStart(2, '0');
const dateKey = d => d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
const dayKey = () => dateKey(new Date());
// La semana empieza el lunes: su clave es la fecha de ese lunes.
function weekStart() { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d; }
const weekKey = () => dateKey(weekStart());
function strHash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619); return h >>> 0; }
// Las misiones salen de la fecha: el mismo día tocan las mismas (salvo el mapa, que es uno desbloqueado).
function genMissions(kind, key) {
  const rnd = seeded(strHash(kind + key)), pool = MISSIONS[kind].slice(), l = [];
  const maps = MAPS.filter(mapUnlocked);
  while (l.length < 3 && pool.length) {
    const T = pool.splice(Math.floor(rnd() * pool.length), 1)[0], i = Math.floor(rnd() * T.ns.length);
    const m = { t: T.t, n: T.ns[i], r: T.rw[i], p: 0, c: false };
    if (T.t === 'map') m.m = maps[Math.floor(rnd() * maps.length)].id;
    l.push(m);
  }
  return { k: key, l };
}
// Renueva las misiones si ha cambiado el día o la semana. Devuelve true si ha cambiado algo.
function ensureMissions() {
  S.mis = S.mis || {};
  let ch = false;
  for (const [kind, key] of [['day', dayKey()], ['week', weekKey()]]) {
    if (!S.mis[kind] || S.mis[kind].k < key) { S.mis[kind] = genMissions(kind, key); ch = true; }
  }
  return ch;
}
const MIS_ICON = { kills: '⚔️', boss: '👹', runs: '🔁', surv: '⏱️', level: '⭐', evo: '✨', gold: '🪙', wins: '👑', hard: '💀' };
const plural = (n, one, many) => `${n.toLocaleString('es-ES')} ${n === 1 ? one : many}`;
function missionText(m) {
  switch (m.t) {
    case 'kills': return `Derrota ${plural(m.n, 'enemigo', 'enemigos')}`;
    case 'boss': return `Derrota ${plural(m.n, 'jefe', 'jefes')}`;
    case 'runs': return `Juega ${plural(m.n, 'partida', 'partidas')}`;
    case 'surv': return `Aguanta ${plural(m.n, 'minuto', 'minutos')} en una partida`;
    case 'map': { const mp = mapById(m.m); return `Aguanta 2 minutos en ${mp.emoji} ${mp.name}`; }
    case 'level': return `Llega al nivel ${m.n} en una partida`;
    case 'evo': return `Evoluciona ${plural(m.n, 'arma', 'armas')}`;
    case 'gold': return `Gana ${plural(m.n, 'moneda de oro', 'monedas de oro')}`;
    case 'wins': return `Gana ${plural(m.n, 'partida', 'partidas')}`;
    case 'hard': return `Aguanta ${plural(m.n, 'minuto', 'minutos')} en 💀 Hardcore`;
  }
  return '';
}
const missionIcon = m => (m.t === 'map' ? mapById(m.m).emoji : MIS_ICON[m.t] || '🎯');
const rwLabel = rw => (rw.g ? `🪙 ${rw.g}` : (() => { const c = CHESTS.find(x => x.id === rw.c); return c ? `${c.icon} ${c.name}` : ''; })());
function grantReward(rw) {
  if (rw.g) S.gold += rw.g;
  if (rw.c) { S.chests = S.chests || {}; S.chests[rw.c] = Math.min(99, (S.chests[rw.c] || 0) + 1); }
}

// ---------- Logros ----------
const goalOf = a => (a.goal === 'maps' ? MAPS.length : a.goal === 'chars' ? CHARS.length : a.goal === 'bestiary' ? BESTIARY.length
  : a.goal === 'shop' ? SHOP.length : a.goal);
function statValue(stat) {
  // `win:<mapa>`: victorias en ese mapa; `bk:<enemigo>`: bajas de ese enemigo (bestiario).
  if (stat.startsWith('win:')) return S.wins[stat.slice(4)] || 0;
  if (stat.startsWith('bk:')) return (S.bk || {})[stat.slice(3)] || 0;
  switch (stat) {
    case 'items': return ITEMS.filter(it => S.items[it.id]).length;
    case 'itemMax': return ITEMS.some(it => (S.items[it.id] || 0) >= ITEM_MAX) ? 1 : 0;
    case 'fullSet': return EQUIP_SLOTS.filter(sl => S.equip[sl.id]).length;
    case 'shopMax': return SHOP.filter(it => upLvl(it.id) >= it.max).length;
    case 'hwins': return Object.values(S.hwins || {}).reduce((a, b) => a + b, 0);
    case 'mapsWon': return MAPS.filter(m => (S.wins[m.id] || 0) > 0).length;
    case 'chars': return S.chars.length;
    case 'legend': return ITEMS.filter(it => it.rarity === 'legendario' && S.items[it.id]).length;
    case 'bestiary': return BESTIARY.filter(b => (S.bk[b.id] || 0) > 0).length;
    default: return (S.st || {})[stat] || 0;
  }
}
const achDone = a => statValue(a.stat) >= goalOf(a);
// Recompensas listas para recoger (logros conseguidos y misiones completadas sin recoger).
function claimable() {
  ensureMissions();
  const mis = ['day', 'week'].flatMap(k => S.mis[k].l.filter(m => m.p >= m.n && !m.c));
  return ACHIEVEMENTS.filter(a => achDone(a) && !S.ach[a.id]).length + mis.length;
}
function updateQuestsBadge() {
  const n = claimable(), b = $('questsBadge');
  b.textContent = n; b.classList.toggle('hidden', !n);
}

// Suma una partida a las estadísticas, al bestiario y a las misiones.
// Devuelve las misiones y los logros que se han completado con ella (para la pantalla final).
function applyRun(run, earned) {
  ensureMissions();
  const achBefore = new Set(ACHIEVEMENTS.filter(achDone).map(a => a.id));
  const st = S.st = S.st || {};
  const add = (k, v) => { if (v > 0) st[k] = (st[k] || 0) + Math.floor(v); };
  const best = (k, v) => { if (v > (st[k] || 0)) st[k] = Math.floor(v); };
  add('runs', 1); add('kills', run.kills); add('boss', run.bossKills); add('evos', run.evos);
  add('gold', earned); add('time', run.time);
  if (run.win) { add('wins', 1); if (run.coop) add('coopWins', 1); if (CHARS.some(c => c.id === run.char)) add('cw_' + run.char, 1); }
  best('lvl', run.level); best('noHit', run.noHit); best('evoRun', run.evos);
  if (run.endless) best('endBest', run.time);
  const bk = S.bk = S.bk || {};
  for (const b of BESTIARY) { const n = Math.floor(+(run.killsBy || {})[b.id] || 0); if (n > 0) bk[b.id] = Math.min(1e12, (bk[b.id] || 0) + n); }
  const mins = Math.floor(run.time / 60), done = [];
  for (const kind of ['day', 'week']) {
    for (const m of S.mis[kind].l) {
      if (m.p >= m.n) continue;
      switch (m.t) {
        case 'kills': m.p += run.kills; break;
        case 'boss': m.p += run.bossKills; break;
        case 'runs': m.p += 1; break;
        case 'surv': m.p = Math.max(m.p, mins); break;
        case 'map': if (run.map === m.m && run.time >= 120) m.p = 1; break;
        case 'level': m.p = Math.max(m.p, run.level); break;
        case 'evo': m.p += run.evos; break;
        case 'gold': m.p += earned; break;
        case 'wins': if (run.win) m.p += 1; break;
        case 'hard': if (run.hard) m.p = Math.max(m.p, mins); break;
      }
      m.p = Math.min(m.n, Math.floor(m.p));
      if (m.p >= m.n) done.push(m);
    }
  }
  return { missions: done, achs: ACHIEVEMENTS.filter(a => !achBefore.has(a.id) && achDone(a)) };
}

// ---------- Pantalla de Retos ----------
let qTab = 'day';
const fmtGoal = (a, v) => (a.time ? fmtTime(Math.min(v, goalOf(a))) + ' / ' + fmtTime(goalOf(a)) : Math.min(v, goalOf(a)).toLocaleString('es-ES') + ' / ' + goalOf(a).toLocaleString('es-ES'));
function untilText(ms) {
  const m = Math.max(1, Math.ceil(ms / 60000)), d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60);
  return d ? `${d} d ${h} h` : h ? `${h} h ${m % 60} min` : `${m} min`;
}
function questCard(o) {
  const pct = Math.max(0, Math.min(100, o.p / o.n * 100));
  const btn = o.claimed ? '<span class="qdone">✔ Recogido</span>'
    : o.ready ? `<button class="primary qclaim" data-q="${o.key}">Recoger</button>`
    : `<span class="qrw">${o.rw}</span>`;
  return `<div class="qcard${o.ready ? ' ready' : ''}${o.claimed ? ' claimed' : ''}"><span class="qic">${o.icon}</span>` +
    `<div class="qmid"><b>${esc(o.title)}</b>${o.desc ? `<small>${esc(o.desc)}</small>` : ''}` +
    `<div class="qbar"><i style="width:${pct.toFixed(1)}%"></i></div><small class="qnum">${o.num}${o.claimed || o.ready ? ' · ' + o.rw : ''}</small></div>${btn}</div>`;
}
function renderQuests() {
  if (ensureMissions()) save();
  refreshGold();
  document.querySelectorAll('#qTabs button').forEach(b => b.classList.toggle('on', b.dataset.t === qTab));
  let h = '';
  if (qTab === 'ach') {
    const got = ACHIEVEMENTS.filter(a => S.ach[a.id]).length;
    $('qInfo').textContent = `${got} de ${ACHIEVEMENTS.length} logros recogidos.`;
    // Primero los que se pueden recoger, luego los pendientes y al final los ya recogidos.
    const order = a => (S.ach[a.id] ? 2 : achDone(a) ? 0 : 1);
    for (const a of ACHIEVEMENTS.slice().sort((x, y) => order(x) - order(y))) {
      const v = statValue(a.stat), n = goalOf(a);
      h += questCard({ key: 'a:' + a.id, icon: a.icon, title: a.name, desc: a.desc, p: v, n, num: fmtGoal(a, v), rw: rwLabel(a.rw), ready: v >= n && !S.ach[a.id], claimed: !!S.ach[a.id] });
    }
  } else {
    const set = S.mis[qTab];
    const next = qTab === 'day' ? (() => { const d = new Date(); d.setHours(24, 0, 0, 0); return d; })() : (() => { const d = weekStart(); d.setDate(d.getDate() + 7); return d; })();
    $('qInfo').textContent = `${qTab === 'day' ? 'Misiones de hoy' : 'Misiones de esta semana'}. Se renuevan en ${untilText(next - Date.now())}.`;
    set.l.forEach((m, i) => {
      h += questCard({ key: qTab + ':' + i, icon: missionIcon(m), title: missionText(m), p: m.p, n: m.n, num: `${m.p.toLocaleString('es-ES')} / ${m.n.toLocaleString('es-ES')}`, rw: rwLabel(m.r), ready: m.p >= m.n && !m.c, claimed: m.c });
    });
  }
  $('qList').innerHTML = h;
  // Puntito en cada pestaña con recompensas por recoger.
  document.querySelectorAll('#qTabs button').forEach(b => {
    const t = b.dataset.t;
    const n = t === 'ach' ? ACHIEVEMENTS.filter(a => achDone(a) && !S.ach[a.id]).length : S.mis[t].l.filter(m => m.p >= m.n && !m.c).length;
    b.classList.toggle('dot', n > 0);
  });
  updateQuestsBadge();
}
function claimQuest(key, btn) {
  const [kind, id] = key.split(':');
  let rw = null;
  if (kind === 'a') {
    const a = ACHIEVEMENTS.find(x => x.id === id);
    if (!a || S.ach[id] || !achDone(a)) return;
    S.ach[id] = 1; rw = a.rw;
  } else {
    const m = S.mis[kind] && S.mis[kind].l[+id];
    if (!m || m.c || m.p < m.n) return;
    m.c = true; rw = m.r;
    S.st.mis = (S.st.mis || 0) + 1;
  }
  grantReward(rw);
  save();
  Sound.play(rw.c ? 'chest' : 'coin');
  const card = btn.closest('.qcard'), r = btn.getBoundingClientRect();
  if (card) card.classList.add('pop');
  flyReward(rw, r.left + r.width / 2, r.top);
  setTimeout(renderQuests, 380);
}
// Etiqueta que sube y se desvanece al recoger una recompensa.
function flyReward(rw, x, y) {
  const f = document.createElement('div');
  f.className = 'qfly'; f.textContent = '+' + rwLabel(rw);
  f.style.left = x + 'px'; f.style.top = y + 'px';
  document.body.appendChild(f);
  setTimeout(() => f.remove(), 1200);
}
function openQuests(tab) {
  if (tab) qTab = tab;
  else if (!['day', 'week', 'ach'].includes(qTab)) qTab = 'day';
  renderQuests(); showOnly('quests');
}

// ---------- Bestiario ----------
function renderBestiary() {
  const bk = S.bk || {}, found = BESTIARY.filter(b => bk[b.id] > 0).length;
  $('bsInfo').textContent = `${found} de ${BESTIARY.length} descubiertos. Derrota a un enemigo para ver su ficha.`;
  $('bsList').innerHTML = BESTIARY.map(b => {
    const n = bk[b.id] || 0, img = `sprites/${b.id}.png`;
    if (!n) return `<div class="bscard locked${b.boss ? ' boss' : ''}"><div class="bsimg"><img src="${img}" alt="" loading="lazy"></div><div class="bsmid"><b>???</b><small>${b.boss ? 'Jefe' : 'Enemigo'} sin descubrir</small></div></div>`;
    return `<div class="bscard${b.boss ? ' boss' : ''}"><div class="bsimg"><img src="${img}" alt="" loading="lazy"></div>` +
      `<div class="bsmid"><b>${esc(b.name)}</b><div class="bstags">${b.tags.map(t => `<span>${esc(t)}</span>`).join('')}</div>` +
      `<small>${esc(b.desc)}</small><span class="bskills">☠ ${b.boss ? `Derrotado ${plural(n, 'vez', 'veces')}` : `${n.toLocaleString('es-ES')} ${n === 1 ? 'derrotado' : 'derrotados'}`}</span></div></div>`;
  }).join('');
}

// ---------- Clasificación ----------
// Una tabla por mapa y categoría: n (normal), h (Hardcore) y e (Sin Fin, con o sin Hardcore).
// Puntos: en Sin Fin, el tiempo aguantado; en las demás, ganar va por delante (y antes es mejor)
// y, si no se gana, cuenta el tiempo aguantado.
// El reto semanal tiene una sola tabla por semana (el mapa es el de la semana).
const boardId = (map, cat) => (cat === 'w' ? weeklyInfo().board : map) + '_' + cat;
const runCat = run => (run.weekly ? 'w' : run.rush ? 'b' : run.endless ? 'e' : run.hard ? 'h' : 'n');
// Modo Jefes: cuantos más jefes, mejor; con los mismos, gana quien tarde menos.
const runScore = run => (run.rush ? (run.bossKills || 0) * 10000 + Math.max(0, 9999 - Math.round(run.time)) : run.endless ? Math.round(run.time) : run.win ? 1000000 - Math.round(run.time) : Math.round(run.time));
function submitScore(run) {
  if (!Cloud.configured || !Cloud.user || !Cloud.boards || run.time < 1) return;
  const data = {
    score: runScore(run), time: Math.round(run.time), win: !!run.win, kills: Math.floor(run.kills),
    lvl: Math.floor(run.level) || 1, char: run.char, coop: !!run.coop,
  };
  Cloud.boards.submit(boardId(run.map, runCat(run)), data).catch(e => console.warn('Clasificación: no se pudo guardar la marca', e));
}
const rk = { map: null, cat: 'n', who: 'all', req: 0 };
function openRank() {
  if (!rk.map) rk.map = S.map;
  renderRankTabs(); showOnly('rank'); loadRank();
}
function renderRankTabs() {
  $('rkMaps').innerHTML = MAPS.map(m => `<button class="rkmap${m.id === rk.map ? ' on' : ''}" data-m="${m.id}" title="${esc(m.name)}"><span>${m.emoji}</span><small>${esc(m.name)}</small></button>`).join('');
  document.querySelectorAll('#rkCat button').forEach(b => b.classList.toggle('on', b.dataset.c === rk.cat));
  $('rkMaps').classList.toggle('hidden', rk.cat === 'w');
  document.querySelectorAll('#rkWho button').forEach(b => b.classList.toggle('on', b.dataset.w === rk.who));
}
function rkMsg(t, err) { $('rkMsg').textContent = t; $('rkMsg').classList.toggle('err', !!err); }
async function loadRank() {
  const list = $('rkList');
  list.innerHTML = '';
  if (!Cloud.configured) { rkMsg('La clasificación necesita las cuentas online (ver README).', true); return; }
  if (!Cloud.user) { rkMsg('Inicia sesión en 👤 Cuenta para ver la clasificación y aparecer en ella.'); return; }
  const req = ++rk.req, id = boardId(rk.map, rk.cat);
  rkMsg('Cargando…');
  try {
    let rows;
    if (rk.who === 'fr') {
      const fr = socialOn() ? await Cloud.social.friends() : [];
      rows = (await Cloud.boards.some(id, [Cloud.user.uid, ...fr.map(f => f.uid)])).sort((a, b) => b.score - a.score);
    } else rows = await Cloud.boards.top(id, 50);
    if (req !== rk.req) return;
    const mp = rk.cat === 'w' ? weeklyInfo().map : mapById(rk.map);
    const catName = { e: 'récord de supervivencia en Sin Fin', h: 'Hardcore', b: 'Modo Jefes', w: 'reto de esta semana', n: 'normal' }[rk.cat];
    rkMsg(rows.length ? `${mp.emoji} ${mp.name} · ${catName}`
      : rk.who === 'fr' ? 'Ni tú ni tus amigos tenéis marcas aquí todavía.' : 'Todavía no hay marcas aquí. ¡Sé el primero!');
    const me = Cloud.user.uid;
    list.innerHTML = rows.map((r, i) => {
      const pos = i + 1, medal = pos === 1 ? '🥇' : pos === 2 ? '🥈' : pos === 3 ? '🥉' : pos;
      const ch = CHARS.find(c => c.id === r.char);
      const res = rk.cat === 'b' ? `👹 ${Math.floor((+r.score || 0) / 10000)} · ${fmtTime(+r.time || 0)}` : rk.cat === 'e' ? `♾️ ${fmtTime(+r.time || 0)}` : r.win ? `👑 ${fmtTime(+r.time || 0)}` : `⏱ ${fmtTime(+r.time || 0)}`;
      return `<div class="rkrow${r.uid === me ? ' me' : ''}${pos <= 3 ? ' top' : ''}"><span class="rkpos">${medal}</span>` +
        `<div class="rkname"><b>${esc(r.name || 'Jugador')}${r.uid === me ? ' (tú)' : ''}</b><small>${ch ? esc(ch.name) : ''}${r.coop ? ' · 👥' : ''} · Nv. ${+r.lvl || 1} · ☠ ${(+r.kills || 0).toLocaleString('es-ES')}</small></div>` +
        `<span class="rkres">${res}</span></div>`;
    }).join('');
  } catch (e) {
    if (req !== rk.req) return;
    rkMsg(Cloud.message(e) + (e && e.code === 'permission-denied' ? ' (vuelve a publicar firestore.rules, ver README)' : ''), true);
  }
}
$('rkMaps').addEventListener('click', e => {
  const b = e.target.closest('button[data-m]');
  if (!b) return;
  Sound.play('click'); rk.map = b.dataset.m; renderRankTabs(); loadRank();
});
document.querySelectorAll('#rkCat button').forEach(b => b.addEventListener('click', () => { Sound.play('click'); rk.cat = b.dataset.c; renderRankTabs(); loadRank(); }));
document.querySelectorAll('#rkWho button').forEach(b => b.addEventListener('click', () => { Sound.play('click'); rk.who = b.dataset.w; renderRankTabs(); loadRank(); }));
