# Los miradores granates y los balcones del bloque ocre

Al mirar por encima de las naves del [Peirao de Salgueirón](../), se ven dos detalles que ayudan a reconocer esta esquina de Cangas. El bloque granate tiene miradores con carpintería verde. Entre ellos hay cuatro terrazas retranqueadas, con un toldo recogido en la inferior. En el ocre, las barras claras de los balcones se recortan sobre el hueco oscuro.

![Los miradores, las terrazas y el cuerpo de la azotea vistos desde el puerto en 2013](balcones-2013.webp)

[Cangas. Galiza-55](https://commons.wikimedia.org/wiki/File:Cangas._Galiza-55.jpg), de Luis Miguel Bugallo Sánchez (Lmbuga), 12 de junio de 2013. Recorte de 1000 × 544 píxeles desde (511, 268) del original de 1882 × 1255. Convertido a WebP bajo [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).

## Desde el dique y desde el agua

En ambas columnas ya se ha retirado la [copa que ocultaba la esquina](../copa/). La primera pareja usa la focal de 100 mm de la foto. La segunda lleva los ojos del patrón a 2,10 m sobre el plano de referencia.

| Antes | Ahora |
| --- | --- |
| ![En el dique, dos frentes de ventanas repetidas y una azotea lisa](../copa/webgl-ahora.webp) | ![Desde el mismo punto, el toldo, los miradores y las terrazas abiertas hacia el mar](peirao.webp) |
| ![Desde cubierta, la fachada ocre detrás de la nave de los ventanales estrechos](galeria-antes.webp) | ![Desde cubierta se ve la profundidad de los balcones entre los dos paños salientes](galeria.webp) |

El primer encuadre también se comprobó con WebGPU. Al comparar [la toma inicial](../copa/webgpu-ahora.webp) con [la nueva](peirao-webgpu.webp) se distinguen las mismas terrazas y huecos que con WebGL 2. La diferencia absoluta media entre los JPEG finales de los dos motores es del 0,27 % del rango de canal.

## Cómo leer la diferencia

La foto carece de posición de cámara. Mantenemos la [estimación desde el primer brazo del dique](../#de-la-foto-a-la-cubierta) para no corregir el encuadre a favor de un edificio. Las cifras de la foto son lecturas manuales sobre el recorte, convertidas a un cuadro de 960 × 640 píxeles. En el juego se proyectan las piezas de su malla con la cámara `peirao`. El origen en ambos casos es la esquina superior izquierda.

| Referencia | Foto, X e Y | Juego, X e Y |
| --- | ---: | ---: |
| Borde superior del mirador de esquina | 435, 187 | 428, 186 |
| Centro del toldo del balcón inferior | 330, 314 | 324, 286 |
| Centro del pasamanos más alto del ocre | 655, 217 | 600, 226 |

El mirador queda cerca de la posición de referencia. El toldo aparece unos 28 píxeles por encima y los balcones del ocre se ven 55 píxeles a la izquierda. La manzana del juego se divide en rectángulos. En la [cartografía del Catastro](https://ovc.catastro.meh.es/INSPIRE/wfsBU.aspx?SERVICE=WFS&REQUEST=GetFeature&VERSION=2.0.0&TYPENAMES=bu:BuildingPart&SRSNAME=EPSG:25829&BBOX=517565,4678380,517668,4678510,EPSG:25829) hay quiebros en ambas plantas. También cambia cuánto tapa la casa del paseo. El siguiente ajuste depende de identificar esos bordes y de una segunda vista con una posición de cámara conocida.

La foto permite contar las terrazas visibles. La altura de cada planta, el acabado del cristal, las partes que ocultan los tejados y los huecos de las azoteas son interpretaciones. La luz, la vegetación y la marea pertenecen a la partida.

## Construcción y coste

Los [paños granates](../../../../src/cangas-salgueiron-casas.ts) se crean en la misma malla que sus viviendas. Al llegar la tesela se cargan juntos el bloque y los miradores. El frente se abre hasta 1,14 m de profundidad en cuatro plantas. El cristal usa las ventanas del caserío, con reflejos y luz nocturna. En el [bloque ocre](../../../../src/cangas-salgueiron.ts) los seis forjados quedan entre dos paños salientes, con cuatro barras por balcón.

En el primer ensayo el frente completo ocupaba 414 piezas y superaba el límite de 360. Compartir los montantes y usar la cuadrícula de ventanas del puerto en los dos paños lo dejó en 356. También se corrigió una columna de vanos ciegos y se abrieron ventanas en los cuerpos retranqueados de la azotea.

| Medición aislada | Antes | Ahora |
| --- | ---: | ---: |
| Triángulos de las dos viviendas granates | 40 | 224 |
| Bytes de atributos e índices de esas dos viviendas por separado | 3440 | 19 264 |
| Mallas de instancias del puerto | 187 | 187 |
| Instancias del puerto | 42 739 | 42 756 |
| Triángulos de las instancias | 735 610 | 735 814 |
| Bytes de matrices, colores y atributos de instancia | 3 335 196 | 3 336 520 |
| Obstáculos del puerto | 27 773 | 27 773 |

La [prueba de las fachadas](../../../../tests/cangas-salgueiron-casas.test.mjs) lanza rayos al muro y al antepecho de las cuatro terrazas. Entre ambos hay 1,07 m. Comprueba la orientación de cada triángulo, un vuelo máximo de 54 cm en los miradores granates y más de 70 cm libres respecto al edificio del paseo en el bloque ocre. La medición de obstáculos compara todos los contactos de las dos versiones con la misma base.

En las tres parejas de capturas, la geometría visible de las casas aumenta en 184 triángulos. El contador conserva 63 dibujos y 62 texturas desde el dique, y 114 dibujos y 83 texturas desde cubierta. En esta última vista se cargaron 80 celdas antes y 81 después. En ambas se dibujaron 71.

## Repetir las tomas

Comparación del 1 de enero de 2027 en `codex/bajo-rande`. Se aísla Salgueirón sobre `b20597bc` con las tres cámaras de `b02f160a`, el frente de `77b02820` y la corrección de la copa de `4a0b61b7`. La copia nueva añade los paños de los dos bloques de `1491d252`. El Oceanis 34.1, la hora, la bruma y la óptica siguen la [ficha de cámaras](../#repetir-la-comparación). Las capturas proceden de Chromium con renderizado por software y se convierten a WebP sin recorte. La comparación no mide el rendimiento en equipos Apple.

Con `BASE` apuntando a la copia inicial y `ANTES` y `AHORA` a las dos copias aisladas, ejecutar desde la rama con las pruebas.

```sh
export SALGUEIRON=1 SIZE=960x640 ASENTAR=180 PINTADAS=2
RANDE_ROOT="$ANTES" node scripts/qa/rande-referencias.mjs /tmp/balcones-antes peirao galeria
RANDE_ROOT="$AHORA" node scripts/qa/rande-referencias.mjs /tmp/balcones-ahora peirao galeria
WEBGPU=1 RANDE_ROOT="$ANTES" node scripts/qa/rande-referencias.mjs /tmp/balcones-gpu-antes peirao
WEBGPU=1 RANDE_ROOT="$AHORA" node scripts/qa/rande-referencias.mjs /tmp/balcones-gpu-ahora peirao
node scripts/qa/cangas-salgueiron-medidas.mjs "$BASE" "$ANTES"
node scripts/qa/cangas-salgueiron-medidas.mjs "$BASE" "$AHORA"
node --test tests/cangas-salgueiron*.test.mjs
```
