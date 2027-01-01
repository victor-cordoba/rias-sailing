# Bajo Rande desde El Kraken

[![Rande después de la ampliación, con la orilla en primer plano](fotos/rande-cajones.jpg)](https://commons.wikimedia.org/?curid=105304001)

*Fotografía real de [HombreDHojalata](https://commons.wikimedia.org/?curid=105304001), mayo de 2021, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).* Fíjate en cómo los tirantes se abren hacia el borde de los tableros. En las capturas de cubierta los verás desde debajo. [Vista desde San Simón](../../VISUAL_REFERENCES.md) · [Créditos de las fotografías](../../ASSETS.md)

Tomas del 1 de enero de 2027 en Chromium con WebGL 2 por software. El barco, la marea, la posición, el viento y la hora se repiten a ambos lados. La cámara se mueve con el mismo mando **Rueda** en cada versión. La nueva se ha acercado al patrón y tiene otro campo de visión.

| 0.41.0 · Desde popa | Pruebas en `codex/bajo-rande` · Desde el puesto de estribor |
| --- | --- |
| ![La espalda del patrón tapa la rueda de estribor](rueda-antes.webp) | ![Manos sobre el aro y rumbo en la consola del Oceanis](rueda-ahora.webp) |
| ![El capitán, la mayor y el antiguo tablero con luz de puesta](ocaso-antes.webp) | ![Rande a través del aparejo, al levantar la mirada](ocaso-ahora.webp) |

La primera pareja corresponde al estudio de tarde y la segunda a la puesta. En ambas el centro del casco queda 97 m antes del eje del vano y el rumbo es 95,32°. La consola es una primera versión en pruebas. Con **A bordo** se sigue viendo al patrón desde atrás.

## La sombra llega más tarde

| 156 m después del eje | 178 m | 217 m |
| --- | --- | --- |
| ![Franja de sombra que cruza la mayor](borde.webp) | ![Velas, teca y ropa a la sombra](sombra.webp) | ![Vuelve la luz en cubierta y en las manos](sol.webp) |
| Empieza por la vela | Cubre el puesto de gobierno | La teca recibe el sol otra vez |

Tres posiciones del ensayo de tarde. Las horas, la elevación de la luz de cubierta y la marea determinan dónde termina la sombra. Las imágenes mantienen el segundo 27 para aislar la posición. La navegación interactiva sigue el reloj de la partida.

## Cómo repetir las tomas

Con el servidor de desarrollo abierto mediante `npm run dev`, desde otra terminal ejecuta

```sh
OUT=tmp/rande SIZE=1120x630 CALIDAD=2 node scripts/qa/rande-captura.mjs rueda ocaso borde sombra sol
OUT=tmp/rande-juego node scripts/qa/rande-juego.mjs
```

Los guiones admiten `CHROME_PATH`. Para cambiar de puerto, la prueba de encuadres usa `RIA_DEV_PORT` y el recorrido táctil usa `BASE` con la dirección completa acabada en barra. `WEBGPU=1` exige ese motor. Cada foto de control lleva al lado un JSON con la posición del ojo, el rumbo, el campo vertical, el tiempo y la marea. Para repetir la primera columna, apunta el guion de encuadres de la rama al servidor Vite de la versión anterior, en `2aa01b4c`.

[Puente en gris y con luz](../../revisiones/rande-estructura/) · [Tejados de Redondela](../../revisiones/rande-tejados/) · [Dos camiones y su eco](../../revisiones/rande-audio/) · [Vista desde San Simón](../../VISUAL_REFERENCES.md) · [Cómo se hizo](../../COMO-SE-HIZO.md#bajo-rande)
