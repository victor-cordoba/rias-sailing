# Las dos ventanas de Rande

Al dejar atrás el puente hacia San Simón, mira por estribor, entre el pilono de Redondela y Meirande. El cargadero del Alemán se reconoce por los dos huecos de luz que quedan bajo las vigas, la caseta al borde del voladizo y un muro que baja a escalones. Coto Wagner queda más al este.

[![Foto real de HombreDHojalata. Perfil del cargadero al pie del puente de Rande](cargadero-6.jpg)](https://commons.wikimedia.org/?curid=30588901)

*Fotografía real de [HombreDHojalata](https://commons.wikimedia.org/?curid=30588901), 2014, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). [Medidas, ortofotos, fuentes y límites](medidas.md).*

## Desde el agua

La cámara del bote va a 1,65 m, al nordeste del cargadero. En la vista lateral se eleva a 2,67 m. A mediodía, con mar de 0,35 m y viento flojo del sur, el sol debe permitir que se lea la diferencia entre la coronación clara y la sombra bajo el hormigón. En la vista de tarde buscamos la caseta y la silueta de la barandilla a contraluz.

En primer plano pasan las ondas del estrecho. En el plano intermedio, detrás de la defensa, la roca y los árboles ocultan parte de los pies, con una terraza de mampostería muy oscura. Detrás suben la ladera y las pilas de la autopista. La escala del cargadero tiene que quedar muy por debajo del tablero. El desgaste más visible se concentra bajo los vierteaguas y en las juntas.

Los [cinco encuadres de prueba](../../../scripts/qa/rande-aleman-vistas.mjs) permiten repetir el acercamiento con el mismo mar detenido a los 27 s. La vista en planta sirve para cotejar los ejes con las ortofotos. Ninguna de estas coordenadas sirve para navegar.

## El apoyo sobre la ladera

| Perfil de estudio | Desde la ría frente a la caseta |
| --- | --- |
| ![Arcilla lateral con dos huecos de distinta altura](arcilla/costado.jpg) | ![Vista frontal con las patas abiertas sobre el terreno](arcilla/aleman-entrada.jpg) |

El terreno de estudio procede de la función de altura del juego, muestreada cada metro en una ventana de 96 × 96 m. El borde de la maqueta queda a la vista en el extremo inferior izquierdo del [plano largo](arcilla/aleman-costado.jpg). En el simulador la ladera continúa hasta el agua.

| Primera prueba en gris | Después de encajar las piezas |
| --- | --- |
| ![Superficies coincidentes, en negro bajo la cabina](arcilla/antes-caseta.jpg) | ![Una sola superficie en la coronación del pórtico](arcilla/caseta.jpg) |

En la primera malla, dos caras intentaban ocupar la misma cota bajo la caseta y faltaba un cuarto de metro entre las alas y el estribo de tierra. La segunda ajusta el voladizo al canto exterior del pórtico y prolonga el estribo bajo ambas vigas. Añadimos dos montantes cortos en las vueltas del pasamanos. La figura de 1,75 m y el plano de agua son testigos para Blender. El modelo de juego prescinde de ambos.

La [prueba de apoyo](../../../tests/rande-aleman.test.mjs) busca una sola intersección a la altura de la plataforma en 34 puntos por nivel de detalle. También deja luz por la ranura central y comprueba que los cuatro pies atraviesan el terreno. La versión cercana reúne 2.036 triángulos en un dibujo, la lejana 408. El cambio a 720 m conserva ambos vanos y la caseta, con un margen de vuelta del 12 %.

### Volver a montar la maqueta

Desde la raíz, con las dependencias instaladas, Node 24 y Blender 4.3.2 o compatible, se obtiene el archivo editable `Cargadero-del-Aleman.blend` junto con los planos. Las cámaras siguen en la escena aunque se renderice una selección.

```sh
node scripts/qa/rande-aleman-arcilla.mjs /tmp/aleman.json
blender -b -t 1 -P scripts/blender/rande-cargadero.py -- /tmp/aleman.json /tmp/aleman costado caseta aleman-costado aleman-entrada
node --test tests/rande-aleman.test.mjs tests/rande-cargadero.test.mjs
```

## Superficies

El hormigón, el relieve con rugosidad, el lavado y la oxidación provienen de las [muestras CC0 de Poly Haven empleadas en Coto Wagner](../../ASSETS.md#coto-wagner--superficies-y-señales-de-uso). Los dos cargaderos comparten las mismas texturas. La piedra toma juntas a tresbolillo, verdín en las hiladas bajas y un tono más oscuro que las vigas. El pasamanos lleva hierro al aire. La humedad, las manchas y el color son una interpretación visual de las fotografías. El desgaste de cada piedra concreta se desconoce.
