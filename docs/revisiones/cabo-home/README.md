# Cabo Home, la torre blanca de la boca norte

En la carta se aprende a enfilar Cabo Home con Punta Subrido. En la 0.46, al doblar el cabo de día faltaba la torre que identifica la señal anterior. El fuste blanco contra el mar, el aro azul y la galería abierta se reconocen desde cubierta. A 110 m, entre la plataforma y el foco caben unos 119 píxeles de alto con 35° de campo vertical en 960 × 540. Es una estimación geométrica.

![La torre blanca y las Cíes desde la costa en 2008](home-cies.jpg)

*Paulo Brandao, 12 de julio de 2008. [Ficha](https://commons.wikimedia.org/?curid=12707266) · [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/). Vista desde la costa, a mayor altura que el ojo de un navegante.*

## Diagnóstico en 44e9ef29

- La [vista de juego documentada](https://github.com/victor-cordoba/rias-sailing/blob/44e9ef29/docs/localizaciones/img/cies/cabo-home-ahora.jpg) destaca granito y matorral. Sin parámetros precisos del encuadre, esa imagen por sí sola no establece dónde debería aparecer la torre.
- `src/beacons.ts` recoge la 04760. `src/carta.ts` y `src/noche.ts` enseñan esta enfilación. `src/night-lights.ts` coloca el destello en el eje. En `src/cies.ts` está A Porta y en `src/port.ts` la torre de Monte Faro. Faltaba la geometría de Cabo Home. De las 48 plantas de `public/geodata/casas-2-3.bin`, la más próxima está a 416 m. Los centros más cercanos de arbolado y roca en los binarios de la misma tesela quedan a 26,4 m y 22,8 m. No hace falta excluir viviendas.
- La [Autoridad Portuaria de Vigo](https://www.apvigo.es/es/paginas/balizamiento) identifica 04760 como señal anterior, blanca, un destello cada 3 s, 10 M. La posterior 04761 de Punta Subrido tiene una ocultación cada 6 s y 10 M. Entre ambas hay 969,85 m a 129,43° en la cuadrícula del juego. El alcance publicado no implica que esté simulado.
- [The Lighthouse Directory](https://ibiblio.org/lighthouse/esgas.htm) indica para *Cabo del Home Anterior* 38 m de plano focal y 19 m de torre. [Ruta 181](https://www.ruta181.es/cabohome/) da 38 y 18 m. Son fuentes secundarias. Para el ritmo y el alcance prevalece la APV. La luz se sitúa a 38 m sobre el nivel de referencia del mar. Escena de simulación sin valor para navegación real.

## Apoyo y orientación

La referencia de `src/beacons.ts` es 42,25325° N, 8,87326° O. En metros del juego el eje pasa por **x = −11957,278, z = −1028,554** con el foco en **y = 38**. En ETRS89 / UTM 29N corresponde a E 510454,58 y N 4677902,68 m. El margen es de unos 3 m según `GEODATA.md`.

En la [ortofoto PNOA 2023](https://ideg.xunta.gal/servizos/rest/services/Raster/PNOA_2023/ImageServer/exportImage?bbox=510414%2C4677862%2C510494%2C4677942&bboxSR=25829&imageSR=25829&size=800%2C800&format=jpg&f=image) la base circular se centra aproximadamente en el píxel (401, 395) y la posición del juego cae en (406, 393), a medio metro en planta. El extremo superior se desplaza en la toma aérea. Tomamos como referencia el pie. La imagen abarca 80 × 80 m y el servicio remuestrea a 10 cm una fuente de 15 cm. El camino pasa por (416, 452) y (440, 518). La entrada y las tres ventanas miran hacia ese acceso, aproximadamente 162° ± 7° desde el norte. El [MDT de 2 m de 2009–2010](https://ideg.xunta.gal/servizos/rest/services/Elevacions/Mdt2_PNOA09_10/ImageServer/exportImage?bbox=510414%2C4677862%2C510494%2C4677942&bboxSR=25829&imageSR=25829&size=40%2C40&format=tiff&f=image&pixelType=F32&noData=-9999&interpolation=RSP_NearestNeighbor) da de 21,26 a 22,16 m en las cuatro muestras que rodean el eje.

Cartografía cedida por © Instituto de Estudos do Territorio. Xunta de Galicia.

Medición en Node con `coastField`, `vigo.b64` y los parches de puertos, Cíes, Alcabre, Toralla, Baiona y cabos. En la rejilla de 8 m de `cabos.b64` la cota central es 20,77 m. En 360 muestras sobre una circunferencia de 2,72 m de radio varía entre 19,87 y 21,68 m. Una plataforma horizontal a 21,80 m y una cimentación empotrada hasta 19,4 m dejan margen. El pretil se abre en la entrada y los muretes descienden a lo largo de la senda.

## Proporciones del modelo

![Cabo Home de costado](home-lateral.jpg)

*Contando Estrelas, 17 de abril de 2010. [Ficha](https://commons.wikimedia.org/?curid=95787445) · [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/). La sombra lateral descubre la conicidad y la base circular.*

Las siguientes cotas son estimaciones de modelado en metros del juego. En la vista lateral, el borde del pretil cae hacia la fila 915 y la luz hacia la 280. Al asociar esos puntos a y = 22,4 y 38 salen unos 2,46 cm por píxel en el plano de la torre. Incertidumbre de escala del orden del 10 %. En el frontal, el ancho de la puerta es de unos 51 píxeles en una altura umbral–luz de 883, lo que sugiere 0,94 m de anchura.

| Parte | Cota y | Tamaño o acabado propuesto |
| --- | --- | --- |
| Plataforma y pretil | 21,8 y 22,4 | Diámetro exterior 5,4 m. Borde azul oscuro y paso abierto hacia el SSE. |
| Cuerpo bajo | 21,8 a 25,6 | Diámetro 3,15 m. Puerta de unos 0,95 × 2,2 m. Filete superior saliente de 3,4 m. |
| Fuste | 25,6 a 36,3 | Diámetro de 2,7 a 2,35 m. Cal mate con manchas de escorrentía. Tres huecos con recerco azul, unos 0,66 × 0,93 m, a y ≈ 27,1 / 30,8 / 34,4. |
| Galería | 36,3 a 36,75 | Dos molduras bajo la cornisa azul. Diámetro 2,9 m, dos aros finos y montantes claros. |
| Óptica y antenas | 38 a 39,3 | Tres aparatos compactos en soportes distintos según la foto de 2010. Una sola señal animada. Galería al aire, sin cúpula de cristal. |

La identificación del equipo concreto instalado hoy queda abierta. La foto de 2010 documenta también un cable vertical, pequeñas marcas de óxido y un soporte rojo. La cara del mar se deja lisa.

## Primero, medir en gris

| Costa de la Vela · Contando Estrelas | Volumen en Blender con el terreno del juego |
| --- | --- |
| [![Acceso por la punta del cabo, al sur de las ventanas](home-frente.jpg)](https://commons.wikimedia.org/?curid=95787458) | [![La senda llega a la puerta entre dos muretes](frente.jpg)](frente.jpg) |
| [![La linterna central, los equipos laterales, la antena y los aros de la galería](home-galeria.jpg)](https://commons.wikimedia.org/?curid=95787456) | [![Escala del pasamanos y apoyos de las luces](galeria.jpg)](galeria.jpg) |
| [![La silueta de la torre a contraluz](home-perfil.jpg)](https://commons.wikimedia.org/?curid=95787552) | [![El mismo perfil visto desde el noreste en arcilla](perfil.jpg)](perfil.jpg) |

Las tres fotografías están bajo [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/). [Autores y fechas](#originales-y-permisos).

En la primera prueba, el camino seguía la inclinación de la ladera y caía 62 cm entre los muretes. Ahora el eje de la senda marca la cota de ambos bordes. La puerta conserva 2,2 m de alto y el pasamanos deja pasar la luz. El terreno de la tercera imagen corresponde a la malla de ocho metros, sin roca, vegetación ni color.

El [modelo de la torre](../../../src/cabo-home-form.ts) tiene 6.552 triángulos cerca y 1.102 lejos. El [ensayo](../../../tests/cabo-home-form.test.mjs) comprueba el apoyo en 360 direcciones, los escalones, las aberturas y la posición de una sola óptica en los dos niveles. Para abrir la escena en Blender con materiales de arcilla, desde la raíz del repositorio ejecuta

```sh
node scripts/qa/cabo-home-arcilla.mjs /tmp/home.json
blender -b -t 1 -P scripts/blender/rande-cargadero.py -- /tmp/home.json /tmp/faro frente galeria perfil
```

## Desde el mar

Entre las [cinco cámaras](../../../scripts/qa/cabo-home-vistas.mjs) hay dos miradas desde el agua a 110 m del eje. La tercera se sitúa a 2.600 m, en el ejercicio de enfilación con Subrido. La cuarta y la quinta aproximan dos fotografías tomadas en tierra. El observador de la carta está a 5.091 m del punto de referencia de Rodas. Hay que mantener visible el fuste incluso cuando la playa queda fuera del radio de 4.700 m que activa la isla.

- **Desde el agua**, comparar a media tarde la textura del blanco a contraluz con la cara iluminada del oeste. Desde el oeste el propio relieve tapa la parte baja del zócalo. El muestreo cada metro del rayo da visibilidad por encima de y ≈ 22,1. Evitar subir la torre para compensarlo.
- **En la enfilación**, las elevaciones de los focos desde y = 2,42 son 0,784° y 0,812°. Con 4° de campo vertical y 540 px de alto los separan apenas 3,7 px. `shining` devuelve las dos señales encendidas a 24,5 s, solo Subrido a 26 s y ambas apagadas a 29 s. A distancias cortas la propia costa puede ocultar Subrido.
- **Desde tierra**, usar 960 × 640 para el perfil y 1000 × 527 para la vista con las Cíes. El ajuste parte de la posición de cámara de Commons, del relieve del juego más 1,62 m y de la proyección de foco y pretil. Las focales de cámara, el recorte final de los JPEG y el lugar exacto del fotógrafo no quedan resueltos por este ajuste. Los campos verticales son efectivos. La comparación sirve para revisar silueta, escala aparente y contacto. En el original de perfil de 2000 × 1333, el foco y el pretil se ajustaron a (991, 355) y (991, 611). La proyección sitúa la cornisa y el anillo inferior en filas 376 y 559, cerca de las observadas. En la vista con las Cíes el foco se sitúa en (756, 155). La coordenada negativa de la mirada solo dirige la cámara hacia abajo.

## Originales y permisos

Los cinco JPEG se descargaron sin recortar, volver a comprimir ni modificar EXIF. Las fichas de Commons indican que se verificó su licencia de Flickr, [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/). Al compartirlos hay que mantener créditos, título, fuente y licencia. Si se adapta una fotografía, identificar los cambios y compartir la adaptación con la licencia correspondiente. Las imágenes sirven de documentación. El modelo debe tener geometría y materiales propios.

| Archivo y ficha | Autor, fecha y original | Geolocalización y uso |
| --- | --- | --- |
| [home-cies.jpg](home-cies.jpg) · [Lighthouse Cabo Home](https://commons.wikimedia.org/?curid=12707266) | [Paulo Brandao](https://www.flickr.com/photos/99181891@N00), 12/07/2008 · [Flickr](https://www.flickr.com/photos/paulobrandao/2669645640/) | Cámara publicada 42,255586 N, 8,869898 O. A unos 380 m del eje, desde la costa. Relación entre la torre, las Cíes y la rompiente. |
| [home-perfil.jpg](home-perfil.jpg) · [Faro de Cabo Home](https://commons.wikimedia.org/?curid=95787552) | [Contando Estrelas / Elentir](https://www.flickr.com/people/96937621@N00), 03/02/2013 · [Flickr](https://www.flickr.com/photos/elentir/8445552486/) | Cámara publicada 42,260509 N, 8,864979 O. Unos 1056 m desde tierra, teleobjetivo de 165 mm en Canon EOS 60D. |
| [home-lateral.jpg](home-lateral.jpg) · [Faro de Cabo Home](https://commons.wikimedia.org/?curid=95787445) | [Contando Estrelas](https://www.flickr.com/people/96937621@N00), 17/04/2010 · [Flickr](https://www.flickr.com/photos/elentir/4529008101/) | Proporciones del basamento y fuste. |
| [home-frente.jpg](home-frente.jpg) · [Faro de Cabo Home](https://commons.wikimedia.org/?curid=95787458) | [Contando Estrelas](https://www.flickr.com/people/96937621@N00), 17/04/2010 · [Flickr](https://www.flickr.com/photos/elentir/4529011439/) | Acceso, ventanas y molduras a contraluz. |
| [home-galeria.jpg](home-galeria.jpg) · [Luces y antenas del faro de Cabo Home](https://commons.wikimedia.org/?curid=95787456) | [Contando Estrelas](https://www.flickr.com/people/96937621@N00), 17/04/2010 · [Flickr](https://www.flickr.com/photos/elentir/4529642560/) | Barandilla, tres aparatos, cableado y soportes. |

Las tres fotos de 2010 comparten en Commons la marca de cámara 42,253275 N, 8,873326 O, a unos 6 m del eje y con perspectivas incompatibles entre sí. Permiten localizar el motivo, sin atribuir al fotógrafo una posición exacta. Ninguna de las cinco fotos se presenta como tomada desde cubierta.
