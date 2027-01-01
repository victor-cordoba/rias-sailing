# La luz roja del dique de Cangas

Desde cubierta se veía un destello en el aire a la izquierda de una torre verde. El punto de la carta sí caía sobre la linterna roja de la foto aérea. Se ha trasladado la torre a ese punto, se ha reconstruido su perfil y se ha abierto el acceso por la barandilla del paseo.

| Antes | Ahora |
| --- | --- |
| ![En el juego aparecía una torre verde de planta cuadrada](antes-dia.jpg) | ![La torre cilíndrica, el armario y la cesta junto al paseo](ahora-dia.jpg) |
| ![Luz roja en el aire, separada de la antigua torre](antes-noche.jpg) | ![Destello sobre la óptica de la nueva torre](ahora-noche.jpg) |

## Dónde está la linterna

| Vista desde el paseo | Vista desde arriba |
| --- | --- |
| ![Fuste rojo y blanco, cesta con una cadena, óptica roja y farola gris separada](torre-real.jpg) | ![Punto rojo sobre el paseo, algo al sur del extremo de las piedras](orto-2023.jpg) |

[Ortofoto PNOA 2023 del IET](https://ideg.xunta.gal/servizos/rest/services/Raster/PNOA_2023/ImageServer/exportImage?bbox=518053%2C4678642%2C518143%2C4678722&bboxSR=25829&imageSR=25829&size=900%2C800&format=jpg&f=image). Cartografía cedida por © Instituto de Estudos do Territorio. Xunta de Galicia. Recorte de 90 × 80 m en ETRS89, UTM 29N, con el norte arriba. [Procedencia](../../../GEODATA.md#relieve-y-foto-de-la-xunta).

En la imagen de 900 × 800, el color rojo se reconoce cerca del píxel (550, 320). El [punto de la carta](../../../src/cangas-baliza-site.ts) cae en (548, 321) y las últimas piedras, en (548, 225). Se cuenta desde arriba a la izquierda. El muestreo es de 10 cm por píxel y el margen de posición, de unos metros. La señal está 9,7 m al sur del morro del juego. No se aprecia otra baliza sobre las piedras.

![Vista lateral del dique y la única torre roja en su extremo](dique-real.jpg)

Las dos fotos a ras de puerto son de Luis Miguel Bugallo Sánchez (Lmbuga), del 12 de junio de 2013. [Cangas. Galiza-36](https://commons.wikimedia.org/wiki/File:Cangas._Galiza-36.jpg) desde el paseo y [Cangas. Galiza-6](https://commons.wikimedia.org/wiki/File:Cangas._Galiza-6.jpg) desde el otro lado del dique, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). Copias reducidas, con su encuadre y licencia originales. Las vistas del juego y la segunda foto miran desde lados distintos.

## Qué debe reconocer el patrón

La [Autoridad Portuaria de Vigo](https://www.apvigo.es/es/paginas/balizamiento), consultada el 1 de enero de 2027, distingue tres señales.

| Número | Lugar | Color y ritmo | Alcance publicado |
| --- | --- | --- | --- |
| 04840 | Extremo del dique | Un destello rojo cada 5 s | 5 M |
| 04850 | Muelle | Dos destellos rojos y uno más cada 15 s | 1 M |
| 04855 | Muelle de pasaje | Un destello verde cada 4 s | 1 M |

El cambio se limita a la 04840. Se mantienen sus coordenadas, color, ritmo y texto de carta `Fl R 5s 5M`. [La cesta y el fuste](../../../src/cangas-baliza.ts) siguen las proporciones de la primera foto. El juego sitúa el centro de la lente a 6 m del piso y a 9,5 m de su cero. Es una estimación visual y la carta sigue sin altura focal declarada. El alcance de la lista es informativo. La escena no valida visibilidades para navegación real.

El rellano sobre la escollera es una solución del simulador para enlazar el punto de luz con la pasarela existente. Se conserva el codo, el morro y la franja de colisión. [Las pruebas](../../../tests/cangas-baliza.test.mjs) siguen el destello desde la carta hasta los datos de la luz en pantalla, verifican la abertura y llevan el ILCA y el Oceanis al pie de la torre y por fuera de las piedras. Con los mismos datos del puerto se cotejaron los 27 760 obstáculos y las 4569 entradas de silueta, idénticos antes y después.

## Cuánto ocupa el destello

![Dos recortes de la misma vista a una milla, con destello a la izquierda y apagado a la derecha](milla.png)

A una milla de la torre. Centro de ambas capturas WebGPU, ampliado tres veces. En la mitad izquierda el punto rojizo está justo por encima del agua.

El [halo](../../../src/night-lights.ts) de esta señal pasa de 7,68 a 1,60 m en el modelo de luz. El tamaño mínimo de su superficie sigue siendo de cinco píxeles. En la imagen se mide la franja horizontal que gana más de 20 niveles de rojo alrededor del centro al comparar dos JPEG. El degradado del borde hace que esa franja sea algo menor que la superficie de dibujo.

| Cámara | WebGL 2 | WebGPU |
| --- | ---: | ---: |
| Cerca, anchura del destello | 39 px | 39 px |
| Cerca, subida de rojo en el centro | 166 | 166 |
| A una milla, anchura | 4 px | 4 px |
| A una milla, subida de rojo en el centro | 81 | 83 |

Antes del cambio la franja cercana ocupaba unos 192 píxeles en WebGL 2. Ya se distingue la cesta tanto [con la luz encendida en WebGPU](ahora-webgpu.jpg) como [entre destellos en WebGL 2](ahora-oscuro.jpg). La torre tiene 1486 triángulos de cerca y 144 a partir de 540 m sin aumento. Las dos mallas ocupan 55 604 bytes de atributos e índices. El foco se sigue viendo cuando la torre sale del nivel de detalle a 3200 m.

## Volver a mirar

1 de enero de 2027, rama `codex/bajo-rande`. Comparación sobre `e584d9a5` con el cambio de la baliza aislado. [La cámara libre](../../../scripts/qa/cangas-baliza.mjs) mira al 237,89° desde 89,73 m en horizontal, con los ojos a 2,10 m y un campo vertical de 10°. El destello corresponde a 0,25 s y la fase oscura a 0,75 s. Para comprobarlo a una milla se usa una cámara al sureste, hacia el 302°, con 40° de campo vertical. Los fondos de ciudad cambian a medida que llegan las teselas. Quedan aristas en las piedras y un tramo de ladera muy oscuro en la primera toma.

Las parejas de arriba se tomaron con WebGL 2. El contraste se midió en Chromium por software en ambos motores, a 816 × 459. En WebGPU se lee el lienzo antes de que lo presente el navegador. La primera prueba de la escena detectó un formato de color incompatible con WebGPU. La torre y [el espaldón](../cangas-espaldon/) ya usan RGBA, con cuatro bytes por vértice. Son capturas fijas. Falta comprobar Safari en un equipo Apple.

```sh
node --test tests/cangas-baliza.test.mjs tests/night.test.mjs tests/carta.test.mjs
WEBGPU=0 node scripts/qa/cangas-baliza.mjs tmp/cangas-gl dia dique destello oscuro milla milla-oscuro
WEBGPU=1 node scripts/qa/cangas-baliza.mjs tmp/cangas-gpu dia dique destello oscuro milla milla-oscuro
```

Para obtener el antes, se puede apuntar `CANGAS_ROOT` a una copia de la base con sus dependencias y recursos y pedir solo `dia destello oscuro`. El ensayo crea y cierra su propio servidor Vite. Se pueden elegir el puerto y el navegador mediante `RIA_DEV_PORT` y `CHROME_PATH`.
