'use strict';
/*
 * Horda Nocturna — Dibujo del mundo: suelo, enemigos, personajes, armas, efectos, HUD y fondo animado de los menús.
 * Scripts clásicos que comparten el ámbito global: el orden de carga está en index.html.
 */

// ---------- Dibujo ----------
// camX/camY: esquina de la cámara que se está dibujando; CVW/CVH: tamaño de esa vista en el mundo.
let camX = 0, camY = 0, CVW = 0, CVH = 0;
const inView = (x, y, m) => x > camX - m && x < camX + CVW + m && y > camY - m && y < camY + CVH + m;

function rr(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawDecor(kind, x, y, h) {
  switch (kind) {
    case 'grass':
      ctx.strokeStyle = '#1f3b3a'; ctx.lineWidth = 2; ctx.beginPath();
      ctx.moveTo(x - 5, y); ctx.lineTo(x - 7, y - 8); ctx.moveTo(x, y); ctx.lineTo(x, y - 11); ctx.moveTo(x + 5, y); ctx.lineTo(x + 7, y - 8);
      ctx.stroke(); break;
    case 'stone':
      ctx.fillStyle = '#1b2040'; ctx.beginPath(); ctx.ellipse(x, y, 10, 6, 0, 0, TAU); ctx.fill(); break;
    case 'shroom':
      ctx.fillStyle = 'rgba(120, 90, 255, .3)'; ctx.beginPath(); ctx.arc(x, y, 3, 0, TAU); ctx.arc(x + 7, y + 4, 2, 0, TAU); ctx.fill(); break;
    case 'cactus':
      ctx.fillStyle = '#2d4527'; rr(x - 3, y - 18, 6, 18, 3); ctx.fill();
      rr(x - 10, y - 13, 5, 8, 2); ctx.fill(); rr(x + 5, y - 15, 5, 8, 2); ctx.fill(); break;
    case 'bones':
      ctx.strokeStyle = '#4a3a30'; ctx.lineWidth = 3; ctx.beginPath();
      ctx.moveTo(x - 8, y - 4); ctx.lineTo(x + 8, y + 4); ctx.moveTo(x - 8, y + 4); ctx.lineTo(x + 8, y - 4); ctx.stroke(); break;
    case 'rock':
      ctx.fillStyle = '#2a1a14'; ctx.beginPath();
      ctx.moveTo(x - 12, y + 4); ctx.lineTo(x - 6, y - 7); ctx.lineTo(x + 5, y - 9); ctx.lineTo(x + 12, y + 4); ctx.closePath(); ctx.fill(); break;
    case 'crystal':
      ctx.fillStyle = 'rgba(120, 200, 255, .28)'; ctx.beginPath();
      ctx.moveTo(x, y - 18); ctx.lineTo(x + 6, y); ctx.lineTo(x, y + 4); ctx.lineTo(x - 6, y); ctx.closePath();
      ctx.moveTo(x + 9, y - 9); ctx.lineTo(x + 13, y + 1); ctx.lineTo(x + 7, y + 2); ctx.closePath(); ctx.fill(); break;
    case 'tomb':
      ctx.fillStyle = '#16263a'; rr(x - 8, y - 16, 16, 20, 7); ctx.fill();
      ctx.fillStyle = '#22385a'; ctx.fillRect(x - 1, y - 12, 2, 8); ctx.fillRect(x - 4, y - 9, 8, 2); break;
    // Mundo de Minecraft (de noche): cubos apagados y mineral que brilla un poco
    case 'block':
      ctx.fillStyle = 'rgba(93,64,55,.35)'; ctx.fillRect(x - 10, y - 10, 20, 20);
      ctx.fillStyle = 'rgba(120,85,72,.3)'; ctx.fillRect(x - 10, y - 10, 10, 10); ctx.fillRect(x, y, 10, 10);
      break;
    case 'grassblock':
      ctx.fillStyle = 'rgba(93,64,55,.35)'; ctx.fillRect(x - 10, y - 10, 20, 20);
      ctx.fillStyle = 'rgba(76,175,80,.35)'; ctx.fillRect(x - 10, y - 10, 20, 6);
      ctx.fillRect(x - 6, y - 4, 3, 3); ctx.fillRect(x + 3, y - 4, 3, 4);
      break;
    case 'ore':
      ctx.fillStyle = 'rgba(97,97,110,.35)'; ctx.fillRect(x - 10, y - 10, 20, 20);
      ctx.shadowColor = '#4dd0e1'; ctx.shadowBlur = 8;
      ctx.fillStyle = 'rgba(77,208,225,.7)'; ctx.fillRect(x - 6, y - 5, 3, 3); ctx.fillRect(x + 2, y + 1, 3, 3); ctx.fillRect(x - 3, y + 4, 3, 3);
      ctx.shadowBlur = 0;
      break;
    // Aldea de Konoha (de noche)
    case 'leaf':
      ctx.fillStyle = 'rgba(102,187,106,.22)';
      ctx.beginPath(); ctx.ellipse(x, y, 9, 4, 0.6, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(102,187,106,.3)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x - 7, y - 5); ctx.lineTo(x + 7, y + 5); ctx.stroke();
      break;
    case 'kunai':
      ctx.save(); ctx.translate(x, y); ctx.rotate(0.8); ctx.globalAlpha = 0.45;
      ctx.fillStyle = '#90a4ae'; ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(4, -2); ctx.lineTo(-4, -2); ctx.fill();
      ctx.fillStyle = '#455a64'; ctx.fillRect(-1.5, -2, 3, 9);
      ctx.strokeStyle = '#90a4ae'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 9, 2.5, 0, TAU); ctx.stroke();
      ctx.restore();
      break;
    case 'spiral':
      ctx.strokeStyle = 'rgba(255,160,90,.22)'; ctx.lineWidth = 2; ctx.beginPath();
      for (let i = 0; i < 30; i++) { const a = i * 0.45, rr2 = 1 + i * 0.4; ctx.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); }
      ctx.stroke();
      break;
    // Reino Champiñón (de noche): siluetas suaves y un leve brillo en los bloques "?"
    case 'pipe':
      ctx.fillStyle = 'rgba(46,125,50,.35)'; ctx.fillRect(x - 9, y - 12, 18, 18);
      ctx.fillStyle = 'rgba(67,160,71,.4)'; ctx.fillRect(x - 12, y - 18, 24, 7);
      ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect(x - 6, y - 12, 3, 18);
      break;
    case 'mushroom':
      ctx.fillStyle = 'rgba(245,230,200,.35)'; ctx.fillRect(x - 3, y - 4, 6, 8);
      ctx.fillStyle = 'rgba(255,122,154,.45)'; ctx.beginPath(); ctx.arc(x, y - 4, 8, Math.PI, 0); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.beginPath(); ctx.arc(x - 3, y - 8, 1.8, 0, TAU); ctx.arc(x + 4, y - 6, 1.5, 0, TAU); ctx.fill();
      break;
    case 'qblock':
      ctx.shadowColor = '#ffc23d'; ctx.shadowBlur = 10;
      ctx.fillStyle = 'rgba(255,194,61,.28)'; ctx.fillRect(x - 9, y - 9, 18, 18);
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255,194,61,.45)'; ctx.lineWidth = 1.5; ctx.strokeRect(x - 9, y - 9, 18, 18);
      ctx.fillStyle = 'rgba(255,226,150,.65)'; ctx.font = 'bold 12px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('?', x, y + 1);
      break;
    // Grieta del Invocador
    case 'rune':
      ctx.strokeStyle = 'rgba(38,198,218,.3)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(x, y, 9, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x, y - 9); ctx.lineTo(x + 6, y + 5); ctx.lineTo(x - 6, y + 5); ctx.closePath(); ctx.stroke();
      break;
    case 'brush':
      ctx.fillStyle = 'rgba(56,142,60,.25)';
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.ellipse(x - 8 + i * 4, y, 2.5, 8, (i - 2) * 0.2, 0, TAU); ctx.fill(); }
      break;
    // Castillo Vampiro
    case 'candle': {
      ctx.fillStyle = 'rgba(80,60,70,.6)'; ctx.fillRect(x - 6, y + 2, 12, 3); ctx.fillRect(x - 1, y - 8, 2, 10);
      ctx.fillStyle = 'rgba(240,225,200,.55)'; ctx.fillRect(x - 6, y - 8, 3, 8); ctx.fillRect(x + 3, y - 8, 3, 8);
      const fl = Math.sin((G ? G.time : menuT) * 9 + x) * 1.2;
      ctx.fillStyle = 'rgba(255,180,80,.18)'; ctx.beginPath(); ctx.arc(x, y - 12, 12, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,200,90,.9)';
      ctx.beginPath(); ctx.ellipse(x - 4.5, y - 11 + fl * 0.3, 1.6, 3 + fl * 0.4, 0, 0, TAU); ctx.ellipse(x + 4.5, y - 11 - fl * 0.3, 1.6, 3 - fl * 0.4, 0, 0, TAU); ctx.fill();
      break;
    }
    case 'coffin':
      ctx.fillStyle = 'rgba(70,30,40,.55)';
      ctx.beginPath(); ctx.moveTo(x - 6, y - 14); ctx.lineTo(x + 6, y - 14); ctx.lineTo(x + 9, y - 6); ctx.lineTo(x + 5, y + 12); ctx.lineTo(x - 5, y + 12); ctx.lineTo(x - 9, y - 6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(200,170,90,.45)'; ctx.fillRect(x - 0.8, y - 9, 1.6, 10); ctx.fillRect(x - 3.5, y - 6, 7, 1.6);
      break;
    case 'window':
      ctx.fillStyle = 'rgba(60,40,70,.5)';
      ctx.beginPath(); ctx.moveTo(x - 8, y + 8); ctx.lineTo(x - 8, y - 6); ctx.quadraticCurveTo(x, y - 18, x + 8, y - 6); ctx.lineTo(x + 8, y + 8); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(200,60,90,.28)'; ctx.fillRect(x - 6, y - 5, 5, 11);
      ctx.fillStyle = 'rgba(90,120,220,.28)'; ctx.fillRect(x + 1, y - 5, 5, 11);
      break;
    // Abismo Marino
    case 'coral':
      ctx.strokeStyle = 'rgba(255,120,150,.4)'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath();
      ctx.moveTo(x, y + 6); ctx.lineTo(x, y - 6); ctx.lineTo(x - 6, y - 12); ctx.moveTo(x, y - 2); ctx.lineTo(x + 7, y - 9); ctx.lineTo(x + 7, y - 15); ctx.moveTo(x, y - 6); ctx.lineTo(x + 2, y - 14);
      ctx.stroke(); ctx.lineCap = 'butt';
      ctx.fillStyle = 'rgba(255,190,210,.5)'; ctx.beginPath(); ctx.arc(x - 6, y - 12, 1.8, 0, TAU); ctx.arc(x + 7, y - 15, 1.8, 0, TAU); ctx.arc(x + 2, y - 14, 1.5, 0, TAU); ctx.fill();
      break;
    case 'seaweed': {
      const sw = Math.sin((G ? G.time : menuT) * 1.5 + x * 0.05) * 3;
      ctx.strokeStyle = 'rgba(60,170,110,.38)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      for (const k of [-4, 3]) { ctx.beginPath(); ctx.moveTo(x + k, y + 6); ctx.quadraticCurveTo(x + k + sw, y - 6, x + k - sw * 0.5, y - 18 + Math.abs(k)); ctx.stroke(); }
      ctx.lineCap = 'butt';
      break;
    }
    case 'shell':
      ctx.fillStyle = 'rgba(255,215,190,.35)';
      ctx.beginPath(); ctx.moveTo(x, y + 4); ctx.arc(x, y + 4, 8, Math.PI * 1.1, Math.PI * 1.9); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(160,110,90,.4)'; ctx.lineWidth = 1; ctx.beginPath();
      for (let i = -2; i <= 2; i++) { ctx.moveTo(x, y + 4); ctx.lineTo(x + i * 3, y - 3); }
      ctx.stroke();
      break;
    // Volcán Infernal
    case 'lava': {
      const p = 0.6 + Math.sin((G ? G.time : menuT) * 2 + x) * 0.25;
      ctx.strokeStyle = `rgba(255,110,30,${0.45 * p})`; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x - 14, y - 2); ctx.lineTo(x - 5, y + 2); ctx.lineTo(x + 2, y - 3); ctx.lineTo(x + 12, y + 3); ctx.moveTo(x - 5, y + 2); ctx.lineTo(x - 3, y + 9); ctx.stroke();
      ctx.strokeStyle = `rgba(255,220,120,${0.5 * p})`; ctx.lineWidth = 1; ctx.stroke(); ctx.lineCap = 'butt';
      break;
    }
    case 'basalt':
      ctx.fillStyle = 'rgba(40,24,22,.75)';
      ctx.beginPath(); ctx.moveTo(x - 11, y + 5); ctx.lineTo(x - 7, y - 8); ctx.lineTo(x - 1, y - 11); ctx.lineTo(x + 6, y - 6); ctx.lineTo(x + 11, y + 5); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,90,30,.35)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x - 4, y - 7); ctx.lineTo(x - 1, y); ctx.lineTo(x + 3, y + 4); ctx.stroke();
      break;
    case 'skull':
      ctx.fillStyle = 'rgba(220,200,170,.28)';
      ctx.beginPath(); ctx.arc(x, y - 2, 6, 0, TAU); ctx.fill(); ctx.fillRect(x - 3.5, y + 2, 7, 4);
      ctx.fillStyle = 'rgba(22,10,8,.7)'; ctx.beginPath(); ctx.arc(x - 2.3, y - 2, 1.6, 0, TAU); ctx.arc(x + 2.3, y - 2, 1.6, 0, TAU); ctx.fill();
      break;
    // Base Lunar
    case 'crater':
      ctx.fillStyle = 'rgba(140,150,190,.14)'; ctx.beginPath(); ctx.ellipse(x, y, 14, 8, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,10,.35)'; ctx.beginPath(); ctx.ellipse(x + 1, y + 1, 10, 5.5, 0, 0, TAU); ctx.fill();
      break;
    case 'antenna': {
      ctx.strokeStyle = 'rgba(170,180,210,.45)'; ctx.lineWidth = 1.5; ctx.beginPath();
      ctx.moveTo(x - 6, y + 6); ctx.lineTo(x, y - 10); ctx.lineTo(x + 6, y + 6); ctx.moveTo(x - 3, y - 2); ctx.lineTo(x + 3, y - 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y - 12, 5, Math.PI * 0.9, Math.PI * 2.1); ctx.stroke();
      const on = Math.floor((G ? G.time : menuT) * 1.5 + x) % 2 === 0;
      ctx.fillStyle = on ? 'rgba(255,80,80,.9)' : 'rgba(255,80,80,.25)'; ctx.beginPath(); ctx.arc(x, y - 10, 1.8, 0, TAU); ctx.fill();
      break;
    }
    case 'flag':
      ctx.fillStyle = 'rgba(190,195,215,.45)'; ctx.fillRect(x - 1, y - 16, 1.8, 20);
      ctx.fillStyle = 'rgba(230,230,240,.35)'; ctx.fillRect(x + 1, y - 16, 12, 8);
      ctx.fillStyle = 'rgba(90,120,220,.45)'; ctx.fillRect(x + 1, y - 16, 5, 4);
      break;
    // Ciudad de Neón
    case 'neon': {
      const on = Math.sin((G ? G.time : menuT) * 9 + x) > -0.85;
      const col = h % 2 ? '255,79,184' : '58,240,208';
      ctx.strokeStyle = `rgba(${col},${on ? 0.55 : 0.15})`; ctx.lineWidth = 2.5; ctx.lineJoin = 'round';
      ctx.beginPath();
      if (h % 3 === 0) { ctx.moveTo(x - 10, y + 6); ctx.lineTo(x - 4, y - 8); ctx.lineTo(x + 2, y + 2); ctx.lineTo(x + 9, y - 9); }
      else { ctx.rect(x - 12, y - 7, 24, 13); ctx.moveTo(x - 6, y - 1); ctx.lineTo(x + 6, y - 1); }
      ctx.stroke();
      break;
    }
    case 'vent':
      ctx.fillStyle = 'rgba(30,28,60,.8)'; ctx.fillRect(x - 11, y - 7, 22, 14);
      ctx.strokeStyle = 'rgba(120,110,190,.35)'; ctx.lineWidth = 1; ctx.beginPath();
      for (let i = -8; i <= 8; i += 4) { ctx.moveTo(x + i, y - 6); ctx.lineTo(x + i, y + 6); }
      ctx.stroke(); break;
    case 'puddle':
      ctx.fillStyle = 'rgba(120,90,220,.12)'; ctx.beginPath(); ctx.ellipse(x, y, 18, 7, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(255,79,184,.25)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x - 9, y - 1); ctx.lineTo(x + 6, y - 1); ctx.stroke();
      break;
    // Pantano Maldito
    case 'reed':
      ctx.strokeStyle = 'rgba(90,130,60,.55)'; ctx.lineWidth = 2; ctx.beginPath();
      ctx.moveTo(x - 4, y + 6); ctx.quadraticCurveTo(x - 6, y - 4, x - 3, y - 14); ctx.moveTo(x + 2, y + 6); ctx.quadraticCurveTo(x + 4, y - 2, x + 6, y - 11); ctx.stroke();
      ctx.fillStyle = 'rgba(120,80,40,.7)'; ctx.beginPath(); ctx.ellipse(x - 3, y - 14, 2, 4.5, 0.1, 0, TAU); ctx.fill();
      break;
    case 'lily':
      ctx.fillStyle = 'rgba(60,120,60,.45)'; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, 9, 0.4, TAU - 0.1); ctx.closePath(); ctx.fill();
      if (h % 3 === 0) { ctx.fillStyle = 'rgba(255,180,220,.55)'; ctx.beginPath(); ctx.arc(x + 2, y - 2, 2.6, 0, TAU); ctx.fill(); }
      break;
    case 'bog': {
      ctx.fillStyle = 'rgba(40,60,30,.45)'; ctx.beginPath(); ctx.ellipse(x, y, 16, 8, 0, 0, TAU); ctx.fill();
      const k = ((G ? G.time : menuT) * 0.7 + (h % 100) / 100) % 1;
      ctx.strokeStyle = `rgba(160,210,110,${0.5 * (1 - k)})`; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(x + 3, y - 1, 1.5 + k * 4, 0, TAU); ctx.stroke();
      break;
    }
    // Llanura de la Tormenta
    case 'scorch':
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(x, y, 15, 9, 0.3, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(120,160,255,.25)'; ctx.lineWidth = 1; ctx.beginPath();
      ctx.moveTo(x, y); ctx.lineTo(x - 10, y - 5); ctx.moveTo(x, y); ctx.lineTo(x + 9, y - 6); ctx.moveTo(x, y); ctx.lineTo(x + 3, y + 8); ctx.stroke();
      break;
    case 'rod': {
      ctx.fillStyle = 'rgba(150,160,190,.45)'; ctx.fillRect(x - 1, y - 18, 2, 22);
      ctx.fillStyle = 'rgba(60,60,80,.6)'; ctx.beginPath(); ctx.ellipse(x, y + 4, 6, 2.5, 0, 0, TAU); ctx.fill();
      const zap = Math.sin((G ? G.time : menuT) * 13 + h) > 0.9;
      if (zap) { ctx.strokeStyle = 'rgba(200,230,255,.85)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, y - 18); ctx.lineTo(x - 4, y - 24); ctx.lineTo(x + 2, y - 27); ctx.lineTo(x - 2, y - 33); ctx.stroke(); }
      break;
    }
    case 'shard':
      ctx.fillStyle = 'rgba(120,150,255,.25)'; ctx.beginPath();
      ctx.moveTo(x - 6, y + 5); ctx.lineTo(x - 2, y - 10); ctx.lineTo(x + 3, y + 5); ctx.moveTo(x + 2, y + 5); ctx.lineTo(x + 7, y - 5); ctx.lineTo(x + 9, y + 5); ctx.fill();
      break;
    // Vacío Estelar
    case 'rift': {
      const p = 0.6 + Math.sin((G ? G.time : menuT) * 2.5 + x * 0.1) * 0.3;
      ctx.fillStyle = `rgba(160,80,255,${0.22 * p})`; ctx.beginPath(); ctx.ellipse(x, y, 6, 15, 0.5, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(5,0,15,.85)'; ctx.beginPath(); ctx.ellipse(x, y, 2.2, 10, 0.5, 0, TAU); ctx.fill();
      break;
    }
    case 'obelisk':
      ctx.fillStyle = 'rgba(40,30,80,.75)'; ctx.beginPath(); ctx.moveTo(x - 5, y + 6); ctx.lineTo(x - 3, y - 14); ctx.lineTo(x, y - 18); ctx.lineTo(x + 3, y - 14); ctx.lineTo(x + 5, y + 6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(200,140,255,.5)'; ctx.fillRect(x - 0.8, y - 10, 1.6, 8);
      break;
    case 'starshard':
      ctx.fillStyle = 'rgba(230,220,255,.4)'; ctx.beginPath();
      ctx.moveTo(x, y - 6); ctx.lineTo(x + 1.6, y - 1.6); ctx.lineTo(x + 6, y); ctx.lineTo(x + 1.6, y + 1.6); ctx.lineTo(x, y + 6); ctx.lineTo(x - 1.6, y + 1.6); ctx.lineTo(x - 6, y); ctx.lineTo(x - 1.6, y - 1.6); ctx.fill();
      break;
    // Trono del Caos
    case 'chain':
      ctx.strokeStyle = 'rgba(140,120,110,.4)'; ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.ellipse(x - 12 + i * 7, y + (i % 2) * 2, 4, 2.5, i % 2 ? 0.5 : -0.5, 0, TAU); ctx.stroke(); }
      break;
    case 'pillar':
      ctx.fillStyle = 'rgba(50,20,24,.8)'; ctx.fillRect(x - 6, y - 14, 12, 20);
      ctx.fillStyle = 'rgba(70,30,34,.8)'; ctx.fillRect(x - 8, y - 16, 16, 4); ctx.fillRect(x - 8, y + 4, 16, 4);
      ctx.strokeStyle = 'rgba(255,60,40,.35)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x - 2, y - 12); ctx.lineTo(x + 2, y - 4); ctx.lineTo(x - 1, y + 3); ctx.stroke();
      break;
    case 'snow':
      ctx.fillStyle = 'rgba(220, 240, 255, .14)'; ctx.beginPath();
      ctx.arc(x, y, 2, 0, TAU); ctx.arc(x + 9, y + 3, 1.5, 0, TAU); ctx.arc(x + 3, y + 9, 2.5, 0, TAU); ctx.fill(); break;
  }
}

function drawGround() {
  const map = G.map, S_ = 96;
  // Manchas suaves de terreno (más claras y más oscuras) para que el suelo no sea plano.
  const P = 260;
  for (let tx = Math.floor(camX / P) - 1; tx <= Math.floor((camX + CVW) / P) + 1; tx++) {
    for (let ty = Math.floor(camY / P) - 1; ty <= Math.floor((camY + CVH) / P) + 1; ty++) {
      const h = hash(tx + 911, ty - 377);
      if (h % 3 === 0) continue;
      ctx.fillStyle = h % 3 === 1 ? map.grid : 'rgba(0,0,0,.12)';
      ctx.globalAlpha = h % 3 === 1 ? 0.35 : 1;
      ctx.beginPath();
      ctx.ellipse(tx * P + (h >>> 6) % P, ty * P + (h >>> 14) % P, 60 + (h >>> 20) % 70, 30 + (h >>> 10) % 40, ((h >>> 3) % 6) * 0.5, 0, TAU);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  // Rejilla de puntos en lugar de líneas: da sensación de movimiento sin ensuciar.
  ctx.fillStyle = map.grid;
  for (let x = Math.floor(camX / S_) * S_; x < camX + CVW + S_; x += S_) {
    for (let y = Math.floor(camY / S_) * S_; y < camY + CVH + S_; y += S_) {
      ctx.fillRect(x - 3, y - 0.75, 6, 1.5); ctx.fillRect(x - 0.75, y - 3, 1.5, 6);
    }
  }
  const T = 150;
  for (let tx = Math.floor(camX / T) - 1; tx <= Math.floor((camX + CVW) / T) + 1; tx++) {
    for (let ty = Math.floor(camY / T) - 1; ty <= Math.floor((camY + CVH) / T) + 1; ty++) {
      const h = hash(tx, ty), kind = h % 7;
      if (kind > 2) continue;
      drawDecor(map.decor[kind], tx * T + (h >>> 8) % T, ty * T + (h >>> 16) % T, h);
    }
  }
}

// ---------- Estilo de dibujo: "tinta y luna" ----------
// Todo lleva contorno de tinta y la luz de la luna llega desde arriba a la izquierda:
// brillo arriba, sombra abajo. Así los sprites se leen bien sobre cualquier suelo oscuro.
const INK = '#16122b';
const FONT_D = '"Grenze Gotisch", Georgia, serif';
const FONT_U = 'Nunito, system-ui, sans-serif';
const _tones = new Map();
// k > 0 aclara hacia el blanco; k < 0 oscurece hacia la tinta.
function tone(hex, k) {
  if (typeof hex !== 'string' || hex[0] !== '#') return hex;
  const key = hex + k;
  let v = _tones.get(key);
  if (v) return v;
  let h = hex.slice(1);
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  const n = parseInt(h.slice(0, 6), 16);
  let r = n >> 16 & 255, g = n >> 8 & 255, b = n & 255;
  if (k > 0) { r += (255 - r) * k; g += (255 - g) * k; b += (255 - b) * k; }
  else { const t = -k; r += (22 - r) * t; g += (18 - g) * t; b += (43 - b) * t; }
  v = `rgb(${r | 0},${g | 0},${b | 0})`;
  _tones.set(key, v);
  return v;
}
// Mientras se dibuja un enemigo golpeado, todos sus colores pasan a blanco (el contorno no).
let FLASH = false;
const C = col => FLASH ? '#ffffff' : col;
function ink(w = 2) { ctx.lineWidth = w; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(); }
function paint(col, w = 2) { ctx.fillStyle = C(col); ctx.fill(); if (w) ink(w); }
function gloss(x, y, rx, ry, rot = -0.5, a = 0.45) {
  ctx.fillStyle = `rgba(255,255,255,${a})`;
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, TAU); ctx.fill();
}
// Línea con contorno: primero el trazo de tinta, luego el color encima.
function inkLine(col, w, draw) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); draw(); ctx.strokeStyle = INK; ctx.lineWidth = w + 2.4; ctx.stroke();
  ctx.beginPath(); draw(); ctx.strokeStyle = C(col); ctx.lineWidth = w; ctx.stroke();
}

