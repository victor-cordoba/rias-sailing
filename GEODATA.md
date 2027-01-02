# Geodatos de la ría de Vigo

## Fuente activa de la versión 0.2

[Commit de recursos 58c8107](https://github.com/victor-cordoba/rias-sailing/tree/58c810793f285699a9a37633d5eaae543f67aeb4/geodata/vigo) en la rama independiente `datos/ria-vigo-3d`. El trabajo continúa en la rama de desarrollo. Los ZIP se leen desde una segunda copia dispersa y se extraen juntos, sin incorporar originales en la aplicación.

[Extracción](https://github.com/victor-cordoba/rias-sailing/actions/runs/50856054236) con Python zipfile y ZIP_LZMA en una misma carpeta temporal, CRC y SHA-256. Trece ficheros únicos y cinco duplicados idénticos. Inventario sin ausencias ni incidencias. [Comprobación interna y de servicios](https://github.com/victor-cordoba/rias-sailing/actions/runs/50856345483). Se validaron también las ocho huellas internas y las once consultas de `probar-fuentes.py` desde GitHub Actions. Todas recibieron HTTP 200 con contenido compatible. Son cuatro muestras PNOA, MDT05, EMODnet regional, foto de Rande, viento, dos mareas e índice de costa. Las once también figuran como correctas en `acceso-desde-work.json`. El endurecimiento de las comprobaciones de cobertura, fecha y licencia sigue siendo necesario.

El manifiesto registra la consulta el 22-12-2026. Las comprobaciones de este entorno llevan fecha UTC 21-12-2026. Se conserva la fecha declarada por el paquete, sin asumir que sea el año de vuelo ni modificar el reloj del simulador.

| Sector | Extensión y fuente de altura | Ortofoto y georreferencia | Malla original sin plano de agua |
| --- | --- | --- | --- |
| Vigo, Cangas, Rande | 16 × 10 km · MDT05 de 3200 × 2000 | JPEG 4000 × 2500 de 4 m por píxel y JGW | 180093 vértices y 355184 triángulos a 25 m |
| Ría y Cíes | 40 × 32 km · MDT25 de 1600 × 1280 | JPEG 4000 × 3200 de 10 m por píxel y JGW | 303787 vértices y 601194 triángulos a 50 m |

### Procesamiento

El [workflow de geodatos](.github/workflows/geodata.yml) se lanza manualmente y genera un artefacto de revisión sin permisos de escritura. Se fija el commit de origen. Se comprueba la suma externa desde geodata/vigo y la interna desde Ria-de-Vigo. Se leyó el código de pruebas de esta revisión antes de ejecutarlo. Para futuras revisiones repetir la inspección. No descargar estos originales en cada partida.

```sh
python3 -m pip install rasterio numpy pillow
python3 -m unittest discover -s scripts/geo -p test_import_work.py
python3 scripts/geo/import_work.py "$RECURSOS"/Ria-de-Vigo-3D-*.zip --readme
# Usar como RIA la carpeta Ria-de-Vigo bajo la ruta temporal del informe.
(cd "$RIA" && sha256sum -c SHA256SUMS)
python3 scripts/geo/fuse.py "$RIA" output
python3 scripts/geo/verify.py output/vigo.b64 --geojson /tmp/ruta-qa.geojson
```

1. [fuse.py](scripts/geo/fuse.py) lee los atributos POSITION del nodo Terreno de ambos GLB, excluye Agua_provisional y contrasta las cabeceras de los GeoTIFF. EPSG:25829, origen de los GLB E 524000 N 4679000, X este, Y arriba, Z sur. JGW con origen en centro de píxel. Conversión a esquina antes del remuestreo.
2. Rasterio y GDAL remuestrean altura y color a la misma rejilla equirectangular de juego. Referencia 42,244° N y 8,728° O, aproximadamente E 522440,14 N 4676903,65. 111195 m por grado de latitud. La longitud se escala por el coseno de la latitud inicial. Convergencia y escala locales pendientes de ajustar para objetos situados manualmente.
3. En interior se combinan MDT y alturas del GLB al 70/30. Bajo 6 m se prioriza el MDT. Se suaviza el relevo de fuentes interiores en 200 m y se elige una sola máscara costera. El umbral de 0,25 m y los faldones de costa son aproximaciones gráficas, sin significado batimétrico. El cero del MDT no se equipara al hidrográfico.
4. [Primera derivación](https://github.com/victor-cordoba/rias-sailing/actions/runs/50856984581). 1217 × 961 vértices a 32 m, X entre −22016 y 16896, Z entre −14848 y 15872. Cobertura recortada de 38,912 × 30,720 km. Una rejilla VIG1 comprimida de 373257 bytes antes de base64, huella SHA-256 del archivo de texto `9b8c17e3f9cab2e0bf0f6a00fbf325e0bbc1746ba1aedc5d1ef81471e0d745f4`. El navegador descarga las alturas de una vez. La carta y las colisiones usan los triángulos de máxima resolución. En el render se usan pasos de 32, 64 y 128 m y costuras de borde de 32 m.
5. La textura común WebP tiene 16 m por píxel. Las once teselas adicionales de 4096 m de lado usan 4 u 8 m por píxel de salida según zona. Algunas remuestrean originales de 10 m y no crean detalle nuevo. Se solicita cada tesela cuando su centro queda a 4,9 km o menos, reutilizándola en memoria. Se sustituye el mar de la ortofoto por agua simulada. Faltan texturas comprimidas para GPU, gestión de memoria por distancia, origen flotante y transición visual gradual.
6. El 42,6 % de los vértices de la rejilla son agua. La prueba del 21-12 enlazó San Simón → Rande → Vigo → Cangas → Rodas con una celda de margen. Es conectividad geométrica de la máscara del terreno, sin acreditar batimetría ni la travesía jugada.

### Relieve y foto de la Xunta

Los parches `VIG2` parten del relieve de 2 m y de la ortofoto de 2023 (15 cm) del Instituto de Estudos do Territorio. [fuentes.py](scripts/costa/relieve/fuentes.py) los descarga por zonas en la rejilla del juego y [baiona.py](scripts/costa/relieve/baiona.py) deriva cada parche. `VIG2` guarda decímetros sobre −10 m, con una pendiente sumergida inventada que solo sirve para situar la orilla. No es batimetría.

Costa da Vela, Cabo Home y Punta Couso tienen tres parches de 8 m en `src/cabos.b64`, y las laderas de las Cíes por encima de 4 m pasan al mismo relieve de 2 m. Se conservan la orilla de las islas, el Lago y San Martiño. [cabos.py](scripts/costa/relieve/cabos.py) genera ambos.

Los edificios de 36 teselas de costa salen de [casas.py](scripts/costa/relieve/casas.py): cada cuerpo de las alturas de objetos se ajusta a un rectángulo de 10 bytes con su altura y el color de su tejado. Se descartan copas de árbol y peñascos, así que puede faltar alguna casa aislada y sobrar alguna roca. Las ventanas y fachadas son inventadas. [teselas.py](scripts/costa/relieve/teselas.py) prepara la foto de cada tesela a 1536 píxeles y [coruxo.py](scripts/costa/relieve/coruxo.py) el mapa de vegetación de Coruxo. Estas fotos sustituyen a los antiguos `3-4.bin`, `4-4.bin` y `4-5.bin`, cuyos procesos se conservan abajo como referencia histórica.

El arbolado de esas teselas sale de [arboles.py](scripts/costa/relieve/arboles.py): copas del vuelo de alturas de 2009-2010 y verde oscuro de la foto de 2023. La altura de las plantas posteriores al vuelo es estimada. [rocas.py](scripts/costa/relieve/rocas.py) marca roca donde el relieve de 2 m es rugoso y arena donde es liso; el tamaño y el giro de cada piedra son aproximados.

El cauce del Lagares, su puente y el muro del campo de fútbol se trazaron a mano sobre un recorte de la misma foto a 20 cm y sobre el relieve de 2 m, que da la lámina del río a 0,5 m y los viales a unos 4,9 m. La profundidad del cauce es inventada.

Cartografía cedida por © Instituto de Estudos do Territorio. Xunta de Galicia.

### Licencia y atribución

Obra derivada de PNOA Máxima Actualidad, MDT05 y MDT25, servicios IGN consultados el 22-12-2026 según el manifiesto de Work. CC BY 4.0 scne.es · IGN y Xunta de Galicia. [Condiciones IGN](https://www.ign.es/resources/licencia/Condiciones_licenciaUso_IGN.pdf) revisadas en la [ejecución de referencias](https://github.com/victor-cordoba/rias-sailing/actions/runs/50856629867). [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) permite uso comercial con reconocimiento, enlace y declaración de cambios. Se incluyen créditos de la obra derivada en la ventana del juego, la carta y [FUENTES.txt](public/FUENTES.txt). Los elementos portuarios y el eje de Rande se apoyan en esta imagen, sin precisión topográfica certificada.

## Prueba anterior de Copernicus

La revisión [dc46807](https://github.com/victor-cordoba/rias-sailing/commit/dc468074ee07d63fd61bcd8dee1e0ea5a3aa4864) contiene el primer DSM y sus avisos de licencia. Se sustituyó por los datos de Work. El conversor alternativo [terrain.py](scripts/geo/terrain.py) conserva el codificador VIG1. Para reutilizar el GLO-30 hay que restituir sus avisos de atribución y exención de responsabilidad, rehacer la extensión y validar las comprobaciones. El juego no mezcla los dos sistemas de altura.

## Conectividad y licencias pendientes

[Sondeo desde GitHub Actions, 21 de diciembre de 2026](https://github.com/victor-cordoba/rias-sailing/actions/runs/50853190840). GET de lectura. Un HTTP 200 no demuestra que se pueda descargar la capa, que cubra la ría o que permita redistribución comercial. El sondeo inicial precede a la incorporación del material del IGN. Antes de empaquetar cada nueva capa, registrar producto, proveedor, versión, fecha, ámbito, licencia y atribución exigida en ASSETS.md.

| Recurso y petición | HTTP | Alcance |
| --- | --- | --- |
| [MeteoGalicia · mareas](https://servizos.meteogalicia.gal/mgrss/predicion/mareas/jsonMareas.action?idPorto=3) | 200 | respuesta analizada |
| [IHM · mareas](https://ideihm.covam.es/api-ihm/getmarea?request=gettide&id=29&format=json&date=20261221) | 200 | respuesta analizada |
| [MeteoGalicia · estaciones](https://servizos.meteogalicia.gal/mgrss/observacion/ultimos10minEstacionsMeteo.action?idEst=14001,10125) | — | sin verificar · TimeoutError |
| [MeteoGalicia · MOHID Vigo](https://thredds.meteogalicia.gal/thredds/catalog/mohid_vigo/fmrc/files/catalog.xml) | 200 | respuesta analizada |
| [MOHID · variables](https://thredds.meteogalicia.gal/thredds/dodsC/mohid_vigo/fmrc/files/20261221/MOHID_Vigo_20261221_0000.nc4.dds) | 200 | respuesta analizada |
| [IGN · PNOA máxima actualidad](https://www.ign.es/wms-inspire/pnoa-ma?SERVICE=WMS&REQUEST=GetCapabilities&VERSION=1.3.0) | 200 | respuesta analizada |
| [IGN · elevación](https://servicios.idee.es/wcs-inspire/mdt?SERVICE=WCS&REQUEST=GetCapabilities&VERSION=2.0.1) | 200 | respuesta analizada |
| [IGN · PNOA LiDAR](https://pnoa.ign.es/web/portal/pnoa-lidar/productos-a-descarga) | 200 | solo acceso web |
| [CNIG · MDT02](https://centrodedescargas.cnig.es/CentroDescargas/catalogo.do?Serie=MDT02) | 200 | solo acceso web |
| [CNIG · MDT05](https://centrodedescargas.cnig.es/CentroDescargas/catalogo.do?Serie=MDT05) | 200 | solo acceso web |
| [CNIG · MDT25](https://centrodedescargas.cnig.es/CentroDescargas/catalogo.do?Serie=MDT25) | 404 | error HTTP o redirección externa |
| [Xunta · IET](https://mapas.xunta.gal/es/mapas/informacion-geografica/centro-de-descargas) | 200 | solo acceso web |
| [INTECMAR · batimetría de San Simón](https://xeocatalogo.intecmar.gal/geonetwork/srv/api/records/GLG_INTECMAR_BATIMETRIA_SANSIMON_2014/formatters/xsl-view?view=inspire) | 200 | solo acceso web |
| [EMODnet · batimetría](https://ows.emodnet-bathymetry.eu/wms?SERVICE=WMS&REQUEST=GetCapabilities&VERSION=1.3.0) | 200 | sin verificar · ParseError |
| [Copernicus Marine · IBI](https://data.marine.copernicus.eu/product/IBI_ANALYSISFORECAST_PHY_005_001/description) | 200 | solo acceso web |
| [Copernicus · Sentinel-2 L2A](https://stac.dataspace.copernicus.eu/v1/search?collections=sentinel-2-l2a&bbox=-8.96,42.15,-8.57,42.38&limit=3) | 200 | respuesta analizada |
| [Puertos del Estado](https://portus.puertos.es/Portus/html/info/infotr.html) | 200 | solo acceso web |
| [Autoridad Portuaria de Vigo](https://www.apvigo.es/) | 200 | solo acceso web |
| [Portos de Galicia](https://portosdegalicia.gal/) | — | sin verificar · URLError |
| [OpenStreetMap · costa y señalización de OpenSeaMap](https://overpass-api.de/api/interpreter?data=%5Bout%3Ajson%5D%5Btimeout%3A5%5D%3Bway%5B%22natural%22%3D%22coastline%22%5D%2842.15%2C-8.96%2C42.38%2C-8.57%29%3Bout+count%3Bnwr%5B%22seamark%3Atype%22%5D%2842.15%2C-8.96%2C42.38%2C-8.57%29%3Bout+count%3B) | 502 | error HTTP o redirección externa |
| [OpenSeaMap](https://www.openseamap.org/) | 301 | error HTTP o redirección externa |
| [OpenAerialMap](https://api.openaerialmap.org/meta?bbox=-8.96,42.15,-8.57,42.38&limit=3) | 200 | respuesta analizada |
| [Wikimedia Commons · Cíes](https://commons.wikimedia.org/w/api.php?action=query&list=geosearch&gsnamespace=6&gscoord=42.22%7C-8.904&gsradius=4000&gslimit=10&format=json) | 200 | respuesta analizada |
| [Wikimedia Commons · Cangas](https://commons.wikimedia.org/w/api.php?action=query&list=geosearch&gsnamespace=6&gscoord=42.26%7C-8.78&gsradius=4000&gslimit=10&format=json) | 200 | respuesta analizada |
| [Wikimedia Commons · Vigo](https://commons.wikimedia.org/w/api.php?action=query&list=geosearch&gsnamespace=6&gscoord=42.24%7C-8.728&gsradius=4000&gslimit=10&format=json) | 200 | respuesta analizada |
| [Wikimedia Commons · Rande](https://commons.wikimedia.org/w/api.php?action=query&list=geosearch&gsnamespace=6&gscoord=42.288%7C-8.66&gsradius=4000&gslimit=10&format=json) | 200 | respuesta analizada |
| [Wikimedia Commons · San Simón](https://commons.wikimedia.org/w/api.php?action=query&list=geosearch&gsnamespace=6&gscoord=42.307%7C-8.628&gsradius=4000&gslimit=10&format=json) | 200 | respuesta analizada |

Se identificó la capa PNOA `OI.OrthoimageCoverage`, un resultado de OpenAerialMap y las variables bathymetry, mask, u y v del MOHID de Vigo en thredds.meteogalicia.gal. Son metadatos. Verificar las condiciones de reutilización del IGN y de cada titular. Las bases derivadas de OSM requieren revisar ODbL y atribución. No descargar masivamente teselas web. Comprobar las licencias por imagen de Commons y OpenAerialMap, y las condiciones de acceso y uso de IHM, IET, INTECMAR, MeteoGalicia, Puertos, Autoridad Portuaria, Copernicus Marine, Sentinel y EMODnet por separado.

Reintentar servizos.meteogalicia.gal (estaciones), portosdegalicia.gal y overpass-api.de. Corregir la URL del MDT25 en centrodedescargas.cnig.es, inspeccionar la redirección de www.openseamap.org y revisar el XML de ows.emodnet-bathymetry.eu. No se demostró un bloqueo de dominios. Se necesita HTTPS de salida para estas consultas. La conectividad del ejecutor de Cloud sigue sin medir.

## Contraste de mareas de Vigo

[Comparación del 21 de diciembre de 2026](https://github.com/victor-cordoba/rias-sailing/actions/runs/50854438969). El programa construye las fechas de IHM a partir de la fecha recibida de MeteoGalicia, con un día antes y otro después. Para los cuatro extremos del día, interpretar IHM 29 en UTC y MeteoGalicia 3 en Europe/Madrid reduce la diferencia media absoluta de 60,25 a 0,25 minutos. La pleamar de las 00:59 encaja con la de las 23:59 UTC del día anterior. Las diferencias brutas de altura fueron 0,053 a 0,094 en las unidades recibidas. Esta muestra de invierno no confirma el horario de verano ni demuestra una corrección vertical constante. Faltan documentación de referencia, muestras en ambos cambios de hora, unidades, condiciones de reutilización y datum. Hasta entonces, no mezclar predicciones ni inventar sondas o corrientes.

## Cíes y referencias visuales

La medida del relieve desde la salida Boca de la ría a 6,8 m sobre el mar sitúa las cumbres visibles aproximadamente a 243° (San Martiño), 258° (Faro) y 278° (Monteagudo), entre 9 y 10 km. Su elevación aparente ronda 1°. Desde Vigo se reduce a unos 0,6°. Se conserva la escala vertical del MDT. La óptica de 3 aumentos muestra una parte del horizonte y permite barrerlo arrastrando.

En las teselas de las islas se limita la separación de la malla a 64 m en la lejanía. El contorno oriental de Rodas se calcula sobre la misma malla de 32 m de altura que usa el casco. Entre Z 2010 y 2810 se muestrea el borde de la primera tierra desde el este cada 4 m. La banda superficial de arena y la espuma son aproximaciones visuales. El agua subyacente carece de profundidad medida. La posición individual de árboles se simula sobre las laderas. Validar el istmo y el lago con cartografía de mayor resolución.

## Referencia de puertos y tarjeta de posición

En `5-3.webp` el origen de la esquina noroeste local está en X −1536 y Z −2560, con 4 m por píxel. En la versión 0.3 se usaron los píxeles aproximados (315,750) y (429,665) para revisar Trasatlánticos y (750,458) y (745,638) para Guixar. El muelle mide unos 556 m en el modelo. Estación, pasarela y edificios siguen pendientes de medición individual y fotografía lateral.

El mapa de ubicación se rasteriza una sola vez en memoria sobre la misma función de altura de la carta y el casco. Vista norte arriba. Referencias de color en puntos de salida y destino seleccionado. El trayecto y sus estimaciones aprovechan la proyección de la velocidad sobre el vector al destino. No hay cálculo de ruta segura ni compensación por viento futuro, deriva o corriente.

## Puertos y Rande · revisión 0.4

[Recortes PNOA de los originales](https://github.com/victor-cordoba/rias-sailing/actions/runs/50856629867). Coordenadas de píxel aproximadas, desde la esquina superior izquierda de cada recorte de 4 m por píxel. En el JPEG interior, E = 516000 + 4u y N = 4684000 − 4v en EPSG:25829 tras añadir el desplazamiento del recorte. Convertir a longitud y latitud y después al marco local equirectangular. El redondeo visual de extremos deja incertidumbre del orden de 10–20 m. Las alturas, anchos, atraques individuales, balizas y edificios son recreaciones.

| Sector | Recorte y lectura | En el juego, X y Z en metros |
| --- | --- | --- |
| Náutico | Vigo (+1280,+1480), brazo (422,326) a (485,350) | (367,129) a (618,226). Boca por el oeste. |
| Pesqueiro | Mismo recorte, eje de las naves | (−750,1063) a (−412,403). |
| Cangas | (+170,+970), dique (243,403), (318,408) y (357,355) | (−4773,−1620), (−4474,−1600) y (−4318,−1811). Dos pantalanes al sur y seis al norte del muelle intermedio. |
| Rande | (+2575,+100), centro de referencia E 527991,2 N 4681850 | 42,288368° N, 8,660477° O. Centro (5558,26,−4933,49) y eje 185,32°. El cambio de marco respecto a la resta UTM anterior desplaza el centro unos 15 m. |

La carta, el contacto, el piloto y el modelo leen el mismo eje. En el control de la malla de 32 m el nodo más cercano al centro sigue a media diagonal o menos. En el otro lado del vano, el vecino de esa misma fila puede quedar hasta una columna y media fila de distancia. Se comprueban los signos de ambos lados, el paso directo entre nodos, el anillo de agua y el cruce físico del piloto a menos de 20 m del centro transversal. Estos ensayos no dan un gálibo autorizado ni una sonda real.

## Estimación visual de cobertura arbórea

En Rodas y las laderas adyacentes al puente se lee una vez la parte local del mosaico WebP de 16 m/píxel, con origen NO. La ortofoto de detalle, solicitada de forma asíncrona, no altera la distribución. Se muestrean claros y tonos oscuros en posiciones pseudoaleatorias repetibles. Se excluyen el mar, zonas bajas, cambios abruptos de altura, arena clara y una franja siguiendo el eje de Rande. No se deducen especies ni usos del suelo. La sombra de una edificación puede producir falsos positivos y hay claros no censados. Cada grupo se dibuja con su tesela de proximidad activa a 32 u 8 m. El arbolado es decorativo y no interviene en la malla de contacto.

## Bateas en el estrecho y explanada de Domaio

[Recorte puente, PNOA](https://github.com/victor-cordoba/rias-sailing/actions/runs/50856629867). Los [63 centros seleccionados](src/rafts.ts) son lecturas visuales de las manchas visibles a 4 m/píxel. Origen del recorte en E 526300, N 4683600 m. Transformación afín local con centro (422,8, 437,5), orientada como el marco del puente. La selección es parcial y está sujeta al año de vuelo, la incertidumbre de lectura y el movimiento de los fondeos. Los tamaños, orientaciones, calles y puertas no son datos certificados. La posición visual y los discos aproximados de contacto alimentan la misma carta. Se retiran las cuatro cuadrículas genéricas, incluida la de Rodeira. Los 14 centros adicionales al oeste del vano proceden del mismo recorte. Su distancia mínima a la recta Náutico–salida de Rande es de 146 m. Este dato no mide el paso real del piloto.

En la tesela remuestreada `6-2.webp` la explanada en la costa norte ocupa aproximadamente (539,389) a (577,385) en su lado sur. Su centro de juego es X 4794, Z −5156. La nave de tres cuerpos y la cota del muelle se recrean a escala aproximada. Pendiente cotejar con fotos recientes desde el mar.

## Frentes portuarios a 8 m · 0.5

[Derivación en Actions](https://github.com/victor-cordoba/rias-sailing/actions/runs/50888366904). El MDT05 de Work (5 m) se reproyecta en [harbours.py](scripts/geo/harbours.py) con el mismo origen y ejes que la malla general. Tras la extracción verificada del paquete, ejecutar `python3 scripts/geo/harbours.py "$RIA" output/harbours.b64`. En 0.5.0 el archivo contiene dos líneas Base64 con una malla VIG1 cada una. Se verifican al descomprimir. Ese conjunto ocupa 25 026 bytes de texto, SHA-256 `fe8bd919569e7e1e2a6fdb181199b7166a77c4c077ce2d8af6ce66fec723cbaa`. Datos CC BY 4.0 de IGN y Xunta, atribución en [FUENTES](public/FUENTES.txt).

| Zona | Extremos locales X, Z | Vértices | Gzip |
| --- | --- | --- | --- |
| Vigo, desde Pesqueiro a Guixar | (−1152, −896) a (2048, 1152) | 401 × 257 | 12 781 bytes |
| Cangas y Rodeira | (−5248, −2304) a (−2944, −1152) | 289 × 145 | 5 983 bytes |

La altura y las colisiones usan siempre la mejor resolución. En el render de proximidad se eliminan los triángulos base dentro de cada recorte y se dibuja la malla fina con las mismas UV. En la franja de 64 m donde se unen, se interpola la altura con la del triángulo base hasta coincidir en el borde. A distancia se conserva el nivel de 64 o 128 m. No se deriva profundidad de los faldones. La ortofoto de detalle sigue siendo la existente y su máscara puede diferir del nuevo contorno.

Lectura aproximada de [los recortes PNOA](https://github.com/victor-cordoba/rias-sailing/actions/runs/50856629867). En Vigo se añadieron las filas interiores de pantalanes en torno a los píxeles (351,364), (360,360), (370,354) y la alineación de los apoyos de Trasatlánticos de (375,318) a (403,296). En Cangas la tesela 4-3 empieza en X −5632, Z −2560 a 4 m/píxel. La explanada blanca ocupa aproximadamente (184,269) a (224,309). Los volúmenes de la lonja, las viviendas y el uso de cada edificio son interpretaciones. El arenal de Rodeira se calcula de X −4100 a −3140 buscando la primera tierra desde la ría. La coloración de orilla es ilustrativa.

## Recorte de Rande · 0.5.1

[Generación de los tres sectores](https://github.com/victor-cordoba/rias-sailing/actions/runs/50892123961). Las dos primeras líneas siguen idénticas. La nueva abarca X 4320 a 6624 y Z −6176 a −3552, paso de 8 m, 289 × 329 vértices y 20 038 bytes gzip. Las tres mallas en harbours.b64 suman 51 747 bytes con SHA-256 `1def49ead584f9c13c2d1778a5546ecc1904201349ce13b02545038f60d3a38a`. El corte ocupa el interior de la tesela 6-2. Quedan 36 de las 63 bateas medidas dentro, 15 al este y 12 al oeste. Para los 14 centros nuevos se muestreó también el rectángulo orientado de 24 × 19 m cada metro sobre la máscara de 32 m y, cuando hay cobertura, sobre el recorte de 8 m. La máscara marina no permite deducir profundidad ni usos actuales.

Sobre el recorte puente PNOA se usa la misma transformación local para (544,466) → (579,450) → (587,475) del pantalán en ángulo y los barrios en torno a (493,657), (590,566) y (121,332). La primera referencia mira la explanada de Domaio (232,382). Geometría, colores, cubiertas y distribución de viviendas interpretados. No son edificios catastrales. Las zonas de roca y arbusto en tierra se basan en pendiente y altura. La banda oscura simula humedad, sin conexión todavía con la marea.

Se midió el perfil del terreno sobre el eje recto del puente. El centro y las dos bases dan máscara de agua. A 347 m al norte se obtienen 20 m, a 455 m unos 49 m y a 779 m unos 121 m. Hacia el sur son 0, 13 y 31 m. El tablero anterior, horizontal a 48,4 m, se metía en la ladera norte y quedaba alto al final del acceso sur.

En el recorte PNOA la mediana pasa aproximadamente por (431,351), (437,321), (446,295), (460,269) y (477,243) hacia el norte, y por (414,524), (411,565), (407,606) y (403,633) hacia el sur. [approach.ts](src/approach.ts) mantiene el eje recto en los 694 m centrales y curva los accesos usando radios ilustrativos de 680 m a partir de −347 m y 900 m desde +650 m. La rasante simulada sube un 3,3 % hacia el norte y baja un 2,75 % hacia el sur a partir de los 347 m. Las pruebas muestrean la mediana y seis posiciones laterales cada metro. El tablero, los apoyos y el tráfico siguen el mismo eje. Se mantienen la cota y el vano centrales. La sombra sobre el agua sigue la curva en planta a una altura simplificada. Faltan datos de obra y el enlace fuera de los extremos del puente.

El primer barrido encontró un resalte del MDT05 en el entorno de la base norte. En coordenadas del puente (−175, −30) la altura original interpolada es 3,34 m. La [comparación de cuatro vuelos](docs/revisiones/rande-cimentacion/) muestra agua entre la pila y su defensa. Desde `f89d5de6`, la [máscara de Domaio](src/rande-relieve.ts) guarda los datos de origen y corrige solo la superficie que se ve y contra la que choca el casco. Se ensayan el paso por ese punto, la colisión con las defensas y ambas bases y el paso transversal, de −150 a +175 m en el eje longitudinal del tablero, entre −30 y +30 m en el eje transversal, a intervalos de 2,5 m con proa a 095°. Estos ensayos son del juego y no acreditan gálibo ni profundidades.

### Las señales que marcan el vano de Rande

[![Vuelo de 2024 sobre la pila de Domaio, con la cara al este del tablero iluminada](docs/revisiones/rande-cimentacion/balizas/fotos/domaio-2024.jpg)](docs/revisiones/rande-cimentacion/balizas/fuentes.md)

*PNOA LiDAR, ortoimagen expedita 2024. © Instituto Geográfico Nacional y Sistema Cartográfico Nacional, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [SCNE](https://www.scne.es/).*

La sombra del tablero ocultaba el emplazamiento de dos luces en 2023. Se han comparado cinco años de vuelo para distinguir las señales de sus sombras. El [modelo local de las cuatro defensas](src/rande-balizas-site.ts) aplica el desplazamiento medido desde el centro de cada una antes de pasar el resultado a la carta. [Lecturas de píxel y tres fotos de los postes](docs/revisiones/rande-cimentacion/balizas/fuentes.md). El error estimado de lectura va de 0,8 a 1,2 m. Este material sirve para el simulador.

## Cíes · 0.5.2

[Derivación](https://github.com/victor-cordoba/rias-sailing/actions/runs/50895656452) con `python3 scripts/geo/cies.py salida --work "$RIA"` y las mismas dependencias que fuse.py. [Manifiesto](public/geodata/cies.json) con huellas y URL. La respuesta TIFF de Elevacion4258_5 declara EPSG:4326, 1332 × 1731. Se utiliza la transformación del TIFF. Los cinco recortes del MDT05 tienen paso de juego de 8 m, transición en los 64 m exteriores al terreno base y ocupan en total 46 529 bytes en Base64. El umbral de 0,25 m solo sirve para la máscara de tierra. Sin sondas ni datum de marea.

PNOA procede de ria.jpg y ria.jgw del paquete 58c8107. Las teselas 1-3 y 1-4 se remuestrean a 4 m por píxel desde una ortofoto de 10 m por píxel. La nueva silueta usa el MDT05. El color conserva el detalle de origen. Omitir --work consulta el WMS experimental en su lugar. No sustituir los recursos de producción sin cotejar huellas y vistas.

Máximos locales para dirigir la cámara en X, Z y altura del modelo, en metros. Monteagudo (−15192, −248, 187), Illa do Faro (−15384, 3312, 174) y San Martiño (−13992, 5216, 170). Son muestras del terreno remuestreado. El agua clara se ajusta a la cara este de la playa y se desvanece al alejarse. Su alcance y su color se estiman visualmente.

## Rodas · 0.5.3

[Ortofoto PNOA nueva, 21 de diciembre de 2026](https://github.com/victor-cordoba/rias-sailing/actions/runs/50899230349) y [huellas](public/geodata/cies.json). Petición WMS 1.3.0 de IGN en EPSG:25829, rectángulo 504481, 4671245, 508593, 4675340, JPEG de 2048 × 2048. La entrega se transforma al marco local usando Rasterio. Resultado de 2 m por píxel, 116 374 bytes WebP para la tesela 1-4. Los ceros del MDT05 recortan el mar. La malla mantiene el paso de 8 m de la versión anterior. No se ha aumentado la precisión de las cotas.

Después de generar el directorio con cies.py y --work, ejecutar `python3 scripts/geo/rodas.py salida` sobre ese mismo directorio. Actualiza únicamente la tesela 1-4 y su registro en cies.json. El JPEG y el GeoTIFF permanecen en el directorio de trabajo temporal. Guardar solo los derivados. El WMS es de actualidad y puede cambiar entre descargas. Comparar fechas, huellas y aspecto antes de actualizar. El juego usa archivos locales.

La [vista de la playa](https://github.com/victor-cordoba/rias-sailing/actions/runs/50899230349/job/157115096101) parte del píxel (1392,0) de la tesela. Cada píxel (u,v) corresponde aproximadamente a X = −15136 + 2u, Z = 1536 + 2v. El peirao va de (515,182) a (504.5, 225.5) en el recorte, es decir, de (−14106,1900) a (−14127,1987) en el mundo. Anchura de juego de 13 m. La torre se sitúa en el edificio al oeste del camino en zigzag del segundo recorte, cerca de (187,242) desde el píxel (1080,650) de la tesela, X −15386 y Z 3320. Las plantas son lecturas visuales con un margen de varios píxeles. Cotas del muelle, defensas, tejados y torre son aproximadas. La cota de la duna en X −14352, Z 2368 es de unos 5 m en el modelo. El punto de salida X −14016 a la misma Z sigue clasificado como agua.

Salida **Atlántico · Faro de Cíes** en X −16200, Z 3840. La función [behindLand](src/landmarks.ts) consulta la línea del centro del barco a 2,1 m sobre el plano de agua hasta el centro del hito cada 4 m, con tolerancia de 1 m. Omite los 6 m finales. Es una indicación visual aproximada que no usa la altura instantánea del ojo, árboles, edificios, visibilidad atmosférica o refracción. El visor apunta desde el puesto de gobierno. La carta usa el centro del barco.

## Freu da Porta · 0.5.4

La vista sur de la [derivación](https://github.com/victor-cordoba/rias-sailing/actions/runs/50899230349) abarca X −14920 a −13824 y Z 4000 a 5632, con 2 m por píxel. En la imagen aparece el tramo arenoso en dirección sureste entre los promontorios. Centro aproximado en (−14560,4684), salida en (−14360,4450). [san-martino.ts](src/san-martino.ts) busca la primera tierra en 101 transectos cada 4 m, desde el nordeste hacia la duna. El límite procede de la rejilla de 8 m. La costa sale demasiado recta en la parte central. La tonalidad verde azulada de la ensenada es ilustrativa. Las bandas oscuras de la foto no se clasifican como bajos.

[breakers.ts](src/breakers.ts) recorre las caras oeste y sur de Illa do Faro desde el agua. Descarta saltos entre perfiles para evitar unir calas. A la distancia de detalle se proyectan franjas de espuma sobre los mismos triángulos de mar que usa la estela. El avance de la espuma está animado, sin cálculo de rotura por profundidad. Los afloramientos decorativos de granito se plantan en la ladera de tierra. La derrota del piloto se define en [guide.ts](src/guide.ts). Sus puertas, velocidad de paso y viento no constituyen una recomendación de navegación.

El primer intento repetía cinco distancias fijas de las rocas a la costa. La distribución actual evalúa altura, pendiente y ruido espacial en un muestreo bidimensional de paso 6 m con variación aleatoria reproducible. Los controles descartan rocas cuyo centro o puntos cardinales caerían en el agua. La curvatura local de los vértices atenúa las vaguadas. Se conserva la malla de navegación y la ortofoto. El tamaño, la posición fina de cada roca y las dos franjas de espuma son simulados.

## Dique do Lago y abrigo de las islas

En el recorte de Rodas de [PNOA 1-4](https://github.com/victor-cordoba/rias-sailing/actions/runs/50899230349) se leen los extremos aproximados (275,290) y (228,351). Transformación a la escena X = −15136 + 2u, Z = 1536 + 2v. El eje estimado va de (−14586,2116) a (−14680,2238). Longitud de 154 m aproximada sobre la proyección local del juego. Altura, anchura de 5 m, forma del pretil y escollera son estimaciones. La posición, el obstáculo y la referencia óptica se calculan a partir de [un solo eje](src/rodas.ts). El observador de la salida del oeste está en (−14972,2072). El MDT representa la laguna con bancos emergidos y celdas bajas discontinuas. La foto y el relieve corresponden a momentos y referencias distintas. No se ha excavado el fondo ni se ha inferido batimetría.

[Mar de fondo](src/swell.ts). Se calcula una única rejilla de exposición al cargar el terreno, paso 64 m, con comprobación de tierra a la mitad de cada celda. Se propaga energía simulada de oeste a este, distribuyendo un 10 % a cada lado en cada columna y bloqueándola sobre la tierra. La raíz cuadrada de esa energía escala dos ondas de amplitudes 0,38 m y 0,115 m, periodos 7,6 s y 5,3 s. La relación de dispersión es la de aguas profundas. Se atenúa al salir del sector y al entrar en la ría. Se conserva la ola local y se usa la misma altura para el balance, cabeceo, desplazamiento vertical del casco y triángulos del agua. El modelo omite refracción, mareas astronómicas, fondos y cambios de dirección del mar de fondo. No es predicción, difracción calculada ni microclima de viento.

La proyección de la [carta](src/chart-view.ts) conserva el norte arriba. El eje vertical de Canvas crece al sur. La tesela 1-4 comienza en (−17920,1536) y tiene 4096 m de lado. El recorte de la carta respeta la máscara de tierra, conserva el rayado fuera de dominio y comparte las imágenes en memoria con Three. Al desplazar la carta a una costa lejana se conserva el atlas hasta que la embarcación active el detalle.

## Cantil exterior del Lago dos Nenos

En la malla de 8 m, 280 cortes separados 4 m en Z, del 1560 al 2676, buscan la primera tierra desde X −15100 hacia el este. Se refina el cruce por interpolación a 0,5 m. Esto no mejora la precisión del dato de origen. Los saltos de 18 m o más separan las bandas. Punto de observación (−15090, 2420) y visual al afloramiento (−14912, 2368), a unos 185 m. Se usa la misma altura que en la carta y los contactos. Granito, anchura y fase de las crestas son visuales. No representan rocas navegables, sondas ni observaciones de oleaje.

## Nosa Señora y Carracido

En la ortofoto PNOA de la tesela 1-4 se aprecia el arenal al este y el camino de Carracido al oeste. En el recorte de control `faro`, X = −15760 + 2u, Z = 2836 + 2v. Desde (548, 249) a (576, 262) se estima un eje de 61,7 m, de (−14664, 3334) a (−14608, 3360). El ancho de 4,5 m y la coronación son aproximaciones. El eje cruza dos pequeñas discontinuidades en la máscara. Se añaden contactos continuos independientes de la altura.

Los 35 perfiles del arenal van de X −14408 a −14272 cada 4 m. Se busca la costa desde Z 3170 hacia el norte. El recorte de control termina a X −14320. La tesela completa y la interpolación del MDT orientan el extremo oriental. Sin sondeos ni datos de hábitat. La salida (−14300, 3376) mira hacia el norte. La posición del Faro da Porta sigue pendiente de verificación.

## Marea manual de 0.6.0

El cero es el plano original del juego. [tide.ts](src/tide.ts) eleva la superficie entre 0 y +1,2 m sin transformar el MDT. No se restan niveles porque bajo esa máscara solo hay faldones de cierre. Ninguna opción de altura procede de una observación ni está referida a un puerto, al cero hidrográfico o a una fecha. La malla, la fase de las olas y el reloj permanecen fijos durante la comparación en pausa.

La carta sombrea el terreno con altura positiva menor o igual al nivel seleccionado. Se mantienen cerradas todas esas celdas, incluso si quedan cubiertas por agua. Los perfiles de espuma buscan la primera cota emergida en dirección a tierra con límite por playa. El desplazamiento en Rodas se contrasta en Z 2368 y 2510 con cortes interpolados cada 0,25 m. Las diferencias corresponden a la malla del juego. Falta documentar datum, licencia, UTC, verano e invierno antes de usar IHM o MeteoGalicia.

## Corrección de Trasatlánticos

En la [tesela PNOA 5-3](public/geodata/5-3.webp), 4 m por píxel, el frente va de (315, 750) a (429, 665). El centro es (−48, 270) y el vector unitario paralelo al muelle es (114, −85) normalizado. La orilla interpolada del MDT sobresalía de 20 a 40 m en varias secciones y cubría visualmente el paramento. [waterfront.ts](src/waterfront.ts) ajusta los vértices de la superficie local de 8 m, solo hasta 274 m a cada lado del centro y entre 42 m mar afuera y 10 m hacia el interior. Se estrecha la corrección en ambos extremos. Los valores negativos cierran la cara oculta bajo el agua. No son profundidades.

El casco y la carta usan los mismos triángulos. La cara de muelle tiene su propia cadena de colisión. Se conservan las cotas de origen, la tesela de 32 m y los bordes de transición. Puntos de observación en (274, 124) y (−114, 220). Amarres y ocupación estimados para el juego.

## Entrada del Náutico y extremo nordeste de Trasatlánticos

En el [recorte de Vigo](https://github.com/victor-cordoba/rias-sailing/actions/runs/50856629867) el píxel (375,318) corresponde a (180,96) m del juego. Se aproxima el brazo interior con la poligonal local (292,194), (316,186), (344,180), (370,176), (396,176). Los ejes se estiman sobre PNOA. Las secciones, material y tipo constructivo están pendientes de contrastar con una foto desde el agua.

Con el MDT original de 8 m aparecía una franja de terreno de 1 a 2 m de cota sobre los diques. A 115° desde (274,124) cruzaba la visual a unos 108 m. Se recortan 97 vértices duplicados de la superficie firmada. Los valores originales de tierra quedan sin modificar. Se conservan el arranque del brazo interior y la unión oriental. Las estructuras se representan en la carta y colisionan aunque suba la marea. El valor negativo de la malla de cierre no es una sonda. En Trasatlánticos se recorta también el extremo NE del cantil de 556 m y se cierra con una línea de contacto perpendicular.

### Encuentro del paseo con el dique interior · Vigo

Recorte [PNOA de Vigo](https://github.com/victor-cordoba/rias-sailing/actions/runs/50856629867), 4 m por píxel. Los píxeles aproximados (378,356) y (404,341) dan el frente estimado de (192,248.8) a (296,186.4) en metros locales. Se ajusta la pendiente de la superficie de contacto de 8 m tras el muro de 121 m, conservando el MDT original. Se comprueba la separación agua/tierra a lo largo del borde y a 6 m hacia dentro. El extremo oeste deja libres los pantalanes. Anchura, altura, bancos, árboles, farolas y aparejo de la piedra son recreaciones. Sin datos batimétricos nuevos.

### Entrada en la ensenada y explanada de Domaio

El centro y el eje del puente usan el mismo [marco local](src/navigation.ts) en ambos sentidos. El semivano es 200 m. Dos visuales apuntan a su eje a 56 m sobre el nivel de partida. Los arcos, el color y los anclajes se interpretan a partir de la [foto de Rande](https://commons.wikimedia.org/?curid=156108808). Las alturas y el gálibo siguen pendientes de comprobación.

La esquina de Domaio está en el [recorte PNOA de Rande](https://github.com/victor-cordoba/rias-sailing/actions/runs/50856629867). En el [marco de Domaio](src/domaio.ts), U crece hacia el este y D hacia tierra. Frente aproximado entre (4721,−5103) y (4875,−5115) en metros locales. La máscara retira el solape de la malla de 8 m en el borde sur y los primeros metros del lado este. Se limita la superficie dentro de la explanada para que el terreno no atraviese el pavimento. Transición al segundo saliente de la ortofoto sin abrir un canal detrás del muelle. No se modifica el original. Perfil de las naves y mobiliario recreados.

El piloto usa viento simulado de 12 kn del 165° para llegar a Vigo desde Rodas y remontar a San Simón. La salida hacia Cíes mantiene 345°. La separación del centro del vano se verifica en planta, sin estimar profundidad ni prometer paso real.

### Balizamiento recreativo de Rodas · 0.7.1

En la [fotografía de la playa](https://commons.wikimedia.org/?curid=48695675) aparece una hilera amarilla. En el juego se interpreta con 15 flotadores entre Z 2130 y 2606 cada 34 m en el eje norte-sur, a 100 m al este del borde del MDT interpolado. La central queda en (−14225,2368), al oeste de la salida. Se usa la misma fila en la carta, con leyenda y puntos amarillos. Son decorativos y no se incorporan al conjunto de objetos sólidos. La imagen no certifica su número, vigencia, función, posición actual ni la existencia de una zona autorizada para bañarse o navegar.

El mar de viento es sintético y uniforme en la ría. Las frecuencias se basan en dispersión de aguas profundas, sin inferir la profundidad local. El abrigo geográfico de las Cíes sigue afectando al mar de fondo del oeste. Faltan campos locales de viento, rompientes calibradas y batimetría licenciada.

### Escollera de Cangas · 0.7.2

En el [recorte de Work](https://github.com/victor-cordoba/rias-sailing/actions/runs/50856629867) el dique es más estrecho que el resalte continuo que se veía desde el agua. En la malla de 8 m se recortan 280 vértices interiores de 1 a 4 m del resalte en la superficie interpolada. No se cambia el MDT de origen. La banda negativa es solo el cierre de triángulos bajo el nivel del juego. El contacto usa la defensa de discos de los dos tramos. Conservar el arranque oeste y la explanada dentro del codo. Ver [ejes](src/cangas.ts) y [ensayo](scripts/geo/passage.mjs). Alturas, anchos, taludes, señal y explanada aproximados. Sin información sobre calado, luz real ni estado operativo.

### Lonja de Cangas · 0.7.3

Se mantiene el rectángulo estimado de 106 × 132 m del recorte de Cangas. Origen local (−4780, −1408) y giro de −0,2 radianes en el marco de Three.js. La cara de agua está a U = 53 m. La corrección de malla deja 57 vértices antes positivos bajo la superficie en torno a la plataforma. Se conservan los datos originales. Se comprueba el paso del casco por U = 63 m y la cadena de contacto en U = 53 m. No hay medida de profundidad ni recomendación de aproximación.

### Cantil occidental del Lago dos Nenos · 0.7.3

El objetivo (−14912, 2368) cae en el píxel (1504, 416) de la [ortofoto 1-4](public/geodata/1-4.webp) de 2 m. La topografía conserva los triángulos de 8 m. La pendiente se estima con diferencias centradas de 8 m por eje. La separación visual de repisas y afloramientos a una pendiente de 0,4 es una decisión artística. El material combina altura, pendiente y ruido fijo en el oeste de la tesela y al pie del Faro de Cíes. El área de efecto decae antes de la laguna y deja intacta la imagen usada por la carta.

La rompiente sigue 280 perfiles, uno cada 4 m de Z 1560 a 2676. La amplitud de referencia se toma del campo de abrigo 32 m mar adentro. La fase coincide con el mar de fondo analítico del casco. El nivel manual determina el primer borde seco hasta 24 m hacia tierra con muestras cada 25 cm. Si reaparece agua antes de encontrarlo, se retira la espuma de ese perfil. Desde el borde seco, el lavado alcanza como máximo 6 m o 1,85 m de cota sobre el nivel seleccionado y se interrumpe al caer la pendiente. Son límites de dibujo. La máscara de mar sigue sin sondas.

La [prueba de marea](tests/tide.test.mjs) cuenta los perfiles con borde en la misma porción de terreno. En el nivel del juego y a +0,4 m son 280. A +0,8 m quedan 279. A +1,2 m son 255 y el desplazamiento máximo hasta el primer borde seco es de 20,75 m. En 52 casos el borde supera el antiguo límite de 6 m. Se interrumpen 25 perfiles, incluidos los que superan la ventana de 24 m. Esta cuenta describe la malla del juego, sin valor hidrográfico.

### Visibilidad desde las islas

El filtro de [ridge.ts](src/ridge.ts) comprueba desde la cámara la proyección completa de los extremos de cada lote situado al menos 3 km al este. Solo oculta el dibujo cuando una columna de vértices de la rejilla activa de 8 m cubre la proyección lateral y rebasa su techo en más de un metro. Tiene en cuenta el desplazamiento vertical del lote flotante. La prueba es conservadora y se omite fuera del recorte. No cambia el MDT, el nivel de agua, el conjunto de contactos ni las referencias de la carta.

### Ladera occidental de la lonja

En la [tesela 4-3](public/geodata/4-3.webp) del PNOA, la carretera sigue el borde urbano al oeste del muelle. La diagonal de cubiertas que va de los píxeles (178, 268) a (140, 315) orienta el caserío y la mancha verde próxima a (138, 267) guía las copas. Para pasar a metros del juego, X = 4u − 5632 y Z = 4v − 2560. Se comprueba la cota bajo las cuatro esquinas y el centro en [marketHillside](src/cangas.ts). Se descartan cimientos por debajo de 5 m o con un desnivel de 5 m o más. Las plantas, huellas, especies, alturas y pendientes de tejados son estimaciones de ambientación. Se conserva el relieve, la línea de costa y el catálogo de contactos existente.

### Lonja de Cangas en 0.8.0

En la tesela 4-3, el blanco de las cubiertas del PNOA también se proyectaba sobre la ladera de la lonja. El sombreado local se desvanece en el borde y solo modifica el color del terreno seco entre 3,5 y 14 m del modelo. La carta conserva la ortofoto. Las matas del talud y el arbolado de las franjas oscuras de la ladera sur son ambientación simulada con exclusión de viviendas, sin modificar el relieve, la navegación ni las colisiones. Revisar los dos extremos desde el agua. Continúan pendientes una foto lateral equivalente, las cotas de fachada y el detalle de la terminal.

La carta de 0.9.0 mantiene el norte arriba y comparte centro, marca y proyección con el visor anterior. La cuña indica la dirección aproximada de la cámara, sin prometer cobertura de visión. El recorrido ficticio de Fariña Express usa distancias internas sin conversión al mapa ni consulta de teselas.

### Marea y sólidos de 0.10.0

La máscara de tierra y los datos de Work permanecen intactos. La banda húmeda se evalúa a la altura del terreno respecto al nivel manual. Los afloramientos, la altura de la vegetación, las piezas de escollera y el basamento del morro de Cangas son reconstrucciones gráficas. La colisión usa el contorno simplificado del dique y su remate. El calado disponible sigue sin estar determinado.

El barrido de [passage](scripts/geo/passage.mjs) distingue 2 945 contactos fijos de puerto, 40 del puente, 63 bateas y las embarcaciones móviles. Los discos responden al tamaño simulado del obstáculo. El muestreo de tráfico de 2 400 s solo valida estos itinerarios de juego. La ría de Augacero, sus calles y Praia do Rechupe carecen de correspondencia cartográfica.

La textura de [sombreado del relieve](src/relief.ts) usa el campo terrestre a 32 m, sin faldones sumergidos. Sus 1217 × 961 muestras de un canal ocupan 1 169 537 bytes antes de subir a la GPU. Compara alturas a 64, 192 y 480 m y deja neutras las cotas de hasta 5 m. Se proyecta con metros locales para conservar la posición cuando se sustituye el atlas por la ortofoto de detalle. [La arena](src/sand-profile.ts) tiñe los triángulos del terreno. Ninguno de estos efectos modifica la carta ni la profundidad.

El sector de reflexión de medio grado toma la silueta del terreno y edificios y lee color de la ortofoto reducida. Es una aproximación óptica. El modo Cine dibuja una cámara reflejada sobre el plano de marea y la perturba con las normales de agua. Las dimensiones del carguero, su presencia en Guixar, el detalle de las galerías y los recorridos de fauna son ambientación, sin AIS ni seguimiento zoológico.

### Frente marítimo de Vigo · estudio posterior a 0.10.0

[vigo-front.ts](src/vigo-front.ts) emplea la tesela PNOA 5-3 que ya se sirve en el puerto. La esquina noroeste corresponde a (−1536, −2560) m y cada píxel equivale a 4 m. Las 27 alineaciones trazadas a mano parten de tejados, sombras, espacios abiertos y calles identificados en la ortofoto. Los 85 cuerpos, los pisos, los 68 tejados a cuatro aguas, los bajos porticados y la distribución del arbolado son una interpretación visual. Se preserva el paso de A Laxe, desde la cota 13,7 en el eje local −72 m hasta el encuentro con la ladera cerca de 258 m desde el borde de Trasatlánticos. La superficie procede del MDT, la altura de la pasarela es estimada.

[Comprobación](tests/harbours.test.mjs) en 33 × 9 puntos por alineación. Verificar superficie seca, vaciado del conjunto aleatorio anterior, cruce con las demás manzanas y gálibo en planta. No se alteran el atlas, los pantalanes, la máscara navegable ni los 2945 contactos portuarios fijos previos al puente.

### Estación de Cangas y brazo norte

La tesela [PNOA 4-3](public/geodata/4-3.webp) usa x = −5632 + 4u, z = −2560 + 4v. Se conserva la plataforma central de 235 × 29 m. El antiguo espigón de 201 m sobresalía hacia el este de la punta visible. La nueva [huella](src/cangas-marina.ts) tiene centro (−4630, −1957), eje de 141 m y un ensanche de 24 × 24 m. La coincidencia de la franja rectangular con cotas positivas pasa de 5902/8463 a 5476/5943 muestras a intervalos de 0,5 m. No mide un error topográfico ni la longitud real de la obra. Obstáculos fijos actualizados junto con la geometría, 2940 antes de añadir Rande. La cabina de la cabeza, los miradores, las ventanas y las rampas son interpretación escénica.

Ocho pasarelas tienen un apoyo fijo a 3,48 o 2,98 m y un apoyo sobre la cara superior de los pantalanes a 0,61 m más el nivel manual del juego. Los barcos amarrados y sus herrajes también siguen ese nivel. El circuito de los catamaranes se acerca a Trasatlánticos y entra por el norte del morro de Cangas. Se mantiene una trayectoria de reserva si cambia la costa o los obstáculos. El horario, las curvas y las velocidades están simulados. Sin información de sondas o seguridad de la navegación.

### Canal de O Berbés y explanada industrial

[Planta y cuatro vistas](docs/pruebas/berbes/). Se midieron los ejes sobre las teselas PNOA 4-3 y 5-3, con la 5-4 para los talleres interiores. La máscara se conserva. El frente portuario se sitúa en el terreno y los obstáculos en [berbes.ts](src/berbes.ts). Se retira el antiguo rectángulo de 493 × 115 m en el agua, que quedaba separado de la costa. La nueva explanada de astilleros mide 454 × 115 m. Los seis talleres se apoyan detrás de la franja despejada. En el frente pesquero, siete naves con giro aproximado de 21° respecto al eje del muelle y otra cubierta diáfana en el interior. Se desplaza el borde modelado de la lonja 3 m hacia el agua para evitar que los faldones del terreno sobresalgan del muro. Escala, alzados, posición de grúas y relieves de la fachada son estimaciones de juego. Sin sondas ni balizamiento oficial.

### Índice para las consultas en navegación

Cada detalle de 8 m debe quedar dentro de su tesela de 4096 m. El descodificador impide duplicados y guarda la referencia por fila y columna. La interpolación triangular y el tratamiento de las uniones se mantienen. El máximo de las cotas leídas sirve exclusivamente para interrumpir las consultas de terreno en los perfiles de reflexión. Una cota a más distancia ya no puede elevar el perfil si el rayo sobrepasa ese máximo. Las estructuras se evalúan después.

### Campo de regatas frente a Vigo

Coordenadas locales en metros, X al este y Z al sur. Centro de salida (670, −325), A (340, −490), B (410, −240). La línea perpendicular al primer tramo mide 72 m. El perímetro por los centros es de unos 902 m y aumenta al abrirse en los virajes. Boyas y campo temporales de juego, sin correspondencia con marcas reales. Carta, contacto y render usan [las mismas posiciones](src/regatta.ts).

Los perfiles de los foques son una vista ortográfica hacia poniente de las Cíes. Se avanza desde el sur al norte en 107 cortes transversales con muestreo cada 8 m en X y Z. El segundo perfil conserva solo el terreno al este de X = −14 500 m. [La prueba](tests/sail-art.test.mjs) contrasta las alturas antes de exagerar la escala vertical.

## Ensayo de Baiona y Guixar

[Monterreal](src/monterreal.ts) sigue la ortofoto del juego a 16 m por píxel. Centro de referencia del Parador en (746,1751), posición local (−10080,13168), elevación interpolada de 27,5 m. [Puerto](src/baiona.ts), club, amarre de La Pinta, baliza, yates, torreones, vegetación y detalles de muralla son interpretaciones visuales provisionales. La malla general conserva 32 m. Pendientes MDT05, ortofoto de mayor resolución y comprobación con fotos desde el mar. Las franjas de arena de las calas se tiñen en la misma superficie.

En [Guixar](src/guixar.ts) se recorta la superficie firmada de 8 m sobre el frente portuario sin tocar las alturas originales. Centro (1454,−368), longitud 662 m, 32 defensas y 5 grúas. El contacto estrecho usa las secciones del casco o el rectángulo orientado del muelle. Las cadenas de círculos permanecen para la máscara de paso. El [faro da Porta](src/porta.ts) se sitúa aproximadamente en (−15200,3528) con 54 m de terreno, según el recorte de la tesela 1-4.

### Frentes y zócalos en el lote posterior a 0.12.0

Se han consultado de nuevo [la tesela de Vigo](public/geodata/5-3.webp) y [la de Cangas](public/geodata/4-3.webp). La primera vista mira al centro de la quinta alineación de [Vigo](src/vigo-front.ts) y la segunda al frente de la parcela de índice 22 del [paseo](src/cangas.ts). Son referencias de paisaje sobre el mismo marco local en metros, sin nuevos puntos de navegación. La ortofoto orienta el trazado. El número de viviendas, las alturas, los colores y los huecos son recreaciones.

En las manzanas de contexto se [muestrea la huella girada](src/district-footing.ts) con separación de unos 3 m sobre el campo interpolado del juego. Se descartan los emplazamientos con cota mínima insuficiente, tejado muy cerca del terreno cuesta arriba o más de 4,1 m de zócalo expuesto. Los umbrales son decisiones visuales. Ni el MDT ni la máscara de costa cambian. La comprobación numérica y sus límites están [en la revisión](docs/pruebas/fachadas/).

## San Simón y San Antón

El relieve de 32 m daba 1 m en el centro de la unión de las islas. El [área del puente](src/simon-site.ts) se aproxima a partir de la [tesela 7-1](public/geodata/7-1.webp), con la transformación local x = 6656 + 4u, z = −10752 + 4v. Los 4 m por píxel representan el tamaño de remuestreo. Los [puntos de comparación](docs/pruebas/san-simon/) son orientativos.

Se subdividen los triángulos originales en una rejilla de 57 × 81 vértices cada 8 m, interpolada en el rectángulo x de 7936 a 8384 y z de −7456 a −6816. Se conserva la muestra original y solo se rebaja la superficie firmada alrededor de la unión. El recorte se identifica como interpolado para distinguirlo de los del MDT05. El faldón sumergido únicamente cierra el relieve. Sin sondas ni gálibo acreditados, el puente sigue bloqueado, incluidas las tres aberturas. El desembarco y el puente comparten una planta cada uno con la carta y el motor de contactos.

## Bouzas · Terminal de vehículos

En [el mosaico base](public/geodata/ria.webp), con el origen de pantalla en la esquina noroeste, x = 16u − 22016 y z = 16v − 14848. Las 53 columnas u de 1200 a 1252 cortan el límite exterior del relleno de la terminal. El primer píxel con rojo ≥ 125 entre las filas 985 y 1024 produce por mínimos cuadrados v ≈ 1004,34 − 0,4373(u − 1226). El primer valor positivo del relieve en esas columnas, muestreado cada metro, da v ≈ 1003,29 − 0,4323(u − 1226). El [eje elegido](src/bouzas-site.ts) sigue la segunda línea para que el saliente sea continuo con la costa del juego.

Se limita la envolvente de la malla al pie del muro. Cambian 19 valores de la superficie firmada de 32 m en memoria. Se conserva el vector original de cotas. La planta de la explanada, las 47 defensas y el casco son compartidos por la carta y el contacto. Los extremos del muelle, altura, rampas, pilas de iluminación, coches y ocupación del atraque son aproximaciones. La [comparación](docs/pruebas/bouzas/) documenta el encuadre y la referencia aérea.

## Alcabre y el borde norte de Samil

Origen en los dos GeoTIFF y los JPEG con JGW del lote de Work, con las mismas licencias y atribuciones indicadas arriba. El MDT05 se muestrea por interpolación bilineal a intervalos de 8 m entre (−4544, 1728) y (−3040, 2848). La [malla](src/alcabre.b64) contiene 189 × 141 cotas enteras. El borde se funde con la malla de 32 m. Solo se recortan los triángulos de contacto y dibujo cubiertos por el espigón en [alcabre-site.ts](src/alcabre-site.ts). Las 49 cotas interiores afectadas siguen intactas en el original. Las piedras de adorno se apoyan en la pendiente. La profundidad y el calado real se desconocen.

[4-4.bin](public/geodata/4-4.webp) ocupa 199 010 bytes. Cubre 4096 × 4096 m desde (−5632, 1536) con 1024 × 1024 píxeles. Se proyecta la cuadrícula local a ETRS89 / UTM 29N sobre GRS80, tomando el centro de cada píxel JGW. El origen del juego está en E 522440,14 N 4676903,65 m, distinto del origen de los GLB. El JPEG de 4 m da paso al de 10 m entre N 4674170 y 4674010 m. Al sur, el remuestreo no aumenta la resolución de origen. Los píxeles de mar se neutralizan. Como en otras teselas, se pide la imagen al aproximarse a su centro y se conserva el atlas si falla.

El [generador](scripts/geo/alcabre.mjs) comprueba cada una de las seis huellas de origen antes de interpretar su archivo. El lector TIFF se limita a esas dos versiones exactas. El clasificador de color usa la propia tesela y produce [un mapa de candidatos](src/alcabre-cover.ts) cada 16 m. Las manchas oscuras de vegetación y los tonos teja permiten recrear la distribución de copas y viviendas. Ni las especies ni los edificios individuales están verificados.

Después de la extracción con `import_work.py`, usar Node 24 y un directorio temporal. `ORIGEN` señala a la subcarpeta `Ria-de-Vigo` que contiene el manifiesto. El códec queda fuera del repositorio, del navegador y de la compilación ordinaria.

```sh
TRABAJO=$(mktemp -d)
npm install --prefix "$TRABAJO/codec" --ignore-scripts --no-audit --no-fund jpeg-js@0.4.4
node scripts/geo/alcabre.mjs "$ORIGEN" "$TRABAJO/salida" "$TRABAJO/codec/node_modules/jpeg-js"
cmp "$TRABAJO/salida/4-4.bin" public/geodata/4-4.bin
cmp "$TRABAJO/salida/alcabre-cover.ts" src/alcabre-cover.ts
node --experimental-strip-types --test tests/alcabre.test.mjs
```

Comparar las huellas **sin comprimir** que imprime el generador para la malla y **del archivo** para el JPEG con las de la prueba. Las cabeceras y el flujo comprimido pueden variar con zlib. El código de muestreo, la decodificación y la codificación se ejercitaron en V8 con adaptadores. Queda repetir la secuencia con Python y Node 24.

## Praia de Samil

[Contorno](src/samil-site.ts) trazado sobre el JPEG de la ría a 10 m con JGW del paquete de Work. Son 23 puntos cada 64 m desde z = 3056 hasta z = 4464. Entre z = 3216 y 4336 se reconstruye la pendiente de la arena sobre el relieve de 32 m. La cuadrícula local de 93 × 193, con paso de 8 m, interpola ese relieve. Conserva las muestras sin la edición local en `land` y empata los extremos con los triángulos exteriores. En la misma tesela se carga la malla de Alcabre, sin solape. [Ortofoto con retícula de 100 m](docs/pruebas/samil/posicion.png). La resolución de la imagen, la marea y la identificación de la arena clara limitan la precisión.

En cada cambio del selector se recalculan 281 cortes de la malla por bisección. El incremento de +1,2 m provoca un avance horizontal hacia el este de 17,2 a 29,8 m en el juego. El último tramo de ola se suaviza alrededor de esa franja para que no asomen parches de arena durante el paso de una cresta. La pendiente, la línea húmeda, el abrigo y el color del agua no son observaciones ni batimetría.

### Banco de arena del ejercicio

[Modelo local](src/samil-bank.ts) para z entre 3216 y 4336. Se extiende la pendiente ficticia anchura/altura de la playa hacia el oeste, con transición de 72 m en los extremos. El primer toque se calcula con los extremos de quilla u orza del barco adrizado. La carta dibuja el límite para una punta sin eslora. Al elegir una salida se exige margen de giro. La máscara de costa y de orilla inundada sigue cerrando la navegación. No se han incorporado sondas, niveles referidos al cero hidrográfico ni datos de corrientes.

## Illa de Toralla

Los originales de cobertura amplia son `ria.tif`, `ria.jpg` y su JGW. El comando de [Alcabre](#alcabre-y-el-borde-norte-de-samil) también genera [toralla.b64](src/toralla.b64) y [la tesela histórica 3-4.bin](https://github.com/victor-cordoba/rias-sailing/blob/75a49008/public/geodata/3-4.bin). La longitud de las franjas TIFF se lee como SHORT y su posición como LONG en estos ficheros. Conservar la comprobación de huellas previa a la lectura. La prueba de regeneración en memoria dio las mismas huellas de malla sin comprimir y foto de Alcabre.

- El recorte local de (−6528, 4256) a (−5664, 5504) contiene 109 × 157 nodos cada 8 m. Se interpola el MDT25 y se empalma el perímetro con la malla de 32 m. La punta rocosa norte se une con [una corrección escénica](src/toralla-site.ts). La interpolación mantiene las limitaciones del original de 25 m.
- La tesela 3-4 comienza en (−9728, 1536). La original ocupa 9587 bytes con 512 × 512 píxeles y 8 m por píxel interpolados desde la ortofoto de 10 m. Se neutralizan los píxeles sobre el agua. En el juego actual se carga [3-4.webp](public/geodata/3-4.webp), de 1536 × 1536, al acercarse. Se conserva el atlas en caso de error.
- [Contraste de planta](docs/pruebas/toralla/). El eje estimado en 19 cortes de la franja clara de la ortofoto se sitúa en (−5805,4, 4984), con pendiente Δx/Δz de 0,90158. Se han recreado 408 m de tablero, con accesos de 24 y 66 m. El tablero y los dos accesos forman un rectángulo cerrado de 498 × 9,1 m. Las alturas, el número de vanos y los apoyos son ilustrativos. No se ha medido un gálibo ni una profundidad.

Para reproducir tras el generador, comparar `git show 75a49008:public/geodata/3-4.bin | cmp "$TRABAJO/salida/3-4.bin" -` y ejecutar `node --experimental-strip-types --test tests/toralla.test.mjs`. La [prueba](tests/toralla.test.mjs) fija la huella de los 34 246 bytes de malla antes de comprimir, comprueba el lector de franjas y recorre todo el borde.

## Praia do Vao en Coruxo

El [perfil](src/vao-site.ts) usa 18 cortes de la franja clara del JPEG de 10 m del lote de Work, en dirección norte a sur y separados 32 m. Se contrastó la altura con los triángulos de 32 m y se interpolaron 101 × 97 vértices cada 8 m en el rectángulo local de (−5600, 4640) a (−4800, 5408). Se conservaron los valores originales y los cuatro bordes. La superficie local de dibujo y colisión modifica 1910 cotas. El relieve y el remate de las dunas son una recreación. No se conocen la altura del mar durante el vuelo ni las sondas.

El perfil dinámico va de x = −5536 a −5120. Al subir el nivel del juego de 0 a 1,2 m la línea de agua avanza hacia el sur entre 21,8 y 33,8 m en las muestras de un metro. La carta usa el calado de la quilla u orza y la misma pendiente simulada que el barco. La sonda de contacto sí considera la longitud de la quilla. Se conserva el cierre por tierra aunque la marea inunde la costa. [Cortes sobre ortofoto](docs/pruebas/vao/). Se reutiliza el JPEG 4-4 del juego sin nuevas peticiones.

### A Fontaíña y la parte baja de Coruxo

- El mismo [proceso de Alcabre](scripts/geo/alcabre.mjs) usa la pareja `ria.jpg` y `ria.jgw` de 10 m y el MDT25 del paquete Work. El fichero adicional `public/geodata/4-5.bin` tiene 512 × 512 píxeles a paso de 8 m, 76.377 bytes y SHA-256 `da95228d06ea2978522521b40117ff153bf617fa9b6e0824662961acf284d4ca`. Va inmediatamente al sur de 4-4. Remuestrear no añade precisión. Las fotos y la máscara se sirven desde el propio juego.
- Copiar también `coruxo-index.ts` del directorio de salida a `src/`. Su SHA-256 es `6b5766c90ddb900f2a9404c24594b1ef31a141db5f8ff269f284290e92daa3fe`. Conserva indicios de tejados y copas cada 16 m y una escala de 16 tonos para variar el color del mar según la imagen original. Los píxeles claros no establecen que exista una roca ni dan una profundidad.
- El recorte de O Vao sobre la malla base se extiende hasta X −4448 y Z 4352. Conserva los valores del modelo y modifica la superficie del juego en 3.841 de 19.285 vértices. Son 40 puntos de control cada 16 m, dos cabos y un arenal. El centro elegido para el encuadre queda a unos 38 m del centro meteorológico de Fontaíña (2071, referencia secundaria [de MeteoGalicia](https://github.com/SDochkin/galicia-praias/blob/d120934a2b5c79fa1fa32b07c6aee3fcf5f48305/catalog.json)). Los límites de la arena, la orilla sureste de Toralla y las pendientes son aproximaciones.
- [Ortofoto con la costa dibujada](docs/pruebas/coruxo/ortofoto.png). PNOA cedido por © Instituto Geográfico Nacional de España y Xunta de Galicia, CC BY 4.0. Reproyección local, recorte, trazado y cambios de color para el simulador. Sin uso náutico.

### Embarcaciones varadas

El [plan de conservación de O Vao y O Baluarte](https://github.com/oscarotero/dog/blob/8df5e8c50037338dedc7ef023ccdc8afb37f67a6/files/2020/2020-10-28/5.html#L191) señala la concentración de gamelas en A Fontaíña. La [relación del DOG](https://github.com/oscarotero/dog/blob/8df5e8c50037338dedc7ef023ccdc8afb37f67a6/files/2022/2022-10-14/35.html#L284-L289) recoge para una coruxeira de la playa 4,50 m de eslora, 1,65 m de manga y 0,58 m de puntal. Se usaron las medidas y el [principio constructivo](https://github.com/oscarotero/dog/blob/8df5e8c50037338dedc7ef023ccdc8afb37f67a6/files/2017/2017-06-09/50.html#L61) de fondo plano con tablas longitudinales. Los puntos de [A Fontaíña y O Baluarte](https://github.com/oscarotero/dog/blob/8df5e8c50037338dedc7ef023ccdc8afb37f67a6/files/2019/2019-04-12/1.html#L9180-L9247) identifican las playas. No indican los amarres. Los ocho emplazamientos, el tamaño reducido de las dos barcas en Samil, el reparto y el color de cada casco son decisiones artísticas. El terreno sigue compartiendo cotas con la carta.

## Entrega de ortofotos JPEG

En la rama posterior a 0.13.0, la extensión de transporte `.bin` conserva exactamente los bytes JPEG de 3-4, 4-4 y 4-5. El generador, la reproyección, la codificación y las huellas originales se conservan. Para abrir el derivado fuera del juego se puede renombrar una copia a `.jpg`. [Motivo y mediciones](docs/HOSTINGER.md). El resto del atlas usa WebP. El juego sigue mostrando el mosaico general si un archivo de detalle falta o se interrumpe su descarga.

## Abrigo de Canido

- El relieve de 25 m dibujaba el dique como un montículo 60 m al oeste y rellenaba la dársena. [canido-site.ts](src/canido-site.ts) devuelve el agua en la malla de 32 m y en el parche de Toralla, y [canido.ts](src/canido.ts) levanta la obra sobre su trazado: codo en (−6047, 5490), morro en (−6006, 5443) y arranque en (−6008, 5557), leídos en la ortofoto PNOA 2023 y en el relieve de 2 m de la Xunta (coronación de 4 a 6 m). © Instituto de Estudos do Territorio. Xunta de Galicia.
- La rampa, el muro hacia la playa y el club ocupan su sitio en la foto. Las alturas, la baliza, las farolas, la escollera y las 18 barcas fondeadas son de ambientación. No es una carta ni sirve para navegar.
- El fondo del agua se rehízo solo en la ventana (−6400, 5248) a (−5664, 5760) con `scripts/mar/costa.mjs`, `fondo.py` y [ventana.py](scripts/mar/ventana.py). El resto de `fondo.webp` no cambia.
- En A Fontaíña, [teselas.py](scripts/costa/relieve/teselas.py) cubre la cubierta negra del bloque alto y sus sombras (`CUBIERTAS`), que salían como manchas en la ladera; su fachada gris se lee en la misma foto (`fronts` en [homes.ts](src/homes.ts)).

## Frente de Vigo · Náutico, Estación Marítima y hotel

- [nautico.ts](src/nautico.ts) dibuja la sede del Real Club Náutico (Castro Represas y Alonso Pérez, 1945) como el barco blanco que es: tres cubiertas escalonadas, proa redonda hacia la marina, toldo plano, puente y mástil. La planta se leyó en la ortofoto PNOA 2023 (© Instituto de Estudos do Territorio. Xunta de Galicia). El muelle y sus contactos no cambian; el edificio real queda unos 40 m al este del muelle del juego.
- La Estación Marítima lleva arcos de granito en el bajo, plantas azul marino, terraza con barandilla y sala acristalada en el extremo suroeste. El rótulo «VIGO» se conserva.
- El hotel de Cánovas del Castillo pasa de 12 a 18 plantas y es claro; los bloques vecinos, de ladrillo.
- Alturas, número de ventanas, banderas y colores son una reconstrucción escénica a partir de fotografías de [Turismo de Vigo](https://turismodevigo.org/en/node/2255) y de prensa local, consultadas sin redistribuir.

## Canido · Referencias para retomar

Reconocimiento previo, pendiente de modelar. PNOA Máxima Actualidad, IGN y Xunta de Galicia, CC BY 4.0 scne.es. Dos consultas WMS en ETRS89 / UTM 29N (EPSG:25829) del 22 de diciembre de 2026. [Ensenada a 1 m por píxel](https://www.ign.es/wms-inspire/pnoa-ma?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=OI.OrthoimageCoverage&STYLES=&CRS=EPSG:25829&BBOX=516000,4670940,517200,4671840&WIDTH=1200&HEIGHT=900&FORMAT=image/jpeg) y [dique a 0,25 m por píxel](https://www.ign.es/wms-inspire/pnoa-ma?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=OI.OrthoimageCoverage&STYLES=&CRS=EPSG:25829&BBOX=516320,4671220,516620,4671470&WIDTH=1200&HEIGHT=1000&FORMAT=image/jpeg). Son escalas de consulta. La capa de máxima actualidad puede cambiar.

En el detalle de 1200 × 1000 píxeles el origen superior izquierdo es E 516320, N 4671470 m. Como guía de redigitalización, el eje del abrigo pasa aproximadamente por (450,530), (290,268) y (465,80) en píxeles. La rampa se distingue entre (610,546), (630,406), (745,423) y (723,560). Revisar el contorno de escollera, la rampa y los fondeos antes de definir obstáculos para el barco y la carta. La ortofoto no da cotas ni calados.

Contrastar con las fotografías de Turismo de Vigo del [club y la escuela de vela](https://www.turismodevigo.org/sites/turismodevigo/files/lug330.jpg), [la playa de Canido](https://www.turismodevigo.org/sites/turismodevigo/files/lug204.jpg), [Fuchiños](https://www.turismodevigo.org/sites/turismodevigo/files/lug203.jpg) y [A Sobreira](https://www.turismodevigo.org/sites/turismodevigo/files/lug233.jpg). Referencias de consulta sin redistribución. La fachada blanca del club, la terraza, los ventanales oscuros y las rocas del abrigo son las primeras referencias para reconocerlo desde cubierta.

## Fondo para el color del agua

`fondo.webp` cubre el atlas a 16 m por píxel. R guarda la raíz de la profundidad entre 40 m, G la parte de arena y B la distancia a la orilla en metros más 128. Se dibuja, pero ninguna colisión, calado ni medida de la simulación lo consulta.

- Mar adentro manda EMODnet, de unos 115 m por celda. Sus celdas de tierra se rellenan con el mar vecino.
- A menos de 50 m de la orilla manda un perfil supuesto: 4,5 % en playa y 16 % en roca. Entre 50 y 240 m se funden los dos.
- Las playas salen de los perfiles que ya usa el juego y de los píxeles claros de la ortofoto junto al agua.
- San Martiño conserva su propio fondo de 2 m por píxel.
- Las algas, la turbidez y el tono son una interpretación visual. No es una carta ni sirve para navegar.

## Faros de noche

Ritmo, color, alcance y número nacional: [lista de balizamiento de la Autoridad Portuaria de Vigo](https://www.apvigo.es/es/paginas/balizamiento), consultada el 31 de diciembre de 2026. Posición: centro de cada torre leído en la ortofoto PNOA de máxima actualidad del IGN (CC BY 4.0 scne.es) a 17 cm por píxel, con unos 3 m de margen. Altura del foco: [The Lighthouse Directory](https://ibiblio.org/lighthouse/esgas.htm), de Russ Rowlett (Universidad de Carolina del Norte). No es una fuente oficial. El Libro de Faros del IHM y la lista de la NGA no respondieron ese día. Se contrastó con el suelo del MDT05 más la altura de la torre y no hay contradicciones.

| Faro | Antes | Ahora | Movido |
| --- | --- | --- | --- |
| Monte Agudo (04730) | Fl G 5s 24m | Fl G 5s 24m 5M | 16 m |
| Monte Faro (04740) | Fl(2) 8s 185m | Fl(2) 8s 185m 16M | no |
| Punta Canabal (04745) | Fl(3) 20s 60m | Fl(3) 22s 63m 5M | no |
| Cabo Vicos (04750) | Fl(3) R 9s 94m | Fl(3) R 9s 94m 5M | 37 m |
| Illa Boeiro (04755) | Fl(2) R 8s 23m | Fl(2) R 7s 23m 5M | 184 m |
| Cabo Home (04760) | Fl 3s 38m | Fl 3s 38m 10M | 6 m |
| Punta Subrido (04761) | Oc 6s 53m | Oc 6s 53m 10M | 162 m |
| Punta Robaleira (04770) | Fl(2) R 8s 29m | Fl(2) WR 7,5s 29m 10/7M | 77 m |
| Cangas, extremo del dique (04840) | Fl(2+1) R 15s 7m | Fl R 5s 5M | 10 m |
| A Guía (05010) | Oc(2+1) 20s 37m | Oc(2+1) 20s 37m 20M | 6 m |
| Cabo Silleiro (05280) | Fl(2+1) 15s 85m | Fl(2+1) 15s 85m 30M | 12 m |
| Museo do Mar | F 18m | fuera de la carta | no |

El ritmo de Cangas era el de otra luz, la 04850, del muelle. Del extremo del dique no hay altura contrastada y no se escribe. La luz del Museo do Mar es particular y no está en la lista: se sigue viendo en el juego. Robaleira tiene sectores blanco y rojo; el juego la dibuja roja porque no tenemos los límites. El alcance es el de la lista y el juego no lo simula. Las duraciones de cada destello, salvo las del directorio, son del juego. Las farolas se reparten por las zonas claras de la ortofoto y no representan alumbrado real.

## Carta de las lecciones

La dibuja [carta-draw.ts](src/carta-draw.ts) sobre el mismo relieve que el casco. Las abreviaturas de las luces son las internacionales de la OHI (S-4): Fl, Oc, R, G y WR. No se ha usado ninguna carta del Instituto Hidrográfico de la Marina.

**Fondos.** Fuera de San Simón, `fondo.webp` (EMODnet, 115 m por celda): líneas y números en cursiva son del modelo, no sondas. Comparado de nuevo con EMODnet a más de 300 m de tierra, se separa entre 0,2 y 0,4 m de media. Dentro de San Simón, `sansimon.bin`: malla de 10 m de sonda multihaz de febrero y marzo de 2012, [INTECMAR, Xunta de Galicia, proyecto RAIAco](https://xeocatalogo.intecmar.gal/geonetwork/srv/api/records/GLG_INTECMAR_BATIMETRIA_SANSIMON_2014), levantada por CartoGalicia. Se permite cualquier uso si se cita al INTECMAR. La prepara [sansimon.py](scripts/mar/sansimon.py) a 16 m por celda. Allí EMODnet daba unos 6,5 m de más, y algo más de la mitad de lo sondado queda en seco en la bajamar más baja.

La ficha de esa sonda dice que las alturas van sobre el nivel medio de Alicante. No cuadra con el MDT05 del IGN: en 991 puntos de la orilla de 1,8 a 4 m quedan 1,8 m por encima, justo la diferencia de 1,772 m con el cero del puerto que da la propia ficha. Se leen sobre el cero del puerto. Es una deducción nuestra: si la ficha tuviera razón, habría 1,8 m más de agua. Las franjas sin sonda hasta la orilla se rellenan con el valor más cercano y no llevan números.

Descartados: el modelo MBAR24 del [IHM](https://cdihm.cnig.es/CentroDescargasIHM/politica-datos), CC BY-NC, que no permite uso comercial, y la batimetría de la plataforma del [Ministerio de Agricultura, Pesca y Alimentación](https://www.mapa.gob.es/es/cartografia-y-sig/ide/descargas/pesca/plataforma-batimetria), CC BY 4.0, que pide resolver un captcha a mano y no se ha podido revisar.

**Declinación.** 0° 52' W el 1 de enero de 2027, con 10' al año hacia el este, en 42,22 N 8,80 O: [calculadora de la NOAA](https://www.ngdc.noaa.gov/geomag/calculators/magcalc.shtml), modelo WMM-2025, con un margen de 0,34°, consultada el 31 de diciembre de 2026. El modelo IGRF da 0,905° W para el mismo día. La calculadora del IGN no estaba disponible. La tablilla de desvíos es de un barco inventado.

**Cuentas.** La rejilla local es plana. Frente a la loxodrómica del elipsoide WGS84, en cinco derrotas de 3 a 13 millas entre faros, la distancia se separa menos de un 0,3 % y el rumbo, menos de 0,15°. Lo comprueban [las pruebas](tests/carta.test.mjs).

## Panxón y la cima de Monteferro

Dique, muelle, club, barcas, Templo Votivo do Mar y Monumento á Mariña Universal van en [panxon.ts](src/panxon.ts). Las plantas se leen en la ortofoto de 2023 de la Xunta (© Instituto de Estudos do Territorio); el templo y el monumento se sitúan además por sus coordenadas publicadas (42,145667 N, 8,82331 O y 42,153756 N, 8,844387 O). El relieve de 32 m extendía el dique en un bajo llano: esos vértices vuelven al mar en [height-field.ts](src/height-field.ts) y `fondo.webp` se rehízo solo en la ventana X −8160 a −7840, Z 11248 a 11456 con [ventana.py](scripts/mar/ventana.py).

Alturas, huecos, colores, baliza verde, barcas y la orientación del monumento son estimaciones a partir de fotografías públicas, consultadas sin redistribuirlas: el [monumento](https://es.wikipedia.org/wiki/Monumento_a_la_Marina_Universal) y [Panxón](https://es.wikipedia.org/wiki/Panj%C3%B3n) en Wikipedia y Commons, y [Monteferro](https://www.galiciamaxica.eu/galicia/pontevedra/monteferro/) en Galicia Máxica. No es una ayuda a la navegación: la baliza y los fondeos son decorado.

## San Simón con la foto de 2023 y Rande de noche

Los once edificios de las islas, el muelle principal en L, el muelle del este y el de San Antón se leen de la ortofoto PNOA de 2023 de la Xunta a 0,5 m por píxel, y las plantas, de las alturas de objetos de 2009-2010 (mismos servicios y atribución que el resto de la costa: «Cartografía cedida por © Instituto de Estudos do Territorio. Xunta de Galicia»). Las [posiciones, giros y tonos de cubierta](src/simon.ts) son lecturas de esa imagen. La orilla del juego sigue viniendo del relieve de 32 m y queda hasta unos 20 m al oeste de la real, así que los muelles se apoyan en la orilla del juego y no en la medida. El muro perimetral sigue esa misma orilla y deja libres la punta sur, el estrecho y los muelles. Ventanas, cornisas, espadaña, farolas y arbolado son interpretación.

Rande de noche: el alumbrado va integrado en el pretil, sin columnas ([Thorn Lighting, caso del puente de Rande](https://www.thornlighting.es/es-es/soluciones/case-studies/road-and-tunnel/puente-de-rande/TLG_CaseStudy_Puente_de_Rande.pdf)); los pórticos llevan luces rojas de obstáculo y los tirantes exteriores se iluminan con proyectores desde el tablero ([nota de Audasa sobre la autorización de AESA, 22-04-2020](https://www.audasa.es/storage/NP-AESA-autoriza-el-balizamiento-de-los-cuatro-tirantes-exteriores-de-Rande.pdf)). Solo se consultaron los resúmenes de ambas fuentes. El número de luces, su separación, el color y la intensidad con que se bañan los tirantes y los pórticos en el [puente](src/rande.ts) y en las [luces](src/night-lights.ts) son interpretación.

## Ría de Aldán

Las 114 bateas, el puerto de Aldán (espigón, muelles, explanadas y tres naves) y el muelle con pantalán del fondo de la ría van en [aldan.ts](src/aldan.ts). Posiciones y contornos se leen en la ortofoto PNOA de 2023 de la Xunta (© Instituto de Estudos do Territorio. Xunta de Galicia) a 1 m por píxel; las bateas se localizaron automáticamente sobre esa foto y reflejan solo la fecha del vuelo, no un registro de acuicultura. El relieve de 32 m rellenaba la dársena del espigón y el pie del muelle: seis vértices vuelven al mar en [height-field.ts](src/height-field.ts) y `fondo.webp` se rehízo solo en las ventanas X −7904 a −7616, Z −4416 a −3968 y X −8064 a −7808, Z −3712 a −3488.

Alturas, colores, puertas, la luz del morro, coches y barcas son decorado: no aparecieron fotografías útiles del puerto visto desde el agua. No es una ayuda a la navegación.

## Lámina norte · rías de Pontevedra y Arousa

El mapa es una lista de láminas ([sheets.ts](src/sheets.ts)) que comparten origen, ejes y la red de teselas de 4096 m contada desde (−22016, −14848). `vigo` es la de siempre y no cambia. `norte` va de (−30208, −51712) a (16896, −14848): Ons, Sanxenxo, Pontevedra, O Grove, Sálvora, la ría de Arousa hasta Catoira y Corrubedo. Al norte y al oeste de la primera esquina las columnas y filas son negativas y se escriben con «n»: `3-n2` es la columna 3, fila −2.

| Archivo | Qué es | De dónde sale |
| --- | --- | --- |
| `norte.bin` | Relieve a 32 m, VIG2 en gzip. La cota lleva signo: bajo el agua sigue una pendiente inventada que solo sitúa la orilla | Relieve de la Xunta a 8 m, y a 2 m en los sectores de costa |
| `norte.webp` | Foto general a 23 m por píxel, sin mar y al tono de los sectores | Ortofoto de 2023 |
| `fondo-norte.webp` | Profundidad, tipo de fondo y distancia a la orilla a 16 m, como `fondo.webp` | EMODnet mar adentro; cerca de tierra es una estimación. No es una sonda |
| `<tesela>.webp`, `casas-`, `arboles-`, `rocas-` | Detalle de cada sector de costa, igual que en la ría de Vigo | Relieve de 2 m, alturas de objetos de 2009-2010 y ortofoto de 2023 |

Cartografía cedida por © Instituto de Estudos do Territorio. Xunta de Galicia. Fondo: EMODnet Bathymetry, CC BY 4.0.

**Rehacerla.** Desde `scripts/costa/relieve`: `python3 fuentes.py <tesela> <trabajo>/sectores` baja un sector (unos minutos); `casas.py`, `teselas.py`, `arboles.py` y `rocas.py <trabajo>/sectores <tesela>` lo preparan, y `python3 norte.py <trabajo>` escribe las tres primeras filas. Un sector nuevo se apunta en `northTiles`.

**Memoria.** Las láminas lejanas no cuestan lo mismo que la cercana: la malla completa de una tesela se construye al acercarse, las de más de 24 km usan un paso de 256 m y las de más de 40 km no se dibujan. El fondo es una ventana del tamaño de la primera lámina que sigue al barco ([seabed.ts](src/seabed.ts)).

### Faros y balizas del norte

Posición, color, ritmo y alcance: © colaboradores de OpenStreetMap, ODbL 1.0 (`seamark:*`, consultado el 1-1-2027), contrastados con The Lighthouse Directory. No son los de una lista oficial, no llevan número nacional y por eso no salen en la carta de las lecciones. Donde las dos fuentes no coincidían: Illa de Rúa, 2+1 cada 21 s (OSM dice 2 cada 7 s); Punta Cabalo, 4 cada 11 s (el directorio dice 13 s), y Pombeiriño, 2 verdes cada 12 s (OSM dice 1 cada 5 s). Son decorado, nunca ayuda a la navegación.

### Ribeira, Palmeira, Aguiño, Sálvora y Corrubedo

[ribeira.ts](src/norte/ribeira.ts). Bordes de muelles, diques y pantalanes, plantas de las naves y sitio de cada barco: leídos en la ortofoto de 2023 y en el relieve de 2 m; algunos pantalanes y la posición de las luces, de © colaboradores de OpenStreetMap, ODbL. Forma y altura de los faros: The Lighthouse Directory. Alturas de las naves, puertas, colores y superestructuras son decorado. Los siete retales de relieve salen de `python3 ribeira.py <trabajo>/sectores`, que devuelve el terreno al mar al pie de los muelles. En Sálvora ninguna de las casas del vuelo era real (eran bolos y árboles): se quitan todas y la aldea, el pazo, la capilla y el faro se levantan aparte.

### Rianxo, Boiro y A Pobra do Caramiñal

[barbanza-site.ts](src/norte/barbanza-site.ts) son los planos y [barbanza.ts](src/norte/barbanza.ts), la obra: puertos de A Pobra, Cabo de Cruz, Escarabote, Rianxo y Bodión. Bordes de muelles y diques, naves, rampas y barcos abarloados, leídos en la ortofoto de 2023 y en el relieve de 2 m; pantalanes y luces, de © colaboradores de OpenStreetMap, ODbL. El sitio y el largo de las filas de barcos son los de la foto; cada barco suelto, su color, las alturas de las naves y las puertas son decorado. Las dos balizas de la bocana de Rianxo están en su sitio, pero no se encontró su ritmo y no se encienden. Los cinco retales de relieve salen de `python3 barbanza.py <trabajo>/sectores`: devuelve al mar el terreno al pie de los muelles y debajo de los diques, que se levantan enteros en el código.

### Ría de Muros y Noia

Dos láminas más. `muros` va de (−38400, −68096) a (−5632, −51712): Porto do Son, Portosín, Noia, O Freixo, Muros, Monte Louro, Lariño y Portocubelo. `poniente`, de (−38400, −51712) a (−30208, −14848), es solo mar: el faro de Corrubedo queda a 380 m del borde de `norte` y sin ella no se podía doblar el cabo.

- **Datos.** Los mismos servicios y licencias que `norte`, con 17 sectores de costa. `python3 norte.py <trabajo> lamina=muros` (o `lamina=poniente`) escribe relieve, foto y fondo; la primera fila de `norte.bin` manda en la costura. Un sector nuevo se apunta en `murosTiles`.
- **Puertos.** [muros-site.ts](src/norte/muros-site.ts) son los planos y [muros.ts](src/norte/muros.ts), lo propio de la ría; muelles, naves, pantalanes y barcos salen de las piezas de `barbanza.ts` y los faros, de las de `ribeira.ts`. Bordes, naves, rampas y barcos abarloados, leídos en la ortofoto de 2023 y en el relieve de 2 m; algunos pantalanes y las luces, de © colaboradores de OpenStreetMap, ODbL. Forma y altura de los faros: The Lighthouse Directory. Alturas de naves, colores, puertas y superestructuras son decorado.
- **Retales.** Ocho, con `python3 muros.py <trabajo>/sectores`. El mismo guion abre en `fondo-muros.webp` la canal de O Freixo a Testal: su trazado es el de la ortofoto y sus 4,5 m, una estimación. Hay que pasarlo después de `norte.py`.
- **Viaducto de Noia.** La traza es la de la ortofoto. El alto del tablero (11 m) y las pilas se estiman por la sombra: no se encontró el gálibo. Un casco pasa; un palo, no. Por eso el puerto de Noia es Testal, aguas abajo.
- **Bateas.** Las 126 de la ría, junto a Abelleira y A Creba, en [muros-bateas-data.ts](src/norte/muros-bateas-data.ts), localizadas igual que las demás y miradas una a una. Diez se colocaron a mano con las medidas de sus vecinas.
- **Límites.** La luz de dos boyas y de algún dique lleva un ritmo supuesto. Las marismas de Noia se ven a la cota del vuelo.

### Bateas del norte

Las 2.699 bateas de las rías de Arousa (2.463) y Pontevedra (236, con Bueu y Marín), y aparte las 126 de Muros y Noia, van en [bateas.ts](src/norte/bateas.ts) y [bateas-data.ts](src/norte/bateas-data.ts): posición, giro, medidas y tono de cada una, leídos en la ortofoto de 2023 a 1 m (© Instituto de Estudos do Territorio. Xunta de Galicia). Es la foto de aquel vuelo, no un registro de polígonos ni una ayuda a la navegación. La altura, los flotadores y las maderas son decorado.

- **Cómo se localizaron.** Manchas más claras que el agua de alrededor, del tamaño de una batea y con vecinas a menos de 230 m. Las dudosas, las sueltas y las pegadas por parejas se miraron una a una sobre la foto. Fuera quedan barcos, rocas, espuma y dos naves flotantes junto a O Grove.
- **Precisión.** Un par de metros en el centro; unos grados en el giro. Las medidas van de metro en metro a lo largo y en cuatro anchos.
- **Peso.** Seis bytes por batea. Los flotadores se ven desde lejos con tres piezas; travesaños y vigas, solo cerca. Cada cuadrado de 4.800 m se construye al acercarse.
- Si una zona pone un muelle o un puerto sobre alguna, `northRafts` tiene su posición. Una prueba de `tests/bateas.test.mjs` avisa si alguna obra queda a menos de 30 m de una batea.

### Añadir o completar una zona

Cada tramo de costa es un archivo de [src/norte](src/norte) y nadie más lo toca. El tipo está en [zone.ts](src/norte/zone.ts).

1. Abre el archivo de tu zona. Si es nueva, copia uno, ponle centro y alcance y añádela **al final** de la lista de [zones.ts](src/norte/zones.ts).
2. `starts`, `beacons` y `landmarks`: salidas, luces y referencias, con `at(latitud, longitud)`. Cada salida necesita su foto en `public/ajustes` (`scripts/ajustes`). Añádelas al final de la lista de tu zona.
3. `patches`: relieve fino de un puerto o una playa. `python3 parche.py <trabajo>/sectores <tesela> oeste norte este sur <nombre>`, con cotas de 32 en 32 m. `sanxenxo-puerto.bin` sirve de ejemplo.
4. `works(area, height)`: muelles, naves, bateas y barcos, con las mismas piezas que `port.ts`. Se ejecuta dos veces y tiene que hacer lo mismo en las dos: al empezar solo cuentan los choques (`solid`, `quay`) y al acercarse el barco a `reach` metros solo cuenta el dibujo.
5. `pads`: círculos donde los edificios sacados del vuelo dejan sitio a los tuyos. `rocks`: choques sueltos sin obra.
6. Pasa `node --experimental-strip-types --test tests/norte.test.mjs`. Comprueba archivos, nombres, costura y que a cada salida se llega navegando desde la ría de Vigo.

### Playas con gente y puertos pequeños

| Qué | De dónde sale |
| --- | --- |
| Contorno de 538 playas de las Rías y 19 de Formentera | © colaboradores de OpenStreetMap, ODbL 1.0 (`natural=beach`, consultado el 1-1-2027), recortado a la arena seca de la foto: ortofoto de 2023 de la Xunta y PNOA-MA del IGN (CC BY 4.0 scne.es). Lo hace [playas.py](scripts/costa/playas.py), con las alturas de [playas-alturas.mjs](scripts/costa/playas-alturas.mjs). Rodas y Ses Illetes se trazaron a mano |
| Barcos fondeados | Ortofoto de 2023, uno a uno ([rias-vida-site.ts](src/rias-vida-site.ts)). Los de Rodas siguen dos fotografías de Flickr |
| Pantalanes de Moaña, O Con, Bueu, Beluso y Punta Lagoa | © colaboradores de OpenStreetMap, ODbL 1.0, comprobados sobre la foto ([morrazo.ts](src/norte/morrazo.ts)) |
| Muelles, diques, naves y barcos abarloados de esos puertos | Ortofoto de 2023 |
| Agua de sus dársenas | [morrazo-ground.ts](src/norte/morrazo-ground.ts) devuelve al mar los vértices del relieve de 32 m que eran muelle o sombra de muelle |

Son recreación cuánta gente va a cada playa, las boyas de baño de Silgar y Baltar, el barco de cada plaza y las fachadas de las naves.

### Sanxenxo, Portonovo, Raxó y A Lanzada

| Qué | De dónde sale |
| --- | --- |
| Diques, muelles, dársenas, naves y posición de los barcos | Ortofoto de 2023 a 25 y 30 cm. Unos 650 barcos de pantalán y 72 fondeados están donde los pilló aquel vuelo ([sanxenxo-boats.ts](src/norte/sanxenxo-boats.ts)); no es un registro de amarres |
| Ejes de los pantalanes | © colaboradores de OpenStreetMap, ODbL 1.0, comprobados sobre la foto |
| Cota de muelles y explanadas | Relieve de la Xunta a 2 m |
| Relieve fino | [sanxenxo.py](scripts/costa/relieve/sanxenxo.py) vacía las dársenas antes de promediar a 8 m; `lanzada-ermida.bin` sale de `parche.py 2-n2 -12512 -20896 -11936 -20416` |

Son recreación la altura y las fachadas de los edificios, los colores, las jarcias, las sombrillas y los puestos de socorro. La Madama de Silgar (Alfonso Vilar, 1995) y la ermita de A Lanzada siguen descripciones públicas; no se encontró su medida y se han supuesto 5 m de figura y 7 m de cumbrera.

### O Grove, A Toxa y San Vicente

Obra en [ogrove.ts](src/norte/ogrove.ts). Trazado, posición y tamaño de muelles, diques, pantalanes, puente y hotel: medidos sobre la ortofoto de 2023. Comparados con fotografías, que no se copian ni se guardan aquí: el puente (pilas de sillería cada 41,5 m, pilotes inclinados entre ellas, pretil blanco con farolas y estribo largo en la isla), el Gran Hotel y la capilla de las conchas. Son decorado: alturas, colores, puertas, barcos, color de las luces de los diques de Meloxo, Pedras Negras y del espigón sur, y el interior de los recintos.

| Archivo | Qué es | Cómo se rehace, desde `scripts/costa/relieve` |
| --- | --- | --- |
| `ogrove-*.bin` | Siete retales de relieve a 8 m: puerto, Meloxo, A Toxa, hotel, San Vicente, playas del norte y A Balea. Donde hay dique el suelo vuelve a ser mar | `python3 ogrove.py <trabajo>/sectores` |
| `arboles-1-n3`, `arboles-2-n3`, `arboles-2-n4` | Las copas de `arboles.py` más los pinares que no reconocía, porque la foto los da azulados | `arboles.py` y después `pinar.py` con las mismas teselas |

### El monte del norte, sin velo azul

La ortofoto de 2023 da azulado el monte de las láminas `norte` y `muros`. [bosque.py](scripts/costa/relieve/bosque.py) reconoce el bosque cerrado por oscuro y rugoso, y lo contrasta con las copas del vuelo de 2009-2010: lejos de ellas solo cuenta una mancha grande y oscura, que es monte crecido después. De ahí salen dos cosas:

- Las copas que faltaban en `arboles-T.bin`, con un tope de 13.000 grupos por tesela para que el móvil no cargue más que en la ría de Vigo. El sitio de cada bosque es el real; el de cada árbol y la altura de los crecidos desde 2009 son estimados.
- El tono de `T.webp` y de las fotos generales, que se corrige en [teselas.py](scripts/costa/relieve/teselas.py) y [norte.py](scripts/costa/relieve/norte.py).

Ons, Onza y Sálvora no tienen bosque cerrado. Allí la foto manda en el color de brezo, hierba y granito (`openIsle` en [terrain.ts](src/terrain.ts)).

Orden para repetirlo: `arboles.py`, `pinar.py`, `teselas.py`, `tambo()` de `pontevedra.py` en `5-n1`, `bosque.py` y `norte.py … foto`.

[casas.py](scripts/costa/relieve/casas.py) aparta diecinueve peñas del cabo de Corrubedo que salían como casas y baja 66 cuerpos pequeños del casco viejo de Carril: su clase de altura, de 10 a 15 m, mide la cumbrera. La altura nueva, de dos a cuatro plantas, es estimada.

`crowns`, en la zona, aparta 157 copas que el vuelo daba por torres. El puente cierra el paso a cualquier barco. Las bateas no están en este archivo.

### Ons y Onza

`src/norte/ons.ts` lleva el muelle, O Curro, el faro, Os Camoucos y las playas de As Dornas, Area dos Cans y Canexol. Plantas y posiciones: ortofoto de 2023 y relieve de 2 m de la Xunta. Alzados del faro y del pueblo: fotos de Wikimedia Commons, solo como referencia. Alturas de casas, ventanas y el barco de pasaje del muelle son decorado. `ons-melide.bin`, `ons-faro.bin` y `ons-centulo.bin` salen de `parche.py` con la tesela `1-n1`. La mitad sur de la isla y Onza están en la lámina de Vigo, a 32 m, que no admite retales: por eso la arena de las tres playas es una pieza puesta sobre el terreno, y los dos vértices que dejaban una lengua de hierba junto al muelle vuelven al mar en [height-field.ts](src/height-field.ts). 139 «casas» del vuelo eran árboles y peñascos, comprobadas una a una en la foto, y se quitan con `pads`.

## Cap de Creus e Ibiza

Son dos mapas aparte de Galicia, cada uno con su origen y sus teselas de 4096 m. Se describen en [world-creus.ts](src/world-creus.ts) y [world-eivissa.ts](src/world-eivissa.ts), y sus archivos van en `public/geodata/creus/` y `public/geodata/eivissa/`.

| Mapa | Origen | Extensión | Teselas con foto |
| --- | --- | --- | --- |
| Cap de Creus | 42,285 N, 3,285 E | 24,6 × 49,2 km | 26 |
| Ibiza y Formentera | 38,92 N, 1,41 E | 45,1 × 57,3 km | 62 |

- **Relieve.** MDT05 y MDT02 del IGN (WCS), CC BY 4.0 scne.es. Malla general de 32 m (`relieve.bin`) y detalles de 8 m (`finos.txt`). Los huecos a cero del MDT02 se rellenan con el MDT05.
- **Foto.** PNOA de máxima actualidad (WMS del IGN), CC BY 4.0 scne.es. Una por tesela y un mosaico general, `mapa.webp`.
- **Línea de costa, edificios, arbolado, muelles, murallas, boyas y faros.** © colaboradores de OpenStreetMap, [ODbL](https://www.openstreetmap.org/copyright). Los archivos derivados de esos datos (`obras.json` y los de casas, árboles y rocas) quedan también bajo ODbL.
- **Fondo.** EMODnet Bathymetry, CC BY 4.0, modificado. Junto a la orilla es un perfil estimado, con la arena que se ve en la foto.

- **Roca del cabo, Tudela y Port de la Selva.** Modelo de elevaciones LiDAR de 1 m de Catalunya (vuelo de 2021 a 2023), [Institut Cartogràfic i Geològic de Catalunya](https://www.icgc.cat/), CC BY 4.0, consultado por WMS el 1-1-2027 y remuestreado a 2 m. El MDT02 del IGN no tiene datos en la punta del cabo. Con él se hacen `cabo`, `tudela` y `port` (`.bin` y `.webp`, esta con la foto del PNOA), y se corrigen las alturas de las casas y los pinos de Port de la Selva.
- **Rocas con forma de animal** (`animales.bin`). Modelos propios a partir del contorno visto en fotos. Es Camell está donde lo mide el LiDAR. La posición de es Conill y la Foca es aproximada, y el grosor y el reverso de las tres son supuestos.

La altura de una casa es la medida por el LiDAR, más abajo; si falta, sale de sus pisos en OpenStreetMap o se estima por su tamaño. Son decorado las fachadas, colores, barcos fondeados, campanarios y el alzado de las murallas. La orilla del juego sigue la de OpenStreetMap, sin marea. No sirve para navegar.

Para repetirlo, los pasos están en `scripts/mapas/`, en este orden: `osm.py`, `descarga.py`, `relieve.py`, `fondo.py`, `teselas.py` y `obras.py`. Después, para el norte de Creus, `creus_norte.py` y `animales.py`, y para Ibiza, `dalt-vila.py`, `islotes.py`, `antoni.py` y `sabinas.py`. Cada uno explica su uso en la cabecera.

### De Llançà a la frontera

Las teselas `1-n1` y `1-n2` alargan el mapa 8,2 km al norte, hasta pasar Cerbère. Las demás conservan su nombre y su sitio, porque `net` guarda la esquina de la tesela `0-0`. Una partida guardada se abre donde estaba.

- **Hasta la frontera**, las mismas fuentes que el resto. Grifeu, el Castellar de Llançà, Colera y Portbou llevan relieve de 2 m (`grifeu`, `castellar`, `colera` y `portbou`, `.bin` y `.webp`) del LiDAR de 1 m del ICGC, CC BY 4.0.
- **Al otro lado**, [IGN de Francia](https://geoservices.ign.fr/): foto BD ORTHO, relieve RGE ALTI y alturas de LiDAR HD, [Licence Ouverte 2.0](https://www.etalab.gouv.fr/licence-ouverte-open-licence/) (Etalab). Consultados por WMS el 1-1-2027, recortados y remuestreados.
- **Costa, casas y muelles**: OpenStreetMap, ODbL.
- **Edificios propios**, en [creus-frontera-site.ts](src/creus-frontera-site.ts): plantas y alturas medidas en la foto aérea y el LiDAR; alzados, mirando fotografías de Wikimedia Commons que no se usan en el juego. Ventanas, nervios y molduras son supuestos, igual que la altura del faro de Cap Cerbère (unos 10 m) y el muro roto de la torre de Querroig.
- **Casas que OpenStreetMap no tiene**, 84 entre Grifeu y Llançà y una en `1-n1`: planta y altura estimada de Microsoft GlobalMLBuildingFootprints, CDLA Permissive 2.0, con [faltan.py](scripts/mapas/faltan.py), que va el último.

- **Pueblos**: las 1.225 casas de Portbou, Cerbère, Colera y Grifeu van en `frontera.json`, con planta de OpenStreetMap (ODbL) y altura del LiDAR del ICGC (CC BY 4.0) o del LiDAR HD del IGN francés (Licence Ouverte 2.0). El color de los frentes que miran al agua se tomó mirando fotografías; los demás, las ventanas y los balcones son supuestos. Cerbère lleva relieve de 2 m (`cerbere.bin` y `.webp`).
- **Vías**: `vias.json` guarda el trazado y el ancho de cada vía de OpenStreetMap fuera de túneles y puentes. Los vagones, su número, los postes de la catenaria y las alturas de las naves del patio son decorado. El hilo de contacto no se dibuja.
- **Puerto de Colera**: OpenStreetMap no lo tiene; los pantalanes se siguieron a mano sobre la foto aérea ([creus-pueblos-site.ts](src/creus-pueblos-site.ts)).

Los pueblos y las vías los hace [frontera_pueblos.py](scripts/mapas/frontera_pueblos.py), en este orden: `suelo`, `frontera_suelo.mjs`, `casas`, `vias` y `copas`. El último quita los árboles que caían sobre casas o vías.

Lo hace [creus_frontera.py](scripts/mapas/creus_frontera.py); su cabecera da el orden y las consultas. Cose las filas nuevas a los archivos que ya había: no rehace el sur.

### Del golfo de Roses a las Medes

Cinco filas más, de la 5 a la 9, alargan el mapa 20,5 km al sur: 24,6 × 49,2 km en total y 26 teselas con tierra. Lo que había al norte de Z 8192 no cambia: el relieve coincide en 465.000 puntos.

- **Relieve, foto, costa, casas y muelles**: las mismas fuentes que el resto. Cap Castell, el cap de la Barra y las Medes (`castell`, `barra` y `medes`, `.bin` y `.webp`) tienen relieve de 2 m del LiDAR de 1 m del ICGC, CC BY 4.0, tomado del modelo con todo donde la foto enseña peña. `-lejos.webp` es la misma foto en pequeño, para más de 4 km.
- **Fondo**: `fondo-sur.webp`, EMODnet, solo se baja al acercarse a Z 8192.
- **Edificios propios**, en [creus-sur-site.ts](src/creus-sur-site.ts): plantas de OpenStreetMap y de la foto aérea, alturas del LiDAR y alzados mirando fotografías de Wikimedia Commons que no se usan en el juego. Ventanas, almenas, campanas y reloj son supuestos.
- **Retoques**: fuera las rocas que eran sombrillas, una escollera enterrada, los dedos de los pantalanes y los árboles de la Meda Gran lejos del faro.
- **Falta**: el túnel de la Roca Foradada, que un relieve de una sola altura no puede llevar.

Lo hace [creus_sur.py](scripts/mapas/creus_sur.py); su cabecera da el orden y las consultas.

En el faro y los cuarteles del cabo, la planta y las alturas salen de la foto aérea y del LiDAR. Ventanas, puertas, detalles de la iglesia y de la lonja de Port de la Selva son supuestos.

### Costa Brava, de las Medes a Palamós

Mapa aparte (`public/geodata/brava/`), con origen en 41,914 N 3,176 E y 24,6 × 28,7 km: el de Creus no carga nada más. Once teselas con tierra.

- **Relieve, foto, costa, casas, muelles y fondo**: las mismas fuentes que Creus (IGN, PNOA CC BY 4.0 scne.es, OpenStreetMap ODbL y EMODnet), consultadas el 1-1-2027.
- **Peñas y calas a 2 m**: ocho zonas del LiDAR de 1 m del ICGC, CC BY 4.0. La pendiente bajo el agua es inventada.
- **Pueblos**: 2.676 casas en `pueblos.json`, con planta de OpenStreetMap y altura del ICGC. Casi todos los colores, las ventanas y los balcones son supuestos.
- **Árboles**: el vuelo del IGN no trae vegetación detrás de Aiguablava; ese hueco se llenó con las dos capas del ICGC.
- **Sitios propios**, en [brava-site.ts](src/brava-site.ts): playas de OpenStreetMap; barcas varadas, casetas y embarcaderos, seguidos sobre la PNOA. Los alzados se miraron en fotografías de Wikimedia Commons, que no se usan en el juego.

Orden, en `scripts/mapas/`: `brava.py` (`osm`, `datos` y `hace`), `brava_rocas.py`, `alturas.py`, `alturas.mjs`, `brava_rocas.py hueco`, `verde.py`, `pisos.py`, `frontera_suelo.mjs carpeta brava` y `brava_pueblos.py`.

### Costa Brava, de Palamós a Blanes

Mapa aparte (`public/geodata/bravasur/`), con origen en 41,76 N 2,95 E y 32,8 × 28,7 km. Catorce teselas con tierra. Mismas fuentes que el tramo del norte, consultadas el 1-1-2027, con estas diferencias:

- **Casas**: donde OpenStreetMap no las tiene, la planta sale del mapa base vectorial del ICGC, CC BY 4.0 ([icgc_casas.py](scripts/mapas/icgc_casas.py)), si el LiDAR mide un edificio en más de la mitad. 7.481 van una a una en `pueblos.json`; las manzanas dibujadas enteras se cortan en casas de 6 a 9 m, y ese reparto es supuesto.
- **Peñas y calas a 2 m**: doce zonas del LiDAR de 1 m del ICGC.
- **Sitios propios**, en [brava-sur-site.ts](src/brava-sur-site.ts): plantas de OpenStreetMap, alturas del LiDAR y barcas, casetas, toldos y pasarelas seguidos sobre la PNOA.
- **Palmeras y sombrillas** de `paseos.json`: copas del LiDAR junto a los paseos de Lloret y Blanes, y zonas de hamacas leídas en la PNOA.

Orden: el de `brava`, con [brava_sur.py](scripts/mapas/brava_sur.py), `brava_sur_rocas.py`, `frontera_suelo.mjs carpeta bravasur`, `brava_sur_pueblos.py` y `paseos.py bravasur`.

### El Maresme y Barcelona

Dos mapas aparte, `maresme` (origen 41,60 N 2,615 E) y `barcelona` (41,45 N 2,305 E), de 32,8 × 28,7 km. Mismas fuentes que la Costa Brava, consultadas el 1-1-2027: relieve y alturas del LiDAR del ICGC (CC BY 4.0), foto PNOA del IGN (CC BY 4.0 scne.es), plantas de OpenStreetMap (ODbL 1.0) y, donde faltan, del mapa base del ICGC. Con estas diferencias:

- **Casas**: 16.035 y 10.354 una a una en `pueblos.json`; el resto, por teselas, con las manzanas unidas a más de 650 m del mar.
- **Frente** (`frente.json`): torres de 45 m o más y andenes. La fachada de las torres es supuesta.
- **Puertos a 2 m**: diez zonas. Se allanan toldos, grúas y setos, y se baja el blanco quemado del hormigón.
- **Arena**: donde la foto tenía agua o sombra sobre una playa de OpenStreetMap, lleva el tono del resto de la playa.
- **Palmeras**: copas del LiDAR junto a los paseos; en el Paseo Marítimo de Barcelona, además, dos filas supuestas cada 9 m.

Orden, con `M` = `maresme` o `barcelona`: [litoral.py](scripts/mapas/litoral.py), `litoral_rocas.py M carpeta` y `litoral_rocas.py M carpeta playas`, `frontera_suelo.mjs carpeta M`, `litoral_pueblos.py M carpeta` y `paseos.py M carpeta`.

### El Garraf y la Costa Daurada

Siguen hacia el sur en dos mapas aparte: `garraf` (origen 41,25 N 1,88 E, 40,96 × 28,67 km, del Prat a Cunit) y `daurada` (41,14 N 1,425 E, 36,86 × 28,67 km, de Cunit al puerto de Tarragona). Mismas fuentes y método que el Maresme, consultadas el 1-1-2027: relieve y alturas del LiDAR del ICGC (CC BY 4.0), foto PNOA del IGN (CC BY 4.0 scne.es) y plantas, vías, playas y muelles de OpenStreetMap (ODbL 1.0). Con estas diferencias:

- **Casas**: 6.207 y 8.867 una a una en `pueblos.json`, en 9 y 10 pueblos.
- **Zonas a 2 m**: seis en cada mapa, con los puertos, las costas del Garraf, el Roc de Sant Gaietà, Tamarit y el frente de Tarragona.
- **Color de la foto**: la arena de los dos mapas y la piedra de la Daurada llevan un tono más dorado, a ojo.
- **Claros**: el paso `claros` quita los árboles que el LiDAR pone encima de los edificios dibujados aparte.
- **Vía**: se dibuja hasta a 1.400 m del mar.

Monumentos y edificios sueltos ([garraf.ts](src/garraf.ts), [daurada.ts](src/daurada.ts), [campanarios.ts](src/campanarios.ts)): sitio y planta de OpenStreetMap; los alzados son una interpretación. Son decorado las ventanas, casi todos los colores, el reparto de la gente, las barcas y las sombrillas, y la pendiente bajo el agua.

Orden, con `M` = `garraf` o `daurada`: [litoral.py](scripts/mapas/litoral.py), `litoral_rocas.py M carpeta` y `litoral_rocas.py M carpeta playas`, `alturas.mjs M carpeta`, `litoral.py M carpeta cola`, `frontera_suelo.mjs carpeta M`, `litoral_pueblos.py M carpeta casas copas vias frente playas claros` y `paseos.py M carpeta`.

### El sur de la Costa Daurada y el Delta de l'Ebre

Cierran Cataluña en dos mapas aparte: `dauradasur` (origen 40,98 N 0,98 E, 40,96 × 32,77 km, de La Pineda a L'Ametlla de Mar) y `delta` (40,68 N 0,70 E, 36,86 × 36,86 km, de L'Ampolla al Sénia). Mismas fuentes, método y orden que el Garraf, consultadas el 1-1-2027. Con estas diferencias:

- **Casas**: 9.538 y 4.121 una a una en `pueblos.json`, en 11 y 6 sitios. Donde OpenStreetMap no las tiene (La Ràpita, Les Cases), del mapa base del ICGC.
- **Zonas a 2 m**: ocho puertos y calas en el primero; L'Ampolla, La Ràpita, el muelle de la cementera y Les Cases en el segundo.
- **Ríos y lagunas**: en `delta`, el Ebro aguas abajo del puente de Deltebre y las lagunas de más de 5 ha son agua (`lagunas`, en [relieve.py](scripts/mapas/relieve.py)). Aguas arriba, el río es solo foto.
- **Muscleras**: 113, con su sitio, rumbo y medidas leídos uno a uno en la ortofoto por contraste local. En la bahía de Els Alfacs la foto viene teñida de azul y puede faltar alguna. Pilotes, vigas, casetas y barcas son una interpretación.
- **PortAventura**: trazado de OpenStreetMap y altura de los carriles medida en el LiDAR cada 8 m, sin los picos de los cruces. La cima de Red Force (112 m) no la recoge el LiDAR y se ha dibujado a mano.
- **Vía**: OpenStreetMap ya no da vía junto al mar entre Salou y L'Hospitalet, y no se dibuja. Sí la del interior hasta a 1.400 m del mar.
- **Rocas**: el delta es arena y fango; solo llevan peñas las teselas del Cap Roig y de La Ràpita al Sénia.
- **Errata de la fuente**: un edificio de La Ràpita con 45 plantas en OpenStreetMap mide 25 m en el LiDAR y se levanta con esa altura.

Monumentos y edificios sueltos ([dauradasur.ts](src/dauradasur.ts), [delta.ts](src/delta.ts), [quays.ts](src/quays.ts)): sitio y planta de OpenStreetMap, alturas del LiDAR. Los alzados del faro de Salou, la Torre del Port, Vandellòs I y II, el faro del Fangar y Sant Pere de Les Cases siguen fotos de Wikimedia Commons, que no se incluyen; los demás son una interpretación.

### Cadaqués y Portlligat

Las 1.509 casas del rectángulo X −1150 a 1100, Z −1700 a 700 no salen de los archivos generales: van en `cadaques.json`, cada una con su planta de OpenStreetMap (ODbL), la altura del modelo de edificación MDSnE2.5 del IGN y el color de su tejado en la PNOA (CC BY 4.0 scne.es). Las copas de olivos y pinos, en `cadaques-arboles.bin`, se leen en la misma foto y en el modelo de vegetación MDSnV2.5.

La iglesia de Santa Maria, la torre de Es Baluard, los muros del paseo y la casa de Dalí se modelan en [cadaques-sights.ts](src/cadaques-sights.ts), con la planta de la foto aérea y los alzados de fotografías de Wikimedia Commons, que no se usan en el juego. Ventanas, balcones, contraventanas, chimeneas y barcas varadas son decorado.

Para repetirlo, en `scripts/mapas/`: `suelo.mjs`, `cadaques.py` y `cadaques_arboles.py`.

### Cala Montjoi y Cala Jóncols

Los dos rectángulos de [calas-site.ts](src/calas-site.ts) llevan relieve de 2 m (`montjoi` y `joncols`, `.bin` y `.webp`), del mismo LiDAR de 1 m del ICGC (CC BY 4.0) que el cabo, y la foto PNOA (CC BY 4.0 scne.es) con las copas aclaradas, porque encima van los árboles. `calas-copas.bin` guarda una copa por cada cima verde que midió ese LiDAR, unas 3.200, y sustituye ahí a las de `arboles-T.bin`. `calas.json` tiene 50 casas, con la altura del ICGC: unas plantas son de OpenStreetMap (ODbL) y otras se siguieron a mano sobre la PNOA.

elBulli, la casa del General, el frente de la ciudad de vacaciones, el hotel de Jóncols y la caseta de la playa se dibujan en [calas.ts](src/calas.ts), con la planta de la foto aérea y el alzado de fotografías de la costa, que solo se usaron para mirar. Son decorado ventanas, arcos, placas solares, sombrillas, piraguas y cipreses. El sitio de las boyas amarillas es aproximado. La torre de la cima es una ruina supuesta. La pendiente bajo el agua es estimada.

Para repetirlo: `calas.py`, en `scripts/mapas/`.

**Dalt Vila y el puerto de Ibiza.** El recinto amurallado, La Marina y Sa Penya llevan la planta de cada edificio y de cada lienzo de muralla de OpenStreetMap (ODbL, también `dalt-vila.json`), suelo de 3 m sacado del MDT02, altura de cubiertas del modelo de superficies de edificación de 2,5 m (MDSnE) y foto PNOA, todo del IGN, CC BY 4.0 scne.es. El adarve del baluarte de Santa Llúcia, que el MDT recorta, los colores, las ventanas, el alzado de la catedral, la estación de Botafoc, los ferris, los yates y las palmeras son interpretación a partir de fotografías de Wikimedia Commons, que no van en el juego. Los barcos no llevan marcas de ninguna naviera.

Es Vedrà, Es Vedranell, Illa des Bosc, s'Espartar, ses Bledes y Cala Comte usan el MDT02 a 2 m (`fino-*.bin`) y su foto del PNOA. El vuelo ve las paredes desde arriba y las da lisas: las canales y los bancos de roca de menos de 20 m son una interpretación hecha mirando fotos. La silueta y las cimas son las del IGN. Los hoteles de Sant Antoni (`antoni.json`) tienen la planta y los pisos de OpenStreetMap, ODbL; balcones, ventanas, colores y palmeras son decorado, igual que el detalle del faro de ses Coves Blanques, la iglesia y el Huevo de Colón.

**Costa de poniente de Ibiza.** `poniente.bin` y las 58 fotos `poniente-C-F.webp`, del cap des Mossons a Es Cubells: relieve MDT02 a 2 m y foto PNOA del IGN, CC BY 4.0 scne.es. Las canales y los bancos de roca de menos de 20 m son interpretación. Playas y edificios, de OpenStreetMap, ODbL. Los varaderos de Cala Corral, Cala Vedella, Cala d’Hort y Cala Llentrisca, las sombrillas y la planta de la iglesia de Es Cubells se leyeron en la ortofoto de 2023 del Institut Cartogràfic i Geogràfic de les Illes Balears, CC BY 4.0, que no se distribuye. Son decorado las puertas, los colores, los barcos fondeados y el alzado de la iglesia. Para repetirlo: `poniente.py`, en `scripts/mapas/`.

**Costa de tramuntana de Ibiza.** `tramuntana.bin` y las 53 fotos `tramuntana-C-F.webp`, del cap des Mossons a Cala Sant Vicent: relieve MDT02 a 2 m y foto PNOA del IGN, CC BY 4.0 scne.es. Las canales y los bancos de roca de menos de 20 m son interpretación. Playas, edificios, hoteles y varaderos de s’Illot des Renclí, de OpenStreetMap, ODbL; los pisos, de la altura que midió el LiDAR. Los demás varaderos, las barcas en raíles, tres muelles pequeños, las terrazas de los hoteles de Port de Sant Miquel y las sombrillas se leyeron en la ortofoto de 2023 del Institut Cartogràfic i Geogràfic de les Illes Balears, CC BY 4.0, que no se distribuye. Son decorado las puertas, los colores, los balcones, los huecos del hotel abandonado, el alzado del faro viejo y la gente. Para repetirlo, en `scripts/mapas/`: `franja.py`, `obras.py`, `paseos.py` y, el último y sobre las `casas-*.bin` originales, `tramuntana.py`.

**Levante y migjorn de Ibiza.** `levante.bin` con 39 fotos `levante-C-F.webp`, de Cala Sant Vicent a Talamanca, y `migjorn.bin` con 19 fotos, de Es Cubells a los almacenes de ses Salines: relieve MDT02 a 2 m y foto PNOA del IGN, CC BY 4.0 scne.es. Las canales y los bancos de roca de menos de 20 m son interpretación. Playas, edificios y los muelles grandes, de OpenStreetMap, ODbL. Los varaderos de Pou des Lleó, Porroig y sa Caleta, los muelles de piedra de Cala Mastella, Pou des Lleó y Es Canar, los llaüts de su dársena, las plantas de los restaurantes y terrazas, el contorno de la arena y las sombrillas se leyeron en la ortofoto de 2023 del Institut Cartogràfic i Geogràfic de les Illes Balears, CC BY 4.0, que no se distribuye. Son decorado las alturas, las ventanas, los colores, las mesas, los barcos fondeados y la gente. Para repetirlo, en `scripts/mapas/`: `franja.py`, `obras.py`, `embarcaderos.py` y `paseos.py`.

**Tagomago, sa Conillera y Benirràs.** En [norte-este-site.ts](src/norte-este-site.ts) y [norte-este.ts](src/norte-este.ts).

- Relieve MDT02 a 2 m y foto PNOA del IGN, CC BY 4.0 scne.es (`fino-tagomago.*`, `fino-conillera.*`, `benirras.*` y la tesela `1-3`). Las canales y repisas de menos de 20 m son interpretación.
- Plantas de faros, casas, restaurantes, varaderos y de Es Cap Bernat: © colaboradores de OpenStreetMap, ODbL. Las sombrillas y varias casetas se situaron mirando la ortofoto de 2023 del Institut Cartogràfic i Geogràfic de les Illes Balears, CC BY 4.0, que no se distribuye.
- Es Cap Bernat no está en el MDT: su forma y sus 27 m salen de fotografías tomadas desde dos lados. Los alzados de los faros y las casas también se hicieron mirando fotos, que no están en el repositorio.
- Son decorado la parte trasera de las casas, el reparto y el color de las sombrillas, el detalle de las casetas y la altura de los pinos añadidos en Benirràs y de las matas del norte de sa Conillera, donde no hay medida.

**Formentera y Es Freus.** Van con más detalle, en [formentera-site.ts](src/formentera-site.ts) y [formentera.ts](src/formentera.ts).

- Las sabinas de `sabinas.bin` y el suelo del puerto de la Savina, `savina.webp`, salen de la foto PNOA (CC BY 4.0 scne.es), con la orilla de OpenStreetMap (ODbL). `sabinas.py` las localiza y quita de ahí los pinos y las rocas que había puesto `obras.py`. Su altura es estimada.
- Muelles, edificios del puerto, torre de s’Espalmador, molino de sal y posición de faros y balizas: © colaboradores de OpenStreetMap, ODbL.
- Alturas y franjas de los faros des Penjats, d’en Pou y de la Savina: [farsdebalears.com](https://www.farsdebalears.com). Su alzado se hizo mirando fotos, que no están en el repositorio.
- Son decorado los barcos de línea, sin marca real, los puestos, las farolas, las sombrillas, los barcos amarrados y las fachadas.

**Ses Salines y el sur de Formentera.** Van en [sur-site.ts](src/sur-site.ts), [sur.ts](src/sur.ts) y [cliffs.ts](src/cliffs.ts).

- Los acantilados de La Mola, el Cap de Barbaria y Cala Saona (`mola.*`, `barbaria.*` y `saona.*`) usan el MDT02 a 2 m y la foto PNOA del IGN, CC BY 4.0 scne.es, con la orilla de OpenStreetMap (ODbL). Las canales y los bancos de menos de 20 m son una interpretación hecha mirando fotos.
- Plantas de los faros, del hotel de Cala Saona, de los almacenes de sa Canal, del cargadero y de los chiringuitos: © colaboradores de OpenStreetMap, ODbL. Los alzados se hicieron mirando fotos de Wikimedia Commons, que no están en el repositorio.
- Son decorado las casetas varadero una a una, las ventanas, la maquinaria del cargadero, la forma de los montes de sal, las sombrillas y los catamaranes.

**Árboles, matas, alturas de casas y sitios de toda la costa.** Valen para los dos mapas.

- **Árboles y matas** (`arboles-T.bin` y `matas-T.bin`). Modelo normalizado de vegetación MDSnV2.5 del IGN (LiDAR, 2,5 m, WCS de wcs-mds.idee.es), CC BY 4.0 scne.es. Por encima de 2,8 m es un árbol y por debajo, una mata. Donde el vuelo no separa las matas del suelo se leen como manchas oscuras en la foto PNOA. La especie es decorado. Cadaqués, Port de la Selva y el norte de Formentera conservan los suyos.
- **Alturas de las casas** (`casas-T.bin`). Modelo de edificación MDSnE2.5 del IGN, CC BY 4.0 scne.es. Donde no hay medida se usa la altura estimada de [Microsoft GlobalMLBuildingFootprints](https://github.com/microsoft/GlobalMLBuildingFootprints), CDLA Permissive 2.0. Las plantas siguen siendo de OpenStreetMap, ODbL. Cadaqués, Dalt Vila y La Marina no cambian.
- **Palmeras y sombrillas** (`paseos.json`). Las palmeras son los árboles medidos junto a los paseos de Roses, Llançà y Santa Eulària y los que OpenStreetMap (ODbL) marca como palmera. Las sombrillas llenan las zonas de hamacas que se ven en la foto PNOA; su sitio exacto y su color son decorado.
- **Sitios propios** ([far-places.ts](src/far-places.ts)). Castell de la Trinitat, torre de la plaza de Llançà, iglesia del Puig de Missa y once torres de vigía: planta o posición de OpenStreetMap, ODbL, y altura del MDSnE2.5. Las iglesias de Roses y Llançà usan el modelo general. Los alzados se hicieron mirando fotos de Wikimedia Commons, que no están en el repositorio. Son decorado las ventanas, el interior del castillo, el patio y las casas del Puig de Missa, y la altura de las torres de vigía. El número de vueltas de la franja de Moscarter es aproximado.

Para repetirlo, después de todos los guiones anteriores y en este orden: `alturas.py`, `alturas.mjs`, `verde.py`, `pisos.py`, `paseos.py`, `sur.py` y, para los pinos de Benirràs, `norte_este.py pinos`.

Algunas de esas fotos de Wikimedia Commons se enseñan recortadas, al lado del juego, en las [páginas de localizaciones](docs/localizaciones/README.md), con su autor y su licencia en [Fotos y licencias](docs/localizaciones/fotos-y-licencias.md). En el juego no hay ninguna.
