# Los cuatro barcos de O Capitán do Carallo

| Barco | Estudio editable | Vista rápida para iPad | Referencias |
| --- | --- | --- | --- |
| J/80 · Percebe Salvaje | [Blender](../j80/J80.blend) | [USDZ](../j80/J80.usdz) | [J/Boats](../../docs/revisiones/j80-blender/) |
| ILCA 7 · Fariña | [Blender](Farina-ILCA7.blend) | [USDZ](Farina-ILCA7.usdz) | [Performance Sailcraft Australia](../../docs/revisiones/j80-blender/ilca.md) |
| Oceanis 34.1 · El Kraken | [Blender](El-Kraken-Oceanis-34-1.blend) | [USDZ](El-Kraken-Oceanis-34-1.usdz) | [Bénéteau](../../docs/revisiones/j80-blender/oceanis.md) |
| Cat 16 | [Blender](Cat-16.blend) | [USDZ](Cat-16.usdz) | [Hobie](../../docs/revisiones/j80-blender/cat16.md) |

Para mirar el barco desde un iPad, descarga el archivo USDZ y ábrelo en **Archivos → Vista rápida → Objeto**. La vista de objeto te permite girarlo sin tener que buscar espacio para una embarcación a escala real. Estas copias se han verificado con OpenUSD. La prueba física en iPad queda pendiente.

En Blender 4.3 abre una copia del estudio y lee el bloque de texto *LEEME*. Encontrarás las piezas ordenadas por colecciones, las texturas empaquetadas y cuatro cámaras. La clave de forma *Desventada* permite descargar el paño. La fuente de cada nombre y su licencia se guardan en el archivo. El viento y el recorrido de las escotas quedan fijos en la foto de estudio. En USDZ, las velas y los rótulos se guardan como mallas estáticas con los materiales simplificados. En el juego las velas reaccionan en tiempo real.

Los barcos son interpretaciones propias para el simulador. El [J/80](../j80/) puede devolver el nombre y la geometría de sus brazolas al juego. Para los otros barcos los cambios hechos en Blender se conservan en el archivo local. En el cliente se editan las inscripciones en [hull-names.ts](../../src/hull-names.ts).

## Revisar las velas

El [estudio de los cuatro aparejos](../../docs/pruebas/flota-velas/) compara la forma de los paños en el simulador. En Blender, selecciona *Mayor* o *Foque* y abre **Datos de malla → Claves de forma**. Mueve *Desventada* para ver cómo el controlador del objeto *Catavientos de mayor* o *Catavientos de foque* sigue la transición. Los mapas de normales usan la cuerda del paño en cada fila. La textura de rugosidad de los USDZ lleva las repeticiones del tejido incorporadas.

## Generar otro estudio

Usa las [dependencias y la luz de estudio](../j80/#regenerar-el-estudio-desde-los-constructores-del-juego). El ejemplo emplea el ILCA. Cambia `id` a `cat16`, `oceanis` o `j80` para las otras escenas.

```sh
id=ilca
work=art/j80/build/$id
CHROME_PATH=/usr/bin/chromium node scripts/blender/snapshot.mjs "$work" "$id"
cp art/j80/build/studio_small_09_1k.hdr "$work/"
blender -b --factory-startup --python-exit-code 1 --python scripts/blender/yard.py -- "$work" "$work/$id.blend"
blender -b "$work/$id.blend" --python-exit-code 1 --python scripts/blender/verify.py
python3 scripts/blender/quicklook.py "$work/$id.blend" "$work/$id.usdz"
```

Los estudios y los paquetes de Vista rápida permanecen en el repositorio privado. El juego descarga los mapas locales y construye la geometría con Three.js. La comprobación del paquete web rechaza archivos de Blender y USDZ.

Para comprobar la copia de iPad, usa el verificador de OpenUSD. El último comando produce seis primeros planos de los tres rótulos y un detalle de las Cíes sobre el foque del J/80. El encuadre y la luz de diagnóstico son fijos para que se pueda leer cada banda.

```sh
python3 scripts/blender/verify-usdz.py art/j80/*.usdz art/flota/*.usdz
WEBGPU=1 CHROME_PATH=/usr/bin/chromium node scripts/blender/marks.mjs
```

## Acabados y sombras de las cuatro cubiertas

El [detalle de la bañera](../../docs/revisiones/j80-blender/cubiertas.jpg) se obtiene con el mismo código de los barcos y una luz fija. Para regenerar los materiales, guarda en una carpeta de trabajo el ZIP **Plastic001** 1K JPG de ambientCG y los mapas **White Oak Veneer** 1K JPG de Poly Haven. Los dos programas comprueban las huellas de los ficheros antes de escribir los WebP. Las [licencias y fuentes](../../ASSETS.md) incluyen los enlaces.

```sh
node scripts/blender/polyester.mjs /ruta/Plastic001_1K-JPG.zip
node scripts/blender/veneer.mjs /ruta/white_oak_veneer
```

Después de regenerar el estudio con las órdenes del apartado anterior, vuelve a calcular la oclusión cuando cambien la cubierta o los herrajes fijos. El [atlas](../../src/deck-atlas.json) define las dimensiones en metros y píxeles. El cálculo sigue la geometría del barco y usa 24 rayos por muestra. La sombra móvil de la botavara y los paños se resuelve en el juego.

```sh
blender -b "$work/$id.blend" --python-exit-code 1 --python scripts/blender/contact.py -- "$work/contact.png"
name=contact-$id
if [ "$id" = j80 ]
then
  name=contact
fi
convert "$work/contact.png" -colorspace Gray -depth 8 -strip -quality 92 "public/j80/$name.webp"
```

Para comparar ambas rutas de dibujo, ejecuta desde la raíz las dos pasadas con la misma panorámica de estudio.

```sh
WEBGPU=1 node scripts/blender/cockpits.mjs art/j80/build/studio_small_09_1k.hdr art/j80/build/webgpu
WEBGPU=0 node scripts/blender/cockpits.mjs art/j80/build/studio_small_09_1k.hdr art/j80/build/webgl
```

## Ver los cuatro barcos a la misma escala

Desde la raíz del repositorio, con los cuatro estudios de la tabla en su sitio, ejecuta el comando siguiente. Usa una ruta de salida distinta para conservar modificaciones manuales.

```sh
blender -b --factory-startup --python-exit-code 1 --python scripts/blender/lineup.py -- art/j80/build/Flota.blend
```

Cada modelo conserva su escala en metros. La escena coloca la quilla, la orza o los timones sobre el suelo y usa una cámara ortográfica. El objeto vacío con el nombre del barco permite desplazarlo entero. La altura es la de la geometría del juego con los apéndices desplegados. Para guardar también una imagen, añade `art/j80/build/Flota.png 6` al comando. El último número indica las muestras por píxel de Cycles.
