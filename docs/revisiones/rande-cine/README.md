# CINEMA MODE · una pasada bajo Rande

[![La estela de una lancha deja atrás el puente bajo la luz de verano](../../pruebas/bajo-rande/fotos/rande-lancha.jpg)](https://commons.wikimedia.org/?curid=16994880)

*[Rande desde la lancha](https://commons.wikimedia.org/?curid=16994880), juantiagues, 2011, [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/). Una referencia para situar la cámara sobre el agua y leer la estela. La foto es anterior a la ampliación del puente.*

## Hacer una toma desde el juego

En **navegación libre**, abre la lista de cámaras y toca **Modo cine**, o pulsa **C**. Para empezar con el Oceanis frente al puente, en la rama de desarrollo abre `/?experiencia=rande&cine=1`. La navegación queda congelada al entrar. Se puede ensayar el movimiento de cámara con el barco quieto.

1. En **Óptica**, activa los tercios y encuadra con la focal o con dos dedos. El campo indicado corresponde al lado largo de la imagen.
2. Elige **Vista actual** para mirar desde el puesto. **Seguir barco** acompaña el casco y **Libre** sitúa el ojo en un punto del mundo.
3. En **Cámara**, prueba **Través**, **Proa**, **Dron** o [**Inmersión**](../rande-inmersion/) para mirar la obra viva desde el agua. En los planos exteriores también puedes desplazarte en altura y mirar arrastrando.
4. En **Ruta**, toca **Marca**, cambia el encuadre y añade otra. Selecciona la duración y reproduce. El botón de navegación y el de la ruta controlan relojes distintos.
5. En **Luz**, prueba una hora del juego y ajusta la exposición. **Foto** abre una vista previa limpia. Toca **Guardar** para descargar el PNG. Si el navegador admite archivos en el menú de compartir también verás **Compartir**.
6. Al salir se recuperan la vista de navegación, la iluminación anterior y la pausa que tenías al entrar. Los segundos navegados durante la toma sí cuentan.

| Óptica en tableta | Dos posiciones siguiendo al barco |
| --- | --- |
| ![Focal de la vista del patrón y rejilla sobre la proa](optica.jpg) | ![Desplazamiento entre dos marcas de cámara](ruta.jpg) |

Hay hasta 24 marcas por combinación de zona, barco y cámara. La ruta y su formato quedan en este navegador si admite almacenamiento local. La duración va de 2 a 90 segundos. El selector de navegación permite un cuarto, media, una o dos veces la velocidad. El guardado de una ruta de cámara aún no incluye la derrota del barco, la meteorología ni el estado de la partida.

## Dos fotografías del mismo instante de la simulación

| De cubierta, 16:9 | De través, 9:16 |
| --- | --- |
| [![Cubierta, jarcia y ladera desde la rueda de estribor](horizontal.webp)](horizontal.webp) | [![El Kraken navegando junto al vano con la cámara libre](vertical.webp)](vertical.webp) |

Copias reducidas para esta página. El juego también exporta 4:5, 1:1 y 21:9. La captura horizontal original mide 2560 × 1440 y la vertical 1440 × 2560. En la prueba táctil de Chromium se guardaron las dos seguidas, sin interfaz y sin cambiar la posición del barco. Los archivos de la prueba salieron del lienzo WebGPU. [Vídeo por secuencia de fotogramas](../rande-video/).

## Comprobaciones del 1 de enero de 2027

- WebGL 2 en 852 × 393 y WebGPU en 1024 × 708, ambos por software. Se probaron dos marcas, reproducción, iluminación, salida, espera de 3,9 s con el menú de cámaras abierto en pausa, vuelta al modo cine y conservación de la ruta.
- En nueve tamaños de pantalla, de 320 × 568 a 1440 × 900, se comprobaron cuatro paneles, los objetivos táctiles, dos descargas y el teclado. Antes, una ruta vertical volvía a mostrarse en horizontal. Se probó guardando 9:16 para seguir el barco y 4:5 en cámara libre. Ahora al reabrir cada ruta se recuperan tanto el formato como la resolución.
- Falta una prueba de compartir y guardar desde Safari y desde la app para iPad. La vista previa de la foto pertenece al juego.

Para repetir con Vite en el puerto 5173 y Chromium disponible en `CHROME_PATH`:

```sh
node --test tests/cinema*.test.mjs
node scripts/qa/cinema-controles.mjs
OUT=tmp/cine-gl SIZE=852x393 FAST=1 node scripts/qa/cinema-juego.mjs
OUT=tmp/cine-gpu SIZE=1024x708 WEBGPU=1 node scripts/qa/cinema-juego.mjs
```
