# Reflejos del casco y del cielo

Comparación técnica en CPU de la proyección de la reflexión de Cine. Se fija el mismo rizado en cada pareja y se varía solo el cálculo del reflejo. A la izquierda se limitaba el desplazamiento en cada eje, sin filtrar la imagen reflejada. A la derecha se limita el radio de forma continua, se filtra la imagen según el tamaño del detalle y se recupera parte del cielo si el rayo sale de la pantalla.

| Antes | Ajuste de la rama |
| --- | --- |
| ![J/80 antes](j80-antes.png) | ![J/80 después](j80.png) |
| ![Oceanis antes](oceanis-antes.png) | ![Oceanis después](oceanis.png) |
| ![ILCA antes](ilca-antes.png) | ![ILCA después](ilca.png) |
| ![Costado del crucero antes](cubierta-antes.png) | ![Costado del crucero después](cubierta.png) |

## Qué se ha comprobado

Las rayas oscuras junto al casco se suavizan y el reflejo del paño del ILCA permanece visible. La primera corrección oscurecía demasiado el agua rasante. Se repitió el cálculo con dispersión angular aproximada y una contribución de luz del cielo en los límites de la proyección.

Vistas sobre las geometrías de Three r180 tras 668 pasos de 1/60 s con el viento inicial desde 015° y 12 kn. Encuadres de casco de 656 × 366, órbita y elevación de 90° y 0° en el J/80, 109° y 5° en el crucero, 88° y 0° en el ILCA. Vista de cubierta a 38° y −22°, 384 × 548. Reflexión auxiliar al 38 % por eje. En el juego se mantienen los materiales propios de cada modelo.

Estas imágenes aíslan el modelo de la reflexión, con cielo liso, aproximación de la iluminación y del filtrado y sin costa ni espuma. No equivalen al resultado final en GPU. Para comparar en navegador, repetir la serie de Cine y Equilibrada, observar el horizonte en bruma y al atardecer y probar el desplazamiento de cámara por ambos bordes. [Capturas de referencia en navegador](../0.10.0/).
