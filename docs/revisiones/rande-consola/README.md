# El Kraken desde las dos ruedas

[![Mano en el aro con el compás centrado detrás del protector](../../pruebas/bajo-rande/fotos/patron-rueda.jpg)](https://commons.wikimedia.org/?curid=105000140)

*Fotografía de [Sadarama](https://commons.wikimedia.org/?curid=105000140), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Skagerrak, 7 de mayo de 2021. Se ve el espacio entre la mano, el aro y la bitácora de otro velero. Para el Oceanis 34.1 se siguen las fotografías del constructor enlazadas abajo.*

Revisión del 1 de enero de 2027 en `codex/bajo-rande`. El ensayo aísla el Oceanis sin personas, agua ni velas. En las dos láminas la columna izquierda muestra la base `2aa01b4c`, versión 0.41.0. La columna derecha muestra la revisión con la misma cámara y el mismo estado de navegación.

## Leer la proa por encima del aro

La [vista de popa de Beneteau](https://www.beneteau.com/sites/default/files/oceanis341-ext3.jpg) y su [vista elevada](https://www.beneteau.com/sites/default/files/oceanis341-ext1.jpg) permiten comprobar los dos puestos, los tres radios bifurcados, la altura del arco de acero y la separación respecto al banco. Consultadas en la [ficha del Oceanis 34.1](https://www.beneteau.com/oceanis/oceanis-341). La rosa, el instrumento y el cuero cosido son diseños originales para esta embarcación del juego. Las fotografías permanecen en origen.

El primer plano coloca el ojo a 2,72 m de la flotación, 1,64 m por encima del suelo de teca. La rueda queda en primer término. La vista debe pasar entre el aro y la bitácora para leer los datos sin apartar la mirada del puesto. Las filas muestran arcilla, tarde y noche. Las dos luces corresponden al 5 de septiembre de 2026 a las 18:15 UTC y al 26 de septiembre de 2026 a las 20:30 UTC de los [estudios de cielo](../../../src/sky-studies.ts).

![Panel de estribor en arcilla, tarde y noche. El aro tapaba las cifras. Ahora se ven 285 grados y 4,4 nudos.](instrumentos.webp)

En arcilla se veía cómo la visera y el aro ocultaban la antigua cara vertical. La nueva pantalla se inclina unos 59° hacia arriba. Los dos puestos comparten los mismos caracteres, con luz más tenue y cálida de noche. Solo se actualizan sus coordenadas de textura cuando cambia el grado redondeado o la décima de nudo. La rosa gira de forma continua bajo la línea de fe fija. Indica el rumbo verdadero del simulador sin aplicar declinación magnética. La corredera usa la velocidad longitudinal con signo y distingue la marcha atrás.

## Contacto del cabo y agarre

En la primera fila se ve el puesto de babor a 090° y −1,2 nudos con la rueda girada. En las siguientes filas se ven la caída de la escota y la costura al acercar la cámara al aro. En este último encuadre bajo la rueda oculta físicamente la pantalla.

![Babor, salida del winche de estribor y detalle de la marca de centrado. El extremo del cabo descansa sobre el borde de la bañera.](acabados.webp)

El cabo azul parecía atravesar el arco por la perspectiva. La vista lateral mostró otro defecto. Entre el winche y el asiento el cabo cambiaba de dirección en el aire. El recorrido nuevo descansa sobre la brazola y salva el respaldo. Al ajustar el contacto se encontraron penetraciones de hasta 3,5 mm en el borde redondeado y la bisagra. Se corrigieron las curvas de ambas bandas conservando la salida del tambor y el extremo de la aduja.

La empuñadura conserva el radio de giro de 435 mm y la sección de 28 mm de diámetro. Las dos ruedas comparten geometría, cuero y relieve de los puntos cruzados. Las fijaciones, las bases del pasamanos y los embellecedores se integran en las mallas de cubierta y acero.

## Repetir la revisión

Con las dependencias instaladas, Chromium y Node 24, ejecutar desde la raíz. Para comparar otra revisión se puede definir `CONSOLA_ROOT` con la ruta de esa copia y elegir otro destino. `CHROME_PATH` permite indicar otro ejecutable de Chromium.

```sh
node --experimental-strip-types --test tests/bajo-rande*.test.mjs tests/boat-geometry.test.mjs tests/steer-hand.test.mjs tests/cruiser-shrouds.test.mjs tests/oceanis.test.mjs tests/ropework.test.mjs tests/rande-detail.test.mjs
destino=/tmp/rande-consola
node scripts/qa/rande-consola.mjs "$destino" arcilla
for api in 0 1
do
  WEBGPU=$api node scripts/qa/rande-consola.mjs "$destino" afternoon
  WEBGPU=$api node scripts/qa/rande-consola.mjs "$destino" night estribor babor rosa
done
```

- Pasaron 44 pruebas incluyendo [las cuatro de los puestos](../../../tests/bajo-rande-consola.test.mjs). Se lanzan 15 rayos por pantalla desde el ojo de referencia y se mide la holgura respecto a los triángulos vecinos en seis puntos de cada tramo de escota. El umbral para el cabo de radio 6 mm es 5,95 mm.
- El [guion de captura](../../../scripts/qa/rande-consola.mjs) fija siete encuadres de 1152 × 648. Las dos hojas se compusieron con FFmpeg a partir de las capturas WebGL 2.
- En la primera imagen de tarde de WebGPU faltaba la sombra del barco. Al invertir el orden de las cámaras la sombra faltaba en el nuevo primer encuadre. Repetir la llamada al renderizador en el mismo fotograma conservaba el error. Se deja transcurrir un fotograma real con la misma pose y luz antes de guardar la captura.
- El error cuadrático medio normalizado bajo raíz pasó de 0,1050 a 0,0089 en el plano de estribor de tarde. Los diez pares de imágenes WebGL 2 y WebGPU quedaron entre 0,0057 y 0,0127.
- El casco y su aparejo fijo en este ensayo pasan de 119 617 triángulos en 16 mallas a 129 057 en 20, contando las instancias y excluyendo las pasadas de sombras. Los resultados corresponden a Chromium con SwiftShader. Quedan pendientes la legibilidad en el iPad real y el rendimiento de Safari.
