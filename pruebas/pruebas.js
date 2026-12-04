'use strict';
/*
 * Horda Nocturna — Pruebas automáticas con Playwright (Chromium), abriendo index.html directamente.
 *
 *   node pruebas/pruebas.js          (desde la carpeta del repositorio)
 *
 * Necesita Node y el paquete `playwright` con Chromium (npm i -g playwright && npx playwright install chromium).
 * No usa Firebase: la sala online se simula con un "Firestore de mentira" en memoria que comparten
 * los dos navegadores, así que la conexión WebRTC entre ellos es real pero no hace falta internet.
 * Sale con código 1 si alguna prueba falla.
 */
const path = require('path');
const { chromium } = require('playwright');

const URL = 'file://' + path.resolve(__dirname, '..', 'index.html');
const resultados = [];
function prueba(nombre, ok, detalle = '') {
  resultados.push(ok);
  console.log(`${ok ? '✔' : '✘'} ${nombre}${detalle ? ' — ' + detalle : ''}`);
}

// Errores de la página (se ignoran las descargas bloqueadas sin internet, como el SDK de Firebase).
function vigilar(page, errores) {
  page.on('pageerror', e => errores.push(e.message));
  page.on('console', m => {
    if (m.type() === 'error' && !/Failed to load resource|ERR_|net::/.test(m.text())) errores.push(m.text());
  });
}

async function abrir(browser, errores) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
  vigilar(page, errores);
  await page.goto(URL);
  await page.waitForFunction(() => typeof S === 'object' && typeof newGame === 'function');
  return page;
}

// Simula una partida a 60 pasos por segundo con los jugadores invencibles, eligiendo
// la primera mejora cada vez que se sube de nivel.
async function simular(page, modo, segundos) {
  return page.evaluate(({ modo, segundos }) => {
    S.bossRush = modo === 'jefes'; S.endless = modo === 'sinfin'; S.hard = false; S.mode = 'solo';
    start();
    for (let i = 0; i < 60 * segundos * 3 && G.time < segundos; i++) {
      if (state === 'countdown') { tickCountdown(1 / 60); continue; }
      if (state === 'win' || state === 'over') break;
      if (state === 'levelup') { if (G.chooserP && G.chooserP.opts) choose(G.chooserP, 0); continue; }
      if (state !== 'play') break;
      for (const p of G.players) p.hp = p.maxHp;
      update(1 / 60);
    }
    const r = { estado: state, tiempo: Math.round(G.time), nivel: G.players[0].level, enemigos: G.enemies.length };
    toMenu();
    return r;
  }, { modo, segundos });
}

// "Firestore de mentira" para las salas: los dos navegadores llaman aquí (Node) y los cambios
// se avisan a quien esté escuchando, como haría onSnapshot.
function salasFalsas() {
  const salas = {}, oyentes = [];
  const avisar = code => { for (const o of oyentes) if (o.code === code) o.page.evaluate(([id, d]) => window.__salaCambio(id, d), [o.id, salas[code] || null]).catch(() => {}); };
  const op = {
    create: (uid, code, data) => { salas[code] = Object.assign({}, data, { host: uid }); avisar(code); },
    get: (uid, code) => salas[code] || null,
    claim: (uid, code) => {
      const s = salas[code]; if (!s) throw new Error('room/not-found');
      const k = ['1', '2', '3'].find(n => s.slots[n].guest === uid) || ['1', '2', '3'].find(n => !s.slots[n].guest);
      if (!k) throw new Error('room/full');
      s.slots[k] = { guest: uid }; avisar(code); return { slot: k };
    },
    offer: (uid, code, k, offer) => { salas[code].slots[k].offer = offer; avisar(code); },
    answer: (uid, code, k, answer, to) => { Object.assign(salas[code].slots[k], { answer, answerTo: to }); avisar(code); },
    free: (uid, code, k) => { if (salas[code]) { salas[code].slots[k] = { free: true }; avisar(code); } },
    remove: (uid, code) => { delete salas[code]; avisar(code); },
  };
  let nOyente = 0;
  return async (page, uid, nombre) => {
    await page.exposeFunction('__sala', (metodo, args) => {
      if (metodo === 'watch') { const id = ++nOyente; oyentes.push({ id, code: args[0], page }); setTimeout(() => avisar(args[0]), 0); return id; }
      if (metodo === 'unwatch') { const i = oyentes.findIndex(o => o.id === args[0]); if (i >= 0) oyentes.splice(i, 1); return null; }
      return op[metodo](uid, ...args);
    });
    await page.evaluate(([uid, nombre]) => {
      const cbs = {};
      window.__salaCambio = (id, d) => { if (cbs[id]) cbs[id](d); };
      const llamar = m => (...a) => window.__sala(m, a).catch(e => { throw Object.assign(e, { code: e.message.replace(/^.*?(room\/[a-z-]+).*$/, '$1') }); });
      Cloud.user = { uid, name: nombre, email: '' };
      Cloud.turn = async () => [];
      Cloud.rooms = {
        create: llamar('create'), get: llamar('get'), claim: llamar('claim'), offer: llamar('offer'),
        answer: llamar('answer'), free: llamar('free'), remove: llamar('remove'),
        watch: (code, cb) => { let id = null; const p = window.__sala('watch', [code]).then(i => { id = i; cbs[i] = cb; }); return () => p.then(() => { delete cbs[id]; window.__sala('unwatch', [id]); }); },
      };
    }, [uid, nombre]);
  };
}

