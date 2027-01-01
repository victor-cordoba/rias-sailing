# La mano, el aro y la palanca

[![Virada a estribor desde Patrón. La mano izquierda sube con el volante y la derecha baja. Sobre la palanca, a la derecha, se lee Limitador 30 kn.](a-bordo.jpg)](a-bordo.jpg)

En **A Voadora**, el volante queda delante del patrón. Para cambiar el tope con la otra mano en la rueda, toca **Limitador** sobre la palanca y elige **Paseo**, **A fondo** o **Volando**. En la captura del simulador el tope es de 30 nudos y la lancha acaba de alcanzar los 9. La palanca permanece en la posición que le has dado.

## Dónde poner el botón

| Palanca real | Detalle de la pantalla táctil de A Voadora |
| --- | --- |
| [![Empuñadura de una palanca marina con el pulsador y el balancín UP y DN](palanca-1024.jpg)](https://www.flickr.com/photos/26344495@N05/52307457496/) | [![El volante queda libre al abrir los tres topes justo encima de la palanca](tope.jpg)](tope.jpg) |

*Foto [Throttle control lever for motorboats](https://www.flickr.com/photos/26344495@N05/52307457496/), Ivan Radic, 9 de abril de 2022, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/). Imagen completa de Flickr. A la derecha, recorte del segundo 1,50 de la segunda prueba.*

El pulgar alcanza el balancín UP/DN de la palanca real sin cambiar de empuñadura. En la pantalla, el botón queda sobre el carril para no cruzar los dedos al gobernar. Un toque abre la lista, otro elige el tope y la cierra. Para mantener el límite actual, toca fuera. El selector de velocidad es propio del simulador.

## Dos puestos de gobierno reales

| Qué oculta la rueda | Qué se alcanza desde el aro |
| --- | --- |
| [![El acero refleja el cielo y una mano tapa el extremo de la palanca](manos-960.jpg)](https://commons.wikimedia.org/?curid=29826442) | [![Volante negro ante el panel y cuatro palancas en una consola a estribor](palancas-960.jpg)](https://commons.wikimedia.org/?curid=94399609) |
| [*At the helm. Lake James, May 2010*](https://commons.wikimedia.org/?curid=29826442). Lily Dancy-Jones, U.S. Fish and Wildlife Service Southeast Region, 25 de mayo de 2010. [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/). | [*Performance 91, Interboot 2020*](https://commons.wikimedia.org/?curid=94399609). Matti Blume (MB-one), Friedrichshafen, septiembre de 2020. [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). |

Fotografías completas a tamaño reducido por Wikimedia Commons. [Procedencia y licencias](../../../../ASSETS.md#el-volante-y-la-palanca-de-a-voadora).

En el lago James se ve una mano por detrás de un radio. La franja clara del acero cambia de anchura al curvarse el tubo. La otra mano queda cortada por el encuadre y no se ven sus yemas. En la Performance 91 se aprecia un balancín en la empuñadura, al alcance del pulgar. Su función no se deduce de la imagen.

## Por dentro del volante

En el segundo 6,50 del [plano de la virada](../virada.mp4) se veía luz entre un índice y la goma. Para distinguir el contacto usamos dos cámaras de inspección a la altura del buje. Ambas miran hacia el reverso del aro. En las imágenes, el borde negro cosido está **encima** de los dedos. La consola está detrás. Las dos columnas centrales emplean exactamente la misma postura del [registro original](../giro.json), muestra 156. La foto de apertura procede de una segunda navegación.

| Índice | WebGL 2 antes | WebGL 2 después | WebGPU después |
| --- | --- | --- | --- |
| Izquierdo | [![Índice alejado del borde](izq-antes.jpg)](izq-antes.jpg) | [![La falange gira hacia la goma](izq-gl.jpg)](izq-gl.jpg) | [![Comprobación en WebGPU](izq-gpu.jpg)](izq-gpu.jpg) |
| Derecho | [![Posición inicial de la mano derecha](der-antes.jpg)](der-antes.jpg) | [![La muñeca acompaña el giro](der-gl.jpg)](der-gl.jpg) | [![Comprobación en WebGPU](der-gpu.jpg)](der-gpu.jpg) |

La imagen puede ocultar un hueco. La [prueba geométrica](../../../../scripts/qa/voadora-apoyo.mjs) calcula la distancia de los vértices de cada yema a los triángulos de goma, después de aplicar el giro del esqueleto. La [corrección](https://github.com/victor-cordoba/rias-sailing/commit/29bb2f42) reparte el cierre de los índices según el giro del volante.

| Muestra del Capitán | Antes | Después |
| --- | ---: | ---: |
| Segundo 6,50, izquierda | 4,54 mm | 0,01 mm |
| Segundo 6,50, derecha | 1,58 mm | 1,08 mm |
| Mayor separación en los 216 fotogramas | 4,56 mm | 1,09 mm |
| Yemas a menos de 1 mm en 432 mediciones | 0 | 387 |

La mayor penetración medida en un índice fue de 0,038 mm. El cálculo aproxima el contacto con una malla rígida. La tabla recoge solo los índices del Capitán.

[![El Capitán a tope de giro visto desde arriba en el banco de pruebas](giro-gpu.jpg)](giro-gpu.jpg)

## Qué se ve por debajo del aro

| Antes, en `af67d252` | Con el giro repartido entre las falanges, en `a1e18f72` |
| --- | --- |
| [![El meñique izquierdo queda hacia abajo](antes-menique-izq.jpg)](antes-menique-izq.jpg) | [![La punta se recoge hacia el volante](despues-menique-izq.jpg)](despues-menique-izq.jpg) |
| [![Dedos de la mano derecha vistos desde el cubo](antes-menique-der.jpg)](antes-menique-der.jpg) | [![La mano derecha se cierra un poco más](despues-menique-der.jpg)](despues-menique-der.jpg) |

En el mismo giro a estribor, la punta del meñique izquierdo pasa de quedar a 13,37 mm de la goma a 5,86 mm. La derecha queda a 8,57 mm. **Sigue habiendo hueco**. Cerrar más la mano llevaba el dedo demasiado cerca de los radios en otras posiciones de la rueda.

En los 216 fotogramas de la maniobra, la separación de las dos yemas pasa de 10,50–13,38 mm a 5,85–8,64 mm. El margen proyectado respecto a los radios se mantiene por encima de 15,5 mm en las 462 posturas de [la prueba del volante](../../../../tests/launch-helm.test.mjs). Los dedos se miden sobre la malla del personaje. Las [fotos de los dos puestos de gobierno](#dos-puestos-de-gobierno-reales) sirven para comparar proporciones.

## Repetir las mediciones

Desde la raíz de la rama `codex/voadora-patron`, con Node 24, Chromium y el historial local. `ANTES` sustituye únicamente el módulo del volante en el servidor local de inspección.

```sh
node scripts/qa/voadora-apoyo.mjs
ANTES=af67d252 WEBGPU=0 node scripts/qa/voadora-volante.mjs /tmp/debajo-antes meñique-izq meñique-der
WEBGPU=0 node scripts/qa/voadora-volante.mjs /tmp/debajo-gl meñique-izq meñique-der
ANTES=977f4969 WEBGPU=0 node scripts/qa/voadora-volante.mjs /tmp/indices-antes indice-izq indice-der
WEBGPU=0 node scripts/qa/voadora-volante.mjs /tmp/indices-gl indice-izq indice-der
WEBGPU=1 node scripts/qa/voadora-volante.mjs /tmp/indices-gpu indice-izq indice-der centro estribor
```

[Volver al puesto de Patrón](../) · [Texturas de la goma, el gelcoat y el acero](../acabado/)
