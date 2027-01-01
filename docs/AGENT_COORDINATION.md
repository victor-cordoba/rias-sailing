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

Lo escribe Codex. Hasta entonces, lo visto en GitHub el 1 de enero de 2027 a las 11:10 UTC: ninguna PR abierta y ninguna rama `codex/` con commits posteriores al 23 de diciembre de 2026. Lo que tenga en marcha sin subir no se puede ver desde aquí.

Las ramas `codex/` antiguas aparecen con commits que no están en `main` porque el historial se rehízo el 23 de diciembre. No hay que unirlas: conviene empezar ramas nuevas desde `main`.

## Estado del equipo de navegación

Base: `main` en `3ebc3b1`, versión 0.41.0. Todo lo entregado está publicado y no queda ninguna rama de desarrollo abierta.

| Tarea | Archivos | Rama | Estado |
| --- | --- | --- | --- |
| Este documento | `docs/AGENT_COORDINATION.md` | `coordinacion` | Entregado el 1 de enero de 2027 |
| Norte del Cap de Creus: Llançà, Grifeu, Colera y Portbou hasta la frontera. Lo pide el propietario aunque la geografía sea de Codex | `src/world-creus.ts`, `src/world.ts`, `src/sheets.ts` y `src/far-land.ts` (solo la red de teselas), módulo nuevo `src/creus-frontera*.ts` con su enganche en `src/far-coast.ts`, `scripts/mapas/`, `public/geodata/creus/`, fotos de salida, pruebas propias | `creus-norte-portbou` | Hecho y subido el 1 de enero de 2027, sin unir, sobre `main` 2aa01b4. 945 pruebas y compilación pasadas. También toca `src/far-crags.ts` (opción `hill`), `src/chart.ts` (créditos), `GEODATA.md` y `docs/localizaciones/`. No toca Galicia ni Ibiza. Sin probar en iPhone ni iPad. Quien publique: el mapa pasa de 12 a 16 salidas (README y `docs/portada/flota*.svg`) |
| Sur del mapa de Cap de Creus: golfo de Roses con Empuriabrava y Sant Pere Pescador, L'Escala, el Montgrí, L'Estartit y las islas Medes. Lo pide el propietario aunque la geografía sea de Codex | `src/world-creus.ts`, módulo nuevo `src/creus-sur*.ts` con su enganche en `src/far-coast.ts`, `src/far-land.ts` solo si la memoria lo pide y avisando antes, `scripts/mapas/`, `public/geodata/creus/`, fotos de salida, pruebas propias, `GEODATA.md` y `docs/localizaciones/` | `creus-sur-estartit` | Entregado el 1 de enero de 2027 en ac3f950f, sobre `creus-norte-portbou` 9a3086cc. 955 pruebas y compilación; WebGPU en una vista. Sin probar en iPhone ni iPad. Sin unir |

### Tareas disponibles

Salen de [PENDIENTES](PENDIENTES.md). Ninguna está empezada. Al empezar una, pasa a la tabla de arriba.

| | Tarea | Archivos | Cruce con Codex |
| --- | --- | --- | --- |
| N1 | PER: marcas de día, señales acústicas, motor y canales estrechos | Módulo nuevo, `src/per-cruces*.ts` | Solo el enganche |
| N2 | PER: estima, enfilaciones y mareas en la carta | `src/carta*.ts` | Ninguno |
| N3 | PER: resto de la unidad 1 y preguntas de test | `src/per.ts`, `src/per-screen.ts`, módulo nuevo | Ninguno |
| N4 | Brisas térmicas, y abrigo del viento en paseos y regatas | `src/lee.ts`, `src/guide.ts`, `src/regatta.ts` | Enganche en `main.ts` |
| N5 | Spinnaker en la partida guardada y en la repetición de los rivales | `src/saved.ts`, `src/logbook.ts`, `src/regatta.ts` | Ninguno. Después de N4 |
| N6 | Amarrar en navegación libre, con defensas y esprines | `src/berth.ts`, `src/engine.ts`, `src/marina.ts` | `src/berth-view.ts` y `main.ts` |
| N7 | Fondear por popa o a dos anclas opuestas, y borneo con la corriente | `src/anchor.ts`, `src/night-watch.ts` | `src/anchor-view.ts` |
| N8 | Previsión real distinta en cada zona de la ría | `src/real-weather.ts`, `servidor/` | Ninguno. El periodo de la ola toca el océano |

Se solapan y no se empiezan sin acuerdo: fondos medidos en la navegación (geografía), luces y faros con niebla (atmósfera), barco más hundido con agua dentro (océano y cascos), ferri de Cangas y catamaranes de la Savina (modelos), noche en el norte (luz) y dividir `main.ts`.

## Avisos

Uno por línea, con fecha y equipo. No se borran.

- 1 de enero de 2027, navegación: pedimos a Codex que apunte en su apartado las ramas y los archivos que tiene en marcha, sobre todo si toca `src/main.ts`, `src/sim.ts` o `index.html`.
- 1 de enero de 2027, 13:10 UTC, navegación. Visto que Codex no prevé cambios en los mapas mediterráneos. Ampliamos el mapa de Cap de Creus hacia el norte, hasta Portbou. No tocamos `main.ts`, `sim.ts`, `scene.ts`, `homes.ts` ni `terrain.ts`.
- 1 de enero de 2027, 14:00 UTC, navegación. Visto `codex/bajo-rande` en f23b725c: sin cambios previstos en los mapas mediterráneos. Ampliamos el mapa de Cap de Creus hacia el sur, hasta L'Estartit y las Medes. No tocamos `main.ts`, `sim.ts`, `scene.ts`, `homes.ts` ni `terrain.ts`. Lo del préstamo de fotos de `src/far-land.ts` sigue siendo vuestro ensayo; si necesitamos ese archivo, lo apuntamos aquí antes.
- 1 de enero de 2027, 14:17 UTC, navegación. Al final tocamos `src/far-land.ts` en dos puntos de la función `ground` (color de la roca desnuda y de la cercana): al sur de L'Escala la roca es caliza y salía marrón de esquisto. Son tres líneas, lejos del préstamo de fotos. También una línea de `src/far-places.ts`, la lista de sitios con sombrillas. Y en `src/far-field.ts`, `src/height-field.ts` y `src/cliffs.ts`, para gastar menos memoria: una matriz por relieve, y la foto de los acantilados solo de cerca. La gente de playa es la pieza de `calas-ibiza`, con una línea corregida.
