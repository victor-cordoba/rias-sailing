# El granito del dique de Cangas

Al acercarse al [espaldón](../cangas-espaldon/) se repetía una hilera de cantos lisos, inclinados hacia el mismo lado. En el agua brillaban incluso los bloques de la base. Ahora se distinguen las caras de rotura, las vetas de granito y una franja oscura que sigue el nivel del mar.

| Antes | Ahora |
| --- | --- |
| ![La fila de piedras redondeadas al pie del muro](antes.jpg) | ![Aristas, manchas y juntas desde el mismo punto a unos cuarenta metros](ahora.jpg) |
| ![Talud visto al través, con Cangas al fondo](antes-traves.jpg) | ![La nueva escollera y la transición al arranque en tierra](ahora-traves.jpg) |

| Marea a +1,20 m | Extremo de la escollera |
| --- | --- |
| ![Con la misma cámara y luz de la primera fila, el agua oculta las primeras piedras y oscurece las superiores](marea.jpg) | ![Dos hiladas cierran el morro a la derecha de la torre roja](morro.jpg) |

Las dos primeras filas son capturas WebGL 2. La tercera muestra el lienzo de WebGPU. La [piedra](../../../src/cangas-escollera.ts) usa las vetas de la costa y proyecta el grano de la roca en tres planos. La marea cambia el color y la rugosidad. El material aún se seca de inmediato al bajar la marea y entre los bloques del morro se ve parte del núcleo de hormigón.

## Desde el muelle de pasaje hacia Vigo

| Cangas, junio de 2013 | Vista del juego, cámara `foto` |
| --- | --- |
| ![La baliza a la izquierda, la escalera a la derecha y las laderas de Vigo detrás](../cangas-baliza/dique-real.jpg) | ![El mismo lado interior del dique con la costa opuesta al fondo](puerto.jpg) |

[Cangas. Galiza-6](https://commons.wikimedia.org/wiki/File:Cangas._Galiza-6.jpg), de Luis Miguel Bugallo Sánchez (Lmbuga), 12 de junio de 2013, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). Copia reducida con su encuadre y licencia originales. Se reutiliza la foto de la [revisión de la baliza](../cangas-baliza/).

El archivo original indica una Canon EOS 5D Mark II con objetivo de 100 mm. Sobre un sensor de 36 × 24 mm y sin recorte corresponderían a 13,69° de campo vertical. La foto conserva el formato 3:2. Desconocemos si está recortada y desde qué punto exacto se tomó.

![Foto aérea del puerto y sus pantalanes, con el dique en la parte inferior derecha](orto-2014.jpg)

[PNOA 2014 del IET](https://ideg.xunta.gal/servizos/rest/services/Raster/PNOA_2014/MapServer/export?bbox=517671%2C4678484%2C518271%2C4679084&bboxSR=25829&imageSR=25829&size=1200%2C1200&format=jpg&f=image). Cartografía cedida por © Instituto de Estudos do Territorio. Xunta de Galicia. [Procedencia](../../../GEODATA.md#relieve-y-foto-de-la-xunta). Recorte de 600 × 600 m en ETRS89, UTM 29N, reducido a 680 × 680 píxeles con el norte arriba.

El muelle de pasaje ofrece una línea de visión plausible desde el píxel (181, 291) de la ortofoto hacia el (495, 447), contando desde arriba a la izquierda. La cámara del juego mira al 120,49° desde (−4594, 4,80, −1940), a unos 309 m de la luz. Para encuadrar se usó la propia baliza. El centro de la parte roja ocupa aproximadamente el 31,6 % del ancho y el 41,3 % del alto en la foto, frente al 31,5 % y el 41,5 % en la captura. Es una referencia para repetir el plano. No constituye una validación independiente de las coordenadas.

La comparación revela varios límites. El dique del juego parece más bajo y termina más a plomo. En esta versión falta la escalera. La ladera del fondo pierde contraste y apenas se reconoce la ciudad. Hay que comparar también días cubiertos, porque el juego se fotografió con sol y la foto real tiene el cielo encapotado. Los pantalanes y los barcos tampoco coinciden.

## Comprobación del paso

El [recuento por vértices](../../../scripts/qa/cangas-escollera-medidas.mjs) considera las piezas grandes. Una sola punta que rebasa el límite cuenta una vez por bloque.

| Medida | Antes | Ahora |
| --- | ---: | ---: |
| Bloques grandes | 1735 | 1748 |
| Cota máxima sobre el cero del juego | 3,81 m | 3,31 m |
| Distancia máxima al eje del dique | 7,37 m | 6,84 m |
| Bloques que rebasan los 6,85 m de protección | 311 | 0 |
| Bloques que penetran en la losa a partir de 3,32 m | 38 | 0 |
| Bloques que asoman sobre el paseo a 3,50 m | 11 | 0 |

El [ensayo de geometría](../../../tests/cangas-escollera.test.mjs) comprueba también la piedra menuda, salvo el talud seco de arranque, y exige que los bloques del morro queden dentro de su cuadrado de 5,98 m de lado. Con los datos `vigo` y `harbours` coincidieron las huellas SHA-256 de los 27 760 obstáculos, las 4569 entradas de silueta y las matrices y colores de los otros 171 lotes de instancias. Son las cifras de esta comparación aislada, anterior al cambio del cargadero de Rande.

El [ensayo de navegación](../../../scripts/geo/passage.mjs) comprobó 981 secciones de la escollera y el paso exterior. La ida y vuelta a Cangas completó 174 854 pasos de simulación. La distancia mínima al centro de un disco del ferri fue de 63,53 m.

Se mantienen dos lotes para la piedra, con 32 triángulos por pieza. Las 13 piezas de la segunda hilada suman 416 triángulos y 988 bytes de matrices y colores. Las dos mallas de referencia añaden 1680 bytes de atributos e índices. Al través se midieron 110 llamadas de dibujo en ambas capturas WebGL 2 y las texturas pasaron de 87 a 88. Se reutilizan los dos mapas de roca de la costa. El de fracturas ocupa unos 768 KiB con sus niveles de detalle si aún no está en la memoria gráfica.

## Repetir las tomas

1 de enero de 2027, rama `codex/bajo-rande`. Para aislar la diferencia se comparó `f2383db8` con la misma base y los archivos `src/port.ts` y `src/cangas-escollera.ts` de `1568ee0a`. La [receta de cámara](../../../scripts/qa/cangas-escollera.mjs) fija los ojos a 2,10 m en el agua y a 4,80 m en el muelle, calidad 2, el reloj a 0,25 s y la marea a cero salvo en `marea-alta`. Se probaron cinco vistas en ambos motores y la comparación en formato 3:2 en WebGL 2. Son fotogramas de Chromium con SwiftShader. Quedan pendientes las pruebas en Safari sobre dispositivos Apple.

```sh
node --test tests/cangas-escollera.test.mjs
node scripts/qa/cangas-escollera-medidas.mjs
node scripts/geo/passage.mjs
WEBGPU=0 node scripts/qa/cangas-escollera.mjs tmp/cangas-gl cerca traves morro marea-alta puerto
WEBGPU=1 node scripts/qa/cangas-escollera.mjs tmp/cangas-gpu cerca traves morro marea-alta puerto
SIZE=816x544 WEBGPU=0 node scripts/qa/cangas-escollera.mjs tmp/cangas-foto foto
```

Ambos programas de revisión aceptan `CANGAS_ROOT` con la ruta a la copia que se quiera comparar, incluidas sus dependencias y recursos. Para las tomas se pueden elegir el puerto con `RIA_DEV_PORT` y el ejecutable de Chromium con `CHROME_PATH`.
