# Bajo el puente, desde el agua

En la foto de juantiagues se ven dos bloques oscuros separados de la pila de Redondela. Fíjate en la franja de agua entre ellos y en cómo se corta el reflejo del tablero al llegar al oleaje.

| Rande el 22 de junio de 2014 | En el simulador desde unos 183 m |
| --- | --- |
| [![La pila de Redondela a contraluz, vista desde una embarcación](rande-contraluz.jpg)](https://commons.wikimedia.org/?curid=41954141) | [![El mismo travesaño y las dos defensas, con las calzadas añadidas](redondela-ahora.jpg)](redondela-ahora.jpg) |

*[Puente de Rande2](https://commons.wikimedia.org/?curid=41954141), [juantiagues](https://www.flickr.com/photos/juantiagues/), [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/). Reducción de Wikimedia Commons, encuadre completo. A la derecha, fotograma de Three.js.*

### Qué ha cambiado desde la foto

[![Los dos cajones de la ampliación flanquean la celosía del puente original](rande-ampliado.jpg)](https://www.flickr.com/photos/juantiagues/42606824885/)

*[Puente de Rande](https://www.flickr.com/photos/juantiagues/42606824885/), juantiagues, 27 de junio de 2018, [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/). Copia pública de Flickr de 1024 × 768 sin retoques.*

En 2018 ya se distinguen los dos laterales añadidos, el pórtico superior y los nuevos tirantes. La foto se tomó a mayor altura y aún hay andamios. Para estudiar las bases usamos [las defensas en 2021](../balizas/) y [las ortofotos de 2023](../fuentes.md). En [la primera toma del simulador](redondela.jpg) el interior del vano y la cara del pilono recibían casi tanta luz de cielo como los laterales abiertos.

### La sombra donde se unen las piezas

[![El travesaño, con su canto en sombra bajo la celosía](../../../pruebas/0.45.0/dominio/rande-inferior.jpg)](https://commons.wikimedia.org/?curid=456497)

*Txo, [Puente de Rande](https://commons.wikimedia.org/?curid=456497), dominio público. Vista anterior a la ampliación. El fuste de la izquierda recibe luz directa. A unos metros, el techo del hueco se oscurece.*

| El juego antes | Con la luz que llega por cada lado |
| --- | --- |
| [![Travesaño claro y uniforme](bajo-antes.jpg)](bajo-antes.jpg) | [![La luz se cierra junto a los pilares y entra por el centro y los bordes](bajo-ahora.jpg)](bajo-ahora.jpg) |

Las dos tomas usan la misma hora y cámara. El sol, el agua y la exposición se mantienen. [El cambio](https://github.com/victor-cordoba/rias-sailing/commit/a6cd55e8) reduce solo la luz indirecta que recibe el hormigón donde la estructura le tapa el cielo. Sigue la junta bajo el tablero. Al acercarte al fuste recibe menos luz que en el centro del travesaño.

Medimos cuántos rayos quedan libres en un hemisferio sobre cada punto. Para el ensayo, una dirección abierta hacia el agua cuenta 0,32 veces lo que una hacia el cielo. Con esas muestras ajustamos [un perfil de sombra](../../../../src/rande-luz-pilono.ts) en Redondela y lo comprobamos en la otra orilla, en posiciones distintas. En el juego solo se evalúa la curva. No hace falta lanzar rayos en cada fotograma.

| Pilono | Puntos de superficie | Rayos por punto | Error con luz uniforme | Error con la curva |
| --- | ---: | ---: | ---: | ---: |
| Redondela | 197 | 4096 | 0,4813 | 0,0142 |
| Domaio | 205 | 2048 | 0,4717 | 0,0138 |

El error es la raíz de la media de los cuadrados de las diferencias con la visibilidad estimada en la malla. No mide parecido con la fotografía. El ajuste afecta a cuatro fustes, 32 juntas y dos travesaños. Las pilas de acceso del fondo todavía necesitan su propio estudio. También se comprobó el dibujo en WebGPU [a contraluz](redondela-webgpu.jpg) y [bajo el tablero](bajo-webgpu.jpg).

### Lo que se refleja en cada ola

En la primera toma falta la defensa en el agua. En la segunda ya corta el reflejo del cielo, pero devuelve el mismo gris desde arriba hasta abajo. En la tercera, cada ola recoge el color de la piedra a la altura donde la alcanza su reflejo. Sigue el verde junto al límite del agua, especialmente en la segunda fila.

| Antes | Hormigón uniforme | Hormigón y algas |
| --- | --- | --- |
| [![Domaio antes, con cielo bajo el bloque](espejo-nw-antes.jpg)](espejo-nw-antes.jpg) | [![Línea de luz continua bajo la defensa noroeste](espejo-nw-piedra.jpg)](espejo-nw-piedra.jpg) | [![Banda húmeda en el agua de Domaio](espejo-nw-algas.jpg)](espejo-nw-algas.jpg) |
| [![Redondela antes, con reflejo del pilono](espejo-se-antes.jpg)](espejo-se-antes.jpg) | [![Reflejo demasiado claro bajo el lado sureste](espejo-se-piedra.jpg)](espejo-se-piedra.jpg) | [![La mancha verde se rompe con cada ola en Redondela](espejo-se-algas.jpg)](espejo-se-algas.jpg) |

*WebGL 2 en Chromium, calidad 1,5, segundo 27. En WebGPU se repitieron [Domaio](espejo-nw-webgpu.jpg) y [Redondela](espejo-se-webgpu.jpg). La prueba comprueba el dibujo en los dos motores por software. La velocidad en un dispositivo Apple queda pendiente.*

El cálculo se activa cerca de Rande en calidad normal. Compara el primer impacto con las ocho caras de la defensa y comparte con el material de la piedra la cota de pleamar. La marea desplaza el agua y deja la marca en el muro. Cine ya dibuja la reflexión de la escena en otra pasada y Ahorro evita ese trabajo.

### Cómo encajar la foto con la cámara del juego

La foto original mide 4608 × 3456 y registra una focal equivalente de 25 mm. Para comparar en 960 × 720 dividimos las medidas de la foto por 4,8. El ojo del juego está a 2,42 m sobre el cero de marea, cerca de 42,28808° N y 8,65978° O. Mira a 205,68°, con 19,08° de elevación y 54,88° de campo vertical. Desconocemos la posición exacta del fotógrafo y la marea del momento.

| Referencia | Foto en píxeles | Proyección del juego |
| --- | ---: | ---: |
| Travesaño bajo la calzada | 458, 452 | 460, 454 |
| Transición al viaducto de acceso | 350, 512 | 359, 512 |
| Pie de la zapata, centro aparente | 466, 619 | 466, 610 |
| Bordes en horizontal de la defensa sureste | 255–318 | 245–308 |
| Bordes en horizontal de la defensa suroeste | 604–660 | 573–626 |
| Horizonte hacia la derecha | fila 591 | fila 600 |

El travesaño se separa dos píxeles por eje. El centro de la defensa oeste queda unos 33 píxeles hacia dentro. Conservamos la posición medida en planta. En una sola imagen oblicua se mezclan los efectos de la focal, la inclinación y la distancia.

Con Node 24 y las dependencias del proyecto, el [cálculo de perspectiva](../../../../scripts/qa/rande-contraluz.mjs) proyecta 17 referencias, incluidas las aristas de la malla del juego. Para las dos defensas se usa la misma [cámara de control](../../../../scripts/qa/rande-cimentacion.mjs) desde ambas APIs.

```sh
node scripts/qa/rande-contraluz.mjs
node scripts/qa/rande-luz.mjs
NORTE=1 node scripts/qa/rande-luz.mjs
CIMIENTOS=1 CALIDAD=2 SIZE=960x720 ASENTAR=110 PINTADAS=5 WEBGPU=0 node scripts/qa/rande-referencias.mjs tmp/pilono contraluz-sur bajo
for motor in 0 1
do
  CIMIENTOS=1 CALIDAD=1.5 SIZE=960x640 ASENTAR=14 PINTADAS=4 WEBGPU=$motor node scripts/qa/rande-referencias.mjs tmp/defensas-$motor espejo-nw espejo-se hueco-domaio
done
```
