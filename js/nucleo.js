'use strict';
/*
 * Horda Nocturna — un juego original de supervivencia contra hordas.
 * HTML5 Canvas + JavaScript puro, sin dependencias.
 *
 * Núcleo: datos, pantalla adaptable, utilidades, guardado (local y en la nube) y progreso guardado.
 * El juego está repartido en varios scripts clásicos (js/*.js) que comparten el ámbito
 * global y se cargan en orden desde index.html; este es el primero.
 */

const { WEAPONS, MAIN_WEAPONS, PASSIVES, ETYPES, SPAWNS, BOSSES, CHARS, MAPS, SHOP, RARITY, EQUIP_SLOTS, ITEMS, STAT_LABELS, ITEM_MAX, CHESTS, PETS, PET_MAX, HARDCORE, RUN_CHESTS, ACHIEVEMENTS, MISSIONS, BESTIARY } = window.HN_DATA;
// Las armas principales se tratan como armas (suben de nivel en partida), pero no salen como armas nuevas ni evolucionan.
for (const k in MAIN_WEAPONS) WEAPONS[k] = Object.assign({ main: true }, MAIN_WEAPONS[k]);
const itemById = id => ITEMS.find(it => it.id === id);
const TAU = Math.PI * 2;
const canvas = document.getElementById('game');
const mainCtx = canvas.getContext('2d');
let ctx = mainCtx;

// ---------- Pantalla adaptable ----------
let W = 0, H = 0;      // tamaño de la pantalla en píxeles CSS
let ZOOM = 1;          // escala del mundo
let VW = 0, VH = 0;    // tamaño visible del mundo
let JR = 50;           // radio del joystick
let DPR_MAX = 2;       // resolución máxima según la calidad gráfica elegida
const SAFE = { t: 0, r: 0, b: 0, l: 0 };

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, DPR_MAX);
  W = window.innerWidth; H = window.innerHeight;
  canvas.width = Math.floor(W * dpr); canvas.height = Math.floor(H * dpr);
  canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
  mainCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  // Escala el mundo según el área de pantalla para que en móvil y escritorio se vea una zona parecida.
  ZOOM = Math.max(0.72, Math.min(1.35, Math.sqrt(W * H) / 900));
  VW = W / ZOOM; VH = H / ZOOM;
  JR = Math.max(40, Math.min(60, Math.min(W, H) * 0.12));
  const cs = getComputedStyle(document.getElementById('safeProbe'));
  SAFE.t = parseFloat(cs.paddingTop) || 0; SAFE.r = parseFloat(cs.paddingRight) || 0;
  SAFE.b = parseFloat(cs.paddingBottom) || 0; SAFE.l = parseFloat(cs.paddingLeft) || 0;
}
addEventListener('resize', resize);
addEventListener('orientationchange', () => setTimeout(resize, 150));
resize();

// ---------- Utilidades ----------
const $ = id => document.getElementById(id);
const rand = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const dist2 = (ax, ay, bx, by) => { const dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; };
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const fmtTime = t => { const s = Math.floor(t); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
function compact(a) { let j = 0; for (let i = 0; i < a.length; i++) if (!a[i].dead) a[j++] = a[i]; a.length = j; }
function hash(x, y) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}
const isTouch = window.matchMedia && matchMedia('(pointer: coarse)').matches;

