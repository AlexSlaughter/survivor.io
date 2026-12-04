'use strict';
/*
 * Horda Nocturna — Menús: ajustes, selección, equipo, cofres con ruleta, tienda y cuenta.
 * Scripts clásicos que comparten el ámbito global: el orden de carga está en index.html.
 */

// ---------- Menús ----------
const overlays = ['menu', 'worlds', 'help', 'account', 'friends', 'select', 'shop', 'equip', 'roulette', 'lobby', 'levelup', 'pause', 'end', 'settings', 'quests', 'rank', 'bestiary'];
// Amigos: solicitudes e invitaciones que llegan en directo (ver «Amigos» más abajo).
const social = { uid: null, reqs: [], invites: [], friends: null, loading: false, unsub: [], timer: 0, dismissed: {}, seenReqs: null, confirm: null };
function showOnly(id) { for (const o of overlays) $(o).classList.toggle('hidden', o !== id); updateInviteCard(); }

function refreshGold() { document.querySelectorAll('.goldAmt').forEach(el => { el.textContent = S.gold; }); }

function syncToggles() {
  document.querySelectorAll('.tgl[data-t]').forEach(b => {
    const on = b.dataset.t === 'sfx' ? S.sfx : S.music;
    b.textContent = b.dataset.t === 'sfx' ? (on ? '🔊' : '🔇') : '🎵';
    b.classList.toggle('off', !on);
    b.title = (b.dataset.t === 'sfx' ? 'Efectos: ' : 'Música: ') + (on ? 'sí' : 'no');
  });
}
document.querySelectorAll('.tgl[data-t]').forEach(b => b.addEventListener('click', () => {
  // En pausa el audio está suspendido: no reactivarlo al cambiar los ajustes.
  if (state !== 'paused') Sound.init();
  if (b.dataset.t === 'sfx') { S.sfx = !S.sfx; Sound.setSfx(S.sfx); }
  else { S.music = !S.music; Sound.setMusic(S.music); }
  save(); syncToggles(); Sound.play('click');
}));

// ---------- Ajustes ----------
let cfgReturn = 'menu';
const Q_INFO = {
  alta: 'Máxima nitidez y todos los efectos.',
  media: 'Menos resolución y partículas: va más fluido en móviles.',
  baja: 'Lo mínimo: sin efectos de ambiente. Para equipos lentos.',
};
function renderSettings() {
  const c = S.cfg;
  $('cfgSfx').value = Math.round(c.sfxV * 100); $('cfgSfxV').textContent = Math.round(c.sfxV * 100) + '%';
  $('cfgMus').value = Math.round(c.musV * 100); $('cfgMusV').textContent = Math.round(c.musV * 100) + '%';
  for (const [id, on] of [['cfgShake', c.shake], ['cfgDmg', c.dmg]]) {
    $(id).classList.toggle('on', on); $(id).setAttribute('aria-pressed', on);
  }
  document.querySelectorAll('#cfgQ button').forEach(b => b.classList.toggle('on', b.dataset.q === c.q));
  $('cfgQInfo').textContent = Q_INFO[c.q];
}
function openSettings() { cfgReturn = state === 'paused' ? 'pause' : 'menu'; renderSettings(); showOnly('settings'); }
// Los ajustes son de este dispositivo: se guardan en el navegador y no se suben a la nube.
let cfgSaveT = 0;
function cfgChanged() { renderSettings(); clearTimeout(cfgSaveT); cfgSaveT = setTimeout(saveLocal, 300); }
function setVolume(key, el) {
  S.cfg[key] = Math.max(0, Math.min(1, el.value / 100));
  Sound.setVolumes(S.cfg.sfxV, S.cfg.musV);
  cfgChanged();
}
$('cfgSfx').addEventListener('input', e => setVolume('sfxV', e.target));
$('cfgSfx').addEventListener('change', () => { if (state !== 'paused') { Sound.init(); Sound.play('coin'); } });
$('cfgMus').addEventListener('input', e => setVolume('musV', e.target));
document.querySelectorAll('.cfgBtn').forEach(b => b.addEventListener('click', () => { Sound.play('click'); openSettings(); }));
for (const [id, key] of [['cfgShake', 'shake'], ['cfgDmg', 'dmg']]) {
  $(id).addEventListener('click', () => { Sound.play('click'); S.cfg[key] = !S.cfg[key]; cfgChanged(); });
}
document.querySelectorAll('#cfgQ button').forEach(b => b.addEventListener('click', () => {
  Sound.play('click');
  S.cfg.q = b.dataset.q;
  DPR_MAX = { alta: 2, media: 1.5, baja: 1 }[S.cfg.q];
  resetGfx();
  if (G) G.particles.length = Math.min(G.particles.length, PART_CAP[S.cfg.q]);
  cfgChanged();
}));
$('cfgBack').addEventListener('click', () => {
  Sound.play('click');
  if (cfgReturn === 'pause') { renderBuild(); showOnly('pause'); } else openMenu();
});

function portrait(ch) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const pc = c.getContext('2d');
  pc.scale(4, 4);
  ctx = pc;
  // Los personajes altos se dibujan algo más pequeños y más abajo para que quepan enteros.
  // Escenario nocturno: un claro de luna detrás del personaje, como en la partida.
  const g = pc.createRadialGradient(13, 10, 2, 16, 16, 22);
  g.addColorStop(0, '#3a3270'); g.addColorStop(1, '#16122b');
  pc.fillStyle = g; rr(0, 0, 32, 32, 7); pc.fill();
  pc.fillStyle = 'rgba(244,236,216,.9)'; pc.beginPath(); pc.arc(26.5, 5.5, 1.7, 0, TAU); pc.fill();
  pc.fillStyle = '#2a2350'; pc.beginPath(); pc.ellipse(16, 28.5, 14, 4, 0, 0, TAU); pc.fill();
  if (ch.tall) { shadow(16, 20, 6.5); drawHero(16, 20, 6.5, ch, { x: 0.4, y: 0.6 }, 0, false); }
  else { shadow(16, 18.5, 8.8); drawHero(16, 18.5, 8.8, ch, { x: 0.4, y: 0.6 }, 0, false); }
  ctx = mainCtx;
  return c;
}

// Vista previa de un mapa: su suelo, su decorado y tres de sus monstruos, a la luz de la luna.
const previews = new Map();
function mapPreview(m) {
  let src = previews.get(m.id);
  if (!src) {
    src = document.createElement('canvas');
    const w = 240, h = 80, k = 2;
    src.width = w * k; src.height = h * k;
    const pc = src.getContext('2d');
    pc.scale(k, k);
    const saved = [ctx, camX, camY, CVW, CVH];
    ctx = pc; camX = 0; camY = 0; CVW = w; CVH = h;
    pc.fillStyle = m.bg; pc.fillRect(0, 0, w, h);
    pc.fillStyle = m.grid;
    for (let x = 24; x < w; x += 48) for (let y = 16; y < h; y += 48) { pc.fillRect(x - 3, y - 0.75, 6, 1.5); pc.fillRect(x - 0.75, y - 3, 1.5, 6); }
    [[30, 60, 0], [90, 20, 1], [200, 66, 2], [160, 16, 0], [222, 30, 1]].forEach(([x, y, d], i) => drawDecor(m.decor[d], x, y, hash(i, 7)));
    const mobs = [['slime', 70, 52, 12], ['espectro', 125, 46, 13], ['murcielago', 178, 34, 9]];
    for (const [type, x, y, r] of mobs) {
      const col = (m.colors && m.colors[type]) || '#ccc';
      drawEnemy({ type, x, y, r, color: col, wob: x * 0.1, flash: 0, frz: 0, elite: false, hp: 1, maxHp: 1 });
    }
    const g = pc.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, w * 0.6);
    g.addColorStop(0, 'rgba(10,8,26,0)'); g.addColorStop(1, 'rgba(10,8,26,.6)');
    pc.fillStyle = g; pc.fillRect(0, 0, w, h);
    pc.fillStyle = 'rgba(244,236,216,.9)'; pc.beginPath(); pc.arc(w - 20, 16, 7, 0, TAU); pc.fill();
    pc.fillStyle = m.bg; pc.beginPath(); pc.arc(w - 16, 13, 6, 0, TAU); pc.fill();
    [ctx, camX, camY, CVW, CVH] = saved;
    previews.set(m.id, src);
  }
  const c = document.createElement('canvas');
  c.className = 'preview'; c.width = src.width; c.height = src.height;
  c.getContext('2d').drawImage(src, 0, 0);
  return c;
}

