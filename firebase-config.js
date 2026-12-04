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
// La credencial ya NO va aquí, porque el repositorio es público: se guarda en Firestore, en el
// documento config/turn (campos `user` y `pass`), que solo pueden leer los jugadores con cuenta.
// El juego la descarga al crear o unirse a una sala (ver Cloud.turn en cloud.js y el README).
// Para pruebas en local se puede seguir poniendo aquí una lista: window.TURN_SERVERS = [ ... ];
