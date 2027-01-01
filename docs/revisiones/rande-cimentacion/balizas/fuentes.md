# Cómo localizar las cuatro luces

| Domaio hacia Vigo | Domaio hacia San Simón | Redondela hacia Vigo |
| --- | --- | --- |
| [![La señal roja sobre la defensa en 2010](fotos/oeste-farrangallo.png)](https://commons.wikimedia.org/?curid=52986598) | [![Escala en la cara posterior y óptica sobre el poste en 2021](fotos/escala-hombredhojalata.png)](https://commons.wikimedia.org/?curid=105304001) | [![Señal verde en la cara sur del vano en 2014](fotos/sur-juantiagues.png)](https://commons.wikimedia.org/?curid=41954226) |

Recortes de los originales, de izquierda a derecha. Las coordenadas se cuentan desde la esquina superior izquierda del original, empezando en cero. Cada recorte conserva la licencia de su imagen.

- [*Rande bajo el puente*](https://commons.wikimedia.org/?curid=52986598), farrangallo, 17 de julio de 2010, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). Región de 245 × 223 desde (2225, 2045). Se ve el bastidor anterior a la ampliación.
- [*Ponte de Rande en maio de 2021*](https://commons.wikimedia.org/?curid=105304001), HombreDHojalata, 13 de mayo de 2021, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Región de 238 × 154 desde (2160, 1748). La vista desde la orilla de Domaio enseña la cara posterior de la defensa nordeste.
- [*Bajo el puente de Rande*](https://commons.wikimedia.org/?curid=41954226), juantiagues, 22 de junio de 2014, [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/). Región de 526 × 412 desde (3370, 2380). Se ve la cara de canal de la defensa suroeste.

## Distinguir el poste de su sombra

La tapa oeste recibe luz en julio de 2023. Para situar las dos señales del este ayudan las tomas de 2024. Las imágenes de 2020 dan una segunda lectura del mismo punto.

| Domaio, norte arriba | Redondela, norte arriba |
| --- | --- |
| [![Las dos coronaciones de hormigón a los lados del tablero norte en la orto expedita](fotos/domaio-2024.jpg)](fotos/domaio-2024.jpg) | [![Las dos coronaciones a los lados del tablero sur en la orto expedita](fotos/redondela-2024.jpg)](fotos/redondela-2024.jpg) |

*PNOA LiDAR, ortoimagen expedita 2024 de la tercera cobertura. © Instituto Geográfico Nacional y Sistema Cartográfico Nacional. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [SCNE](https://www.scne.es/). Encuadres del servicio de mapas del IGN. Las imágenes sirven para medir. El juego genera los postes y sus acabados.*

Cada pareja comparte margen. En el modelo, W mira hacia Vigo y E hacia San Simón. El origen de cada defensa es su centro. El eje **u** avanza hacia el vano. **v** crece hacia Vigo en la margen de Domaio y hacia San Simón en la de Redondela. [Ejes del modelo](../../../../src/rande-balizas-site.ts). El margen es una estimación visual.

| Luz | u en m | v en m | Columna y fila | Margen estimado |
| --- | ---: | ---: | --- | ---: |
| NW | 2,7 | −2,5 | (528, 550) · [Domaio 2023](../vuelos/domaio.jpg) | ±0,8 m |
| NE | 4,0 | +0,4 | (887, 305) · [Domaio 2024](fotos/domaio-2024.jpg) | ±1 m |
| SW | 4,4 | 0 | (525, 420) · [Redondela 2023](../vuelos/redondela.jpg) | ±1 m |
| SE | 5,3 | −2,0 | (865, 274) · [Redondela 2024](fotos/redondela-2024.jpg) | ±1,2 m |

El poste nordeste ocupa entre 14 y 16 píxeles de ancho y entre 24 y 26 de alto en la foto de 2021. La distancia entre los chaflanes da unos 13 píxeles por metro. De ahí salen los 1,10 m de ancho y 1,90 m de alto del cuerpo pintado. El desenfoque admite varias secciones. Se ha elegido un prisma de esquinas recortadas. La escala de esa misma cara ocupa 6 a 8 píxeles de ancho y se distinguen unos 59 de altura. Una segunda lectura deja unos 35 píxeles de pared bajo los montantes de los 101 que se distinguen hasta el agua. La proporción aplicada a la coronación de 4,10 m sitúa el arranque a 1,42 m sobre el cero del juego. La [comparación con la foto](README.md) explica por qué retiramos cinco peldaños. El modelo usa 54 cm entre montantes y 11 peldaños a intervalos de 30 cm. La marea de la toma, el número de peldaños, los anclajes y las otras tres escalas son estimaciones.

## De la ficha a la carta del juego

El [inventario de balizamiento de la Autoridad Portuaria de Vigo](https://www.apvigo.es/es/paginas/balizamiento) da las cuatro referencias, sus colores, el carácter centelleante y el alcance nominal. Al entrar desde Vigo, la pareja roja queda a babor. La verde queda a estribor.

| Referencia APV | Defensa | Marca lateral | Alcance APV | Periodo | Altura focal | Verificación |
| --- | --- | --- | ---: | ---: | ---: | --- |
| 05100 | NW | Rojo · babor | 5 M | 1 s | 7 m | [Consulta puntual del IHM](https://ideihm.covam.es/encwms/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetFeatureInfo&LAYERS=ENC&STYLES=&CRS=EPSG:25829&BBOX=527748,4681416,528260,4682200&WIDTH=512&HEIGHT=784&FORMAT=image/png&QUERY_LAYERS=ENC&INFO_FORMAT=text/plain&I=221&J=171&FEATURE_COUNT=20) |
| 05105 | NE | Rojo · babor | 5 M | 1 s | 7 m | [Consulta puntual del IHM](https://ideihm.covam.es/encwms/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetFeatureInfo&LAYERS=ENC&STYLES=&CRS=EPSG:25829&BBOX=527748,4681416,528260,4682200&WIDTH=512&HEIGHT=784&FORMAT=image/png&QUERY_LAYERS=ENC&INFO_FORMAT=text/plain&I=303&J=177&FEATURE_COUNT=20) |
| 05110 | SW | Verde · estribor | 5 M | 1 s | 7 m | [Consulta puntual del IHM](https://ideihm.covam.es/encwms/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetFeatureInfo&LAYERS=ENC&STYLES=&CRS=EPSG:25829&BBOX=527748,4681416,528260,4682200&WIDTH=512&HEIGHT=784&FORMAT=image/png&QUERY_LAYERS=ENC&INFO_FORMAT=text/plain&I=185&J=547&FEATURE_COUNT=20) |
| 05115 | SE | Verde · estribor | 5 M | 1 s | 7 m | [Consulta puntual del IHM](https://ideihm.covam.es/encwms/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetFeatureInfo&LAYERS=ENC&STYLES=&CRS=EPSG:25829&BBOX=527748,4681416,528260,4682200&WIDTH=512&HEIGHT=784&FORMAT=image/png&QUERY_LAYERS=ENC&INFO_FORMAT=text/plain&I=268&J=556&FEATURE_COUNT=20) |

© Instituto Hidrográfico de la Marina. El [servicio de visualización del IHM](https://ideihm.covam.es/encwms/wms?service=WMS&request=GetCapabilities) permite contrastar el periodo y la altura focal de la ENC ES504165. La relación de 0,3 s encendida y 0,7 s apagada se usa como pauta de simulación. La fase común que se ve en el juego es una elección para la escena. La cota de 7 m se mide desde el nivel cero del juego. La marea cambia la altura aparente sobre el agua.

Consulta documental. Las posiciones del modelo proceden de las ortofotos. No se reproduce cartografía del IHM. Estas observaciones y la carta del juego carecen de validez para navegar.

## Vuelos para repetir la lectura

| Año | Margen norte | Margen sur | Resolución de origen | Uso |
| --- | --- | --- | ---: | --- |
| 2014 | [Domaio](https://www.ign.es/wms/pnoa-historico?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=PNOA2014&STYLES=&CRS=EPSG:25829&BBOX=527941,4681994,528077,4682058&WIDTH=1088&HEIGHT=512&FORMAT=image/jpeg) | [Redondela](https://www.ign.es/wms/pnoa-historico?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=PNOA2014&STYLES=&CRS=EPSG:25829&BBOX=527908,4681614,528044,4681678&WIDTH=1088&HEIGHT=512&FORMAT=image/jpeg) | 25 cm | El bastidor sobresale hacia el canal. |
| 2017 | [Domaio](https://www.ign.es/wms/pnoa-historico?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=PNOA2017&STYLES=&CRS=EPSG:25829&BBOX=527941,4681994,528077,4682058&WIDTH=1088&HEIGHT=512&FORMAT=image/jpeg) | [Redondela](https://www.ign.es/wms/pnoa-historico?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=PNOA2017&STYLES=&CRS=EPSG:25829&BBOX=527908,4681614,528044,4681678&WIDTH=1088&HEIGHT=512&FORMAT=image/jpeg) | 25 cm | Pasarelas y plataformas de la ampliación. |
| 2020 | [Domaio](https://www.ign.es/wms/pnoa-historico?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=PNOA2020&STYLES=&CRS=EPSG:25829&BBOX=527941,4681994,528077,4682058&WIDTH=1088&HEIGHT=512&FORMAT=image/jpeg) | [Redondela](https://www.ign.es/wms/pnoa-historico?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=PNOA2020&STYLES=&CRS=EPSG:25829&BBOX=527908,4681614,528044,4681678&WIDTH=1088&HEIGHT=512&FORMAT=image/jpeg) | 15 cm | Desaparecen las proyecciones anchas en la planta superior. |
| 2023 | [Domaio](https://www.ign.es/wms-inspire/pnoa-ma?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=OI.OrthoimageCoverage&STYLES=&CRS=EPSG:25829&BBOX=527941,4681994,528077,4682058&WIDTH=1088&HEIGHT=512&FORMAT=image/jpeg) | [Redondela](https://www.ign.es/wms-inspire/pnoa-ma?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=OI.OrthoimageCoverage&STYLES=&CRS=EPSG:25829&BBOX=527908,4681614,528044,4681678&WIDTH=1088&HEIGHT=512&FORMAT=image/jpeg) | 15 cm | La luz facilita leer el oeste. Las dos del este quedan en sombra. |
| 2024 | [Domaio](https://www.ign.es/wms/pnoa-historico?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=OrtoExpeditaLIDAR2024&STYLES=&CRS=EPSG:25829&BBOX=527941,4681994,528077,4682058&WIDTH=1088&HEIGHT=512&FORMAT=image/jpeg) | [Redondela](https://www.ign.es/wms/pnoa-historico?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=OrtoExpeditaLIDAR2024&STYLES=&CRS=EPSG:25829&BBOX=527908,4681614,528044,4681678&WIDTH=1088&HEIGHT=512&FORMAT=image/jpeg) | 25 cm | La luz facilita leer el este. Las dos del oeste quedan en sombra. |

Cada vista de esta tabla abarca 136 × 64 m en ETRS89, UTM 29N (EPSG 25829). Se pidieron 1088 × 512 píxeles. Los 12,5 cm de la imagen de salida no aumentan la resolución de la fuente. Las dos fotos de 2023 que se usaron para las marcas de poniente tienen [un encuadre más amplio](../fuentes.md).

PNOA 2014, 2017, 2020 y 2023, © Instituto Geográfico Nacional y Xunta de Galicia. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). [Servicio histórico](https://www.ign.es/wms/pnoa-historico?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetCapabilities) y [Servicio de máxima actualidad](https://www.ign.es/wms-inspire/pnoa-ma?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetCapabilities).
