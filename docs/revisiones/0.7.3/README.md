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
