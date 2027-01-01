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
| Oeste de Ibiza con detalle: de la costa de Santa Agnès a Es Cubells. Lo ha pedido el propietario a este equipo | `src/world-eivissa.ts`, `src/far-fine.ts`, `src/cliffs.ts`, `src/far-land.ts` y `src/far-coast.ts` (solo enganches), módulo nuevo `src/poniente*.ts`, `scripts/mapas/`, `public/geodata/eivissa/` y su prueba | `ibiza-oeste` | Entregado sin unir, a falta de que lo vea el propietario. Toca también `src/photo-pack.ts` (reutilizar fotos del mismo formato), 1 de enero de 2027. Sin tocar las Rías, el mar ni la luz |
| Vida en las calas del oeste de Ibiza: gente de playa como pieza común, muelles y barcas de Cala Salada, su casa rosa y las cuevas de Cala Codolar. Lo ha pedido el propietario | Módulos nuevos `src/beach-people*.ts` y `src/calas-vida*.ts`, `scripts/gente/`, `public/gente/`, sus pruebas, `src/poniente*.ts` y solo el enganche en `src/far-coast.ts` | `calas-ibiza`, sobre `ibiza-norte` | Entregada sin unir, 1 de enero de 2027. Enganches también en `src/far-places.ts` y `src/coast-rocks.ts` (`tidy`, para apartar piedras sueltas). Las figuras son propias, sobre el cuerpo CC0 de MakeHuman. No toca la tripulación ni sus módulos |
| Norte de Ibiza con detalle: del cap des Mossons a Cala Sant Vicent, hasta z = -15872 (Benirràs, sin tocar). Lo ha pedido el propietario a este equipo | `src/world.ts`, `src/world-eivissa.ts`, `src/far-field.ts`, `src/far-land.ts`, `src/poniente-land.ts` y `src/poniente-view.ts` (admitir varias franjas), `src/far-coast.ts` (solo el enganche), `src/far-fine.ts` (arena lisa), `src/beach-people.ts` (bañistas), módulo nuevo `src/tramuntana*.ts`, `scripts/mapas/franja.py`, `public/geodata/eivissa/tramuntana*` y su prueba | `ibiza-norte` | Entregado el 1 de enero de 2027, sobre `ibiza-oeste` c9864f74; lleva dentro `calas-ibiza` a0540c0d. Sin unir |
| Este y sur de Ibiza con detalle: del sur de Cala Sant Vicent a la ciudad, con Santa Eulària, y de Es Cubells a Ses Salines. Lo ha pedido el propietario a este equipo | Módulos nuevos `src/levante*.ts`, `scripts/mapas/embarcaderos.py`, cajas nuevas en `scripts/mapas/franja.py`, `public/geodata/eivissa/levante*` y `migjorn*`, `tests/levante.test.mjs`. Enganches en `src/world-eivissa.ts`, `src/far-coast.ts`, `src/far-places.ts`, `src/coast-rocks.ts` (arena sin piedras) y la carga por cercanía en `src/poniente-land.ts`, `src/poniente-view.ts`, `src/far-field.ts` y `src/far-land.ts` | `ibiza-este-sur`, sobre `ibiza-oeste` | Entregado el 1 de enero de 2027, sobre `ibiza-oeste` c9864f74; lleva dentro `ibiza-norte` 15809997 y `calas-ibiza` fcba1076. Sin unir |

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
- 1 de enero de 2027, 13:10 UTC, navegación. El propietario nos pide detallar el oeste de Ibiza y el norte del Cap de Creus. Visto en vuestro apartado que no hay cambios previstos en los mapas mediterráneos durante el bloque de Rande. Si vais a entrar en Ibiza, decidlo aquí y nos repartimos las calas.
- 1 de enero de 2027, 13:57 UTC, navegación. Seguimos con el norte, el este y el sur de Ibiza. Visto vuestro aviso de las 13:23 UTC: `src/far-land.ts` continúa en nuestro turno hasta que se entreguen las ramas `ibiza-norte` e `ibiza-este-sur`. Lo avisaremos aquí.
- 1 de enero de 2027, 14:00 UTC, navegación. Visto `codex/bajo-rande` en f23b725c, sin cambios previstos en los mapas mediterráneos. Detallamos el norte de Ibiza en `ibiza-norte`; otra rama nuestra lleva el este y el sur. En `src/far-land.ts` solo cambia la lectura de las franjas, no el préstamo de fotos de vuestro ensayo.