// ---------- Guardado ----------
const SAVE_KEY = 'hn_save_v1';
// Compensación única por lo que se retiró del juego: personajes antiguos (su precio) y
// armas antiguas de la ruleta (su valor según la rareza más lo invertido en mejorarlas).
const LEGACY_CHARS = { bruno: ['Bruno', 250], kira: ['Kira', 400], vulcan: ['Vulcan', 600], nova: ['Nova', 900] };
const LEGACY_ITEMS = {
  varita: ['Varita Arcana', 'comun'], cuchillas: ['Cuchillas Gemelas', 'raro'], disco_bronce: ['Disco de Bronce', 'raro'],
  brasero: ['Brasero de Mano', 'raro'], cetro: ['Cetro de Tormenta', 'epico'], filo_eclipse: ['Filo del Eclipse', 'legendario'],
};
// Precios de cuando se compraron esos objetos (no los actuales), para devolver lo mismo que costaron.
const LEGACY_PRICE = { comun: 150, raro: 400, epico: 900, legendario: 2000 };
function legacyRefund(o) {
  let gold = 0;
  const names = [];
  const chars = Array.isArray(o.chars) ? o.chars : [];
  for (const id in LEGACY_CHARS) if (chars.includes(id)) { gold += LEGACY_CHARS[id][1]; names.push(LEGACY_CHARS[id][0]); }
  for (const id in LEGACY_ITEMS) {
    const lvl = Math.min(ITEM_MAX, Math.floor(+(o.items && o.items[id]) || 0));
    if (lvl <= 0) continue;
    const price = LEGACY_PRICE[LEGACY_ITEMS[id][1]];
    let v = price;
    for (let k = 1; k < lvl; k++) v += Math.round(price * 0.4 * k);
    gold += v;
    names.push(LEGACY_ITEMS[id][0] + (lvl > 1 ? ` Nv. ${lvl}` : ''));
  }
  return { gold, names };
}

// Reajuste único al cambiar los precios (diciembre de 2026): lo gastado en la tienda y en mejorar
// objetos con los precios antiguos se vuelve a «comprar» con los nuevos. Se dejan los niveles que
// alcanzan con ese oro y lo que sobra se devuelve. Los personajes comprados se conservan.
const OLD_SHOP_COST = { poder: 60, vida: 50, armadura: 120, agilidad: 50, recarga: 80, magnetismo: 40, sabiduria: 70, codicia: 60, vision: 400, renacer: 500 };
const newShopCost = (it, l) => Math.round(it.cost * 1.8 ** l / 10) * 10;
const newUpCost = (it, l) => Math.round(RARITY[it.rarity].price * 0.4 * l ** 1.5 / 10) * 10;
// Con `spent` de oro, desde el nivel `from`: hasta qué nivel llega (sin pasar de `max`) y cuánto sobra.
function rebuy(spent, from, max, cost) {
  let l = from;
  while (l < max && cost(l) <= spent) { spent -= cost(l); l++; }
  return { l, left: spent };
}
function econRebalance(d) {
  let gold = 0;
  const names = [];
  for (const it of SHOP) {
    const lvl = d.up[it.id] || 0;
    if (!lvl) continue;
    let spent = 0;
    for (let l = 0; l < lvl; l++) spent += Math.round(OLD_SHOP_COST[it.id] * (1 + l * 0.75));
    const r = rebuy(spent, 0, it.max, l => newShopCost(it, l));
    gold += r.left;
    if (r.l) d.up[it.id] = r.l; else delete d.up[it.id];
    if (r.l !== lvl) names.push(`${it.icon} ${it.name} ${lvl}→${r.l}`);
  }
  for (const it of ITEMS) {
    const lvl = d.items[it.id] || 0;
    if (lvl <= 1) continue;
    const price = LEGACY_PRICE[it.rarity];
    let spent = 0;
    for (let k = 1; k < lvl; k++) spent += Math.round(price * 0.4 * k);
    const r = rebuy(spent, 1, ITEM_MAX, l => newUpCost(it, l));
    gold += r.left;
    d.items[it.id] = r.l;
    if (r.l !== lvl) names.push(`${it.icon} ${it.name} Nv. ${lvl}→${r.l}`);
  }
  return { gold, names };
}

// ---------- Progreso: estadísticas de por vida, bestiario, logros y misiones ----------
// Contadores que se suman partida a partida y récords (se guarda el mejor).
// `cw_<personaje>`: victorias con ese personaje; `chests`: cofres abiertos en la ruleta.
const ST_KEYS = ['runs', 'wins', 'kills', 'boss', 'evos', 'gold', 'time', 'lvl', 'noHit', 'evoRun', 'endBest', 'coopWins', 'mis', 'chests',
  ...CHARS.map(c => 'cw_' + c.id)];
