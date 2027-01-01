# Por debajo de El Kraken

El borde del casco corta la luz. A través de las ondas se ve una abertura clara y, al apartarse del barco, la quilla pierde contraste antes de desaparecer en el agua. Al pasar de Rodas a Rande, el agua se vuelve verdosa y se ve menos lejos.

[![Ver el vídeo de la inmersión a la altura de la quilla de El Kraken](sumergida.webp)](inmersion.mp4)

[**Descender junto a El Kraken** · MP4 con sonido · 4 s · 1,4 MB](inmersion.mp4) · [Fotografía del simulador](sumergida.webp)

## Mirar desde abajo

| Fotografía real | Desde la cámara del simulador |
| --- | --- |
| [![La luz atraviesa la superficie del mar en Bahamas](../../pruebas/bajo-rande/fotos/sol-sumergido.jpg)](https://commons.wikimedia.org/?curid=1836861) | [![Cielo refractado a un lado del casco del Oceanis](luz.webp)](luz.webp) |
| [![El límite entre refracción y reflexión total en un túnel sumergido](../../pruebas/bajo-rande/fotos/ventana-snell.jpg)](https://commons.wikimedia.org/?curid=22507263) | [![La luz cerca de las palas y de la quilla del Oceanis](quilla.webp)](quilla.webp) |

Las fotografías son referencias de óptica. La primera es [Bubble Ring in Sunlight](https://commons.wikimedia.org/?curid=1836861), de Joe Burch, Bahamas, 2005. La segunda es [Snell’s window edge](https://commons.wikimedia.org/?curid=22507263), de Hellbus, en el túnel del zoológico de San Luis, 2012. Ambas proceden de Wikimedia Commons y se distribuyen con [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). El color de esos dos lugares no se usó para estimar la transparencia de la ría.

Con un índice de refracción de 1,333, la luz del cielo se concentra en una ventana de unos 97° de abertura. La normal de cada onda desplaza ese borde. Fuera de la ventana vemos luz reflejada bajo el agua. La luz roja se atenúa a menor distancia que la verde. El resultado se evalúa en la superficie y en el volumen entre la cámara y los objetos.

## Una misma distancia en dos zonas de la ría

[![La franja de arena y el color del agua junto a Rodas](../../pruebas/bajo-rande/fotos/rodas.jpg)](https://commons.wikimedia.org/?curid=48695675)

*[Rodas, Illas Cíes](https://commons.wikimedia.org/?curid=48695675), Iago Casabiell González, 2013. Wikimedia Commons · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).*

| Rodas · mediodía | Rande · mediodía |
| --- | --- |
| [![Quilla del Oceanis con arena visible en segundo plano](sumergida.webp)](sumergida.webp) | [![El mismo barco y encuadre en el interior de la ría](rande.webp)](rande.webp) |
| **Rodas · arena y sombra del barco** | **Rande · luz de tarde** |
| [![Sombra de la quilla sobre la arena](arena.webp)](arena.webp) | [![Cambio de luz al atardecer en Rande](rande-tarde.webp)](rande-tarde.webp) |

La turbidez es una aproximación artística que varía con la posición. El fondo usa la referencia del fondeo y las muestras disponibles en la carta. En esta toma la profundidad simulada es de 6,28 m. La textura de arena del proyecto se orienta en dos direcciones y la sombra se proyecta siguiendo la luz refractada. El oleaje y la hora son los del juego.

## Hacer tu propia toma

1. En navegación libre, pulsa **C** o elige **Modo cine** en la lista de cámaras. En la rama de pruebas, `/?experiencia=rande&cine=1` abre el Oceanis con la navegación en pausa.
2. Abre **Cámara → Inmersión**. La vista se coloca cerca de proa. Con **Seguir barco** la cámara acompaña al casco. Si cambias a **Libre**, el barco puede salir del plano.
3. Mantén pulsados los mandos para bajar, subir y desplazarte. Ajusta la mirada arrastrando. La altura mostrada se refiere a la marea. Las olas pasan por encima y por debajo de esa referencia.
4. Pulsa **Foto** para guardar la imagen limpia. **Dron** recupera una vista aérea. El aspa vuelve a la navegación.

| Controles táctiles a 1024 × 768 | Imagen exportada a 2560 × 1440 |
| --- | --- |
| [![Botones de cámara abiertos con Inmersión y lectura de profundidad](panel-inmersion.webp)](panel-inmersion.webp) | [![El mismo encuadre al guardar la foto, sin controles](panel-sumergida.webp)](panel-sumergida.webp) |

Las dos imágenes del panel se han reducido para la ficha. El archivo descargado en la prueba fue un PNG de 2560 × 1440. Se verificaron la salida, la reentrada, los mandos de ruta y la recuperación de la altura sobre el mar.

## Qué fallaba

| Antes · 1b9d8415 | Después · b4ccbb2a |
| --- | --- |
| [![El plano inferior de la primera cámara quedaba gris](../../pruebas/bajo-rande/vistas/sumergida.webp)](../../pruebas/bajo-rande/vistas/sumergida.webp) | [![Ya hay superficie, fondo, dispersión y quilla en el mismo espacio](sumergida.webp)](sumergida.webp) |
| **Aire** | **Noche bajo el agua** |
| [![Comprobación de la cámara sobre el agua](aire.webp)](aire.webp) | [![La luz disminuye con el cielo nocturno](noche.webp)](noche.webp) |

En `8b74c338` y `b4ccbb2a` la cámara usa la cara inferior de la misma malla. Al salir se restauran la niebla, los planos de recorte y el material de la cara superior. La primera y la última vista aérea de control dieron una similitud SSIM de 0,99855 en los JPEG medidos. Se examinaron fotogramas fijos y la exportación de la foto. La segunda prueba sigue el paso por la superficie hasta el último milímetro.

```sh
for gpu in 0 1
do
  INMERSION=1 ASENTAR=22 PINTADAS=3 SIZE=800x450 WEBGPU="$gpu" \
    node scripts/qa/rande-referencias.mjs "/tmp/inmersion-$gpu"
done
node --test tests/submarina-luz.test.mjs
```

Para la prueba de controles, con `npm run dev` en otra terminal, usar `WEBGPU=0 INMERSION=1 FAST=1 SIZE=1024x768 OUT=/tmp/camara node scripts/qa/cinema-juego.mjs`. Se usó Chromium por software. WebGPU avisó de un dibujo sin índices antes de la primera inmersión. En `dd0cfff1` se evita enviar la base del tripulante y la estela cuando no hay triángulos que dibujar. Los tres planos de control desde la rueda conservaron el mismo JPEG en WebGPU.

## Cuando media lente está en el agua

En Rodas, a 42,222677° N y 8,898331° O, dejamos el Oceanis en el mismo sitio, al 280°. La cámara mira al 067° con un campo vertical de 64°. El reloj del cielo marca las 12:30 UTC del 21 de junio de 2026. Las tres parejas mantienen fija la ola del segundo 27. A la izquierda aparece el paso inicial de `b4ccbb2a` y a la derecha la corrección de `e3a9e52f`.

| Altura del ojo respecto a la ola | Antes y después en WebGL 2 |
| --- | --- |
| **60 mm por encima.** El recorte inferior cortaba el mar y dejaba una franja gris. | [![La franja oblicua del borde inferior se llena de agua](recorte.webp)](recorte.webp) |
| **34 mm.** El agua teñía el cielo antes de cubrir la lente. | [![En la derecha se conserva el azul del cielo](cielo.webp)](cielo.webp) |
| **1 mm.** La arena bajo la quilla aún recibía la misma luz que en el aire. | [![El casco conserva su color mientras la quilla se pierde en el verde](menisco.webp)](menisco.webp) |

El ojo y el borde del encuadre atraviesan la superficie en momentos distintos. Se consulta la ola en las cuatro esquinas del plano de recorte y se interpola dónde cruza la lente. Cuando la superficie parte el encuadre se dibujan los dos lados del mar. Al alejarse se vuelve a un solo lado.

De las 16 alturas fotografiadas en cada sentido, el control compara las diez más útiles para encontrar un salto. En el descenso WebGL 2 y el ascenso WebGPU el recuadro del cielo a +34 mm promedia RGB (127, 158, 184). Antes daba (27, 116, 129). En el fondo a +1 mm, (121, 127, 115) pasa a (10, 102, 104). Son muestras de JPEG de Chromium por software.

## Cuatro segundos de oleaje

La cámara baja desde 63 cm por encima de la superficie hasta 63 cm por debajo. La ola se mueve durante la toma. El Oceanis permanece en el mismo punto. El montaje usa 96 imágenes de 768 × 432 a 24 fotogramas por segundo. La revisión visual se hizo en cuatro hojas de contacto y ampliaciones del intervalo central.

En el fotograma 53 el agua oculta parte de la quilla. Un rayo por el 40 % de la anchura y el 55 % de la altura encuentra la cresta a unos 5 cm de la lente. En el fotograma 61, a los 2,54 s, se veía una cuadrícula en el límite de la [ventana de Snell](https://commons.wikimedia.org/?curid=22507263).

[![Arriba, los puntos en la luz bajo la ola. Abajo, el mismo fotograma después del cambio](luz-61.webp)](luz-61.webp)

A 14 km del origen, las coordenadas del mundo en precisión simple saltan de milímetro en milímetro. Calcular el rayo en la cámara antes de orientarlo según los ejes de la ría conserva la dirección incluso con el ojo a 28 mm de la superficie. En el mismo recorte de 360 × 68, ampliado aquí al doble, las interrupciones aisladas de un píxel pasan de 661 a 3 en el fotograma 60 y de 454 a 3 en el 61. Arriba se usa `be3ed2af`. Abajo, la corrección de `d531d8b4`.

### El oído baja con el ojo

La mezcla del vídeo usa las 96 posiciones de escucha que se guardaron con las imágenes. El ambiente se sintetizó en Web Audio a 48 kHz. Cerca de la superficie se pierden antes los agudos que los graves. Al volver a cubierta se recupera la salida directa. En la prueba de banco de `be3ed2af`, a 1,25 m de profundidad, una señal de 110 Hz bajó 2,54 dB y otra de 6 kHz bajó 37,80 dB a 48 kHz y 37,97 dB a 44,1 kHz. Ambas recuperaron su nivel con un error inferior a 0,001 dB. Los tonos de laboratorio solo intervienen en la medición. Falta valorar la escucha en un iPad.

## Repetir el cruce y la toma

Con las dependencias del proyecto, Chromium y FFmpeg en la ruta. `CHROME_PATH` permite elegir el ejecutable. Conviene empezar con carpetas de salida vacías.

```sh
export INMERSION=1 LINEA=1
for gpu in 0 1
do
  ASCENSO=$gpu WEBGPU=$gpu ASENTAR=32 PINTADAS=3 SIZE=512x288 \
    node scripts/qa/rande-referencias.mjs "/tmp/orilla-$gpu"
done
node scripts/qa/rande-inmersion-linea.mjs /tmp/orilla-0 /tmp/orilla-1
WEBGPU=0 ASENTAR=64 PINTADAS=3 TOMA_FPS=24 SIZE=768x432 \
  node scripts/qa/rande-referencias.mjs /tmp/rodas
node scripts/qa/rande-inmersion-acabado.mjs /tmp/rodas
node scripts/qa/rande-inmersion-audio.mjs /tmp/rodas 24
node scripts/qa/rande-audio.mjs /tmp/mar /tmp/rodas/oido.json 24
ffmpeg -framerate 24 -i /tmp/rodas/agua-%03d.jpg -i /tmp/mar/rande-paso.wav \
  -vf 'scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p' \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
  -af 'afade=t=in:st=0:d=0.04,afade=t=out:st=3.81:d=0.19' \
  -c:v libx264 -crf 16 -preset slow -c:a aac -b:a 160k -movflags +faststart -shortest /tmp/rodas.mp4
ffmpeg -i /tmp/rodas.mp4 -vf 'scale=240:-2,tile=6x4:padding=2' /tmp/hoja-%d.jpg
```

Los 24 fotogramas por segundo corresponden a la exportación. El tiempo que tardó el ordenador en dibujar cada fotograma fue variable.
