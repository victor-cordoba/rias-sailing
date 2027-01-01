# Por debajo de El Kraken

El borde del casco corta la luz. A través de las ondas se ve una abertura clara y, al apartarse del barco, la quilla pierde contraste antes de desaparecer en el agua. Al pasar de Rodas a Rande, el agua se vuelve verdosa y se ve menos lejos.

[![La quilla y la línea de flotación vistas desde el agua en Rodas](sumergida.webp)](sumergida.webp)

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

En `8b74c338` y `b4ccbb2a` la cámara usa la cara inferior de la misma malla. Al salir se restauran la niebla, los planos de recorte y el material de la cara superior. La primera y la última vista aérea de control dieron una similitud SSIM de 0,99855 en los JPEG medidos. Se examinaron fotogramas fijos y la exportación de la foto. Falta recorrer centímetro a centímetro el paso por la superficie.

```sh
for gpu in 0 1
do
  INMERSION=1 ASENTAR=22 PINTADAS=3 SIZE=800x450 WEBGPU="$gpu" \
    node scripts/qa/rande-referencias.mjs "/tmp/inmersion-$gpu"
done
node --test tests/submarina-luz.test.mjs
```

Para la prueba de controles, con `npm run dev` en otra terminal, usar `WEBGPU=0 INMERSION=1 FAST=1 SIZE=1024x768 OUT=/tmp/camara node scripts/qa/cinema-juego.mjs`. Se usó Chromium por software. WebGPU avisó de un dibujo sin índices antes de la primera inmersión. El aviso se estudia por separado.
