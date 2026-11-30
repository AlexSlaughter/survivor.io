// Configuración de Firebase para el inicio de sesión y el guardado en la nube.
// Valores de la consola de Firebase → Configuración del proyecto → Tus apps → Web.
// Estos valores no son secretos: la seguridad la dan las reglas de Firestore (firestore.rules).
// Si se dejan vacíos, el juego funciona igual, solo que sin cuentas.
window.FIREBASE_CONFIG = {
  apiKey: 'AIzaSyA8m_U9oemT36bFLy0vvekqjK2wfir5kFQ',
  authDomain: 'survivorio-7e387.firebaseapp.com',
  projectId: 'survivorio-7e387',
  storageBucket: 'survivorio-7e387.firebasestorage.app',
  messagingSenderId: '99029686527',
  appId: '1:99029686527:web:18859a3a7255c5bd1354ca',
  measurementId: 'G-439VXG9RSG',
};

// Servidor TURN (relé de Metered / Open Relay) para cuando la conexión directa entre jugadores
// no es posible (datos móviles, redes de empresa o universidad...). Sin él, esas conexiones fallan.
// Pega aquí la contraseña de la credencial (metered.ca → TURN Server → la credencial → Password).
const TURN_PASSWORD = 'PEGA_AQUI_LA_CONTRASENA';
const TURN_USER = 'f2cf11f4d7f3bbf887109b81';
window.TURN_SERVERS = TURN_PASSWORD.startsWith('PEGA_') ? [] : [
  { urls: 'stun:stun.relay.metered.ca:80' },
  { urls: 'turn:global.relay.metered.ca:80', username: TURN_USER, credential: TURN_PASSWORD },
  { urls: 'turn:global.relay.metered.ca:80?transport=tcp', username: TURN_USER, credential: TURN_PASSWORD },
  { urls: 'turn:global.relay.metered.ca:443', username: TURN_USER, credential: TURN_PASSWORD },
  { urls: 'turns:global.relay.metered.ca:443?transport=tcp', username: TURN_USER, credential: TURN_PASSWORD },
];
