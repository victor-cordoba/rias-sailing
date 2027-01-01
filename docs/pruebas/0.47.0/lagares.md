# La desembocadura del Lagares en Vigo

## La curva del río y el puente

![El Lagares sale a la ría entre el arenal de Samil y las casas de la orilla de Coruxo. El puente cruza el río al sur del campo de fútbol.](lagares-xunta.jpg)

*El Lagares rodea el extremo de la playa de Samil. En la galería, el ILCA navega hacia el interior por el paso estrecho entre la arena y las casas. El puente queda río arriba.*

Ortofoto PNOA 2023. Cartografía cedida por © Instituto de Estudos do Territorio. Xunta de Galicia. [Servicio del IET](https://ideg.xunta.gal/servizos/rest/services/Raster/PNOA_2023/ImageServer) · [JPEG de la zona](https://ideg.xunta.gal/servizos/rest/services/Raster/PNOA_2023/ImageServer/exportImage?bbox=518010%2C4672180%2C518460%2C4672670&bboxSR=25829&imageSR=25829&size=900%2C980&format=jpg&f=image) · [Condiciones de la Xunta](https://mapas.xunta.gal/es/aviso-legal) compatibles con [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). El servicio generó la vista cenital al tamaño solicitado. Se conserva tal cual, sin marcas ni retoques. El [mosaico del IGN](https://www.ign.es/wms-inspire/pnoa-ma?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetFeatureInfo&CRS=EPSG%3A25829&LAYERS=OI.MosaicElement&BBOX=518010%2C4672180%2C518460%2C4672670&WIDTH=900&HEIGHT=980&FORMAT=image%2Fjpeg&STYLES=&QUERY_LAYERS=OI.MosaicElement&I=330&J=466&INFO_FORMAT=application%2Fjson) da julio de 2023 y 15 cm para este punto. La copia de 900 × 980 píxeles tiene 50 cm por píxel, con el norte arriba.

## Diez centímetros bajo la arena

| Cámara bajo la playa en la primera toma | Fariña navegando en el cauce |
| --- | --- |
| [![Las toallas y la sombrilla parecen flotar por encima del agua](lagares-margen.jpg)](lagares-margen.jpg) | [![Gabi gobierna el Láser hacia el puente desde la boca del río](../../galeria/lagares.jpg)](../../galeria/lagares.jpg) |

El primer plano situaba la cámara a tres metros sobre el mar, pero la arena subía hasta 3,106 m. Desde ahí se veía el reverso de la playa. El casco se encontraba bajo 3,50 m de terreno. Las toallas de la playa estaban en su sitio.

El segundo plano mantiene a Gabi y su vela Solpor. El barco avanza a 4,8 nudos con 17° de escora. El ojo está a 2,65 m sobre el agua. La altura de terreno es cero en ambos puntos y el [ensayo de contacto](../../../src/navigation.ts) deja libres las tres sondas del casco. También quedan libres entre veinte metros a popa y quince metros a proa siguiendo el rumbo del barco.

El [guion de fotografía](../../../scripts/galeria/fotos.mjs) comprueba el casco y el ojo antes de guardar la imagen. Repetimos el cálculo de relieve para las 61 posiciones de la galería. Solo esta necesitó moverse.

### Cómo localizar la toma

Con la esquina superior izquierda como origen, las posiciones aproximadas en la ortofoto son las siguientes.

| Punto | X y Z del juego, m | Este y norte en ETRS89 UTM 29N, m | Píxeles desde la izquierda y arriba |
| --- | --- | --- | --- |
| Cámara | −4270,59 · 4451,13 | 518171,5 · 4672446,6 | 323 · 447 |
| ILCA | −4267 · 4461 | 518175,1 · 4672436,8 | 330 · 466 |
| Centro del puente | −4164 · 4615 | 518278,8 · 4672283,3 | 538 · 773 |

La cámara de la galería apunta al sursureste, a 160°. La proa está a 143°. El centro del puente queda a 195,5 m del ojo y a 147°, unos 13° a la izquierda del eje. La ribera puede ocultarlo. La arena se desplaza y el paso casi se seca en bajamar. El fondo del juego es simulado. Esta imagen sirve para situar el cauce y los márgenes, sin acreditar el calado ni el gálibo.

Para reproducir el cálculo se usan la toma `lagares` de `docs/galeria/tomas.json`, el encuadre final de `scripts/galeria/fotos.mjs`, el origen de Vigo de `src/world.ts`, la escala de `src/terrain.ts` y el puente de `src/lagares-site.ts`.

## El litoral de A Calzoa

![Arena clara, rocas oscuras y algas junto al paseo de A Calzoa. La bruma cubre la ría.](barcas.jpg)

*En A Calzoa, también llamada praia das Barcas, las rocas asoman entre la arena y el agua bajo la bruma. Esta vista mira hacia el oeste por la costa de Coruxo. El río queda fuera del encuadre.*

[Harpagornis](https://commons.wikimedia.org/wiki/User:Harpagornis), [*Playa de Barcas*](https://commons.wikimedia.org/wiki/File:Playa_de_Barcas.jpg), 23 de marzo de 2014. [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). [Original](https://upload.wikimedia.org/wikipedia/commons/8/85/Playa_de_Barcas.jpg) de 1024 × 768 píxeles, sin recorte ni retoque. Las adaptaciones de esta foto deben mantener la licencia o una compatible.

El encuadre es una referencia de ambiente. El [topónimo](https://gl.wikipedia.org/wiki/Praia_da_Calzoa), las palmeras junto al aparcamiento, la pasarela sobre la carretera y los dos salientes rocosos del [vuelo de 2014 del IET](https://ideg.xunta.gal/servizos/rest/services/Raster/PNOA_2014/MapServer/export?bbox=517680%2C4672000%2C517980%2C4672200&bboxSR=25829&imageSR=25829&size=1200%2C800&format=jpg&f=image) permiten estimar la zona de observación a unos 400 m al suroeste de la posición del ILCA. El autor no aporta coordenadas de cámara ni rumbo. La orientación es aproximada.