function sanitizeCounts(o, keys) {
  const out = {};
  for (const k of keys) { const v = Math.floor(+(o && o[k]) || 0); if (v > 0) out[k] = Math.min(1e12, v); }
  return out;
}
function maxCounts(a, b, keys) {
  const out = {};
  for (const k of keys) { const v = Math.max((a || {})[k] || 0, (b || {})[k] || 0); if (v) out[k] = v; }
  return out;
}
function sanitizeAch(o) {
  const out = {};
  for (const a of ACHIEVEMENTS) if (o && o[a.id]) out[a.id] = 1;
  return out;
}
// Una tanda de misiones ({ k: fecha, l: [3 misiones] }). La meta y la recompensa salen siempre
// de MISSIONS (data.js), nunca del guardado, para que no se puedan inventar.
function sanitizeMis(x, kind) {
  if (!x || typeof x !== 'object' || typeof x.k !== 'string' || !Array.isArray(x.l)) return null;
  const l = x.l.slice(0, 3).map(m => {
    const T = m && MISSIONS[kind].find(t => t.t === m.t), i = T ? T.ns.indexOf(+m.n) : -1;
    if (i < 0) return null;
    const o = { t: T.t, n: T.ns[i], r: T.rw[i], p: Math.max(0, Math.min(T.ns[i], Math.floor(+m.p) || 0)), c: m.c === true };
    if (T.t === 'map') { if (!MAPS.some(mp => mp.id === m.m)) return null; o.m = m.m; }
    return o;
  });
  return l.length && !l.includes(null) ? { k: x.k.slice(0, 12), l } : null;
}
// Misma tanda en los dos guardados: se suma lo mejor de cada uno. Si no, se queda la más nueva.
function mergeMis(a, b) {
  if (!a || !b) return a || b || null;
  if (a.k !== b.k) return a.k > b.k ? a : b;
  const sig = x => x.l.map(m => m.t + m.n + (m.m || '')).join();
  if (sig(a) !== sig(b)) {
    const score = x => x.l.reduce((s, m) => s + m.p / m.n + (m.c ? 1 : 0), 0);
    return score(b) > score(a) ? b : a;
  }
  return { k: a.k, l: a.l.map((m, i) => Object.assign({}, m, { p: Math.max(m.p, b.l[i].p), c: m.c || b.l[i].c })) };
}

// Ajustes de este dispositivo: volúmenes (0 a 1), vibración de pantalla, calidad gráfica y números de daño.
const QUALITY = ['alta', 'media', 'baja'];
const defaultCfg = () => ({ sfxV: 1, musV: 1, shake: true, q: 'alta', dmg: true });
function sanitizeCfg(c) {
  const d = defaultCfg();
  if (!c || typeof c !== 'object') return d;
  const vol = v => (Number.isFinite(+v) ? Math.max(0, Math.min(1, +v)) : 1);
  d.sfxV = vol(c.sfxV); d.musV = vol(c.musV);
  d.shake = c.shake !== false; d.dmg = c.dmg !== false;
  if (QUALITY.includes(c.q)) d.q = c.q;
  return d;
}
const defaultSave = () => ({ gold: 0, up: {}, chars: ['marc'], char: 'marc', map: 'bosque', best: {}, wins: {}, sfx: true, music: true, t: 0, mode: 'solo', char2: 'marc', items: {}, equip: {}, comp1: true, eco2: true, ecoSeen: true, hard: false, endless: false, chests: {}, hwins: {}, cfg: defaultCfg(),
  st: {}, bk: {}, ach: {}, mis: { day: null, week: null },
  stars: {}, starRw: {}, login: { d: '', n: 0 }, daily: { d: '', n: 0 }, bossRush: false, wk: null, pets: {}, pet: '', fused: {} });
