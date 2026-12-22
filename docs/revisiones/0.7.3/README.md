# Lonja de Cangas y cantil del Lago

[Capturas de fbbc82d](https://github.com/victor-cordoba/rias-sailing/actions/runs/50962028175) · Chrome, WebGL 2 por software · [última comprobación de la PR](https://github.com/victor-cordoba/rias-sailing/pull/22/checks)

## Desde la escala de Cangas a 261°

| Antes | Frente de carga y defensas |
| --- | --- |
| ![Antes](../0.7.2/lonja.jpg) | ![Lonja](lonja.jpg) |

Las puertas y los apoyos bajo la marquesina dan escala a la nave. Falta validar dimensiones y acabado de fachada desde el mar.

## Cantil occidental a 074° y 3×

| Antes | Primera prueba del granito |
| --- | --- |
| ![Matas aisladas](../0.6.0/cantil.jpg) | ![Prueba con trama excesiva](prueba-granito.jpg) |

La [foto real](../../img/rodas.webp) muestra desde el norte la roca en pendiente y el manto vegetal en la parte superior. En la prueba de la derecha se recupera la pared, pero los bloques verticales parecen añadidos y aparece una cuadrícula. Esta imagen documenta el defecto. La revisión siguiente orienta los bloques según la pendiente y usa juntas irregulares. Para comprobarla abrir **capturas-islas** en la última prueba de mar, imágenes `cantil-lago` y `cantil-alta`. Contrastar también `faro-oeste` en **capturas-tableta**.

En la textura de prueba, las dos familias de grietas periódicas dieron amplitudes 0,0814 y 0,0508 sobre una rejilla de 96 × 96. La revisión obtiene 0,0045 y 0,0046 en esas frecuencias. El ensayo en [cies.test.mjs](../../../tests/cies.test.mjs) detecta la reaparición de ese patrón concreto. El contraste contra fotografía sigue siendo visual.

## Segunda pasada · [4215426](https://github.com/victor-cordoba/rias-sailing/actions/runs/50964073230)

| Oeste del Lago, 074° | Faro de Cíes, 058° |
| --- | --- |
| ![Cantil con juntas sin cuadrícula](cantil-juntas.jpg) | ![Pared oeste del faro](faro-juntas.jpg) |

Las miniaturas de tableta conservan la revisión sin la retícula inicial. Aún destacan piedras claras aisladas. En la [referencia fotográfica](../../img/rodas.webp), tomada desde más arriba y hacia el sur, destacan las grietas largas, el brezal en la coronación y el blanco irregular al pie del granito. No se dispone de esa misma vista a nivel del mar.

## Carga de dibujo a 074°

Comparación de [4215426](https://github.com/victor-cordoba/rias-sailing/actions/runs/50964073230) con [3bfd8ca](https://github.com/victor-cordoba/rias-sailing/actions/runs/50969639693/job/157351608351). Las dos revisiones usan el mismo material y 28 texturas en este encuadre. Cifras del render de Chrome, con triángulos redondeados a millares.

| Pantalla y entrega | Miles de triángulos | Llamadas de dibujo |
| --- | --- | --- |
| 1194 × 834, Vite | 1082 → 564 | 89 → 64 |
| 874 × 402, dist | 1088 → 570 | 93 → 68 |
| 1440 × 900, dist | 1083 → 565 | 90 → 65 |

Los grupos portuarios ocultos se conservan en la carta y en la física. El ahorro depende de la posición del ojo, la marea, la forma del terreno y la orientación. Las cifras no miden FPS ni representan todos los puntos de la travesía.