function shadow(x, y, r) {
  ctx.fillStyle = 'rgba(4,3,14,.38)';
  ctx.beginPath(); ctx.ellipse(x, y + r * 0.95, r * 0.95, r * 0.32, 0, 0, TAU); ctx.fill();
}

// Ojos "monigote": óvalo de tinta con un brillo blanco.
function cuteEyes(ox, oy, s, gap) {
  ctx.fillStyle = INK;
  ctx.beginPath(); ctx.ellipse(ox - gap, oy, s * 0.62, s * 0.85, 0, 0, TAU); ctx.ellipse(ox + gap, oy, s * 0.62, s * 0.85, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(ox - gap - s * 0.18, oy - s * 0.3, s * 0.26, 0, TAU); ctx.arc(ox + gap - s * 0.18, oy - s * 0.3, s * 0.26, 0, TAU); ctx.fill();
}
// Ojos que brillan (monstruos): color propio con un punto blanco.
function glowEyes(ox, oy, s, gap, col, slant = 0) {
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.ellipse(ox - gap, oy, s, s * 0.7, slant, 0, TAU);
  ctx.ellipse(ox + gap, oy, s, s * 0.7, -slant, 0, TAU);
  ctx.fill();
  ctx.lineWidth = Math.max(1, s * 0.35); ctx.strokeStyle = INK; ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(ox - gap - s * 0.25, oy - s * 0.2, s * 0.3, 0, TAU); ctx.arc(ox + gap - s * 0.25, oy - s * 0.2, s * 0.3, 0, TAU); ctx.fill();
}
// Compatibilidad con los dibujos antiguos (eyes(x, y, tamaño, color de brillo)).
function eyes(ox, oy, s, glow) {
  if (glow) glowEyes(ox, oy, s * 0.8, s, glow);
  else cuteEyes(ox, oy, s, s);
}

// Patas articuladas de araña (enemigo y reina).
function spiderLegs(e, r, col, w) {
  for (let i = 0; i < 4; i++) {
    const k = Math.sin(e.wob * 2 + i * 1.3) * 0.22, y0 = -r * 0.2 + i * r * 0.22;
    for (const sd of [-1, 1]) {
      const kk = sd > 0 ? k : -k;
      inkLine(col, w, () => {
        ctx.moveTo(sd * r * 0.35, y0);
        ctx.lineTo(sd * r * (1.15 + i * 0.05), y0 - r * (0.75 - i * 0.18) + kk * r);
        ctx.lineTo(sd * r * (1.75 + i * 0.08), y0 + r * (0.35 + i * 0.12) + kk * r);
      });
    }
  }
}

// Está avisando de un ataque (lobo o dragón preparando la embestida, calabaza con la mecha encendida).
const isWarn = e => e.mode === 1 || (e.bomb && e.fuse >= 0);
// Caché de sprites: cada enemigo común se dibuja una vez por fotograma de animación y luego
// se copia como imagen. Con cientos de monstruos en pantalla, redibujar los contornos cuesta mucho.
// ---------- Sprites generados (Hugging Face / FLUX) ----------
// Si una imagen no carga, se usa el dibujo a mano de siempre.
// dir: hacia dónde mira la imagen original (1 derecha, -1 izquierda).
const HERO_IMG_DIR = { marc: 1, salim: 1, alex: 1, pol: 1, igor: -1, ivan: -1 };
// Enemigos: tamaño en radios (alto «h» o ancho «w»), color base de la imagen (para teñirla en cada mapa) y dirección.
// base: color de la imagen en el bosque (los demás mapas la tiñen); sin base, la imagen no se tiñe.
const ENEMY_IMG = {
  slime: { h: 2.6, base: '#5fd068', dir: -1 },
  murcielago: { w: 4.4, base: '#a77bf3', dir: 1 },
  espectro: { h: 2.7, base: '#7fd6ff', dir: -1 },
  bruto: { h: 3.0, base: '#ff6b5b', dir: -1 },
  escupidor: { h: 2.9, dir: -1 },
  brujo: { h: 3.0, dir: -1 },
  arana: { w: 4.0, dir: 1 },
  lobo: { w: 4.3, dir: -1 },
  calabaza: { h: 2.8, dir: 1 },
  golem: { h: 2.6, dir: 1 },
  invocador: { h: 3.0, dir: -1 },
  // Jefes: Reina Araña, Coloso de Obsidiana, Dragón de Hueso y Rey del Abismo.
  boss0: { w: 3.5, dir: 1 },
  boss1: { h: 3.1, dir: 1 },
  boss2: { w: 3.8, dir: 1 },
  boss3: { h: 3.3, dir: 1 },
};
const imgKey = e => (e.boss ? 'boss' + (e.variant ?? 3) : e.type);
const IMGS = {};
function loadImg(id) {
  const im = new Image();
  im.onload = () => {
    IMGS[id] = im; sprites.clear();
    if (!G && !$('select').classList.contains('hidden')) renderSelect();
  };
  im.src = `sprites/${id}.png?v=2`;
}
for (const id in HERO_IMG_DIR) loadImg(id);
for (const id in ENEMY_IMG) loadImg(id);
function hueOf(hex) {
  const n = parseInt(hex.slice(1, 7), 16), r = (n >> 16 & 255) / 255, gg = (n >> 8 & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), d = mx - mn;
  if (!d) return 0;
  const h = mx === r ? ((gg - b) / d) % 6 : mx === gg ? (b - r) / d + 2 : (r - gg) / d + 4;
  return h * 60;
}

const SPRITE_TYPES = new Set(['slime', 'murcielago', 'espectro', 'bruto', 'brujo', 'arana', 'lobo', 'calabaza', 'golem', 'invocador']);
const SPR_N = 32, SPR_P = 4 * Math.PI;   // todas las animaciones se repiten cada 4π de "wob"
// Hasta dónde llega cada sprite (en radios): mitad del ancho, arriba y abajo.
const SPR_EXT = {
  slime: [1.15, 1.05, 0.85], murcielago: [2.35, 1.4, 0.7], espectro: [1.1, 1.25, 1.35], bruto: [1.5, 1.6, 1.05],
  brujo: [1.85, 1.9, 1.15], arana: [2.0, 1.15, 1.3], lobo: [2.1, 1.5, 1.05], calabaza: [1.15, 1.35, 0.95],
  golem: [1.6, 1.1, 1.05], invocador: [1.75, 1.45, 1.55],
};
const sprites = new Map();
let sprK = 0;
function enemySprite(e, r, f, flash) {
  // Misma escala que la pantalla, para copiar el sprite píxel a píxel sin reescalarlo.
  const k = Math.min(window.devicePixelRatio || 1, 2) * ZOOM;
  if (k !== sprK) { sprites.clear(); sprK = k; }
  const im = IMGS[e.type], fit = ENEMY_IMG[e.type];
  const key = e.type + e.color + (r * 4 | 0) + '|' + (im ? 0 : f) + (flash ? 'f' : '');
  let s = sprites.get(key);
  if (s) return s;
  if (sprites.size > 1200) sprites.clear();
  if (im) {
    // Imagen: se escala una vez a la resolución de la pantalla, mirando a la derecha y teñida con el color del mapa.
    const dh = fit.h ? fit.h * r : fit.w * r * im.height / im.width, dw = dh * im.width / im.height;
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(dw * k)); c.height = Math.max(1, Math.round(dh * k));
    const pc = c.getContext('2d');
    if (fit.dir < 0) { pc.translate(c.width, 0); pc.scale(-1, 1); }
    const hr = fit.base && e.color ? ((hueOf(e.color) - hueOf(fit.base)) % 360 + 360) % 360 : 0;
    if (hr > 4 && hr < 356) pc.filter = `hue-rotate(${hr | 0}deg)`;
    pc.drawImage(im, 0, 0, c.width, c.height);
    pc.filter = 'none';
    if (flash) { pc.setTransform(1, 0, 0, 1, 0, 0); pc.globalCompositeOperation = 'source-atop'; pc.fillStyle = 'rgba(255,255,255,.85)'; pc.fillRect(0, 0, c.width, c.height); }
    s = { c, x: -dw / 2, y: r * 0.95 - dh, w: dw, h: dh };
    sprites.set(key, s);
    return s;
  }
  const [ex, et, eb] = SPR_EXT[e.type], pad = 4;
  const w = Math.ceil((ex * r + pad) * k) / k, top = Math.ceil((et * r + pad) * k) / k, bot = Math.ceil((eb * r + pad) * k) / k;
  const c = document.createElement('canvas');
  c.width = Math.round(w * 2 * k); c.height = Math.round((top + bot) * k);
  const pc = c.getContext('2d');
  pc.scale(k, k); pc.translate(w, top);
  const saved = ctx;
  ctx = pc; FLASH = flash;
  drawEnemyBody({ type: e.type, color: e.color, r, wob: f * SPR_P / SPR_N, warn: false, flash: flash ? 1 : 0 }, e.color, r, r * 0.25, 1, Math.max(1.8, Math.min(4, r * 0.14)), 0);
  ctx = saved; FLASH = false;
  if (!flash) {
    // Volumen: luz arriba a la izquierda y sombra abajo a la derecha, solo sobre el dibujo.
    pc.setTransform(1, 0, 0, 1, 0, 0);
    pc.globalCompositeOperation = 'source-atop';
    const sg = pc.createLinearGradient(0, 0, c.width * 0.7, c.height);
    sg.addColorStop(0, 'rgba(255,250,235,.22)'); sg.addColorStop(0.45, 'rgba(255,255,255,0)'); sg.addColorStop(1, 'rgba(12,6,32,.35)');
    pc.fillStyle = sg; pc.fillRect(0, 0, c.width, c.height);
    pc.globalCompositeOperation = 'source-over';
  }
  s = { c, x: -w, y: -top, w: w * 2, h: top + bot };
  sprites.set(key, s);
  return s;
}

// Animación de muerte: el enemigo se pone blanco, se aplasta contra el suelo y se desvanece.
function dieFx(e) {
  if (!(SPRITE_TYPES.has(e.type) || IMGS[e.type]) || G.effects.length > 260) return;
  G.effects.push({ type: 'die', x: e.x, y: e.y, et: e.type, color: e.color, r: e.r, wob: e.wob || 0, sd: e.x > G.p.x ? 1 : -1, life: 0.32, max: 0.32 });
}
function drawDie(f) {
  if (!inView(f.x, f.y, f.r * 3)) return;
  const k = f.life / f.max, q = 1 - k;
  const fr = Math.floor((((f.wob % SPR_P) + SPR_P) % SPR_P) / SPR_P * SPR_N) % SPR_N;
  const s = enemySprite({ type: f.et, color: f.color }, f.r, fr, k > 0.55);
  ctx.save();
  ctx.translate(f.x, f.y + f.r * 0.9);
  ctx.rotate(f.sd * q * 0.7);
  ctx.scale((1 + q * 0.5) * -f.sd, Math.max(0.05, 1 - q * 0.95));
  ctx.globalAlpha = Math.min(1, k * 2);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(s.c, s.x, s.y - f.r * 0.9, s.w, s.h);
  ctx.imageSmoothingEnabled = true;
  ctx.restore();
  ctx.globalAlpha = 1;
}