// ---------- Mapa de islas (carrusel de capítulos al pulsar «Jugar») ----------
// Cada mapa es una isla flotante dibujada con sus colores, sus adornos y algunos de sus enemigos.
const islands = new Map();
const hexRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mixHex = (a, b, t) => { const A = hexRgb(a), B = hexRgb(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`; };
function islandArt(m) {
  let src = islands.get(m.id);
  if (src) return src;
  const w = 300, h = 270, k = 2;
  src = document.createElement('canvas');
  src.width = w * k; src.height = h * k;
  const pc = src.getContext('2d');
  pc.scale(k, k);
  const saved = [ctx, camX, camY, CVW, CVH];
  ctx = pc; camX = 0; camY = 0; CVW = w; CVH = h;
  let seed = 0;
  for (const ch of m.id) seed = seed * 31 + ch.charCodeAt(0) | 0;
  const rnd = i => hash(i, seed) / 4294967296;
  const cx = 150, cy = 108, rx = 124, ry = 50, th = 16;

  // Halo de luz bajo la isla
  const halo = pc.createRadialGradient(cx, cy + 40, 10, cx, cy + 40, 150);
  halo.addColorStop(0, mixHex(m.accent, '#ffffff', 0.25).replace('rgb', 'rgba').replace(')', ',.55)'));
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  pc.fillStyle = halo; pc.fillRect(0, 0, w, h);

  // Roca de debajo: un cono irregular con estratos y piedras colgando
  const pts = [];
  const n = 14;
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = cx - rx + t * rx * 2;
    const depth = Math.sin(t * Math.PI) ** 0.8 * 120 * (0.75 + rnd(i) * 0.4);
    pts.push([x, cy + th + depth]);
  }
  const rock = pc.createLinearGradient(0, cy, 0, cy + 150);
  rock.addColorStop(0, mixHex(m.accent, '#000000', 0.35));
  rock.addColorStop(0.5, mixHex(m.accent, m.bg, 0.75));
  rock.addColorStop(1, m.bg);
  pc.fillStyle = rock;
  pc.beginPath();
  pc.moveTo(cx - rx, cy);
  for (const [x, y] of pts) pc.lineTo(x, y);
  pc.lineTo(cx + rx, cy);
  pc.closePath(); pc.fill();
  // estratos
  pc.save(); pc.clip();
  pc.strokeStyle = 'rgba(0,0,0,.25)'; pc.lineWidth = 3;
  for (let j = 1; j <= 4; j++) {
    pc.beginPath();
    for (let x = cx - rx; x <= cx + rx; x += 12) {
      const y = cy + th + j * 22 + Math.sin(x * 0.05 + j * 2 + seed) * 5;
      if (x === cx - rx) pc.moveTo(x, y); else pc.lineTo(x, y);
    }
    pc.stroke();
  }
  pc.fillStyle = 'rgba(255,255,255,.06)';
  pc.fillRect(cx - rx, cy, rx * 0.7, 150);
  pc.restore();
  // piedras que cuelgan y rocas sueltas flotando
  pc.fillStyle = mixHex(m.accent, m.bg, 0.6);
  for (let i = 0; i < 3; i++) {
    const x = cx - 70 + i * 70 + (rnd(i + 20) - 0.5) * 30, y = cy + 70 + rnd(i + 30) * 50;
    pc.beginPath(); pc.moveTo(x - 6, y); pc.lineTo(x + 6, y); pc.lineTo(x + 1, y + 16 + rnd(i + 40) * 14); pc.closePath(); pc.fill();
  }
  for (let i = 0; i < 3; i++) {
    const side = i % 2 ? 1 : -1, x = cx + side * (rx + 8 + rnd(i + 50) * 14), y = cy + 30 + rnd(i + 60) * 70, s = 6 + rnd(i + 70) * 7;
    pc.fillStyle = mixHex(m.accent, '#000000', 0.3);
    pc.beginPath(); pc.moveTo(x - s, y); pc.lineTo(x + s, y - s * 0.3); pc.lineTo(x + s * 0.4, y + s * 1.2); pc.closePath(); pc.fill();
    pc.fillStyle = mixHex(m.accent, '#ffffff', 0.15);
    pc.beginPath(); pc.ellipse(x, y - 1, s, s * 0.35, 0, 0, TAU); pc.fill();
  }

  // Borde y superficie de la isla
  pc.fillStyle = mixHex(m.accent, '#000000', 0.2);
  pc.beginPath(); pc.ellipse(cx, cy + th / 2, rx, ry, 0, 0, Math.PI); pc.lineTo(cx - rx, cy); pc.ellipse(cx, cy, rx, ry, 0, Math.PI, 0, true); pc.closePath(); pc.fill();
  pc.beginPath(); pc.rect(cx - rx, cy, rx * 2, th / 2); pc.fill();
  const top = pc.createRadialGradient(cx - 30, cy - 20, 10, cx, cy, rx);
  top.addColorStop(0, mixHex(m.bg, m.accent, 0.55));
  top.addColorStop(1, mixHex(m.bg, m.accent, 0.25));
  pc.fillStyle = top;
  pc.beginPath(); pc.ellipse(cx, cy, rx, ry, 0, 0, TAU); pc.fill();
  pc.save();
  pc.beginPath(); pc.ellipse(cx, cy, rx - 2, ry - 2, 0, 0, TAU); pc.clip();
  pc.fillStyle = m.grid;
  for (let x = cx - rx + 14; x < cx + rx; x += 26) for (let y = cy - ry + 10; y < cy + ry; y += 22) {
    pc.fillRect(x - 3, y - 0.75, 6, 1.5); pc.fillRect(x - 0.75, y - 3, 1.5, 6);
  }
  pc.restore();
  pc.strokeStyle = mixHex(m.accent, '#ffffff', 0.45); pc.lineWidth = 2;
  pc.beginPath(); pc.ellipse(cx, cy, rx, ry, 0, Math.PI * 1.05, Math.PI * 1.95); pc.stroke();

  // Adornos del mapa (más grandes que en el juego) y enemigos encima
  const spots = [[-80, -12, 0], [-38, -30, 1], [10, -36, 2], [62, -24, 0], [92, 4, 1], [-96, 14, 2], [44, 26, 2], [-20, 30, 0]];
  const props = spots.map(([x, y, d], i) => ({ x: cx + x, y: cy + y, d, i })).sort((a, b) => a.y - b.y);
  for (const p of props) {
    pc.save(); pc.translate(p.x, p.y); pc.scale(1.6, 1.6);
    pc.globalAlpha = 1;
    drawDecor(m.decor[p.d], 0, 0, hash(p.i, 7));
    pc.restore();
  }
  // en los mapas los adornos son tenues: se repasan para que se vean sobre la isla
  pc.save(); pc.globalCompositeOperation = 'lighter'; pc.globalAlpha = 0.35;
  for (const p of props) { pc.save(); pc.translate(p.x, p.y); pc.scale(1.6, 1.6); drawDecor(m.decor[p.d], 0, 0, hash(p.i, 7)); pc.restore(); }
  pc.restore();
  const mobs = [['slime', cx - 50, cy + 6, 13], ['bruto', cx + 24, cy - 2, 16], ['murcielago', cx + 70, cy - 64, 10], ['espectro', cx - 92, cy - 50, 11]];
  for (const [type, x, y, r] of mobs) {
    const col = (m.colors && m.colors[type]) || '#ccc';
    pc.fillStyle = 'rgba(0,0,0,.28)';
    if (type !== 'murcielago' && type !== 'espectro') { pc.beginPath(); pc.ellipse(x, y + r * 0.9, r * 0.9, r * 0.3, 0, 0, TAU); pc.fill(); }
    drawEnemy({ type, x, y, r, color: col, wob: x * 0.1, flash: 0, frz: 0, elite: false, hp: 1, maxHp: 1 });
  }
  // emoji del mapa como estandarte
  pc.fillStyle = 'rgba(0,0,0,.3)'; pc.fillRect(cx - 2, cy - 74, 3, 50);
  pc.fillStyle = mixHex(m.accent, '#ffffff', 0.2);
  pc.beginPath(); pc.moveTo(cx + 1, cy - 74); pc.lineTo(cx + 34, cy - 66); pc.lineTo(cx + 1, cy - 56); pc.closePath(); pc.fill();
  pc.font = '13px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
  pc.textAlign = 'center'; pc.textBaseline = 'middle';
  pc.fillText(m.emoji, cx + 13, cy - 65);

  [ctx, camX, camY, CVW, CVH] = saved;
  islands.set(m.id, src);
  return src;
}

// Orden de los capítulos: de más fácil a más difícil (vida extra de los enemigos);
// los mapas de pesadilla (con daño extra) van al final, igual que en la lista de mapas.
const isNightmare = m => (m.dmg || 1) > 1;
function worldOrder() {
  return [...MAPS].sort((a, b) => isNightmare(a) - isNightmare(b) || a.hp - b.hp);
}
const W_STATE = { list: [], idx: 0, raf: 0, drag: null, moved: false };

function openWorlds() {
  refreshGold();
  sel.weekly = false;
  const list = W_STATE.list = worldOrder();
  const track = $('wTrack');
  track.innerHTML = '';
  list.forEach((m, i) => {
    const open = mapUnlocked(m);
    const sl = document.createElement('div');
    sl.className = 'wslide' + (isNightmare(m) ? ' nightmare' : '') + (open ? '' : ' locked') + (S.wins[m.id] ? ' won' : '');
    sl.dataset.i = i;
    const art = islandArt(m);
    const c = document.createElement('canvas');
    c.width = art.width; c.height = art.height;
    c.getContext('2d').drawImage(art, 0, 0);
    c.style.animationDelay = (-(i * 0.7) % 4).toFixed(2) + 's';
    sl.appendChild(c);
    sl.insertAdjacentHTML('beforeend',
      `<span class="wnum">${i + 1}</span>` +
      `<span class="wstars">${[0, 1, 2].map(k => ((S.stars || {})[m.id] || 0) >> k & 1 ? '<i class="on">★</i>' : '<i>★</i>').join('')}</span>` +
      '<span class="wgift">🎁</span>' +
      (open ? (S.wins[m.id] ? `<span class="wcrown">👑${(S.hwins || {})[m.id] ? '💀' : ''}</span>` : '') : '<span class="wlock">🔒</span>'));
    track.appendChild(sl);
  });
  $('wDots').innerHTML = list.map((m, i) => `<button class="wdot${mapUnlocked(m) ? '' : ' locked'}" data-i="${i}" aria-label="${esc(m.name)}"></button>`).join('');
  showOnly('worlds');
  const cur = Math.max(0, list.findIndex(m => m.id === S.map));
  W_STATE.idx = -1;
  track.style.scrollBehavior = 'auto';
  track.scrollLeft = slideLeft(cur);
  track.style.scrollBehavior = '';
  updateWorlds();
}
function slideLeft(i) {
  const sl = $('wTrack').children[i];
  if (!sl) return 0;
  return sl.offsetLeft + sl.offsetWidth / 2 - $('wTrack').clientWidth / 2;
}
function goWorld(i, smooth = true) {
  i = Math.max(0, Math.min(W_STATE.list.length - 1, i));
  $('wTrack').scrollTo({ left: slideLeft(i), behavior: smooth ? 'smooth' : 'instant' });
}
// Escala y transparencia de cada isla según lo cerca que esté del centro; datos de la isla central.
function updateWorlds() {
  W_STATE.raf = 0;
  const track = $('wTrack');
  const mid = track.scrollLeft + track.clientWidth / 2;
  let best = 0, bestD = Infinity;
  for (const sl of track.children) {
    const c = sl.offsetLeft + sl.offsetWidth / 2, d = (c - mid) / sl.offsetWidth;
    const a = Math.min(1, Math.abs(d));
    sl.style.transform = `scale(${(1 - a * 0.28).toFixed(3)}) translateY(${(a * 18).toFixed(1)}px)`;
    sl.style.opacity = (1 - Math.min(1.6, Math.abs(d)) * 0.4).toFixed(3);
    if (Math.abs(d) < bestD) { bestD = Math.abs(d); best = +sl.dataset.i; }
  }
  if (best !== W_STATE.idx) { W_STATE.idx = best; renderWorldInfo(); }
}
function renderWorldInfo() {
  const i = W_STATE.idx, m = W_STATE.list[i];
  if (!m) return;
  const open = mapUnlocked(m);
  [...$('wTrack').children].forEach((sl, j) => { sl.classList.toggle('cur', j === i); sl.classList.toggle('gift', !!starPending(W_STATE.list[j])); });
  $('wStarsTot').textContent = `⭐ ${totalStars()}/${MAPS.length * 3}`;
  $('wDaily').innerHTML = dailyHtml();
  [...$('wDots').children].forEach((d, j) => d.classList.toggle('on', j === i));
  $('wPrev').disabled = i === 0;
  $('wNext').disabled = i === W_STATE.list.length - 1;
  $('worlds').style.setProperty('--wacc', m.accent);
  $('worlds').style.setProperty('--wbg', m.bg);
  $('wName').textContent = `${m.emoji} ${m.name}`;
  const nm = isNightmare(m), pct = k => '+' + Math.round((k - 1) * 100) + '%';
  $('worlds').classList.toggle('nightmare', nm);
  $('wChap').textContent = nm ? `☠️ Pesadilla · Capítulo ${i + 1}` : `Capítulo ${i + 1}`;
  let bar = '';
  if (nm) {
    const sk = Math.max(1, Math.min(5, 1 + Math.round((m.hp - 3.2) / 4.8 * 4)));
    bar = `<span class="mdiff skulls" aria-label="Pesadilla ${sk} de 5">${'💀'.repeat(sk)}</span>`;
  } else {
    const lv = Math.max(1, Math.min(5, 1 + Math.round((m.hp - 1) / 1.5 * 4)));
    for (let k = 1; k <= 5; k++) bar += `<i class="${k <= lv ? 'f' + lv : ''}"></i>`;
    bar = `<span class="mdiff" aria-label="Dificultad ${lv} de 5">${bar}</span>`;
  }
  const best = S.best[m.id] || 0;
  $('wInfo').innerHTML = `<p class="wdesc">${esc(m.desc)}</p>` +
    `<div class="mstats">${bar}` +
    `<span class="mchip hp" title="Vida de los enemigos">❤ ${m.hp > 1 ? pct(m.hp) : 'Normal'}</span>` +
    (nm ? `<span class="mchip dm" title="Daño de los enemigos">⚔ ${pct(m.dmg)}</span>` : '') +
    (nm && (m.rate || 1) > 1 ? `<span class="mchip rt" title="Cantidad de enemigos">👾 ${pct(m.rate)}</span>` : '') +
    `<span class="mchip gd">🪙 ×${m.gold}</span></div>` +
    (open ? starRowsHtml(m) : '') +
    (open
      ? `<div class="wbest">${best ? `⏱ Mejor: <b>${fmtTime(best)}</b>${S.wins[m.id] ? ' · 👑 Superado' : ''}${(S.hwins || {})[m.id] ? ' · 💀' : ''}` : '✨ ¡Nuevo! Sin jugar'}</div>`
      : `<div class="wbest lockreq">🔒 Sobrevive <b>${fmtTime(m.unlock.time)}</b> en ${esc(mapById(m.unlock.map).name)}</div>`);
  const pb = $('wPlay');
  pb.classList.toggle('locked', !open);
  pb.textContent = open ? '⚔️ Jugar' : '🔒 Bloqueado';
}
function worldsScrolled() { if (!W_STATE.raf) W_STATE.raf = requestAnimationFrame(updateWorlds); }
// Elegir la isla central: se guarda el mapa y se pasa a elegir personaje.
function pickWorld() {
  const m = W_STATE.list[W_STATE.idx];
  if (!m) return;
  if (!mapUnlocked(m)) { bump($('wPlay')); return; }
  S.map = m.id; save();
  renderSelect(); showOnly('select');
}

function resetGfx() {
  sprites.clear(); sprK = 0;
  moonC = null; moonKey = '';
  PORTAL.sky = null; PORTAL.skyKey = '';
  previews.clear(); islands.clear();
  resize();
}

function bump(el) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); Sound.play('error'); }

// Rejilla de personajes para un jugador ('char' = J1, 'char2' = J2).
function renderCharGrid(boxId, slotKey) {
  const cbox = $(boxId);
  cbox.innerHTML = '';
  for (const ch of CHARS) {
    const owned = S.chars.includes(ch.id);
    const b = document.createElement('button');
    b.className = 'sel chsel' + (S[slotKey] === ch.id ? ' on' : '') + (owned ? '' : ' locked');
    const pf = document.createElement('div');
    pf.className = 'pframe';
    pf.appendChild(portrait(ch));
    if (!owned) pf.insertAdjacentHTML('beforeend', '<span class="plock">🔒</span>');
    b.appendChild(pf);
    b.insertAdjacentHTML('beforeend',
      `<div class="nm">${ch.name}</div><div class="tt">${ch.title}</div>` +
      `<div class="ds">${ch.desc}</div>` +
      (ch.ult ? `<div class="ult"><b>${ch.ult.icon} Ulti: ${ch.ult.name}</b><span>${ch.ult.desc}</span></div>` : '') +
      (owned ? '' : `<div class="cost${S.gold >= ch.cost ? ' can' : ' no'}">${S.gold >= ch.cost ? 'Desbloquear' : '🔒'} · 🪙 ${ch.cost}</div>`));
    b.addEventListener('click', () => {
      if (!owned) {
        if (S.gold < ch.cost) { bump(b); return; }
        S.gold -= ch.cost; S.chars.push(ch.id);
        Sound.play('buy');
      } else Sound.play('click');
      S[slotKey] = ch.id; save(); renderSelect();
    });
    cbox.appendChild(b);
  }
}

function renderSelect() {
  refreshGold();
  const mode = S.mode;
  document.querySelectorAll('#modeRow button').forEach(b => b.classList.toggle('on', b.dataset.m === mode));
  $('p1Title').textContent = mode === 'local' ? 'Jugador 1' : mode === 'online' ? 'Tu personaje' : 'Elige personaje';
  $('p1Title').classList.toggle('p1', mode === 'local');
  $('p2Wrap').classList.toggle('hidden', mode !== 'local');
  $('onlineBox').classList.toggle('hidden', mode !== 'online');
  $('startBtn').classList.toggle('hidden', mode === 'online');
  $('mapNote').classList.toggle('hidden', mode !== 'online');
  const hb = $('hardBtn');
  hb.classList.toggle('on', !!S.hard);
  hb.setAttribute('aria-pressed', !!S.hard);
  hb.innerHTML = `<span class="hk">💀</span><span class="ht"><b>Modo Hardcore</b><small>${S.hard ? 'ACTIVADO' : 'desactivado'}</small></span><span class="sw" aria-hidden="true"><i></i></span>`;
  $('hardInfo').innerHTML = (S.hard
    ? `Enemigos +${Math.round((HARDCORE.hp - 1) * 100)}% vida y +${Math.round((HARDCORE.dmg - 1) * 100)}% daño, más numerosos, jefes más duros y <b>sin Renacer</b>.`
    : 'Actívalo para un reto mucho más difícil.') +
    ` Recompensa: <b>oro ×${HARDCORE.gold}</b>, ${Math.round(RUN_CHESTS.hard.bossChance * 100)}% de 🎁 Cofre de Plata por jefe y <b>👑 Cofre Legendario</b> al ganar.` +
    (mode === 'online' ? ' En online lo decide quien crea la sala.' : '');
  const eb = $('endlessBtn');
  eb.classList.toggle('on', !!S.endless);
  eb.setAttribute('aria-pressed', !!S.endless);
  eb.innerHTML = `<span class="hk">♾️</span><span class="ht"><b>Modo Sin Fin</b><small>${S.endless ? 'ACTIVADO' : 'desactivado'}</small></span><span class="sw" aria-hidden="true"><i></i></span>`;
  $('endlessInfo').innerHTML = (S.endless
    ? 'Al derrotar al <b>Rey del Abismo</b> la partida sigue: un jefe cada 2 minutos y enemigos +15% más duros por minuto. La victoria ya cuenta; aguanta todo lo que puedas.'
    : 'Actívalo para seguir jugando después del Rey del Abismo.') +
    ((S.st || {}).endBest ? ` Tu récord: <b>${fmtTime(S.st.endBest)}</b>.` : '') +
    (mode === 'online' ? ' En online lo decide quien crea la sala.' : '');
  // Modo Jefes (no se juntan con Sin Fin) y reto semanal (sus reglas sustituyen a los modos).
  const rb = $('rushBtn'), wk = sel.weekly;
  rb.classList.toggle('on', !!S.bossRush);
  rb.setAttribute('aria-pressed', !!S.bossRush);
  rb.innerHTML = `<span class="hk">👹</span><span class="ht"><b>Modo Jefes</b><small>${S.bossRush ? 'ACTIVADO' : 'desactivado'}</small></span><span class="sw" aria-hidden="true"><i></i></span>`;
  $('rushInfo').innerHTML = (S.bossRush
    ? `Sin hordas: ${RUSH_BOSSES} jefes seguidos (la segunda vuelta, más dura). Empiezas con ${RUSH_START_LV} mejoras y ganas ${RUSH_LV_PER_BOSS} con cada jefe. Tiene su propia clasificación.`
    : 'Actívalo para enfrentarte solo a jefes, uno detrás de otro.') + (mode === 'online' ? ' En online lo decide quien crea la sala.' : '');
  if (S.bossRush && S.endless) { S.endless = false; }
  for (const id of ['hardBtn', 'endlessBtn', 'rushBtn']) $(id).closest('.hardRow').classList.toggle('hidden', wk);
  $('mapChip').classList.toggle('hidden', wk);
  $('weekBanner').classList.toggle('hidden', !wk);
  if (wk) {
    const w = weeklyInfo();
    $('weekBanner').innerHTML = `<b>🗓️ Reto semanal · ${w.map.emoji} ${esc(w.map.name)}</b><span>${w.rules.map(r => `${WEEK_RULES[r].icon} ${WEEK_RULES[r].name}`).join(' · ')}</span>`;
  }
  renderEqNote();
  renderCharGrid('chars', 'char');
  if (mode === 'local') renderCharGrid('chars2', 'char2');
  if (mode === 'online') {
    const ok = Cloud.configured && !!Cloud.user;
    $('onlineNeedLogin').classList.toggle('hidden', ok);
    $('onlineActions').classList.toggle('hidden', !ok);
    $('onlineMsg').textContent = '';
  }
  // El mapa ya se eligió en el carrusel de islas: aquí solo se muestra, con un botón para cambiarlo.
  const m = mapById(S.map), chap = worldOrder().indexOf(m) + 1;
  $('mapChip').innerHTML = `<span class="mcIsle"></span><span class="mcTxt"><small>Capítulo ${chap}</small><b>${m.emoji} ${esc(m.name)}</b></span><span class="mcChg">🗺️ Cambiar</span>`;
  const art = islandArt(m), c = document.createElement('canvas');
  c.width = art.width; c.height = art.height;
  c.getContext('2d').drawImage(art, 0, 0);
  $('mapChip').querySelector('.mcIsle').appendChild(c);
  $('mapChip').style.setProperty('--wacc', m.accent);
}

// ---------- Equipo y cofres ----------
let eqTab = 'inv', eqReturn = 'menu';
// Filtros del catálogo y de "Mis objetos" (se recuerdan mientras la página está abierta).
const eqFilter = { rarity: 'all', slot: 'all', own: 'all' };
function filterBar(catalog, shown, total) {
  const bar = document.createElement('div');
  bar.className = 'filters';
  const row = (label, key, opts) => {
    const r = document.createElement('div');
    r.className = 'frow';
    r.innerHTML = `<span class="flabel">${label}</span>`;
    for (const [val, text, color] of opts) {
      const b = document.createElement('button');
      b.className = 'chip' + (eqFilter[key] === val ? ' on' : '');
      if (color) b.style.setProperty('--rc', color);
      b.innerHTML = (color ? '<i class="dot"></i>' : '') + text;
      b.setAttribute('aria-pressed', eqFilter[key] === val);
      b.addEventListener('click', () => { eqFilter[key] = val; Sound.play('click'); renderEquip(); });
      r.appendChild(b);
    }
    bar.appendChild(r);
  };
  row('Rareza', 'rarity', [['all', 'Todas'], ...Object.entries(RARITY).map(([k, r]) => [k, r.name, r.color])]);
  row('Tipo', 'slot', [['all', 'Todos'], ...EQUIP_SLOTS.map(sl => [sl.id, `${sl.icon} ${sl.name}`])]);
  if (catalog) row('Colección', 'own', [['all', 'Todos'], ['have', '✔ Los tengo'], ['miss', '🔒 Me faltan']]);
  const n = document.createElement('p');
  n.className = 'fcount';
  n.textContent = shown === total ? `${total} objetos` : `Mostrando ${shown} de ${total} objetos`;
  bar.appendChild(n);
  return bar;
}
// Mejorar un objeto cuesta cada vez más (del nivel 4 al 5: ×2,8 del precio de su rareza).
const upCost = (it, lvl) => Math.round(RARITY[it.rarity].price * 0.4 * lvl ** 1.5 / 10) * 10;
function fmtStats(stats, lvl) {
  return Object.keys(stats).map(k => `${STAT_LABELS[k][1](itemValue(stats[k], lvl))} ${STAT_LABELS[k][0]}`).join(' · ');
}
function eqMsg(text, err) { $('eqMsg').textContent = text; $('eqMsg').classList.toggle('err', !!err); }

function renderEquip() {
  refreshGold();
  // Huecos equipados
  $('eqSlots').innerHTML = '';
  for (const sl of EQUIP_SLOTS) {
    const it = itemById(S.equip[sl.id]);
    const b = document.createElement('button');
    b.className = 'eqslot' + (it ? ' full' : '');
    if (it) b.style.borderColor = RARITY[it.rarity].color;
    b.title = it ? `Quitar ${it.name}` : sl.name;
    b.innerHTML = it
      ? `<span class="ic">${it.icon}</span><span class="lb">${sl.name}</span><span class="lv" style="color:${RARITY[it.rarity].color}">Nv. ${S.items[it.id]}</span>`
      : `<span class="ic empty">${sl.icon}</span><span class="lb">${sl.name}</span><span class="lv">—</span>`;
    b.addEventListener('click', () => {
      if (!it) { eqTab = 'inv'; renderEquip(); return; }
      delete S.equip[sl.id]; save(); Sound.play('click'); renderEquip();
    });
    $('eqSlots').appendChild(b);
  }
  // Resumen
  const g = gearStats(myGear());
  const total = Object.keys(g.st).map(k => `${STAT_LABELS[k][1](g.st[k])} ${STAT_LABELS[k][0]}`).join(' · ');
  $('eqSummary').innerHTML = (g.weapon ? `Ataque principal: <b>${WEAPONS[g.weapon].icon} ${WEAPONS[g.weapon].name}</b><br>` : `Sin arma equipada: ataque principal <b>${WEAPONS.basico.icon} ${WEAPONS.basico.name}</b> (el básico).<br>`) +
    (total ? `Bonificaciones: ${total}` : 'Sin bonificaciones de equipo.');
  document.querySelectorAll('#eqTabs button').forEach(b => b.classList.toggle('on', b.dataset.t === eqTab));
  // Aviso de cofres ganados sin abrir en la pestaña de cofres.
  const pend = Object.values(S.chests || {}).reduce((x, n) => x + n, 0);
  document.querySelector('#eqTabs button[data-t="chests"]').textContent = '🎰 Cofres' + (pend ? ` (${pend} 🎁)` : '');

  const box = $('eqList');
  box.innerHTML = '';
  if (eqTab === 'chests') { renderChests(box); return; }
  if (eqTab === 'pets') { renderPets(box); return; }
  if (eqTab === 'fuse') { renderFusion(box); return; }
  const order = it => EQUIP_SLOTS.findIndex(sl => sl.id === it.slot) * 10 + Object.keys(RARITY).indexOf(it.rarity);
  const catalog = eqTab === 'catalog';
  const base = ITEMS.filter(it => catalog || !!S.items[it.id]);
  const list = base.filter(it =>
    (eqFilter.rarity === 'all' || it.rarity === eqFilter.rarity) &&
    (eqFilter.slot === 'all' || it.slot === eqFilter.slot) &&
    (!catalog || eqFilter.own === 'all' || (eqFilter.own === 'have') === !!S.items[it.id])
  ).sort((a, b) => order(a) - order(b));
  if (catalog) {
    const owned = ITEMS.filter(it => S.items[it.id]).length;
    box.innerHTML = `<p class="sub" style="grid-column:1/-1">Todos los objetos del juego. Tienes <b>${owned}/${ITEMS.length}</b>. Los que no tienes salen en los 🎰 Cofres o como botín de los jefes.</p>`;
  }
  if (!base.length) {
    box.innerHTML = '<p class="sub">Aún no tienes objetos. Ábrelos en los 🎰 Cofres o derrota jefes para conseguir botín.</p>';
  } else {
    box.appendChild(filterBar(catalog, list.length, base.length));
    if (!list.length) {
      const p = document.createElement('p');
      p.className = 'sub'; p.style.gridColumn = '1 / -1';
      p.innerHTML = 'Ningún objeto cumple estos filtros. ';
      const b = document.createElement('button');
      b.textContent = 'Quitar filtros';
      b.addEventListener('click', () => { eqFilter.rarity = eqFilter.slot = eqFilter.own = 'all'; renderEquip(); });
      p.appendChild(b); box.appendChild(p);
    }
  }
  for (const it of list) {
    const rar = RARITY[it.rarity], lvl = S.items[it.id] || 0, slot = EQUIP_SLOTS.find(sl => sl.id === it.slot);
    const on = S.equip[it.slot] === it.id;
    const d = document.createElement('div');
    d.className = 'sel item' + (on ? ' equipped' : '');
    d.style.setProperty('--rc', rar.color);
    d.innerHTML =
      `<div class="ic" style="font-size:30px">${it.icon}</div><div class="nm">${it.name}</div>` +
      `<div class="rar"><span class="badge">${rar.name}</span> ${slot.name}${lvl ? ` · Nv. ${lvl}` : ''}</div>` +
      (it.ref ? `<div class="ref">🎮 ${it.ref}</div>` : '') +
      (it.weapon ? `<div class="wp">Ataque principal: ${WEAPONS[it.weapon].desc}</div>` : '') +
      `<div class="st">${fmtStats(it.stats, Math.max(1, lvl))}</div>`;
    if (catalog) {
      // Catálogo: solo información, también de lo que aún no tienes.
      const chests = 'Sale en ' + CHESTS.filter(c => c.rates[it.rarity] > 0).map(c => c.icon).join(' ');
      if (!lvl) d.classList.add('missing');
      d.insertAdjacentHTML('beforeend', lvl
        ? `<div class="own">✔ Lo tienes · Nv. ${lvl}${on ? ' · equipado' : ''}</div>`
        : `<div class="own no">🔒 ${chests}</div>`);
      box.appendChild(d);
      continue;
    }
    const btns = document.createElement('div');
    btns.className = 'btns';
    const mk = (text, cls, fn) => { const b = document.createElement('button'); b.textContent = text; if (cls) b.className = cls; b.addEventListener('click', fn); btns.appendChild(b); return b; };
    {
      mk(on ? 'Quitar' : 'Equipar', on ? '' : 'primary', () => {
        if (on) delete S.equip[it.slot]; else S.equip[it.slot] = it.id;
        save(); Sound.play('click'); eqMsg(''); renderEquip();
      });
      if (lvl < ITEM_MAX) {
        const cost = upCost(it, lvl);
        const b = mk(`⬆ 🪙 ${cost}`, '', () => {
          if (S.gold < cost) { bump(d); eqMsg('No tienes oro suficiente.', true); return; }
          S.gold -= cost; S.items[it.id] = lvl + 1; save(); Sound.play('buy');
          eqMsg(`✔ ${it.name} sube a nivel ${lvl + 1}: ${fmtStats(it.stats, lvl + 1)}`);
          renderEquip();
        });
        b.title = `Mejorar a nivel ${lvl + 1}: ${fmtStats(it.stats, lvl + 1)}`;
        if (S.gold < cost) b.style.opacity = '.6';
      } else mk('MÁX', '', () => {}).disabled = true;
    }
    d.appendChild(btns);
    box.appendChild(d);
  }
}
// Pestaña de cofres: los objetos solo se consiguen al azar, nunca comprándolos directamente.
function renderChests(box) {
  const owned = ITEMS.filter(it => S.items[it.id]).length;
  const col = document.createElement('div');
  col.className = 'collection';
  col.style.gridColumn = '1 / -1';
  col.innerHTML = `Colección: <b>${owned}/${ITEMS.length}</b> objetos` +
    `<div class="icons">${ITEMS.map(it => `<span class="${S.items[it.id] ? '' : 'no'}" style="border-color:${RARITY[it.rarity].color}" title="${it.name}">${it.icon}</span>`).join('')}</div>`;
  box.appendChild(col);
  for (const ch of CHESTS) {
    const d = document.createElement('div');
    d.className = 'sel chest';
    d.innerHTML = `<div class="cic">${ch.icon}</div><div class="nm">${ch.name}</div><div class="rates">` +
      Object.keys(ch.rates).filter(r => ch.rates[r] > 0).map(r => `<span style="color:${RARITY[r].color}">${RARITY[r].name} ${ch.rates[r]}%</span>`).join('') + '</div>';
    const own = (S.chests || {})[ch.id] || 0;
    if (own) {
      // Cofres ganados jugando: se abren gratis.
      const f = document.createElement('button');
      f.className = 'primary';
      f.textContent = `🎁 Abrir gratis (tienes ${own})`;
      f.addEventListener('click', () => openChestRoulette(ch, d, true));
      d.appendChild(f);
    }
    if (ch.hardOnly) {
      if (!own) d.insertAdjacentHTML('beforeend', '<div class="cost no">🔒 Se gana al completar una partida en 💀 Hardcore</div>');
    } else {
      const b = document.createElement('button');
      if (!own) b.className = 'primary';
      b.textContent = `Abrir · 🪙 ${ch.price}`;
      if (S.gold < ch.price) b.style.opacity = '.6';
      b.addEventListener('click', () => openChestRoulette(ch, d));
      d.appendChild(b);
    }
    box.appendChild(d);
  }
  const note = document.createElement('p');
  note.className = 'sub';
  note.style.gridColumn = '1 / -1';
  note.textContent = 'Si te toca un objeto que ya tienes, sube de nivel. Si ya estaba al máximo, recibes oro a cambio.';
  box.appendChild(note);
}

function rollRarity(rates) {
  const keys = Object.keys(rates).filter(k => rates[k] > 0);
  let r = Math.random() * keys.reduce((a, k) => a + rates[k], 0);
  for (const k of keys) { r -= rates[k]; if (r <= 0) return k; }
  return keys[keys.length - 1];
}
function rollItem(rates) {
  const rar = rollRarity(rates);
  return pick(ITEMS.filter(it => it.rarity === rar));
}
// Añade el objeto: nuevo (y se equipa si el hueco estaba libre), sube de nivel o, si ya está al máximo, da oro.
function grantItem(it) {
  S.st = S.st || {};
  S.st.chests = (S.st.chests || 0) + 1;
  const had = S.items[it.id] || 0;
  if (had >= ITEM_MAX) {
    const gold = Math.round(RARITY[it.rarity].price * 0.15 / 10) * 10;
    S.gold += gold;
    return { kind: 'gold', gold };
  }
  S.items[it.id] = had + 1;
  let equipped = false;
  if (!had && !S.equip[it.slot]) { S.equip[it.slot] = it.id; equipped = true; }
  return { kind: had ? 'up' : 'new', lvl: had + 1, equipped };
}

// ---------- Ruleta ----------
const ROU_CELL = 98, ROU_N = 42, ROU_WIN = 36;
let rou = null;
function openChestRoulette(ch, card, free) {
  if (rou && !rou.done) return;
  S.chests = S.chests || {};
  if (free && !S.chests[ch.id]) { bump(card); eqMsg('No te quedan cofres de este tipo.', true); return; }
  if (!free && (ch.hardOnly || S.gold < ch.price)) { bump(card); eqMsg('No tienes oro suficiente para este cofre.', true); return; }
  Sound.init();
  // El resultado se decide y se guarda antes de la animación: cerrar a medias no pierde nada.
  if (free) { if (--S.chests[ch.id] <= 0) delete S.chests[ch.id]; } else S.gold -= ch.price;
  const it = rollItem(ch.rates), res = grantItem(it);
  save();
  refreshGold();
  rou = { ch, it, res, done: false, free };
  hideLootPop();
  $('rouTitle').textContent = `${ch.icon} ${ch.name}`;
  $('rouResult').innerHTML = '';
  $('rouAgain').disabled = true;
  $('rouAgain').textContent = rouAgainLabel(ch);
  const strip = $('rouStrip');
  strip.innerHTML = '';
  for (let i = 0; i < ROU_N; i++) {
    const c = i === ROU_WIN ? it : rollItem(ch.rates);
    const el = document.createElement('div');
    el.className = 'rou-cell';
    el.style.borderColor = RARITY[c.rarity].color;
    el.style.boxShadow = `inset 0 0 18px ${RARITY[c.rarity].color}33`;
    el.innerHTML = `<span class="i">${c.icon}</span><span class="n">${c.name}</span>`;
    strip.appendChild(el);
  }
  showOnly('roulette');
  strip.style.transition = 'none';
  strip.style.transform = 'translateX(0px)';
  void strip.offsetWidth;
  const w = $('rouWin').clientWidth;
  rou.target = w / 2 - (ROU_WIN * ROU_CELL + ROU_CELL / 2) + rand(-32, 32);
  strip.style.transition = 'transform 4.2s cubic-bezier(.1,.72,.12,1)';
  strip.style.transform = `translateX(${rou.target}px)`;
  // Un "tic" cada vez que una casilla pasa por la flecha.
  let lastCell = -1;
  const tick = () => {
    if (!rou || rou.done) return;
    const x = new DOMMatrixReadOnly(getComputedStyle(strip).transform).m41;
    const cell = Math.floor((w / 2 - x) / ROU_CELL);
    if (cell !== lastCell) { lastCell = cell; Sound.play('tick', 0.02); }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  rou.timer = setTimeout(revealRoulette, 4300);
  strip.addEventListener('transitionend', revealRoulette, { once: true });
}

// Popup grande con el objeto que ha tocado: rareza, qué ha pasado y botón para equiparlo.
function showLootPop(it, res, status) {
  const rar = RARITY[it.rarity], pop = $('rouPop'), card = $('rouPopCard');
  const lvl = Math.max(1, S.items[it.id] || 1), slot = EQUIP_SLOTS.find(sl => sl.id === it.slot);
  const cur = itemById(S.equip[it.slot]), canEquip = res.kind !== 'gold' && S.equip[it.slot] !== it.id;
  pop.className = 'loot-pop r-' + it.rarity;
  pop.style.setProperty('--rc', rar.color);
  card.innerHTML =
    `<div class="lp-rar">${rar.name}</div>` +
    `<div class="lp-ic">${it.icon}</div>` +
    `<div class="lp-nm">${it.name}</div>` +
    `<div class="lp-st">${res.kind === 'new' ? '✨ ' : res.kind === 'up' ? '⬆️ ' : '🪙 '}${status}</div>` +
    `<div class="lp-info">${slot.icon} ${slot.name} · Nv. ${lvl}` + (it.ref ? ` · 🎮 ${it.ref}` : '') + '</div>' +
    `<div class="lp-stats">${fmtStats(it.stats, lvl)}</div>` +
    (it.weapon ? `<div class="lp-info">Ataque principal: ${WEAPONS[it.weapon].desc}</div>` : '') +
    (canEquip && cur ? `<div class="lp-info">Llevas puesto: ${cur.icon} ${cur.name} (Nv. ${S.items[cur.id]})</div>` : '') +
    '<div class="actions"></div>';
  const acts = card.querySelector('.actions');
  const btn = (txt, cls, fn) => {
    const b = document.createElement('button');
    b.textContent = txt; if (cls) b.className = cls;
    b.addEventListener('click', () => { Sound.play('click'); fn(); });
    acts.appendChild(b);
  };
  if (canEquip) btn('Equipar', '', () => { S.equip[it.slot] = it.id; save(); hideLootPop(); });
  btn('¡Genial!', 'primary', hideLootPop);
}
function hideLootPop() { $('rouPop').classList.add('hidden'); }
$('rouPop').addEventListener('click', e => { if (e.target === $('rouPop')) hideLootPop(); });

// «Abrir otro»: gratis mientras queden cofres ganados de ese tipo; si no, con oro.
const rouAgainLabel = ch => {
  const left = (S.chests || {})[ch.id] || 0;
  return left ? `🎁 Abrir otro gratis (quedan ${left})` : ch.hardOnly ? 'No te quedan más' : `Abrir otro · 🪙 ${ch.price}`;
};
function revealRoulette() {
  if (!rou || rou.done) return;
  rou.done = true;
  clearTimeout(rou.timer);
  const strip = $('rouStrip');
  strip.style.transition = 'none';
  strip.style.transform = `translateX(${rou.target}px)`;
  const { it, res, ch } = rou, rar = RARITY[it.rarity];
  const cells = strip.children;
  if (cells[ROU_WIN]) { cells[ROU_WIN].style.transform = 'scale(1.08)'; cells[ROU_WIN].style.boxShadow = `0 0 24px ${rar.color}`; }
  const status = res.kind === 'new' ? `¡NUEVO!${res.equipped ? ' Te lo has equipado.' : ''}`
    : res.kind === 'up' ? `Ya lo tenías: sube a nivel ${res.lvl}`
    : `Ya estaba al máximo: recibes 🪙 ${res.gold}`;
  $('rouResult').innerHTML = `<div class="big">${it.icon}</div><div class="rn" style="color:${rar.color}">${it.name}</div>` +
    `<div class="rs"><b style="color:${rar.color}">${rar.name}</b> · ${status}</div>` +
    (it.ref ? `<div class="rs ref">🎮 ${it.ref}</div>` : '') +
    `<div class="rs">${fmtStats(it.stats, Math.max(1, S.items[it.id] || 1))}${it.weapon ? `<br>Ataque principal: ${WEAPONS[it.weapon].desc}` : ''}</div>`;
  Sound.play(it.rarity === 'legendario' || it.rarity === 'epico' ? 'evolve' : 'chest');
  showLootPop(it, res, status);
  const left = (S.chests || {})[ch.id] || 0;
  $('rouAgain').textContent = rouAgainLabel(ch);
  $('rouAgain').disabled = !left && !!ch.hardOnly;
  $('rouAgain').style.opacity = left || S.gold >= ch.price ? '' : '.6';
  refreshGold();
}

function openEquip(from) { eqReturn = from; eqMsg(''); renderEquip(); showOnly('equip'); }

function renderEqNote() {
  const g = gearStats(myGear());
  const extra = S.mode === 'local' ? ' (lo lleva J1)' : '';
  $('eqNote').innerHTML = (g.weapon
    ? `🎒 Ataque principal${extra}: <b>${WEAPONS[g.weapon].icon} ${WEAPONS[g.weapon].name}</b>.`
    : `🎒 Ataque principal: <b>${WEAPONS.basico.icon} ${WEAPONS.basico.name}</b> (el básico). Consigue armas en los cofres.`) + ' <button id="eqNoteBtn">Cambiar equipo</button>';
  $('eqNoteBtn').addEventListener('click', () => { Sound.play('click'); openEquip('select'); });
}

function renderShop() {
  refreshGold();
  const box = $('shopGrid');
  box.innerHTML = '';
  for (const it of SHOP) {
    const l = upLvl(it.id), maxed = l >= it.max, cost = shopCost(it);
    const d = document.createElement('div');
    d.className = `sel shopitem${maxed ? ' maxed' : ''}`;
    let pips = '';
    for (let i = 0; i < it.max; i++) pips += `<span class="pip${i < l ? ' full' : ''}"></span>`;
    d.innerHTML = `<span class="slv">${maxed ? 'MÁX' : `Nv. ${l}/${it.max}`}</span><div class="ic"><span>${it.icon}</span></div><div class="nm">${it.name}</div><div class="ds">${it.desc}</div><div class="pips">${pips}</div>`;
    const b = document.createElement('button');
    b.textContent = maxed ? 'MÁX' : `🪙 ${cost}`;
    b.disabled = maxed;
    b.className = maxed ? 'maxbtn' : S.gold < cost ? 'poor' : 'buy';
    b.addEventListener('click', () => {
      if (maxed) return;
      if (S.gold < cost) { bump(d); return; }
      S.gold -= cost; S.up[it.id] = l + 1; save();
      Sound.play('buy');
      renderShop();
    });
    d.appendChild(b);
    box.appendChild(d);
  }
}

function updateBest() {
  const b = S.best[S.map] || 0;
  $('bestTime').textContent = b > 0 ? `Mejor tiempo en ${mapById(S.map).name}: ${fmtTime(b)}` : '';
}

// Ventana con el aviso de compensación o de reajuste de precios. Se queda hasta pulsar «Entendido».
function showComp(c) {
  if (!c || typeof c !== 'object') return;
  const e = c.eco, legacy = (+c.gold || 0) - (e ? +e.gold || 0 : 0);
  const names = x => (Array.isArray(x) ? x : []).map(esc).join(', ');
  let h = '';
  if (legacy > 0) h += `<div class="ntItem"><span class="ntIc">🎁</span><div><b>Compensación</b><p>Has recibido <b>🪙 ${legacy}</b> por lo que se retiró del juego (${names(c.names)}).</p></div></div>`;
  if (e) {
    h += `<div class="ntItem"><span class="ntIc">⚖️</span><div><b>Nuevos precios</b><p>La tienda, las mejoras de objetos, los personajes y los cofres cuestan más, y los mapas difíciles dan menos oro. ` +
      (e.generic
        ? 'Tus mejoras ya se ajustaron a lo que pagaste, con los precios de ahora, y el oro que sobraba se te devolvió.'
        : 'Tus mejoras se han ajustado a lo que pagaste, con los precios de ahora' +
          (e.gold > 0 ? `, y te devolvemos <b>🪙 ${e.gold}</b> que sobraban.` : '.')) +
      '</p>' + (Array.isArray(e.names) && e.names.length ? `<ul class="ntList">${e.names.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : '') + '</div></div>';
  }
  if (!h) return;
  try { localStorage.setItem(NOTICE_KEY, JSON.stringify(c)); } catch (err) { /* nada */ }
  $('noticeBody').innerHTML = h;
  $('notice').classList.remove('hidden');
  refreshGold();
}
function closeNotice() {
  $('notice').classList.add('hidden');
  try { localStorage.removeItem(NOTICE_KEY); } catch (err) { /* nada */ }
}

