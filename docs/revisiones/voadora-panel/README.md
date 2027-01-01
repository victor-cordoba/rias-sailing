# A Voadora · El cuadro del patrón

[![El Capitán ve 22 kn, 40 km/h, tope de 70 kn y rumbo 285° sobre las manos y la rueda](ojos.webp)](ojos.webp)

Al mirar por encima del volante se leen los nudos en grande, los kilómetros por hora debajo, el tope elegido en ámbar y el rumbo de la proa. Para cambiar de tope se sigue usando **Limitador** junto a la palanca. Las teclas de la consola forman parte de la maqueta y no aceptan pulsaciones.

| Antes · pantalla vacía | Ahora · luz de última hora |
| --- | --- |
| [![Hueco vacío y doce cubos por detrás del volante](antes.webp)](antes.webp) | [![Mismos ojos y misma lectura con poca luz](ocaso.webp)](ocaso.webp) |

## Qué se tomó de los barcos reales

| Consola abierta de la Antti | Puesto de la Defender 25400 |
| --- | --- |
| [![Cristal bajo el borde superior, bisel oscuro y mandos protegidos](antti.jpg)](antti.jpg) | [![Las pantallas quedan por encima de la rueda y los instrumentos bajo sus viseras](defender.jpg)](defender.jpg) |

