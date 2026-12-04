'use strict';
/*
 * Horda Nocturna — Mascotas (te siguen y ayudan en la partida) y fusión de objetos
 * (3 objetos de la misma rareza se convierten en uno de la rareza siguiente).
 * Scripts clásicos que comparten el ámbito global: el orden de carga está en index.html.
 */

// ---------- Mascotas en la partida ----------
const petById = id => PETS.find(pt => pt.id === id);
const petCost = (pt, lvl) => (lvl ? Math.round(pt.cost * 0.5 * lvl ** 1.4 / 10) * 10 : pt.cost);
// La mascota va detrás de su dueño, flotando un poco. Se mueve en cada fotograma (también en los
// invitados, que la colocan ellos mismos a partir de la posición del jugador).
function followPets(dt) {
  if (!G) return;
  for (const p of G.players) {
    const pt = p.pet;
    if (!pt || p.gone) continue;
    const tx = p.x - (p.side || 1) * 30, ty = p.y - 16;
    if (pt.x == null || dist2(pt.x, pt.y, tx, ty) > 600 * 600) { pt.x = tx; pt.y = ty; }
    const k = Math.min(1, dt * 6);
    pt.x += (tx - pt.x) * k; pt.y += (ty - pt.y) * k;
  }
}
// Lo que hace cada mascota (solo en el anfitrión o en solitario).
const PET_ACT = {
  perro(p, pt) {
    pt.t = 6 - 0.5 * pt.lvl;
    const R = 220 + 40 * pt.lvl;
    let n = 0;
    for (const g of G.gems) if (!g.dead && dist2(g.x, g.y, p.x, p.y) < R * R) { g.mag = true; n++; }
    for (const k of G.pickups) if (!k.dead && k.type === 'moneda' && dist2(k.x, k.y, p.x, p.y) < R * R) { k.mag = true; n++; }
    if (n) addText(pt.x, pt.y - 18, '🐾', '#ffd75e');
  },
  buho(p, pt) {
    const t = nearest(pt.x, pt.y, 1, 460)[0];
    if (!t) { pt.t = 0.3; return; }
    pt.t = 1.6 - 0.1 * pt.lvl;
    const a = Math.atan2(t.y - pt.y, t.x - pt.x);
    G.bullets.push({ kind: 'bala', x: pt.x, y: pt.y, vx: Math.cos(a) * 560, vy: Math.sin(a) * 560, r: 4, dmg: (8 + 4 * pt.lvl) * p.stats.dmg, life: 1, pierce: pt.lvl >= 5 ? 1 : 0, hit: new Set(), color: '#e8d8b0', kb: 60 });
    sfx('pew', 0.1);
  },
  gato(p, pt) {
    pt.t = 11 - pt.lvl;
    if (p.hp < p.maxHp && !G.noHeal) { heal(p, 3 + pt.lvl); burst(p.x, p.y, '#6fffb0', 8, 80); }
  },
  dragon(p, pt) {
    const t = nearest(pt.x, pt.y, 1, 420)[0];
    if (!t) { pt.t = 0.3; return; }
    pt.t = 3.6 - 0.2 * pt.lvl;
    const a = Math.atan2(t.y - pt.y, t.x - pt.x);
    G.bullets.push({ kind: 'cohete', x: pt.x, y: pt.y, vx: Math.cos(a) * 360, vy: Math.sin(a) * 360, r: 7, dmg: (16 + 7 * pt.lvl) * p.stats.dmg, R: 60 + 4 * pt.lvl, life: 2 });
    sfx('launch', 0.15);
  },
};
function updatePets(dt) {
  for (const p of G.players) {
    const pt = p.pet;
    if (!pt || p.down || p.gone || !PET_ACT[pt.id]) continue;
    pt.t -= dt;
    if (pt.t > 0) continue;
    // El daño de la mascota se apunta aparte en las estadísticas del final.
    const src = { p, id: 'pet:' + pt.id }, nb = G.bullets.length;
    DSRC = src;
    PET_ACT[pt.id](p, pt);
    for (let i = nb; i < G.bullets.length; i++) G.bullets[i].src = src;
    DSRC = null;
  }
}
function drawPets() {
  const now = performance.now() / 1000;
  for (const p of G.players) {
    const pt = p.pet;
    if (!pt || p.gone || pt.x == null) continue;
    const def = petById(pt.id);
    if (!def) continue;
    const bob = Math.sin(now * 4 + p.idx) * 3;
    ctx.save();
    ctx.globalAlpha = p.down ? 0.4 : 1;
    ctx.fillStyle = 'rgba(0,0,0,.25)';
    ctx.beginPath(); ctx.ellipse(pt.x, pt.y + 14, 10, 3.5, 0, 0, TAU); ctx.fill();
    ctx.font = `22px ${FONT_U}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if ((p.side || 1) < 0) { ctx.translate(pt.x, pt.y + bob); ctx.scale(-1, 1); ctx.fillText(def.icon, 0, 0); }
    else ctx.fillText(def.icon, pt.x, pt.y + bob);
    ctx.restore();
  }
}

// ---------- Tienda de mascotas (Equipo → Mascotas) ----------
function renderPets(box) {
  box.innerHTML = '<p class="sub" style="grid-column:1/-1">Tu mascota te sigue en la partida y te ayuda. Llevas <b>una</b> a la vez; se compran con oro y se mejoran hasta el nivel 5.</p>';
  for (const pt of PETS) {
    const lvl = S.pets[pt.id] || 0, on = S.pet === pt.id;
    const d = document.createElement('div');
    d.className = 'sel item petcard' + (on ? ' equipped' : '') + (lvl ? '' : ' missing');
    d.innerHTML = `<div class="ic petic">${pt.icon}</div><div class="nm">${pt.name}</div>` +
      `<div class="rar">${lvl ? `Nv. ${lvl}/${PET_MAX}` : 'Sin comprar'}${on ? ' · contigo' : ''}</div>` +
      `<div class="ds">${pt.desc}</div><div class="st">${pt.lv(Math.max(1, lvl))}</div>` +
      (lvl && lvl < PET_MAX ? `<div class="st next">Nv. ${lvl + 1}: ${pt.lv(lvl + 1)}</div>` : '');
    const btns = document.createElement('div');
    btns.className = 'btns';
    const mk = (text, cls, fn) => { const b = document.createElement('button'); b.textContent = text; if (cls) b.className = cls; b.addEventListener('click', fn); btns.appendChild(b); return b; };
    if (!lvl) {
      const b = mk(`Comprar · 🪙 ${pt.cost}`, 'primary', () => {
        if (S.gold < pt.cost) { bump(d); eqMsg('No tienes oro suficiente.', true); return; }
        S.gold -= pt.cost; S.pets[pt.id] = 1; if (!S.pet) S.pet = pt.id;
        save(); Sound.play('buy'); eqMsg(`✔ ¡${pt.icon} ${pt.name} ya es tuya!`); renderEquip();
      });
      if (S.gold < pt.cost) b.style.opacity = '.6';
    } else {
      mk(on ? 'Dejar en casa' : 'Llevar', on ? '' : 'primary', () => {
        S.pet = on ? '' : pt.id; save(); Sound.play('click'); eqMsg(''); renderEquip();
      });
      if (lvl < PET_MAX) {
        const cost = petCost(pt, lvl);
        const b = mk(`⬆ 🪙 ${cost}`, '', () => {
          if (S.gold < cost) { bump(d); eqMsg('No tienes oro suficiente.', true); return; }
          S.gold -= cost; S.pets[pt.id] = lvl + 1; save(); Sound.play('buy');
          eqMsg(`✔ ${pt.icon} ${pt.name} sube a nivel ${lvl + 1}: ${pt.lv(lvl + 1)}`); renderEquip();
        });
        if (S.gold < cost) b.style.opacity = '.6';
      } else mk('MÁX', '', () => {}).disabled = true;
    }
    d.appendChild(btns);
    box.appendChild(d);
  }
}

// ---------- Fusión de objetos (Equipo → Fusión) ----------
// Se eligen 3 objetos de la misma rareza (sin equipar) y se convierten en uno al azar de la rareza
// siguiente. El nuevo empieza al nivel más bajo de los tres; si ya lo tenías, sube un nivel.
const RAR_ORDER = ['comun', 'raro', 'epico', 'legendario'];
const FUSE_COST = { comun: 100, raro: 250, epico: 600 };
const fuseSel = [];
function renderFusion(box) {
  // Quitar de la selección lo que ya no se puede usar (vendido, fusionado o equipado).
  for (let i = fuseSel.length - 1; i >= 0; i--) if (!S.items[fuseSel[i]] || Object.values(S.equip).includes(fuseSel[i])) fuseSel.splice(i, 1);
  const rar = fuseSel.length ? itemById(fuseSel[0]).rarity : null;
  const next = rar && RAR_ORDER[RAR_ORDER.indexOf(rar) + 1];
  const slots = [0, 1, 2].map(i => {
    const it = itemById(fuseSel[i]);
    return it ? `<button class="fslot full" data-un="${it.id}" style="--rc:${RARITY[it.rarity].color}"><span>${it.icon}</span><small>Nv. ${S.items[it.id]}</small></button>` : '<div class="fslot"><span>＋</span></div>';
  }).join('<span class="fplus">+</span>');
  const ready = fuseSel.length === 3;
  box.innerHTML =
    `<div class="fuse"><p class="sub">Elige <b>3 objetos de la misma rareza</b> (sin equipar). Se convierten en uno al azar de la <b>rareza siguiente</b>, que empieza al nivel más bajo de los tres. Si ya lo tenías, sube un nivel.</p>` +
    `<div class="frow">${slots}<span class="fplus">→</span><div class="fslot res"${next ? ` style="--rc:${RARITY[next].color}"` : ''}><span>${next ? '❔' : '✨'}</span><small>${next ? RARITY[next].name : ''}</small></div></div>` +
    `<button id="fuseGo" class="primary"${ready ? '' : ' disabled'}>⚗️ Fusionar${ready ? ` · 🪙 ${FUSE_COST[rar]}` : ''}</button></div>`;
  const pool = ITEMS.filter(it => S.items[it.id] && it.rarity !== 'legendario' && !Object.values(S.equip).includes(it.id))
    .sort((a, b) => RAR_ORDER.indexOf(a.rarity) - RAR_ORDER.indexOf(b.rarity) || (S.items[a.id] - S.items[b.id]));
  if (!pool.length) box.insertAdjacentHTML('beforeend', '<p class="sub" style="grid-column:1/-1">No tienes objetos para fusionar (los legendarios y los equipados no se pueden).</p>');
  for (const it of pool) {
    const on = fuseSel.includes(it.id), ok = !rar || it.rarity === rar;
    const b = document.createElement('button');
    b.className = 'sel item fpick' + (on ? ' equipped' : '') + (ok ? '' : ' missing');
    b.style.setProperty('--rc', RARITY[it.rarity].color);
    b.innerHTML = `<div class="ic" style="font-size:26px">${it.icon}</div><div class="nm">${it.name}</div><div class="rar"><span class="badge">${RARITY[it.rarity].name}</span> Nv. ${S.items[it.id]}</div>`;
    b.addEventListener('click', () => {
      if (on) fuseSel.splice(fuseSel.indexOf(it.id), 1);
      else if (!ok) { bump(b); eqMsg('Tienen que ser los tres de la misma rareza.', true); return; }
      else if (fuseSel.length < 3) fuseSel.push(it.id);
      Sound.play('click'); eqMsg(''); renderEquip();
    });
    box.appendChild(b);
  }
  box.querySelectorAll('[data-un]').forEach(b => b.addEventListener('click', () => { fuseSel.splice(fuseSel.indexOf(b.dataset.un), 1); Sound.play('click'); renderEquip(); }));
  const go = $('fuseGo');
  if (go) go.addEventListener('click', doFuse);
}
function doFuse() {
  if (fuseSel.length !== 3) return;
  const its = fuseSel.map(itemById), rar = its[0].rarity, next = RAR_ORDER[RAR_ORDER.indexOf(rar) + 1];
  if (!next || its.some(it => !it || it.rarity !== rar || !S.items[it.id])) return;
  const cost = FUSE_COST[rar];
  if (S.gold < cost) { eqMsg('No tienes oro suficiente para fusionar.', true); Sound.play('error'); return; }
  S.gold -= cost;
  const lvl = Math.max(1, Math.min(...its.map(it => S.items[it.id])));
  if (!S.fused) S.fused = {};
  for (const it of its) { delete S.items[it.id]; S.fused[it.id] = (S.fused[it.id] || 0) + 1; for (const k in S.equip) if (S.equip[k] === it.id) delete S.equip[k]; }
  fuseSel.length = 0;
  // Premio: uno al azar de la rareza siguiente (antes los que aún no tienes).
  const cands = ITEMS.filter(it => it.rarity === next), fresh = cands.filter(it => !S.items[it.id]);
  const got = pick(fresh.length ? fresh : cands), had = S.items[got.id] || 0;
  let res, status;
  if (!had) { S.items[got.id] = lvl; res = 'new'; status = `¡Nuevo! · Nv. ${lvl}`; }
  else if (had < ITEM_MAX) { S.items[got.id] = had + 1; res = 'up'; status = `Sube a Nv. ${had + 1}`; }
  else { const g = Math.round(RARITY[got.rarity].price * 0.15 / 10) * 10; S.gold += g; res = 'gold'; status = `Ya al máximo · +🪙 ${g}`; }
  save();
  Sound.play('evolve');
  eqMsg(`⚗️ Fusión: ${got.icon} ${got.name} (${RARITY[got.rarity].name}) · ${status}`);
  renderEquip();
  showLootPop(got, { kind: res }, status);
}

// Daño de la mascota en la pantalla final.
const petDmgInfo = id => { const pt = petById(String(id).slice(4)); return pt ? { icon: pt.icon, name: pt.name } : null; };

// La ventana del objeto conseguido vive dentro de la ruleta; se saca fuera para poder usarla también aquí.
document.body.appendChild($('rouPop'));
