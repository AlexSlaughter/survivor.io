'use strict';
/*
 * Horda Nocturna — Premios fuera de la partida: estrellas de cada capítulo, calendario de entrada
 * de 7 días y partidas con premio (las primeras del día dan el oro completo).
 * Scripts clásicos que comparten el ámbito global: el orden de carga está en index.html.
 */

// ---------- Estrellas por capítulo ----------
// Cada mapa da hasta 3 estrellas; cada una tiene su premio, que se recoge en el mapa de islas.
const STAR_INFO = ['Sobrevive 5:00', 'Gana la partida', 'Gana sin usar Renacer (o en Hardcore)'];
const STAR_TIME = 300;
const starCount = mask => (mask & 1) + (mask >> 1 & 1) + (mask >> 2 & 1);
function starRewards(m) {
  const nm = isNightmare(m);
  return [{ g: Math.round(80 * m.gold / 10) * 10 }, { g: Math.round(150 * m.gold / 10) * 10 }, { c: nm ? 'plata' : 'madera' }];
}
// Suma las estrellas de una partida. Devuelve las nuevas (0, 1 o 2 = primera, segunda o tercera).
function awardStars(map, win, t, hard, noRevive) {
  S.stars = S.stars || {};
  const had = S.stars[map.id] || 0;
  const got = had | (t >= STAR_TIME ? 1 : 0) | (win ? 2 : 0) | (win && (hard || noRevive) ? 4 : 0);
  S.stars[map.id] = got;
  return [0, 1, 2].filter(i => (got & ~had) >> i & 1);
}
// Premios de estrella ganados y aún sin recoger.
const starPending = m => ((S.stars || {})[m.id] || 0) & ~((S.starRw || {})[m.id] || 0);
const totalStars = () => MAPS.reduce((a, m) => a + starCount((S.stars || {})[m.id] || 0), 0);
function claimStar(m, i, btn) {
  if (!(starPending(m) >> i & 1)) return;
  S.starRw = S.starRw || {};
  S.starRw[m.id] = (S.starRw[m.id] || 0) | 1 << i;
  const rw = starRewards(m)[i];
  grantReward(rw);
  save(); refreshGold();
  Sound.play(rw.c ? 'chest' : 'coin');
  const r = btn.getBoundingClientRect();
  flyReward(rw, r.left + r.width / 2, r.top);
  renderWorldInfo(true);
  updatePlayBadge();
}
// Lista de las 3 estrellas de un mapa, con su premio (para el carrusel).
function starRowsHtml(m) {
  const got = (S.stars || {})[m.id] || 0, rws = starRewards(m), pend = starPending(m);
  return '<div class="wstarList">' + [0, 1, 2].map(i => {
    const on = got >> i & 1, ready = pend >> i & 1;
    return `<div class="wstarRow${on ? ' on' : ''}"><span class="wsi">${on ? '⭐' : '☆'}</span><span class="wst">${STAR_INFO[i]}</span>` +
      (ready ? `<button class="wclaim" data-star="${i}">Recoger ${rwLabel(rws[i])}</button>`
        : `<span class="wrw${on ? ' done' : ''}">${on ? '✔ ' : ''}${rwLabel(rws[i])}</span>`) + '</div>';
  }).join('') + '</div>';
}
function updatePlayBadge() {
  const n = MAPS.reduce((a, m) => a + starCount(starPending(m)), 0), b = $('playBadge');
  if (!b) return;
  b.textContent = n;
  b.classList.toggle('hidden', !n);
}

// ---------- Partidas con premio ----------
// Las primeras partidas de cada día dan el oro completo; las siguientes, la mitad.
// Las de menos de un minuto no gastan partida (pero, si ya no quedan, también van a la mitad).
const DAILY_RUNS = 5, DAILY_MIN_TIME = 60;
function dailyLeft() {
  const d = S.daily || {};
  return d.d === dayKey() ? Math.max(0, DAILY_RUNS - d.n) : DAILY_RUNS;
}
function useDailyRun(t) {
  const left = dailyLeft(), factor = left > 0 ? 1 : 0.5, counted = left > 0 && t >= DAILY_MIN_TIME;
  if (counted) S.daily = { d: dayKey(), n: DAILY_RUNS - left + 1 };
  return { factor, counted, used: DAILY_RUNS - dailyLeft(), left: dailyLeft() };
}
const dailyHtml = () => {
  const l = dailyLeft();
  return l > 0 ? `🔋 <b>${l}/${DAILY_RUNS}</b> partidas con premio hoy` : '🪫 Sin partidas con premio hoy: <b>oro a la mitad</b>';
};