(async () => {
  const browser = await chromium.launch();
  try {
    // 1. Carga sin errores.
    const errores = [];
    const page = await abrir(browser, errores);
    await page.waitForTimeout(500);
    prueba('La página carga y muestra el menú', await page.evaluate(() => !$('menu').classList.contains('hidden')));

    // 2. Partidas simuladas en varios modos.
    for (const [modo, seg] of [['normal', 900], ['jefes', 900], ['sinfin', 300]]) {
      const antes = errores.length;
      const r = await simular(page, modo, seg);
      prueba(`Partida simulada (${modo})`, errores.length === antes && r.tiempo > 0 && r.nivel > 5 && (modo === 'sinfin' ? r.estado === 'play' : r.estado === 'win'), `estado ${r.estado}, ${r.tiempo} s, nivel ${r.nivel}`);
    }

    // 3. Guardado: sanitize no rompe un guardado vacío ni uno con basura.
    prueba('sanitize acepta guardados raros', await page.evaluate(() => {
      const a = sanitize({}), b = sanitize({ gold: 'mucho', items: { nada: 9 }, pets: null, fused: [1, 2] });
      return a.gold >= 0 && b.gold >= 0 && !b.items.nada;
    }));

    // 4. Fusión: los objetos gastados no vuelven al mezclar con una copia antigua de la nube.
    const fus = await page.evaluate(() => {
      const c = ITEMS.filter(i => i.rarity === ITEMS[0].rarity).slice(0, 3);
      const antes = sanitize(JSON.parse(JSON.stringify(S)));
      c.forEach(i => { antes.items[i.id] = 1; }); antes.gold = 5000; antes.t = 1000;
      replaceSave(sanitize(JSON.parse(JSON.stringify(antes))));
      fuseSel.length = 0; c.forEach(i => fuseSel.push(i.id)); doFuse(); S.t = 2000;
      const tras = Object.keys(S.items).sort().join();
      const m1 = Object.keys(mergeSaves(S, antes).items).sort().join();
      const m2 = Object.keys(mergeSaves(antes, S).items).sort().join();
      return { tras, m1, m2, oro: S.gold < 5000 };
    });
    prueba('Fusión: gasta oro y los 3 objetos', fus.oro && fus.tras.split(',').length === 1, fus.tras);
    prueba('Fusión: la nube antigua no devuelve los objetos', fus.m1 === fus.tras && fus.m2 === fus.tras, `${fus.m1} / ${fus.m2}`);

    // 5. Mezcla de guardados: se conserva lo mejor de cada lado.
    prueba('mergeSaves une logros, récords y mascotas', await page.evaluate(() => {
      const a = sanitize({}), b = sanitize({});
      const map = MAPS[0].id, pet = PETS[0].id;
      a.best[map] = 100; b.best[map] = 300; b.pets[pet] = 2; a.t = 1; b.t = 2;
      const m = mergeSaves(a, b);
      return m.best[map] === 300 && m.pets[pet] === 2;
    }));
    // 6. TURN: la credencial no está en el repositorio y Net acepta la que llega de Firestore.
    const conf = require('fs').readFileSync(path.resolve(__dirname, '..', 'firebase-config.js'), 'utf8');
    prueba('TURN: ninguna credencial en firebase-config.js', !/credential\s*:|TURN_PASSWORD\s*=/.test(conf));
    prueba('TURN: Net.setTurn la añade a la conexión', await page.evaluate(() => {
      const antes = Net.hasTurn();
      Net.setTurn([{ urls: 'turn:ejemplo:80', username: 'a', credential: 'b' }]);
      return !antes && Net.hasTurn();
    }));
    prueba('Sin errores de JavaScript en una sola ventana', errores.length === 0, errores.slice(0, 3).join(' | '));

    // 7. Online con dos navegadores: el anfitrión crea la sala, el invitado se une y empiezan.
    const errOn = [];
    const ctxA = await browser.newContext(), ctxB = await browser.newContext();
    const conectar = salasFalsas();
    const host = await abrir(ctxA, errOn), guest = await abrir(ctxB, errOn);
    await conectar(host, 'anfitrion', 'Ana');
    await conectar(guest, 'invitado', 'Beto');
    await host.evaluate(() => hostRoom());
    const code = await host.waitForFunction(() => lobby && lobby.code).then(h => h.jsonValue());
    await guest.evaluate(c => joinRoom(c), code);
    const conectado = await host.waitForFunction(() => Net.openSlots().some(k => lobby.remotes[k]), null, { timeout: 20000 }).then(() => true, () => false);
    prueba('Online: el invitado se conecta a la sala', conectado, 'sala ' + code);
    if (conectado) {
      await host.evaluate(() => hostStart());
      const jugando = await guest.waitForFunction(() => G && G.online === 'guest' && G.players.length >= 2, null, { timeout: 15000 }).then(() => true, () => false);
      prueba('Online: la partida empieza en los dos', jugando);
      await guest.waitForTimeout(4000);
      const r = await guest.evaluate(() => ({ t: Math.round(G.time * 10) / 10, enemigos: G.enemies.length }));
      prueba('Online: el invitado recibe instantáneas', r.t > 1, `tiempo ${r.t} s, ${r.enemigos} enemigos`);
    }
    prueba('Sin errores de JavaScript en el online', errOn.length === 0, errOn.slice(0, 3).join(' | '));
  } finally {
    await browser.close();
  }
  const fallos = resultados.filter(r => !r).length;
  console.log(`\n${resultados.length - fallos} de ${resultados.length} pruebas correctas.`);
  process.exit(fallos ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
