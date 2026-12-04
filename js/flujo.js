'use strict';
/*
 * Horda Nocturna — Flujo de la partida: empezar, pausa, cuenta atrás y resumen de la pausa.
 * Scripts clásicos que comparten el ámbito global: el orden de carga está en index.html.
 */

// ---------- Flujo de partida ----------
function beginPlay() {
  showOnly(null);
  $('pauseBtn').classList.remove('hidden');
  $('emoteBtn').classList.toggle('hidden', !G || !G.online);
  $('emoteBar').classList.add('hidden');
  $('retryBtn').classList.remove('hidden');
  $('toast').classList.add('hidden');
  state = 'play';
  Sound.startMusic();
}

function start() {
  Sound.init();
  newGame();
  beginPlay();
  if (G.week) toast('🗓️ Reto semanal: ' + G.week.map(r => WEEK_RULES[r].icon + ' ' + WEEK_RULES[r].name).join(' · '), true);
  else if (G.bossRush) toast(`👹 Modo Jefes: derrota a ${RUSH_BOSSES} jefes seguidos. ¡Elige tus primeras mejoras!`, true);
  else if (G.hard) toast('💀 Modo Hardcore: sin Renacer y enemigos mucho más duros. ¡Suerte!', true);
  else if (G.coop) toast(isTouch ? (splitSide() ? 'J1: mitad izquierda · J2: mitad derecha' : 'J1: mitad de arriba · J2: mitad de abajo') : 'J1: WASD · J2: flechas (o un mando cada uno)', true);
  else if (isTouch) toast('Arrastra el dedo para moverte', true);
}

// «Jugar otra vez»: en online, solo el anfitrión puede empezar la revancha.
function retry() {
  if (lastOnline === 'guest') return;
  if (lastOnline === 'host') {
    if (Net.openSlots().some(k => lobby && lobby.remotes[k])) hostStart();
    else { leaveOnline(); start(); }
    return;
  }
  start();
}

function toMenu() {
  if (Net.role) leaveOnline();
  G = null; state = 'menu'; showCountdown(0);
  Sound.stopMusic(); Sound.resume();
  $('pauseBtn').classList.add('hidden');
  $('emoteBtn').classList.add('hidden'); $('emoteBar').classList.add('hidden');
  $('retryBtn').classList.remove('hidden');
  $('toast').classList.add('hidden');
  openMenu();
}

// Al reanudar hay una cuenta atrás de 3 s con el juego congelado, para poder recolocarse.
const COUNTDOWN = 3;
let cdT = 0, cdShown = 0;
function showCountdown(n) {
  const el = $('countdown');
  if (!n) { el.classList.add('hidden'); cdShown = 0; return; }
  if (n === cdShown) return;
  cdShown = n;
  el.textContent = n;
  el.classList.remove('hidden', 'tick'); void el.offsetWidth; el.classList.add('tick');
  Sound.play('click');
}
// En Sin Fin, con el Rey ya derrotado, «Abandonar» termina la partida como victoria.
const endlessBank = () => G && G.endless && G.kingDown && G.online !== 'guest';
function enterPause() {
  state = 'paused';
  cdT = 0; showCountdown(0);
  releaseJoys();
  renderBuild(); syncToggles();
  $('quitBtn').textContent = endlessBank() ? '🏳️ Terminar (victoria)' : 'Abandonar';
  showOnly('pause');
  Sound.suspend();
}
function startCountdown() {
  state = 'countdown';
  cdT = COUNTDOWN;
  showOnly(null);
  Sound.resume();
  showCountdown(COUNTDOWN);
}
function tickCountdown(dt) {
  cdT -= dt;
  if (cdT > 0) { showCountdown(Math.ceil(cdT)); return; }
  showCountdown(0);
  state = 'play';
  if (G && G.online === 'host') Net.send({ t: 'paused', on: false });
}
function togglePause() {
  if (G && G.online === 'guest') {
    if (state === 'play' || state === 'paused' || state === 'countdown') Net.send({ t: 'pausereq' });
    return;
  }
  if (state === 'play' || state === 'countdown') {
    enterPause();
    if (G && G.online === 'host') Net.send({ t: 'paused', on: true });
  } else if (state === 'paused') {
    startCountdown();
    if (G && G.online === 'host') Net.send({ t: 'resume' });
  }
}
function guestSetPaused(on) {
  if (on && (state === 'play' || state === 'countdown')) enterPause();
  else if (!on && (state === 'paused' || state === 'countdown')) { showCountdown(0); if (state === 'paused') { showOnly(null); Sound.resume(); } state = 'play'; }
}

