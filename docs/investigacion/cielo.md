# Fuentes del cielo

Revisión del 31 de diciembre de 2026. Posiciones, brillo y textos del firmamento y de «Guiarse por las estrellas».

| Qué | Cómo se hace | Fuente |
| --- | --- | --- |
| Brillo de los planetas | Fórmulas del Almanaque, con los anillos de Saturno. A menos de 0,02 magnitudes de JPL Horizons en las seis fechas de la prueba; Marte, a menos de 0,1 | [Mallama y Hilton 2018](https://arxiv.org/abs/1808.01973), [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/) |
| Color de los planetas | Índice B-V de la tabla 3 | [Mallama, Krobusek y Pavlov 2017](https://arxiv.org/abs/1609.05048) |
| Color de las estrellas | Del índice B-V del catálogo a temperatura, y de ahí al color de un cuerpo que brilla por calor | Ballesteros 2012; Kim y otros 2002 |
| Estrellas bajas | Masa de aire de Rozenberg: 1 en lo alto, 40 en el horizonte. 0,25 magnitudes por masa de aire en verde. Los valores de rojo (0,20) y azul (0,40) son una estimación propia para el nivel del mar | [Schaefer 2013](https://arxiv.org/abs/1303.1833), apéndice de extinción |
| Horario de Kochab | Gira al revés que las agujas del reloj, 15° por hora | [Sky & Telescope](https://skyandtelescope.org/observing/meet-kochab-guardian-pole/) |
| Brillo de Navi | Variable, entre 1,6 y 3,0: unas veces gana a Schedar y otras no | [AAVSO](https://aavso.org/node/74124) |
| Alcor y Mizar | A 12 minutos de arco; se distinguen con una vista normal | [Survey of Ophthalmology 2008](https://pubmed.ncbi.nlm.nih.gov/18929764/) |
| Mareas vivas | Llegan un día o dos después de la luna llena o nueva | [Divulgameteo](https://www.divulgameteo.es/uploads/Las-mareas.pdf), [Vigoé, con un oceanógrafo de la Universidade de Vigo](https://vigoe.es/vigo/local/vigo-asiste-a-otro-fenomeno-singular-mareas-vivas-historicas) |

Alturas mínimas, horas bajo el horizonte y distancias entre estrellas se calculan con `src/firmament.ts` y se comprueban en `tests/firmament-tour.test.mjs`.

Simplificaciones que quedan: el cielo se dibuja sin la refracción, que en el horizonte sube los astros medio grado (las fichas sí la suman); la Luna se ve casi al doble de su tamaño; Mira y las demás variables brillan siempre igual.