function drawEnemy(e) {
  if (G && G.online !== 'guest') e.warn = isWarn(e);
  shadow(e.x, e.y, e.r);
  const c = e.color, r = e.r, lw = Math.max(1.8, Math.min(4, r * 0.14));
  const look = e.x > camX + CVW / 2 ? -r * 0.25 : r * 0.25, sd = look > 0 ? 1 : -1;
  const t = G ? G.time : menuT;
  ctx.save();
  ctx.translate(e.x, e.y);
  if (e.boss && e.rage) {
    // Jefe enfurecido: aura roja que late.
    const k = 0.5 + 0.5 * Math.sin(t * 9);
    ctx.fillStyle = `rgba(255,40,60,${0.18 + 0.17 * k})`;
    ctx.beginPath(); ctx.arc(0, 0, r * (1.35 + 0.15 * k), 0, TAU); ctx.fill();
    ctx.strokeStyle = `rgba(255,90,90,${0.5 + 0.4 * k})`; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, r * (1.2 + 0.1 * k), 0, TAU); ctx.stroke();
  }
  const ik = imgKey(e), useImg = !!(IMGS[ik] && ENEMY_IMG[ik]);
  const charmed = e.charmT > 0 || e.charm;
  if (charmed) {
    // Enamorado: brillo rosa y se tambalea mareado.
    const k = 0.5 + 0.5 * Math.sin(t * 8 + (e.id || 0));
    ctx.fillStyle = `rgba(255,95,168,${0.22 + 0.18 * k})`;
    ctx.beginPath(); ctx.ellipse(0, 0, r * 1.5, r * 1.2, 0, 0, TAU); ctx.fill();
    ctx.rotate(Math.sin(t * 7 + (e.id || 0)) * 0.22);
  }
  if (G && ctx === mainCtx && (useImg || (!e.boss && !e.warn && SPRITE_TYPES.has(e.type)))) {
    const f = Math.floor((((e.wob % SPR_P) + SPR_P) % SPR_P) / SPR_P * SPR_N) % SPR_N;
    const s = enemySprite(useImg ? { type: ik, color: e.boss ? null : e.color } : e, r, f, e.flash > 0);
    if (useImg && e.warn) {
      // Avisa de un ataque (embestida, mecha encendida): brillo rojo que late.
      const k = 0.5 + 0.5 * Math.sin(t * 16);
      ctx.fillStyle = `rgba(255,50,50,${0.2 + 0.25 * k})`;
      ctx.beginPath(); ctx.ellipse(0, 0, r * 1.7, r * 1.25, 0, 0, TAU); ctx.fill();
      if (e.type === 'calabaza') {
        ctx.strokeStyle = 'rgba(255,90,60,.7)'; ctx.lineWidth = 2; ctx.setLineDash([6, 6]); ctx.lineDashOffset = -t * 30;
        ctx.beginPath(); ctx.arc(0, 0, ETYPES.calabaza.bomb.R, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      }
    }
    // Animación: aparece con un saltito, se balancea al andar y se aplasta al recibir un golpe.
    const pop = Math.min(1, (t - (e.born ?? -9)) / 0.28), sp = pop < 1 ? 1 + Math.sin(pop * Math.PI) * 0.25 - (1 - pop) * 0.9 : 1;
    const hitK = e.flash > 0 ? 1 : 0;
    let sx = sp * (1 + hitK * 0.16), sy = sp * (1 - hitK * 0.14) * (1 + Math.sin(e.wob * 2) * 0.035);
    if (useImg) {
      if (e.boss) { const q = Math.sin(t * 2.5) * 0.03; sx *= 1 - q; sy *= 1 + q; }
      // Con imagen: el slime se estira y se aplasta; el murciélago aletea.
      if (e.type === 'slime') { const q = Math.sin(e.wob * 2) * 0.09; sx *= 1 + q; sy *= 1 - q; }
      else if (e.type === 'espectro') ctx.translate(0, Math.sin(e.wob * 1.5) * r * 0.18);
      else if (e.type === 'murcielago') { sy *= 1 + Math.sin(e.wob * 5) * 0.13; ctx.translate(0, Math.sin(e.wob * 2.5) * r * 0.25); }
    }
    const pv = r * 0.9;
    ctx.translate(0, pv); ctx.rotate(Math.sin(e.wob) * 0.07); ctx.scale(sx * (sd < 0 ? -1 : 1), sy); ctx.translate(0, -pv);
    ctx.imageSmoothingEnabled = false;   // el sprite ya está a la escala de la pantalla
    ctx.drawImage(s.c, s.x, s.y, s.w, s.h);
    ctx.imageSmoothingEnabled = true;
  } else {
    FLASH = e.flash > 0;
    drawEnemyBody(e, c, r, look, sd, lw, t);
  }
  FLASH = false;
  if (charmed) {
    // Corazones que giran sobre la cabeza.
    for (let i = 0; i < 2; i++) {
      const a = t * 4 + i * Math.PI + (e.id || 0);
      heartPath(Math.cos(a) * r * 0.8, -r * 1.35 + Math.sin(a) * r * 0.25, Math.max(5, r * 0.32));
      ctx.fillStyle = '#ff5fa8'; ctx.fill(); ink(1.5);
    }
  }
  if (e.frz > 0) {
    ctx.fillStyle = 'rgba(170,230,255,.4)';
    ctx.beginPath(); ctx.arc(0, 0, r * 1.15, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(235,250,255,.85)'; ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI; ctx.moveTo(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5); ctx.lineTo(-Math.cos(a) * r * 0.5, -Math.sin(a) * r * 0.5); }
    ctx.stroke();
  }
  if (e.elite) {
    ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 2.5; ctx.setLineDash([8, 6]); ctx.lineDashOffset = -t * 20;
    ctx.beginPath(); ctx.arc(0, 0, r + 6, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    const bw = Math.max(28, r * 2);
    ctx.fillStyle = INK; rr(-bw / 2 - 2, -r - 20, bw + 4, 8, 4); ctx.fill();
    ctx.fillStyle = '#ffd34d'; rr(-bw / 2, -r - 18, Math.max(2, bw * Math.max(0, e.hp / e.maxHp)), 4, 2); ctx.fill();
  }
  ctx.restore();
}

function drawEnemyBody(e, c, r, look, sd, lw, t) {
  switch (e.type) {
    case 'slime': {
      const sq = Math.sin(e.wob) * 0.1, w = r * (1.05 + sq), h = r * (0.95 - sq);
      ctx.beginPath();
      ctx.moveTo(-w, r * 0.6);
      ctx.quadraticCurveTo(-w * 1.02, -h * 0.95, 0, -h);
      ctx.quadraticCurveTo(w * 1.02, -h * 0.95, w, r * 0.6);
      ctx.quadraticCurveTo(w * 0.5, r * 0.78, 0, r * 0.66);
      ctx.quadraticCurveTo(-w * 0.5, r * 0.78, -w, r * 0.6);
      paint(c, lw);
      ctx.fillStyle = C(tone(c, -0.28));
      ctx.beginPath(); ctx.ellipse(0, r * 0.5, w * 0.72, r * 0.12, 0, 0, TAU); ctx.fill();
      gloss(-w * 0.45, -h * 0.4, r * 0.24, r * 0.14);
      gloss(-w * 0.15, -h * 0.62, r * 0.07, r * 0.07, 0, 0.7);
      cuteEyes(look * 0.7, r * 0.02, r * 0.26, r * 0.3);
      ctx.strokeStyle = INK; ctx.lineWidth = lw * 0.7;
      ctx.beginPath(); ctx.arc(look * 0.7, r * 0.22, r * 0.12, 0.2, Math.PI - 0.2); ctx.stroke();
      break;
    }
    case 'murcielago': {
      const f = Math.sin(e.wob * 2) * 0.6, wc = tone(c, -0.3);
      for (const s of [-1, 1]) {
        const tip = [s * r * 2.25, -r * (0.75 + f)];
        const pts = [[s * r * 1.75, r * 0.45], [s * r * 1.15, r * 0.2], [s * r * 0.55, r * 0.45]];
        ctx.beginPath();
        ctx.moveTo(s * r * 0.5, -r * 0.35);
        ctx.quadraticCurveTo(s * r * 1.3, -r * (0.9 + f * 0.8), tip[0], tip[1]);
        let px = tip[0], py = tip[1];
        for (const [qx, qy] of pts) { ctx.quadraticCurveTo((px + qx) / 2, (py + qy) / 2 - r * 0.38, qx, qy); px = qx; py = qy; }
        ctx.closePath();
        paint(wc, lw * 0.85);
        ctx.strokeStyle = C(tone(c, 0.25)); ctx.lineWidth = 1;
        ctx.beginPath();
        for (const [qx, qy] of pts.slice(0, 2)) { ctx.moveTo(s * r * 0.6, -r * 0.3); ctx.lineTo(qx, qy - r * 0.05); }
        ctx.stroke();
      }
      // orejas
      ctx.beginPath();
      ctx.moveTo(-r * 0.7, -r * 0.4); ctx.lineTo(-r * 0.55, -r * 1.25); ctx.lineTo(-r * 0.15, -r * 0.75);
      ctx.moveTo(r * 0.7, -r * 0.4); ctx.lineTo(r * 0.55, -r * 1.25); ctx.lineTo(r * 0.15, -r * 0.75);
      paint(c, lw * 0.85);
      ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); paint(c, lw);
      ctx.fillStyle = C(tone(c, 0.3)); ctx.beginPath(); ctx.ellipse(0, r * 0.4, r * 0.5, r * 0.4, 0, 0, TAU); ctx.fill();
      gloss(-r * 0.45, -r * 0.45, r * 0.22, r * 0.12);
      glowEyes(look * 0.5, -r * 0.15, r * 0.22, r * 0.34, '#ffef5e', 0.3);
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.moveTo(look * 0.5 - r * 0.22, r * 0.3); ctx.lineTo(look * 0.5 - r * 0.12, r * 0.55); ctx.lineTo(look * 0.5 - r * 0.02, r * 0.3);
      ctx.moveTo(look * 0.5 + r * 0.02, r * 0.3); ctx.lineTo(look * 0.5 + r * 0.12, r * 0.55); ctx.lineTo(look * 0.5 + r * 0.22, r * 0.3); ctx.fill();
      break;
    }
    case 'espectro': {
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.arc(0, -r * 0.2, r, Math.PI, 0);
      ctx.lineTo(r, r * 0.7);
      for (let i = 1; i <= 4; i++) {
        const x0 = r - (i - 0.5) * (r / 2), x1 = r - i * (r / 2), wv = Math.sin(e.wob + i) * r * 0.12;
        ctx.quadraticCurveTo(x0, r * (1.15 + (i % 2) * 0.1) + wv, x1, r * 0.75);
      }
      ctx.closePath();
      paint(tone(c, 0.12), lw);
      ctx.globalAlpha = 1;
      ctx.fillStyle = C(tone(c, -0.15));
      ctx.beginPath(); ctx.ellipse(r * 0.35, r * 0.35, r * 0.35, r * 0.5, 0.3, 0, TAU); ctx.fill();
      gloss(-r * 0.45, -r * 0.65, r * 0.25, r * 0.13);
      // ojos huecos y boca
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.ellipse(look - r * 0.32, -r * 0.2, r * 0.17, r * 0.27, 0, 0, TAU);
      ctx.ellipse(look + r * 0.32, -r * 0.2, r * 0.17, r * 0.27, 0, 0, TAU);
      ctx.ellipse(look, r * 0.3, r * 0.12, r * 0.17, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#bfe8ff';
      ctx.beginPath(); ctx.arc(look - r * 0.32, -r * 0.22, r * 0.06, 0, TAU); ctx.arc(look + r * 0.32, -r * 0.22, r * 0.06, 0, TAU); ctx.fill();
      break;
    }
    case 'bruto': {
      const bone = '#efe3c2';
      // brazos
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * r * 1.05, r * 0.35 + Math.sin(e.wob + s) * r * 0.08, r * 0.38, 0, TAU); paint(tone(c, -0.15), lw); }
      // cuernos
      for (const s of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(s * r * 0.75, -r * 0.7);
        ctx.quadraticCurveTo(s * r * 1.25, -r * 1.0, s * r * 1.0, -r * 1.55);
        ctx.quadraticCurveTo(s * r * 0.75, -r * 1.05, s * r * 0.3, -r * 0.9);
        paint(bone, lw * 0.8);
      }
      rr(-r, -r, r * 2, r * 2, r * 0.55); paint(c, lw);
      ctx.fillStyle = C(tone(c, 0.25)); ctx.beginPath(); ctx.ellipse(0, r * 0.35, r * 0.6, r * 0.45, 0, 0, TAU); ctx.fill();
      // cinturón
      ctx.fillStyle = C('#4a2f22'); ctx.fillRect(-r * 0.98, r * 0.45, r * 1.96, r * 0.24);
      ctx.fillStyle = C('#e8b84a'); rr(-r * 0.16, r * 0.42, r * 0.32, r * 0.3, 2); ctx.fill();
      gloss(-r * 0.55, -r * 0.6, r * 0.25, r * 0.12);
      // cejas, ojos y colmillos
      glowEyes(look, -r * 0.3, r * 0.17, r * 0.32, '#ffe14d');
      ctx.strokeStyle = INK; ctx.lineWidth = lw;
      ctx.beginPath(); ctx.moveTo(look - r * 0.6, -r * 0.62); ctx.lineTo(look - r * 0.12, -r * 0.45); ctx.moveTo(look + r * 0.6, -r * 0.62); ctx.lineTo(look + r * 0.12, -r * 0.45); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(look - r * 0.38, r * 0.05); ctx.lineTo(look - r * 0.28, -r * 0.22); ctx.lineTo(look - r * 0.18, r * 0.05);
      ctx.moveTo(look + r * 0.18, r * 0.05); ctx.lineTo(look + r * 0.28, -r * 0.22); ctx.lineTo(look + r * 0.38, r * 0.05);
      paint(bone, lw * 0.6);
      break;
    }
    case 'escupidor': {
      // Planta carnívora con un tubo que apunta al jugador más cercano.
      const tg = (G && nearestPlayer(e.x, e.y)) || (G && G.p), a = tg ? Math.atan2(tg.y - e.y, tg.x - e.x) : 0;
      // hojas de la base
      for (const s of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(0, r * 0.6);
        ctx.quadraticCurveTo(s * r * 1.5, r * 0.2, s * r * 1.6, r * 0.95);
        ctx.quadraticCurveTo(s * r * 0.8, r * 1.05, 0, r * 0.6);
        paint('#3f7a2a', lw * 0.8);
      }
      ctx.save(); ctx.rotate(a);
      rr(r * 0.3, -r * 0.3, r * 1.05, r * 0.6, r * 0.2); paint('#5a8a2a', lw);
      ctx.beginPath(); ctx.ellipse(r * 1.35, 0, r * 0.18, r * 0.4, 0, 0, TAU); paint('#7fae3a', lw * 0.8);
      ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(r * 1.38, 0, r * 0.08, r * 0.22, 0, 0, TAU); ctx.fill();
      ctx.restore();
      const sq = Math.sin(e.wob) * 0.06;
      ctx.beginPath(); ctx.ellipse(0, 0, r * (1 + sq), r * (1 - sq), 0, 0, TAU); paint(c, lw);
      ctx.strokeStyle = C(tone(c, -0.3)); ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.ellipse(0, 0, r * 0.45, r * 0.95, 0, 0.6, Math.PI - 0.6); ctx.ellipse(0, 0, r * 0.45, r * 0.95, 0, Math.PI + 0.6, -0.6); ctx.stroke();
      ctx.fillStyle = C(tone(c, -0.25));
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(-r * 0.4 + i * r * 0.4, r * 0.55, r * 0.11, 0, TAU); ctx.fill(); }
      gloss(-r * 0.45, -r * 0.5, r * 0.22, r * 0.12);
      glowEyes(look * 0.6, -r * 0.2, r * 0.18, r * 0.3, '#fff36b');
      break;
    }
    case 'brujo': {
      // Hechicero encapuchado con un orbe brillante.
      const tip = -r * 1.75 + Math.sin(e.wob) * 2;
      ctx.beginPath();
      ctx.moveTo(-r * 1.05, r);
      ctx.quadraticCurveTo(-r * 0.95, -r * 0.2, -r * 0.2, -r * 1.1);
      ctx.quadraticCurveTo(-sd * r * 0.2, tip - r * 0.1, sd * r * 0.55, tip);
      ctx.quadraticCurveTo(r * 0.3, -r * 0.9, r * 0.95, -r * 0.2);
      ctx.quadraticCurveTo(r * 1.05, r * 0.4, r * 1.05, r);
      ctx.quadraticCurveTo(0, r * 1.2, -r * 1.05, r);
      paint(c, lw);
      ctx.fillStyle = C(tone(c, -0.35));
      ctx.beginPath(); ctx.moveTo(-r * 1.02, r * 0.75); ctx.quadraticCurveTo(0, r * 1.0, r * 1.02, r * 0.75); ctx.lineTo(r * 1.05, r); ctx.quadraticCurveTo(0, r * 1.2, -r * 1.05, r); ctx.fill();
      ctx.fillStyle = C('#ffe9a8');
      for (const [sx, sy] of [[-0.45, 0.45], [0.5, 0.2]]) { ctx.beginPath(); ctx.arc(sx * r, sy * r, r * 0.07, 0, TAU); ctx.fill(); }
      ctx.fillStyle = INK;
      ctx.beginPath(); ctx.ellipse(look * 0.3, -r * 0.2, r * 0.5, r * 0.45, 0, 0, TAU); ctx.fill();
      glowEyes(look * 0.4, -r * 0.2, r * 0.12, r * 0.18, '#ff9df5', 0.25);
      gloss(-r * 0.55, -r * 0.55, r * 0.18, r * 0.1);
      const ox = sd * r * 1.15, oy = -r * 0.15 + Math.sin(e.wob * 1.5) * 2;
      ctx.globalAlpha = 0.35; ctx.fillStyle = '#e3a6ff';
      ctx.beginPath(); ctx.arc(ox, oy, r * 0.6, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
      ctx.beginPath(); ctx.arc(ox, oy, r * 0.32, 0, TAU); paint('#f2d2ff', lw * 0.8);
      gloss(ox - r * 0.1, oy - r * 0.1, r * 0.1, r * 0.06, -0.5, 0.8);
      break;
    }
    case 'arana': {
      spiderLegs(e, r, tone(c, -0.45), Math.max(1.4, r * 0.13));
      ctx.beginPath(); ctx.ellipse(0, r * 0.4, r * 0.85, r * 0.75, 0, 0, TAU); paint(tone(c, -0.55), lw);
      ctx.fillStyle = C('#ff4d6a');
      ctx.beginPath(); ctx.moveTo(0, r * 0.15); ctx.lineTo(r * 0.18, r * 0.4); ctx.lineTo(0, r * 0.65); ctx.lineTo(-r * 0.18, r * 0.4); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -r * 0.4, r * 0.55, 0, TAU); paint(c, lw);
      gloss(-r * 0.2, -r * 0.65, r * 0.16, r * 0.09);
      ctx.fillStyle = '#ff4d6a';
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(look * 0.5 - r * 0.3 + i * r * 0.2, -r * 0.42 + (i === 0 || i === 3 ? r * 0.06 : 0), r * 0.08, 0, TAU); ctx.fill(); }
      break;
    }
    case 'lobo': {
      const run = Math.sin(e.wob * 2), fur = e.warn ? '#ff8f8f' : c;
      if (e.warn) { ctx.globalAlpha = 0.35; ctx.fillStyle = '#ff3d3d'; ctx.beginPath(); ctx.ellipse(0, 0, r * 1.9, r * 1.3, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
      // patas
      for (const [lx, ph] of [[-0.7, 0], [-0.35, 1], [0.35, 1], [0.7, 0]]) {
        const k = (ph ? run : -run) * r * 0.18;
        inkLine(tone(fur, -0.25), r * 0.22, () => { ctx.moveTo(sd * lx * r, r * 0.3); ctx.lineTo(sd * lx * r + k, r * 0.9); });
      }
      // cola
      ctx.beginPath(); ctx.moveTo(-sd * r * 0.95, -r * 0.05);
      ctx.quadraticCurveTo(-sd * r * 1.7, -r * 0.4 + Math.sin(e.wob) * 3, -sd * r * 1.9, -r * 0.9);
      ctx.quadraticCurveTo(-sd * r * 1.35, -r * 0.4, -sd * r * 0.9, r * 0.3);
      paint(tone(fur, -0.1), lw);
      ctx.beginPath(); ctx.ellipse(0, r * 0.05, r * 1.15, r * 0.68, 0, 0, TAU); paint(fur, lw);
      ctx.fillStyle = C(tone(fur, 0.35)); ctx.beginPath(); ctx.ellipse(sd * r * 0.2, r * 0.38, r * 0.7, r * 0.22, 0, 0, TAU); ctx.fill();
      // cabeza, hocico y orejas
      ctx.beginPath();
      ctx.moveTo(sd * r * 0.75, -r * 0.85); ctx.lineTo(sd * r * 0.85, -r * 1.45); ctx.lineTo(sd * r * 1.1, -r * 0.95);
      ctx.moveTo(sd * r * 1.15, -r * 0.9); ctx.lineTo(sd * r * 1.35, -r * 1.4); ctx.lineTo(sd * r * 1.45, -r * 0.7);
      paint(tone(fur, -0.15), lw * 0.8);
      ctx.beginPath(); ctx.arc(sd * r * 1.0, -r * 0.45, r * 0.58, 0, TAU); paint(fur, lw);
      ctx.beginPath(); ctx.ellipse(sd * r * 1.55, -r * 0.3, r * 0.42, r * 0.25, 0, 0, TAU); paint(tone(fur, 0.3), lw * 0.8);
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(sd * r * 1.92, -r * 0.36, r * 0.1, 0, TAU); ctx.fill();
      gloss(sd * r * 0.8, -r * 0.75, r * 0.16, r * 0.08, sd * -0.5);
      glowEyes(sd * r * 1.15, -r * 0.55, r * 0.12, 0, e.warn ? '#ff3d3d' : '#ffe14d');
      break;
    }
    case 'calabaza': {
      const blink = e.warn && Math.floor(t * 12) % 2 === 0;
      const body = blink ? '#fff4c2' : c;
      for (const k of [-0.48, 0.48, 0]) { ctx.beginPath(); ctx.ellipse(k * r, r * 0.05, r * (k ? 0.62 : 0.66), r * 0.85, 0, 0, TAU); paint(k ? tone(body, -0.12) : body, lw); }
      // tallo y hoja
      ctx.beginPath(); ctx.moveTo(-r * 0.12, -r * 0.7); ctx.quadraticCurveTo(-r * 0.1, -r * 1.2, r * 0.25, -r * 1.3); ctx.lineTo(r * 0.28, -r * 1.1); ctx.quadraticCurveTo(r * 0.1, -r * 1.05, r * 0.12, -r * 0.7);
      paint('#4f7a2a', lw * 0.8);
      ctx.beginPath(); ctx.ellipse(-r * 0.45, -r * 0.95, r * 0.3, r * 0.13, -0.5, 0, TAU); paint('#6aa23a', lw * 0.7);
      gloss(-r * 0.25, -r * 0.45, r * 0.12, r * 0.22, 0.2, 0.35);
      // cara tallada: brilla por dentro
      ctx.fillStyle = e.warn ? '#fff36b' : '#ffb347';
      ctx.strokeStyle = INK; ctx.lineWidth = lw * 0.7;
      ctx.beginPath(); ctx.moveTo(-r * 0.55, -r * 0.12); ctx.lineTo(-r * 0.28, -r * 0.45); ctx.lineTo(-r * 0.08, -r * 0.12); ctx.closePath();
      ctx.moveTo(r * 0.55, -r * 0.12); ctx.lineTo(r * 0.28, -r * 0.45); ctx.lineTo(r * 0.08, -r * 0.12); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-r * 0.55, r * 0.2);
      for (let i = 0; i <= 6; i++) ctx.lineTo(-r * 0.55 + i * r * 1.1 / 6, r * (i % 2 ? 0.42 : 0.24));
      ctx.lineTo(r * 0.45, r * 0.58); ctx.lineTo(-r * 0.45, r * 0.58); ctx.closePath();
      ctx.fill(); ctx.stroke();
      if (e.warn) {
        ctx.strokeStyle = 'rgba(255,90,60,.7)'; ctx.lineWidth = 2; ctx.setLineDash([6, 6]); ctx.lineDashOffset = -t * 30;
        ctx.beginPath(); ctx.arc(0, 0, ETYPES.calabaza.bomb.R, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      }
      break;
    }
    case 'golem': {
      // puños de piedra
      for (const s of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(s * r * 0.95, -r * 0.1); ctx.lineTo(s * r * 1.5, r * 0.05); ctx.lineTo(s * r * 1.45, r * 0.65); ctx.lineTo(s * r * 0.95, r * 0.6); ctx.closePath();
        paint(tone(c, -0.2), lw);
      }
      ctx.beginPath(); ctx.moveTo(-r, r); ctx.lineTo(-r * 1.05, -r * 0.3); ctx.lineTo(-r * 0.6, -r); ctx.lineTo(r * 0.6, -r); ctx.lineTo(r * 1.05, -r * 0.3); ctx.lineTo(r, r); ctx.closePath();
      paint(c, lw);
      // cara iluminada y lado en sombra
      ctx.fillStyle = C(tone(c, -0.2));
      ctx.beginPath(); ctx.moveTo(r * 0.6, -r); ctx.lineTo(r * 1.05, -r * 0.3); ctx.lineTo(r, r); ctx.lineTo(r * 0.45, r); ctx.closePath(); ctx.fill();
      ctx.fillStyle = C(tone(c, 0.2));
      ctx.beginPath(); ctx.moveTo(-r * 0.6, -r); ctx.lineTo(r * 0.6, -r); ctx.lineTo(r * 0.45, -r * 0.75); ctx.lineTo(-r * 0.5, -r * 0.75); ctx.closePath(); ctx.fill();
      // musgo
      ctx.fillStyle = C('#6aa86a');
      ctx.beginPath(); ctx.arc(-r * 0.35, -r * 0.92, r * 0.16, 0, TAU); ctx.arc(-r * 0.12, -r * 0.98, r * 0.12, 0, TAU); ctx.arc(r * 0.3, -r * 0.95, r * 0.1, 0, TAU); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = lw * 0.6;
      ctx.beginPath(); ctx.moveTo(-r * 0.3, -r * 0.7); ctx.lineTo(-r * 0.1, -r * 0.3); ctx.lineTo(-r * 0.4, r * 0.4); ctx.moveTo(r * 0.5, r * 0.1); ctx.lineTo(r * 0.2, r * 0.7); ctx.stroke();
      // núcleo de cristal
      const pulse = 0.7 + Math.sin(e.wob) * 0.3;
      ctx.globalAlpha = 0.35 * pulse; ctx.fillStyle = '#7fffd4';
      ctx.beginPath(); ctx.arc(0, r * 0.25, r * 0.45, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
      ctx.beginPath(); ctx.moveTo(0, r * 0.02); ctx.lineTo(r * 0.18, r * 0.25); ctx.lineTo(0, r * 0.5); ctx.lineTo(-r * 0.18, r * 0.25); ctx.closePath();
      paint('#7fffd4', lw * 0.6);
      ctx.fillStyle = '#7fffd4'; ctx.strokeStyle = INK; ctx.lineWidth = 1.2;
      ctx.fillRect(-r * 0.55 + look * 0.4, -r * 0.5, r * 0.35, r * 0.14); ctx.strokeRect(-r * 0.55 + look * 0.4, -r * 0.5, r * 0.35, r * 0.14);
      ctx.fillRect(r * 0.2 + look * 0.4, -r * 0.5, r * 0.35, r * 0.14); ctx.strokeRect(r * 0.2 + look * 0.4, -r * 0.5, r * 0.35, r * 0.14);
      break;
    }
    case 'invocador': {
      // círculo de invocación en el suelo
      ctx.save(); ctx.scale(1, 0.4); ctx.rotate(e.wob * 0.15);
      ctx.strokeStyle = 'rgba(127,255,224,.45)'; ctx.lineWidth = 2; ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.arc(0, r * 2.2, r * 1.6, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      ctx.restore();
      ctx.beginPath(); ctx.moveTo(-r * 0.95, r); ctx.lineTo(-r * 0.6, -r * 0.6); ctx.quadraticCurveTo(0, -r * 1.5, r * 0.6, -r * 0.6); ctx.lineTo(r * 0.95, r); ctx.quadraticCurveTo(0, r * 1.15, -r * 0.95, r);
      paint(c, lw);
      ctx.fillStyle = C(tone(c, -0.3));
      ctx.beginPath(); ctx.moveTo(-r * 0.12, -r * 0.2); ctx.lineTo(r * 0.12, -r * 0.2); ctx.lineTo(r * 0.2, r * 1.05); ctx.lineTo(-r * 0.2, r * 1.05); ctx.fill();
      ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(look * 0.3, -r * 0.3, r * 0.45, r * 0.4, 0, 0, TAU); ctx.fill();
      glowEyes(look * 0.4, -r * 0.3, r * 0.11, r * 0.18, '#7fffe0');
      gloss(-r * 0.45, -r * 0.6, r * 0.15, r * 0.08);
      // runas que giran a su alrededor
      for (let i = 0; i < 3; i++) {
        const a = e.wob * 0.5 + i / 3 * TAU, rx = Math.cos(a) * r * 1.55, ry = Math.sin(a) * r * 1.1 - r * 0.2;
        ctx.beginPath(); ctx.moveTo(rx, ry - 5); ctx.lineTo(rx + 3.5, ry); ctx.lineTo(rx, ry + 5); ctx.lineTo(rx - 3.5, ry); ctx.closePath();
        paint('#7fffe0', 1.4);
      }
      break;
    }
    case 'boss': {
      if (e.variant === 0) { drawQueen(e, c, r, look, lw); break; }
      if (e.variant === 2) { drawDragon(e, c, r, look, lw); break; }
      drawCrystalBoss(e, c, r, look, lw, t);
      break;
    }
  }
}

// Jefes con aspecto propio.
function drawQueen(e, c, r, look, lw) {
  spiderLegs(e, r * 1.15, tone(c, -0.4), r * 0.12);
  ctx.beginPath(); ctx.ellipse(0, r * 0.4, r * 1.05, r * 0.92, 0, 0, TAU); paint('#2c2640', lw);
  ctx.fillStyle = C(tone('#2c2640', 0.15));
  ctx.beginPath(); ctx.ellipse(-r * 0.4, r * 0.1, r * 0.3, r * 0.2, -0.5, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.moveTo(0, r * 0.05); ctx.lineTo(-r * 0.32, r * 0.42); ctx.lineTo(0, r * 0.8); ctx.lineTo(r * 0.32, r * 0.42); ctx.closePath();
  paint('#ff4d6a', lw * 0.7);
  ctx.beginPath(); ctx.arc(0, -r * 0.5, r * 0.6, 0, TAU); paint(c, lw);
  gloss(-r * 0.25, -r * 0.8, r * 0.18, r * 0.1);
  for (let i = 0; i < 6; i++) glowEyes(-r * 0.35 + i * r * 0.14 + look * 0.3, -r * 0.55 + (i % 2) * r * 0.12, r * 0.06, 0, '#ff4d6a');
  // colmillos
  ctx.beginPath(); ctx.moveTo(-r * 0.2, -r * 0.1); ctx.lineTo(-r * 0.12, r * 0.15); ctx.lineTo(-r * 0.04, -r * 0.08);
  ctx.moveTo(r * 0.2, -r * 0.1); ctx.lineTo(r * 0.12, r * 0.15); ctx.lineTo(r * 0.04, -r * 0.08);
  paint('#efe3c2', lw * 0.5);
  crown(0, -r * 1.0, r * 0.45, lw);
}
function crown(x, y, w, lw) {
  ctx.beginPath();
  ctx.moveTo(x - w, y + w * 0.15); ctx.lineTo(x - w * 0.85, y - w * 0.7); ctx.lineTo(x - w * 0.4, y - w * 0.2);
  ctx.lineTo(x, y - w * 0.95); ctx.lineTo(x + w * 0.4, y - w * 0.2); ctx.lineTo(x + w * 0.85, y - w * 0.7); ctx.lineTo(x + w, y + w * 0.15);
  ctx.closePath(); paint('#ffd75e', lw * 0.8);
  ctx.fillStyle = C('#ff4d6a'); ctx.beginPath(); ctx.arc(x, y - w * 0.15, w * 0.15, 0, TAU); ctx.fill();
  gloss(x - w * 0.55, y - w * 0.2, w * 0.15, w * 0.08, 0, 0.6);
}
// Coloso de Obsidiana y Rey del Abismo: una estrella de cristal con facetas.
function drawCrystalBoss(e, c, r, look, lw, t) {
  const n = 14, rot = e.wob * 0.15;
  if (e.final) {
    const g = ctx.createRadialGradient(0, 0, r * 0.6, 0, 0, r * 2);
    g.addColorStop(0, 'rgba(255,61,127,.35)'); g.addColorStop(1, 'rgba(255,61,127,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r * 2, 0, TAU); ctx.fill();
  }
  const pts = [];
  for (let i = 0; i < n * 2; i++) {
    const a = rot + i / (n * 2) * TAU, rad = i % 2 ? r * 0.88 : r * (1.3 + (i % 4 === 0 ? 0.1 : 0));
    pts.push([Math.cos(a) * rad, Math.sin(a) * rad]);
  }
  ctx.beginPath(); for (const [x, y] of pts) ctx.lineTo(x, y); ctx.closePath();
  paint(tone(c, -0.15), lw);
  // facetas: cada punta tiene una cara clara y otra oscura según la luz
  for (let i = 0; i < n * 2; i += 2) {
    const [px, py] = pts[i], [qx, qy] = pts[(i + 1) % (n * 2)];
    const lit = (px - py) < 0;
    ctx.fillStyle = C(lit ? tone(c, 0.3) : tone(c, -0.4));
    ctx.beginPath(); ctx.moveTo(px * 0.62, py * 0.62); ctx.lineTo(px, py); ctx.lineTo(qx, qy); ctx.closePath(); ctx.fill();
  }
  ctx.beginPath(); ctx.arc(0, 0, r * 0.75, 0, TAU); paint(e.final ? '#2a0a1e' : '#140e2a', lw);
  const pulse = 0.6 + Math.sin(t * 3) * 0.4;
  ctx.strokeStyle = C(tone(c, 0.2)); ctx.globalAlpha = 0.5 * pulse; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, r * 0.62, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1;
  glowEyes(look, -r * 0.1, r * 0.17, r * 0.24, '#ffd75e', 0.35);
  // boca
  ctx.strokeStyle = '#ffd75e'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(look - r * 0.3, r * 0.3);
  for (let i = 1; i <= 6; i++) ctx.lineTo(look - r * 0.3 + i * r * 0.1, r * (i % 2 ? 0.4 : 0.3));
  ctx.stroke();
  if (e.final) crown(0, -r * 1.15, r * 0.55, lw);
}
function drawDragon(e, c, r, look, lw) {
  const flap = Math.sin(e.wob * 0.8) * 0.3, sd = look > 0 ? 1 : -1, bone = '#e8dcc4';
  if (e.warn) {
    // Aviso de embestida: línea roja hacia donde va a cargar.
    ctx.strokeStyle = 'rgba(255,60,60,.5)'; ctx.lineWidth = r * 1.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(e.ca || 0) * 390, Math.sin(e.ca || 0) * 390); ctx.stroke(); ctx.lineCap = 'butt';
  }
  for (const w of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(w * r * 0.4, -r * 0.2);
    ctx.lineTo(w * r * 2.3, -r * (1.25 + flap));
    ctx.quadraticCurveTo(w * r * 2.0, -r * 0.3, w * r * 2.25, r * 0.5);
    ctx.quadraticCurveTo(w * r * 1.6, r * 0.05, w * r * 1.4, r * 0.55);
    ctx.quadraticCurveTo(w * r * 1.0, r * 0.15, w * r * 0.6, r * 0.45);
    ctx.closePath();
    paint('#3c2a26', lw);
    ctx.globalAlpha = 0.6; ctx.fillStyle = C(tone(c, -0.2));
    ctx.beginPath(); ctx.moveTo(w * r * 0.6, -r * 0.1); ctx.lineTo(w * r * 2.1, -r * (1.05 + flap)); ctx.lineTo(w * r * 1.6, r * 0.1); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1;
    inkLine(bone, r * 0.08, () => { ctx.moveTo(w * r * 0.45, -r * 0.2); ctx.lineTo(w * r * 2.3, -r * (1.25 + flap)); });
  }
  ctx.beginPath(); ctx.ellipse(0, r * 0.2, r * 0.85, r * 0.95, 0, 0, TAU); paint(bone, lw);
  ctx.strokeStyle = C('#6b5444'); ctx.lineWidth = lw * 0.9;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(0, r * (0.05 + i * 0.28), r * (0.62 - i * 0.08), r * 0.12, 0, 0.2, Math.PI - 0.2); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(0, -r * 0.5); ctx.lineTo(0, r * 1.0); ctx.stroke();
  // cráneo con cuernos
  for (const s of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(s * r * 0.35, -r * 1.0); ctx.quadraticCurveTo(s * r * 0.9, -r * 1.3, s * r * 0.75, -r * 1.75); ctx.quadraticCurveTo(s * r * 0.55, -r * 1.3, s * r * 0.1, -r * 1.15);
    paint('#5a4a3a', lw * 0.8);
  }
  ctx.beginPath(); ctx.ellipse(sd * r * 0.2, -r * 0.75, r * 0.6, r * 0.5, 0, 0, TAU); paint('#f2e8d2', lw);
  ctx.beginPath(); ctx.ellipse(sd * r * 0.55, -r * 0.55, r * 0.38, r * 0.25, 0, 0, TAU); paint('#f2e8d2', lw * 0.8);
  ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(sd * r * 0.1, -r * 0.8, r * 0.2, r * 0.17, 0, 0, TAU); ctx.ellipse(sd * r * 0.45, -r * 0.8, r * 0.16, r * 0.15, 0, 0, TAU); ctx.fill();
  glowEyes(sd * r * 0.1, -r * 0.8, r * 0.09, 0, e.warn ? '#ff3d3d' : c);
  glowEyes(sd * r * 0.45, -r * 0.8, r * 0.08, 0, e.warn ? '#ff3d3d' : c);
}

// ---------- Armas en la mano ----------
// Dibuja el arma principal en coordenadas locales: el cañón apunta hacia +x y `u` es la unidad de tamaño.
function drawHeldWeapon(id, u, t) {
  const lw = Math.max(1.2, u * 0.35);
  const box = (x, y, w, h, col, rad = u * 0.4) => { rr(x * u, y * u, w * u, h * u, rad); paint(col, lw); };
  switch (id) {
    case 'revolver':
      box(0, -1.1, 10, 2.2, '#c9ced8');
      ctx.beginPath(); ctx.arc(2.6 * u, 0, 2.1 * u, 0, TAU); paint('#8a909e', lw);
      box(-2.2, -0.4, 3, 4.2, '#7a4b2a', u * 0.9);
      break;
    case 'escopeta':
      box(-5, -1.2, 6, 3, '#7a4b2a', u);
      box(0, -1.3, 14, 2.1, '#3b4050');
      box(4, 0.5, 5, 1.8, '#9a6a3a');
      break;
    case 'subfusil':
      box(-1, -1.6, 10, 3.2, '#2f4858');
      box(4, 1.2, 2, 4.2, '#1c2b35', u * 0.3);
      box(-1, 1, 2.4, 3.2, '#1c2b35', u * 0.3);
      box(9, -0.8, 3, 1.6, '#5a6a78', u * 0.3);
      break;
    case 'francotirador':
      box(-5, -1.2, 7, 3, '#4a3a2a', u);
      box(1, -1, 17, 2, '#3b4050');
      box(3, -3.6, 7, 2.2, '#22252e', u * 0.8);
      ctx.fillStyle = '#9dffef'; ctx.beginPath(); ctx.arc(10 * u, -2.5 * u, u * 0.8, 0, TAU); ctx.fill();
      break;
    case 'katana':
      box(-4, -0.9, 5, 1.8, '#7a1f2b', u * 0.5);
      ctx.beginPath(); ctx.ellipse(1.2 * u, 0, u * 0.7, u * 2.1, 0, 0, TAU); paint('#e8b84a', lw);
      ctx.beginPath(); ctx.moveTo(1.8 * u, -0.8 * u); ctx.quadraticCurveTo(10 * u, -1.6 * u, 18 * u, -2.8 * u); ctx.quadraticCurveTo(10 * u, 0.4 * u, 1.8 * u, 0.8 * u); ctx.closePath();
      paint('#e8eef8', lw);
      ctx.strokeStyle = 'rgba(160,190,230,.9)'; ctx.lineWidth = u * 0.4;
      ctx.beginPath(); ctx.moveTo(3 * u, -0.1 * u); ctx.quadraticCurveTo(10 * u, -0.6 * u, 16 * u, -2.2 * u); ctx.stroke();
      break;
    case 'lanzacohetes':
      box(-4, -2.4, 16, 4.8, '#5d6b3a', u * 1.2);
      box(2, 2, 2.2, 3.4, '#3a4226', u * 0.4);
      ctx.beginPath(); ctx.moveTo(12 * u, -1.8 * u); ctx.lineTo(16 * u, 0); ctx.lineTo(12 * u, 1.8 * u); ctx.closePath(); paint('#e74c3c', lw);
      ctx.fillStyle = '#ffe14d'; ctx.fillRect(-1 * u, -2.4 * u, 1.2 * u, 4.8 * u);
      break;
    case 'espada_pixel': {
      const px = (x, y, col) => { ctx.fillStyle = col; ctx.fillRect(x * u * 1.6, y * u * 1.6, u * 1.6 + 0.5, u * 1.6 + 0.5); };
      ctx.save(); ctx.rotate(-0.6);
      for (let i = -2; i <= 0; i++) px(i, -0.5, '#6b4a2a');
      px(1, -1.5, '#3a3a3a'); px(1, -0.5, '#3a3a3a'); px(1, 0.5, '#3a3a3a');
      for (let i = 2; i <= 8; i++) { px(i, -0.5, '#4de1ff'); if (i < 8) px(i, i % 2 ? -1.5 : 0.5, '#a8f5ff'); }
      ctx.strokeStyle = INK; ctx.lineWidth = lw; ctx.strokeRect(-2 * u * 1.6, -1.5 * u * 1.6, 11 * u * 1.6, 3 * u * 1.6);
      ctx.restore();
      break;
    }
    case 'shuriken':
      ctx.save(); ctx.translate(3 * u, 0); ctx.rotate(t * 8);
      ctx.beginPath();
      for (let i = 0; i < 8; i++) { const rad = i % 2 ? u * 1.2 : u * 4, a = i / 8 * TAU; ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad); }
      ctx.closePath(); paint('#cfd8dc', lw);
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(0, 0, u * 0.8, 0, TAU); ctx.fill();
      ctx.restore();
      break;
    case 'escudo': {
      ctx.save(); ctx.translate(2.5 * u, 0);
      const rs = [[4.2, "#c62828"], [3.2, "#f5f5f5"], [2.2, "#c62828"], [1.4, "#1565c0"]];
      rs.forEach(([k, col], i) => { ctx.beginPath(); ctx.arc(0, 0, k * u, 0, TAU); ctx.fillStyle = col; ctx.fill(); if (!i) ink(lw); });
      ctx.fillStyle = '#fff'; ctx.beginPath();
      for (let i = 0; i < 10; i++) { const rad = i % 2 ? u * 0.6 : u * 1.4, a = -Math.PI / 2 + i / 10 * TAU; ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad); }
      ctx.fill();
      gloss(-2.5 * u, -2.5 * u, u * 1.2, u * 0.6, -0.7, 0.4);
      ctx.restore();
      break;
    }
    case 'martillo':
      box(-3, -0.8, 13, 1.6, '#3a2a22', u * 0.4);
      box(8, -4.2, 6, 8.4, '#3c3f4a', u * 0.8);
      ctx.beginPath(); ctx.moveTo(14 * u, -3 * u); ctx.lineTo(16.5 * u, 0); ctx.lineTo(14 * u, 3 * u); paint('#3c3f4a', lw);
      ctx.fillStyle = '#6fffb0'; ctx.fillRect(10 * u, -2.6 * u, 2 * u, 1 * u); ctx.fillRect(10 * u, 1.6 * u, 2 * u, 1 * u);
      break;
    case 'onda_ki': {
      const p = 0.75 + Math.sin(t * 10) * 0.25;
      ctx.globalAlpha = 0.45; ctx.fillStyle = '#7fdbff';
      ctx.beginPath(); ctx.arc(3 * u, 0, 5 * u * p, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
      ctx.beginPath(); ctx.arc(3 * u, 0, 2.6 * u * p, 0, TAU); paint('#e8fbff', lw);
      break;
    }
    case 'nichirin':
      box(-4, -0.9, 5, 1.8, '#1f2a44', u * 0.5);
      ctx.beginPath(); ctx.arc(1.2 * u, 0, u * 1.6, 0, TAU); paint('#2a2a2a', lw);
      ctx.beginPath(); ctx.moveTo(1.8 * u, -0.8 * u); ctx.quadraticCurveTo(10 * u, -1.4 * u, 18 * u, -2.4 * u); ctx.quadraticCurveTo(10 * u, 0.4 * u, 1.8 * u, 0.8 * u); ctx.closePath();
      paint('#3fa7e8', lw);
      ctx.strokeStyle = 'rgba(220,245,255,.9)'; ctx.lineWidth = u * 0.4;
      ctx.beginPath(); ctx.moveTo(3 * u, -0.5 * u); ctx.quadraticCurveTo(10 * u, -1 * u, 16 * u, -2 * u); ctx.stroke();
      break;
    case 'gomu':
      ctx.beginPath(); ctx.arc(3 * u, 0, u * 3, 0, TAU); paint('#f0c8a0', lw);
      ctx.strokeStyle = INK; ctx.lineWidth = lw * 0.6;
      ctx.beginPath(); ctx.moveTo(4 * u, -2 * u); ctx.lineTo(4 * u, 2 * u); ctx.stroke();
      break;
    case 'destello': {
      const p = 0.7 + Math.sin(t * 12) * 0.3;
      ctx.globalAlpha = 0.5; ctx.fillStyle = '#ff2d55';
      ctx.beginPath(); ctx.arc(3 * u, 0, 4.5 * u * p, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
      ctx.beginPath(); ctx.arc(3 * u, 0, u * 2.8, 0, TAU); paint('#1a1024', lw);
      ctx.strokeStyle = '#ff2d55'; ctx.lineWidth = u * 0.6;
      ctx.beginPath(); ctx.moveTo(1 * u, -2 * u); ctx.lineTo(3.5 * u, 0); ctx.lineTo(2 * u, 0.5 * u); ctx.lineTo(4.5 * u, 2.5 * u); ctx.stroke();
      break;
    }
    case 'balon':
      ctx.save(); ctx.translate(3.5 * u, 0); ctx.rotate(t * 3);
      ctx.beginPath(); ctx.arc(0, 0, 3.4 * u, 0, TAU); paint('#ffffff', lw);
      ctx.fillStyle = INK; ctx.beginPath();
      for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i / 5 * TAU; ctx.lineTo(Math.cos(a) * u * 1.3, Math.sin(a) * u * 1.3); }
      ctx.fill(); ctx.restore();
      break;
    default: // pistola
      box(0, -1.4, 8.5, 2.8, '#3b4050');
      box(0.3, 0.6, 2.6, 4, '#7a4b2a', u * 0.6);
      ctx.fillStyle = '#ffe9a8'; ctx.fillRect(7 * u, -1.4 * u, 1 * u, 1 * u);
  }
}

/* Dibuja a un personaje; se usa en el juego y en los retratos del menú.
   face: { x, y, side, walk, wpn (id del arma principal), aim (ángulo) }. */
function drawHero(x, y, r, ch, face, bob, glow = true) {
  if (IMGS[ch.id]) { drawHeroImg(x, y, r, ch, face, glow); return; }
  drawHeroVector(x, y, r, ch, face, bob, glow);
}
// Personaje con imagen: salta al andar, se inclina hacia donde va, respira quieto y lleva el arma en la mano.
function drawHeroImg(x, y, r, ch, face, glow) {
  const im = IMGS[ch.id], tt = G ? G.time : menuT;
  const sd = face.side || (face.x >= 0 ? 1 : -1), walk = face.walk || 0, mv = face.mv ? 1 : 0;
  const H_ = r * 4.1 * (ch.tall ? 1.15 : 1), W_ = H_ * im.width / im.height;
  const feet = y + r * 0.95;
  if (glow) {
    const lg = ctx.createRadialGradient(x, y, r * 0.3, x, y, r * 2.6);
    lg.addColorStop(0, 'rgba(255,236,190,.16)'); lg.addColorStop(1, 'rgba(255,236,190,0)');
    ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(x, y, r * 2.6, 0, TAU); ctx.fill();
  }
  const hop = mv * Math.abs(Math.sin(walk)) * r * 0.22;
  const land = mv * (1 - Math.abs(Math.sin(walk))) * 0.06;
  const breath = (1 - mv) * Math.sin(tt * 2.4 + ch.id.length) * 0.025;
  const sy = 1 + breath - land, sx = 1 - breath * 0.6 + land * 0.8;
  const tilt = mv * (sd * 0.07 + Math.sin(walk) * 0.06);
  const wpn = face.wpn, aim = face.aim ?? Math.atan2(face.y || 0, face.x || 1);
  const drawWpn = () => {
    const hx = x + Math.cos(aim) * r * 0.85, hy = feet - hop - H_ * 0.36 + Math.sin(aim) * r * 0.35;
    ctx.save(); ctx.translate(hx, hy); ctx.rotate(aim);
    if (Math.cos(aim) < 0) ctx.scale(1, -1);
    drawHeldWeapon(wpn, r * 0.12, tt);
    ctx.restore();
  };
  if (wpn && Math.sin(aim) < -0.3) drawWpn();
  ctx.save();
  ctx.translate(x, feet - hop);
  ctx.rotate(tilt);
  ctx.scale(sx * sd * (HERO_IMG_DIR[ch.id] || 1), sy);
  ctx.drawImage(im, -W_ / 2, -H_, W_, H_);
  ctx.restore();
  if (wpn && Math.sin(aim) >= -0.3) drawWpn();
}

function drawHeroVector(x, y, r, ch, face, bob, glow = true) {
  const sd = face.side || (face.x >= 0 ? 1 : -1);
  const wide = ch.wide || 1, tall = ch.tall || 1, lw = Math.max(1.4, r * 0.13);
  const walk = face.walk || 0, stepA = Math.sin(walk) * r * 0.22;
  const hr = r * 0.78;                          // radio de la cabeza
  const bodyH = r * 0.85 * tall, bodyW = r * 0.78 * wide;
  const feetY = y + r * 0.92;
  const bodyTop = feetY - r * 0.18 - bodyH + bob * 0.5;
  const cy = bodyTop - hr * 0.55 + bob;        // centro de la cabeza
  const skin = ch.body, cloth = ch.cloak, hat = ch.hood;
  const tt = G ? G.time : menuT;
  if (glow) {
    // luz de farol alrededor del héroe
    const lg = ctx.createRadialGradient(x, y, r * 0.3, x, y, r * 2.6);
    lg.addColorStop(0, 'rgba(255,236,190,.16)'); lg.addColorStop(1, 'rgba(255,236,190,0)');
    ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(x, y, r * 2.6, 0, TAU); ctx.fill();
  }
  // capa que ondea por detrás
  ctx.beginPath();
  ctx.moveTo(x - bodyW * 0.85, bodyTop + r * 0.1);
  ctx.quadraticCurveTo(x - sd * r * 0.9, feetY - r * 0.1 + Math.sin(walk * 0.5) * 2, x - sd * r * 0.6 - stepA * 0.3, feetY + r * 0.05);
  ctx.lineTo(x + bodyW * 0.85 - sd * r * 0.3, feetY - r * 0.05);
  ctx.lineTo(x + bodyW * 0.85, bodyTop + r * 0.1);
  ctx.closePath(); paint(tone(cloth, -0.35), lw);
  // pies
  for (const s of [-1, 1]) {
    ctx.beginPath(); ctx.ellipse(x + s * bodyW * 0.45 + s * stepA * 0.5 * sd, feetY - Math.max(0, s * Math.sin(walk)) * r * 0.12, r * 0.26, r * 0.17, 0, 0, TAU);
    paint('#2b2238', lw * 0.8);
  }
  // cuerpo (túnica)
  ctx.beginPath();
  ctx.moveTo(x - bodyW * 0.7, bodyTop);
  ctx.quadraticCurveTo(x - bodyW * 1.08, bodyTop + bodyH * 0.6, x - bodyW, bodyTop + bodyH);
  ctx.quadraticCurveTo(x, bodyTop + bodyH * 1.12, x + bodyW, bodyTop + bodyH);
  ctx.quadraticCurveTo(x + bodyW * 1.08, bodyTop + bodyH * 0.6, x + bodyW * 0.7, bodyTop);
  ctx.closePath(); paint(cloth, lw);
  ctx.fillStyle = tone(cloth, -0.3);
  ctx.fillRect(x - bodyW * 0.98, bodyTop + bodyH * 0.55, bodyW * 1.96, Math.max(1.5, bodyH * 0.14));
  ctx.fillStyle = '#e8b84a'; ctx.fillRect(x - r * 0.1, bodyTop + bodyH * 0.53, r * 0.2, Math.max(1.5, bodyH * 0.18));
  gloss(x - bodyW * 0.45, bodyTop + bodyH * 0.25, bodyW * 0.2, bodyH * 0.12, -0.3, 0.25);
  // arma principal: detrás de la cabeza si apunta hacia arriba
  const wpn = face.wpn, aim = face.aim ?? Math.atan2(face.y || 0, face.x || 1);
  const drawWpn = () => {
    const hx = x + Math.cos(aim) * r * 0.8, hy = bodyTop + bodyH * 0.45 + Math.sin(aim) * r * 0.35;
    ctx.save(); ctx.translate(hx, hy); ctx.rotate(aim);
    if (Math.cos(aim) < 0) ctx.scale(1, -1);
    drawHeldWeapon(wpn, r * 0.12, tt);
    ctx.restore();
    ctx.beginPath(); ctx.arc(hx, hy, r * 0.2, 0, TAU); paint(skin, lw * 0.8);
  };
  if (wpn && Math.sin(aim) < -0.3) drawWpn();
  // cabeza
  ctx.beginPath(); ctx.ellipse(x, cy, hr * Math.min(1.15, wide * 1.05), hr, 0, 0, TAU); paint(skin, lw);
  gloss(x - hr * 0.4, cy - hr * 0.45, hr * 0.25, hr * 0.14, -0.5, 0.4);
  ctx.fillStyle = 'rgba(255,120,140,.35)';
  ctx.beginPath(); ctx.ellipse(x + face.x * hr * 0.3 - hr * 0.5, cy + hr * 0.35, hr * 0.18, hr * 0.1, 0, 0, TAU); ctx.ellipse(x + face.x * hr * 0.3 + hr * 0.5, cy + hr * 0.35, hr * 0.18, hr * 0.1, 0, 0, TAU); ctx.fill();
  drawHat(ch, x, cy, hr, sd, face, lw, hat);
  const ex = x + face.x * hr * 0.35, ey = cy + hr * 0.1 + (face.y || 0) * hr * 0.15;
  cuteEyes(ex, ey, hr * 0.3, hr * 0.3);
  if (ch.acc === 'cool') {
    const e = hr * 0.3;
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.ellipse(ex - e, ey, e * 1.1, e * 0.8, 0, 0, TAU); ctx.ellipse(ex + e, ey, e * 1.1, e * 0.8, 0, 0, TAU); ctx.fill();
    ctx.fillRect(ex - e * 0.3, ey - e * 0.35, e * 0.6, e * 0.3);
    ctx.fillStyle = 'rgba(160,220,255,.7)';
    ctx.fillRect(ex - e * 1.5, ey - e * 0.45, e * 0.5, e * 0.22);
    ctx.fillRect(ex + e * 0.55, ey - e * 0.45, e * 0.5, e * 0.22);
  }
  if (wpn && Math.sin(aim) >= -0.3) drawWpn();
}

// Sombreros y accesorios. r aquí es el radio de la cabeza; cy, su centro.
function drawHat(ch, x, cy, r, sd, face, lw, hat) {
  const w = r * Math.min(1.15, (ch.wide || 1) * 1.05);
  switch (ch.acc) {
    case 'hood':
      ctx.beginPath(); ctx.arc(x, cy - 2, r + 1, Math.PI * 1.05, Math.PI * 1.95); paint(hat, lw); break;
    case 'helm':
      ctx.beginPath(); ctx.arc(x, cy - 1, r + 1.5, Math.PI, 0); ctx.closePath(); paint(hat, lw);
      ctx.fillStyle = '#c9d1e0'; ctx.fillRect(x - 1.5, cy - r - 6, 3, 7); break;
    case 'band': {
      ctx.beginPath(); ctx.rect(x - w, cy - r * 0.55, w * 2, r * 0.3); paint(hat, lw * 0.8);
      ctx.beginPath(); ctx.moveTo(x - sd * w, cy - r * 0.45); ctx.lineTo(x - sd * (w + 9), cy - r * 0.1); ctx.lineTo(x - sd * (w + 7), cy - r * 0.7); ctx.closePath(); paint(hat, lw * 0.8); break;
    }
    case 'flame': {
      ctx.beginPath(); ctx.arc(x, cy - 2, r + 1, Math.PI * 1.1, Math.PI * 1.9); paint(hat, lw);
      const fl = Math.sin(performance.now() / 90) * 2;
      ctx.beginPath(); ctx.moveTo(x - 5, cy - r + 1); ctx.quadraticCurveTo(x, cy - r - 14 - fl, x + 5, cy - r + 1); paint('#ffb02e', lw * 0.7);
      break;
    }
    case 'spark':
      ctx.beginPath(); ctx.arc(x, cy - 2, r + 1, Math.PI * 1.05, Math.PI * 1.95); paint(hat, lw);
      ctx.beginPath(); ctx.moveTo(x + 2, cy - r - 12); ctx.lineTo(x - 4, cy - r - 3); ctx.lineTo(x, cy - r - 3); ctx.lineTo(x - 2, cy - r + 4); ctx.lineTo(x + 4, cy - r - 6); ctx.lineTo(x, cy - r - 6); ctx.closePath(); paint('#ffe14d', lw * 0.6);
      break;
    case 'bucket': {
      // Un cubo puesto del revés, algo torcido.
      ctx.save(); ctx.translate(x, cy - r * 0.55); ctx.rotate(-0.18);
      ctx.beginPath();
      ctx.moveTo(-r * 1.0, r * 0.2); ctx.lineTo(-r * 0.72, -r * 0.85); ctx.lineTo(r * 0.72, -r * 0.85); ctx.lineTo(r * 1.0, r * 0.2);
      ctx.closePath(); paint(hat, lw);
      ctx.fillStyle = tone(hat, -0.25); ctx.fillRect(r * 0.3, -r * 0.8, r * 0.35, r * 0.95);
      ctx.strokeStyle = INK; ctx.lineWidth = lw * 0.6;
      ctx.beginPath(); ctx.moveTo(-r * 0.88, -r * 0.2); ctx.lineTo(r * 0.88, -r * 0.2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -r * 0.85, r * 0.5, Math.PI, 0); ctx.strokeStyle = '#6b737c'; ctx.lineWidth = lw * 0.8; ctx.stroke();
      gloss(-r * 0.45, -r * 0.5, r * 0.1, r * 0.25, 0.2, 0.5);
      ctx.restore();
      break;
    }
    case 'viking': {
      for (const s of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(x + s * w * 0.8, cy - r * 0.55);
        ctx.quadraticCurveTo(x + s * w * 1.55, cy - r * 1.05, x + s * w * 1.3, cy - r * 1.75);
        ctx.quadraticCurveTo(x + s * w * 1.15, cy - r * 1.1, x + s * w * 0.45, cy - r * 0.85);
        paint('#f2e6c9', lw * 0.8);
      }
      ctx.beginPath(); ctx.ellipse(x, cy - 2, w + 1.5, r + 1, 0, Math.PI, 0); ctx.closePath(); paint(hat, lw);
      ctx.beginPath(); ctx.rect(x - w - 1.5, cy - 4, (w + 1.5) * 2, 4); paint(tone(hat, -0.2), lw * 0.7);
      ctx.fillStyle = '#e8b84a'; ctx.beginPath(); ctx.arc(x, cy - r * 0.55, r * 0.12, 0, TAU); ctx.fill();
      gloss(x - w * 0.45, cy - r * 0.65, r * 0.25, r * 0.1, -0.3, 0.45);
      break;
    }
    case 'tophat': {
      // Chistera alta para parecer aún más alto.
      ctx.beginPath(); ctx.rect(x - w * 0.8, cy - r * 2.05, w * 1.6, r * 1.15); paint(hat, lw);
      ctx.fillStyle = '#c0392b'; ctx.fillRect(x - w * 0.8, cy - r * 1.15, w * 1.6, r * 0.22);
      ctx.beginPath(); ctx.ellipse(x, cy - r * 0.85, w * 1.3, r * 0.16, 0, 0, TAU); paint(hat, lw);
      gloss(x - w * 0.45, cy - r * 1.7, r * 0.08, r * 0.3, 0, 0.3);
      break;
    }
    case 'sailor': {
      // Gorro de marinero blanco con cinta azul.
      ctx.beginPath(); ctx.ellipse(x, cy - r * 0.6, w * 0.92, r * 0.52, 0, Math.PI, 0); ctx.closePath(); paint(hat, lw);
      ctx.beginPath(); ctx.rect(x - w * 1.05, cy - r * 0.68, w * 2.1, r * 0.26); paint(hat, lw * 0.8);
      ctx.fillStyle = '#1f3f7a'; ctx.fillRect(x - w * 0.95, cy - r * 0.86, w * 1.9, r * 0.15);
      ctx.fillStyle = '#e5536b'; ctx.beginPath(); ctx.arc(x, cy - r * 1.12, r * 0.12, 0, TAU); ctx.fill();
      break;
    }
    case 'cool': {
      // Tupé.
      ctx.beginPath();
      ctx.ellipse(x, cy - r * 0.32, w + 0.5, r * 0.72, 0, Math.PI, 0);
      ctx.moveTo(x - sd * w * 0.6, cy - r * 0.9);
      ctx.quadraticCurveTo(x + sd * w * 0.2, cy - r * 1.8, x + sd * w * 1.2, cy - r * 1.05);
      ctx.quadraticCurveTo(x + sd * w * 0.4, cy - r * 1.05, x + sd * w * 0.1, cy - r * 0.6);
      paint(hat, lw);
      gloss(x + sd * w * 0.3, cy - r * 1.15, r * 0.25, r * 0.08, sd * -0.4, 0.35);
      break;
    }
    case 'cap': {
      // Gorra con visera hacia donde mira.
      ctx.beginPath(); ctx.ellipse(x + sd * w * 0.9, cy - r * 0.36, w * 0.75, r * 0.17, 0, 0, TAU); paint(tone(hat, -0.2), lw * 0.8);
      ctx.beginPath(); ctx.ellipse(x, cy - r * 0.35, w + 1, r * 0.75, 0, Math.PI, 0); ctx.closePath(); paint(hat, lw);
      ctx.fillStyle = tone(hat, 0.4); ctx.beginPath(); ctx.arc(x, cy - r * 1.08, r * 0.12, 0, TAU); ctx.fill();
      break;
    }
  }
}

// Arma principal de un jugador (para dibujarla en su mano).
const mainWeaponOf = p => {
  const w = p.weapons && p.weapons.find(w => WEAPONS[w.id] && WEAPONS[w.id].main);
  return w ? w.id : p.startWeapon || 'basico';
};

function drawPlayers() {
  for (const p of G.players) {
    if (p.gone) continue;
    const bob = Math.sin(p.walk) * 1.5;
    const aim = p.aimA !== undefined && G.time - (p.aimT || 0) < 1.2 ? p.aimA : Math.atan2(p.face.y, p.face.x);
    const now = performance.now();
    if (p.walk !== p._lw) { p._lw = p.walk; p._mvT = now; }
    const face = { x: p.face.x, y: p.face.y, side: p.side, walk: p.walk, wpn: mainWeaponOf(p), aim, mv: now - (p._mvT || 0) < 120 };
    if (p.down) {
      // Jugador caído: fantasma con el anillo de reanimación.
      ctx.globalAlpha = 0.4;
      drawHero(p.x, p.y, p.r, p.ch, { x: face.x, y: face.y, side: face.side }, 0, false);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 12, 0, TAU); ctx.stroke();
      if (p.reviveT > 0) {
        ctx.strokeStyle = '#6fffb0';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 12, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, p.reviveT / REVIVE_TIME)); ctx.stroke();
      }
      ctx.font = `800 12px ${FONT_U}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.strokeText('💀 ' + pname(p), p.x, p.y - p.r - 26);
      ctx.fillStyle = '#fff'; ctx.fillText('💀 ' + pname(p), p.x, p.y - p.r - 26);
      continue;
    }
    if (p.inv > 0 && Math.floor(p.inv * 20) % 2 === 0) ctx.globalAlpha = 0.45;
    // anillo de color del jugador a sus pies
    if (G.coop) {
      ctx.strokeStyle = p.color; ctx.lineWidth = 2; ctx.globalAlpha *= 0.8;
      ctx.beginPath(); ctx.ellipse(p.x, p.y + p.r * 0.95, p.r * 1.1, p.r * 0.38, 0, 0, TAU); ctx.stroke();
      ctx.globalAlpha = p.inv > 0 && Math.floor(p.inv * 20) % 2 === 0 ? 0.45 : 1;
    }
    shadow(p.x, p.y, p.r);
    drawHero(p.x, p.y, p.r, p.ch, face, bob);
    if (p.slowT > 0) {
      ctx.strokeStyle = 'rgba(240,242,255,.75)'; ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI + 0.3; ctx.moveTo(p.x + Math.cos(a) * p.r * 1.2, p.y + Math.sin(a) * p.r * 1.2); ctx.lineTo(p.x - Math.cos(a) * p.r * 1.2, p.y - Math.sin(a) * p.r * 1.2); }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    const bw = 38, by = p.y + p.r + 10, k = Math.max(0, p.hp / p.maxHp);
    ctx.fillStyle = INK; rr(p.x - bw / 2 - 2, by - 2, bw + 4, 9, 4); ctx.fill();
    ctx.fillStyle = k > 0.3 ? '#5ef08f' : '#ff4d6a'; rr(p.x - bw / 2, by, Math.max(2, bw * k), 5, 2.5); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(p.x - bw / 2 + 2, by + 1, Math.max(0, bw * k - 4), 1.5);
    if (G.coop) {
      ctx.font = `800 11px ${FONT_U}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 3; ctx.strokeStyle = INK;
      const ny = p.y - p.r * (1.5 + (p.ch.tall ? 0.9 : 0)) - 12;
      ctx.strokeText(pname(p), p.x, ny);
      ctx.fillStyle = p.color; ctx.fillText(pname(p), p.x, ny);
    }
  }
}

