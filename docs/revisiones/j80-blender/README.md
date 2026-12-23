# Los cuatro barcos desde cubierta

23 de diciembre de 2026 · [Escenas editables y vistas 3D](../../../art/flota/) · [Materiales y licencias](../../../ASSETS.md) · [Pantalla de inicio](inicio.png) · [J/80 con los mandos en tableta simulada](tableta.png)

[![J/80 y Láser arriba, Cat 16 y Oceanis abajo](cubiertas.jpg)](cubiertas.jpg)

[Revisión posterior de las siete velas, sus catavientos y la línea de agua](../../pruebas/flota-velas/).

## Qué cambia de cerca

[Comparación a la misma distancia y con la misma luz](comparacion.jpg). En cada fila, la primera versión de esta rama queda a la izquierda y el último acabado a la derecha. Son capturas del código de los barcos en Chromium con WebGPU. La luz de estudio permite distinguir las superficies sin el vaivén del mar ni la sombra del patrón. Las [instrucciones para repetirlas](../../../art/flota/#acabados-y-sombras-de-las-cuatro-cubiertas) incluyen también WebGL 2.

| Barco | Detalle en el que fijarse |
| --- | --- |
| [J/80 · Percebe Salvaje](../../../art/j80/) | La escota da tres vueltas en el winche de babor. Las bolsas de drizas llevan un borde doblado, tiras de refuerzo y ojales. El cierre de la entrada destaca contra el metacrilato oscuro. |
| [Láser · Fariña](ilca.md) | La escota naranja se recoge en vueltas curvas sobre el fondo de la bañera. El extremo del tramo móvil llega hasta la aduja en ambas amuras. Se distinguen el antideslizante, la cincha y el borde del molde. |
| [Cat 16](cat16.md) | Las cinchas y los ollados dejan sombra sobre el trampolín. Los hilos se cruzan cada 5,2 mm y dejan pequeños huecos que se suavizan al alejar la cámara. |
| [Oceanis 34.1 · El Kraken](oceanis.md) | Las 57 tablas de la bañera, los asientos y la mesa tienen distinta veta. La textura procede de una muestra de roble adaptada al color de la tarima. La rueda negra tiene tres radios bifurcados. |

Las piezas grandes reciben un bisel de hasta seis milímetros y los tubos largos del aparejo pasan de doce a veinticuatro lados. La luz recorre los cantos sin sumar una llamada de dibujo por pieza. Se conserva la geometría ligera de las lanchas, el tráfico y los edificios. El brillo de la resina depende de la altura sobre el agua y de los roces. Las cuatro sombras de contacto se calculan en Blender sobre cada cubierta a partir de su geometría. El cliente carga los mapas WebP locales.

## Estudio de Blender

[![Los cuatro cascos, con la quilla, la orza o los dos patines a la vista](flota.jpg)](flota.jpg)

Estas vistas están hechas en Blender con Cycles a partir de los cuatro archivos editables. Con el barco vacío, los cabos sueltos de Fariña y el Cat 16 descansan sobre el suelo y la red. El exportador registra esa postura. Con tripulación vuelven a seguir los guantes. Los USDZ mantienen la geometría en una pose fija y simplifican los materiales.

## La primera pasada en la ría

Estos encuadres con WebGL 2 corresponden a la revisión de proporciones y nombres, previa a los últimos detalles de las cubiertas.

| [Percebe Salvaje](estribor.jpg) | [Fariña](ilca.md) |
| --- | --- |
| [![J/80 de tres cuartos](j80.jpg)](j80.jpg) | [![Láser por babor](ilca.jpg)](ilca.jpg) |
| [Cat 16](cat16.md) | [El Kraken](oceanis.md) |
| [![Cat 16 por babor](cat16.jpg)](cat16.jpg) | [![Oceanis por babor](oceanis.jpg)](oceanis.jpg) |

En el J/80 la [mayor y el foque](../../../src/sail-membrane.ts) se deforman con la presión del viento aparente y la tensión estimada. La solución es cuasiestática y conserva la polar de navegación. El [reflejo del costado](../../../src/hull-reflection.ts) se calcula en el sistema de coordenadas del casco y sigue la escora. [Detalle de escotas y winche](winche.jpg).

En la compilación final de la rama, [el gobierno del ILCA](ilca-mando.png) y [el del Cat 16](cat16-mando.png) se probaron en la misma salida, en pausa y cambiando de barco desde el selector.

## De las fotos al modelo del J/80

Se ha contrastado el barco con la [ficha de J/Boats](https://jboats.com/j80-tech-specs), la [vista lateral](https://jboats.com/images/slides/j80/J80_lightairreaching.jpg), la [vista de proa en ceñida](https://jboats.com/images/slides/j80/J80_upwindbow.jpg) y la [planta de cubierta](https://jboats.com/images/slides/j80/700x350/J80-Plan-700.png). De ahí vienen la cubierta blanca, la franja fina sobre la línea de flotación, la altura de la bañera y la relación entre la entrada a la cabina, las brazolas y los winches. La tarima con catorce tablas, el dorsal 80 y la rotulación son personalizados. Las dimensiones son aproximadas. El aparejo y los apéndices conservan las simplificaciones del simulador.

Se consultaron la ficha y las vistas públicas del [J-80 de BoatUS Foundation](https://sketchfab.com/3d-models/j-80-sailboat-681513987f464be48add6cb69580f9c5) para entender la bañera. Se revisó asimismo [una maqueta para impresión](https://github.com/lindsaymcrory/j80_Model/tree/7953ba5ef6e388606f2379bceb2577b2e40791c0). El proyecto conserva sus propias mallas y texturas. Las fotografías de referencia y los dos modelos ajenos quedan fuera del juego y de los archivos de trabajo.

[![Primera prueba en el estudio de Blender con el perfil de las Cíes](estudio.jpg)](estudio.jpg)

## Rótulos y horizonte

La primera fila usa Trade Winds, la segunda Kaushan Script y la tercera New Rocker. Los nombres se leen por las dos bandas y conservan la eñe. El Cat 16 sigue sin nombre.

[![Prueba de ambas bandas de Percebe Salvaje, Fariña y El Kraken](rotulos.jpg)](rotulos.jpg)

Los tres foques, la insignia y los iconos de inicio comparten el [perfil visto desde la playa de Samil](../../opciones-logos/). La proyección se calculó con la malla de 8 m de las islas y se contrastó con tres fotografías. Para hacerla legible en el botón de 44 píxeles se suavizó y se multiplicó la altura por 1,8. Las cumbres quedan por debajo del 5 % del ancho total. El terreno del simulador conserva las alturas originales.

[![Perfil anterior, perfil de Samil e icono de inicio](insignia.png)](insignia.png)

[![El perfil de las islas impreso en el tejido del foque](foque.jpg)](foque.jpg)

## Vigo y Cangas desde el agua

La columna izquierda parte de `49de130`. La derecha muestra las ventanas, persianas, tejas, defensas, apoyos y escollera de esta rama. Arriba están las Avenidas de Vigo, en el centro la lonja y abajo el paseo de Cangas. Son aproximaciones visuales a la primera línea de costa, con emplazamientos estimados a partir de las ortofotos. Faltan fotografías a nivel de mar para contrastar cada alzado.

[![Frentes de las Avenidas, lonja y paseo de Cangas](costa.jpg)](costa.jpg)
