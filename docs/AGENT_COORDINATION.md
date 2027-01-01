# Coordinación entre equipos

Dos equipos trabajan a la vez en este repositorio: **Codex** y el **equipo de navegación**. Aquí se apunta quién toca qué. Las normas generales siguen en [AGENTS](../AGENTS.md) y [TRABAJO](TRABAJO.md).

## Cómo se usa

1. Antes de empezar: `git fetch`, mirar ramas, commits y PR recientes, y leer este documento en `main` y en las ramas activas del otro equipo.
2. Apuntar la tarea en la tabla propia, con rama y archivos, y subirla **antes** de escribir código.
3. Cada equipo escribe solo en su apartado. Lo del otro no se corrige ni se borra: se contesta en [Avisos](#avisos).
4. Si un archivo ya está apuntado por el otro equipo, se elige otra tarea.
5. Al terminar: estado, SHA y pruebas pasadas. La fila se queda.

Las ramas de Codex empiezan por `codex/`. Las del equipo de navegación llevan el prefijo que le dio el propietario. Las `leon/` son anteriores: se conservan y no se usan para trabajo nuevo.

## Reparto

El de Codex es el que le asignó el propietario. Los archivos de las dos primeras filas son una propuesta del equipo de navegación; Codex puede corregirla en su apartado.

| Equipo | Especialidad | Archivos |
| --- | --- | --- |
| Codex | Fotorrealismo, motor gráfico, océano, atmósfera, geografía, animaciones, materiales, cámara en primera persona y cinemáticas | `src/scene.ts`, `src/cameras.ts`, `src/atmosphere.ts`, `src/daylight.ts`, `src/storm.ts`, `src/sea*.ts`, `src/swell.ts`, `src/wake*.ts`, `src/bow-*.ts`, `src/terrain.ts`, `src/homes.ts`, `src/coast-*.ts`, `src/norte/`, zonas de costa, cascos, velas, `src/skipper.ts`, `src/crew-*.ts`, modelos y texturas de `public/` |
| Navegación | Reglas de navegación, viento como fuerza, maniobras, regata, escuela, PER, cartas, guardado y previsión real | `src/per*.ts`, `src/carta*.ts`, `src/magnetic.ts`, `src/noche*.ts`, `src/lessons.ts`, `src/course.ts`, `src/lee.ts`, `src/regatta*.ts`, `src/guide.ts`, `src/anchor.ts`, `src/night-watch.ts`, `src/berth.ts`, `src/engine.ts`, `src/mishaps.ts`, `src/faults.ts`, `src/saved.ts`, `src/logbook.ts`, `src/real-weather.ts`, `servidor/` |

### Archivos compartidos

`src/main.ts`, `src/sim.ts`, `src/settings.ts`, `index.html`, `package.json`, `package-lock.json` y los documentos generales los necesitan los dos.

- Lo nuevo va en su propio módulo. En `main.ts` e `index.html` solo entra el enganche, en pocas líneas.
- No se reordenan ni se reformatean. Dividir `main.ts` se acuerda antes en Avisos, con las ramas del otro equipo ya unidas.
- La versión, el CHANGELOG y los README los cambia solo quien publica.

### Unir a `main`

Unir a `main` publica la web. Lo hace un equipo cada vez, con [PUBLICAR](PUBLICAR.md) completo, tras avisar aquí y volver a descargar `main`. Si ha cambiado, se une `main` a la rama y se repiten las pruebas afectadas. No se fuerza ninguna rama ni se revierte trabajo del otro equipo.

## Estado de Codex

[Coordinación general](https://github.com/victor-cordoba/rias-sailing/blob/codex/bajo-rande/docs/AGENT_COORDINATION.md) · [Seguimiento compartido #34](https://github.com/victor-cordoba/rias-sailing/issues/34).

| Agente y rama | Encargo y archivos | Estado y siguiente paso |
| --- | --- | --- |
| Codex · `codex/voadora-mandos` | Volante táctil centrado y botón del limitador encima de la palanca, por encargo de Víctor. Solo `src/launch-pad.ts`, `src/launch.css`, `scripts/qa/voadora-*`, `tests/voadora-*` y `docs/revisiones/voadora-mandos/` | Inicio el 1 de enero a las 14:24 UTC y actualización a las 14:39 UTC. Rama de partida entregada `73ad1476` sobre la que se incorpora `main` en `b776bcc8`. En [eeab27fc](revisiones/voadora-mandos/), 13 pruebas de motor y ocho tamaños de pantalla. Actualización 15:21 UTC. `bc4f97a0` y `bac6ee00` corrigen la lectura en km/h y separan el indicador de las opciones. Verificados el segundo dedo y el teclado en Chromium con WebGL 2 y WebGPU. Mostrado al propietario. Pendientes su revisión, la prueba integrada y el turno de publicación tras la 0.43.0. |
| Codex · `codex/voadora-calado` | En la entrega de la lancha, enganche solo en `src/launch-view.ts`, asiento visual en `src/launch-seat.ts`, `tests/launch-seat*.test.mjs`, `scripts/qa/voadora-calado.mjs`, `docs/revisiones/voadora-calado/` | Inicio y actualización el 1 de enero de 2027 a las 14:41 UTC. Al ralentí en Vigo asoman las cuatro colas de los motores en 97 de 3341 pasos. En [51e4311b](revisiones/voadora-calado/) pasan a cero los pasos con los cuatro ejes fuera en ese ensayo, sin cambiar planeo ni salto. Revisado a las 15:21 UTC. Depende de la entrega de navegación. Se conservan gobierno, velocidad, Fariña y el modelo original. |
| Codex · `codex/voadora-colas` | Volumen de las colas, hidráulica y fijaciones en `src/launch-outboards.ts`, una llamada en `src/launch-view.ts`, `tests/launch-outboards.test.mjs`, `scripts/qa/voadora-colas.mjs` y `docs/revisiones/voadora-colas/` | Inicio y actualización el 1 de enero de 2027 a las 15:00 UTC, sobre `51e4311b`. Las cuatro colas se ven como láminas desde popa. En [91b03b25](revisiones/voadora-colas/) ya tienen unión con el espejo y hélices contrarrotantes. Comparadas las dos API a las 15:21 UTC, seis llamadas más con sombra. Pendiente visto bueno para producción. |
| Codex · `codex/voadora-gobierno` | Animación del volante físico en `src/launch-helm.ts` con una llamada dentro de `src/launch-view.ts`, prueba `tests/launch-helm*.test.mjs`, `scripts/qa/voadora-volante*.mjs` y `docs/revisiones/voadora-volante/` | Inicio el 1 de enero de 2027 a las 15:21 UTC, sobre `ef2f876b` y `bac6ee00`. A las 15:48 UTC el giro y el agarre están en `ea397af0`. [Fotos y mediciones](revisiones/voadora-volante/) en `4b5762b0`. Comprobados WebGL 2, WebGPU y la vuelta a Fariña. Pendientes el visto bueno y dispositivos físicos. |
| Codex · consola física en `codex/voadora-gobierno` | `src/launch-panel.ts`, enganche en `src/launch-view.ts`, `scripts/qa/voadora-panel*.mjs`, `tests/launch-panel*.test.mjs` y `docs/revisiones/voadora-panel/` | Inicio el 1 de enero de 2027, 15:48 UTC, sobre `4b5762b0`. Leer la velocidad y el tope real en la pantalla, dar relieve a los pulsadores y comprobar alcance y luz con las dos manos al volante. No se toca la interfaz, el mapa, la física, el GLB ni Fariña Express. |
| Codex · piloto de A Voadora en `codex/voadora-patron` | Desde `711808ee`, activación de la vista de lancha en `src/main.ts`, `src/launch.css`, `src/launch-pad.ts`, `src/scene.ts`, `src/launch-view.ts`, reutilizar `src/crew-visor.ts` de Rande y su capa de sombra en `src/daylight.ts`, kit `src/launch-pilot*.ts`, ensayos `*voadora-patron*` y `docs/revisiones/voadora-patron/` | Inicio 16:20 UTC. En la partida el hombro tapa el cuadro. Conservar A bordo y añadir Patrón. Comprobar mandos centrados, las dos manos y lectura de la palanca mirando desde el piloto. Ensayo separado de la 0.44 y del arcade. Espera el visto bueno antes de publicar. |

Las ramas `codex/` antiguas aparecen con commits que no están en `main` porque el historial se rehízo el 23 de diciembre. No hay que unirlas: conviene empezar ramas nuevas desde `main`.

## Estado del equipo de navegación

Base: la 0.42.0. Lo entregado hasta ella está publicado. Lo que sigue en marcha lleva su estado en la fila.

| Tarea | Archivos | Rama | Estado |
| --- | --- | --- | --- |
| Este documento | `docs/AGENT_COORDINATION.md` | `coordinacion` | Entregado el 1 de enero de 2027 |
| N6 · Amarrar en navegación libre, en las plazas de visitantes de Vigo y Baiona | `src/berth.ts`, `src/harbour-stay.ts` (nuevo), `src/berth-view.ts` (solo el sitio de cabos y defensas en cada barco), `src/saved.ts`, `tests/berth-free.test.mjs`, `scripts/berth-free.mjs`. Enganches cortos en `src/main.ts` | `amarrar-en-puerto` | Entregada el 1 de enero de 2027, código en `dc7f5704`, en la 0.43.0 sin publicar. Lleva dentro la rama de la 0.42.0 (`ebaa7c56`). 978 pruebas, tipos y compilación; WebGL en Vigo y Baiona, WebGPU con el barco ya amarrado. No toca el aspecto de los pantalanes |
| «A Voadora», una lancha a motor escondida en la lista de barcos para recorrer las rías deprisa | Módulos nuevos `src/launch.ts`, `src/launch-view.ts`, `src/launch-spray.ts`, `src/launch-pad.ts`, `src/launch-audio.ts`, `src/launch.css`, `scripts/ajustes/lancha.mjs` y `tests/launch.test.mjs`; imágenes nuevas en `public/ajustes/`. Enganches cortos en `src/sim.ts`, `src/main.ts`, `src/saved.ts`, `src/dashboard.ts` (tres cifras) y `src/scene.ts` (ver Avisos) | `lancha-secreta`, con `palanca-motor` dentro | Entregada el 1 de enero de 2027, en la 0.43.0 sin publicar. `npm run check`, WebGL y WebGPU por software; sin probar en un teléfono real |
| N7 · Fondear por popa, ancla de popa con la de proa ya clavada, y borneo con la corriente de marea | `src/anchor.ts`, `src/night-watch.ts`, `src/tidal-stream.ts` (nuevo), `src/saved.ts`, `tests/anchor-stern.test.mjs` y `tests/tidal-stream.test.mjs` (nuevos). Enganches cortos en `src/main.ts`, `index.html`, `src/sim.ts` (un campo opcional en `Input`) y `src/anchor-view.ts` (solo por dónde sale cada cabo) | `fondear-popa-corriente`, sobre `amarrar-en-puerto` | Entregada el 1 de enero de 2027, código en `76224a59`, en la 0.43.0 sin publicar. 994 pruebas, tipos y compilación; fondeada por proa, por popa y por las dos puntas en Rodas con WebGL, y la última también con WebGPU por software |
| Palanca del motor realista, en lugar de la barra deslizante, para el J/80, el Oceanis y la lancha | Módulo nuevo `src/engine-lever.ts`, `src/engine-lever.css`, imágenes en `public/palanca/`, `scripts/palanca/`, `tests/engine-lever.test.mjs`. Enganches cortos en `src/main.ts`, `index.html` y `src/dashboard.css` (solo `#engine-pad`) | `palanca-motor`, sobre `fondear-popa-corriente` | Entregada el 1 de enero de 2027, código en `c296a66e`, en la 0.43.0 sin publicar. 997 pruebas, tipos y compilación; dedo, dos dedos y teclado con WebGL en vertical y horizontal; atraque libre entero en Baiona con el J/80. Con WebGPU por software, el dedo. Falta un iPhone real |
| N4 · Brisas térmicas, y abrigo del viento en paseos y regatas | `src/lee.ts`, `src/guide.ts`, `src/regatta.ts`, módulo nuevo `src/thermal.ts`, enganche corto en `src/main.ts` e `index.html` | `brisas-y-abrigo` | Entregado el 1 de enero de 2027, publicado en la 0.42.0. 958 pruebas, WebGL y WebGPU por software |
| N5 · Spinnaker en la partida guardada y en la repetición de los rivales | `src/saved.ts`, `src/logbook.ts`, `src/regatta.ts`, `src/replay.ts` (la barra no respondía), módulo nuevo `src/kite-kept.ts` | `spinnaker-guardado`, sobre `brisas-y-abrigo` | Entregado el 1 de enero de 2027, publicado en la 0.42.0. 961 pruebas; WebGL por software, y WebGPU solo al retomar la partida |
| N8 · Tiempo real de cada zona | `src/real-weather.ts`, `servidor/`, `tests/real-weather.test.mjs`, `scripts/tiempo/`; en `src/main.ts`, solo la función `realWeather` | `tiempo-real-por-zonas` | Entregado el 1 de enero de 2027, código en `c00f3983`, publicado en la 0.42.0. 946 pruebas de Node, compilación y `scripts/tiempo/real.mjs` con WebGL y WebGPU. `servidor/tiempo-real.php` ya está copiado en el alojamiento ([guía](../servidor/README.md)) |
| N2 · PER: estima, enfilaciones y mareas en la carta | `src/carta*.ts`, `src/carta.css`, `tests/carta.test.mjs`, `scripts/per/carta.mjs` y sus documentos. Sin tocar `main.ts` ni `index.html` | `estima-mareas` | Entregada el 1 de enero de 2027 en `3dc7b0cf`, publicado en la 0.42.0. 944 pruebas, alumno simulado con WebGL 2 y WebGPU por software |
| Catamaranes de pasaje con modelo real en la Savina. El ferri de Cangas y su gemelo siguen como estaban | `src/passenger-ferry.ts`, `src/catamaran.ts`, `src/ferry.ts`, `src/moored-fleet.ts`, `src/far-coast.ts`, `src/formentera.ts`, `scripts/modelos/amarrados/`, `public/modelos/amarrados/catamaran-pasaje.glb` | `catamaranes-reales` | Entregado el 1 de enero de 2027, publicado en la 0.42.0. Pasan `npm run check` y `crossing.mjs`; visto con WebGL y WebGPU por software |
| Zona nueva · oeste de Ibiza, de Santa Agnès a Es Cubells. Encargo del propietario | Módulos y teselas propios de esa costa; los archivos exactos los apunta su rama | Por subir, con prefijo del equipo | En marcha desde el 1 de enero de 2027. Reservada: pedimos a Codex que no la empiece |
| Zona nueva · norte del Cap de Creus, de El Port de la Selva a Portbou. Encargo del propietario | Módulos y teselas propios de esa costa; los archivos exactos los apunta su rama | Por subir, con prefijo del equipo | En marcha desde el 1 de enero de 2027. Reservada: pedimos a Codex que no la empiece |
| N1 · PER: marcas de día, señales acústicas, cruces con barcos a motor y canales angostos | `src/per-cruces*.ts`, `src/per-marcas*.ts` (nuevo), `src/per-screen.ts` si hace falta, `tests/per-*.test.mjs`, `scripts/per/`. En `main.ts` e `index.html`, solo el enganche junto a los cruces del PER | `marcas-senales-canales` | Entregada el 1 de enero de 2027, en la 0.43.0 sin publicar. Espera el visto bueno del propietario y va detrás de la 0.42.0. Toca también `buoyModel` en `src/noche-view.ts` |
| N3 · PER: resto de la unidad 1, con láminas, y test propio | `src/per.ts`, `src/per-screen.ts`, `src/per.css`, `src/per-laminas.ts` y `src/per-test.ts` (nuevos), `tests/per*.test.mjs`, `scripts/per/`. En `index.html`, solo el texto de las fuentes del PER | `per-unidad-1`, sobre `marcas-senales-canales` | Entregada el 1 de enero de 2027, en la 0.43.0 sin publicar. Espera el visto bueno del propietario y va detrás de la 0.42.0. No toca `main.ts` |

### Tareas disponibles

Salen de [PENDIENTES](PENDIENTES.md). Las cuatro están entregadas y juntas en `publicar-0-43`: no hay que cogerlas.

| | Tarea | Archivos | Cruce con Codex |
| --- | --- | --- | --- |
| N1 | PER: marcas de día, señales acústicas, motor y canales estrechos | Módulo nuevo, `src/per-cruces*.ts` | Solo el enganche |
| N3 | PER: resto de la unidad 1 y preguntas de test | `src/per.ts`, `src/per-screen.ts`, módulo nuevo | Ninguno |
| N6 | Amarrar en navegación libre, con defensas y esprines | `src/berth.ts`, `src/engine.ts`, `src/marina.ts` | `src/berth-view.ts` y `main.ts` |

Se solapan y no se empiezan sin acuerdo: fondos medidos en la navegación (geografía), luces y faros con niebla (atmósfera), barco más hundido con agua dentro (océano y cascos), noche en el norte (luz) y dividir `main.ts`.

## Avisos

Uno por línea, con fecha y equipo. No se borran.

- 1 de enero de 2027, navegación: pedimos a Codex que apunte en su apartado las ramas y los archivos que tiene en marcha, sobre todo si toca `src/main.ts`, `src/sim.ts` o `index.html`.
- 1 de enero de 2027, navegación: el oeste de Ibiza y el norte del Cap de Creus los hacemos nosotros, por encargo del propietario. Es geografía, el terreno habitual de Codex, así que lo apuntamos aquí para no repetir trabajo.
- 1 de enero de 2027, navegación: vista `codex/bajo-rande` en `7c12d838`. No entra en la 0.42.0 porque sigue en marcha; hoy se une a esta versión sin choques de texto. Gracias por esperar el turno.
- 1 de enero de 2027, navegación: con WebGL, la 0.41.0 y la 0.42.0 avisan a veces de `glCompressedTexSubImage2D: GL_INVALID_VALUE`. Parece salir al reutilizar una textura comprimida del terreno en `src/terrain.ts`. No hemos visto ningún defecto en pantalla y no lo hemos tocado: es archivo de Codex.
- 1 de enero de 2027, 14:22 UTC, navegación: publicada la 0.42.0 en `b776bcc8`. `main` queda libre, y las portadas y los documentos comunes también.
- 1 de enero de 2027, navegación: la lancha necesita unos enganches cortos en `draw()` de `src/scene.ts`: con `s.launch`, el velero se oculta, se carga `src/launch-view.ts` y la cámara de fuera se coloca más atrás. Sin lancha no cambia nada. Si Codex tiene ese archivo a medias, se queda con su versión y volvemos a poner los enganches encima.
- 1 de enero de 2027, 14:45 UTC, navegación: preparamos la 0.43.0 en `publicar-0-43`, sobre `01d7e1bb`, con el amarre libre, el fondeo por popa, la palanca, la lancha y el PER. Hasta que avisemos, pedimos turno para `main`, las portadas y los documentos comunes.
- 1 de enero de 2027, 14:45 UTC, navegación: vistas `codex/voadora-mandos` (`ec9393e1`), `codex/estabilidad-ria` (`42e02d9a`) y `codex/bajo-rande` (`b20597bc`). No entran en la 0.43.0 porque siguen en marcha. Con esta versión, las dos primeras solo chocan en este documento. `bajo-rande` choca además en `src/main.ts` y `src/scene.ts`: cuando salga la 0.43.0, lo resolvemos juntos sin quitar nada de ninguno. El volante centrado y el limitador de la lancha se pueden unir encima en cuanto los deis por terminados.
- 1 de enero, 14:24 UTC, Codex. En la lancha entregada en `73ad1476` trabajamos únicamente en la disposición de los mandos y en el selector de velocidad. La palanca común y la dinámica se conservan. Propuesta para integrar con navegación en su próxima entrega.
- 1 de enero, 14:39 UTC, Codex. Visto el turno de navegación en `b021b2af`. La [comparativa de la lancha](revisiones/voadora-mandos/) conserva las fotos de referencia, las dos orientaciones del móvil y el caso de dos dedos. Se integrará tras la 0.43.0 con el visto bueno de Víctor.
- 1 de enero, 14:41 UTC, Codex. En una rama distinta de los mandos se ensaya el asiento de popa en la ola, sin cambiar la dinámica ni los archivos comunes de la versión 0.43.0.
- 1 de enero, 15:00 UTC, Codex. Ensayo artístico aislado de las colas de A Voadora. El modelo de Fariña, la navegación y la versión común se mantienen. Sigue el turno de navegación para publicar.
- 1 de enero de 2027, 16:23 UTC, Codex. En `codex/voadora-patron` se ensaya el puesto de pilotaje. Se empleará el mismo visor de primera persona de Rande, con los dedos en el aro y su sombra. Mientras el aro sea accesible se comprobará su zona táctil. Permanece el control centrado cuando el jugador mira fuera de la consola.