function loadSave() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { /* sin almacenamiento */ }
  const d = defaultSave();
  if (s && typeof s === 'object') {
    try {
      const v = sanitize(s);
      // Guardados de versiones anteriores sin fecha: más recientes que uno vacío, más antiguos que cualquier otro.
      if (!v.t && (v.gold || v.chars.length > 1 || Object.keys(v.up).length || Object.keys(v.best).length)) v.t = 1;
      return v;
    } catch (e) { /* guardado dañado */ }
  }
  try { const b = +localStorage.getItem('hn_best'); if (b) d.best.bosque = b; } catch (e) { /* nada */ }
  return d;
}
const S = loadSave();
// Avisos de compensación o reajuste: se guardan aparte (en este dispositivo) hasta que el jugador
// pulsa «Entendido», para que no se pierdan si se recarga la página sin haberlos leído.
const NOTICE_KEY = 'hn_notice';
let pendingComp = null;
try { pendingComp = JSON.parse(localStorage.getItem(NOTICE_KEY)); } catch (e) { /* nada */ }
if (S.compNote) { pendingComp = S.compNote; delete S.compNote; try { localStorage.setItem(NOTICE_KEY, JSON.stringify(pendingComp)); localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { /* nada */ } }
function saveLocal() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { /* sin almacenamiento */ } }
function save() { S.t = Date.now(); saveLocal(); queueCloud(); }

// Limpia un guardado de origen externo (nube, código o localStorage) para que solo tenga valores válidos.
function sanitize(o) {
  if (!o || typeof o !== 'object') throw new Error('guardado no válido');
  const d = defaultSave();
  d.gold = Number.isFinite(+o.gold) ? Math.max(0, Math.floor(+o.gold)) : 0;
  d.up = sanitizeUp(o.up);
  const chars = Array.isArray(o.chars) ? o.chars : [];
  for (const c of CHARS) if (c.id !== 'marc' && chars.includes(c.id)) d.chars.push(c.id);
  for (const m of MAPS) {
    const b = +(o.best && o.best[m.id]) || 0, w = Math.floor(+(o.wins && o.wins[m.id]) || 0);
    if (b > 0) d.best[m.id] = b;
    if (w > 0) d.wins[m.id] = w;
    const hw = Math.floor(+(o.hwins && o.hwins[m.id]) || 0);
    if (hw > 0) d.hwins[m.id] = hw;
  }
  d.hard = o.hard === true;
  d.endless = o.endless === true;
  d.bossRush = o.bossRush === true && !d.endless;
  d.wk = o.wk && typeof o.wk.k === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(o.wk.k)
    ? { k: o.wk.k, done: o.wk.done === true, best: Math.max(0, Math.min(36000, Math.floor(+o.wk.best) || 0)) } : null;
  d.chests = sanitizeChests(o.chests);
  d.st = sanitizeCounts(o.st, ST_KEYS);
  // Guardados de antes de las estadísticas: las victorias ya conseguidas también cuentan.
  if (!o.st) { const w = Object.values(d.wins).reduce((x, y) => x + y, 0); if (w) d.st.wins = w; }
  d.bk = sanitizeCounts(o.bk, BESTIARY.map(b => b.id));
  d.ach = sanitizeAch(o.ach);
  d.mis = { day: sanitizeMis(o.mis && o.mis.day, 'day'), week: sanitizeMis(o.mis && o.mis.week, 'week') };
  if (d.chars.includes(o.char)) d.char = o.char;
  if (d.chars.includes(o.char2)) d.char2 = o.char2;
  d.mode = ['solo', 'local', 'online'].includes(o.mode) ? o.mode : (o.coop === true ? 'local' : 'solo');
  if (MAPS.some(m => m.id === o.map)) d.map = o.map;
  d.sfx = o.sfx !== false; d.music = o.music !== false;
  d.cfg = sanitizeCfg(o.cfg);
  d.t = Number.isFinite(+o.t) ? +o.t : 0;
  Object.assign(d, sanitizeGear(o.items, o.equip));
  d.fused = sanitizeCounts(o.fused, ITEMS.map(it => it.id));
  // Estrellas: además de las guardadas, las que ya se ganaron antes de que existieran.
  d.stars = sanitizeMasks(o.stars);
  for (const m of MAPS) {
    const v = ((d.best[m.id] || 0) >= 300 ? 1 : 0) | (d.wins[m.id] ? 2 : 0) | (d.hwins[m.id] ? 4 : 0);
    if (v) d.stars[m.id] = (d.stars[m.id] || 0) | v;
  }
  d.starRw = sanitizeMasks(o.starRw);
  d.pets = sanitizePets(o.pets);
  d.pet = d.pets[o.pet] ? o.pet : '';
  d.login = sanitizeDayCount(o.login, 7);
  d.daily = sanitizeDayCount(o.daily, 999);
  // Guardados de antes del cambio de personajes y armas: se compensa una sola vez.
  if (!o.comp1) {
    const c = legacyRefund(o);
    if (c.gold > 0) { d.gold += c.gold; d.compNote = c; }
  }
  d.comp1 = true;
  // Guardados de antes del reajuste de precios: se adaptan una sola vez.
  if (!o.eco2) {
    const e = econRebalance(d);
    if (e.gold > 0 || e.names.length) {
      d.gold += e.gold;
      d.compNote = d.compNote ? { gold: d.compNote.gold + e.gold, names: d.compNote.names, eco: e } : { gold: e.gold, names: [], eco: e };
    }
  }
  // Guardados que se reajustaron con la versión anterior, cuyo aviso podía perderse sin leerlo:
  // se les explica una vez, de forma general, si tienen progreso.
  else if (o.ecoSeen !== true && (Object.keys(d.up).length || Object.keys(d.items).length || d.st.runs)) {
    d.compNote = { gold: 0, names: [], eco: { gold: 0, names: [], generic: true } };
  }
  d.eco2 = true;
  d.ecoSeen = true;
  return d;
}

