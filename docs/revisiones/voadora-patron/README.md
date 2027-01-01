# A Voadora desde el volante

[![El volante en el centro, el limitador sobre la palanca y tres topes a elegir](limitador.jpg)](limitador.jpg)

Toca el botón de cámara hasta leer **Patrón**. Gira el aro de la consola con un dedo. Con el otro, abre **Limitador** justo encima de la palanca. Elige **Paseo** para maniobrar en puerto, **A fondo** para salir de la ría o **Volando** para saltar con las olas. El menú se recoge al elegir y conserva el tope a la vista. También se cierra tocando fuera o con Esc.

La palanca se queda donde está. Si cambias de 30 a 70 nudos con la misma abertura, la lancha empieza a acelerar. El número ámbar es el máximo elegido. El blanco es la velocidad que llevas.

| Puesto real de Interboot | En la ría, mirando por el parabrisas |
| --- | --- |
| [![Dos varillas por radio, goma oscura y palanca a la derecha en la consola real](../voadora-mandos/interboot.jpg)](https://commons.wikimedia.org/?curid=139942975) | [![La lancha en reposo con las dos manos en el volante](bordo.jpg)](bordo.jpg) |

*Foto de [MB-one](https://commons.wikimedia.org/?curid=139942975), Friedrichshafen, 2023. [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Referencia del aro y la separación entre los mandos. [Procedencia del casco y adaptación del volante](../voadora-volante/).*

## Las manos y los dos dedos

| Virada a estribor | De noche al quitar el tope |
| --- | --- |
| [![La mano izquierda sube y la derecha baja al dar gas](virada.jpg)](virada.jpg) | [![Dos mangas en sombra y cuadro iluminado con velocidad, rumbo y tope](volando.jpg)](volando.jpg) |

Las manos son las del tripulante elegido. [La cámara](../../../src/launch-pilot.ts) sigue el eje del volante con el movimiento de la lancha. El cuerpo entero sigue proyectando sombra. Al mirar desde fuera, el control táctil se centra abajo. Desde el puesto de gobierno se toca la rueda que mueve el piloto. El punto de giro queda fijo hasta levantar el dedo para que un golpe de mar no mueva el centro del gesto.

En el ensayo con Chromium y WebGPU por software a 1194 × 834, el eje horizontal del volante y el del control coincidieron a 597 píxeles del borde izquierdo. Durante la virada la palanca quedó en 34,4 sobre 100, el tope era de 30 nudos y se pidieron 8. La rueda de cubierta giró 20,37°. El barco todavía marcaba 1 nudo. En la toma nocturna el panel y los mandos indicaban 34 nudos, 63 km/h, 300° y ∞.

Las tres vistas de la ría son fotogramas del lienzo 3D de `dd6d3320`. La imagen inicial enseña también la interfaz. Con el piloto delante, la cámara [a bordo](../voadora-panel/viaje/) deja parte de la pantalla detrás del hombro. En **Patrón** se ven los cuatro campos del instrumento.

## Un fallo que duraba un fotograma

Al elegir un tope, el control volvía por un instante a la posición de la cámara exterior. Si tocabas la rueda en ese intervalo, un giro a estribor podía acabar en la banda contraria. Ahora [la lectura de las cifras](../../../src/launch-pad.ts) deja en su sitio el aro. La [prueba de dos dedos](../../../scripts/qa/voadora-patron-mandos.mjs) cambia el tope y arranca el gesto antes del siguiente dibujo. Fallaba antes del arreglo `f9972cab`. Después pasó las ocho ventanas, de 320 × 568 a 1440 × 900.

## Cómo repetir la maniobra

Con Node 24, Chromium, las dependencias instaladas y el servidor de desarrollo en el puerto 5173, ejecuta desde la raíz del repositorio.

```sh
node --experimental-strip-types --test tests/voadora-patron.test.mjs tests/voadora-viaje.test.mjs
node scripts/qa/voadora-patron-mandos.mjs
PATRON=1 WEBGPU=1 node scripts/qa/voadora-viaje.mjs /tmp/voadora-patron-gpu
PATRON=1 WEBGPU=0 node scripts/qa/voadora-viaje.mjs /tmp/voadora-patron-gl
```

Las dos últimas pruebas arrancan su propio servidor. Guardan las imágenes y las mediciones en `viaje.json`. La misma virada se repitió en WebGL 2 tras corregir el cambio de banda. Con dos dedos se midieron los mismos 20,37° de giro. [Comparación del salpicadero seco y mojado con el puesto real](acabado/). Queda por comprobar el tacto en un iPad físico.
