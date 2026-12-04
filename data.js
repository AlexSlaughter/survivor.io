'use strict';
/* Datos de Horda Nocturna: armas, objetos, enemigos, personajes, mapas y tienda. */
window.HN_DATA = {
  WEAPONS: {
    chispa: {
      name: 'Chispa Arcana', icon: '✨', desc: 'Dispara al enemigo más cercano.',
      up: ['+1 proyectil', 'Más daño y recarga más rápida', 'Atraviesa enemigos', '+1 proyectil'],
      evo: 'tomo', evoName: 'Tormenta Arcana',
    },
    orbe: {
      name: 'Cuchillas Orbitales', icon: '🌀', desc: 'Cuchillas que giran a tu alrededor.',
      up: ['+1 cuchilla', '+1 cuchilla', 'Más daño y radio', '+1 cuchilla'],
      evo: 'lupa', evoName: 'Anillo Eterno',
    },
    halo: {
      name: 'Halo Ardiente', icon: '🔥', desc: 'Quema a los enemigos cercanos.',
      up: ['Más radio y daño', 'Más radio y daño', 'Más radio y daño', 'Más radio y daño'],
      evo: 'corazon', evoName: 'Sol Interior',
    },
    rayo: {
      name: 'Rayo Celeste', icon: '⚡', desc: 'Rayos caen sobre enemigos al azar.',
      up: ['Más daño y recarga más rápida', '+1 rayo', 'Más daño', '+1 rayo'],
      evo: 'reloj', evoName: 'Juicio Tronante',
    },
    disco: {
      name: 'Disco Retornante', icon: '🥏', desc: 'Un disco que va hacia el enemigo más cercano y vuelve atravesándolo todo.',
      up: ['Más daño', '+1 disco', 'Más daño y recarga más rápida', '+1 disco'],
      evo: 'poder', evoName: 'Eclipse Giratorio',
    },
    dagas: {
      name: 'Dagas Arrojadizas', icon: '🔪', desc: 'Lanza dagas rápidas hacia donde miras.',
      up: ['+1 daga', 'Más daño y cadencia', 'Atraviesan a un enemigo', '+1 daga'],
      evo: 'botas', evoName: 'Tormenta de Acero',
    },
    latigo: {
      name: 'Látigo de Espinas', icon: '🪢', desc: 'Azota en línea hacia el enemigo más cercano.',
      up: ['Más daño y alcance', 'Azota también hacia atrás', 'Más daño y rapidez', 'Más daño y alcance'],
      evo: 'coraza', evoName: 'Látigo Vampírico',
    },
    meteoro: {
      name: 'Lluvia de Meteoros', icon: '☄️', desc: 'Meteoros caen sobre los enemigos y explotan en área.',
      up: ['Más daño', '+1 meteoro', 'Más daño y explosión más grande', '+1 meteoro'],
      evo: 'pergamino', evoName: 'Apocalipsis',
    },
    hielo: {
      name: 'Nova Helada', icon: '❄️', desc: 'Onda de hielo a tu alrededor que daña y ralentiza.',
      up: ['Más radio y daño', 'Ralentiza más tiempo', 'Más radio y daño', 'Más daño y recarga más rápida'],
      evo: 'iman', evoName: 'Cero Absoluto',
    },
    veneno: {
      name: 'Frasco Tóxico', icon: '🧪', desc: 'Lanza frascos que dejan charcos de veneno en el suelo.',
      up: ['Más daño', 'Charco más grande y duradero', '+1 frasco', 'Más daño y charco más grande'],
      evo: 'lupa', evoName: 'Pantano Pestilente',
    },
    cadena: {
      name: 'Cadena Eléctrica', icon: '⛓️', desc: 'Un relámpago salta de enemigo en enemigo.',
      up: ['+1 salto', 'Más daño y saltos más largos', '+1 salto', 'Más daño y recarga más rápida'],
      evo: 'mana', evoName: 'Red de Relámpagos',
    },
    torbellino: {
      name: 'Torbellino', icon: '🌪️', desc: 'Lanza un remolino lento que golpea una y otra vez a lo que atraviesa.',
      up: ['Más daño', '+1 torbellino', 'Dura más y es más grande', 'Más daño y recarga más rápida'],
      evo: 'capa', evoName: 'Huracán Sombrío',
    },
    minas: {
      name: 'Minas Saltarinas', icon: '💣', desc: 'Siembra minas a tu alrededor que explotan al pisarlas.',
      up: ['Más daño', 'Explosión más grande', '+1 mina', 'Más daño y recarga más rápida'],
      evo: 'espinas', evoName: 'Campo Minado',
    },
    espiritus: {
      name: 'Espíritus Errantes', icon: '👻', desc: 'Espíritus que persiguen a los enemigos.',
      up: ['+1 espíritu', 'Más daño', '+1 espíritu', 'Atraviesan a un enemigo'],
      evo: 'colmillo', evoName: 'Almas Hambrientas',
    },
    terremoto: {
      name: 'Pisotón Sísmico', icon: '🪨', desc: 'Una onda sísmica a tu alrededor que daña, aparta y ralentiza.',
      up: ['Más radio y daño', 'Más daño y recarga más rápida', 'Más radio y daño', 'Más daño y recarga más rápida'],
      evo: 'trebol', evoName: 'Cataclismo',
    },
  },

  // Armas principales: el ataque principal de cualquier personaje. Todos empiezan con el básico;
  // las demás salen en la ruleta de cofres y se equipan en el hueco de arma.
  MAIN_WEAPONS: {
    basico: {
      name: 'Pistola', icon: '🔫', desc: 'Ataque básico: dispara al enemigo más cercano.',
      up: ['Más daño y cadencia', '+1 bala', 'Más daño y cadencia', '+1 bala'],
    },
    revolver: {
      name: 'Revólver', icon: '🤠', desc: 'Balas pesadas que atraviesan a un enemigo.',
      up: ['Más daño y cadencia', 'Más daño y cadencia', '+1 bala', 'Más daño y cadencia'],
    },
    escopeta: {
      name: 'Escopeta', icon: '💥', desc: 'Ráfaga de perdigones a corta distancia que empuja a los enemigos.',
      up: ['Más daño y cadencia', '+1 perdigón', 'Más daño y cadencia', '+1 perdigón'],
    },
    subfusil: {
      name: 'Subfusil', icon: '🎇', desc: 'Lluvia de balas rápidas con algo de dispersión.',
      up: ['Más daño y cadencia', 'Más daño y cadencia', 'Más daño y cadencia', 'Más daño y cadencia'],
    },
    francotirador: {
      name: 'Francotirador', icon: '🔭', desc: 'Disparo lento y devastador que atraviesa a todos. Apunta a los más duros.',
      up: ['Más daño y cadencia', 'Más daño y cadencia', 'Más daño y cadencia', 'Más daño y cadencia'],
    },
    katana: {
      name: 'Katana', icon: '🗡️', desc: 'Tajo en arco a los enemigos cercanos.',
      up: ['Más daño y rapidez', 'Más alcance', 'Más daño y rapidez', 'Más alcance'],
    },
    lanzacohetes: {
      name: 'Lanzacohetes', icon: '🚀', desc: 'Cohetes que explotan y dañan en área.',
      up: ['Más daño y cadencia', 'Explosión más grande', '+1 cohete', 'Más daño y explosión más grande'],
    },
    espada_pixel: {
      name: 'Espada de Steve', icon: '⚔️', desc: 'Tajos rápidos al frente con un 20% de golpe crítico (daño doble).',
      up: ['Más daño y rapidez', 'Más alcance', 'Más daño y rapidez', 'Más alcance'],
    },
    shuriken: {
      name: 'Shurikens de Naruto', icon: '✴️', desc: 'Abanico de estrellas ninja que atraviesan a dos enemigos.',
      up: ['Más daño y cadencia', '+1 shuriken', 'Más daño y cadencia', '+1 shuriken'],
    },
    escudo: {
      name: 'Escudo del Capitán América', icon: '🛡️', desc: 'Escudo que se lanza, atraviesa todo y vuelve a tu mano.',
      up: ['Más daño', 'Más daño y cadencia', '+1 escudo', 'Más daño y cadencia'],
    },
    martillo: {
      name: 'Martillo de Mordekaiser', icon: '🔨', desc: 'Golpe al suelo que daña y aparta a todo lo que te rodea.',
      up: ['Más daño y rapidez', 'Más radio', 'Más daño y rapidez', 'Más radio'],
    },
    nichirin: {
      name: 'Katana Nichirin', icon: '🌊', desc: 'Tajo de agua muy amplio y rápido delante de ti.',
      up: ['Más daño y rapidez', 'Más alcance', 'Más daño y rapidez', 'Más alcance'],
    },
    gomu: {
      name: 'Puño Gomu Gomu', icon: '👊', desc: 'Tu brazo se estira y golpea a todo lo que hay en línea recta.',
      up: ['Más daño y rapidez', 'Más alcance', 'Más daño y rapidez', 'Más alcance'],
    },
    destello: {
      name: 'Destello Negro', icon: '🖤', desc: 'Golpe a tu alrededor; uno de cada cuatro es un destello que hace daño x2,5.',
      up: ['Más daño y rapidez', 'Más radio', 'Más daño y rapidez', 'Más radio'],
    },
    balon: {
      name: 'Balón de Fútbol', icon: '⚽', desc: 'Chut potente que atraviesa a tres enemigos y los aparta lejos.',
      up: ['Más daño y cadencia', 'Más daño y cadencia', '+1 balón', 'Más daño y cadencia'],
    },
    onda_ki: {
      name: 'Kamehameha', icon: '🔆', desc: 'Gran onda de energía que atraviesa toda la pantalla.',
      up: ['Más daño y cadencia', 'Rayo más ancho', 'Más daño y cadencia', 'Rayo más ancho'],
    },
  },

  PASSIVES: {
    poder:   { name: 'Gema de Poder',   icon: '💎', desc: '+10% de daño.',                      max: 5, apply: p => { p.stats.dmg += 0.10; } },
    reloj:   { name: 'Reloj de Arena',  icon: '⏳', desc: '-8% tiempo de recarga.',             max: 5, apply: p => { p.stats.cd *= 0.92; } },
    botas:   { name: 'Botas Veloces',   icon: '👢', desc: '+10% velocidad de movimiento.',      max: 5, apply: p => { p.stats.speed += 0.10; } },
    corazon: { name: 'Corazón Vivo',    icon: '❤️', desc: '+20 vida máx. y +0.5 vida/s.',       max: 5, apply: p => { p.maxHp += 20; p.hp += 20; p.stats.regen += 0.5; } },
    iman:    { name: 'Imán Lunar',      icon: '🧲', desc: '+30% radio de recogida.',            max: 5, apply: p => { p.stats.magnet += 0.30; } },
    lupa:    { name: 'Lente Prisma',    icon: '🔍', desc: '+10% área de ataque.',               max: 5, apply: p => { p.stats.area += 0.10; } },
    tomo:    { name: 'Tomo Duplicador', icon: '📘', desc: '+1 proyectil para todas las armas.', max: 2, apply: p => { p.stats.proj += 1; } },
    coraza:  { name: 'Coraza de Hierro', icon: '🛡️', desc: '+1 armadura: cada golpe te quita 1 menos (como mucho, un 70% menos).', max: 5, apply: p => { p.stats.armor += 1; } },
    pergamino: { name: 'Pergamino Sabio', icon: '📜', desc: '+10% de experiencia.',             max: 5, apply: p => { p.stats.xp += 0.10; } },
    capa:    { name: 'Capa Sombría',    icon: '🦇', desc: '+6% de probabilidad de esquivar un golpe.', max: 5, apply: p => { p.stats.dodge += 0.06; } },
    espinas: { name: 'Cota de Espinas', icon: '🌵', desc: 'Al recibir un golpe, dañas y apartas a los enemigos cercanos (más daño cuanto más nivel tengas).', max: 5, apply: p => { p.stats.thorns += 15; } },
    colmillo: { name: 'Colmillo Vampírico', icon: '🦷', desc: '+10% de probabilidad de curarte 3 de vida al derrotar a un enemigo cercano.', max: 5, apply: p => { p.stats.leech += 0.10; } },
    trebol:  { name: 'Trébol de la Suerte', icon: '🍀', desc: '+25% de monedas, comida e imanes que sueltan los enemigos.', max: 5, apply: p => { p.stats.luck += 0.25; } },
    mana:    { name: 'Cristal de Maná', icon: '🔮', desc: 'Un escudo bloquea un golpe cada pocos segundos (más a menudo con cada nivel).', max: 5, apply: p => { p.stats.mana += 1; } },
  },

  ETYPES: {
    slime:      { hp: 12, speed: 55,  dmg: 8,  r: 12, xp: 1 },
    murcielago: { hp: 7,  speed: 105, dmg: 6,  r: 9,  xp: 1 },
    espectro:   { hp: 24, speed: 75,  dmg: 10, r: 13, xp: 2 },
    bruto:      { hp: 60, speed: 42,  dmg: 15, r: 18, xp: 4 },
    // Enemigos a distancia: se quedan lejos y disparan proyectiles que se pueden esquivar.
    escupidor:  { hp: 16, speed: 52,  dmg: 6,  r: 12, xp: 2, color: '#a6e05a',
      ranged: { range: 230, cd: 4.2, spd: 140, dmg: 7, n: 1, spread: 0, color: '#c8ff6a' } },
    brujo:      { hp: 48, speed: 46,  dmg: 10, r: 15, xp: 4, color: '#c47bff',
      ranged: { range: 260, cd: 5.0, spd: 130, dmg: 10, n: 2, spread: 0.3, color: '#e3a6ff' } },
    // Rápida y en zigzag, pero muy frágil.
    arana:      { hp: 9,  speed: 118, dmg: 6,  r: 10, xp: 1, color: '#cfd2e0', zigzag: true },
    // Se para, avisa (brilla en rojo) y embiste en línea recta: apártate de su camino.
    lobo:       { hp: 34, speed: 66,  dmg: 13, r: 14, xp: 3, color: '#a9b3c9',
      charge: { range: 270, cd: 3.6, wind: 0.65, speed: 440, time: 0.55 } },
    // Corre hacia ti y, al llegar, parpadea y explota: aléjate antes de que estalle.
    calabaza:   { hp: 22, speed: 84,  dmg: 4,  r: 13, xp: 2, color: '#ff9a3c',
      bomb: { range: 48, fuse: 0.9, R: 72, dmg: 20 } },
    // Lento, enorme y muy resistente; casi no se le puede empujar.
    golem:      { hp: 200, speed: 30, dmg: 20, r: 24, xp: 14, color: '#9b97ad', heavy: true },
    // Se queda lejos e invoca arañas cada pocos segundos: ve a por él.
    invocador:  { hp: 80, speed: 44,  dmg: 10, r: 15, xp: 6, color: '#5fe0c0',
      summon: { range: 290, cd: 7, n: 2, type: 'arana' } },
  },

  // Logros: `stat` es la estadística que se mide (ver statValue en js/progreso.js) y `goal`, la meta.
  // Recompensa: `g` (oro) o `c` (un cofre, que se abre en Equipo → Cofres).
  ACHIEVEMENTS: [
    { id: 'kills1',   icon: '🗡️', name: 'Primeros pasos',      desc: 'Derrota 100 enemigos',                     stat: 'kills',   goal: 100,    rw: { g: 50 } },
    { id: 'kills2',   icon: '⚔️', name: 'Matahordas',          desc: 'Derrota 5.000 enemigos',                   stat: 'kills',   goal: 5000,   rw: { g: 300 } },
    { id: 'kills3',   icon: '☠️', name: 'Exterminador',        desc: 'Derrota 50.000 enemigos',                  stat: 'kills',   goal: 50000,  rw: { c: 'plata' } },
    { id: 'kills4',   icon: '🌋', name: 'Leyenda de la horda',  desc: 'Derrota 250.000 enemigos',                 stat: 'kills',   goal: 250000, rw: { c: 'oro' } },
    { id: 'boss1',    icon: '🎯', name: 'Cazajefes',           desc: 'Derrota 10 jefes',                         stat: 'boss',    goal: 10,     rw: { g: 200 } },
    { id: 'boss2',    icon: '👹', name: 'Azote de los jefes',  desc: 'Derrota 75 jefes',                         stat: 'boss',    goal: 75,     rw: { c: 'oro' } },
    { id: 'win1',     icon: '👑', name: 'Primera victoria',    desc: 'Derrota al Rey del Abismo',                stat: 'wins',    goal: 1,      rw: { c: 'madera' } },
    { id: 'win2',     icon: '🏰', name: 'Veterano',            desc: 'Gana 15 partidas',                         stat: 'wins',    goal: 15,     rw: { c: 'plata' } },
    { id: 'runs1',    icon: '🔁', name: 'Constante',           desc: 'Juega 25 partidas',                        stat: 'runs',    goal: 25,     rw: { g: 250 } },
    { id: 'evo1',     icon: '✨', name: 'Alquimista',          desc: 'Evoluciona un arma',                       stat: 'evos',    goal: 1,      rw: { g: 100 } },
    { id: 'evo3',     icon: '🌟', name: 'Triple evolución',    desc: 'Evoluciona 3 armas en una misma partida',  stat: 'evoRun',  goal: 3,      rw: { c: 'plata' } },
    { id: 'nohit',    icon: '🫥', name: 'Intocable',           desc: 'Aguanta 3 minutos sin recibir ningún golpe', stat: 'noHit', goal: 180,    rw: { g: 300 }, time: true },
    { id: 'lvl50',    icon: '📈', name: 'Nivel 50',            desc: 'Llega al nivel 50 en una partida',         stat: 'lvl',     goal: 50,     rw: { g: 300 } },
    { id: 'gold',     icon: '💰', name: 'Rico',                desc: 'Gana 10.000 de oro en total',              stat: 'gold',    goal: 10000,  rw: { c: 'plata' } },
    { id: 'hard1',    icon: '💀', name: 'Sin miedo',           desc: 'Gana una partida en Hardcore',             stat: 'hwins',   goal: 1,      rw: { c: 'oro' } },
    { id: 'maps5',    icon: '🧭', name: 'Trotamundos',         desc: 'Gana en 5 mapas distintos',                stat: 'mapsWon', goal: 5,      rw: { c: 'plata' } },
    { id: 'mapsAll',  icon: '🗺️', name: 'Conquistador',        desc: 'Gana en todos los mapas',                  stat: 'mapsWon', goal: 'maps', rw: { c: 'oro' } },
    { id: 'chars',    icon: '🎭', name: 'Coleccionista',       desc: 'Desbloquea todos los personajes',          stat: 'chars',   goal: 'chars', rw: { g: 500 } },
    { id: 'legend',   icon: '🔶', name: 'Legendario',          desc: 'Consigue un objeto legendario',            stat: 'legend',  goal: 1,      rw: { g: 300 } },
    { id: 'endless1', icon: '♾️', name: 'Incansable',          desc: 'Sin Fin: aguanta 15:00',                   stat: 'endBest', goal: 900,    rw: { c: 'plata' }, time: true },
    { id: 'endless2', icon: '🌌', name: 'Eterno',              desc: 'Sin Fin: aguanta 20:00',                   stat: 'endBest', goal: 1200,   rw: { c: 'oro' }, time: true },
    { id: 'coop1',    icon: '🤝', name: 'Trabajo en equipo',   desc: 'Gana una partida en cooperativo',          stat: 'coopWins', goal: 1,     rw: { c: 'madera' } },
    { id: 'bestiary', icon: '📖', name: 'Naturalista',         desc: 'Descubre todo el bestiario',               stat: 'bestiary', goal: 'bestiary', rw: { g: 400 } },
    { id: 'mis20',    icon: '🎯', name: 'Disciplinado',        desc: 'Completa 20 misiones',                     stat: 'mis',     goal: 20,     rw: { c: 'oro' } },
    // Más metas de los mismos contadores.
    { id: 'kills0',   icon: '🔪', name: 'Cazador',             desc: 'Derrota 1.000 enemigos',                   stat: 'kills',   goal: 1000,   rw: { g: 150 } },
    { id: 'boss3',    icon: '🐲', name: 'Matadragones',        desc: 'Derrota 250 jefes',                        stat: 'boss',    goal: 250,    rw: { c: 'oro' } },
    { id: 'king25',   icon: '🫅', name: 'Regicida',            desc: 'Derrota 25 veces al Rey del Abismo',       stat: 'bk:boss3', goal: 25,   rw: { c: 'oro' } },
    { id: 'win3',     icon: '🏆', name: 'Campeón',             desc: 'Gana 50 partidas',                         stat: 'wins',    goal: 50,     rw: { c: 'oro' } },
    { id: 'runs2',    icon: '♻️', name: 'Trasnochador', desc: 'Juega 100 partidas',                  stat: 'runs',    goal: 100,    rw: { c: 'plata' } },
    { id: 'evo2',     icon: '🔮', name: 'Gran alquimista',     desc: 'Evoluciona 25 armas',                      stat: 'evos',    goal: 25,     rw: { c: 'plata' } },
    { id: 'evo4',     icon: '⚗️', name: 'Maestro alquimista',  desc: 'Evoluciona 100 armas',                     stat: 'evos',    goal: 100,    rw: { c: 'oro' } },
    { id: 'lvl75',    icon: '🚀', name: 'Nivel 75',            desc: 'Llega al nivel 75 en una partida',         stat: 'lvl',     goal: 75,     rw: { c: 'plata' } },
    { id: 'nohit2',   icon: '👻', name: 'Fantasma',            desc: 'Aguanta 5 minutos sin recibir ningún golpe', stat: 'noHit', goal: 300,    rw: { c: 'oro' }, time: true },
    { id: 'gold2',    icon: '💎', name: 'Millonario',          desc: 'Gana 50.000 de oro en total',              stat: 'gold',    goal: 50000,  rw: { c: 'oro' } },
    { id: 'gold3',    icon: '🏦', name: 'Banquero',            desc: 'Gana 250.000 de oro en total',             stat: 'gold',    goal: 250000, rw: { c: 'oro' } },
    { id: 'hard2',    icon: '🩸', name: 'Corazón de hierro',   desc: 'Gana 5 partidas en Hardcore',              stat: 'hwins',   goal: 5,      rw: { c: 'oro' } },
    { id: 'endless3', icon: '🌠', name: 'Inmortal',            desc: 'Sin Fin: aguanta 30:00',                   stat: 'endBest', goal: 1800,   rw: { c: 'oro' }, time: true },
    { id: 'coop2',    icon: '🫂', name: 'Inseparables',        desc: 'Gana 5 partidas en cooperativo',           stat: 'coopWins', goal: 5,     rw: { c: 'plata' } },
    { id: 'mis50',    icon: '📋', name: 'Cumplidor',           desc: 'Completa 50 misiones',                     stat: 'mis',     goal: 50,     rw: { c: 'oro' } },
    { id: 'time1',    icon: '⏳', name: 'Una hora en la noche', desc: 'Juega 1 hora en total',                   stat: 'time',    goal: 3600,   rw: { g: 200 }, time: true },
    { id: 'time2',    icon: '🌙', name: 'Noctámbulo',          desc: 'Juega 10 horas en total',                  stat: 'time',    goal: 36000,  rw: { c: 'oro' }, time: true },
    // Enemigos concretos (bajas de por vida, las del bestiario).
    { id: 'slimes',   icon: '🟢', name: 'Limpiababosas',       desc: 'Derrota 5.000 babosas',                    stat: 'bk:slime',      goal: 5000, rw: { g: 300 } },
    { id: 'bats',     icon: '🦇', name: 'Espantamurciélagos',  desc: 'Derrota 2.000 murciélagos',                stat: 'bk:murcielago', goal: 2000, rw: { g: 300 } },
    { id: 'pumpkins', icon: '🎃', name: 'Noche de difuntos',   desc: 'Derrota 1.000 calabazas',                  stat: 'bk:calabaza',   goal: 1000, rw: { g: 300 } },
    { id: 'golems',   icon: '🗿', name: 'Picapedrero',         desc: 'Derrota 500 gólems',                       stat: 'bk:golem',      goal: 500,  rw: { c: 'plata' } },
    { id: 'summoner', icon: '🧙', name: 'Sin invocaciones',    desc: 'Derrota 300 invocadores',                  stat: 'bk:invocador',  goal: 300,  rw: { c: 'plata' } },
    // Equipo y tienda.
    { id: 'items10',  icon: '🎒', name: 'Bien equipado',       desc: 'Consigue 10 objetos distintos',            stat: 'items',   goal: 10,     rw: { g: 300 } },
    { id: 'items30',  icon: '🧳', name: 'Coleccionista de objetos', desc: 'Consigue 30 objetos distintos',       stat: 'items',   goal: 30,     rw: { c: 'oro' } },
    { id: 'itemMax',  icon: '🔨', name: 'Herrero',             desc: 'Mejora un objeto hasta el nivel 5',        stat: 'itemMax', goal: 1,      rw: { g: 300 } },
    { id: 'fullSet',  icon: '🛡️', name: 'De punta en blanco',  desc: 'Lleva puestos los 5 huecos de equipo',     stat: 'fullSet', goal: 5,      rw: { g: 200 } },
    { id: 'legend3',  icon: '🌟', name: 'Tesoro legendario',   desc: 'Consigue 3 objetos legendarios',           stat: 'legend',  goal: 3,      rw: { c: 'oro' } },
    { id: 'shopMax',  icon: '🛒', name: 'Cliente fiel',        desc: 'Compra todas las mejoras de la tienda al máximo', stat: 'shopMax', goal: 'shop', rw: { c: 'oro' } },
    { id: 'chests25', icon: '🎰', name: 'Buscador de tesoros', desc: 'Abre 25 cofres en la ruleta',              stat: 'chests',  goal: 25,     rw: { c: 'plata' } },
  ],

  // Misiones: cada día salen 3 diarias y cada semana 3 semanales, elegidas al azar entre estas.
  // `ns` son las metas posibles y `rw` la recompensa de cada una (oro `g` o cofre `c`).
  MISSIONS: {
    day: [
      { t: 'kills', ns: [300, 500, 800], rw: [{ g: 60 }, { g: 90 }, { g: 120 }] },
      { t: 'boss',  ns: [1, 2],          rw: [{ g: 80 }, { g: 140 }] },
      { t: 'runs',  ns: [2, 3],          rw: [{ g: 60 }, { g: 90 }] },
      { t: 'surv',  ns: [3, 5],          rw: [{ g: 70 }, { g: 110 }] },
      { t: 'map',   ns: [1],             rw: [{ g: 90 }] },
      { t: 'level', ns: [15, 25],        rw: [{ g: 70 }, { g: 110 }] },
      { t: 'evo',   ns: [1],             rw: [{ g: 100 }] },
      { t: 'gold',  ns: [150, 300],      rw: [{ g: 70 }, { g: 120 }] },
    ],
    week: [
      { t: 'kills', ns: [5000],  rw: [{ c: 'plata' }] },
      { t: 'boss',  ns: [10],    rw: [{ c: 'madera' }] },
      { t: 'wins',  ns: [2],     rw: [{ c: 'plata' }] },
      { t: 'runs',  ns: [12],    rw: [{ g: 300 }] },
      { t: 'evo',   ns: [6],     rw: [{ c: 'madera' }] },
      { t: 'hard',  ns: [5],     rw: [{ c: 'plata' }] },
    ],
  },

  // Bestiario: ficha de cada enemigo y jefe (se descubre al derrotarlo por primera vez).
  BESTIARY: [
    { id: 'slime',      name: 'Babosa',             tags: ['Cuerpo a cuerpo'], desc: 'Lenta y blandita, pero nunca viene sola. Es la primera en llegar y la última en irse.' },
    { id: 'murcielago', name: 'Murciélago',         tags: ['Rápido', 'Enjambres'], desc: 'Muy rápido y frágil. Cada 45 segundos llega un enjambre que te rodea.' },
    { id: 'escupidor',  name: 'Escupidor',          tags: ['A distancia'], desc: 'Se queda lejos y escupe bolas de ácido. Se pueden esquivar si no te quedas quieto.' },
    { id: 'arana',      name: 'Araña',              tags: ['Rápida', 'Zigzag'], desc: 'Corre en zigzag para que cueste apuntarle, pero cae de un solo golpe.' },
    { id: 'espectro',   name: 'Espectro',           tags: ['Enjambres'], desc: 'Un alma en pena más dura que la babosa. A partir del minuto 4, los enjambres son de espectros.' },
    { id: 'lobo',       name: 'Lobo',               tags: ['Embiste'], desc: 'Se para, brilla en rojo y embiste en línea recta. Apártate de su camino.' },
    { id: 'calabaza',   name: 'Calabaza',           tags: ['Explota'], desc: 'Corre hacia ti, parpadea y explota. Aléjate antes de que estalle.' },
    { id: 'bruto',      name: 'Bruto',              tags: ['Resistente', 'Élite'], desc: 'Grande y duro. Hasta el minuto 6, los élites que sueltan cofre son brutos.' },
    { id: 'brujo',      name: 'Brujo',              tags: ['A distancia'], desc: 'Lanza dos proyectiles mágicos a la vez desde lejos.' },
    { id: 'golem',      name: 'Gólem',              tags: ['Muy resistente', 'Élite'], desc: 'Lento y enorme; casi no se le puede empujar. Desde el minuto 6 los élites son gólems.' },
    { id: 'invocador',  name: 'Invocador',          tags: ['Invoca'], desc: 'Se queda lejos y crea arañas sin parar. Ve a por él cuanto antes.' },
    { id: 'boss0', boss: true, name: 'Reina Araña',         tags: ['Jefe', '2:30'], desc: 'Invoca crías y lanza telarañas que te ralentizan.' },
    { id: 'boss1', boss: true, name: 'Coloso de Obsidiana', tags: ['Jefe', '5:00'], desc: 'Dispara anillos de cristales. A media vida se enfurece y dispara más.' },
    { id: 'boss2', boss: true, name: 'Dragón de Hueso',     tags: ['Jefe', '7:30'], desc: 'Avisa con una línea roja antes de embestir y escupe fuego en abanico.' },
    { id: 'boss3', boss: true, name: 'Rey del Abismo',      tags: ['Jefe final', '10:00'], desc: 'Anillos de proyectiles y ráfagas dirigidas. Derrótalo para ganar la partida.' },
  ],

  // Qué enemigos aparecen y desde qué segundo (con su peso en el sorteo).
  SPAWNS: [
    ['slime', 0, 3], ['murcielago', 40, 2], ['escupidor', 70, 1], ['arana', 95, 2], ['espectro', 130, 2],
    ['lobo', 160, 1], ['calabaza', 190, 1], ['bruto', 220, 1], ['brujo', 250, 1], ['golem', 330, 1], ['invocador', 360, 1],
  ],

  // ai: 'ring' (anillos de proyectiles), 'summon' (invoca crías y lanza telarañas que ralentizan),
  // 'charge' (embiste tras avisar y escupe fuego en abanico), 'king' (anillos y ráfagas dirigidas).
  BOSSES: [
    { at: 150, name: 'Reina Araña',         hp: 1600,  r: 32, speed: 68, dmg: 18, color: '#cfd2e0', shots: 8,  ai: 'summon', final: false },
    { at: 300, name: 'Coloso de Obsidiana', hp: 6000,  r: 38, speed: 52, dmg: 25, color: '#8a5cff', shots: 12, ai: 'ring',   final: false },
    { at: 450, name: 'Dragón de Hueso',     hp: 12000, r: 42, speed: 56, dmg: 30, color: '#ff9a3d', shots: 7,  ai: 'charge', final: false },
    { at: 600, name: 'Rey del Abismo',      hp: 20000, r: 48, speed: 60, dmg: 35, color: '#ff3d7f', shots: 18, ai: 'king',   final: true },
  ],

  // Los personajes solo cambian estadísticas: el ataque principal lo da el arma equipada.
  CHARS: [
    {
      id: 'marc', name: 'Marc', title: 'del Barco', cost: 0,
      desc: 'El personaje inicial: ni suma ni resta nada.', mods: {},
      body: '#f0c8a0', hood: '#f4f6fb', cloak: '#1f3f7a', acc: 'sailor',
      ult: { id: 'kraken', name: 'Furia del Kraken', icon: '🐙', desc: 'Ocho tentáculos gigantes salen del suelo y aplastan todo a tu alrededor.' },
    },
    {
      id: 'salim', name: 'Salim', title: 'el Inútil', cost: 300,
      desc: '-25% daño, -10% velocidad. La suerte del inútil: +40% oro y +25% experiencia.',
      mods: { dmg: -0.25, speed: -0.10, gold: 0.40, xp: 0.25 },
      body: '#d9b48a', hood: '#9aa3ad', cloak: '#5b4a3a', acc: 'bucket',
      ult: { id: 'jackpot', name: '¡Premio Gordo!', icon: '🎰', desc: 'Sale el 7-7-7: llueven monedas gigantes por toda la pantalla y recoges oro extra.' },
    },
    {
      id: 'alex', name: 'Alex', title: 'el Guapo', cost: 900,
      desc: 'Tan guapo que todo va hacia él: +40% recogida y +15% experiencia. Además, +10% daño y +5% velocidad.',
      mods: { magnet: 0.40, xp: 0.15, dmg: 0.10, speed: 0.05 },
      body: '#f1c27d', hood: '#f2cf5b', cloak: '#1f3a93', acc: 'cool',
      ult: { id: 'charm', name: 'Belleza Cegadora', icon: '💖', desc: 'Un destello tan guapo que daña a todos los enemigos de la pantalla; los que sobreviven se enamoran 5 s y huyen de ti sin atacarte.' },
    },
    {
      id: 'pol', name: 'Pol', title: 'el Flaco', cost: 1400,
      desc: '+30% velocidad, -10% recarga y difícil de alcanzar, pero solo 60 de vida.',
      mods: { hp: -40, speed: 0.30, cd: 0.90, size: 0.75 },
      body: '#ffe0b8', hood: '#2bd4a0', cloak: '#1d5c4a', acc: 'cap', wide: 0.7,
      ult: { id: 'blitz', name: 'Relámpago Fantasma', icon: '⚡', desc: 'Tu fantasma cruza la pantalla en zigzag a la velocidad del rayo, atravesando enemigos.' },
    },
    {
      id: 'igor', name: 'Igor', title: 'el Alto', cost: 1600,
      desc: 'Llega a todo: +20% área, +40% recogida, +5% velocidad y +20 vida. Torpe (-10% daño) y es un blanco grande.',
      mods: { area: 0.20, magnet: 0.40, speed: 0.05, hp: 20, dmg: -0.10, size: 1.15 },
      body: '#c8e6c9', hood: '#2b2d42', cloak: '#4a3f6b', acc: 'tophat', wide: 0.75, tall: 1.45,
      ult: { id: 'hole', name: 'Chistera Abismal', icon: '🎩', desc: 'De tu chistera sale un agujero negro que se traga a la horda y luego estalla.' },
    },
    {
      id: 'ivan', name: 'Iván', title: 'el Tanque', cost: 2200,
      desc: '+80 vida, +2 armadura, +1 vida/s. Lento (-20%) y grande: le dan más fácil.',
      mods: { hp: 80, armor: 2, regen: 1, speed: -0.20, size: 1.3 },
      body: '#e0a46b', hood: '#7b8794', cloak: '#3a2a1a', acc: 'viking', wide: 1.15,
      ult: { id: 'odin', name: 'Martillo de Odín', icon: '🔨', desc: 'Un martillo gigante cae del cielo: onda de choque, grietas de fuego y rayos.' },
    },
  ],

  MAPS: [
    {
      id: 'bosque', name: 'Bosque Sombrío', emoji: '🌲', desc: 'Un claro maldito bajo la luna.',
      bg: '#0b0d17', grid: '#151a33', accent: '#3a2f8f', decor: ['grass', 'stone', 'shroom'],
      colors: { slime: '#5fd068', murcielago: '#a77bf3', espectro: '#7fd6ff', bruto: '#ff6b5b' },
      hp: 1, speed: 1, gold: 1, unlock: null,
    },
    {
      id: 'desierto', name: 'Desierto Carmesí', emoji: '🏜️', desc: 'Arenas ardientes llenas de huesos.',
      bg: '#170d0b', grid: '#2a1913', accent: '#a8452a', decor: ['cactus', 'bones', 'rock'],
      colors: { slime: '#e0a84d', murcielago: '#ff7a5c', espectro: '#ffd3a0', bruto: '#c43d2f' },
      hp: 1.35, speed: 1.05, gold: 1.25, unlock: { map: 'bosque', time: 300 },
    },
    {
      id: 'cripta', name: 'Cripta Helada', emoji: '❄️', desc: 'Un mausoleo congelado. Solo para veteranos.',
      bg: '#08121d', grid: '#122436', accent: '#2f7fb5', decor: ['crystal', 'tomb', 'snow'],
      colors: { slime: '#7fe0ff', murcielago: '#b0c4ff', espectro: '#e6f7ff', bruto: '#5a7dff' },
      hp: 1.8, speed: 1.12, gold: 1.6, unlock: { map: 'desierto', time: 420 },
    },
    {
      id: 'bloques', name: 'Mundo de Minecraft', emoji: '⛏️', desc: 'Todo está hecho de cubos, y los enemigos parecen creepers y zombis.',
      bg: '#0b100d', grid: '#152019', accent: '#2f6b3a', decor: ['block', 'grassblock', 'ore'],
      colors: { slime: '#6fdc7a', murcielago: '#9a86e8', espectro: '#c7d3e6', bruto: '#58b06a' },
      hp: 1.15, speed: 1.0, gold: 1.1, unlock: { map: 'bosque', time: 180 },
    },
    {
      id: 'aldea', name: 'Aldea de Konoha', emoji: '🍃', desc: 'La aldea oculta de la Hoja, de Naruto.',
      bg: '#0c120f', grid: '#18241c', accent: '#b5652a', decor: ['leaf', 'kunai', 'spiral'],
      colors: { slime: '#ffb072', murcielago: '#7f8cff', espectro: '#bfe3f0', bruto: '#d98a6a' },
      hp: 1.3, speed: 1.08, gold: 1.2, unlock: { map: 'bloques', time: 300 },
    },
    {
      id: 'champi', name: 'Reino Champiñón', emoji: '🍄', desc: 'Tuberías, champiñones y bloques con interrogante, como en Super Mario.',
      bg: '#0b0f22', grid: '#171e3e', accent: '#a83a5a', decor: ['pipe', 'mushroom', 'qblock'],
      colors: { slime: '#d39a6a', murcielago: '#ff7a9a', espectro: '#eef0ff', bruto: '#6fdc7a' },
      hp: 1.5, speed: 1.08, gold: 1.35, unlock: { map: 'aldea', time: 300 },
    },
    {
      id: 'grieta', name: 'Grieta del Invocador', emoji: '🔮', desc: 'El campo de batalla de League of Legends.',
      bg: '#0a1116', grid: '#14242b', accent: '#1f8fa0', decor: ['rune', 'crystal', 'brush'],
      colors: { slime: '#6fd6ff', murcielago: '#c08cff', espectro: '#9ff0ee', bruto: '#ff7a6b' },
      hp: 2.0, speed: 1.12, gold: 1.75, unlock: { map: 'cripta', time: 300 },
    },
    {
      id: 'castillo', name: 'Castillo Vampiro', emoji: '🧛', desc: 'Salones de piedra, ataúdes y velas que nunca se apagan.',
      bg: '#120a12', grid: '#24131f', accent: '#8a1f3a', decor: ['candle', 'coffin', 'window'], ambient: 'bats',
      colors: { slime: '#c2405a', murcielago: '#9a3a5a', espectro: '#f0d8e4', bruto: '#6a5a8a' },
      hp: 1.6, speed: 1.1, gold: 1.45, unlock: { map: 'cripta', time: 300 },
    },
    {
      id: 'abismo', name: 'Abismo Marino', emoji: '🐙', desc: 'El fondo del mar: corales que brillan, algas y burbujas.',
      bg: '#061522', grid: '#0c2536', accent: '#1f7a9a', decor: ['coral', 'seaweed', 'shell'], ambient: 'bubbles',
      colors: { slime: '#4fd6c8', murcielago: '#ff8f6b', espectro: '#a8e8ff', bruto: '#5a8adf' },
      hp: 1.75, speed: 1.05, gold: 1.55, unlock: { map: 'castillo', time: 300 },
    },
    {
      id: 'volcan', name: 'Volcán Infernal', emoji: '🌋', desc: 'Ríos de lava, ceniza en el aire y rocas al rojo vivo.',
      bg: '#160806', grid: '#2a110a', accent: '#c2410c', decor: ['lava', 'basalt', 'skull'], ambient: 'embers',
      colors: { slime: '#ff7a2f', murcielago: '#ffb347', espectro: '#ffd9a0', bruto: '#a83226' },
      hp: 2.2, speed: 1.15, gold: 1.85, unlock: { map: 'grieta', time: 300 },
    },
    {
      id: 'luna', name: 'Base Lunar', emoji: '🚀', desc: 'Cráteres, antenas y la Tierra en el cielo. Sin gravedad para los débiles.',
      bg: '#0b0d14', grid: '#1a1e2c', accent: '#5a6aa8', decor: ['crater', 'antenna', 'flag'], ambient: 'stars',
      colors: { slime: '#9fe870', murcielago: '#b0b8d8', espectro: '#7ff0ff', bruto: '#c0c6d8' },
      hp: 2.5, speed: 1.18, gold: 2, unlock: { map: 'volcan', time: 420 },
    },
    // ---------- Mapas de pesadilla: para cuando tienes las mejoras al máximo ----------
    // dmg: daño de los enemigos (×). rate: cuántos enemigos aparecen (×). Sin ellos valen 1.
    {
      id: 'neon', name: 'Ciudad de Neón', emoji: '🌆', desc: 'Calles empapadas bajo letreros que zumban. La horda no duerme.',
      bg: '#0a0a18', grid: '#1a1636', accent: '#d03a9a', decor: ['neon', 'vent', 'puddle'], ambient: 'rain',
      colors: { slime: '#3af0d0', murcielago: '#ff4fb8', espectro: '#9a8cff', bruto: '#ffd23a' },
      hp: 3.2, speed: 1.2, dmg: 1.25, rate: 1.1, gold: 2.3, unlock: { map: 'luna', time: 420 },
    },
    {
      id: 'pantano', name: 'Pantano Maldito', emoji: '🐸', desc: 'Niebla, juncos y luciérnagas. Lo que sale del lodo no tiene prisa por morir.',
      bg: '#0a120c', grid: '#16261a', accent: '#5a8a2a', decor: ['reed', 'lily', 'bog'], ambient: 'fireflies',
      colors: { slime: '#9ad04a', murcielago: '#6a8a5a', espectro: '#c8f0a0', bruto: '#8a6a3a' },
      hp: 4, speed: 1.22, dmg: 1.4, rate: 1.2, gold: 2.6, unlock: { map: 'neon', time: 420 },
    },
    {
      id: 'tormenta', name: 'Llanura de la Tormenta', emoji: '⚡', desc: 'Rayos sin descanso y tierra calcinada. Cada paso es una pelea.',
      bg: '#0c0e16', grid: '#1c2132', accent: '#4a6ad8', decor: ['scorch', 'rod', 'shard'], ambient: 'lightning',
      colors: { slime: '#7ad0ff', murcielago: '#ffe45a', espectro: '#d8e8ff', bruto: '#6a7aff' },
      hp: 5, speed: 1.26, dmg: 1.6, rate: 1.3, gold: 3, unlock: { map: 'pantano', time: 480 },
    },
    {
      id: 'vacio', name: 'Vacío Estelar', emoji: '🌌', desc: 'Islas de roca flotando entre las estrellas. Aquí la horda nace del vacío.',
      bg: '#07051a', grid: '#17123a', accent: '#7a3ad8', decor: ['rift', 'obelisk', 'starshard'], ambient: 'motes',
      colors: { slime: '#c86aff', murcielago: '#5ae0ff', espectro: '#ffffff', bruto: '#ff5ad0' },
      hp: 6.3, speed: 1.3, dmg: 1.85, rate: 1.4, gold: 3.4, unlock: { map: 'tormenta', time: 540 },
    },
    {
      id: 'caos', name: 'Trono del Caos', emoji: '☄️', desc: 'El fin del mundo. Si lo ganas, nada te queda por demostrar.',
      bg: '#120406', grid: '#2a0a10', accent: '#d81f2a', decor: ['chain', 'pillar', 'lava'], ambient: 'ash',
      colors: { slime: '#ff3a3a', murcielago: '#ff7a2a', espectro: '#ffb0a0', bruto: '#ffd23a' },
      hp: 8, speed: 1.35, dmg: 2.2, rate: 1.5, gold: 4, unlock: { map: 'vacio', time: 600 },
    },
  ],

  // ---------- Equipo ----------
  // Cada objeto da bonificaciones (valor a nivel 1); suben un 50% del valor base por nivel hasta el 5.
  // Las armas equipadas sustituyen al arma inicial del personaje.
  RARITY: {
    comun:      { name: 'Común',      color: '#8e8aa8', price: 250,  w: 50 },
    raro:       { name: 'Raro',       color: '#4f9fd1', price: 650,  w: 30 },
    epico:      { name: 'Épico',      color: '#9a74e0', price: 1400,  w: 15 },
    legendario: { name: 'Legendario', color: '#c99a2e', price: 3000, w: 5 },
  },
  EQUIP_SLOTS: [
    { id: 'arma',    name: 'Arma',    icon: '⚔️' },
    { id: 'casco',   name: 'Casco',   icon: '🪖' },
    { id: 'pecho',   name: 'Pecho',   icon: '🦺' },
    { id: 'botas',   name: 'Botas',   icon: '🥾' },
    { id: 'amuleto', name: 'Amuleto', icon: '📿' },
  ],
  ITEMS: [
    // Armas principales (sustituyen al ataque básico)
    { id: 'revolver',      slot: 'arma', rarity: 'comun',      icon: '🤠', name: 'Revólver',      weapon: 'revolver',      stats: { dmg: 0.09 } },
    { id: 'escopeta',      slot: 'arma', rarity: 'raro',       icon: '💥', name: 'Escopeta',      weapon: 'escopeta',      stats: { hp: 27 } },
    { id: 'subfusil',      slot: 'arma', rarity: 'raro',       icon: '🎇', name: 'Subfusil',      weapon: 'subfusil',      stats: { speed: 0.09, hp: 9 } },
    { id: 'katana',        slot: 'arma', rarity: 'epico',      icon: '🗡️', name: 'Katana',        weapon: 'katana',        stats: { speed: 0.1, dmg: 0.08 } },
    { id: 'francotirador', slot: 'arma', rarity: 'epico',      icon: '🔭', name: 'Francotirador', weapon: 'francotirador', stats: { xp: 0.13, dmg: 0.07 } },
    { id: 'lanzacohetes',  slot: 'arma', rarity: 'legendario', icon: '🚀', name: 'Lanzacohetes',  weapon: 'lanzacohetes',  stats: { dmg: 0.12, area: 0.15 } },
    { id: 'espada_pixel',  slot: 'arma', rarity: 'raro',       icon: '⚔️', name: 'Espada de Steve',             weapon: 'espada_pixel', stats: { hp: 14, dmg: 0.07 },               ref: 'Minecraft' },
    { id: 'shuriken',      slot: 'arma', rarity: 'raro',       icon: '✴️', name: 'Shurikens de Naruto',         weapon: 'shuriken',     stats: { speed: 0.09, dmg: 0.05 },          ref: 'Naruto' },
    { id: 'escudo',        slot: 'arma', rarity: 'epico',      icon: '🛡️', name: 'Escudo del Capitán América',  weapon: 'escudo',       stats: { armor: 0.9, hp: 18 },             ref: 'Capitán América' },
    { id: 'martillo',      slot: 'arma', rarity: 'epico',      icon: '🔨', name: 'Martillo de Mordekaiser',     weapon: 'martillo',    stats: { hp: 18, area: 0.11 },               ref: 'Mordekaiser (League of Legends)' },
    { id: 'onda_ki',       slot: 'arma', rarity: 'legendario', icon: '🔆', name: 'Kamehameha de Goku',          weapon: 'onda_ki',      stats: { dmg: 0.12, xp: 0.15 },  ref: 'Dragon Ball' },
    // Cascos
    { id: 'capucha',  slot: 'casco', rarity: 'comun',      icon: '🧢', name: 'Capucha de Viaje', stats: { hp: 20 } },
    { id: 'yelmo',    slot: 'casco', rarity: 'raro',       icon: '⛑️', name: 'Yelmo de Hierro',  stats: { armor: 1.1, hp: 9 } },
    { id: 'corona',   slot: 'casco', rarity: 'legendario', icon: '👑', name: 'Corona del Sabio', stats: { xp: 0.18, hp: 16, dmg: 0.04 } },
    { id: 'gorra_fontanero', slot: 'casco', rarity: 'comun',  icon: '🧢', name: 'Gorra de Mario',           stats: { hp: 10, gold: 0.08 },   ref: 'Super Mario' },
    { id: 'bandana_ninja',   slot: 'casco', rarity: 'raro',   icon: '🥷', name: 'Bandana de Naruto',    stats: { speed: 0.09, dmg: 0.06 }, ref: 'Naruto' },
    { id: 'sombrero_paja',   slot: 'casco', rarity: 'epico',  icon: '👒', name: 'Sombrero de Paja de Luffy',              stats: { hp: 20, regen: 0.5, gold: 0.05 }, ref: 'One Piece' },
    // Pecho
    { id: 'tunica',        slot: 'pecho', rarity: 'comun', icon: '👕', name: 'Túnica Reforzada', stats: { hp: 20 } },
    { id: 'cota',          slot: 'pecho', rarity: 'raro',  icon: '🥋', name: 'Cota de Malla',    stats: { hp: 9, armor: 1.1 } },
    { id: 'manto_estelar', slot: 'pecho', rarity: 'epico', icon: '🧥', name: 'Manto Estelar',    stats: { hp: 26, regen: 0.6 } },
    { id: 'tunica_heroe',  slot: 'pecho', rarity: 'raro',       icon: '🧝', name: 'Túnica de Link',  stats: { hp: 19, speed: 0.05 }, ref: 'The Legend of Zelda' },
    { id: 'gi_naranja',    slot: 'pecho', rarity: 'epico',      icon: '🟠', name: 'Gi de Goku', stats: { hp: 25, dmg: 0.08 }, ref: 'Dragon Ball' },
    { id: 'armadura_vibranio', slot: 'pecho', rarity: 'legendario', icon: '🦾', name: 'Armadura de Iron Man', stats: { hp: 18, armor: 1.4, dmg: 0.05 }, ref: 'Iron Man' },
    // Botas
    { id: 'sandalias',    slot: 'botas', rarity: 'comun', icon: '🩴', name: 'Sandalias Ligeras', stats: { speed: 0.1 } },
    { id: 'botas_viento', slot: 'botas', rarity: 'raro',  icon: '👢', name: 'Botas del Viento',  stats: { speed: 0.1, magnet: 0.15 } },
    { id: 'botas_fase',   slot: 'botas', rarity: 'epico', icon: '👟', name: 'Botas de Fase',     stats: { speed: 0.1, armor: 0.9, hp: 3 } },
    { id: 'zapas_azules', slot: 'botas', rarity: 'epico',      icon: '💨', name: 'Zapatillas de Sonic', stats: { speed: 0.2 },             ref: 'Sonic' },
    { id: 'botas_del_10', slot: 'botas', rarity: 'legendario', icon: '⚽', name: 'Botas de Leo Messi',            stats: { speed: 0.12, dmg: 0.07, gold: 0.13 }, ref: 'Leo Messi' },
    // Amuletos
    { id: 'colgante',   slot: 'amuleto', rarity: 'comun',      icon: '📿', name: 'Colgante de la Suerte', stats: { gold: 0.16 } },
    { id: 'ojo_dragon', slot: 'amuleto', rarity: 'epico',      icon: '🧿', name: 'Ojo de Dragón',         stats: { dmg: 0.2 } },
    { id: 'reliquia',   slot: 'amuleto', rarity: 'legendario', icon: '💠', name: 'Reliquia Antigua',      stats: { dmg: 0.11, area: 0.11, gold: 0.11 } },
    { id: 'champinon',     slot: 'amuleto', rarity: 'comun',      icon: '🍄', name: 'Superchampiñón de Mario',  stats: { hp: 20 },                       ref: 'Super Mario' },
    { id: 'esfera_dragon', slot: 'amuleto', rarity: 'epico',      icon: '🔮', name: 'Bola de Dragón de 4 Estrellas', stats: { xp: 0.15, gold: 0.12 },     ref: 'Dragon Ball' },
    { id: 'anillo_unico',  slot: 'amuleto', rarity: 'legendario', icon: '💍', name: 'El Anillo Único',    stats: { dmg: 0.18, area: 0.11, cd: 0.03, hp: -10 }, ref: 'El Señor de los Anillos' },
    { id: 'trifuerza',     slot: 'amuleto', rarity: 'legendario', icon: '🔺', name: 'Trifuerza',   stats: { dmg: 0.09, speed: 0.09, xp: 0.12 }, ref: 'The Legend of Zelda' },
    // ---------- Anime, videojuegos y fútbol ----------
    // Armas
    { id: 'katana_nichirin', slot: 'arma', rarity: 'epico',      icon: '🌊', name: 'Katana Nichirin de Tanjiro', weapon: 'nichirin', stats: { speed: 0.09, dmg: 0.09 }, ref: 'Demon Slayer' },
    { id: 'puno_gomu',       slot: 'arma', rarity: 'raro',       icon: '👊', name: 'Puño Gomu Gomu de Luffy',    weapon: 'gomu',     stats: { hp: 27 },                ref: 'One Piece' },
    { id: 'destello_negro',  slot: 'arma', rarity: 'legendario', icon: '🖤', name: 'Destello Negro de Itadori',  weapon: 'destello', stats: { dmg: 0.14, hp: 21 },      ref: 'Jujutsu Kaisen' },
    { id: 'balon_futbol',    slot: 'arma', rarity: 'raro',       icon: '⚽', name: 'Balón del Mundial',          weapon: 'balon',    stats: { speed: 0.09, gold: 0.07 }, ref: 'Fútbol' },
    // Cascos
    { id: 'mascara_jabali', slot: 'casco', rarity: 'raro',       icon: '🐗', name: 'Máscara de Jabalí de Inosuke',  stats: { dmg: 0.09, speed: 0.06 },          ref: 'Demon Slayer' },
    { id: 'venda_gojo',     slot: 'casco', rarity: 'legendario', icon: '🕶️', name: 'Venda de Gojo',                 stats: { area: 0.14, xp: 0.11, cd: 0.04 },   ref: 'Jujutsu Kaisen' },
    { id: 'gorro_chopper',  slot: 'casco', rarity: 'comun',      icon: '🎩', name: 'Gorro de Chopper',              stats: { regen: 0.5, hp: 8 },               ref: 'One Piece' },
    { id: 'rabadon',        slot: 'casco', rarity: 'epico',      icon: '🧙', name: 'Sombrero de Rabadon',           stats: { dmg: 0.23, hp: -5 },               ref: 'League of Legends' },
    // Pecho
    { id: 'haori_tanjiro',   slot: 'pecho', rarity: 'epico',      icon: '🥋', name: 'Haori de Tanjiro',          stats: { hp: 18, speed: 0.06, dmg: 0.05 }, ref: 'Demon Slayer' },
    { id: 'uniforme_jujutsu', slot: 'pecho', rarity: 'raro',      icon: '🧥', name: 'Uniforme del Colegio Jujutsu', stats: { hp: 16, armor: 0.7 },        ref: 'Jujutsu Kaisen' },
    { id: 'camiseta_10',     slot: 'pecho', rarity: 'comun',      icon: '👕', name: 'Camiseta del 10',            stats: { speed: 0.05, gold: 0.08 },        ref: 'Fútbol' },
    { id: 'malla_espinas',   slot: 'pecho', rarity: 'epico',      icon: '🌵', name: 'Malla de Espinas',           stats: { armor: 1.5, hp: 10 },             ref: 'League of Legends' },
    { id: 'capa_almirante',  slot: 'pecho', rarity: 'legendario', icon: '🦅', name: 'Capa de Almirante',          stats: { hp: 23, armor: 1, regen: 0.5 },   ref: 'One Piece' },
    // Botas
    { id: 'botas_mercurio', slot: 'botas', rarity: 'raro',       icon: '🥾', name: 'Botas de Mercurio',      stats: { speed: 0.09, armor: 0.6 },          ref: 'League of Legends' },
    { id: 'bota_oro',       slot: 'botas', rarity: 'legendario', icon: '👟', name: 'Bota de Oro',            stats: { speed: 0.11, gold: 0.16, dmg: 0.07 }, ref: 'Fútbol' },
    { id: 'sandalias_zenitsu', slot: 'botas', rarity: 'epico',   icon: '⚡', name: 'Sandalias de Zenitsu',   stats: { speed: 0.14, cd: 0.03 },            ref: 'Demon Slayer' },
    { id: 'tacos_fifa',     slot: 'botas', rarity: 'comun',      icon: '🏃', name: 'Tacos de FIFA',          stats: { speed: 0.06, magnet: 0.11 },         ref: 'EA Sports FC / FIFA' },
    // Amuletos
    { id: 'fruta_gomu',   slot: 'amuleto', rarity: 'epico',      icon: '🍇', name: 'Fruta Gomu Gomu',          stats: { hp: 13, area: 0.09, xp: 0.07 },  ref: 'One Piece' },
    { id: 'dedo_sukuna',  slot: 'amuleto', rarity: 'legendario', icon: '☝️', name: 'Dedo de Sukuna',           stats: { dmg: 0.27, area: 0.09, hp: -15 }, ref: 'Jujutsu Kaisen' },
    { id: 'balon_oro',    slot: 'amuleto', rarity: 'legendario', icon: '🏆', name: 'Balón de Oro',             stats: { gold: 0.21, xp: 0.12, dmg: 0.04 }, ref: 'Fútbol' },
    { id: 'filo_infinito', slot: 'amuleto', rarity: 'epico',     icon: '🗡️', name: 'Filo Infinito',            stats: { dmg: 0.2 },                    ref: 'League of Legends' },
    { id: 'hanafuda',     slot: 'amuleto', rarity: 'comun',      icon: '🎴', name: 'Pendientes Hanafuda',      stats: { dmg: 0.06, hp: 8 },             ref: 'Demon Slayer' },
    { id: 'pokeball',     slot: 'amuleto', rarity: 'comun',      icon: '🔴', name: 'Poké Ball',                stats: { magnet: 0.19, gold: 0.06 },      ref: 'Pokémon' },
    { id: 'varita_sauco', slot: 'amuleto', rarity: 'legendario', icon: '🪄', name: 'Varita de Saúco',          stats: { dmg: 0.12, cd: 0.05, area: 0.08 }, ref: 'Harry Potter' },
    { id: 'llave_espada', slot: 'amuleto', rarity: 'epico',      icon: '🗝️', name: 'Llavero de la Llave Espada', stats: { xp: 0.12, dmg: 0.06, hp: 8 }, ref: 'Kingdom Hearts' },
  ],
  // Cómo se muestra cada bonificación.
  STAT_LABELS: {
    hp: ['vida', v => '+' + Math.round(v)],
    armor: ['armadura', v => '+' + (Math.round(v * 10) / 10)],
    speed: ['velocidad', v => '+' + Math.round(v * 100) + '%'],
    dmg: ['daño', v => '+' + Math.round(v * 100) + '%'],
    cd: ['recarga', v => '-' + Math.round(v * 100) + '%'],
    area: ['área', v => '+' + Math.round(v * 100) + '%'],
    magnet: ['recogida', v => '+' + Math.round(v * 100) + '%'],
    xp: ['experiencia', v => '+' + Math.round(v * 100) + '%'],
    gold: ['oro', v => '+' + Math.round(v * 100) + '%'],
    regen: ['vida/s', v => '+' + (Math.round(v * 10) / 10)],
  },
  ITEM_MAX: 5,
  // Cofres de la ruleta: probabilidad (en %) de cada rareza.
  // Mascotas: te siguen en la partida y ayudan. Se compran con oro y se mejoran hasta el nivel 5.
  PETS: [
    { id: 'perro',   icon: '🐶', name: 'Toby, el perro',     cost: 600,  desc: 'Cada pocos segundos trae los cristales y monedas cercanos.', lv: l => `Cada ${(6 - 0.5 * l).toFixed(1)} s · radio ${220 + 40 * l}` },
    { id: 'buho',    icon: '🦉', name: 'Búho Sabio',         cost: 900,  desc: 'Dispara plumas al enemigo más cercano.', lv: l => `${8 + 4 * l} de daño cada ${(1.6 - 0.1 * l).toFixed(1)} s${l >= 5 ? ' · atraviesa' : ''}` },
    { id: 'tortuga', icon: '🐢', name: 'Tortuga Escudo',     cost: 1000, desc: 'Te protege: recibes menos daño.', lv: l => `-${l >= 4 ? 2 : 1} daño recibido · +${5 * l} vida` },
    { id: 'gato',    icon: '🐱', name: 'Gato Curandero',     cost: 1200, desc: 'Te cura cada pocos segundos.', lv: l => `+${3 + l} vida cada ${11 - l} s` },
    { id: 'hada',    icon: '🧚', name: 'Hada de la Suerte',  cost: 1500, desc: 'Más experiencia y más suerte con el botín.', lv: l => `+${6 + 3 * l}% experiencia · +${5 * l}% suerte` },
    { id: 'dragon',  icon: '🐉', name: 'Dragoncito',         cost: 2000, desc: 'Escupe bolas de fuego que explotan.', lv: l => `${16 + 7 * l} de daño en área cada ${(3.6 - 0.2 * l).toFixed(1)} s` },
  ],
  PET_MAX: 5,

  CHESTS: [
    { id: 'madera', name: 'Cofre de Madera', icon: '📦', price: 450,  rates: { comun: 69.5, raro: 25, epico: 5, legendario: 0.5 } },
    { id: 'plata',  name: 'Cofre de Plata',  icon: '🎁', price: 1300, rates: { comun: 30, raro: 50, epico: 17, legendario: 3 } },
    { id: 'oro',    name: 'Cofre Dorado',    icon: '💰', price: 3200, rates: { comun: 0,  raro: 40, epico: 45, legendario: 15 } },
    // No se vende: solo se gana al completar una partida en modo Hardcore.
    { id: 'leyenda', name: 'Cofre Legendario', icon: '👑', price: 0, hardOnly: true, rates: { comun: 0, raro: 0, epico: 0, legendario: 100 } },
  ],

  // Modo Hardcore: enemigos y jefes mucho más duros, sin Renacer, a cambio de mucho más oro
  // y de cofres mejores (Plata por jefe y el Cofre Legendario al ganar).
  HARDCORE: { hp: 1.6, dmg: 1.5, rate: 1.3, boss: 1.5, gold: 1.8 },
  // Cofres que se ganan jugando (en vez de objetos sueltos): probabilidad por jefe derrotado
  // y cofre seguro al ganar la partida.
  RUN_CHESTS: {
    normal: { boss: 'madera', bossChance: 0.12, win: 'madera', winChance: 0.5 },
    hard:   { boss: 'plata',  bossChance: 0.2,  win: 'leyenda', winChance: 1 },
  },

  SHOP: [
    { id: 'poder',       name: 'Poder',      icon: '⚔️', desc: '+5% de daño',                  max: 5, cost: 150 },
    { id: 'vida',        name: 'Vitalidad',  icon: '❤️', desc: '+10 vida máxima',              max: 5, cost: 120 },
    { id: 'armadura',    name: 'Armadura',   icon: '🛡️', desc: '-1 daño recibido',             max: 3, cost: 300 },
    { id: 'agilidad',    name: 'Agilidad',   icon: '👟', desc: '+4% velocidad',                max: 5, cost: 120 },
    { id: 'recarga',     name: 'Celeridad',  icon: '⏱️', desc: '-3% tiempo de recarga',        max: 5, cost: 200 },
    { id: 'magnetismo',  name: 'Magnetismo', icon: '🧲', desc: '+10% radio de recogida',       max: 5, cost: 100 },
    { id: 'sabiduria',   name: 'Sabiduría',  icon: '📖', desc: '+8% experiencia',              max: 5, cost: 170 },
    { id: 'codicia',     name: 'Codicia',    icon: '🪙', desc: '+6% oro obtenido',              max: 5, cost: 180 },
    { id: 'vision',      name: 'Visión',     icon: '🔮', desc: '+1 opción al subir de nivel',  max: 1, cost: 1500 },
    { id: 'renacer',     name: 'Renacer',    icon: '🕊️', desc: 'Revive una vez por partida',   max: 1, cost: 2000 },
  ],
};

// Un logro por cada mapa (ganar en él) y por cada personaje (ganar con él).
(D => {
  for (const m of D.MAPS) {
    D.ACHIEVEMENTS.push({ id: 'map_' + m.id, icon: m.emoji, name: 'Señor de ' + m.name, desc: `Gana una partida en ${m.name}`, stat: 'win:' + m.id, goal: 1, rw: { g: Math.round(150 * m.gold / 50) * 50 } });
  }
  for (const c of D.CHARS) {
    D.ACHIEVEMENTS.push({ id: 'char_' + c.id, icon: c.ult.icon, name: `${c.name}, ${c.title}`, desc: `Gana una partida con ${c.name}`, stat: 'cw_' + c.id, goal: 1, rw: { c: 'madera' } });
  }
})(window.HN_DATA);