function drawWeaponsWorld() {
  for (const p of G.players) {
    if (p.down) continue;
    for (const w of p.weapons) {
      if (w.id !== 'halo' || !w.R) continue;
      const pulse = 0.5 + Math.sin(G.time * 6) * 0.15;
      const g = ctx.createRadialGradient(p.x, p.y, w.R * 0.2, p.x, p.y, w.R);
      g.addColorStop(0, 'rgba(255,120,40,0)');
      g.addColorStop(1, w.evolved ? `rgba(255,215,94,${0.28 * pulse})` : `rgba(255,110,40,${0.25 * pulse})`);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(p.x, p.y, w.R, 0, TAU); ctx.fill();
      ctx.strokeStyle = w.evolved ? 'rgba(255,215,94,.5)' : 'rgba(255,130,60,.4)';
      ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x, p.y, w.R, 0, TAU); ctx.stroke();
    }
  }
}

function drawOrbs() {
  for (const p of G.players) {
    if (p.down) continue;
    for (const w of p.weapons) {
      if (w.id !== 'orbe' || !w.n) continue;
      for (let i = 0; i < w.n; i++) {
        const a = w.angle + i / w.n * TAU;
        const x = p.x + Math.cos(a) * w.R, y = p.y + Math.sin(a) * w.R;
        ctx.save();
        ctx.translate(x, y); ctx.rotate(a + Math.PI / 2);
        ctx.shadowColor = w.evolved ? '#ff5edc' : '#9dfcff'; ctx.shadowBlur = 12;
        ctx.fillStyle = w.evolved ? '#ffb3f0' : '#d9fdff';
        ctx.beginPath();
        ctx.moveTo(0, -w.br * 1.4); ctx.quadraticCurveTo(w.br, 0, 0, w.br * 1.4); ctx.quadraticCurveTo(-w.br * 0.3, 0, 0, -w.br * 1.4);
        ctx.fill();
        ctx.restore();
      }
    }
  }
}