// ---------- Calendario de entrada (7 días) ----------
// Un premio por cada día que entras seguido; si fallas un día, o completas los 7, vuelve a empezar.
const LOGIN_RW = [{ g: 100 }, { g: 150 }, { g: 200 }, { g: 250 }, { c: 'madera' }, { g: 350 }, { c: 'plata' }];
function dayBefore(key) {
  const [y, m, d] = key.split('-').map(Number), dt = new Date(y, m - 1, d - 1);
  return dateKey(dt);
}
// Estado de hoy: `day` (0 a 6) es el día de la racha que toca o que ya se recogió hoy.
function loginState() {
  const L = S.login || { d: '', n: 0 }, today = dayKey();
  if (L.d === today) return { day: L.n - 1, claimed: true };
  if (L.d === dayBefore(today) && L.n < 7) return { day: L.n, claimed: false };
  return { day: 0, claimed: false, reset: !!L.d && L.n < 7 };
}
let calShown = false;
function openCalendar() {
  const st = loginState();
  $('calGrid').innerHTML = LOGIN_RW.map((rw, i) => {
    const cls = i < st.day || (i === st.day && st.claimed) ? 'got' : i === st.day ? 'today' : '';
    const ic = rw.c ? CHESTS.find(c => c.id === rw.c).icon : '🪙';
    return `<div class="calDay ${cls}${i === 6 ? ' big' : ''}"><small>Día ${i + 1}</small><span class="calIc">${ic}</span>` +
      `<b>${rw.g ? rw.g : CHESTS.find(c => c.id === rw.c).name}</b>${cls === 'got' ? '<i class="calOk">✔</i>' : ''}</div>`;
  }).join('');
  $('calInfo').textContent = st.claimed ? '¡Ya has recogido el premio de hoy! Vuelve mañana para el siguiente.'
    : st.reset ? 'Te saltaste un día y la racha vuelve a empezar. ¡Entra cada día para llegar al Cofre de Plata!'
      : 'Entra cada día seguido para llegar al Cofre de Plata del día 7. Si fallas un día, vuelve a empezar.';
  const b = $('calClaim');
  b.disabled = st.claimed;
  b.textContent = st.claimed ? 'Vuelve mañana' : `Recoger ${rwLabel(LOGIN_RW[st.day])}`;
  $('calendar').classList.remove('hidden');
  calShown = true;
}
function claimLogin() {
  const st = loginState();
  if (st.claimed) return;
  S.login = { d: dayKey(), n: st.day + 1 };
  const rw = LOGIN_RW[st.day];
  grantReward(rw);
  save(); refreshGold();
  Sound.play(rw.c ? 'chest' : 'coin');
  const r = $('calClaim').getBoundingClientRect();
  flyReward(rw, r.left + r.width / 2, r.top);
  openCalendar();
  updateCalBadge();
}
function updateCalBadge() { $('calBtn').classList.toggle('ready', !loginState().claimed); }
// Al abrir el menú por primera vez en la sesión, si hay premio sin recoger, se enseña el calendario.
function maybeCalendar() {
  updateCalBadge(); updatePlayBadge();
  if (!calShown && !loginState().claimed) openCalendar();
}

$('calBtn').addEventListener('click', () => { Sound.init(); Sound.play('click'); openCalendar(); });
$('calClaim').addEventListener('click', () => { Sound.init(); claimLogin(); });
$('calClose').addEventListener('click', () => { Sound.play('click'); $('calendar').classList.add('hidden'); });
$('wInfo').addEventListener('click', e => {
  const b = e.target.closest('button[data-star]');
  if (!b) return;
  Sound.init();
  claimStar(W_STATE.list[W_STATE.idx], +b.dataset.star, b);
});