// Estrellas de cada mapa y premios ya recogidos: un número de 0 a 7 (un bit por estrella).
function sanitizeMasks(o) {
  const out = {};
  for (const m of MAPS) { const v = Math.floor(+(o && o[m.id]) || 0) & 7; if (v) out[m.id] = v; }
  return out;
}
const orMasks = (a, b) => { const out = Object.assign({}, a); for (const k in b) out[k] = (out[k] || 0) | b[k]; return out; };
// Calendario de entrada y partidas con premio: { d: fecha AAAA-MM-DD, n: cuántos }.
function sanitizeDayCount(o, max) {
  const d = o && typeof o.d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(o.d) ? o.d : '';
  return { d, n: d ? Math.max(0, Math.min(max, Math.floor(+o.n) || 0)) : 0 };
}
const laterDay = (a, b) => (a.d !== b.d ? (a.d > b.d ? a : b) : { d: a.d, n: Math.max(a.n, b.n) });

// Mascotas compradas: { id: nivel de 1 a PET_MAX }.
function sanitizePets(o) {
  const out = {};
  for (const pt of PETS) { const l = Math.floor(+(o && o[pt.id]) || 0); if (l > 0) out[pt.id] = Math.min(PET_MAX, l); }
  return out;
}
// Mascota de otro jugador (online): solo una que exista y con un nivel válido.
const sanitizePet = o => (o && PETS.some(pt => pt.id === o.id) ? { id: o.id, lvl: Math.max(1, Math.min(PET_MAX, Math.floor(+o.lvl) || 1)) } : null);

// Combina dos guardados: los desbloqueos se suman y el oro se toma del guardado más reciente.
// Equipo válido: niveles entre 1 y el máximo, y solo objetos que se tienen en el hueco correcto.
function sanitizeGear(items, equip) {
  const out = { items: {}, equip: {} };
  for (const it of ITEMS) {
    const l = Math.floor(+(items && items[it.id]) || 0);
    if (l > 0) out.items[it.id] = Math.min(ITEM_MAX, l);
  }
  for (const sl of EQUIP_SLOTS) {
    const id = equip && equip[sl.id], it = itemById(id);
    if (it && it.slot === sl.id && out.items[id]) out.equip[sl.id] = id;
  }
  return out;
}