function drawBullets() {
  const now = G.time;
  for (const b of G.bullets) {
    if (!inView(b.x, b.y, 40)) continue;
    if (b.kind === 'bala' && b.shape === 'ball') {
      ctx.save();
      ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - b.vx * 0.05, b.y - b.vy * 0.05);
      ctx.globalAlpha = 0.3; ctx.strokeStyle = '#fff'; ctx.lineWidth = b.r * 1.4; ctx.lineCap = 'round'; ctx.stroke();
      ctx.restore();
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(performance.now() / 80);
      ctx.beginPath(); ctx.arc(0, 0, b.r, 0, TAU); paint('#ffffff', 1.8);
      ctx.fillStyle = INK;
      ctx.beginPath();
      for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i / 5 * TAU; ctx.lineTo(Math.cos(a) * b.r * 0.38, Math.sin(a) * b.r * 0.38); }
      ctx.fill();
      for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i + 0.5) / 5 * TAU; ctx.beginPath(); ctx.arc(Math.cos(a) * b.r * 0.95, Math.sin(a) * b.r * 0.95, b.r * 0.28, 0, TAU); ctx.fill(); }
      ctx.restore();
      gloss(b.x - b.r * 0.35, b.y - b.r * 0.4, b.r * 0.3, b.r * 0.15, -0.5, 0.5);
    } else if (b.kind === 'bala' && b.shape === 'star') {
      ctx.save();
      ctx.translate(b.x, b.y); ctx.rotate(performance.now() / 50);
      ctx.beginPath();
      for (let i = 0; i < 8; i++) { const rr2 = i % 2 ? b.r * 0.45 : b.r * 1.6, a = i / 8 * TAU; ctx.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); }
      ctx.closePath(); paint(b.color, 1.6);
      ctx.fillStyle = 'rgba(255,255,255,.6)';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(b.r * 1.6, 0); ctx.lineTo(b.r * 0.32, -b.r * 0.32); ctx.fill();
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(0, 0, b.r * 0.32, 0, TAU); ctx.fill();
      ctx.restore();
    } else if (b.kind === 'bala' && b.shape === 'knife') {
      ctx.save();
      ctx.translate(b.x, b.y); ctx.rotate(Math.atan2(b.vy, b.vx));
      ctx.globalAlpha = 0.35; ctx.strokeStyle = '#dfe8ff'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(-26, 0); ctx.stroke(); ctx.globalAlpha = 1;
      rr(-12, -2.2, 7, 4.4, 2); paint('#7a5230', 1.4);
      rr(-5.5, -4, 2.5, 8, 1); paint('#e8b84a', 1.2);
      ctx.beginPath(); ctx.moveTo(-3, -2.8); ctx.lineTo(10, 0); ctx.lineTo(-3, 2.8); ctx.closePath(); paint(b.color, 1.4);
      ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.moveTo(-3, -1.8); ctx.lineTo(8, -0.3); ctx.lineTo(-3, 0); ctx.fill();
      ctx.restore();
    } else if (b.kind === 'meteoro') {
      // La roca cae en diagonal hasta su sombra.
      const k = Math.max(0, b.t / (b.max || 0.6)), hx = b.x + 160 * k, hy = b.y - 340 * k, rr2 = 9 + b.R * 0.12;
      const trail = ctx.createLinearGradient(hx, hy, hx + 48, hy - 100);
      trail.addColorStop(0, b.ev ? 'rgba(255,120,220,.85)' : 'rgba(255,170,70,.85)'); trail.addColorStop(1, 'rgba(255,90,40,0)');
      ctx.strokeStyle = trail; ctx.lineWidth = rr2 * 1.6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + 48, hy - 100); ctx.stroke(); ctx.lineCap = 'butt';
      ctx.beginPath(); ctx.arc(hx, hy, rr2 * 1.25, 0, TAU); ctx.fillStyle = b.ev ? 'rgba(255,138,216,.45)' : 'rgba(255,138,61,.45)'; ctx.fill();
      ctx.beginPath(); ctx.arc(hx, hy, rr2, 0, TAU); paint('#5a3a2a', 2);
      ctx.fillStyle = b.ev ? '#ff8ad8' : '#ff8a3d';
      ctx.beginPath(); ctx.arc(hx + rr2 * 0.25, hy - rr2 * 0.25, rr2 * 0.6, 0, TAU); ctx.fill();
      ctx.fillStyle = '#3a2418';
      ctx.beginPath(); ctx.arc(hx - rr2 * 0.35, hy + rr2 * 0.3, rr2 * 0.22, 0, TAU); ctx.arc(hx + rr2 * 0.1, hy + rr2 * 0.5, rr2 * 0.14, 0, TAU); ctx.fill();
    } else if (b.kind === 'charco') {
      continue;
    } else if (b.kind === 'bala' && b.shape === 'ki') {
      const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r * 1.7);
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.4, '#c8f3ff'); g.addColorStop(0.6, b.color); g.addColorStop(1, 'rgba(127,219,255,0)');
      ctx.strokeStyle = 'rgba(127,219,255,.35)'; ctx.lineWidth = b.r * 1.6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - b.vx * 0.14, b.y - b.vy * 0.14); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = b.r * 0.6;
      ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - b.vx * 0.1, b.y - b.vy * 0.1); ctx.stroke();
      ctx.lineCap = 'butt';
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(b.x, b.y, b.r * 1.7, 0, TAU); ctx.fill();
    } else if (b.kind === 'disco' && b.skin === 'shield') {
      ctx.save();
      ctx.translate(b.x, b.y); ctx.rotate(b.rot);
      const rs = [[1, '#c62828'], [0.75, '#f5f5f5'], [0.52, '#c62828'], [0.34, '#1565c0']];
      rs.forEach(([k, c], i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(0, 0, b.r * k, 0, TAU); ctx.fill(); if (!i) ink(2); });
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      for (let i = 0; i < 10; i++) { const rr2 = i % 2 ? b.r * 0.13 : b.r * 0.32, a = -Math.PI / 2 + i / 10 * TAU; ctx.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); }
      ctx.closePath(); ctx.fill();
      ctx.restore();
      gloss(b.x - b.r * 0.45, b.y - b.r * 0.45, b.r * 0.3, b.r * 0.14, -0.7, 0.4);
    } else if (b.kind === 'bala' && b.shape === 'tornado') {
      const r = b.r, t = now * 9 + b.x * 0.03;
      ctx.save(); ctx.translate(b.x, b.y);
      ctx.fillStyle = 'rgba(0,0,0,.18)';
      ctx.beginPath(); ctx.ellipse(0, r * 0.9, r * 0.8, r * 0.3, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = b.ev ? '#c9a3ff' : '#e6f4ff'; ctx.lineCap = 'round'; ctx.lineWidth = 3;
      for (let i = 0; i < 5; i++) {
        const k = i / 4, y = r * 0.9 - k * r * 2.3, wd = r * (0.3 + k * 0.95), st = (t + i * 1.3) % TAU;
        ctx.globalAlpha = 0.9 - 0.1 * i;
        ctx.beginPath(); ctx.ellipse(Math.sin(t * 0.7 + i) * r * 0.22, y, wd, wd * 0.3, 0, st, st + 4.2); ctx.stroke();
      }
      ctx.globalAlpha = 1; ctx.lineCap = 'butt';
      ctx.restore();
    } else if (b.kind === 'bala' && b.shape === 'mine') {
      const r = b.r, on = Math.sin(now * 9 + b.x) > 0;
      ctx.fillStyle = 'rgba(0,0,0,.25)';
      ctx.beginPath(); ctx.ellipse(b.x, b.y + r * 0.6, r, r * 0.4, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#2b2f36';
      for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.785; ctx.beginPath(); ctx.arc(b.x + Math.cos(a) * r * 0.85, b.y + Math.sin(a) * r * 0.85, 2.5, 0, TAU); ctx.fill(); }
      ctx.beginPath(); ctx.arc(b.x, b.y, r * 0.8, 0, TAU); paint(b.ev ? '#5a3470' : '#454b55', 2);
      ctx.fillStyle = on ? (b.ev ? '#ff7ae0' : '#ff3b3b') : '#6a1f1f';
      ctx.beginPath(); ctx.arc(b.x, b.y, r * 0.3, 0, TAU); ctx.fill();
      if (on) { ctx.globalAlpha = 0.3; ctx.beginPath(); ctx.arc(b.x, b.y, r * 0.75, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
    } else if (b.kind === 'bala' && b.shape === 'wisp') {
      const r = b.r;
      ctx.lineCap = 'round';
      ctx.strokeStyle = b.color; ctx.globalAlpha = 0.35; ctx.lineWidth = r * 1.5;
      ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - b.vx * 0.07, b.y - b.vy * 0.07); ctx.stroke();
      ctx.lineCap = 'butt';
      const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, r * 2.2);
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, b.color); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.9; ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(b.x, b.y, r * 2.2, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1; ctx.fillStyle = '#20304a';
      ctx.beginPath(); ctx.arc(b.x - r * 0.3, b.y - r * 0.15, r * 0.16, 0, TAU); ctx.arc(b.x + r * 0.3, b.y - r * 0.15, r * 0.16, 0, TAU); ctx.fill();
    } else if (b.kind === 'bala') {
      // Trazadora: estela del color del arma, halo y punta blanca.
      const tl = 0.035;
      ctx.lineCap = 'round';
      ctx.strokeStyle = b.color; ctx.globalAlpha = 0.35; ctx.lineWidth = b.r * 2.2;
      ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - b.vx * tl, b.y - b.vy * tl); ctx.stroke();
      ctx.globalAlpha = 1; ctx.lineWidth = b.r;
      ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - b.vx * tl * 0.7, b.y - b.vy * tl * 0.7); ctx.stroke();
      ctx.lineCap = 'butt';
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r * 0.7, 0, TAU); ctx.fill();
    } else if (b.kind === 'cohete') {
      ctx.save();
      ctx.translate(b.x, b.y); ctx.rotate(Math.atan2(b.vy, b.vx));
      const fl = Math.random() * 6;
      ctx.fillStyle = 'rgba(255,90,40,.5)';
      ctx.beginPath(); ctx.moveTo(-8, -4.5); ctx.lineTo(-20 - fl, 0); ctx.lineTo(-8, 4.5); ctx.fill();
      ctx.fillStyle = '#ffe14d';
      ctx.beginPath(); ctx.moveTo(-8, -2.5); ctx.lineTo(-14 - fl * 0.6, 0); ctx.lineTo(-8, 2.5); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-8, -4); ctx.lineTo(-11, -7); ctx.lineTo(-4, -4); ctx.closePath(); paint('#e74c3c', 1.2);
      ctx.beginPath(); ctx.moveTo(-8, 4); ctx.lineTo(-11, 7); ctx.lineTo(-4, 4); ctx.closePath(); paint('#e74c3c', 1.2);
      rr(-9, -4, 16, 8, 3.5); paint('#d9dde8', 1.6);
      ctx.beginPath(); ctx.moveTo(6, -4); ctx.quadraticCurveTo(13, -1, 13, 0); ctx.quadraticCurveTo(13, 1, 6, 4); ctx.closePath(); paint('#e74c3c', 1.6);
      ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect(-7, -2.8, 11, 1.5);
      ctx.restore();
    } else if (b.kind === 'chispa') {
      const col = b.ev ? '#9dffef' : '#ffe066';
      ctx.strokeStyle = col; ctx.globalAlpha = 0.45; ctx.lineWidth = b.r * 1.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - b.vx * 0.035, b.y - b.vy * 0.035); ctx.stroke();
      ctx.globalAlpha = 0.3; ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r * 2, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1; ctx.lineCap = 'butt';
      // estrellita de cuatro puntas
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(now * 6);
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      for (let i = 0; i < 8; i++) { const rad = i % 2 ? b.r * 0.4 : b.r * 1.35, a = i / 8 * TAU; ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad); }
      ctx.closePath(); ctx.fill();
      ctx.restore();
    } else {
      // Disco retornante
      ctx.save();
      ctx.translate(b.x, b.y); ctx.rotate(b.rot);
      const col = b.ev ? '#ff5edc' : '#ff9f43';
      ctx.globalAlpha = 0.3; ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(0, 0, b.r * 1.35, -0.4, 1.6); ctx.lineTo(0, 0); ctx.fill(); ctx.globalAlpha = 1;
      ctx.beginPath(); ctx.arc(0, 0, b.r, 0, TAU); paint(col, 2);
      ctx.fillStyle = tone(col, -0.3);
      ctx.beginPath(); ctx.arc(0, 0, b.r * 0.72, 0, TAU); ctx.fill();
      ctx.fillStyle = INK;
      ctx.beginPath(); ctx.arc(0, 0, b.r * 0.3, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, 0, b.r * 0.82, 0, 1.2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, b.r * 0.82, Math.PI, Math.PI + 1.2); ctx.stroke();
      ctx.lineCap = 'butt';
      ctx.restore();
    }
  }
  // Proyectiles enemigos: aro de tinta para que se distingan bien de los tuyos.
  for (const b of G.ebullets) {
    if (!inView(b.x, b.y, 20)) continue;
    if (b.web) {
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(now * 2);
      ctx.fillStyle = 'rgba(240,242,255,.18)'; ctx.beginPath(); ctx.arc(0, 0, b.r * 1.3, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#f0f2ff'; ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI; ctx.moveTo(Math.cos(a) * b.r * 1.3, Math.sin(a) * b.r * 1.3); ctx.lineTo(-Math.cos(a) * b.r * 1.3, -Math.sin(a) * b.r * 1.3); }
      ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, b.r * 0.8, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, b.r * 0.4, 0, TAU); ctx.stroke();
      ctx.restore();
      continue;
    }
    ctx.globalAlpha = 0.35; ctx.fillStyle = b.color;
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r * 1.7, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, TAU); paint(b.color, 2);
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(b.x - b.r * 0.15, b.y - b.r * 0.15, b.r * 0.42, 0, TAU); ctx.fill();
  }
}

