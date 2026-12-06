# Horda Nocturna

Juego original de supervivencia contra hordas (*survivors-like*) para navegador, hecho con **HTML5 Canvas + JavaScript puro**, sin dependencias.

Sobrevive 10 minutos a oleadas cada vez más grandes de monstruos y derrota al **Rey del Abismo**.

## Cómo jugar

- **Moverse:** `WASD` / flechas, o arrastrando el dedo en pantallas táctiles (joystick virtual).
- **Atacar:** automático; tus armas disparan solas.
- **Subir de nivel:** recoge los cristales que sueltan los enemigos y elige 1 de 3 mejoras.
- **Evolucionar:** lleva un arma a **Nv. 5**, consigue su objeto clave y abre un **cofre** (lo sueltan élites y jefes).
- **Ulti:** cada personaje tiene una definitiva propia que se usa **una vez por partida**: `Q` o `Espacio` (J2 en local: `Intro`), LB/RB/Y en el mando o el botón redondo de abajo a la derecha.
- **Pausa:** `P` / `Esc` o el botón ❚❚. Al continuar hay una cuenta atrás de 3 segundos.
- **Jefes:** atacan a menudo y, a media vida, se enfurecen (aura roja, más rápidos y con más proyectiles).
- **Mejoras nuevas en partida:** armas ⛓️ Cadena Eléctrica (evoluciona con 🔮 Cristal de Maná), 🌪️ Torbellino (con 🦇 Capa Sombría), 💣 Minas Saltarinas (con 🌵 Cota de Espinas), 👻 Espíritus Errantes (con 🦷 Colmillo Vampírico) y 🪨 Pisotón Sísmico (con 🍀 Trébol de la Suerte).

### Cooperativo local (2 jugadores)

En la pantalla de selección, elige **👥 2 jugadores (local)** y un personaje para cada uno.

| | Jugador 1 | Jugador 2 |
|---|---|---|
| Teclado | WASD | Flechas |
| Mando | Primer mando | Segundo mando |
| Pantalla táctil | Mitad izquierda | Mitad derecha |

- La **experiencia, el nivel y el oro** son compartidos. Las mejoras se eligen **por turnos**: cada subida de nivel le toca a un jugador, que mejora sus propias armas.
- La cámara sigue a los dos, y ninguno puede salirse de la pantalla.
- Si un jugador **cae**, sale un aviso grande en rojo y su compañero lo reanima quedándose a su lado 3 segundos. Si el caído está fuera de la pantalla, una flecha indica dónde está. La partida termina cuando caen los dos.
- Hay más enemigos, más resistentes y con jefes más duros, pero se sube de nivel más rápido.
- Con mando: **Start** pausa y **A/B/X/Y** eligen la mejora 1-4.

### Cooperativo online

Elige **🌐 Online** en la pantalla de selección. **Hasta 4 jugadores**, y todos tienen que **iniciar sesión**.

1. Uno pulsa **🏠 Crear sala**: aparece un **código de 5 letras**. Quien crea la sala elige el mapa.
2. Los demás (hasta 3) escriben ese código y pulsan **🔗 Unirse**. Todos ven en la sala quién está dentro.
3. El anfitrión pulsa **¡Comenzar!** cuando quiera, con 2, 3 o 4 jugadores.

Funciona igual que el cooperativo local (nivel y oro compartidos, mejoras por turnos y reanimar), pero cada uno juega en su dispositivo con todos los controles. **Todos ganáis oro** para vuestras cuentas. Con más jugadores hay más enemigos y más resistentes, y se sube de nivel algo más rápido. Si alguien pierde la conexión, desaparece de la partida y el resto sigue.

#### 👥 Amigos e invitaciones

En el menú, **👥 Amigos** (con la sesión iniciada):

- Cada cuenta tiene un **código de amigo de 6 caracteres**. Pásaselo a tus amigos o escribe el suyo y pulsa **➕ Añadir**: le llega una **solicitud** (con un aviso y un número rojo en el botón) que puede aceptar o rechazar.
- En la lista se ve quién está **🟢 conectado** y hace cuánto entró cada uno. Para quitar a un amigo, toca **✕** dos veces.
- Al **crear una sala**, debajo de los jugadores aparece la lista de tus amigos con un botón **📨 Invitar**. A tu amigo le sale un aviso arriba («X te invita a su partida online») con **🔗 Unirse**, y entra a la sala con su personaje elegido, sin escribir ningún código.
- Las invitaciones caducan a los 10 minutos y se retiran solas al empezar la partida o al cerrar la sala. Durante una partida no salen avisos.

