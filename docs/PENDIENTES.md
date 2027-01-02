# Lo que falta

Lista única, revisada el 23 de diciembre de 2026 contra la 0.18.0. Reúne el plan de ataque inicial, [las siguientes tareas](../NEXT_TASKS.md), [la hoja de ruta](../ROADMAP.md), [el plan de acción](PLAN-DE-ACCION.md), [el backlog](BACKLOG.md) y [el relevo](RELEVO.md). Si algo contradice a esos documentos, manda esta lista. El orden es lo que más nota quien juega.

## Navegar

| | Qué | Estado |
| --- | --- | --- |
| 1 | Fluidez en el móvil: oleaje más barato, resolución que se ajusta sola y medidor con `?medir` | Hecho, sin medir en un iPhone |
| 2 | Cámara y postura de la tripulación en el Cat 16 | Hecho: a bordo se mira por encima del proel |
| 3 | El peso del patrón cuenta en el ILCA | Hecho |
| 4 | Guardar también paseos y regatas a medias, con los daños | Hecho |
| 5 | Spinnaker | Hecho: J/80 en navegación libre (`src/kite-trim.ts`, `src/kite.ts`), con seis diseños a elegir y cinco guardados (`attic`) en `src/kite-art.ts` y `src/kite-lore.ts`; tela, balumas y pliegues contrastados con fotos reales. En regata lo iza el jugador con el mismo botón y lo llevan los tres rivales de A a la meta (`flown` en `src/regatta.ts`, paños en `src/rivals.ts`). La partida guardada recuerda el del jugador y el de cada rival, también a media izada, y la repetición enseña el de los rivales en cada momento (`src/kite-kept.ts`) |
| 6 | Instalar el juego y seguir sin red | Hecho: copia opcional desde Ajustes (`src/offline.ts`, `public/sw.js`) |
| 7 | Escuela: virada completa desde cubierta, con escotas y winches | Hecho en el J/80 (`src/deck-work.ts`). Curso con tres lecciones guiadas (`src/lessons.ts`, `src/course.ts`): rumbos y velas, trasluchar y ceñir hasta la boya. Faltan «Conoce el barco» y el examen |
| 7b | Entrenamiento para el PER | Empezado: las partes del barco en cuatro lecciones, con 23 términos de la unidad 1 del temario, señalados sobre el barco y con el progreso guardado en el dispositivo (`src/per.ts`, `src/per-screen.ts`), y los cruces entre veleros en tiempo real, con distinta amura, misma amura y barco que alcanza, según las reglas 12, 13, 16 y 17 del RIPA (`src/per-cruces.ts`, `src/per-cruces-screen.ts`). Los cruces siguen con barcos a motor, pesqueros y canales angostos (reglas 9, 14, 15, 18, 26 y 34), y las marcas de día y las señales acústicas van en tres lecciones con 23 preguntas (`src/per-marcas.ts`, `src/per-marcas-screen.ts`, `src/per-pito.ts`). También las cartas de navegación, en diez lecciones: símbolos, coordenadas, distancias, rumbos, situación por dos demoras, paso de aguja a verdadero, estima, enfilaciones, mareas y situación a bordo, con demoras verdaderas o de aguja (`src/carta.ts`, `src/magnetic.ts`, `src/carta-screen.ts`). La unidad 1 está completa, con trece láminas y un test de diez preguntas propias (`src/per-laminas.ts`, `src/per-test.ts`). Faltan el resto del RIPA (separación de tráfico, maniobra con niebla y las señales de peligro), el resto de la unidad 11 (situarse por distancia o por isóbata y el rumbo para pasar a una distancia de la costa), los fondos medidos fuera de San Simón, las boyas y la enfilación de Cabo Estai en la carta, los test de las demás unidades y la cuenta de usuario |
| 7c | Guiarse por las estrellas | Hecho: cinco lecciones bajo el cielo real, de la Polar a gobernar sin compás (`src/estrellas.ts`, `src/estrellas-screen.ts`) |
| 7d | Navegación nocturna | Hecho: seis lecciones de faros, boyas y luces de barcos, y una travesía de noche en el J/80 (`src/noche.ts`, `src/noche-screen.ts`, `src/noche-travesia.ts`). Las marcas de día y las señales acústicas están en el entrenamiento PER (7b). Fuera: las luces de los remolques |
| 8 | Repetición y barco fantasma del mejor intento (C12) | Hecho: repetición en todo el juego, fantasma en la regata (`src/logbook.ts`, `src/replay.ts`, `src/ghost.ts`) |
| 9 | Rivales que respetan preferencias y salida (V11, B14.0) | Hecho: amura, alcance y barlovento, con falta de 5 s |
| 10 | Vuelco y adrizado del catamarán | Hecho (`src/capsize.ts`, `src/rescue-view.ts`) |
| 11 | Izar, arriar y tomar rizos (B10.2) | Hecho en el J/80 y el Oceanis, en navegación libre (`src/reef.ts`, `src/reef-view.ts`) |
| 12 | Motor auxiliar, amarres y atraque (B07, B10.3) | Hecho: atraque con el Oceanis de costado por las dos bandas y de popa, en el pantalán de prácticas y en las cabezas de pantalán del Náutico de Vigo y del Monte Real de Baiona, y motor en navegación libre (`src/engine.ts`, `src/berth.ts`, `src/marina.ts`). En navegación libre se amarra en esas mismas plazas con el J/80 o el Oceanis, y la partida guarda el amarre (`src/harbour-stay.ts`). Faltan las defensas y esprines a mano y los demás puertos, que no tienen plaza reservada: el resto de pantalanes de Vigo y Baiona, Cangas, Aldán, la costa de Sanxenxo a Muros, Cap de Creus e Ibiza |
| 13 | Persona al agua y averías reparables (C13.1) | Hecho: práctica con el J/80 o el Oceanis (`src/overboard.ts`), timón y driza de mayor que se averían y se reparan (`src/faults.ts`). Vía de agua, fallo eléctrico y niebla súbita, al azar en navegación libre (`src/mishaps.ts`, `src/fog-bank.ts`). Sin hacer: que el barco se vea más hundido con agua dentro, sirena de niebla y luces propias que se apaguen |
| 13b | Lancha a motor escondida para recorrer las rías deprisa, «A Voadora» | Hecho (`src/launch.ts`, `src/launch-view.ts`, `src/launch-pad.ts`). Falta probarla en un teléfono real |
| 14 | Varios puntos de ruta en la carta (B05.3) | Hecho: hasta doce puntos, con aviso si un tramo cruza tierra o bajos (`src/route.ts`, `src/chart.ts`) |
| 15 | Noche, luces y luna (A01.3) | Hecho: luna y estrellas calculadas para una fecha, faros con su ritmo, ciudad y barcos encendidos, reflejos en el agua (`src/night-lights.ts`, `src/beacons.ts`, `src/stars.ts`). Se elige la hora entre amanecer, mediodía, tarde, puesta de sol y noche, y hay bruma, niebla cerrada y tormenta con lluvia y rayos (`src/sky-studies.ts`, `src/storm.ts`). La tormenta lleva rayos con forma y distancia, trueno con su retardo, rachas, sonido de lluvia y gotas en el agua. Falta encender faros y luces con niebla |
| 16 | Fondeo con cadena, borneo y garreo (B08) | Hecho en el J/80 y el Oceanis: arena, fango o roca, con cadena o con cabo, segunda ancla con cabo, fondeo por popa o con una ancla en cada punta, borneo con la corriente de marea, círculos de borneo en la carta, aviso de garreo y noche acelerada al ancla con role y refresco del viento; todo se guarda con la travesía (`src/anchor.ts`, `src/night-watch.ts`, `src/tidal-stream.ts`). Falta que la corriente se note también navegando y que siga la marea del tiempo real |
| 17 | Sombra de viento de islas y montes (B02.2) | Hecho en navegación libre, paseos y regata: abrigo, rachas a sotavento, viento encajonado y sombra en la carta (`src/lee.ts`). Brisa de mar y terral según la hora, en navegación libre (`src/thermal.ts`) |
| 18 | Mapas de Cap de Creus e Ibiza | Hecho: dos mapas aparte, con relieve, foto, costa, faros y 56 salidas (`src/world.ts`, `src/far-land.ts`, `src/far-coast.ts`). Ibiza tiene relieve de 2 m en toda su orilla; el de Creus va de Cerbère a las islas Medes, con detalle propio en los pueblos y los cabos. Gente en las playas de los dos (`src/beach-people.ts`). La Costa Brava, de las Medes a Palamós, va en un tercer mapa aparte, con once salidas (`src/brava.ts`). De Palamós a Blanes, en un cuarto, con trece (`src/brava-sur.ts`). El Maresme y Barcelona, en otros dos, con once y doce (`src/maresme.ts`, `src/barcelona.ts`, `src/litoral.ts`). Del Prat a Tarragona, en otros dos, con trece salidas cada uno (`src/garraf.ts`, `src/daurada.ts`). De La Pineda a Les Cases d'Alcanar, final de Cataluña, en otros dos, con quince y catorce (`src/dauradasur.ts`, `src/delta.ts`). Faltan regatas o paseos propios, los chiringuitos de Cala Salada, el relieve fino de Cala Montgó y medirlos en un iPhone |
| 19 | Costa de Vigo a Monte Louro | Hecho: Ons, ría de Pontevedra, ría de Arousa, Corrubedo y ría de Muros y Noia en la misma carta, con 22 salidas, puertos, bateas y faros (`src/sheets.ts`, `src/norte/`). Los barcos amarrados ya son modelos reales (`src/moored-fleet.ts`). Los catamaranes de la Savina usan un modelo real. El ferri de Cangas sigue siendo el propio, más parecido al de la línea, por decisión del propietario. Faltan fondos finos fuera de O Salnés, la noche en el norte y medirlo en un iPhone |