function drawEffects() {
  for (const f of G.effects) {
    if (f.type === 'slash') {
      const k = f.life / f.max;
      ctx.globalAlpha = k;
      ctx.strokeStyle = f.color || '#eef6ff'; ctx.lineWidth = 3 + 7 * k; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(f.x, f.y, f.R * (0.75 + 0.25 * (1 - k)), f.a - f.arc / 2, f.a + f.arc / 2); ctx.stroke();
      ctx.strokeStyle = '#9dd6ff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(f.x, f.y, f.R * (0.55 + 0.25 * (1 - k)), f.a - f.arc / 2.6, f.a + f.arc / 2.6); ctx.stroke();
      ctx.globalAlpha = 1; ctx.lineCap = 'butt';
      continue;
    }
    if (f.type === 'die') { drawDie(f); continue; }
    if (f.type === 'chain') {
      // Relámpago en zigzag que une a los enemigos alcanzados.
      const k = f.life / f.max, P = f.pts;
      ctx.globalAlpha = k; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const path = [];
      for (let i = 2; i < P.length; i += 2) {
        const x0 = P[i - 2], y0 = P[i - 1], x1 = P[i], y1 = P[i + 1];
        for (let j = 1; j <= 4; j++) { const t = j / 4, jt = j < 4 ? 9 : 0; path.push(x0 + (x1 - x0) * t + rand(-jt, jt), y0 + (y1 - y0) * t + rand(-jt, jt)); }
      }
      for (const [lw, col] of [[8, f.ev ? 'rgba(255,120,240,.45)' : 'rgba(120,200,255,.45)'], [2.5, '#ffffff']]) {
        ctx.strokeStyle = col; ctx.lineWidth = lw;
        ctx.beginPath(); ctx.moveTo(P[0], P[1]);
        for (let i = 0; i < path.length; i += 2) ctx.lineTo(path[i], path[i + 1]);
        ctx.stroke();
      }
      ctx.globalAlpha = 1; ctx.lineCap = 'butt'; ctx.lineJoin = 'miter';
      continue;
    }
    if (f.type === 'ring') {
      const k = f.life / f.max, R = f.R * (1.05 - 0.6 * k);
      ctx.globalAlpha = k;
      ctx.strokeStyle = f.color || '#b0bec5'; ctx.lineWidth = 10 * k + 2;
      ctx.beginPath(); ctx.arc(f.x, f.y, R, 0, TAU); ctx.stroke();
      ctx.fillStyle = f.color ? 'rgba(20,10,30,.22)' : 'rgba(120,130,150,.18)';
      ctx.beginPath(); ctx.arc(f.x, f.y, R, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1;
      continue;
    }
    if (f.type === 'punch') {
      // Brazo elástico que sale y vuelve, con el puño al final.
      const k = f.life / f.max, ext = Math.sin((1 - k) * Math.PI), L = Math.max(14, f.R * ext);
      const ex = f.x + Math.cos(f.a) * L, ey = f.y + Math.sin(f.a) * L;
      inkLine('#f0c8a0', 7, () => { ctx.moveTo(f.x, f.y); ctx.lineTo(ex, ey); });
      ctx.beginPath(); ctx.arc(ex, ey, 11, 0, TAU); paint('#f0c8a0', 2.5);
      ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(ex, ey, 16 + 10 * (1 - k), f.a - 0.9, f.a + 0.9); ctx.stroke();
      continue;
    }
    if (f.type === 'whip') {
      const k = f.life / f.max;
      ctx.save();
      ctx.translate(f.x, f.y); ctx.rotate(f.a);
      ctx.globalAlpha = k;
      ctx.strokeStyle = f.ev ? '#ff5c7a' : '#c9a0ff'; ctx.lineWidth = f.h * 0.5 * (0.5 + k); ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.quadraticCurveTo(f.R * 0.5, -f.h * (1.6 * k - 0.4), f.R, f.h * 0.2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
      continue;
    }
    if (f.type === 'ice') {
      const k = f.life / f.max, R = f.R * (1.05 - 0.5 * k);
      ctx.globalAlpha = k;
      ctx.fillStyle = 'rgba(150,220,255,.22)';
      ctx.beginPath(); ctx.arc(f.x, f.y, R, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#bfefff'; ctx.lineWidth = 3 + 6 * k;
      ctx.beginPath(); ctx.arc(f.x, f.y, R, 0, TAU); ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * TAU;
        ctx.beginPath(); ctx.moveTo(f.x + Math.cos(a) * R * 0.85, f.y + Math.sin(a) * R * 0.85); ctx.lineTo(f.x + Math.cos(a) * R * 1.08, f.y + Math.sin(a) * R * 1.08); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      continue;
    }
    if (f.type === 'boom') {
      const k = f.life / f.max, R = f.R * (1.1 - 0.5 * k);
      ctx.globalAlpha = k;
      const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, R);
      g.addColorStop(0, 'rgba(255,240,180,.95)'); g.addColorStop(0.5, 'rgba(255,140,40,.7)'); g.addColorStop(1, 'rgba(255,60,20,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(f.x, f.y, R, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1;
      continue;
    }
    if (f.type !== 'bolt') continue;
    const k = f.life / f.max;
    ctx.globalAlpha = k;
    ctx.strokeStyle = f.ev ? '#ffe680' : '#bfe9ff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(f.x, f.y - 400);
    for (let i = 1; i <= 8; i++) {
      const h = hash(f.seed, i);
      ctx.lineTo(f.x + (i < 8 ? ((h % 40) - 20) : 0), f.y - 400 + i * 50);
    }
    ctx.stroke();
    ctx.fillStyle = f.ev ? 'rgba(255,230,128,.35)' : 'rgba(170,220,255,.35)';
    ctx.beginPath(); ctx.arc(f.x, f.y, f.R * (1.2 - k * 0.4), 0, TAU); ctx.fill();
    ctx.globalAlpha = 1;
  }
}

// Lo que va pegado al suelo (debajo de los enemigos): charcos de veneno y sombras de meteoros.
function drawGroundFx() {
  for (const b of G.bullets) {
    if (b.kind !== 'charco' && b.kind !== 'meteoro') continue;
    if (!inView(b.x, b.y, b.r + 10)) continue;
    if (b.kind === 'charco') {
      const fade = Math.min(1, b.life * 2);
      ctx.globalAlpha = 0.45 * fade;
      ctx.fillStyle = b.ev ? '#7dff6a' : '#8be04a';
      ctx.beginPath(); ctx.ellipse(b.x, b.y, b.r, b.r * 0.75, 0, 0, TAU); ctx.fill();
      ctx.globalAlpha = 0.8 * fade;
      ctx.fillStyle = '#d9ff9e';
      const t = G.time * 2 + b.x * 0.01;
      for (let i = 0; i < 4; i++) {
        const a = i * 1.7 + b.y * 0.01, d = b.r * 0.55 * ((i * 37) % 10) / 10;
        ctx.beginPath(); ctx.arc(b.x + Math.cos(a) * d, b.y + Math.sin(a) * d * 0.7, 2 + 2 * Math.abs(Math.sin(t + i)), 0, TAU); ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else {
      const k = Math.max(0, b.t / (b.max || 0.6));
      ctx.strokeStyle = `rgba(255,90,60,${0.25 + 0.5 * (1 - k)})`; ctx.lineWidth = 2;
      ctx.fillStyle = `rgba(0,0,0,${0.15 + 0.25 * (1 - k)})`;
      ctx.beginPath(); ctx.ellipse(b.x, b.y, b.R * (1 - 0.5 * k), b.R * 0.6 * (1 - 0.5 * k), 0, 0, TAU); ctx.fill(); ctx.stroke();
    }
  }
}

// Cristales de experiencia tallados: cara iluminada a la izquierda y en sombra a la derecha.
const GEM_COL = [['#5ab8ff', '#bfe6ff', '#2f6fb8'], ['#5dff9d', '#c8ffdc', '#249a5c'], ['#ff5c9a', '#ffc2d9', '#b02a62']];
function drawGems() {
  const tt = G.time;
  for (const g of G.gems) {
    if (!inView(g.x, g.y, 10)) continue;
    const tier = g.v >= 10 ? 2 : g.v >= 3 ? 1 : 0, s = [5, 6.5, 8][tier], [base, lit, dark] = GEM_COL[tier];
    const y = g.y + Math.sin(tt * 3 + g.x * 0.05) * 1.2;
    ctx.beginPath(); ctx.moveTo(g.x, y - s); ctx.lineTo(g.x + s * 0.7, y); ctx.lineTo(g.x, y + s); ctx.lineTo(g.x - s * 0.7, y); ctx.closePath();
    paint(base, 1.5);
    ctx.fillStyle = lit; ctx.beginPath(); ctx.moveTo(g.x, y - s + 1.5); ctx.lineTo(g.x - s * 0.7 + 1.5, y); ctx.lineTo(g.x, y); ctx.fill();
    ctx.fillStyle = dark; ctx.beginPath(); ctx.moveTo(g.x, y + s - 1.5); ctx.lineTo(g.x + s * 0.7 - 1.5, y); ctx.lineTo(g.x, y); ctx.fill();
  }
}

function drawPickups() {
  for (const k of G.pickups) {
    if (!inView(k.x, k.y, 30)) continue;
    const bob = Math.sin(k.t * 4) * 3;
    if (k.type === 'cofre') {
      const x = k.x, y = k.y + bob;
      ctx.globalAlpha = 0.35 + Math.sin(k.t * 5) * 0.12; ctx.fillStyle = '#ffd75e';
      ctx.beginPath(); ctx.arc(x, y, 26, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
      shadow(x, k.y + 4, 13);
      rr(x - 14, y - 4, 28, 14, 3); paint('#a8652a', 2);
      ctx.beginPath(); ctx.moveTo(x - 14, y - 3); ctx.lineTo(x - 14, y - 9); ctx.quadraticCurveTo(x, y - 18, x + 14, y - 9); ctx.lineTo(x + 14, y - 3); ctx.closePath(); paint('#c47a34', 2);
      ctx.fillStyle = '#ffd75e';
      ctx.fillRect(x - 10, y - 13, 3, 23); ctx.fillRect(x + 7, y - 13, 3, 23);
      ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.strokeRect(x - 10, y - 13, 3, 23); ctx.strokeRect(x + 7, y - 13, 3, 23);
      rr(x - 3.5, y - 6, 7, 8, 2); paint('#ffd75e', 1.4);
      ctx.fillStyle = INK; ctx.fillRect(x - 0.8, y - 3.5, 1.6, 3);
      gloss(x - 6, y - 11, 4, 1.5, -0.2, 0.5);
    } else if (k.type === 'moneda') {
      const sx = Math.abs(Math.cos(k.t * 5)), y = k.y + bob * 0.5;
      ctx.beginPath(); ctx.ellipse(k.x, y, 6.5 * sx + 1, 6.5, 0, 0, TAU); paint('#ffd75e', 1.5);
      ctx.fillStyle = '#c99a2e';
      ctx.beginPath(); ctx.ellipse(k.x, y, 3.5 * sx + 0.5, 3.5, 0, 0, TAU); ctx.fill();
      if (sx > 0.4) gloss(k.x - 2.5 * sx, y - 3, 1.6 * sx, 1, 0, 0.7);
    } else if (k.type === 'carne') {
      ctx.save(); ctx.translate(k.x, k.y + bob); ctx.rotate(-0.6);
      rr(2, -2, 10, 4, 2); paint('#f2e6c9', 1.5);
      ctx.beginPath(); ctx.arc(12, -2.5, 2.6, 0, TAU); ctx.arc(12, 2.5, 2.6, 0, TAU); paint('#f2e6c9', 1.5);
      ctx.beginPath(); ctx.ellipse(-2, 0, 9, 7.5, 0, 0, TAU); paint('#b5532f', 1.8);
      ctx.fillStyle = '#d9774a'; ctx.beginPath(); ctx.ellipse(-4, -2.5, 5, 3, -0.3, 0, TAU); ctx.fill();
      gloss(-5, -3.5, 2.5, 1.2, -0.3, 0.6);
      ctx.restore();
    } else {
      // Imán
      ctx.save(); ctx.translate(k.x, k.y + bob); ctx.rotate(0.5);
      ctx.lineCap = 'butt';
      ctx.beginPath(); ctx.arc(0, -1, 7, Math.PI, 0); ctx.lineTo(7, 6); ctx.lineTo(3, 6); ctx.lineTo(3, -1); ctx.arc(0, -1, 3, 0, Math.PI, true); ctx.lineTo(-3, 6); ctx.lineTo(-7, 6); ctx.closePath();
      paint('#e5394b', 1.6);
      ctx.fillStyle = '#e8eef8'; ctx.strokeStyle = INK; ctx.lineWidth = 1.2;
      ctx.fillRect(-7, 3, 4, 4); ctx.strokeRect(-7, 3, 4, 4); ctx.fillRect(3, 3, 4, 4); ctx.strokeRect(3, 3, 4, 4);
      gloss(-4, -5, 2.5, 1, -0.6, 0.55);
      ctx.restore();
    }
  }
}

function drawFx() {
  for (const q of G.particles) {
    const k = Math.max(0, q.life / q.max);
    ctx.globalAlpha = k;
    ctx.fillStyle = q.color;
    const s = q.size * (0.5 + 0.5 * k);
    ctx.beginPath(); ctx.arc(q.x, q.y, s * 0.6, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 3.5; ctx.strokeStyle = INK; ctx.lineJoin = 'round';
  let big = null;
  for (const t of G.texts) {
    if (t.big !== big) { big = t.big; ctx.font = `900 ${big ? 19 : 14}px ${FONT_U}`; }
    ctx.globalAlpha = Math.min(1, t.life * 2);
    ctx.strokeText(t.txt, t.x, t.y);
    ctx.fillStyle = t.color; ctx.fillText(t.txt, t.x, t.y);
  }
  ctx.globalAlpha = 1;
}

// Panel de un jugador: nivel, armas, pasivas y renacimientos.
function drawPanel(p, ax, y0, right) {
  const small = W < 420, sz = small ? 24 : 28, gap = sz + 5, fs = small ? 13 : 16;
  const xAt = i => right ? ax - sz - i * gap : ax + i * gap;
  ctx.globalAlpha = p.down ? 0.45 : 1;
  ctx.textBaseline = 'alphabetic'; ctx.textAlign = right ? 'right' : 'left';
  ctx.font = `800 ${small ? 14 : 16}px ${FONT_U}`;
  ctx.lineWidth = 3.5; ctx.strokeStyle = INK; ctx.lineJoin = 'round';
  const label = `${G.coop ? pname(p) + ' · ' : ''}Nv. ${p.level}${p.down ? ' 💀' : ''}`;
  ctx.strokeText(label, ax, y0 - 9);
  ctx.fillStyle = G.coop ? p.color : '#ffd75e';
  ctx.fillText(label, ax, y0 - 9);
  const slot = (x, y, icon, label, bg, edge) => {
    ctx.fillStyle = 'rgba(14,11,32,.78)'; rr(x, y, sz, sz, 8); ctx.fill();
    ctx.strokeStyle = edge; ctx.lineWidth = 1.5; ctx.stroke();
    if (bg) { ctx.fillStyle = bg; rr(x + 2, y + 2, sz - 4, sz - 4, 6); ctx.fill(); }
    ctx.font = `${fs}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff';
    ctx.fillText(icon, x + sz / 2, y + sz / 2 + 1);
    ctx.font = `900 10px ${FONT_U}`; ctx.lineWidth = 3; ctx.strokeStyle = INK;
    ctx.strokeText(label, x + sz - 3, y + sz - 3);
    ctx.fillStyle = edge === '#ffd75e' ? '#ffd75e' : '#fff';
    ctx.fillText(label, x + sz - 3, y + sz - 3);
  };
  p.weapons.forEach((w, i) => slot(xAt(i), y0, WEAPONS[w.id].icon, w.evolved ? '★' : w.lvl,
    w.evolved ? 'rgba(255,215,94,.22)' : null, w.evolved ? '#ffd75e' : 'rgba(200,190,255,.45)'));
  Object.keys(p.passives).forEach((id, i) => slot(xAt(i), y0 + gap, PASSIVES[id].icon, p.passives[id], null, 'rgba(200,190,255,.22)'));
  if (p.revives > 0) {
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `${fs}px system-ui`;
    ctx.fillText('🕊️', xAt(0) + sz / 2, y0 + gap * 2 + sz / 2);
  }
  ctx.globalAlpha = 1;
}

// Flechas en el borde de una vista hacia los compañeros que quedan fuera de ella.
function drawMates(v) {
  const st = SAFE.t, sb = SAFE.b;
  for (const q of G.players) {
    if (q === v.p || q.gone || inView(q.x, q.y, -10)) continue;
    const sx = v.x + (q.x - camX) * ZOOM, sy = v.y + (q.y - camY) * ZOOM;
    const m = 30, top = v.y === 0 ? st + 100 : v.y + 60, bot = v.y + v.h - (v.y + v.h >= H ? sb + 50 : 30);
    const x = Math.max(v.x + m, Math.min(v.x + v.w - m, sx)), y = Math.max(top, Math.min(bot, sy));
    const a = Math.atan2(sy - y, sx - x);
    ctx.fillStyle = 'rgba(22,18,43,.85)'; ctx.strokeStyle = q.color; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, 17, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = q.color;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * 27, y + Math.sin(a) * 27);
    ctx.lineTo(x + Math.cos(a + 0.4) * 18, y + Math.sin(a + 0.4) * 18);
    ctx.lineTo(x + Math.cos(a - 0.4) * 18, y + Math.sin(a - 0.4) * 18);
    ctx.fill();
    ctx.font = `900 10px ${FONT_U}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(q.down ? '💀' : pname(q), x, y);
  }
}

function drawHUD(vs) {
  const st = SAFE.t, sl = SAFE.l, sr = SAFE.r, sb = SAFE.b;
  const small = W < 420, split = vs.length > 1, side = split && vs[1].x > 0;
  // Barra de experiencia de cada jugador, arriba de su vista.
  ctx.fillStyle = INK; ctx.fillRect(0, 0, W, st + 10);
  for (const v of vs) {
    const p = v.p, y = v.y === 0 ? st : v.y, h = v.y === 0 ? 10 : 7;
    if (v.y > 0) { ctx.fillStyle = INK; ctx.fillRect(v.x, y, v.w, h); }
    const fw = v.w * Math.min(1, p.xp / p.xpNext);
    const xg = ctx.createLinearGradient(v.x, 0, v.x + v.w, 0);
    xg.addColorStop(0, '#3f6bff'); xg.addColorStop(1, '#5ff0ff');
    ctx.fillStyle = xg; ctx.fillRect(v.x, y + 1, fw, h - 2);
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(v.x, y + 1, fw, 2);
    // marcas cada 10% para leer cuánto falta
    ctx.fillStyle = 'rgba(22,18,43,.55)';
    for (let i = 1; i < 10; i++) ctx.fillRect(v.x + v.w * i / 10, y + 1, 1, h - 2);
  }

  // Tiempo, muertes y oro
  ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'center';
  ctx.lineJoin = 'round';
  ctx.font = `700 ${small ? 30 : 36}px ${FONT_D}`;
  ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.strokeText(fmtTime(G.time), W / 2, st + 44);
  ctx.fillStyle = '#f4ecd8'; ctx.fillText(fmtTime(G.time), W / 2, st + 44);
  ctx.font = `800 ${small ? 12 : 13}px ${FONT_U}`;
  ctx.lineWidth = 3; ctx.strokeText(`☠ ${G.kills}   🪙 ${G.gold}`, W / 2, st + 62);
  ctx.fillStyle = '#cfc8f0'; ctx.fillText(`☠ ${G.kills}   🪙 ${G.gold}`, W / 2, st + 62);

  // Paneles: el de cada vista; en online, además, un resumen de los compañeros a la derecha.
  vs.forEach((v, i) => {
    if (split && side && i === 1) drawPanel(v.p, W - sr - 10, st + 92, true);
    else drawPanel(v.p, (v.x === 0 ? sl : v.x) + 10, (v.y === 0 ? st : v.y) + 40, false);
  });
  if (!split && G.coop) {
    let y = st + 84;
    for (const q of G.players) {
      if (q === G.p || q.gone) continue;
      const bw = small ? 70 : 90, x1 = W - sr - 10;
      ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic'; ctx.font = `800 ${small ? 11 : 12}px ${FONT_U}`;
      ctx.fillStyle = q.color;
      const nm = (G.names && G.names[q.idx]) || q.ch.name;
      ctx.fillText(`${pname(q)} ${nm.length > 10 ? nm.slice(0, 9) + '…' : nm} · Nv. ${q.level}${q.down ? ' 💀' : ''}`, x1, y);
      ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(x1 - bw, y + 4, bw, 4);
      ctx.fillStyle = q.hp / q.maxHp > 0.3 ? '#4dff88' : '#ff4d6a';
      ctx.fillRect(x1 - bw, y + 4, bw * Math.max(0, q.hp / q.maxHp), 4);
      y += 26;
    }
  }

  // Barra del jefe
  if (G.boss && !G.boss.dead) {
    const b = G.boss, bw = Math.min(520, W - 40), x = (W - bw) / 2, y = H - sb - 34, k = Math.max(0, b.hp / b.maxHp);
    ctx.fillStyle = INK; rr(x - 4, y - 4, bw + 8, 20, 8); ctx.fill();
    ctx.strokeStyle = tone(b.color, 0.2); ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = tone(b.color, -0.2); rr(x, y, Math.max(2, bw * k), 12, 5); ctx.fill();
    ctx.fillStyle = b.color; rr(x, y, Math.max(2, bw * k), 8, 4); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fillRect(x + 4, y + 2, Math.max(0, bw * k - 8), 2);
    ctx.fillStyle = 'rgba(22,18,43,.5)';
    for (let i = 1; i < 4; i++) ctx.fillRect(x + bw * i / 4 - 1, y, 2, 12);
    ctx.font = `700 ${small ? 20 : 24}px ${FONT_D}`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.strokeText(b.name, W / 2, y - 10);
    ctx.fillStyle = tone(b.color, 0.55); ctx.fillText(b.name, W / 2, y - 10);
  }

  // Joysticks táctiles
  if (state === 'play' || state === 'countdown') {
    joys.forEach((j, i) => {
      if (!j.active) return;
      const jx = j.x - j.ox, jy = j.y - j.oy, l = Math.hypot(jx, jy), m = Math.min(l, JR);
      ctx.strokeStyle = G.coop && !G.online ? PCOLORS[i] : 'rgba(255,255,255,.25)'; ctx.lineWidth = 2;
      ctx.fillStyle = 'rgba(255,255,255,.06)';
      ctx.beginPath(); ctx.arc(j.ox, j.oy, JR, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.35)';
      ctx.beginPath(); ctx.arc(j.ox + (l ? jx / l * m : 0), j.oy + (l ? jy / l * m : 0), JR * 0.4, 0, TAU); ctx.fill();
    });
    if (split && isTouch && G.time < 6) {
      ctx.font = `800 14px ${FONT_U}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      vs.forEach((v, i) => { ctx.fillStyle = PCOLORS[i]; ctx.fillText(`${pname(v.p)}: toca aquí para moverte`, v.x + v.w / 2, v.y + v.h - (i === vs.length - 1 ? sb + 70 : 40)); });
    }
  }
}

// Claro de luna: los bordes de cada vista se oscurecen y el centro queda iluminado.
// Ambiente de cada mapa temático: burbujas, ascuas, murciélagos lejanos o estrellas fugaces.
function drawAmbient(map) {
  const kind = map.ambient;
  if (!kind) return;
  const t = G.time, A = 220;
  for (let tx = Math.floor(camX / A); tx <= Math.floor((camX + CVW) / A); tx++) {
    for (let ty = Math.floor(camY / A); ty <= Math.floor((camY + CVH) / A); ty++) {
      const h = hash(tx * 7 + 3, ty * 13 + 5), bx = tx * A + h % A, by = ty * A + (h >>> 9) % A, ph = (h >>> 18) % 100 / 100;
      if (kind === 'bubbles') {
        const k = (t * 0.25 + ph) % 1, y = by - k * A, x = bx + Math.sin(t * 2 + ph * 9) * 6;
        ctx.globalAlpha = 0.5 * Math.sin(k * Math.PI);
        ctx.strokeStyle = '#bfefff'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(x, y, 3 + (h % 4), 0, TAU); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x - 1, y - 1, 1, 0, TAU); ctx.fill();
      } else if (kind === 'embers') {
        const k = (t * 0.35 + ph) % 1, y = by - k * A * 0.8, x = bx + Math.sin(t * 3 + ph * 7) * 10;
        ctx.globalAlpha = 0.8 * Math.sin(k * Math.PI);
        ctx.fillStyle = k < 0.5 ? '#ffd36b' : '#ff6a2a';
        ctx.fillRect(x, y, 2.5, 2.5);
      } else if (kind === 'bats') {
        if (h % 3) continue;
        const k = (t * 0.08 + ph) % 1, x = bx + (k - 0.5) * A * 2, y = by + Math.sin(t * 2 + ph * 5) * 12, f = Math.sin(t * 14 + ph * 20) * 3;
        ctx.globalAlpha = 0.35; ctx.strokeStyle = '#05030a'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x - 8, y - f); ctx.quadraticCurveTo(x - 4, y - 3, x, y); ctx.quadraticCurveTo(x + 4, y - 3, x + 8, y - f); ctx.stroke();
      } else if (kind === 'rain') {
        const k = (t * 1.6 + ph) % 1, x = bx - k * 30, y = by - A / 2 + k * A;
        ctx.globalAlpha = 0.35; ctx.strokeStyle = '#a8b8ff'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 14); ctx.stroke();
        if (h % 2) { const k2 = (k + 0.5) % 1; ctx.beginPath(); ctx.moveTo(x + 60 - k2 * 10, by - A / 2 + k2 * A); ctx.lineTo(x + 56 - k2 * 10, by - A / 2 + k2 * A + 14); ctx.stroke(); }
      } else if (kind === 'fireflies') {
        const x = bx + Math.sin(t * 0.7 + ph * 9) * 26, y = by + Math.cos(t * 0.9 + ph * 7) * 18;
        ctx.globalAlpha = 0.25 + 0.6 * Math.max(0, Math.sin(t * 2.2 + ph * 20));
        ctx.fillStyle = 'rgba(220,255,120,.25)'; ctx.beginPath(); ctx.arc(x, y, 6, 0, TAU); ctx.fill();
        ctx.fillStyle = '#eaff9a'; ctx.beginPath(); ctx.arc(x, y, 1.8, 0, TAU); ctx.fill();
      } else if (kind === 'lightning') {
        // De vez en cuando un relámpago cae a lo lejos.
        const k = (t * 0.22 + ph) % 1;
        if (h % 4 || k > 0.06) continue;
        ctx.globalAlpha = 1 - k / 0.06; ctx.strokeStyle = '#d8e8ff'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(bx, by - 120);
        for (let i = 1; i <= 5; i++) ctx.lineTo(bx + ((hash(h, i) % 30) - 15), by - 120 + i * 24);
        ctx.stroke();
        ctx.fillStyle = 'rgba(150,180,255,.25)'; ctx.beginPath(); ctx.ellipse(bx, by, 26, 10, 0, 0, TAU); ctx.fill();
      } else if (kind === 'motes') {
        const k = (t * 0.12 + ph) % 1, x = bx + Math.cos(ph * 30 + t * 0.3) * 30 * k, y = by + Math.sin(ph * 30 + t * 0.3) * 30 * k;
        ctx.globalAlpha = 0.7 * Math.sin(k * Math.PI);
        ctx.fillStyle = h % 2 ? '#c86aff' : '#7ae0ff'; ctx.fillRect(x, y, 2.2, 2.2);
        ctx.fillStyle = '#e8ecff'; ctx.globalAlpha *= 0.6; ctx.fillRect(bx + 40, by + 30, 1.4, 1.4);
      } else if (kind === 'ash') {
        const k = (t * 0.18 + ph) % 1, y = by - A / 2 + k * A, x = bx + Math.sin(t * 1.3 + ph * 8) * 14;
        ctx.globalAlpha = 0.6 * Math.sin(k * Math.PI);
        ctx.fillStyle = h % 3 ? '#5a4a48' : '#ff5a2a'; ctx.fillRect(x, y, 2.4, 2.4);
      } else if (kind === 'stars') {
        ctx.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin(t * 1.5 + ph * 10));
        ctx.fillStyle = '#e8ecff'; ctx.fillRect(bx, by, 1.6, 1.6);
        const k = (t * 0.15 + ph) % 3;
        if (h % 5 === 0 && k < 0.25) {
          const sx = bx + k * 400, sy = by + k * 200;
          ctx.globalAlpha = 1 - k * 4; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - 26, sy - 13); ctx.stroke();
        }
      }
    }
  }
  ctx.globalAlpha = 1;
}

// Se dibuja una vez en un lienzo pequeño y se estira: un degradado a pantalla completa cada fotograma es caro.
let moonC = null, moonKey = '';
function drawMoonlight(v) {
  const key = Math.round(v.w) + 'x' + Math.round(v.h);
  if (key !== moonKey) {
    moonKey = key;
    const s = 160 / Math.max(v.w, v.h), w = Math.ceil(v.w * s), h = Math.ceil(v.h * s);
    moonC = document.createElement('canvas'); moonC.width = w; moonC.height = h;
    const mc = moonC.getContext('2d'), R = Math.hypot(w, h) * 0.62;
    const g = mc.createRadialGradient(w / 2, h * 0.45, R * 0.35, w / 2, h * 0.45, R);
    g.addColorStop(0, 'rgba(10,8,26,0)'); g.addColorStop(1, 'rgba(10,8,26,.55)');
    mc.fillStyle = g; mc.fillRect(0, 0, w, h);
  }
  ctx.drawImage(moonC, v.x, v.y, v.w, v.h);
}

// Viñeta roja cuando el jugador de esa vista tiene poca vida.
function drawVignette(v) {
  const p = v.p, hpk = p.down ? 0 : p.hp / p.maxHp;
  if (hpk >= 0.3 || p.gone) return;
  const cx = v.x + v.w / 2, cy = v.y + v.h / 2;
  const g = ctx.createRadialGradient(cx, cy, Math.min(v.w, v.h) * 0.35, cx, cy, Math.max(v.w, v.h) * 0.7);
  g.addColorStop(0, 'rgba(255,0,40,0)');
  g.addColorStop(1, `rgba(255,0,40,${(0.3 - hpk) * (0.8 + Math.sin(G.time * 6) * 0.2)})`);
  ctx.fillStyle = g; ctx.fillRect(v.x, v.y, v.w, v.h);
}

// ---------- Portal: escena animada detrás de los menús ----------
// Cielo de noche con luna, colinas del mapa elegido y tu personaje defendiéndose de una fila de monstruos.
let menuT = 0;
const reduceMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const PORTAL = { mobs: [], shots: [], bits: [], spawnT: 0.6, fireT: 0, aim: 0, sky: null, skyKey: '' };
const PARADE = ['slime', 'slime', 'murcielago', 'espectro', 'arana', 'lobo', 'calabaza', 'bruto', 'murcielago'];

function portalSky(map) {
  const key = W + 'x' + H + map.id;
  if (PORTAL.skyKey === key) return PORTAL.sky;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const c = document.createElement('canvas');
  c.width = Math.ceil(W * dpr); c.height = Math.ceil(H * dpr);
  const sc = c.getContext('2d');
  sc.scale(dpr, dpr);
  const g = sc.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0e0b22'); g.addColorStop(0.55, tone(map.accent, -0.55)); g.addColorStop(1, tone(map.accent, -0.25));
  sc.fillStyle = g; sc.fillRect(0, 0, W, H);
  // Luna con halo y cráteres
  const m = PORTAL.moon = { x: W * (W > H ? 0.8 : 0.78), y: H * (W > H ? 0.22 : 0.14), R: Math.min(W, H) * (W > H ? 0.11 : 0.13) };
  const halo = sc.createRadialGradient(m.x, m.y, m.R * 0.8, m.x, m.y, m.R * 4);
  halo.addColorStop(0, 'rgba(244,236,216,.35)'); halo.addColorStop(0.3, 'rgba(200,180,255,.12)'); halo.addColorStop(1, 'rgba(200,180,255,0)');
  sc.fillStyle = halo; sc.fillRect(0, 0, W, H);
  if (map.id === 'luna') {
    // Desde la Base Lunar se ve la Tierra.
    const eg = sc.createRadialGradient(m.x - m.R * 0.3, m.y - m.R * 0.3, m.R * 0.1, m.x, m.y, m.R);
    eg.addColorStop(0, '#7fc8ff'); eg.addColorStop(1, '#2a5fb8');
    sc.fillStyle = eg; sc.beginPath(); sc.arc(m.x, m.y, m.R, 0, TAU); sc.fill();
    sc.save(); sc.beginPath(); sc.arc(m.x, m.y, m.R, 0, TAU); sc.clip();
    sc.fillStyle = '#5fbf6a';
    for (const [dx, dy, rx, ry] of [[-0.3, -0.2, 0.35, 0.25], [0.35, 0.25, 0.3, 0.4], [-0.1, 0.55, 0.2, 0.12]]) { sc.beginPath(); sc.ellipse(m.x + dx * m.R, m.y + dy * m.R, rx * m.R, ry * m.R, 0.4, 0, TAU); sc.fill(); }
    sc.fillStyle = 'rgba(255,255,255,.7)';
    for (const [dx, dy] of [[0.1, -0.5], [-0.45, 0.3], [0.5, -0.1]]) { sc.beginPath(); sc.ellipse(m.x + dx * m.R, m.y + dy * m.R, m.R * 0.28, m.R * 0.07, -0.2, 0, TAU); sc.fill(); }
    sc.fillStyle = 'rgba(5,8,25,.45)'; sc.beginPath(); sc.arc(m.x + m.R * 0.45, m.y + m.R * 0.3, m.R * 1.05, 0, TAU); sc.fill();
    sc.restore();
  } else {
    const mg = sc.createRadialGradient(m.x - m.R * 0.3, m.y - m.R * 0.3, m.R * 0.1, m.x, m.y, m.R);
    mg.addColorStop(0, '#fffdf4'); mg.addColorStop(1, '#efe0b8');
    sc.fillStyle = mg; sc.beginPath(); sc.arc(m.x, m.y, m.R, 0, TAU); sc.fill();
    sc.fillStyle = 'rgba(190,170,130,.28)';
    for (const [dx, dy, k] of [[0.3, -0.2, 0.22], [-0.35, 0.25, 0.16], [0.1, 0.45, 0.12], [-0.2, -0.45, 0.1]]) {
      sc.beginPath(); sc.arc(m.x + dx * m.R, m.y + dy * m.R, k * m.R, 0, TAU); sc.fill();
    }
  }
  PORTAL.sky = c; PORTAL.skyKey = key;
  return c;
}

// Colina con siluetas del mapa (pinos, cactus, tumbas o bloques) que se desplaza en paralaje.
function portalHill(map, base, amp, col, speed, seed, deco) {
  const off = reduceMotion ? 0 : menuT * speed;
  const y = x => base - amp * (0.55 + 0.45 * Math.sin((x + off) * 0.004 + seed) * Math.sin((x + off) * 0.0017 + seed * 2));
  ctx.fillStyle = col;
  ctx.beginPath(); ctx.moveTo(0, H);
  for (let x = 0; x <= W + 20; x += 20) ctx.lineTo(x, y(x));
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  if (!deco) return;
  const step = 46, kind = { desierto: 'cactus', cripta: 'tomb', bloques: 'block', castillo: 'tower', abismo: 'coral', volcan: 'spire', luna: 'dome', neon: 'tower2', pantano: 'willow', tormenta: 'spire', vacio: 'float', caos: 'tower' }[map.id] || 'pine';
  for (let i = Math.floor(off / step) - 1; i < (off + W) / step + 1; i++) {
    const h = hash(i, seed * 100 | 0);
    if (h % 3 === 0) continue;
    const x = i * step - off + (h >>> 8) % 30, gy = y(x) + 4, s = amp * (0.35 + ((h >>> 4) % 10) / 22);
    ctx.beginPath();
    if (kind === 'pine') {
      ctx.moveTo(x, gy - s * 1.6); ctx.lineTo(x + s * 0.45, gy - s * 0.6); ctx.lineTo(x + s * 0.3, gy - s * 0.6);
      ctx.lineTo(x + s * 0.6, gy); ctx.lineTo(x - s * 0.6, gy); ctx.lineTo(x - s * 0.3, gy - s * 0.6); ctx.lineTo(x - s * 0.45, gy - s * 0.6);
    } else if (kind === 'cactus') {
      ctx.rect(x - s * 0.12, gy - s * 1.2, s * 0.24, s * 1.2); ctx.rect(x - s * 0.45, gy - s * 0.8, s * 0.18, s * 0.45); ctx.rect(x + s * 0.27, gy - s * 0.95, s * 0.18, s * 0.5);
    } else if (kind === 'tomb') {
      ctx.moveTo(x - s * 0.3, gy); ctx.lineTo(x - s * 0.3, gy - s * 0.6); ctx.arc(x, gy - s * 0.6, s * 0.3, Math.PI, 0); ctx.lineTo(x + s * 0.3, gy);
    } else if (kind === 'tower') {
      ctx.rect(x - s * 0.25, gy - s * 1.5, s * 0.5, s * 1.5);
      ctx.moveTo(x - s * 0.35, gy - s * 1.5); ctx.lineTo(x, gy - s * 2.2); ctx.lineTo(x + s * 0.35, gy - s * 1.5);
    } else if (kind === 'coral') {
      ctx.rect(x - s * 0.08, gy - s * 1.1, s * 0.16, s * 1.1); ctx.rect(x - s * 0.45, gy - s * 0.8, s * 0.12, s * 0.5); ctx.rect(x + s * 0.3, gy - s * 1.0, s * 0.12, s * 0.6);
      ctx.rect(x - s * 0.45, gy - s * 0.42, s * 0.9, s * 0.12);
    } else if (kind === 'spire') {
      ctx.moveTo(x - s * 0.5, gy); ctx.lineTo(x - s * 0.1, gy - s * 1.4); ctx.lineTo(x + s * 0.15, gy - s * 0.9); ctx.lineTo(x + s * 0.3, gy - s * 1.2); ctx.lineTo(x + s * 0.55, gy);
    } else if (kind === 'tower2') {
      // Rascacielos con antena.
      ctx.rect(x - s * 0.3, gy - s * 1.9, s * 0.6, s * 1.9); ctx.rect(x + s * 0.3, gy - s * 1.1, s * 0.4, s * 1.1); ctx.rect(x - s * 0.03, gy - s * 2.4, s * 0.06, s * 0.5);
    } else if (kind === 'willow') {
      ctx.rect(x - s * 0.08, gy - s * 0.9, s * 0.16, s * 0.9); ctx.moveTo(x + s * 0.6, gy - s * 1.05); ctx.ellipse(x, gy - s * 1.05, s * 0.6, s * 0.4, 0, 0, TAU);
      ctx.rect(x - s * 0.55, gy - s * 1.05, s * 0.06, s * 0.7); ctx.rect(x + s * 0.48, gy - s * 1.05, s * 0.06, s * 0.6);
    } else if (kind === 'float') {
      // Islas de roca flotando.
      const fy = gy - s * (1 + Math.sin(menuT + i) * 0.15);
      ctx.moveTo(x - s * 0.6, fy); ctx.lineTo(x + s * 0.6, fy); ctx.lineTo(x + s * 0.15, fy + s * 0.6); ctx.lineTo(x - s * 0.1, fy + s * 0.45); ctx.closePath();
    } else if (kind === 'dome') {
      ctx.moveTo(x - s * 0.6, gy); ctx.arc(x, gy, s * 0.6, Math.PI, 0); ctx.rect(x - s * 0.04, gy - s * 1.1, s * 0.08, s * 0.5);
    } else {
      ctx.rect(x - s * 0.4, gy - s * 0.8, s * 0.8, s * 0.8);
    }
    ctx.fill();
  }
}

function renderMenuBg(dt) {
  menuT += dt;
  const map = mapById(S.map), P = PORTAL;
  ctx.drawImage(portalSky(map), 0, 0, W, H);
  // Estrellas que titilan
  for (let i = 0; i < 90; i++) {
    const h = hash(i, 17), x = (h % 1000) / 1000 * W, y = ((h >>> 10) % 1000) / 1000 * H * 0.6;
    const tw = reduceMotion ? 0.7 : 0.5 + 0.5 * Math.sin(menuT * (1 + (h >>> 20) % 3) + i);
    ctx.globalAlpha = 0.25 + 0.6 * tw;
    ctx.fillStyle = '#f4ecd8';
    const s = (h >>> 5) % 4 === 0 ? 2 : 1.2;
    ctx.fillRect(x, y, s, s);
  }
  ctx.globalAlpha = 1;
  const gy = H * (W > H ? 0.8 : 0.84);    // línea del suelo
  portalHill(map, gy - H * 0.14, H * 0.12, tone(map.accent, -0.42), 6, 1.3, true);
  portalHill(map, gy - H * 0.04, H * 0.09, tone(map.accent, -0.62), 14, 4.1, true);
  // niebla al pie de las colinas
  const fog = ctx.createLinearGradient(0, gy - H * 0.12, 0, gy + 10);
  fog.addColorStop(0, 'rgba(200,190,255,0)'); fog.addColorStop(1, 'rgba(200,190,255,.14)');
  ctx.fillStyle = fog; ctx.fillRect(0, gy - H * 0.12, W, H * 0.12 + 10);
  // suelo
  const gg = ctx.createLinearGradient(0, gy, 0, H);
  gg.addColorStop(0, tone(map.accent, -0.7)); gg.addColorStop(1, map.bg);
  ctx.fillStyle = gg; ctx.fillRect(0, gy, W, H - gy);
  ctx.fillStyle = tone(map.accent, -0.35); ctx.fillRect(0, gy, W, 2);
  // decorado del mapa en el suelo, desplazándose
  const goff = reduceMotion ? 0 : menuT * 30;
  for (let i = Math.floor(goff / 70) - 1; i < (goff + W) / 70 + 1; i++) {
    const h = hash(i, 55);
    drawDecor(map.decor[h % 3], i * 70 - goff + (h >>> 8) % 40, gy + 12 + (h >>> 12) % Math.max(8, (H - gy - 20) | 0), h);
  }

  // La batalla: escala según la pantalla para que se lea bien en móvil y en escritorio.
  const s = Math.max(1.3, Math.min(2.2, Math.min(W, H * 0.75) / 270));
  const groundY = gy + Math.min(H - gy - 10, 26 * s);
  const hx = Math.max(70, W * (W > H ? 0.2 : 0.18)), hy = groundY - 14 * s;
  if (!reduceMotion) {
    P.spawnT -= dt;
    if (P.spawnT <= 0 && P.mobs.length < 8) {
      P.spawnT = 0.9 + Math.random() * 0.9;
      const type = PARADE[(Math.random() * PARADE.length) | 0], et = ETYPES[type];
      const color = (map.colors && map.colors[type]) || et.color || '#ccc';
      P.mobs.push({ type, color, r: et.r, x: W + 60, y: groundY - (type === 'murcielago' ? 70 * s : et.r * s) - Math.random() * 8 * s,
        vx: -(type === 'lobo' ? 95 : type === 'murcielago' ? 80 : 45 + Math.random() * 25) * s, hp: type === 'bruto' ? 4 : 2, wob: Math.random() * TAU, flash: 0, frz: 0 });
    }
    P.fireT -= dt;
    const tgt = P.mobs.filter(m => m.hp > 0 && m.x < W - 20).sort((a, b) => a.x - b.x)[0];
    if (tgt) P.aim = Math.atan2(tgt.y - (hy - 2 * s), tgt.x - hx);
    if (tgt && P.fireT <= 0) {
      P.fireT = 0.42;
      const sp = 700;
      P.shots.push({ x: hx + Math.cos(P.aim) * 18 * s, y: hy - 2 * s + Math.sin(P.aim) * 18 * s, vx: Math.cos(P.aim) * sp, vy: Math.sin(P.aim) * sp, life: 1.2 });
    }
    for (const m of P.mobs) {
      m.x += m.vx * dt; m.wob += dt * 6; m.flash -= dt;
      if (m.type === 'murcielago') m.y += Math.sin(m.wob * 0.8) * 30 * s * dt;
      if (m.x < hx + 40 * s) m.hp = 0;
    }
    for (const b of P.shots) {
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      for (const m of P.mobs) {
        if (m.hp > 0 && Math.hypot(m.x - b.x, m.y - b.y) < m.r * s + 4) { m.hp--; m.flash = 0.1; m.x += 10 * s; b.life = 0; break; }
      }
    }
    for (const m of P.mobs) if (m.hp <= 0 && !m.dead) {
      m.dead = true;
      for (let i = 0; i < 14; i++) {
        const a = Math.random() * TAU, v = (60 + Math.random() * 160) * s;
        P.bits.push({ x: m.x, y: m.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60 * s, life: 0.6, max: 0.6, color: i % 3 ? m.color : '#fff', gem: false });
      }
      P.bits.push({ x: m.x, y: m.y, vx: 0, vy: -120 * s, life: 1.4, max: 1.4, color: '#5ab8ff', gem: true });
    }
    for (const q of P.bits) {
      q.life -= dt;
      if (q.gem) { const k = 1 - q.life / q.max; q.x += (hx - q.x) * Math.min(1, dt * 3 * k * 3); q.y += q.vy * dt * (1 - k) + (hy - q.y) * Math.min(1, dt * 3 * k * 3); }
      else { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 400 * s * dt; }
    }
    P.mobs = P.mobs.filter(m => !m.dead && m.x > -100);
    P.shots = P.shots.filter(b => b.life > 0 && b.x < W + 50);
    P.bits = P.bits.filter(q => q.life > 0);
  }

  // Luz de farol del héroe sobre el suelo
  ctx.save(); ctx.beginPath(); ctx.rect(0, gy, W, H - gy); ctx.clip();
  const lg = ctx.createRadialGradient(hx, groundY, 10, hx, groundY, 150 * s);
  lg.addColorStop(0, 'rgba(255,220,150,.24)'); lg.addColorStop(1, 'rgba(255,220,150,0)');
  ctx.fillStyle = lg; ctx.beginPath(); ctx.ellipse(hx, groundY, 150 * s, 50 * s, 0, 0, TAU); ctx.fill();
  ctx.restore();

  // Monstruos (de lejos a cerca), dibujados en directo y mirando hacia el héroe
  const saved = [camX, CVW];
  camX = -1e6; CVW = 0;
  for (const m of P.mobs) {
    ctx.save(); ctx.translate(m.x, m.y); ctx.scale(s, s);
    drawEnemy({ ...m, x: 0, y: 0 });
    ctx.restore();
  }
  [camX, CVW] = saved;

  // Héroe con su arma equipada
  const ch = charById(S.char), wpn = gearStats(myGear()).weapon || 'basico';
  ctx.save(); ctx.translate(hx, hy); ctx.scale(s, s);
  shadow(0, 0, 14);
  drawHero(0, 0, 14, ch, { x: Math.cos(P.aim) || 1, y: Math.sin(P.aim) * 0.5, side: 1, walk: 0, wpn, aim: P.aim }, Math.sin(menuT * 3) * 1);
  ctx.restore();

  // Disparos, chispas y cristales
  ctx.lineCap = 'round';
  for (const b of P.shots) {
    ctx.strokeStyle = 'rgba(255,233,168,.45)'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - b.vx * 0.035, b.y - b.vy * 0.035); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(b.x, b.y, 3, 0, TAU); ctx.fill();
  }
  ctx.lineCap = 'butt';
  for (const q of P.bits) {
    ctx.globalAlpha = Math.min(1, q.life / q.max * 1.5);
    if (q.gem) {
      const g = 6 * s / 1.4;
      ctx.beginPath(); ctx.moveTo(q.x, q.y - g); ctx.lineTo(q.x + g * 0.7, q.y); ctx.lineTo(q.x, q.y + g); ctx.lineTo(q.x - g * 0.7, q.y); ctx.closePath();
      paint('#5ab8ff', 1.5);
    } else { ctx.fillStyle = q.color; ctx.beginPath(); ctx.arc(q.x, q.y, 2.5 * s, 0, TAU); ctx.fill(); }
  }
  ctx.globalAlpha = 1;

  // Luciérnagas
  for (let i = 0; i < 16; i++) {
    const h = hash(i, 91), t = reduceMotion ? i : menuT * (0.2 + (h % 7) / 30) + i;
    const x = ((h % 1000) / 1000 * W + Math.sin(t) * 40 + menuT * 6) % (W + 40) - 20;
    const y = gy - H * 0.2 + ((h >>> 10) % 1000) / 1000 * H * 0.3 + Math.cos(t * 1.3) * 20;
    const a = 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + i));
    ctx.globalAlpha = a * 0.22; ctx.fillStyle = '#ffd84a';
    ctx.beginPath(); ctx.arc(x, y, 5, 0, TAU); ctx.fill();
    ctx.globalAlpha = a; ctx.fillStyle = '#fff6b0'; ctx.beginPath(); ctx.arc(x, y, 1.8, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// Vistas de la pantalla: en cooperativo local, una por jugador (lado a lado en horizontal,
// una encima de otra en vertical); si no, una sola centrada en el jugador de esta pantalla.
const splitSide = () => W >= H;
