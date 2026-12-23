# Fariña · ILCA 7

Revisión del 23 de diciembre de 2026. Se conserva la geometría propia del [Láser del juego](../../../src/dinghy.ts). El cambio más visible desde popa es la bañera blanca, estrecha a proa, con la cincha negra suspendida entre el anclaje delantero y la goma naranja de popa.

## Qué muestran los barcos reales

| Referencia | Observación y aplicación al modelo |
| --- | --- |
| [Performance Sailcraft Australia, ILCA 226 usado](https://psasailing.com.au/products/used-psa-ilca-226-boat-package) | Las cuatro fotografías muestran una cubierta clara y despejada, el ribete brillante alrededor de la bañera, los asideros negros interiores y la cincha ancha. Se amplió el antideslizante gris perla y se eliminaron las dos tapas circulares de popa y los listones transversales del fondo. La cincha tiene cantos acolchados, pespuntes y un tensor doble. |
| [PSA, casco con herrajes](https://psasailing.com.au/products/ilca-hull-only) y [aparejo ILCA 7 Race](https://psasailing.com.au/products/ilca-7-race-1) | El perfil muestra la pestaña blanca del molde y una fina sombra bajo la regala. El juego lleva gelcoat claro, un rompeolas moldeado que pierde altura hacia ambas bandas, mordazas con guías de alambre, pasacabos de proa y popa y la mordaza del carro delante de la caña. |
| [Trofeo Princesa Sofía, Pedro Martínez / Sailing Energy](https://github.com/morgan3d/sailing/blob/f08b1501e1c22047690da6755db33e38b310a6fa/beginner/laser.jpg) y [flota en ceñida](https://github.com/morgan3d/sailing/blob/f08b1501e1c22047690da6755db33e38b310a6fa/racing/laser-teaser.jpg) | En navegación se distinguen el costado claro, los cabos de color sobre el blanco y la postura del timonel en la banda. Se mantuvieron las posiciones de los pies y las manos del [estudio de maniobra](../ilca-hiking/). |

Fotografías consultadas fuera del repositorio. Los derechos corresponden a sus titulares. El [aviso del manual de vela](https://github.com/morgan3d/sailing/blob/f08b1501e1c22047690da6755db33e38b310a6fa/LICENSE.txt#L2) excluye las fotografías ajenas. Ninguna de ellas se distribuye ni se convierte en textura.

## Comparación de modelos 3D

El [ILCA7.fbx de olli tuunanen](https://github.com/ollisg/Unity-Sailing-Physics-Simulation/blob/636d34072d7493977d569265b7871d2af5215716/Assets/Graphics/Models/ILCA7.fbx) ya figura en el repositorio bajo [licencia MIT](../../../assets/ilca7/LICENSE.txt), © 2026 olli tuunanen. Deben conservarse el aviso y la licencia en las copias que incluyan el modelo o partes sustanciales. Se abrió la copia FBX 7400 sin animación en Blender 4.3.2, con la escala de escena en 1. Las medidas se tomaron sobre los extremos de los vértices transformados a coordenadas de escena.

| Pieza | FBX | Modelo navegable |
| --- | --- | --- |
| Casco | Hull1, 6.477 vértices, 4,3368 × 1,4475 m | 4,23 × 1,37 m, con las mismas secciones que usan el agua y las colisiones |
| Botavara | 2,7404 m de extensión longitudinal | Extremo a 2,72 m del eje del palo |
| Orza | Cube, extensión vertical de 0,7976 m | Recorrido de 0,44 m, punta a −0,787 m con la orza abajo |
| Mayor | Sail, 139 vértices | Paño propio gobernado por la escota |

La diferencia de escala del casco cambia según el eje. Sustituirlo directamente desplazaría la regala visible respecto al recorte del agua y exigiría revisar los pivotes y el apoyo del regatista. Se usa como referencia de proporciones y sigue fuera del juego. Las cifras son medidas de las mallas, sin certificación de clase.

Se compararon también las fichas y miniaturas del [casco](https://sketchfab.com/3d-models/fd242e67a8ca4382a9fed2237ddf732c) y la [vela](https://sketchfab.com/3d-models/2370ced9721b4419ba566bfbe776ea40) de LoriYeung en Sketchfab, licencia CC Attribution según las fichas. El casco de 218 caras muestra la bañera esquemática, sin los herrajes que se distinguen en las fotos de PSA. La vista de la vela de 174 caras es de canto. No se incorporaron mallas ni miniaturas.

## Comprobación

La [prueba del acabado](../../../tests/ilca-finish.test.mjs) lanza rayos sobre ambas bandas, las cuadernas, el rompeolas y los apoyos de la bañera. Comprueba también la separación del elástico de la orza en tres alturas. El conjunto construido por `buildDinghy` suma 34.658 triángulos en 12 mallas con la escota en 90 tramos curvos, contando las instancias de los cabos y dejando fuera el paño y el timonel. El [ensayo de las dos amuras](../../../tests/boat-surfaces.test.mjs) comprueba la altura de la aduja y el empalme con el cabo móvil. Es una cuenta geométrica, sin medición de fotogramas en iPad.