- [Dashboard of SAR boat Antti](https://commons.wikimedia.org/?curid=174067863), Antti Leppänen, Helsinki, 28 de agosto de 2025. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Sirvió para revisar el reflejo del cristal, el acero en los cantos y la sombra de los salientes.
- [USCG RB-S 25400 view of bow](https://commons.wikimedia.org/?curid=1545403), LCDR Rich Condit, USCG Visual Imagery, Port Orchard, 19 de septiembre de 2003. Obra oficial de la Guardia Costera de EE. UU. en [dominio público en ese país](https://www.law.cornell.edu/uscode/text/17/105). Sirvió para contrastar qué tapa el aro y dónde se leen mejor las cifras.

Se incluyen las miniaturas de 960 píxeles de Wikimedia Commons, sin retoques. Son dos embarcaciones distintas de A Voadora. El [catálogo de instrumentos marinos, p. 18](https://www.furunousa.com/-/media/sites/furuno/document_library/documents/brochures/brochures/navnet_tzt3_brochure-final-lr.pdf#page=19) da una referencia de escala para un bisel enrasado de 7 mm. El diseño del visor es propio y sus cotas proceden del modelo del juego.

## Encaje y luz

[![A la izquierda el puesto anterior y a la derecha el nuevo, arriba en arcilla y abajo con materiales](consola.webp)](consola.webp)

El casco procede de [Zodiac](https://sketchfab.com/3d-models/zodiac-c95fc3bf29e947bfb9f12a8d68066ccc), de DenisGLabrecque, copia de Objaverse con [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). La [adaptación de la semirrígida](../../../ASSETS.md) lleva cuatro fuerabordas. En la copia de A Voadora, los doce cubos negros de 79 mm dejan paso a cuatro pulsadores con cerco de acero y ocho balancines con guardas y estrías. El soporte del volante, la consola y el GLB de Fariña Express conservan sus posiciones y materiales.

[![Bordes redondeados, cepillado de las placas y estrías de los balancines](placa.webp)](placa.webp)

La visera aloja una abertura de 205 × 128 mm. El área de lectura ocupa 186 × 108 mm y sobresale 6,15 mm de la cara del fondo. La sombra de la visera y el reflejo del cristal responden a la luz. El brillo de los caracteres disminuye al caer la iluminación del cielo.

[![Misma lectura de día y con el cielo al 6 % de su nivel diurno, WebGL 2 arriba y WebGPU abajo](luminosidad.webp)](luminosidad.webp)

## Datos comprobados

[![Paseo, A fondo y Volando en ese orden, WebGL 2 arriba y WebGPU abajo](lectura.webp)](lectura.webp)

| Marcha | Nudos | km/h | Tope | Rumbo |
| --- | ---: | ---: | ---: | ---: |
| Paseo | 12 | 23 | 30 kn | 007° |
| A fondo | 65 | 120 | 70 kn | 285° |
| Volando | 383 | 709 | ∞ | 000° |

La velocidad se redondea para cada unidad por separado, como en el mando de la lancha. Al pasar de 12,2 a 12,1 kn, el visor mantiene 12 kn y pasa de 23 a 22 km/h. Al cruzar 359,5° se lee 000°. El [guion de captura](../../../scripts/qa/voadora-panel.mjs) coteja los glifos seleccionados con el texto del mando y con el rumbo del cuadro de navegación. El modo Volando usa velocidades ficticias del juego.

La [prueba de geometría](../../../tests/launch-panel.test.mjs) lanza rayos contra la fibra en los doce centros. Los pulsadores sobresalen entre 14 y 23 mm. Con seis patrones, cinco posiciones de volante y dos velocidades de animación, queda un mínimo de 52,88 mm entre los vértices de los dedos comprobados y el plano paralelo al teclado que contiene la parte más saliente de los instrumentos. Se conserva el [agarre de la rueda](../voadora-volante/).

## Coste y repetición

Rama `codex/voadora-gobierno`, 1 de enero de 2027. Antes en [77ae76b8](https://github.com/victor-cordoba/rias-sailing/commit/77ae76b8) y [panel en 1208f070](https://github.com/victor-cordoba/rias-sailing/commit/1208f070).

- Una malla de 4630 triángulos sustituye 144. Los perfiles comparten vértices y omiten la cara contra la fibra. En la primera pasada eran 7622 triángulos. El plano general con sombra pasa de 106 153 a 115 125 triángulos procesados en WebGL 2 y de 40 a 42 llamadas, una de color y otra de sombra adicionales. WebGPU dio también 115 125 triángulos y 42 llamadas.
- El panel se monta al vestir la lancha. El atlas de 512 × 512 píxeles guarda en el mismo recurso las cifras y el grano. Solo al cambiar una lectura se marcan 80 valores de coordenadas de textura, 320 bytes. La luz varía sin redibujar el atlas.
- El estudio nivela el casco y fija el encuadre en 1194 × 834. Para la vista desde el patrón se parte de la cabeza y se suman 85 mm hacia arriba y 165 mm hacia proa. Con el Capitán a 21,6 kn, el ojo queda en (−0,361, 2,000, 1,568) m. Mira hacia (−0,16, 1,57, 1,07) con 59° verticales. La vista de detalle parte de (−0,274, 1,900, 1,370) y usa 26°. Son posiciones de inspección y se conservan las cámaras jugables.

Con Node 24 y Chromium desde la raíz, usar carpetas de salida nuevas. Para el antes, `BASE_ANTERIOR` apunta a otra copia de la rama en `77ae76b8` con sus dependencias instaladas.

```sh
MEDIR_PANEL=1 node --test tests/launch-panel.test.mjs
node --test --test-concurrency=1 tests/launch*.test.mjs tests/express*.test.mjs tests/crew-fingers.test.mjs tests/crew-reach.test.mjs tests/engine-lever.test.mjs
node scripts/qa/voadora-panel.mjs salida/webgl
WEBGPU=1 node scripts/qa/voadora-panel.mjs salida/webgpu
ANTES=1 ROOT="$BASE_ANTERIOR" node scripts/qa/voadora-panel.mjs salida/antes arcilla consola ojos placa fondo
```

Pasaron TypeScript y las 98 pruebas de lancha, Express, dedos, alcance y palanca. Se inspeccionaron capturas de Chromium por software con WebGL 2 y WebGPU. El ambiente reducido usa un cielo al 6 % y dos luces direccionales atenuadas. Queda comprobar la lectura en navegación con reflejos del cielo real del juego y medir el rendimiento en Safari sobre hardware físico.