// Mejoras de la tienda válidas (las de un invitado online llegan de otro navegador).
function sanitizeUp(up) {
  const out = {};
  for (const it of SHOP) {
    const l = Math.floor(+(up && up[it.id]) || 0);
    if (l > 0) out[it.id] = Math.min(it.max, l);
  }
  return out;
}

// Cofres guardados (ganados jugando) sin abrir: entre 0 y 99 de cada tipo.
function sanitizeChests(c) {
  const out = {};
  for (const ch of CHESTS) { const n = Math.floor(+(c && c[ch.id]) || 0); if (n > 0) out[ch.id] = Math.min(99, n); }
  return out;
}

function mergeSaves(a, b) {
  const ta = a.t || 0, tb = b.t || 0;
  // Con la misma fecha (p. ej. guardados sin fecha) se conserva el que tenga más oro.
  const newer = tb > ta ? b : tb < ta ? a : (b.gold > a.gold ? b : a);
  const m = Object.assign(defaultSave(), a);
  m.gold = newer.gold;
  m.up = {};
  for (const it of SHOP) { const l = Math.max(a.up[it.id] || 0, b.up[it.id] || 0); if (l) m.up[it.id] = l; }
  m.chars = CHARS.map(c => c.id).filter(id => a.chars.includes(id) || b.chars.includes(id));
  m.best = {}; m.wins = {}; m.hwins = {};
  for (const mp of MAPS) {
    const bt = Math.max(a.best[mp.id] || 0, b.best[mp.id] || 0), w = Math.max(a.wins[mp.id] || 0, b.wins[mp.id] || 0);
    const hw = Math.max((a.hwins || {})[mp.id] || 0, (b.hwins || {})[mp.id] || 0);
    if (bt) m.best[mp.id] = bt;
    if (w) m.wins[mp.id] = w;
    if (hw) m.hwins[mp.id] = hw;
  }
  // Los cofres sin abrir, como el oro, se toman del guardado más reciente.
  m.chests = sanitizeChests(newer.chests);
  // Estadísticas y bestiario: se queda el mayor valor de cada uno. Logros recogidos: los de los dos.
  m.st = maxCounts(a.st, b.st, ST_KEYS);
  m.bk = maxCounts(a.bk, b.bk, BESTIARY.map(x => x.id));
  m.ach = Object.assign({}, a.ach, b.ach);
  m.mis = { day: mergeMis(a.mis && a.mis.day, b.mis && b.mis.day), week: mergeMis(a.mis && a.mis.week, b.mis && b.mis.week) };
  m.pets = {};
  for (const pt of PETS) { const l = Math.max((a.pets || {})[pt.id] || 0, (b.pets || {})[pt.id] || 0); if (l) m.pets[pt.id] = l; }
  m.pet = m.pets[newer.pet] ? newer.pet : m.pets[a.pet] ? a.pet : '';
  m.stars = orMasks(a.stars || {}, b.stars || {});
  m.starRw = orMasks(a.starRw || {}, b.starRw || {});
  m.login = laterDay(a.login || { d: '', n: 0 }, b.login || { d: '', n: 0 });
  m.daily = laterDay(a.daily || { d: '', n: 0 }, b.daily || { d: '', n: 0 });
  m.hard = !!newer.hard;
  m.endless = !!newer.endless;
  m.bossRush = !!newer.bossRush;
  // Reto semanal: la semana más reciente; si es la misma, lo mejor de los dos.
  const wa = a.wk, wb = b.wk;
  m.wk = !wa || !wb ? wa || wb || null : wa.k !== wb.k ? (wa.k > wb.k ? wa : wb) : { k: wa.k, done: wa.done || wb.done, best: Math.max(wa.best, wb.best) };
  m.t = Math.max(a.t || 0, b.t || 0);
  // Objetos: cada uno lleva la cuenta de las veces que se ha gastado en una fusión. Si un guardado
  // lo ha gastado más veces, su copia es la buena (aunque ya no lo tenga) y así la otra no lo devuelve.
  // Con la misma cuenta, se queda el nivel más alto.
  m.items = {}; m.fused = {};
  const fa = a.fused || {}, fb = b.fused || {};
  for (const it of ITEMS) {
    const ca = fa[it.id] || 0, cb = fb[it.id] || 0, la = a.items[it.id] || 0, lb = b.items[it.id] || 0;
    const l = ca > cb ? la : cb > ca ? lb : Math.max(la, lb);
    if (l) m.items[it.id] = l;
    if (ca || cb) m.fused[it.id] = Math.max(ca, cb);
  }
  m.equip = sanitizeGear(m.items, Object.keys(a.equip).length ? a.equip : b.equip).equip;
  if (!m.chars.includes(m.char)) m.char = 'marc';
  if (!m.chars.includes(m.char2)) m.char2 = 'marc';
  return m;
}
function replaceSave(m) { for (const k of Object.keys(S)) delete S[k]; Object.assign(S, m); }

