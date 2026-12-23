# J/80 · Percebe Salvaje

[Modelo editable](J80.blend) · [Vista 3D para iPad](J80.usdz) · [Otros barcos](../flota/) · [Pruebas en la ría](../../docs/revisiones/j80-blender/) · [Procedencia de los recursos](../../ASSETS.md)

![J/80 en el estudio de Blender](../../docs/revisiones/j80-blender/estudio.jpg)

El archivo se creó y verificó con Blender 4.3.2. Contiene el velero de ocho metros, su aparejo y quince imágenes empaquetadas, incluida la luz de estudio. La fuente Trade Winds va dentro del archivo con su licencia. Usa metros, con la proa hacia +Y y la vertical en +Z. Las proporciones son las del simulador. No es un plano de construcción.

## Personalizar una copia

Abre el archivo y guarda una copia con otro nombre. Las colecciones están numeradas.

1. **Casco y apéndices**. En el editor de sombreado del casco, el segundo color del nodo *Personalizar color* tiñe el acabado. El material *Cinta · azul de Prusia* controla la franja superior y las letras.
2. **Cubierta y herrajes**. El suelo usa fotografía de madera, normal OpenGL y rugosidad. Conserva el UV al ajustar las tablas. La base de tres vueltas de la escota está calculada para un tambor de 67 mm de radio.
3. **Brazolas**. Entra en modo Edición en *Brazola · estribor*. La de babor comparte la malla. En el atributo *Acabado* el rojo controla la luz de contacto y el verde la zona antideslizante.
4. **Jarcia y maniobra**. Los cabos proceden de la misma geometría que en el juego. Se han fijado con la mayor a −33°.
5. **Velas**. Selecciona *Mayor* o *Foque* y abre Datos de malla → Claves de forma. Mueve *Desventada* entre 0 y 1 para pasar del paño lleno al descargado. Las cintas de ambas caras siguen la clave de su vela. Son dos estados resueltos en el juego. Los cabos de la escena de estudio conservan su pose.
6. **Rotulación**. Edita el texto *Nombre de costado* con Tab. Se proyecta sobre ambas bandas. Para el juego usa una línea de hasta 18 caracteres. Comprueba que el texto siga dentro de la zona del adhesivo.
7. **Estudio**. Hay cuatro cámaras y un fondo curvo. La cámara *J/80 entero* está pensada para un render vertical. Oculta el estudio para reutilizar el barco sin luces, suelo ni cámaras.

## Volver al juego

El exportador pasa **el nombre y las brazolas** al cliente. Las velas siguen respondiendo al viento del simulador. Colores, otros textos y cambios libres del resto del modelo se conservan en la copia de Blender. El juego nunca descarga el archivo de trabajo. Para integrar una edición, ejecuta desde la raíz con el nombre de tu copia.

```sh
blender -b art/j80/MiBarco.blend --python-exit-code 1 --python scripts/blender/mould.py -- export
blender -b art/j80/MiBarco.blend --python-exit-code 1 --python scripts/blender/contact.py -- art/j80/contact.png
convert art/j80/contact.png -colorspace Gray -depth 8 -strip -quality 92 public/j80/contact.webp
npm run check
```

La segunda y tercera órdenes recalculan la sombra de contacto si cambió la forma de las brazolas. Para un cambio de nombre bastan la primera y la última. El juego refleja el molde de estribor e invierte el orden de los índices. Los vértices se redondean a 0,1 mm. Cada prueba comprueba el cierre de las dos piezas, sus normales, el asiento y la holgura de los winches.

## Regenerar el estudio desde los constructores del juego

Se necesitan Node 24, las dependencias del repositorio, Chromium, Blender 4.3 y, para las conversiones, ImageMagick con WebP. El siguiente proceso crea una escena nueva en la carpeta de trabajo. No importa las personalizaciones de tu copia.

```sh
npm ci
CHROME_PATH=/usr/bin/chromium node scripts/blender/snapshot.mjs
curl -fLsS https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/studio_small_09_1k.hdr -o art/j80/build/studio_small_09_1k.hdr
echo 'e7cfda5f4e98e623db12b8bfd0184e048488e4855d9c83e2751fb44a32e80c45  art/j80/build/studio_small_09_1k.hdr' | sha256sum -c -
blender -b --factory-startup --python-exit-code 1 --python scripts/blender/yard.py -- art/j80/build art/j80/build/J80.blend
blender -b art/j80/build/J80.blend --python-exit-code 1 --python scripts/blender/verify.py
```

El verificador reabre la escena guardada, mide el casco, revisa los mapas, interpola las velas y compara la exportación del molde con el JSON del cliente. Después prueba el cambio de nombre y de un vértice solo en memoria. La escala y el sentido longitudinal se comprueban con desplazamientos distintos para cada eje.

Para rehacer los mapas de madera, usa los originales JPG 1K del conjunto **Wood Table 001**. El generador valida los SHA-256 antes de leerlos. Los mapas de color se interpretan como sRGB. El de rugosidad, las normales y la oclusión usan datos lineales.

```sh
mkdir -p art/j80/build
for layer in diff rough nor_gl
do
  file="wood_table_001_${layer}_1k.jpg"
  curl -fLsS "https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/wood_table_001/$file" -o "art/j80/build/$file"
done
node scripts/blender/sole.mjs art/j80/build
```

Para regenerar las tramas de la flota, la lona usa los canales de color, altura y rugosidad de Rough Linen. La textura del acero se prepara con Metal009. Los generadores validan las huellas de los tres canales en cada caso.

```sh
for layer in diff disp rough
do
  file="rough_linen_${layer}_1k.jpg"
  curl -fLsS "https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/rough_linen/$file" -o "art/j80/build/$file"
done
node scripts/blender/weave.mjs art/j80/build
curl -fLsS 'https://ambientcg.com/get?file=Metal009_1K-JPG.zip' -o art/j80/build/Metal009.zip
node scripts/blender/metal.mjs art/j80/build/Metal009.zip
```

El mapa del poliéster se prepara con Plastic001. La [guía de la flota](../flota/#acabados-y-sombras-de-las-cuatro-cubiertas) describe el proceso y cómo reproducir los encuadres de las bañeras.

## Examinar el modelo en el iPad

Guarda [J80.usdz](J80.usdz) en Archivos. Al abrirlo en Vista rápida puedes ampliar y girar el barco. El modelo está a escala real e incluye la quilla. Para mirarlo sin buscar una superficie de ocho metros, elige la vista de objeto. Es una instantánea con las velas portando, sin el estudio ni los controles del simulador.

El conversor llama a Blender en segundo plano y lee las mallas evaluadas, incluidos los rótulos proyectados. Reduce los acabados a seis grupos y reemplaza los materiales de nodos por superficies USD Preview. La veta, el relieve de las tablas y la impresión de las velas están integrados en el paquete. La refracción, el barniz y el brillo no se reproducen de forma idéntica en todos los visores.

```sh
python3 -m pip install numpy usd-core
python3 scripts/blender/quicklook.py art/j80/J80.blend art/j80/build/J80.usdz
```

La copia distribuida se abrió de nuevo con OpenUSD 26.11. Se verificaron dependencias, escala, mallas y alineación de los ficheros dentro del paquete. Queda probarla en un iPad físico.
