# Las Rías Baixas desde la bañera

**O Capitán do Carallo - Conquista las Rías Baixas**  
Investigación de terreno, batimetría, viento, oleaje, mareas y luz. Revisión del 22 de diciembre de 2026.

La primera prueba de fidelidad será reconocer la entrada a Rodas a la altura de los ojos del patrón. Si al acercarse la arena se convierte en una pared, el faro cambia de sitio o el casco atraviesa la ola, el paisaje todavía necesita trabajo. La prueba de mar 0.1 utiliza costa y viento simulados. Este documento reúne las fuentes y el diseño propuesto para sustituirlos progresivamente. Es un juego y sus profundidades, obstáculos, corrientes y rutas carecen de valor para la navegación real.

## 1. Qué construir primero

| Zona | Qué tiene que reconocer el jugador | Qué validar en el agua |
| --- | --- | --- |
| Cíes y Rodas | Perfil de las islas, Monte Faro, la playa, el cordón de arena, la laguna y el embarcadero | Comparar la cara de la ría con la expuesta al Atlántico. El oleaje debe diferir según procedencia y abrigo. |
| Vigo a Cíes | Grúas y muelles de Vigo, bateas, Monteferro y Cabo Home como referencias | La posición de una batea se conserva al mover la cámara. Bruma y distancia reducen contraste de forma gradual. |
| Baiona, Silleiro y costa exterior | Monte Real, Cabo Silleiro, rocas y rompientes | Separar mar de fondo y mar de viento. Comprobar que la espuma coincide con las crestas. |
| Ons y Sanxenxo | Relieve de Ons y Onza, faros y entrada a la ría de Pontevedra | Comprobar cobertura de cada modelo antes de prolongar el campo de corrientes de Vigo. |
| Extensiones | Puente de Rande, ensenada de San Simón y Sálvora | Verificar nuevas hojas, referencias verticales y zonas sin datos antes de activar colisiones. |

Priorizar tres vistas fijas por zona desde el agua, una frontal, otra oblicua y otra a contraluz. Anotar posición, rumbo, altura de cámara, campo de visión, fecha, hora y estado de marea. Repetir esos encuadres con cada cambio de malla o iluminación. Las fotos comerciales del README sirven como referencias del destino. Validar el aspecto de muelles y acantilados requiere además material lateral con permisos de uso.

## 2. Inventario cartográfico y de profundidad

