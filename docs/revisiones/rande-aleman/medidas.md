# El cargadero del Alemán a la salida de Rande

En la orilla de Redondela, unos 100 m al este del eje del puente, queda el arranque de hormigón del **cargadero del Alemán**. En la [foto de juantiagues desde el vano](https://commons.wikimedia.org/?curid=41954226) se distingue por encima de la defensa de la izquierda, delante de la ladera. En el juego hay copas y rocas en su lugar. Merece la pena recuperar los dos huecos bajo las vigas, la apertura de las patas y la pequeña caseta del extremo.

[![Los dos vanos del cargadero, su caseta y la antigua calzada de Rande al fondo](cargadero-6.jpg)](https://commons.wikimedia.org/?curid=30588901)

*[Cargadoiro de viga voadiza ou cantilever, do Alemán](https://commons.wikimedia.org/?curid=30588901) · [HombreDHojalata](https://commons.wikimedia.org/wiki/User:HombreDHojalata), 10 de enero de 2014 · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). JPEG de Commons a 1280 × 897, sin retoque ni recorte. [Original](https://upload.wikimedia.org/wikipedia/commons/1/1f/Cargadoiro_de_viga_voadiza_ou_cantilever%2C_do_Alem%C3%A1n.JPG). La foto enseña el costado oriental y precede a la ampliación de la AP-9.*

El [panel del Concello de Redondela, *Paisaxe histórica de Rande*](https://commons.wikimedia.org/?curid=136335851), relaciona este cargadero con Friedrich Wilhelm Cloos y fecha su inauguración en 1926. Explica que se conserva la base de hormigón y que la estructura de acero que avanzaba sobre el agua desapareció. El plano separa tres emplazamientos. Desde el puente hacia San Simón se suceden el cargadero del Alemán, la antigua fábrica del Alemán que acoge el museo Meirande y el cargadero de Coto Wagner. El arranque de Coto Wagner en `src/rande-cargadero-site.ts` dista unos 522 m del pórtico del Alemán.

## Dónde encaja

| Altura del puente y costa de Redondela, 2023 | Apoyos entre la vegetación, 2014 | Los dos largueros y el estribo de tierra, 2020 |
| --- | --- | --- |
| [![A la derecha de la AP-9, dos vigas en dirección al agua](pnoa.jpg)](pnoa.jpg) | [![Las dos vigas con travesaños y hueco central](2014.jpg)](2014.jpg) | [![Calvero en el arranque del cargadero y segundo apoyo](2020.jpg)](2020.jpg) |

Las imágenes tienen el norte arriba. El [detalle de 2023](cerca.jpg) y el [vuelo de 2024](2024.jpg) confirman que la estructura seguía allí después de la ampliación. Los vuelos difieren en la inclinación de la toma y en lo que deja ver la vegetación. La posición del extremo elevado puede variar varios metros entre ortofotos.

La tabla propone un eje desde tierra hacia el agua. **Acimut de juego 11,6°**. En el sistema local del puente el pórtico frontal cae en (417,96, −101,54), con la convención de `scripts/qa/rande-cimentacion.mjs`. En la cuadrícula del mundo ese mismo punto cae en 42,28454° N y 8,65972° O. Las coordenadas siguientes redondean un cálculo para repetirlo. El margen visual estimado es ±2 m en el estribo, ±4 m en el extremo libre y ±2° en el eje.

| Hito | Distancia desde tierra en m | UTM E, N en m · ETRS89 29N | Juego x, z en m | Altura del terreno en el juego |
| --- | ---: | ---: | ---: | ---: |
| Estribo de tierra | 0 | 528049,62 · 4681396,90 | 5614,78 · −4479,51 | 19,18 m |
| Pórtico intermedio | 14,5 | 528052,49 · 4681411,09 | 5617,70 · −4493,71 | 11,57 m |
| Pórtico frontal | 29 | 528055,35 · 4681425,29 | 5620,61 · −4507,92 | 8,51 m |
| Borde del voladizo | 31,5 | 528055,84 · 4681427,73 | 5621,11 · −4510,37 | 8,20 m |

Para reproducir el eje, `u` crece en metros hacia la ría y `v` hacia la playa de Meirande, al este. La escala es un metro por unidad del juego.

```js
const a = 11.6 * Math.PI / 180
const x = 5614.78 + u * Math.sin(a) + v * Math.cos(a)
const z = -4479.51 - u * Math.cos(a) + v * Math.sin(a)
```

### Cómo se ha medido

1. En los cuatro detalles de 800 × 1200 píxeles, las coordenadas de columna y fila se cuentan desde arriba a la izquierda. Se obtienen los metros UTM mediante `E = 528010 + columna/10` y `N = 4681470 − fila/10`. Se transforma de EPSG:25829 a EPSG:4258 y se aplica la cuadrícula de `scripts/costa/relieve/fuentes.py` y `src/terrain.ts`. En la vista general de 1600 × 1200 el extremo del cargadero está cerca de (1018, 600).
2. Se leen el estribo, el cruce de los dos travesaños con el eje y el borde del voladizo. En 2014 se aproximan a (397, 728), (426, 585), (457, 441) y (463, 414). En 2020 a (395, 736), (420, 611), (449, 476) y (453, 453). De ahí salen dos vanos próximos a 14–15 m y dos direcciones de 12° hacia la ría. El vuelo de 2023 da unos 11° y permite distinguir el hueco entre los largueros. En 2024 los árboles ocultan parte del borde este. La longitud aparente de todo el tablero va de unos 28 a 33 m. Se ha dado más peso al arranque visible en 2014 y 2020.
3. La [leyenda LiDAR de la Xunta](https://ideg.xunta.gal/servizos/rest/services/Elevacions/AlturaObxectos_PNOA09_10/MapServer/legend?f=pjson) da intervalos de altura sobre el suelo. Al muestrear las dos vigas en `u = 8…30` a cada metro y `v = −3, −2, 2, 3`, 87 de 92 muestras caen en el intervalo de más de 10 y hasta 15 m. El MDT de 2 m da unos 8,2–8,4 m de cota al pie del pórtico frontal y unos 23 m en la explanada de entrada, a cuatro metros del estribo hacia tierra. Se propone **22,9 ± 1,5 m** para la cara superior de las vigas, por continuidad con la explanada. Los intervalos pueden incluir ramas. La cota y los detalles verticales son estimaciones para el simulador.
4. En Node se ha leído el relieve de `vigo.b64` y `harbours.b64` mediante `coastField()`. Corresponde a la malla de 8 m cuyo origen es (4320, −6176). El escalón bajo el estribo se suaviza en esta malla. Conviene prolongar el macizo trasero hacia tierra unos seis metros y comprobar sus cuatro esquinas contra `height()`. El talud y las sondas pueden conservarse intactos.

## Qué ver desde la cubierta

- **Desde el vano.** La vista `bajo` de 960 × 720 tiene el ojo en (5553,92, 2,42, −4854,55), apunta a (5539,53, 32, −4732,36) y abre 44° de campo vertical. La envolvente prevista del cargadero, antes de tener en cuenta las oclusiones, abarca las columnas 174–237 y las filas 512–560. La caseta queda cerca de (192, 513). La defensa del este queda delante de parte del pie.
- **Desde la foto de 2014.** [Bajo el puente de Rande](https://commons.wikimedia.org/?curid=41954226), [juantiagues](https://www.flickr.com/photos/juantiagues/14651872996/), 22 de junio de 2014, [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/), ya figura en `docs/pruebas/bajo-rande/fotos/rande-2014.jpg`. En esa copia a 960 × 720 la silueta se aprecia alrededor de las columnas 280–333 y las filas 500–530. La posición del fotógrafo y la marea son desconocidas. El cambio de encuadre y la ampliación impiden superponer ambas imágenes directamente.
- **Tras pasar el puente.** Para comparar el frente desde el agua, ojo (5700, 2,42, −4665), objetivo (5618, 16, −4495), campo vertical 18°. Para compararlo de costado con la fotografía de HombreDHojalata, ojo (5860, 2,67, −4600), objetivo (5621, 14, −4509), campo vertical 17°. Son posiciones de ensayo. La malla da −2 m en ambas, valor del cierre de la superficie. No son sondas.

## Geometría y vegetación

- Conservar dos vanos abiertos. La vista cenital sugiere un ancho exterior de unos 8,2 m, un hueco de unos 1,7 m y dos travesaños de ancho cercano a 12,5 m. En la foto lateral el canto de las vigas ocupa cerca de un quinto de la distancia entre apoyos. Como punto de partida, unos 2,8 m de canto con refuerzo inferior y 3,4 m en la cabeza del pórtico. Los fustes se abren ligeramente al bajar, con cartelas junto al dintel.
- El extremo conserva una plataforma volada con barandilla y caseta pequeña. Por proporción con el vano se sugiere una caseta de unos 1,6–2,0 m de altura. La imagen de 2014 muestra un muro de mampostería con una terraza y matorral delante de los apoyos. Conviene dejar visible la luz entre ellos. El metal desaparecido que llegaba al mar queda fuera de la reconstrucción.
- Las dos tomas de 2014 muestran manchas de lavado oscuro, aristas claras, verdín y un intradós bastante más sombreado que la cara lateral. Conviene mantener el hormigón envejecido más oscuro que el del puente. A 350 m, los huecos del pórtico y la caseta predominan sobre los detalles de la baranda.
- En `casas-6-2.bin` el centro más próximo al apoyo intermedio dista 91,9 m. `buildPort()` contiene diez arbustos y dos rocas con centro en la franja `−6 ≤ u ≤ 39` y `|v| ≤ 9`, sin un cuerpo del cargadero. `src/domaio.ts` corresponde a la orilla norte. La geometría de Coto Wagner se mantiene independiente.
- En `woodlots.ts`, `stands()` para (5020, −5040, 7400, −3300) con los colores de `ria.webp` sitúa copas junto a (5616,30, −4500,72), (5625,73, −4513,65) y (5622,47, −4482,50). Las dos primeras llegan a unos 16 y 14 m, la última a 31 m. Conviene comprobarlas en la escena antes de ajustar nada. Si alguna cruza el hormigón, seleccionar por posición después de generar las copas para conservar la semilla y la distribución del resto del monte.

## Cartografía y atribución

Las medidas proceden de las mismas fuentes que el proyecto. Se han descargado recortes pequeños, sin reprocesar la costa.

- [Vista general de 2023](https://ideg.xunta.gal/servizos/rest/services/Raster/PNOA_2023/ImageServer/exportImage?bbox=527800%2C4681280%2C528200%2C4681580&bboxSR=25829&imageSR=25829&size=1600%2C1200&format=jpg&f=image) · [Detalle de 2023](https://ideg.xunta.gal/servizos/rest/services/Raster/PNOA_2023/ImageServer/exportImage?bbox=528010%2C4681350%2C528090%2C4681470&bboxSR=25829&imageSR=25829&size=800%2C1200&format=jpg&f=image) · [MDT2 PNOA 2009–2010](https://ideg.xunta.gal/servizos/rest/services/Elevacions/Mdt2_PNOA09_10/ImageServer/exportImage?bbox=528010%2C4681350%2C528090%2C4681470&bboxSR=25829&imageSR=25829&size=40%2C60&format=tiff&f=image&pixelType=F32&noData=-9999&interpolation=RSP_NearestNeighbor) · [Altura de objetos PNOA 2009–2010](https://ideg.xunta.gal/servizos/rest/services/Elevacions/AlturaObxectos_PNOA09_10/MapServer/export?bbox=528010%2C4681350%2C528090%2C4681470&bboxSR=25829&imageSR=25829&size=80%2C120&format=png&f=image&transparent=false). Cartografía cedida por © Instituto de Estudos do Territorio. Xunta de Galicia.
- [PNOA 2014](https://www.ign.es/wms/pnoa-historico?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=PNOA2014&STYLES=&CRS=EPSG:25829&BBOX=528010,4681350,528090,4681470&WIDTH=800&HEIGHT=1200&FORMAT=image/jpeg) y [PNOA 2020](https://www.ign.es/wms/pnoa-historico?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=PNOA2020&STYLES=&CRS=EPSG:25829&BBOX=528010,4681350,528090,4681470&WIDTH=800&HEIGHT=1200&FORMAT=image/jpeg) · © Instituto Geográfico Nacional y Xunta de Galicia. [Ortoimagen expedita PNOA LiDAR 2024](https://www.ign.es/wms/pnoa-historico?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=OrtoExpeditaLIDAR2024&STYLES=&CRS=EPSG:25829&BBOX=528010,4681350,528090,4681470&WIDTH=800&HEIGHT=1200&FORMAT=image/jpeg) · © Instituto Geográfico Nacional y Sistema Cartográfico Nacional. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [SCNE](https://www.scne.es/). Las imágenes de detalle se han pedido con 10 cm por píxel. El remuestreo de los vuelos de 15 o 25 cm no añade resolución.
- El [panel de Turismo de Redondela](https://commons.wikimedia.org/?curid=136335851) fue fotografiado por [HombreDHojalata](https://commons.wikimedia.org/wiki/User:HombreDHojalata) en agosto de 2023, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Sirve como fuente histórica.

Estas medidas orientan la recreación del paisaje en el juego. No sirven para navegar.