Cómo funciona por dentro: el anfitrión se conecta directamente con cada invitado por **WebRTC** (una conexión por plaza). Firebase solo se usa para intercambiar el código de la sala, y esa sala se borra al empezar la partida. El anfitrión simula la partida y envía a cada invitado, unas 15 veces por segundo, solo lo que rodea a su personaje, comprimido y por un canal «rápido» sin reenvíos (como UDP): si se pierde un paquete no se espera, porque el siguiente ya trae datos nuevos. Ocupa unos 30–80 KB/s con la pantalla llena; los avisos y efectos van aparte por un canal fiable. El invitado mueve a su personaje en su propia pantalla, así no nota el retraso. Muchas redes no permiten la conexión directa: casi todos los **datos móviles** (las operadoras comparten una misma IP entre muchos clientes) y ciertas redes de empresa o universidad. En ese caso hace falta un servidor TURN (relé), por ejemplo con el plan gratuito de metered.ca: ver [Servidor TURN para el online](#servidor-turn-para-el-online). Sin TURN, jugad conectados a una wifi.

### Ataque principal (armas)

Todos empiezan con la **🔫 Pistola** (ataque básico). El arma que te equipes (conseguida en los cofres) pasa a ser el **ataque principal de cualquier personaje**. Sube de nivel durante la partida (+25% de daño por nivel) y, si el objeto está mejorado, hace un 15% más de daño por cada nivel del objeto.

| Arma | Rareza | Cómo ataca | Daño/s a una horda cercana (Nv1) |
|---|---|---|---|
| 🔫 Pistola | Básica | Dispara al enemigo más cercano | 16 |
| 🤠 Revólver | Común | Balas pesadas que atraviesan a un enemigo | 24 |
| 🎇 Subfusil | Raro | Lluvia de balas rápidas con dispersión | 37 |
| 💥 Escopeta | Raro | Perdigones a corta distancia que empujan | 38 |
| ⚔️ Espada de Steve (Minecraft) | Raro | Tajos rápidos al frente, 20% de crítico | 43 |
| ✴️ Shurikens de Naruto | Raro | Abanico de estrellas que atraviesan | 42 |
| 👊 Puño Gomu Gomu de Luffy (One Piece) | Raro | El brazo se estira y golpea todo en línea recta | 40 |
| ⚽ Balón del Mundial (Fútbol) | Raro | Chut que atraviesa a tres enemigos y los aparta | 42 |
| 🔭 Francotirador | Épico | Disparo lento que atraviesa a todos y apunta a los más duros | 65 |
| 🗡️ Katana | Épico | Tajo en arco a los enemigos cercanos | 64 |
| 🌊 Katana Nichirin de Tanjiro (Demon Slayer) | Épico | Tajo de agua muy amplio y rápido | 65 |
| 🛡️ Escudo del Capitán América | Épico | Se lanza, atraviesa y vuelve | 68 |
| 🔨 Martillo de Mordekaiser | Épico | Golpe al suelo que daña y aparta alrededor | 65 |
| 🚀 Lanzacohetes | Legendario | Cohetes que explotan en área | 92 |
| 🔆 Kamehameha de Goku | Legendario | Gran onda de energía que atraviesa la pantalla | 90 |
| 🖤 Destello Negro de Itadori (Jujutsu Kaisen) | Legendario | Golpe a tu alrededor; 1 de cada 4 hace x2,5 | 90 |

Los objetos están equilibrados por rareza: cada uno reparte sus bonificaciones de forma distinta, pero todos los de la misma rareza valen más o menos lo mismo.

### Habilidades (al subir de nivel)

Durante la partida, al subir de nivel puedes conseguir habilidades que se suman al ataque principal, y que evolucionan con su objeto clave:

| Habilidad | Efecto | Objeto clave | Evolución |
|---|---|---|---|
| ✨ Chispa Arcana | Dispara al enemigo más cercano | 📘 Tomo Duplicador | Tormenta Arcana |
| 🌀 Cuchillas Orbitales | Cuchillas giran a tu alrededor | 🔍 Lente Prisma | Anillo Eterno |
| 🔥 Halo Ardiente | Daña a los enemigos cercanos | ❤️ Corazón Vivo | Sol Interior (además ralentiza) |
| ⚡ Rayo Celeste | Rayos sobre enemigos al azar | ⏳ Reloj de Arena | Juicio Tronante |
| 🥏 Disco Retornante | Disco de ida y vuelta que atraviesa | 💎 Gema de Poder | Eclipse Giratorio |


Objetos pasivos extra: 👢 Botas Veloces (velocidad) e 🧲 Imán Lunar (radio de recogida).

### Equilibrio de daño de las habilidades

Daño por segundo aproximado a cada enemigo, sin bonificaciones. Las armas de área y cuerpo a cuerpo hacen menos por enemigo porque golpean a muchos a la vez.

| Arma | Nv1 | Nv3 | Nv5 | Evolucionada |
|---|---|---|---|---|
| ✨ Chispa (un objetivo) | 14 | 49 | 120 | 393 |
| 🥏 Disco (atraviesa) | 13 | 49 | 134 | 314 |
| ⚡ Rayo (área) | 10 | 43 | 116 | 331 |
| 🌀 Cuchillas (cuerpo a cuerpo) | 8 | 38 | 69 | 165 |
| 🔥 Halo (todo alrededor) | 10 | 22 | 34 | 102 (y ralentiza) |

Las armas más nuevas se han reequilibrado para que ninguna destaque demasiado: el 🪨 Pisotón, las 💣 Minas y el 🧪 Frasco hacen menos daño; los 👻 Espíritus, la ⛓️ Cadena y el 🪢 Látigo hacen más. En las pasivas, la 🌵 Cota de Espinas escala con tu nivel, el 🦷 Colmillo cura más a menudo (10% por nivel, 3 de vida) y la 🛡️ armadura ya no anula del todo los golpes: cada golpe hace al menos el 30% de su daño.

Los enemigos ganan vida cada vez más rápido (×1,25 al empezar, ×5,4 a los 5 minutos y ×12,5 a los 10) y +10% de daño por minuto. Jefes (vida base): Reina Araña 1600, Coloso de Obsidiana 6000, Dragón de Hueso 12000 y Rey del Abismo 20000; se multiplica entre ×0,9 y ×2,25 según vuestro nivel al llegar (×1,5 con el nivel habitual). Enfurecidos, los jefes brillan en rojo.

### Personajes

Los personajes **solo cambian estadísticas**: el ataque principal lo da el arma equipada. Se desbloquean con oro en la pantalla de selección.

| Personaje | Bonificaciones | Precio |
|---|---|---|
| ⚓ Marc, del Barco | Personaje inicial: ni suma ni resta nada | Gratis |
| 🪣 Salim, el Inútil | -25% daño, -10% velocidad; +40% oro y +25% experiencia | 🪙 300 |
| 😎 Alex, el Guapo | +40% recogida, +15% experiencia, +10% daño, +5% velocidad | 🪙 900 |
| 🧢 Pol, el Flaco | +30% velocidad, -10% recarga, más pequeño; solo 60 de vida | 🪙 1400 |
| 🎩 Igor, el Alto | +20% área, +40% recogida, +5% velocidad, +20 vida; -10% daño y blanco grande | 🪙 1600 |
| 🪖 Iván, el Tanque | +80 vida, +2 armadura, +1 vida/s; -20% velocidad y más grande | 🪙 2200 |

### Equipo y cofres

En **🎒 Equipo** tienes 5 huecos: **arma**, **casco**, **pecho**, **botas** y **amuleto**.

- **El arma equipada es el ataque principal** de cualquier personaje (ver tabla de armas) y además da una pequeña bonificación.
- Los objetos tienen rareza (**común**, **raro**, **épico** y **legendario**) y se **mejoran con oro** hasta nivel 5. Cada nivel añade un 50% de la bonificación base.
- **No se compran directamente**: salen en **🎰 cofres con ruleta**, que se compran con oro o se **ganan jugando**: cada jefe derrotado tiene un 12% de dar un 📦 Cofre de Madera y ganar la partida, un 50%. Con la ⚗️ Fusión, los cofres son más difíciles de conseguir. Los cofres ganados se abren gratis en *Equipo → Cofres*. Si te toca un objeto que ya tienes, sube de nivel, y si ya estaba al máximo recibes oro.

| Cofre | Precio | Común | Raro | Épico | Legendario |
|---|---|---|---|---|---|
| 📦 Madera | 450 | 69,5% | 25% | 5% | 0,5% |
| 🎁 Plata | 1300 | 30% | 50% | 17% | 3% |
| 💰 Dorado | 3200 | — | 40% | 45% | 15% |
| 👑 Legendario | Solo en Hardcore | — | — | — | 100% |
- En cooperativo local el equipo lo lleva J1. En online, cada jugador lleva el suyo.

| Hueco | Objetos |
|---|---|
| ⚔️ Arma | Revólver, Escopeta, Subfusil, Espada de Steve, Shurikens de Naruto, Puño Gomu Gomu, Balón del Mundial, Katana, Katana Nichirin, Francotirador, Escudo del Capitán América, Martillo de Mordekaiser, Lanzacohetes, Kamehameha de Goku, Destello Negro |
| 🪖 Casco | Capucha de Viaje, Gorra de Mario, Yelmo de Hierro, Bandana de Naruto, Sombrero de Paja de Luffy, Corona del Sabio, Gorro de Chopper, Máscara de Jabalí de Inosuke, Sombrero de Rabadon, Venda de Gojo |
| 🦺 Pecho | Túnica Reforzada, Cota de Malla, Túnica de Link, Manto Estelar, Gi de Goku, Armadura de Iron Man, Camiseta del 10, Uniforme del Colegio Jujutsu, Haori de Tanjiro, Malla de Espinas, Capa de Almirante |
| 🥾 Botas | Sandalias Ligeras, Botas del Viento, Botas de Fase, Zapatillas de Sonic, Botas de Leo Messi, Tacos de FIFA, Botas de Mercurio, Sandalias de Zenitsu, Bota de Oro |
| 📿 Amuleto | Colgante de la Suerte, Superchampiñón de Mario, Ojo de Dragón, Bola de Dragón de 4 Estrellas, Reliquia Antigua, El Anillo Único, Trifuerza, Pendientes Hanafuda, Poké Ball, Filo Infinito, Fruta Gomu Gomu, Llavero de la Llave Espada, Dedo de Sukuna, Balón de Oro, Varita de Saúco |

**Más beneficios, más rareza:** cada bonificación vale unos puntos (por ejemplo, 10 de vida = 10 puntos; +5% de daño = 10 puntos) y cada rareza tiene su presupuesto: común ~10, raro ~20, épico ~32 y legendario ~48. Con las armas pasa igual con el daño que hacen.

En **📖 Catálogo** puedes ver todos los objetos, también los que aún no tienes, con sus bonificaciones y en qué cofres salen.

### 💀 Modo Hardcore

En la pantalla de selección, pulsa **💀 Hardcore** para activarlo (en online lo decide quien crea la sala). Se puede jugar en cualquier mapa y modo.

- Enemigos con **+60% de vida** y **+50% de daño**, un 30% más numerosos, jefes un 50% más duros y **sin Renacer**.
- Recompensa: **oro ×1,8** (se multiplica con el del mapa), un 20% de **🎁 Cofre de Plata** por cada jefe y, al ganar, un **👑 Cofre Legendario** (100% legendario), que no se puede comprar.
- Los mapas ganados en Hardcore muestran 💀.

### ♾️ Modo Sin Fin

En la pantalla de selección, pulsa **♾️ Modo Sin Fin** (en online lo decide quien crea la sala). Se puede combinar con el Hardcore.

- Al derrotar al **Rey del Abismo**, la partida **no termina**: la victoria ya cuenta y la horda sigue.
- Desde el minuto 10, los enemigos y los jefes ganan un **15% de vida y de daño por minuto**, y sale un **jefe cada 2 minutos** (cada cuarto, otro Rey del Abismo).
- El oro sigue sumando por tiempo y por jefes (como mucho 8 jefes cuentan para los cofres).
- En pausa, **🏳️ Terminar (victoria)** acaba la partida guardando el resultado.
- Se guarda tu **récord de supervivencia**, y tiene su propia tabla en la clasificación.

### 🎯 Retos: misiones y logros

En el menú, **🎯 Retos** (con un número rojo cuando hay recompensas por recoger):

- **📅 Misiones diarias**: 3 cada día (derrota enemigos o jefes, juega partidas, aguanta unos minutos, juega en un mapa, llega a un nivel, evoluciona armas o gana oro). Dan oro.
- **🗓️ Misiones semanales**: 3 cada semana (empiezan el lunes) y son más largas. Dan cofres u oro.
- **🏆 Logros**: 70, con barra de progreso: bajas, jefes, victorias, partidas, evoluciones, nivel, oro, Hardcore, Sin Fin, cooperativo, tiempo jugado, equipo y tienda, bajas de cada tipo de enemigo, ganar en cada mapa y con cada personaje, y más. Dan oro o cofres.
- Las misiones y los logros se completan solos al jugar; la recompensa se recoge con **Recoger**. Los cofres van a *Equipo → Cofres*.
- Las misiones salen de la fecha: el mismo día tocan las mismas en todos tus dispositivos.

### 🏅 Clasificación

Con la sesión iniciada, al terminar cada partida se guarda tu **mejor marca** en la tabla de ese mapa (normal, 💀 Hardcore o ♾️ Sin Fin; también en cooperativo). En el menú, **🏅 Clasificación** muestra los 50 mejores o solo **a ti y a tus amigos**.

- **Normal y Hardcore:** ganar va siempre por delante (cuanto antes derrotes al Rey, mejor) y, si no ganas, cuenta el tiempo que aguantas.
- **Sin Fin:** cuenta el tiempo que aguantas.
- Necesita las reglas nuevas de **`firestore.rules`** (ver *Configurar el inicio de sesión*).

### 📖 Bestiario

En el menú, **📖 Bestiario**: los 11 enemigos y 4 jefes. Cada uno se descubre al derrotarlo por primera vez y muestra su dibujo, cómo ataca y cuántos has derrotado en total.

### ⚙️ Ajustes

Con la rueda **⚙️** (en el menú y en la pausa):

- **Volumen** de los efectos y de la música por separado.
- **Vibración de pantalla** sí o no.
- **Calidad gráfica**: alta, media (menos resolución y partículas, va más fluido en móviles) o baja (además, sin efectos de ambiente).
- **Números de daño** sí o no. Los golpes normales salen en blanco, los fuertes en amarillo y los **críticos en rojo y más grandes**.

Los ajustes se guardan solo en ese dispositivo.

### 📊 Al terminar la partida

Además del tiempo, el nivel, las bajas y el oro, la pantalla final muestra **el daño que ha hecho cada arma** (y la definitiva y la Cota de Espinas) en barras, con su porcentaje del total. En cooperativo local salen las de los dos jugadores. También avisa de las misiones y los logros completados en esa partida.

### Estrellas, premio diario y partidas con premio

- **⭐ Estrellas por capítulo:** cada isla del mapa da hasta 3 estrellas: sobrevivir 5:00, ganar, y ganar sin usar Renacer (o en Hardcore). Cada estrella tiene su premio (oro, más oro y un 📦 Cofre de Madera; en los mapas de pesadilla, un 🎁 Cofre de Plata), que se recoge en el mapa de islas. Las islas con premios pendientes muestran 🎁 y el botón Jugar del menú lleva la cuenta. Las estrellas ya conseguidas antes de que existieran se cuentan solas.
- **📅 Premio diario:** un calendario de 7 días (100, 150, 200, 250, 📦, 350 y 🎁 el día 7). Sale al entrar si hay premio sin recoger y también desde el botón 📅 del menú. Si te saltas un día, la racha vuelve a empezar.
- **🔋 Partidas con premio:** las 5 primeras partidas de cada día dan el oro completo; a partir de ahí, la mitad. Las de menos de un minuto no gastan partida. Se ve en el mapa de islas y al terminar cada partida.

### Eventos, Modo Jefes, reto semanal y emotes

- **Eventos en mitad de la partida** (cada ~2 minutos, nunca con un jefe delante): **⭕ el círculo se cierra** (fuera, el gas hace daño; si aguantas, cofre y monedas en el centro), **☄️ lluvia de meteoritos** (zonas rojas que avisan antes de caer; dañan a todos, también a los enemigos) y **💰 cofre dorado custodiado** (una flecha lo señala; derrota a sus guardianes para abrirlo: 2 cofres y una lluvia de monedas).
- **👹 Modo Jefes** (en la pantalla de personaje): sin hordas, 8 jefes seguidos (la segunda vuelta, más dura). Empiezas con 5 mejoras y ganas 4 con cada jefe. Tiene su propia clasificación (más jefes y menos tiempo, mejor). No se combina con Sin Fin.
- **🗓️ Reto semanal** (botón en el mapa de islas): cada semana, el mismo mapa y 3 reglas para todos (dos que lo ponen difícil y una que ayuda). Ganarlo da un 🎁 Cofre de Plata una vez por semana y tiene clasificación propia. No cuenta para récords ni estrellas.
- **💬 Emotes en online**: el botón 💬 (o las teclas 5-8) muestra «¡Ayuda!», «¡Aquí!», «¡Bien!» o «¡GG!» sobre tu personaje para todos.
- **Pantalla final**: confeti al ganar, monedas que vuelan hasta el contador de oro y cofres que se agitan y se abren.

> Para las tablas nuevas de la clasificación (Modo Jefes y reto semanal) hay que **volver a publicar `firestore.rules`** en Firebase.

### Mascotas y fusión de objetos

- **🐾 Mascotas** (Equipo → Mascotas): te siguen en la partida y ayudan. Se compran con oro, se mejoran hasta el nivel 5 y llevas una a la vez. También funcionan en online (cada uno con la suya).

| Mascota | Qué hace | Precio |
|---|---|---|
| 🐶 Toby, el perro | Trae los cristales y monedas cercanos cada pocos segundos | 🪙 600 |
| 🦉 Búho Sabio | Dispara plumas al enemigo más cercano | 🪙 900 |
| 🐢 Tortuga Escudo | -1 daño recibido (-2 desde Nv. 4) y más vida | 🪙 1000 |
| 🐱 Gato Curandero | Te cura cada pocos segundos | 🪙 1200 |
| 🧚 Hada de la Suerte | Más experiencia y más suerte con el botín | 🪙 1500 |
| 🐉 Dragoncito | Escupe bolas de fuego que explotan | 🪙 2000 |

- **⚗️ Fusión** (Equipo → Fusión): elige 3 objetos de la misma rareza (sin equipar) y se convierten en uno al azar de la rareza siguiente (primero los que aún no tienes). El nuevo empieza al nivel más bajo de los tres; si ya lo tenías, sube un nivel. Cuesta 100 / 250 / 600 de oro (común / raro / épico). Los legendarios no se fusionan.

### Mapas

Al pulsar **Jugar** aparece el **mapa de islas**: un carrusel con una isla flotante por mapa (Capítulo 1, 2, 3…), cada una con sus adornos y enemigos. Desliza (o usa las flechas, el ratón o ← →) para cambiar de isla; la del centro muestra su dificultad, su oro y tu mejor tiempo. Las islas bloqueadas salen grises con un candado y dicen qué hay que hacer para abrirlas. Pulsa **⚔️ Jugar** (o toca la isla central) y después eliges personaje y modo; arriba se ve el mapa elegido con un botón para cambiarlo.

| Mapa | Dificultad | Oro | Cómo se desbloquea |
|---|---|---|---|
| 🌲 Bosque Sombrío | Normal | ×1 | Disponible desde el principio |
| 🏜️ Desierto Carmesí | +35% vida enemiga, más rápidos | ×1.25 | Sobrevive 5:00 en el Bosque |
| ❄️ Cripta Helada | +80% vida enemiga, más rápidos | ×1.6 | Sobrevive 7:00 en el Desierto |
| ⛏️ Mundo de Minecraft | +15% vida enemiga | ×1.1 | Sobrevive 3:00 en el Bosque |
| 🍃 Aldea de Konoha | +30% vida enemiga, más rápidos | ×1.2 | Sobrevive 5:00 en Minecraft |
| 🍄 Reino Champiñón | +50% vida enemiga, más rápidos | ×1.35 | Sobrevive 5:00 en Konoha |
| 🔮 Grieta del Invocador | +100% vida enemiga, más rápidos | ×1.75 | Sobrevive 5:00 en la Cripta |
| 🧛 Castillo Vampiro | +60% vida enemiga, más rápidos | ×1.45 | Sobrevive 5:00 en la Cripta |
| 🐙 Abismo Marino | +75% vida enemiga | ×1.55 | Sobrevive 5:00 en el Castillo |
| 🌋 Volcán Infernal | +120% vida enemiga, más rápidos | ×1.85 | Sobrevive 5:00 en la Grieta |
| 🚀 Base Lunar | +150% vida enemiga, mucho más rápidos | ×2 | Sobrevive 7:00 en el Volcán |

#### ☠️ Mapas de pesadilla

Para cuando tienes las mejoras al máximo. Además de más vida, sus enemigos **pegan más** y **salen más a menudo** (campos `dmg` y `rate` del mapa en `data.js`). En la selección aparecen aparte, al final, marcados con calaveras.

| Mapa | Vida | Daño | Enemigos | Oro | Desbloqueo |
|---|---|---|---|---|---|
| 🌆 Ciudad de Neón | +220% | +25% | +10% | ×2.3 | Sobrevive 7:00 en la Base Lunar |
| 🐸 Pantano Maldito | +300% | +40% | +20% | ×2.6 | Sobrevive 7:00 en la Ciudad de Neón |
| ⚡ Llanura de la Tormenta | +400% | +60% | +30% | ×3 | Sobrevive 8:00 en el Pantano |
| 🌌 Vacío Estelar | +530% | +85% | +40% | ×3.4 | Sobrevive 9:00 en la Tormenta |
| ☄️ Trono del Caos | +700% | +120% | +50% | ×4 | Sobrevive 10:00 en el Vacío |

### Tienda

Al terminar cada partida ganas oro: las monedas recogidas, más un extra por tiempo y por jefes derrotados, multiplicado por el mapa. En la **tienda** compras mejoras permanentes: Poder, Vitalidad, Armadura, Agilidad, Celeridad, Magnetismo, Sabiduría (experiencia), Codicia (oro), **Visión** (una cuarta opción al subir de nivel) y **Renacer** (revives una vez por partida). El progreso se guarda en el navegador.

**Equilibrio económico:** cada nivel de la tienda cuesta un 80% más que el anterior, y mejorar objetos sale cada vez más caro (del Nv. 4 al 5 cuesta casi tres veces el precio de su rareza). Los extras de oro (Codicia, objetos y personaje) como mucho **doblan** lo que ganas en una partida. Completar la tienda cuesta unos 28.500 de oro, y llevar todo el equipo al máximo bastante más: es un objetivo a largo plazo. Las partidas guardadas de antes de este cambio se ajustan una vez: lo que se gastó en la tienda y en mejorar objetos con los precios antiguos se vuelve a pagar con los nuevos, se quedan los niveles que alcancen y el oro que sobre se devuelve (los personajes comprados se conservan). Un aviso en el menú lo explica.

### Cuentas y guardado del progreso

- **Sin cuenta:** el progreso (oro, tienda, personajes, mapas y récords) se guarda en el navegador de ese dispositivo.
- Las estadísticas de por vida, el bestiario, las misiones y los logros recogidos también se guardan y se combinan entre dispositivos (se queda el valor más alto de cada uno).
- **Con cuenta:** puedes iniciar sesión con **Google** o con **correo y contraseña**. El progreso se sube a la nube automáticamente y se recupera al entrar desde cualquier dispositivo. Si ya tenías progreso en el dispositivo, se combina con el de la cuenta.
- **Copia de seguridad sin cuenta:** en *Cuenta → Copia de seguridad* tienes un código para copiar y pegar en otro navegador o dispositivo.
- La partida en curso no se guarda: el oro de una partida se suma al terminarla.

### Sonido

Los efectos y la música se generan en tiempo real con Web Audio, sin archivos de audio. La música se acelera durante los jefes. Puedes activarlos o desactivarlos desde el menú o la pausa.

### Enemigos y eventos

- Babosas, murciélagos, espectros y brutos que se desbloquean con el tiempo.
- Un **élite** cada minuto (suelta un cofre) y **enjambres** que te rodean cada 45 s.
- Jefes: **Coloso de Obsidiana** (5:00) y **Rey del Abismo** (10:00).

## Diseño adaptable

- Funciona en escritorio, tablet y móvil, en vertical y en horizontal.
- El zoom del mundo se ajusta al tamaño de la pantalla, para que en todos los dispositivos se vea una zona parecida.
- En pantallas táctiles aparece un joystick virtual allí donde pongas el dedo.
- Se respetan las zonas seguras de móviles con *notch*.
- Los menús se reorganizan según el ancho y el alto disponibles.

## Configurar el inicio de sesión (Firebase)

El juego no incluye servidor propio. Las cuentas usan **Firebase**, el servicio gratuito de Google. Hasta que lo configures, el juego funciona igual, pero sin cuentas.

1. Entra en <https://console.firebase.google.com>, pulsa **Crear un proyecto** y sigue los pasos (Google Analytics no hace falta).
2. En la página del proyecto, pulsa el icono **Web** (`</>`) para registrar una app web. Copia los valores de `firebaseConfig` (`apiKey`, `authDomain`, `projectId`, `appId`) en **`firebase-config.js`**.
3. Ve a **Authentication → Comenzar** y, en *Método de inicio de sesión*, activa **Google** y **Correo electrónico/contraseña**.
4. En **Authentication → Configuración → Dominios autorizados**, añade el dominio donde publiques el juego (por ejemplo `alexslaughter.github.io`).
5. Ve a **Firestore Database → Crear base de datos** (modo producción). En la pestaña **Reglas**, pega el contenido de **`firestore.rules`** y pulsa **Publicar**. Así cada jugador solo puede leer y escribir su propio progreso, y las salas online solo las gestionan sus jugadores. Si ya tenías las reglas publicadas, **vuelve a pegarlas**: incluyen las de amigos, invitaciones y la **clasificación** (sin ellas, «👥 Amigos» y «🏅 Clasificación» dan error de permisos).

Los valores de `firebase-config.js` no son secretos y se pueden subir al repositorio; la seguridad la dan las reglas del paso 5. El plan gratuito de Firebase es de sobra para este juego.

### Servidor TURN para el online

La credencial del TURN **sí es secreta** (con ella cualquiera gasta tu cuota), así que no va en el repositorio, que es público. Se guarda en Firestore y solo la pueden leer los jugadores con cuenta; el juego la descarga al crear o unirse a una sala.

1. En <https://dashboard.metered.ca>, **TURN Server → Credenciales**, crea una credencial nueva (o cambia la contraseña de la que había, porque la anterior quedó publicada en el historial del repositorio).
2. En la consola de Firebase, **Firestore Database → Datos → Iniciar colección**: id de colección `config`, id de documento `turn`, y dos campos de tipo cadena: `user` (el *Username*) y `pass` (el *Password*). Opcional: `host`, si tu servidor no es `global.relay.metered.ca`.
3. Publica de nuevo `firestore.rules` (incluye la regla de `config/turn`).

Para probar en local sin Firestore, se puede poner una lista en `window.TURN_SERVERS` dentro de `firebase-config.js`, sin subirla al repositorio.

## Ejecutar

Abre `index.html` en el navegador, o sirve la carpeta:

```bash
python3 -m http.server 8000
```

y visita <http://localhost:8000>.

### Pruebas automáticas

```bash
node pruebas/pruebas.js
```

Abren `index.html` en Chromium con Playwright y comprueban: que carga sin errores, partidas simuladas (normal, Modo Jefes y Sin Fin), guardado (`sanitize` y `mergeSaves`), fusión con la nube, que no hay credenciales TURN en el repositorio y una partida online con dos navegadores (la sala se simula en memoria, sin Firebase, pero la conexión WebRTC es real). Necesitan Node y `playwright` con Chromium. Pásalas antes de fusionar un cambio.

Para publicarlo gratis, activa **GitHub Pages** en *Settings → Pages* con esta rama como origen.

## Estructura

- `index.html`: página y menús.
- `style.css`: estilos adaptables de la interfaz.
- `data.js`: datos de armas, objetos, enemigos, personajes, mapas, tienda, logros, misiones y bestiario.
- `audio.js`: efectos de sonido y música procedural (con volumen regulable).
- `cloud.js`: inicio de sesión, guardado en la nube, salas online, amigos y clasificación con Firebase.
- `net.js`: conexión directa entre jugadores (WebRTC) para el cooperativo online.
- `firebase-config.js`: configuración de tu proyecto de Firebase.
- `firestore.rules`: reglas de seguridad de la base de datos.
- `pruebas/pruebas.js`: pruebas automáticas con Playwright.
- `sprites/`: dibujos de personajes y enemigos generados con FLUX.1 [schnell] (en Hugging Face y Cloudflare Workers AI), con el fondo quitado y recortados. Si alguno no carga, el juego usa el dibujo hecho con código.
- `js/`: el juego, repartido en scripts que se cargan **en este orden** desde `index.html` y comparten el ámbito global (lo que declara uno lo ven los siguientes):

| Archivo | Qué contiene |
|---|---|
| `nucleo.js` | Pantalla adaptable, utilidades, guardado local y en la nube, ajustes y combinación de progreso |
| `partida.js` | Estado de la partida, jugadores, entrada (teclado, táctil y mando), rejilla espacial, efectos y combate |
| `armas.js` | Armas principales y habilidades, subida de nivel y cofres de la partida |
| `enemigos.js` | Aparición de enemigos y jefes, su comportamiento, Sin Fin y la actualización de cada fotograma |
| `dibujo.js` | Dibujo del mundo, enemigos, personajes, armas, efectos, HUD y fondo animado de los menús |
| `ultis.js` | Definitivas de cada personaje y el dibujado de cada fotograma |
| `menus.js` | Ajustes, selección, equipo, cofres con ruleta, tienda y cuenta |
| `online.js` | Cooperativo online (anfitrión e invitados) y amigos |
| `flujo.js` | Empezar, pausa, cuenta atrás y resumen de la pausa |
| `progreso.js` | Misiones, logros, Retos, bestiario y clasificación |
| `fin.js` | Final de la partida: resultado, recompensas, daño por arma y pantalla de fin |
| `inicio.js` | Botones de los menús, arranque y bucle principal (va el último) |

Al añadir un archivo nuevo, ponlo en `index.html` en su sitio: el código que se ejecuta al cargar un archivo solo puede usar lo que declaran los anteriores (dentro de funciones que se llaman más tarde se puede usar cualquier cosa).
