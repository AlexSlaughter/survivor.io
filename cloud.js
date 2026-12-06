'use strict';
/*
 * Cuentas y guardado en la nube con Firebase (Auth + Firestore).
 * El SDK solo se descarga si firebase-config.js tiene un proyecto configurado.
 * Avisa al juego (js/) con los eventos de ventana 'cloud' (cambio de estado) y 'cloud-login'.
 */
window.Cloud = (() => {
  const cfg = window.FIREBASE_CONFIG || {};
  const SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';
  const C = { configured: !!(cfg.apiKey && cfg.projectId), ready: false, user: null, error: '' };
  let fb = null, auth = null, db = null;
  const emit = () => dispatchEvent(new CustomEvent('cloud'));

  const MSG = {
    'auth/invalid-email': 'El correo no es válido.',
    'auth/missing-password': 'Escribe una contraseña.',
    'auth/weak-password': 'La contraseña debe tener al menos 6 caracteres.',
    'auth/email-already-in-use': 'Ese correo ya tiene una cuenta. Pulsa «Entrar».',
    'auth/invalid-credential': 'Correo o contraseña incorrectos.',
    'auth/invalid-login-credentials': 'Correo o contraseña incorrectos.',
    'auth/wrong-password': 'Correo o contraseña incorrectos.',
    'auth/user-not-found': 'No existe ninguna cuenta con ese correo.',
    'auth/too-many-requests': 'Demasiados intentos. Espera un poco y vuelve a probar.',
    'auth/popup-closed-by-user': 'Has cerrado la ventana de Google antes de terminar.',
    'auth/cancelled-popup-request': 'Has cerrado la ventana de Google antes de terminar.',
    'auth/unauthorized-domain': 'Este dominio no está autorizado en Firebase (Authentication → Settings → Dominios autorizados).',
    'auth/operation-not-allowed': 'Este método de inicio de sesión no está activado en Firebase.',
    'auth/network-request-failed': 'Sin conexión a Internet.',
    'permission-denied': 'El servidor rechazó el guardado. Revisa las reglas de Firestore.',
    'unavailable': 'Sin conexión con el servidor. Se reintentará más tarde.',
    'room/not-found': 'No existe ninguna sala con ese código.',
    'room/full': 'Esa sala ya está completa (4 jugadores).',
  };
  C.message = e => MSG[e && e.code] || ('Error: ' + ((e && (e.code || e.message)) || 'desconocido'));

  async function init() {
    if (!C.configured) { C.ready = true; emit(); return; }
    try {
      const [app, a, f] = await Promise.all([
        import(SDK + 'firebase-app.js'),
        import(SDK + 'firebase-auth.js'),
        import(SDK + 'firebase-firestore.js'),
      ]);
      fb = Object.assign({}, a, f);
      const inst = app.initializeApp(cfg);
      auth = a.getAuth(inst);
      db = f.getFirestore(inst);
      a.getRedirectResult(auth).catch(e => { C.error = C.message(e); emit(); });
      a.onAuthStateChanged(auth, u => {
        const was = C.user && C.user.uid;
        C.user = u ? { uid: u.uid, name: u.displayName || u.email || 'Jugador', email: u.email || '' } : null;
        C.ready = true;
        emit();
        if (u && u.uid !== was) dispatchEvent(new CustomEvent('cloud-login'));
      });
    } catch (e) {
      C.error = 'No se pudo conectar con el servidor de cuentas.';
      C.ready = true;
      emit();
    }
  }

  C.loginGoogle = async () => {
    const p = new fb.GoogleAuthProvider();
    try { await fb.signInWithPopup(auth, p); }
    catch (e) {
      if (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment') return fb.signInWithRedirect(auth, p);
      throw e;
    }
  };
  C.loginEmail = (email, pass) => fb.signInWithEmailAndPassword(auth, email, pass);
  C.register = (email, pass) => fb.createUserWithEmailAndPassword(auth, email, pass);
  C.logout = () => fb.signOut(auth);

  C.load = async () => {
    const snap = await fb.getDoc(fb.doc(db, 'players', C.user.uid));
    return snap.exists() ? snap.data().save || null : null;
  };
  // Sincroniza de forma atómica: lee el guardado de la nube, lo combina con `merge` y guarda el
  // resultado en la misma transacción (así un dispositivo nunca pisa lo que guardó otro).
  // `merge` puede ejecutarse más de una vez si hay otra escritura a la vez: no debe cambiar nada fuera.
  C.sync = merge => fb.runTransaction(db, async tx => {
    const ref = fb.doc(db, 'players', C.user.uid);
    const snap = await tx.get(ref);
    const out = merge(snap.exists() ? snap.data().save || null : null);
    tx.set(ref, { save: JSON.parse(JSON.stringify(out)), name: C.user.name, updatedAt: fb.serverTimestamp() });
    return out;
  });
  C.store = save => fb.setDoc(fb.doc(db, 'players', C.user.uid), {
    save: JSON.parse(JSON.stringify(save)),
    name: C.user.name,
    updatedAt: fb.serverTimestamp(),
  });

  // Salas para el cooperativo online: solo guardan la "presentación" WebRTC (oferta y respuesta).
  // Credencial del servidor TURN (relé para el online): está en Firestore (config/turn) y no en el
  // repositorio, que es público. Solo la pueden leer los jugadores con cuenta. Se pide una vez.
  let turnP = null;
  C.turn = () => {
    if (!db || !C.user) return Promise.resolve([]);
    if (!turnP) turnP = fb.getDoc(fb.doc(db, 'config', 'turn')).then(s => {
      const d = s.exists() ? s.data() : null;
      if (!d || typeof d.user !== 'string' || typeof d.pass !== 'string' || !d.user || !d.pass) return [];
      const host = typeof d.host === 'string' && d.host ? d.host : 'global.relay.metered.ca';
      const c = { username: d.user, credential: d.pass };
      return [
        { urls: 'stun:' + host.replace(/^global\.relay/, 'stun.relay') + ':80' },
        Object.assign({ urls: 'turn:' + host + ':80' }, c),
        Object.assign({ urls: 'turn:' + host + ':80?transport=tcp' }, c),
        Object.assign({ urls: 'turn:' + host + ':443' }, c),
        Object.assign({ urls: 'turns:' + host + ':443?transport=tcp' }, c),
      ];
    }).catch(e => { turnP = null; console.warn('TURN: no se pudo leer config/turn', e); return []; });
    return turnP;
  };

  const room = code => fb.doc(db, 'rooms', code);
  C.rooms = {
    create: (code, data) => fb.setDoc(room(code), Object.assign({}, data, { host: C.user.uid, created: fb.serverTimestamp() })),
    get: async code => { const s = await fb.getDoc(room(code)); return s.exists() ? s.data() : null; },
    // Ocupa una plaza de forma atómica (dos invitados no pueden quedarse la misma). Si este
    // jugador ya tenía una plaza (un intento anterior que falló), la reutiliza en vez de gastar otra.
    claim: code => fb.runTransaction(db, async tx => {
      const snap = await tx.get(room(code));
      if (!snap.exists()) throw Object.assign(new Error('No existe esa sala'), { code: 'room/not-found' });
      const slots = snap.data().slots || {};
      const k = ['1', '2', '3'].find(n => slots[n] && slots[n].guest === C.user.uid)
        || ['1', '2', '3'].find(n => slots[n] && !slots[n].guest);
      if (!k) throw Object.assign(new Error('Sala llena'), { code: 'room/full' });
      tx.update(room(code), { [`slots.${k}`]: { guest: C.user.uid } });
      return { slot: k };
    }),
    offer: (code, slot, offer) => fb.updateDoc(room(code), { [`slots.${slot}.offer`]: offer }),
    answer: (code, slot, answer, to) => fb.updateDoc(room(code), { [`slots.${slot}.answer`]: answer, [`slots.${slot}.answerTo`]: to }),
    watch: (code, cb) => fb.onSnapshot(room(code), s => cb(s.exists() ? s.data() : null), err => cb(null, err)),
    // Deja libre una plaza (el invitado que se va, o el anfitrión si el invitado no llega a conectar).
    // Con `offer`, solo si la plaza sigue con esa oferta (así no se echa a otro que acaba de ocuparla).
    free: (code, slot, offer) => offer == null
      ? fb.updateDoc(room(code), { [`slots.${slot}`]: { free: true } })
      : fb.runTransaction(db, async tx => {
        const s = await tx.get(room(code));
        const sl = s.exists() && (s.data().slots || {})[slot];
        if (sl && sl.offer === offer) tx.update(room(code), { [`slots.${slot}`]: { free: true } });
      }),
    remove: code => fb.deleteDoc(room(code)),
  };

  // ---------- Amigos ----------
  // profiles/{uid}: nombre visible, código de amigo y última vez conectado (lo pueden leer todos).
  // friendCodes/{código}: a quién pertenece cada código (para buscar amigos sin consultas).
  // friendReqs/{para}/from/{de}: solicitudes pendientes.
  // friends/{uid}/list/{amigo}: la lista de amigos de cada uno (se escribe en los dos lados).
  // invites/{para}/from/{de}: invitación a una sala online (solo entre amigos).
  const FCODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const ONLINE_MS = 150000; // se considera conectado si dio señales en los últimos 2,5 minutos
  const err = (code, msg) => Object.assign(new Error(msg), { code });
  Object.assign(MSG, {
    'friend/not-found': 'No hay ningún jugador con ese código de amigo.',
    'friend/self': 'Ese es tu propio código 🙂',
    'friend/already': 'Ya sois amigos.',
    'friend/sent': 'Ya le enviaste una solicitud. Espera a que la acepte.',
  });
  // Nombre público: nunca el correo completo.
  const publicName = () => {
    const n = (C.user && C.user.name) || 'Jugador';
    return (n.includes('@') ? n.split('@')[0] : n).slice(0, 24);
  };
  const me = () => C.user.uid;
  const D = (...p) => fb.doc(db, ...p);
  let myCode = null, skew = 0;
  // Si una escucha en directo falla (reglas sin publicar, sin conexión...), se avisa en la consola.
  const watchErr = (what, cb) => e => { console.warn('Amigos: no se pudo escuchar ' + what, e); cb(null, e); };

  C.social = {
    ONLINE_MS,
    get code() { return myCode; },
    // Hora del servidor aproximada (ms).
    now: () => Date.now() + skew,
    // Crea (o recupera) el perfil público y el código de amigo de 6 caracteres.
    async ensure() {
      const ref = D('profiles', me());
      const snap = await fb.getDoc(ref);
      const cur = snap.exists() ? snap.data() : {};
      if (cur.code) myCode = cur.code;
      for (let i = 0; !myCode && i < 6; i++) {
        const code = Array.from({ length: 6 }, () => FCODE_CHARS[Math.floor(Math.random() * FCODE_CHARS.length)]).join('');
        try {
          await fb.runTransaction(db, async tx => {
            const c = await tx.get(D('friendCodes', code));
            if (c.exists()) throw err('friend/taken', 'ocupado');
            tx.set(D('friendCodes', code), { uid: me() });
          });
          myCode = code;
        } catch (e) { if (e.code !== 'friend/taken') throw e; }
      }
      await fb.setDoc(ref, { name: publicName(), code: myCode, seen: fb.serverTimestamp() }, { merge: true });
      // Diferencia entre el reloj del servidor y el del dispositivo (para que las invitaciones no
      // parezcan caducadas si el reloj del móvil va adelantado).
      try {
        const t0 = Date.now(), s = await fb.getDoc(ref), t1 = Date.now();
        const seen = s.data().seen;
        if (seen && seen.toMillis) skew = seen.toMillis() - (t0 + t1) / 2;
      } catch (e) { /* nada */ }
      return myCode;
    },
    // "Sigo aquí" cada minuto, para que los amigos vean quién está conectado.
    ping: () => fb.updateDoc(D('profiles', me()), { seen: fb.serverTimestamp(), name: publicName() }),
    reset() { myCode = null; },

    // Envía una solicitud. Si esa persona ya te la había enviado a ti, se aceptan las dos.
    async add(code) {
      const c = await fb.getDoc(D('friendCodes', code));
      if (!c.exists()) throw err('friend/not-found', 'no existe');
      const to = c.data().uid;
      if (to === me()) throw err('friend/self', 'yo');
      if ((await fb.getDoc(D('friends', me(), 'list', to))).exists()) throw err('friend/already', 'ya');
      if ((await fb.getDoc(D('friendReqs', me(), 'from', to))).exists()) { await C.social.accept(to); return 'accepted'; }
      if ((await fb.getDoc(D('friendReqs', to, 'from', me()))).exists()) throw err('friend/sent', 'enviada');
      await fb.setDoc(D('friendReqs', to, 'from', me()), { name: publicName(), code: myCode, at: fb.serverTimestamp() });
      return 'sent';
    },
    async accept(from) {
      // Primero los dos lados de la amistad (las reglas comprueban que existe la solicitud) y luego se borra.
      const b = fb.writeBatch(db);
      b.set(D('friends', me(), 'list', from), { since: fb.serverTimestamp() });
      b.set(D('friends', from, 'list', me()), { since: fb.serverTimestamp() });
      await b.commit();
      await fb.deleteDoc(D('friendReqs', me(), 'from', from));
    },
    decline: from => fb.deleteDoc(D('friendReqs', me(), 'from', from)),
    async remove(uid) {
      const b = fb.writeBatch(db);
      b.delete(D('friends', me(), 'list', uid));
      b.delete(D('friends', uid, 'list', me()));
      await b.commit();
    },

    // Lista de amigos con su nombre y si están conectados (se lee cada perfil).
    async friends() {
      const list = await fb.getDocs(fb.collection(db, 'friends', me(), 'list'));
      const out = await Promise.all(list.docs.map(async d => {
        const p = await fb.getDoc(D('profiles', d.id)).catch(() => null);
        const pd = p && p.exists() ? p.data() : {};
        const seen = pd.seen && pd.seen.toMillis ? pd.seen.toMillis() : 0;
        return { uid: d.id, name: pd.name || 'Jugador', code: pd.code || '', online: C.social.now() - seen < ONLINE_MS, seen };
      }));
      return out.sort((a, b) => (b.online - a.online) || a.name.localeCompare(b.name));
    },
    // Avisos en directo: solicitudes recibidas, cambios en la lista e invitaciones a salas.
    watchRequests: cb => fb.onSnapshot(fb.collection(db, 'friendReqs', me(), 'from'),
      s => cb(s.docs.map(d => Object.assign({ uid: d.id }, d.data()))), watchErr('las solicitudes', cb)),
    watchFriends: cb => fb.onSnapshot(fb.collection(db, 'friends', me(), 'list'), () => cb(), () => {}),
    watchInvites: cb => fb.onSnapshot(fb.collection(db, 'invites', me(), 'from'),
      s => cb(s.docs.map(d => {
        const v = d.data();
        return { uid: d.id, name: v.name || 'Un amigo', room: v.room, at: v.at && v.at.toMillis ? v.at.toMillis() : C.social.now() };
      })), watchErr('las invitaciones', cb)),

    invite: (to, room) => fb.setDoc(D('invites', to, 'from', me()), { name: publicName(), room, at: fb.serverTimestamp() }),
    uninvite: to => fb.deleteDoc(D('invites', to, 'from', me())),
    dropInvite: from => fb.deleteDoc(D('invites', me(), 'from', from)),
  };

  // ---------- Clasificación ----------
  // boards/{mapa_categoría}/scores/{uid}: la mejor marca de cada jugador en cada tabla.
  // Solo se guarda si mejora la que ya tenía (las reglas de Firestore también lo comprueban).
  const board = id => fb.collection(db, 'boards', id, 'scores');
  C.boards = {
    async submit(id, data) {
      const ref = fb.doc(db, 'boards', id, 'scores', me());
      return fb.runTransaction(db, async tx => {
        const s = await tx.get(ref);
        if (s.exists() && (+s.data().score || 0) >= data.score) return false;
        tx.set(ref, Object.assign({}, data, { name: publicName(), at: fb.serverTimestamp() }));
        return true;
      });
    },
    async top(id, n) {
      const q = fb.query(board(id), fb.orderBy('score', 'desc'), fb.limit(n));
      const s = await fb.getDocs(q);
      return s.docs.map(d => Object.assign({ uid: d.id }, d.data()));
    },
    // Marcas de unos jugadores concretos (para ver solo a tus amigos).
    async some(id, uids) {
      const out = await Promise.all(uids.map(u => fb.getDoc(fb.doc(db, 'boards', id, 'scores', u)).catch(() => null)));
      return out.filter(d => d && d.exists()).map(d => Object.assign({ uid: d.id }, d.data()));
    },
  };

  init();
  return C;
})();