function openMenu() { refreshGold(); syncToggles(); updateBest(); renderAccount(); updateQuestsBadge(); showOnly('menu'); pullCloud(false); maybeCalendar(); }

// ---------- Pantalla de cuenta ----------
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function setMsg(text, err) { const m = $('accMsg'); m.textContent = text; m.classList.toggle('err', !!err); }
const exportCode = () => 'HN1.' + btoa(unescape(encodeURIComponent(JSON.stringify(S))));
function parseCode(str) {
  const c = str.trim().replace(/\s+/g, '');
  if (!c.startsWith('HN1.')) throw new Error('código no válido');
  return sanitize(JSON.parse(decodeURIComponent(escape(atob(c.slice(4))))));
}

function renderAccount() {
  const st = $('accStatus'), badge = $('accBadge'), chip = $('accChipTxt');
  chip.textContent = Cloud.user ? (cloudErr ? '⚠ ' : '☁️ ') + Cloud.user.name : Cloud.configured ? '👤 Iniciar sesión' : '👤 Cuenta';
  $('accountBtn').classList.toggle('in', !!Cloud.user);
  $('accLogin').classList.toggle('hidden', !(Cloud.configured && Cloud.ready && !Cloud.user));
  $('accUser').classList.toggle('hidden', !Cloud.user);
  if (!Cloud.configured) {
    st.textContent = 'El inicio de sesión todavía no está configurado en este juego. Mientras tanto, puedes usar la copia de seguridad de abajo.';
    badge.textContent = '';
  } else if (!Cloud.ready) {
    st.textContent = 'Conectando…';
    badge.textContent = '';
  } else if (Cloud.user) {
    const u = Cloud.user;
    st.innerHTML = `Conectado como <b>${esc(u.name)}</b>` + (u.email && u.email !== u.name ? `<br><small>${esc(u.email)}</small>` : '') +
      '<br>Tu progreso se guarda en la nube automáticamente.';
    badge.textContent = cloudErr ? '⚠ Sin sincronizar con la nube' : '☁️ Progreso guardado en la nube';
  } else {
    st.textContent = 'Inicia sesión para guardar tu progreso en la nube y seguir jugando desde cualquier dispositivo.';
    badge.textContent = 'Sin sesión: el progreso solo se guarda en este dispositivo';
  }
  if (Cloud.error) { setMsg(Cloud.error, true); Cloud.error = ''; }
  $('saveCode').value = exportCode();
}