| Fuente y acceso | Dato documentado | Aplicación y límite |
| --- | --- | --- |
| [IGN · productos PNOA LiDAR](https://pnoa.ign.es/web/portal/pnoa-lidar/productos-a-descarga) | El MDT02 de la segunda cobertura tiene paso de malla de 2 m. | Construir suelo y montañas. Una malla de dos metros describe la separación de muestras, sin garantizar dos metros de exactitud vertical. |
| [PNOA Imagen · estado del proyecto](https://pnoa.ign.es/pnoa-imagen/estado-del-proyecto) | Para Galicia Oeste, la tabla de ortofotos de 2023 indica 0,15 m/píxel. La tabla del vuelo indica 0,18 m. | Usar el mosaico ortorrectificado como color base y verificar año y resolución de cada hoja. El mosaico puede contener barcos, estelas y sombras que deben enmascararse. |
| [PNOA LiDAR · especificaciones](https://pnoa.ign.es/web/portal/pnoa-lidar/especificaciones-tecnicas) | La tercera cobertura especifica 5 puntos/m² como densidad mínima general. | Buscar las hojas realmente disponibles y registrar densidad y clases. Separar terreno, vegetación y construcciones. El modelo de superficies ayuda a estimar la altura sobre el terreno. |
| [Centro de descargas de la Xunta](https://mapas.xunta.gal/es/mapas/informacion-geografica/centro-de-descargas) y [OpenStreetMap](https://www.openstreetmap.org/copyright) | Series regionales de cartografía, elevación y ortofoto. Geometrías vectoriales de edificios e infraestructuras según cobertura. | Contrastar muelles, edificaciones y trazados. Una huella de edificio permite una primera extrusión. Las fachadas y grúas cercanas necesitan modelos propios. |
| [EMODnet Bathymetry](https://emodnet.ec.europa.eu/en/bathymetry) · [edición 2024](https://emodnet.ec.europa.eu/en/emodnet-bathymetry-dtm-2024-release) | Malla de 1/16 de minuto de arco, unos 115 m en latitud. Comprobar si la descarga utiliza bajamar astronómica más baja (LAT) o nivel medio del mar (MSL). | Fondo regional. Insuficiente para resolver un bajo aislado, una roca frente a Rodas o el fondo de una dársena. |
| [Cardoso-Fernandes, Carvalho y Teodoro · S34I](https://zenodo.org/records/15683762) · [metadatos DOI](https://api.datacite.org/dois/10.5281/zenodo.15683762) | Estimación óptica Sentinel-2 para Vigo y alrededores hasta 20 m de profundidad, GeoTIFF de 10 m en WGS 84 / UTM 29N, EPSG:32629. | Fondo somero y color del agua donde haya datos válidos. Comprobar cobertura, datum y error frente a otra fuente antes de usarlo en la física. |
| [INTECMAR · San Simón](https://xeocatalogo.intecmar.gal/geonetwork/srv/api/records/GLG_INTECMAR_BATIMETRIA_SANSIMON_2014/formatters/xsl-view?view=inspire) | Malla de sondeos de 10 × 10 m de 2014 en la ensenada, incluidas áreas intermareales. | Fuente local para una futura ampliación al interior de Rande. Su alcance se limita a la ensenada. |

### Cómo preparar la primera tesela

1. Delimitar Rodas y los dos montes contiguos en QGIS. Guardar polígono de trabajo, originales y metadatos fuera de la compilación web. Registrar las hojas exactas, la fecha de adquisición y la licencia.
2. Inspeccionar con `gdalinfo` sistema de coordenadas, tamaño de celda, bandas, unidades, valor sin datos y referencia vertical. Reproyectar con GDAL a ETRS89 / UTM zona 29N, EPSG:25829. Intercambiar coordenadas geográficas con los servicios como longitud y latitud en EPSG:4326 cuando así lo especifiquen. Conservar ambas transformaciones y comprobar ida y vuelta.
3. Elegir un origen local en metros. Para una posición proyectada `(E, N, H)`, el motor utiliza `x = E − E₀`, `y = H − H₀` y `z = N₀ − N`. Al recentrar la escena, desplazar cámara, barco, boyas y costa conjuntamente. Conservar las coordenadas absolutas para las fases de onda, los recorridos y las consultas. Considerar la convergencia entre norte de cuadrícula y norte geográfico en la instrumentación.
4. Unificar el cero vertical antes de conectar mar y tierra. Para profundidades positivas hacia abajo, `alturaFondo = alturaDelCeroHidrográfico − profundidad`. La columna disponible es `alturaSuperficie − alturaFondo`. Registrar el método de transformación por zona. Si falta una referencia fiable, desactivar la varada basada en ese conjunto. Mantener los huecos como desconocidos.
5. Crear una máscara de costa. Retirar el agua fotografiada y modelar orilla, playa, zona húmeda y transición sumergida. Probar bajamar y pleamar. Eliminar el sombreado fuerte de la ortofoto cuando entre en conflicto con la iluminación dinámica. En paredes verticales utilizar proyección lateral, materiales de roca y geometría de detalle. Añadir vegetación por instancias y modelos GLB propios de faros, bateas y grúas.
6. Generar niveles de detalle con bordes coincidentes. Empezar con teselas locales, manifiesto JSON, modelos GLB y texturas KTX2. Evaluar [3D Tiles Renderer de NASA-AMMOS](https://github.com/NASA-AMMOS/3DTilesRendererJS) si el número de sectores lo justifica. Un cuadrado de 1 km a 15 cm/píxel contiene unos 44 millones de píxeles, unos 178 MB en RGBA8 antes de mipmaps. Cargar solo el detalle visible, reducir textura lejana y liberar recursos de la GPU al salir de la zona.
7. Servir los derivados ya procesados en Hostinger por HTTPS. Versionar rutas y publicar primero recursos y después el manifiesto. Mantener el conjunto anterior durante la transición para no romper partidas abiertas. Comprobar las rutas bajo el subdirectorio configurado para el juego y evitar que una petición de malla inexistente devuelva el HTML de portada.

## 3. Qué significa jugar con el tiempo real

Una estación mide en un lugar y a una altura determinados. Un modelo predice una zona. La turbulencia detrás de una isla y las ondas pequeñas se recrean en el juego. Mostrar esa diferencia al jugador, con origen y hora de validez por variable. Mantener tres modalidades.

- **Manual.** El patrón elige hora, viento, mar, visibilidad y semilla. Funciona sin servicios externos y permite repetir una maniobra.
- **Condiciones actuales.** Combinar observaciones recientes con la predicción válida para el instante de juego. Indicar qué se ha medido, qué se ha modelado y qué parte es simulada.
- **Histórico.** Seleccionar una fecha solo si existe archivo con cobertura suficiente y uso permitido. Guardar la versión, los datos usados y la semilla para reproducir la partida. Distinguir un reanálisis de una medición.

### Estaciones de la primera zona

Se consultaron el [catálogo público de estaciones](https://servizos.meteogalicia.gal/mgrss/observacion/listaEstacionsMeteo.action) y la [respuesta JSON de las cinco estaciones](https://servizos.meteogalicia.gal/mgrss/observacion/ultimos10minEstacionsMeteo.action?idEst=14001,10125,10126,10129,10169). Los identificadores se verificaron en el catálogo. La disponibilidad y calidad de cada medida pueden cambiar.

| Estación | ID | Latitud | Longitud | Altitud de estación |
| --- | ---: | ---: | ---: | ---: |
| Porto de Vigo | 14001 | 42.241670 | −8.727587 | 7 m |
| Illas Cíes | 10125 | 42.213900 | −8.906000 | 25 m |
| Ons | 10126 | 42.382084 | −8.936188 | 121 m |
| Sanxenxo | 10129 | 42.403080 | −8.798792 | 34 m |
| Baiona | 10169 | 42.115500 | −8.837179 | 3 m |

La [documentación de los últimos diez minutos](https://www.meteogalicia.gal/datosred/infoweb/meteo/docs/rss/JSON_ultimos10min_es.pdf) permite filtrar por estación y parámetro. Leer `listUltimos10min`, `idEstacion`, `instanteLecturaUTC` y `listaMedidas`. Para cada medida, revisar `codigoParametro`, `unidade`, `valor` y `lnCodigoValidacion` con el criterio de la red. Los campos de interés incluyen `VV_AVG_10m` y `DV_AVG_10m` para velocidad y dirección medias, y `VV_RACHA_10m` y `DV_CONDICION_10m` para la racha y su dirección. El sufijo de altura del sensor es distinto de la altitud de la estación. El viento de Ons, a 121 m de altitud, podría diferir mucho del que llega al velero.

### Predicción y oceanografía

La [guía de MeteoSIX v4](https://www.meteogalicia.gal/datosred/infoweb/meteo/proxectos/meteosix/API_MeteoSIX_v4_es.pdf) describe un servicio gratuito con clave privada. La documentación permite preparar el adaptador. No se realizaron peticiones autenticadas ni se contrató un servicio.

| Sistema | Qué pedir o comprobar | Uso |
| --- | --- | --- |
| WRF | `wind`, `temperature`, `sky_state`, `cloud_area_fraction`, `precipitation_amount` | Viento de fondo, cielo y precipitación de la hora anterior. Comprobar unidades y altura. La guía admite viento en km/h, m/s o nudos, entre otras unidades. |
| USWAN y WW3 | `significative_wave_height`, `mean_wave_direction`, `relative_peak_period` | La guía recomienda USWAN, malla Galicia, en sustitución de antiguas mallas SWAN. Comparar cobertura y variables efectivas con WW3 en mar abierto. |
| MOHID y ROMS | La tabla de MeteoSIX ofrece `sea_water_temperature` y `sea_water_salinity`. La malla MOHID Vigo documentada es de 0,003° y la ROMS Galicia de 0,02°. | Examinar THREDDS para corrientes y nivel. La presencia del modelo en la API no garantiza vectores de corriente en la respuesta puntual. |
| Mareas | `getTidesInfo` devuelve pleamares, bajamares, horas, alturas y puertos de referencia. | Interpolar entre extremos como aproximación gráfica cuando se conozca la referencia. La pendiente de esa curva por sí sola no determina la corriente horizontal. |
| Sol | `getSolarInfo` devuelve orto y ocaso. | Calcular azimut y elevación continuos a partir de latitud, longitud y hora UTC. Contrastar orto y ocaso y usar una misma dirección solar para mar, cielo y sombras. |

La consulta de predicción `getNumericForecastInfo` usa como base `https://servizos.meteogalicia.gal/apiv4/`. La guía v4 establece hasta 20 pares de coordenadas por petición y un máximo de siete días para esta operación, sujeto al horizonte de cada modelo. Expresar la hora en UTC. Verificar si la respuesta ajusta un punto costero y conservar la posición realmente utilizada. Tratar las excepciones por localización, series incompletas y valores nulos antes de interpolar. Consultar el archivo correspondiente para fechas pasadas.

### Corrientes y nivel del mar comprobados en el catálogo de Vigo

El [manual de THREDDS de MeteoGalicia](https://www.meteogalicia.gal/datosred/infoweb/numerico/thredds/Manual_uso_Thredds.pdf) explica cómo extraer subconjuntos de los ficheros científicos. El [catálogo de MOHID](https://thredds.meteogalicia.gal/thredds/catalog/catalogos/MOHID/catalog.xml) enlaza [Vigo](https://thredds.meteogalicia.gal/thredds/catalog/mohid_vigo/fmrc/files/catalog.xml) y [Rías Baixas](https://thredds.meteogalicia.gal/thredds/catalog/mohid_Riasbaixas/fmrc/catalog.xml). Se consultaron los metadatos OPeNDAP del archivo de ejemplo `MOHID_Vigo_20261221_0000.nc4`. El catálogo es móvil y el archivo puede caducar.

- La muestra tiene 49 instantes, 27 niveles de profundidad y una rejilla de 137 latitudes por 110 longitudes. Detectar dimensiones, unidades de tiempo y calendario en cada descarga. La fecha del nombre de archivo puede diferir del origen del eje temporal.
- `u` mide velocidad del agua hacia el este y `v` hacia el norte en m/s. En la escena se traducen a `(u, 0, −v)`. `w` es la componente vertical. `water_level` expresa la altura superficial en metros. Comprobar la referencia vertical y si el campo incorpora la marea antes de sumar otras contribuciones.
- Leer `depth`, `mask`, `lat`, `lon`, `time`, valores de relleno y convenciones de signo. Seleccionar la capa húmeda más próxima a la superficie y limitarse al área y los tiempos de partida. Contrastar las capas de costa y fondo por separado. Solo se verificó la estructura del archivo, sin validar su precisión local.
- Resolver el archivo vigente desde el catálogo, seleccionar el `urlPath` del NetCDF y consultar los servicios anunciados. Para inspeccionar OPeNDAP, usar el prefijo `https://thredds.meteogalicia.gal/thredds/dodsC/`, la ruta del fichero y los sufijos `.dds` y `.das` para estructura y atributos respectivamente.

Para el exterior de las rías, evaluar [Copernicus Marine IBI, física](https://data.marine.copernicus.eu/product/IBI_ANALYSISFORECAST_PHY_005_001/description) y [oleaje IBI](https://data.marine.copernicus.eu/product/IBI_ANALYSISFORECAST_WAV_005_005/description). Contrastar resultados con las [observaciones de Puertos del Estado](https://portus.puertos.es/Portus/html/info/infotr.html) y, para repeticiones, su [catálogo histórico](https://portus.puertos.es/Portus/html/info/infohist.html). La cadencia cambia por variable y estación. Distinguir una boya de alta mar de un punto propagado al interior de la ría. Confirmar licencia y vía de descarga de cada serie antes de republicarla.

## 4. Arquitectura propuesta para Hostinger

1. **Mantener independiente el juego.** La versión estática de Vite en Hostinger debe poder iniciar partidas manuales aunque todas las fuentes estén caídas. Validar el modo actual con un escenario de prueba reproducible antes de conectar la red.
2. **Preparar los datos fuera del navegador.** Un proceso programado obtiene observaciones y actualiza escenarios por área. Usar una tarea de servidor con PHP si el plan permite consultas HTTPS y cron. Para NetCDF y recortes grandes, utilizar Python con xarray en un entorno de procesamiento compatible y enviar a Hostinger solo el subconjunto procesado. Esta tarea periódica es independiente de la publicación de código.
3. **Mantener privada la clave de MeteoSIX.** Usar una variable de entorno del proceso de servidor, nunca una variable `VITE_*`, una URL guardada en el repositorio ni el JavaScript compilado. Enmascarar la clave en registros y mensajes de error. Evitar que cada jugador dispare peticiones al proveedor.
4. **Publicar datos completos.** Escribir cada escenario con una versión y actualizar el índice al final. Guardar la última versión válida. Un error de descarga no debe sobrescribirla. Como política inicial, consultar estaciones cada diez minutos, los modelos según la publicación de sus nuevas ejecuciones y los datos históricos una sola vez por versión. Respetar límites y condiciones vigentes.
5. **Informar al jugador.** Mostrar «Observado», «Predicción», «Simulado» o «Datos desactualizados», con hora de validez y origen. Como umbral de diseño, marcar una observación de diez minutos como antigua tras treinta minutos. Para predicciones respetar su intervalo de validez. Cuando falte una variable, distinguir su ausencia de un valor cero, ofrecer modo manual y mantener la partida.

### Contrato de datos orientativo

Ejemplo inventado para pruebas. Guardar un bloque por variable para admitir fuentes y tiempos distintos. Los números del ejemplo no son mediciones.

```json
{
  "schemaVersion": 1,
  "mode": "manual",
  "seed": 27,
  "position": { "lon": -8.87, "lat": 42.22 },
  "validAtUTC": "2026-06-21T19:00:00Z",
  "wind": { "kind": "simulated", "fromDeg": 45, "speedMS": 6.1733, "gustMS": null },
  "waves": { "kind": "simulated", "heightSignificantM": 0.8, "peakPeriodS": 7, "fromDeg": 275 },
  "current": { "kind": "simulated", "eastMS": 0.1, "northMS": -0.03 },
  "waterLevel": null,
  "sky": { "kind": "simulated", "cloudFraction": 0.3, "visibilityM": 16000, "rainMMH": 0 }
}
```

Para cada valor externo añadir proveedor, estación o modelo, posición de muestra, instante de observación o de ejecución del modelo, instante válido, caducidad, calidad, unidades originales y transformaciones. Anotar el cero vertical de cada nivel de agua. El viento y las olas usan dirección de procedencia en el formato interno. La corriente indica hacia dónde fluye. Confirmar el convenio de cada proveedor antes de convertir.

## 5. Relación entre física y representación

- **Viento.** Convertir la dirección de procedencia θ en grados de brújula a radianes. En ejes este y norte, la velocidad del aire será `(−V·sin θ, −V·cos θ)`. Calcular el aparente restando la velocidad del barco sobre el fondo. Para la fuerza de quilla y pala usar la velocidad del casco respecto al agua. Convertir a nudos en el instrumento con `1 kn = 1852/3600 m/s`.
- **Interpolación.** Interpolar componentes vectoriales y tiempos UTC. Evitar promediar 359° y 1° como 180°. No interpolar a través de una isla cuando los puntos de mar estén separados por tierra. La aceleración en un canal, el abrigo y las rachas sintéticas son hipótesis de juego a calibrar. Evitar aplicar dos veces un abrigo ya presente en el modelo.
- **Mar.** La altura significativa es un resumen estadístico. Distribuir la energía en un conjunto de olas con periodo, dirección, fase y semilla. La superficie visible y el muestreo del casco deben compartir las ondas de baja frecuencia. Reservar pequeñas ondulaciones, espuma y reflejos para la GPU. Condicionar la transparencia a la profundidad y a la turbidez. El color de Rodas y el de la zona portuaria requieren referencias distintas.
- **Cielo.** Compartir un reloj para atmósfera, sol, sombras, mar e instrumentos. Utilizar hora UTC interna y mostrar la hora local de Galicia con `Europe/Madrid` aunque el jugador esté en otro país. Usar cobertura de nubes, precipitación y visibilidad para modular la exposición, la bruma y el horizonte. Cuando se acelere el tiempo, pasar a predicción o repetición con etiqueta explícita.

## 6. Criterios de aceptación y derechos

- [ ] Registrar para cada tesela su procedencia, versión, fecha, área cubierta, licencia, atribución, sistema de referencia, cero vertical, resolución, máscara sin datos, modificaciones y huella del derivado.
- [ ] Validar desde el agua el perfil de Cíes, la línea de costa y el embarcadero con las tres fotos de referencia. Recorrer un límite de tesela y un cambio de origen sin saltos de cámara, geometría, posición o fase de ola.
- [ ] Probar mareas alta y baja, dato ausente, fallo de red, dirección que cruza el norte, estación antigua, predicción fuera de horizonte, horario de verano y cambio de fecha en UTC. Comprobar que el menú distingue medición, predicción y simulación.
- [ ] Repetir una partida con las mismas entradas, versión y semilla, contrastar la deriva y capturar mediciones reales de carga, memoria y fluidez en iPad, iPhone y Mac. Conservar la alternativa WebGL 2.
- [ ] En la distribución incluir atribución de cada recurso efectivamente utilizado. Las [condiciones de uso del IGN](https://www.ign.es/resources/licencia/Condiciones_licenciaUso_IGN.pdf) indican cómo acreditar obras derivadas y productores. Tomar el texto exacto del producto y año descargados.
- [ ] Para MeteoGalicia, seguir el [aviso legal](https://www.meteogalicia.gal/web/aviso-legal?request_locale=gl) y acreditar a MeteoGalicia y a la Consellería de Medio Ambiente e Cambio Climático de la Xunta de Galicia. La ficha DOI del conjunto experimental S34I señala [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Citar autores, DOI, licencia y modificaciones.
- [ ] Los datos de OpenStreetMap se rigen por ODbL. Revisar atribución y obligaciones de bases derivadas según el uso. Trabajar con extractos adecuados y respetar la [política del servicio de teselas](https://operations.osmfoundation.org/policies/tiles/), que excluye su descarga masiva.
- [ ] Para EMODnet, Xunta, INTECMAR, Puertos del Estado, Copernicus y proveedores de fotos, comprobar las condiciones y el crédito del conjunto concreto. La posibilidad de visualizar una capa no acredita por sí sola derechos de redistribución. Documentar por separado los recursos del README y los usados dentro de la escena.
