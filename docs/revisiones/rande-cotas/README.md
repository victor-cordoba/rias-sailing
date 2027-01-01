# Dónde empiezan los 118,60 metros de Rande

[![Los dos pilonos de Rande vistos desde la ensenada de San Simón](../../pruebas/bajo-rande/fotos/rande-san-simon.jpg)](https://commons.wikimedia.org/?curid=201448171)

*[Ponte de Rande dende San Simón](https://commons.wikimedia.org/?curid=201448171), Bene Riobó, 24 de julio de 2026. [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). [Ficha de la copia](../../ASSETS.md).*

Primero hay que mirar el hueco bajo la calzada. Al [calibrar la cámara](../../VISUAL_REFERENCES.md) con la separación entre los apoyos, A Guía queda a la izquierda del vano central. Con esa perspectiva ya fija, las dos torres aún se quedaban cortas unos ocho píxeles en la imagen de 960 × 640.

| Antes · `c19c411d` | Ahora · `845cf804` |
| --- | --- |
| ![Coronación baja con la cámara ya orientada](../../pruebas/bajo-rande/contraluz/san-simon-dia.jpg) | ![Los pilonos llevan los tirantes a la altura del alzado original](ahora.jpg) |

El [alzado de Florencio del Pozo Frutos](https://web.archive.org/web/20160804201030id_/http://ropdigital.ciccp.es/pdf/publico/1978/1978_octubre_3162_01.pdf), en *Cimentación del puente de Rande*, revista de Obras Públicas, octubre de 1978, páginas 729 y 730, acota los 118,60 m **desde la zapata**. El arranque está a +9,50 m. La suma da +128,10 m respecto al cero de aquel plano.

Ahora [una misma cota](../../../src/rande-elevacion.ts) guía los fustes, las traviesas, la salida de los tirantes, el apoyo de los pórticos laterales, el balizamiento alto y la sombra sobre el mar. El tablero, el vano de paso y las colisiones conservan su posición. La relación exacta entre el cero del proyecto, la ampliación y la marea del día de la foto sigue sin determinar. Estas cifras sirven para modelar la silueta del juego.

## Repetir el encuadre

Con Vite en el puerto 5191, desde la raíz del proyecto, usar WebGL 2 y el [mismo campo vertical de 12,8096°](../../pruebas/bajo-rande/contraluz/san-simon-dia.json). El barco queda 60 m a espaldas del observador.

```sh
CHROME_PATH=/usr/bin/chromium MAPA=rias SIZE=960x640 CALIDAD=2 \
  node scripts/mapas/vistas.mjs docs/pruebas/bajo-rande/contraluz/san-simon-dia.json tmp/alzado san-simon-dia
node --test tests/rande-cotas.test.mjs tests/rande-detail.test.mjs tests/bajo-rande-luz.test.mjs tests/reflection-rande.test.mjs
```

La comparación usa el mediodía del juego. La luz difiere de la foto. Siguen a la vista la falta de contraste en la estructura a distancia y las bandas horizontales del agua.