async function authAction(fn, okText) {
  setMsg('Conectando…');
  try { await fn(); setMsg(okText || ''); }
  catch (e) { setMsg(Cloud.message ? Cloud.message(e) : String(e), true); Sound.play('error'); }
}
$('googleBtn').addEventListener('click', () => authAction(() => Cloud.loginGoogle()));
$('emailForm').addEventListener('submit', e => {
  e.preventDefault();
  authAction(() => Cloud.loginEmail($('accEmail').value.trim(), $('accPass').value));
});
$('registerBtn').addEventListener('click', () => {
  if (!$('emailForm').reportValidity()) return;
  authAction(() => Cloud.register($('accEmail').value.trim(), $('accPass').value));
});
$('syncBtn').addEventListener('click', async () => {
  setMsg('Sincronizando…');
  await pullCloud(true);
  setMsg(cloudErr || '✔ Progreso sincronizado', !!cloudErr);
});
$('logoutBtn').addEventListener('click', () => authAction(async () => {
  clearTimeout(cloudTimer);
  // Sube el progreso antes de salir; si falla, no se cierra la sesión para no perder nada.
  if (!(await pushCloud())) throw new Error(cloudErr);
  await Cloud.logout();
  // Este dispositivo vuelve a empezar: el progreso queda guardado en la cuenta.
  const prefs = { sfx: S.sfx, music: S.music };
  replaceSave(Object.assign(defaultSave(), prefs));
  saveLocal();
  refreshGold(); updateBest(); renderAccount();
}, 'Sesión cerrada. Tu progreso sigue guardado en tu cuenta.'));
$('copyCode').addEventListener('click', () => {
  const ta = $('saveCode');
  ta.value = exportCode();
  const done = () => setMsg('✔ Código copiado');
  if (navigator.clipboard) navigator.clipboard.writeText(ta.value).then(done, () => { ta.select(); document.execCommand('copy'); done(); });
  else { ta.select(); document.execCommand('copy'); done(); }
});
$('importBtn').addEventListener('click', () => {
  try {
    const imp = parseCode($('importCode').value);
    if (imp.compNote) { showComp(imp.compNote); delete imp.compNote; }
    replaceSave(mergeSaves(S, imp));
    save();
    $('importCode').value = '';
    refreshGold(); updateBest(); renderAccount();
    Sound.play('buy');
    setMsg('✔ Progreso cargado y combinado con el actual');
  } catch (e) {
    Sound.play('error');
    setMsg('El código no es válido. Cópialo completo, empieza por «HN1.».', true);
  }
});
addEventListener('cloud', renderAccount);
addEventListener('cloud-login', async () => {
  await pullCloud(true);
  setMsg(cloudErr || '✔ Sesión iniciada. Progreso sincronizado.', !!cloudErr);
});