// ---------- Nube (ver cloud.js) ----------
const Cloud = window.Cloud || { configured: false, ready: true, user: null };
let cloudTimer = 0, cloudBusy = false, lastPull = 0, cloudErr = '';
function queueCloud() {
  if (!Cloud.user) return;
  clearTimeout(cloudTimer);
  cloudTimer = setTimeout(pushCloud, 1500);
}
// Sube el progreso combinándolo con el que ya hay en la nube (en una transacción): si se ha jugado
// en otro dispositivo, no se pierde lo que se consiguió allí.
async function syncCloud() {
  const uid = Cloud.user && Cloud.user.uid;
  if (!uid) return false;
  try {
    let comp = null;
    const merged = await Cloud.sync(remote => {
      comp = null;
      if (!remote) return S;
      const rs = sanitize(remote);
      if (rs.compNote) { comp = rs.compNote; delete rs.compNote; }
      return mergeSaves(S, rs);
    });
    // Si mientras tanto se cerró la sesión, no se mezcla nada con este dispositivo.
    if (!Cloud.user || Cloud.user.uid !== uid) return false;
    // Se vuelve a combinar con S por si cambió durante la espera (una compra, una partida...).
    if (merged !== S) { replaceSave(mergeSaves(S, merged)); saveLocal(); }
    if (comp) showComp(comp);
    cloudErr = '';
    return true;
  } catch (e) {
    cloudErr = Cloud.message(e);
    return false;
  }
}
async function pushCloud() {
  try { return await syncCloud(); }
  finally { renderAccount(); }
}
async function pullCloud(force) {
  if (!Cloud.user || cloudBusy) return;
  if (!force && Date.now() - lastPull < 30000) return;
  cloudBusy = true; lastPull = Date.now();
  try { await syncCloud(); }
  finally { cloudBusy = false; }
  if (state === 'menu') {
    refreshGold(); updateBest(); renderAccount();
    if (!$('select').classList.contains('hidden')) renderSelect();
    if (!$('shop').classList.contains('hidden')) renderShop();
  }
}
const upLvl = id => S.up[id] || 0;
// Cada nivel de la tienda cuesta un 80% más que el anterior.
const shopCost = it => Math.round(it.cost * 1.8 ** upLvl(it.id) / 10) * 10;
const mapUnlocked = m => !m.unlock || (S.best[m.unlock.map] || 0) >= m.unlock.time;
const mapById = id => MAPS.find(m => m.id === id) || MAPS[0];
const charById = id => CHARS.find(c => c.id === id) || CHARS[0];
Sound.setSfx(S.sfx); Sound.setMusic(S.music); Sound.setVolumes(S.cfg.sfxV, S.cfg.musV);
// Calidad gráfica: menos resolución, partículas y efectos de ambiente en equipos lentos.
const qual = () => S.cfg.q;
const PART_CAP = { alta: 400, media: 250, baja: 120 };
DPR_MAX = { alta: 2, media: 1.5, baja: 1 }[qual()]; resize();
