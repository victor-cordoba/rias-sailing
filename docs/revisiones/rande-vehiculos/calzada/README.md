# Las dos iluminaciones de la calzada de Rande

Los **báculos curvos** flanquean el tablero central. En los dos carriles añadidos por fuera de los pilonos, la luz se integra en el pretil azul. Esta revisión reúne referencias para el modelo. Las luces del juego siguen intactas.

| Aproximación desde el sur | Trece segundos después |
| --- | --- |
| [![Dos filas de farolas sobre las calzadas originales](../rande-trafico-joseolgon.jpg)](https://commons.wikimedia.org/?curid=150142548) | [![Cabeza curva a la derecha, otras farolas entre tirantes y carriles separados por marcas discontinuas](rande-2024.jpg)](https://commons.wikimedia.org/?curid=150142552) |

*Joseolgon, [Rande bridge (3)](https://commons.wikimedia.org/?curid=150142548) y [Rande bridge (4)](https://commons.wikimedia.org/?curid=150142552), 7 de julio de 2024. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Miniaturas de 960 px de Wikimedia Commons, sin retoques.* Ambas tomas usan 70 mm equivalentes según EXIF. En la [comparación con la cámara del juego](../) se aprecia la escala.

La [fotografía de Txo de agosto de 2005](rande-2005.jpg), [cedida al dominio público por el autor](https://commons.wikimedia.org/?curid=456505), ya muestra los báculos en los bordes de la plataforma original. La [nota de Audasa de 2021](https://www.audasa.es/premio-galicia-enerxia-para-la-nueva-iluminacion-de-seguridad-del-puente-de-rande/) describe la sustitución de farolas por el nuevo alumbrado. Las fotos de 2024 y las sombras del vuelo de 2023 confirman que siguen presentes postes en el tablero central. **Sigue pendiente comprobar cuáles encienden de noche.**

## La ampliación

[MC2](https://www.mc2.es/proyecto/a-t-d-o-ampliacion-puente-de-rande/) describe dos tableros de 7,32 m. La ficha de [Thorn, página 3, copia archivada en 2024](https://web.archive.org/web/20240718124434id_/https://www.thornlighting.es/es-es/soluciones/case-studies/road-and-tunnel/puente-de-rande/TLG_CaseStudy_Puente_de_Rande.pdf) identifica **320 Orus LED a 0,90 m, con 10 m entre luminarias**. La carcasa se integra en el azul del pretil y la óptica dirige el haz hacia el firme. [Smart Lighting, 4 de octubre de 2018](https://smart-lighting.es/zumtobel-group-da-luz-la-nueva-silueta-del-puente-rande/) recoge las mismas cifras. El enlace original del fabricante devolvió 404 el 1 de enero de 2027. Las imágenes de estas publicaciones permanecen en sus fuentes.

En [`night-lights.ts` de la revisión de partida](https://github.com/victor-cordoba/rias-sailing/blob/b155dd99/src/night-lights.ts#L63-L69) hay 260 puntos a 1,30 m de la rasante y 12 m de separación. Repartir las 320 unidades por igual daría dos filas de 1590 m, más que los 1558 m modelados. Falta localizar los extremos de la instalación. Para el primer ensayo conviene conservar el paso de 10 m en la longitud disponible.

## Medición sobre el vuelo de julio de 2023

| Centro del vano | Transición al acceso sur |
| --- | --- |
| [<img src="pnoa-vano.jpg" width="160" alt="Sombras cortas de cabezales y pintura de ambos sentidos sobre el vano">](pnoa-vano.jpg) | [<img src="pnoa-sur.jpg" width="180" alt="Fin de los tirantes y calzada sobre los accesos del lado de Redondela">](pnoa-sur.jpg) |
| [Ortofoto IGN](https://www.ign.es/wms-inspire/pnoa-ma?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=OI.OrthoimageCoverage&STYLES=&CRS=EPSG:25829&BBOX=527959.2,4681754,528023.2,4681946&WIDTH=512&HEIGHT=1536&FORMAT=image/jpeg) · [Ficha del mosaico](https://www.ign.es/wms-inspire/pnoa-ma?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetFeatureInfo&LAYERS=OI.MosaicElement&STYLES=&CRS=EPSG:25829&BBOX=527959.2,4681754,528023.2,4681946&WIDTH=512&HEIGHT=1536&FORMAT=image/jpeg&QUERY_LAYERS=OI.MosaicElement&INFO_FORMAT=application/json&I=256&J=768) | [Ortofoto IGN](https://www.ign.es/wms-inspire/pnoa-ma?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=OI.OrthoimageCoverage&STYLES=&CRS=EPSG:25829&BBOX=527918.2,4681370,527990.2,4681562&WIDTH=576&HEIGHT=1536&FORMAT=image/jpeg) · [Ficha del mosaico](https://www.ign.es/wms-inspire/pnoa-ma?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetFeatureInfo&LAYERS=OI.MosaicElement&STYLES=&CRS=EPSG:25829&BBOX=527918.2,4681370,527990.2,4681562&WIDTH=576&HEIGHT=1536&FORMAT=image/jpeg&QUERY_LAYERS=OI.MosaicElement&INFO_FORMAT=application/json&I=288&J=768) |
| Sombras separadas 44,7 y 45,4 m | Sombras separadas 52,7 y 47,4 m |
| Blanco de 5,3 a 5,4 m cada 17,1 a 17,2 m | Blanco de 5,4 a 5,7 m cada 17,4 m |

*PNOA Máxima Actualidad, © Instituto Geográfico Nacional de España y Xunta de Galicia. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [scne.es](https://www.scne.es/). JPEG del WMS del IGN sin retoques. Consulta del 1 de enero de 2027.* El servicio declara 0,15 m de resolución de origen en ambos puntos. Se solicitaron 0,125 m por píxel en ETRS89 / UTM 29N. El remuestreo no añade detalle.

Desde la raíz, con Node 24 y FFmpeg, `node scripts/qa/rande-calzada.mjs` lee las dos ortofotos locales. El [guion](../../../../scripts/qa/rande-calzada.mjs) busca el centro oscuro de tres sombras por sector, dentro de ventanas elegidas a mano. La distancia entre sombras aproxima el paso entre pies del mismo lado. No fija su posición absoluta.

Para medir la pintura, el guion sigue los dos separadores discontinuos, admite interrupciones de tres píxeles y retiene los tramos visibles de al menos 35 filas. Descarta los saltos grandes entre marcas por vehículos o sombras. Los intervalos de la tabla recogen tres umbrales de brillo y contraste. No son cotas de obra.

## Primer ensayo propuesto

1. En el tablero central, probar soportes oscuros a ambos lados, con cuello curvo hacia el carril y cabeza corta. Partir de unos 11 m de altura. Al comparar el tamaño aparente de cada par con los 18,6 m entre los pretiles del [modelo](../../../../src/rande.ts), se obtienen 10,7 y 11,8 m. Las barreras tapan los pies, así que la altura es orientativa. Contrastar cerca de los tirantes y desde el agua antes de dar luz propia a las cabezas.
2. Pintar dentro del material de la calzada para evitar superficies superpuestas. En el centro, línea blanca discontinua por sentido y líneas de borde continuas. Cada ala tiene un solo carril. Continuar la longitud de las marcas a lo largo de la curva y suavizar con la distancia. Mantener los carriles, la escucha y los apoyos actuales.
3. En las alas, probar carcasas azules y luz rasante sobre el asfalto. Comprobar la oclusión con el pretil desde el mar. Separar este trabajo del [balizamiento aeronáutico y los proyectores de tirantes](https://www.audasa.es/aesa-autoriza-el-balizamiento-de-los-cuatro-tirantes-exteriores-de-rande/) y de toda señal de navegación.
4. Repetir las tomas `referencia`, `mar`, `noche` y `caravana` del [guion de vehículos](../../../../scripts/qa/rande-vehiculos.mjs). Comprobar el presupuesto antes de añadir geometría. La revisión del tráfico ya emplea 41 996 triángulos de lejos y 60 220 de cerca, con límites de 42 000 y 62 000. Comprobar también los diez lotes máximos del [ensayo del puente](../../../../tests/rande-detail.test.mjs).
