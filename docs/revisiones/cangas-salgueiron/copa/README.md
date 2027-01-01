# La esquina entre el bloque granate y el ocre

Desde el dique de Cangas, la esquina granate se veía cubierta por una copa que alcanzaba la azotea. En la foto de 2013 se distinguen las ventanas de ambos bloques. Los dos vuelos de la Xunta permiten comprobar qué había entre ellos.

![En 2013 se ven los dos frentes de viviendas detrás de las naves](../salgueiron-real.jpg)

[Cangas. Galiza-55](https://commons.wikimedia.org/wiki/File:Cangas._Galiza-55.jpg), de Luis Miguel Bugallo Sánchez (Lmbuga), 12 de junio de 2013. Copia reducida bajo [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).

| PNOA 2014 | PNOA 2023 |
| --- | --- |
| ![El cruce y las fachadas vistos desde arriba en 2014](cruce-2014.jpg) | ![El cruce entre fachadas, en sombra en 2023](cruce-2023.jpg) |

Cartografía cedida por © Instituto de Estudos do Territorio. Xunta de Galicia. Recortes de 284 × 284 píxeles a partir de (481, 1025) de las [dos ortofotos de Salgueirón](../#cómo-se-identificó-el-solar). Norte arriba. Cada lado abarca unos 40,6 m. El centro de la copa del juego cae aproximadamente en el centro del recorte, en la esquina de la manzana. Ni la calle ni la cubierta dan cabida a una copa de 30 m.

## De dónde salía

La malla de vegetación sitúa el grupo en X −4836,5 y Z −1535,7. Según la proyección local de la carta son unos 517589 E, 4678423 N en ETRS89, UTM 29N. El punto cae en la franja del edificio de seis plantas `7582002NG1778S_part10` de la [Dirección General del Catastro](https://ovc.catastro.meh.es/INSPIRE/wfsBU.aspx?SERVICE=WFS&REQUEST=GetFeature&VERSION=2.0.0&TYPENAMES=bu:BuildingPart&SRSNAME=EPSG:25829&BBOX=517565,4678380,517668,4678510,EPSG:25829).

El [generador](../../../../scripts/costa/relieve/arboles.py) combina objetos elevados con píxeles verdes o muy oscuros. Una fachada en sombra puede pasar ese filtro. La zona próxima a la costa se agrupa en cuadros de 12 m y se desplaza el centro hasta 1,5 m por eje. Por eso contrastamos todo el entorno. El fichero de la tesela guarda una altura de 22 m para ese grupo. La variación del [lector](../../../../src/real-trees.ts) produce una altura de 26,1 m y un ancho de 30,0 m antes de la transformación de dibujo.

## Qué cambia en el juego

| Motor | Antes | Ahora |
| --- | --- | --- |
| WebGL 2 | ![Copa sobre la medianera con WebGL 2](../peirao-ahora.webp) | ![Esquina granate despejada con WebGL 2](webgl-ahora.webp) |
| WebGPU | ![Copa sobre la medianera con WebGPU](webgpu-antes.webp) | ![Esquina granate despejada con WebGPU](webgpu-ahora.webp) |

En ambos motores se despeja el segundo portal entre las columnas de píxeles 460 y 532. Al comparar las capturas JPEG de ambos motores con la corrección aplicada, la diferencia absoluta media es del 0,24 % del rango de canal. Es una comprobación de este encuadre en el equipo de pruebas. Queda pendiente contrastar los materiales en Safari y en pantallas móviles.

La [corrección](../../../../src/cangas-salgueiron-site.ts) se ejecuta al crear la malla medida de la tesela gallega 4-3. Conserva las primeras 2514 copas en el nivel de 64 m. A 8 y 32 m pasa de 5027 a 5026 instancias. Solo se omite el centro que coincide al decímetro con la esquina. Se mantienen la foto aérea, los ficheros geográficos, los contactos y las posiciones de los demás árboles.

La [prueba en Node](../../../../tests/cangas-salgueiron-copa.test.mjs) carga el relieve y la tesela del juego, comprueba la suma de control del vuelo, recorre 8 → 64 → 32 m y compara posición y escala de cada instancia. Un cambio de vuelo obliga a revisar el cruce.

Las dos parejas usan la [cámara del dique](../#repetir-la-comparación) y el mismo ajuste del Oceanis 34.1 en Chromium por software el 1 de enero de 2027. La copia de partida es `b20597bc` con las cámaras de `b02f160a` y el frente de `77b02820`. Entre tomas del mismo motor solo cambia la exclusión de esa copa. Para repetirlas desde una misma base, se puede indicar en `RANDE_ROOT` la carpeta de cada copia.

```sh
export SALGUEIRON=1 SIZE=960x640 ASENTAR=180 PINTADAS=2
node scripts/qa/rande-referencias.mjs /tmp/cruce-webgl peirao
WEBGPU=1 node scripts/qa/rande-referencias.mjs /tmp/cruce-webgpu peirao
node --test tests/cangas-salgueiron-copa.test.mjs
```
