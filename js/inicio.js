'use strict';
/*
 * Horda Nocturna — Botones de los menús, arranque y bucle principal. Se carga el último.
 * Scripts clásicos que comparten el ámbito global: el orden de carga está en index.html.
 */

// Botones
const click = (id, fn) => $(id).addEventListener('click', () => { Sound.init(); Sound.play('click'); fn(); });
click('playBtn', openWorlds);
click('selBack', openWorlds);
click('mapChip', openWorlds);
click('wBack', openMenu);
click('wPlay', pickWorld);
click('wPrev', () => goWorld(W_STATE.idx - 1));
click('wNext', () => goWorld(W_STATE.idx + 1));
$('wDots').addEventListener('click', e => { const d = e.target.closest('.wdot'); if (d) { Sound.play('click'); goWorld(+d.dataset.i); } });
{
  const track = $('wTrack');
  track.addEventListener('scroll', worldsScrolled, { passive: true });
  addEventListener('resize', () => { if (!$('worlds').classList.contains('hidden')) { goWorld(W_STATE.idx, false); updateWorlds(); } });
  // Tocar la isla central la elige; tocar una de los lados la trae al centro.
  track.addEventListener('click', e => {
    const sl = e.target.closest('.wslide');
    if (!sl || W_STATE.moved) return;
    const i = +sl.dataset.i;
    Sound.init();
    if (i === W_STATE.idx) { Sound.play('click'); pickWorld(); } else { Sound.play('click'); goWorld(i); }
  });
  // Con ratón, también se puede arrastrar el carrusel.
  track.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse') return;
    W_STATE.drag = { x: e.clientX, left: track.scrollLeft, id: e.pointerId };
    W_STATE.moved = false;
  });
  addEventListener('pointermove', e => {
    const d = W_STATE.drag;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    if (!W_STATE.moved && Math.abs(dx) > 6) { W_STATE.moved = true; track.classList.add('dragging'); }
    if (W_STATE.moved) track.scrollLeft = d.left - dx;
  });
  addEventListener('pointerup', e => {
    const d = W_STATE.drag;
    if (!d || d.id !== e.pointerId) return;
    W_STATE.drag = null;
    if (W_STATE.moved) {
      track.classList.remove('dragging');
      goWorld(W_STATE.idx);
      setTimeout(() => { W_STATE.moved = false; }, 0);
    }
  });
  addEventListener('keydown', e => {
    if ($('worlds').classList.contains('hidden')) return;
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') goWorld(W_STATE.idx - 1);
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') goWorld(W_STATE.idx + 1);
    else if (e.code === 'Enter' || e.code === 'Space') { if (!(e.target instanceof HTMLButtonElement)) { e.preventDefault(); pickWorld(); } }
    else if (e.code === 'Escape') openMenu();
  });
}
click('shopBtn', () => { renderShop(); showOnly('shop'); });
click('equipBtn', () => openEquip('menu'));
$('rouWin').addEventListener('click', revealRoulette);
click('rouBack', () => { revealRoulette(); hideLootPop(); eqTab = 'chests'; eqMsg(''); renderEquip(); showOnly('equip'); });
click('rouAgain', () => { if (rou) openChestRoulette(rou.ch, $('rouAgain'), !!(S.chests || {})[rou.ch.id]); });
click('eqBack', () => { if (eqReturn === 'select') { renderSelect(); showOnly('select'); } else openMenu(); });
document.querySelectorAll('#eqTabs button').forEach(b => b.addEventListener('click', () => {
  Sound.play('click'); eqTab = b.dataset.t; eqMsg(''); renderEquip();
}));
click('helpBtn', () => showOnly('help'));
document.querySelectorAll('#modeRow button').forEach(b => b.addEventListener('click', () => {
  Sound.init(); Sound.play('click');
  S.mode = b.dataset.m; save(); renderSelect();
}));
click('accountBtn', () => { setMsg(''); renderAccount(); showOnly('account'); });
click('friendsBtn', openFriends);
click('frLoginBtn', () => { setMsg(''); renderAccount(); showOnly('account'); });
click('frAddBtn', addFriend);
$('frAdd').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); addFriend(); } });
$('frAdd').addEventListener('input', e => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); });
click('frCopy', () => {
  const c = Cloud.social && Cloud.social.code;
  if (!c) return;
  const done = () => frMsg('✔ Código copiado: ' + c);
  if (navigator.clipboard) navigator.clipboard.writeText(c).then(done, () => frMsg('Tu código: ' + c));
  else frMsg('Tu código: ' + c);
});
$('frReqs').addEventListener('click', async e => {
  const b = e.target.closest('button');
  if (!b) return;
  Sound.play('click');
  b.disabled = true;
  try {
    if (b.dataset.acc) { await Cloud.social.accept(b.dataset.acc); frMsg('✔ ¡Ya sois amigos!'); loadFriends(); }
    else if (b.dataset.dec) await Cloud.social.decline(b.dataset.dec);
  } catch (err) { b.disabled = false; frMsg(Cloud.message(err), true); }
});
$('frList').addEventListener('click', async e => {
  const b = e.target.closest('button[data-rm]');
  if (!b) return;
  Sound.play('click');
  const uid = b.dataset.rm;
  // Hay que tocar dos veces para quitar a un amigo.
  if (social.confirm !== uid) { social.confirm = uid; renderFriends(); return; }
  social.confirm = null;
  try { await Cloud.social.remove(uid); frMsg('Amigo eliminado.'); loadFriends(); }
  catch (err) { frMsg(Cloud.message(err), true); }
});
$('lobbyFriends').addEventListener('click', e => {
  const b = e.target.closest('button[data-inv]');
  if (!b || b.disabled) return;
  Sound.init(); Sound.play('click');
  inviteFriend(b.dataset.inv);
});
click('startBtn', start);
click('hardBtn', () => { S.hard = !S.hard; save(); renderSelect(); });
click('endlessBtn', () => { S.endless = !S.endless; if (S.endless) S.bossRush = false; save(); renderSelect(); });
click('rushBtn', () => { S.bossRush = !S.bossRush; if (S.bossRush) S.endless = false; save(); renderSelect(); });
click('questsBtn', () => openQuests());
click('bestiaryBtn', () => { renderBestiary(); showOnly('bestiary'); });
click('rankBtn', openRank);
document.querySelectorAll('#qTabs button').forEach(b => b.addEventListener('click', () => { Sound.play('click'); qTab = b.dataset.t; renderQuests(); }));
$('qList').addEventListener('click', e => {
  const b = e.target.closest('button[data-q]');
  if (!b || b.disabled) return;
  b.disabled = true;
  claimQuest(b.dataset.q, b);
});
click('retryBtn', retry);
click('hostBtn', hostRoom);
click('joinBtn', joinRoom);
$('joinCode').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('joinBtn').click(); } });
$('joinCode').addEventListener('input', e => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); });
click('onlineLoginBtn', () => { setMsg(''); renderAccount(); showOnly('account'); });
click('lobbyStart', hostStart);
click('lobbyCancel', () => { leaveOnline(); renderSelect(); showOnly('select'); });
click('menuBtn', toMenu);
click('quitBtn', () => {
  if (!endlessBank()) return toMenu();
  // Se termina la partida guardando el resultado (sin la cuenta atrás de reanudar).
  Sound.resume(); state = 'play';
  endGame(true);
});
$('resumeBtn').addEventListener('click', togglePause);
$('pauseBtn').addEventListener('click', togglePause);
document.querySelectorAll('.back').forEach(b => b.addEventListener('click', () => { Sound.play('click'); openMenu(); }));
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (state === 'play' || state === 'countdown') togglePause();
    else if (state === 'levelup') Sound.suspend();
  } else {
    resetGfx();
    if (state === 'levelup') Sound.resume();
  }
});
// En móvil, al volver de otra app el navegador puede haber descartado el lienzo: se reinician
// su escala y todas las imágenes guardadas (sprites de enemigos, luz de luna, cielo del portal…).
canvas.addEventListener('contextrestored', resetGfx);
addEventListener('pageshow', resetGfx);
addEventListener('focus', resetGfx);
openMenu();
if (pendingComp) showComp(pendingComp);
$('noticeOk').addEventListener('click', () => { Sound.init(); Sound.play('click'); closeNotice(); });

// ---------- Bucle principal ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  pollPads();
  if (state === 'countdown') tickCountdown(dt);
  if (G && G.online === 'guest') {
    if (state !== 'paused' && state !== 'over' && state !== 'win') updateGuest(dt);
  } else if (state === 'play') update(dt);
  if (G && G.online === 'host' && state !== 'over' && state !== 'win') {
    G.netT -= dt;
    if (G.netT <= 0) { G.netT = 1 / 15; sendSnapshots(); }
  }
  render(dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Acceso para depuración desde la consola.
window.hordaNocturna = { get state() { return state; }, get game() { return G; }, save: S };