// Resumen de la partida en la pausa: fichas con los datos y, por jugador, sus huecos de armas y objetos.
function renderBuild() {
  const pips = (n, max) => {
    let h = '';
    for (let i = 1; i <= max; i++) h += `<span class="bpip${i <= n ? ' full' : ''}"></span>`;
    return `<span class="bpips">${h}</span>`;
  };
  const stat = (ic, val, lb) => `<div class="bstat"><span class="bic">${ic}</span><b>${val}</b><small>${lb}</small></div>`;
  let h = `<div class="bmap">🗺️ ${esc(G.map.name)}${G.coop ? ' · 👥 Cooperativo' : ''}${G.hard ? ' · 💀 Hardcore' : ''}${G.bossRush ? ` · 👹 Modo Jefes ${G.bossKills}/${RUSH_BOSSES}` : ''}${G.week ? ' · 🗓️ Reto semanal' : ''}</div>` +
    `<div class="bstats">${stat('⏱', fmtTime(G.time), 'Tiempo')}${stat('☠', G.kills, 'Bajas')}${stat('🪙', G.gold, 'Oro')}</div>`;
  for (const p of G.players) {
    if (p.gone) continue;
    const hp = Math.max(0, Math.min(1, p.hp / p.maxHp));
    const col = G.coop ? PTEXT[p.idx] : 'var(--accent)';
    h += `<div class="bplayer${p.down ? ' down' : ''}" style="--pc:${col}">` +
      `<div class="bhead"><span class="blvl">Nv. ${p.level}</span>` +
      `<span class="bname">${G.coop ? pname(p) + ' · ' : ''}${esc(p.ch.name)}${p.down ? ' · 💀 caído' : ''}</span>` +
      `<span class="bhp"><span class="bhpbar"><i style="width:${(hp * 100).toFixed(1)}%"></i></span>❤ ${Math.ceil(p.hp)}/${p.maxHp}</span></div>`;
    h += '<div class="bsec">Armas</div><div class="bslots">';
    for (const w of p.weapons) {
      const d = WEAPONS[w.id], ready = !w.evolved && w.lvl >= WMAX && d.evo;
      h += w.evolved
        ? `<div class="bslot evo"><span class="bico">${d.icon}</span><span class="bnm">${d.evoName}</span><span class="btag">★ Evolucionada</span></div>`
        : `<div class="bslot w${ready ? ' ready' : ''}"><span class="bico">${d.icon}</span><span class="bnm">${d.name}</span>${pips(w.lvl, WMAX)}` +
          (ready ? `<span class="btag">Evoluciona con ${PASSIVES[d.evo].icon}</span>` : d.main ? '<span class="btag main">Principal</span>' : '') + '</div>';
    }
    for (let i = p.weapons.length; i < SLOTS; i++) h += '<div class="bslot empty"><span class="bico">＋</span></div>';
    h += '</div><div class="bsec">Objetos</div><div class="bslots">';
    const ids = Object.keys(p.passives);
    for (const id of ids) {
      const d = PASSIVES[id];
      h += `<div class="bslot p"><span class="bico">${d.icon}</span><span class="bnm">${d.name}</span>${pips(p.passives[id], d.max)}</div>`;
    }
    for (let i = ids.length; i < SLOTS; i++) h += '<div class="bslot empty"><span class="bico">＋</span></div>';
    h += '</div></div>';
  }
  $('build').innerHTML = h;
}
