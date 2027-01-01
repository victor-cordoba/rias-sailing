# Una vuelta completa por el pañol

| Mayor y foque del J/80 real | La vela única de un ILCA en Malta |
| --- | --- |
| [![S/Y Merenhuiske de través](../../../pruebas/bajo-rande/fotos/j80-traves.jpg)](https://commons.wikimedia.org/?curid=59608636) | [![ILCA navegando en Malta](../../../pruebas/bajo-rande/fotos/ilca-malta.jpg)](https://commons.wikimedia.org/?curid=110032051) |

*Fotos de Jukka from HELSINKI, Finland, 2016 ([CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)) y Vishnu saravanan22, 2020 ([CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)). [Fuentes de los aparejos](../../../ASSETS.md).*

## Dónde se atascaba

Al volver al Oceanis con la vela de regata, la galería se quedaba con la última foto del J/80. En la partida se compartía el mismo código para cambiar de pintura. La [prueba de cambio de velas](../../../../scripts/qa/rande-panol.mjs) reproduce el fallo en la sexta combinación de forma aislada. Antes del arreglo solo llegaba a guardar cinco imágenes.

[![Doce cambios de velas, en orden de lectura. Pasan por el pañol los dos cruceros, el ILCA y los tres diseños de spinnaker](doce.jpg)](doce.jpg)

*Materiales del juego en Chromium con WebGPU. Cada columna de tela es una muestra plana bajo la misma luz. Las [pruebas de forma de las velas](../../velas/) se hacen sobre el barco.*

1. Oceanis y J/80 con la vela clásica. El ILCA pasa del león a la bandera de Galicia.
2. El J/80 y el Oceanis visten la vela de regata. Después el J/80 iza el sol y el pulpo.
3. El Oceanis vuelve a la clásica. El J/80 cambia al diseño de Santiago y recupera el sol. El Oceanis repite la vela de regata.

## Qué cambió

Al desechar una textura, Three.js podía dejar sin referencia al muestreador de otro material. El [arreglo de la tinta](https://github.com/victor-cordoba/rias-sailing/commit/ae6f0c34) conserva las dos texturas de la vela y cambia las imágenes de la cara iluminada y del contraluz. El relieve del tejido, la transparencia y la deformación siguen a cargo del aparejo. Cada material libera sus recursos al desmontarse.

La serie completa pasó en [WebGL 2 con Mesa](webgl-mesa.json), [WebGL 2 con SwiftShader](webgl.json) y [WebGPU con SwiftShader](webgpu.json). En cada serie, las tomas 1 y 9, 6 y 12 y 7 y 11 volvieron a dar los mismos bytes. Los cambios de tinta sí se distinguieron. Después de probar los dos tejidos del spinnaker, la cuenta se mantuvo en 21 texturas. Son los recursos de este ensayo aislado.

```sh
WEBGPU=0 node scripts/qa/rande-panol.mjs /tmp/panol-gl
WEBGPU=1 node scripts/qa/rande-panol.mjs /tmp/panol-gpu
```

El [fotógrafo de la galería](../../../../scripts/galeria/fotos.mjs) comprueba los errores del motor y detiene la serie si el lienzo repite exactamente la foto anterior.