## Bajo Rande y el frente de la ría

- **En la 0.45**. [Salida a vela desde la rueda](JUGAR.md#bajo-rande-desde-la-rueda), estructura, luz, reflejo de las pilas, vehículos y eco del tablero. [Salgueirón](revisiones/cangas-salgueiron/cantil/), [Coto Wagner](revisiones/rande-cargadero/), [Monterreal](revisiones/baiona-muralla/) y carga de las fachadas. [Medidas y fotografías](VISUAL_QA.md).
- **En la 0.47**. [Cuatro defensas y balizas](revisiones/rande-cimentacion/balizas/), [farolas](revisiones/rande-vehiculos/calzada/), [sombra y reflejo del pilono](revisiones/rande-cimentacion/reflejo/), [oído al inclinar la cabeza](revisiones/rande-audio/ab/), [talud de Salgueirón](revisiones/cangas-salgueiron/talud/) y [dos vistas del Láser](revisiones/laser-camaras/). [Las siete cartas en una sola travesía](revisiones/rande-integracion/mapas/siete/).
- **En la 0.48**. [Cargadero del Alemán](revisiones/rande-aleman/), [torre y luces de Cabo Home](revisiones/cabo-home/), [volante, limitador y consola de A Voadora](revisiones/voadora-patron/) y [copas vistas desde el aire](revisiones/rande-aleman/#las-copas-desde-el-aire).
- **Siguiente contraste**. Ajustar las sombras de los accesos de Rande y comprobar cómo vuelve el oleaje al chocar contra la piedra. Probar A Voadora con dos dedos en el iPad y el iPhone, y medir allí respuesta táctil y fluidez.
- **Versiones de estudio**. [Postura desde la rueda del Oceanis](https://github.com/victor-cordoba/rias-sailing/tree/codex/bajo-rande/docs/revisiones/rande-manos) y [cámara de cine](https://github.com/victor-cordoba/rias-sailing/tree/codex/bajo-rande/docs/revisiones/rande-cine), en `codex/bajo-rande`. Esperan revisión de diseño y pruebas de integración. [Turnos de trabajo](AGENT_COORDINATION.md).

## Lo llevan otros hilos

- **Costa**: Canido, Monteferro, Coruxo, Baiona y Panxón, fachadas de Vigo y Cangas, San Simón, Rande de noche y Aldán (A00).
- **Mar**: espuma, rompientes, estelas y reflejos (A01.1 y A01.2, V02, V03 y V19).
- **Personas y barcos**: Pirata Fracasado, herrajes y proporciones (B03.1, V04 y V05).
- **Fariña Express**: persecución, bocadillos y sonido (C13.3, V12 y V13).
- **Pantalla de inicio** (V31) y **selector de tripulantes**.

## Necesita a León

- Abrir `?medir` en el iPhone y el iPad y compartir el resultado. Tarda algo más de dos minutos.
- Probar **Tiempo real de la ría** (Ajustes > Tiempo) y dar el visto bueno. Viento, cielo y marea salen de la previsión de MeteoSIX; la clave vive solo en el servidor ([guía](../servidor/README.md)). El parte ya es distinto en once zonas, de Vigo a Muros. Falta el periodo real de la ola.
- Licencia del proyecto. GitHub enseña MIT porque lee la de Three.js.

## Base

- Dividir `main.ts` por responsabilidades, una parte cada vez.
- `AGENTS.md` ya tiene solo las reglas vigentes. Las de cada zona están en [CONTRATOS](CONTRATOS.md) y la historia, en el [archivo](archivo/INSTRUCCIONES-2026-12-23.md).

## Fuera por ahora

Multijugador, mundo persistente, astillero, VHF, navegación astronómica más allá del firmamento y las lecciones de estrellas, y más barcos (C14 a C16, B03.4, B05.4 y B09.2). Las orcas de C13.2 ya salen, mansas o a por el timón; de ese punto quedan las gaviotas, los bancos de peces, la fauna submarina y la bioluminiscencia. El plan inicial los dejaba para después y ninguno tiene la base que necesita.

## Hecho desde el plan inicial

Viradas de los cuatro barcos en las dos amuras, curvas de velocidad, abatimiento de J/80 y Oceanis, regata con ceñida, color del mar en la gráfica, guardado de la navegación libre, minutos de Actions, tripulación y costa nuevas. El detalle está en los [cambios](../CHANGELOG.md).
