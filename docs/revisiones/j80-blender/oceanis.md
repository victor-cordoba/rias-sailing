# Oceanis 34.1 · El Kraken

Revisión del 23 de diciembre de 2026. El [modelo del juego](../../../src/cruiser.ts) sigue siendo una interpretación exterior original. Se ha tomado como referencia la unidad gris con filete burdeos y acabado First Line de la [galería de Bénéteau](https://www.beneteau.com/es/oceanis/oceanis-341). Las imágenes se consultaron fuera del repositorio.

## Comparación con la unidad fotografiada

| Vista del fabricante | Rasgo observado y cambio en el juego |
| --- | --- |
| [Perfil](https://www.beneteau.com/sites/default/files/styles/standard_large/public/oceanis341-ext2.jpg.webp?itok=5ASrGZ7O) | La unidad tiene dos portillos en cada costado, el de proa más corto. Antes aparecían cuatro. Se han rehecho sus contornos siguiendo las cuadernas, con labios, junta oscura y vidrio ahumado. La ventana lateral de la cabina forma una banda continua de extremos oblicuos. |
| [Amura](https://www.beneteau.com/sites/default/files/styles/standard_large/public/oceanis341-ext4.jpg.webp?itok=D4XTfY26) y [vista baja en navegación](https://www.beneteau.com/sites/default/files/styles/standard_large/public/2022-10/oceanis341-ext8.jpg.webp?itok=ndlBFjI7) | Sobre el pantoque se distinguen una arista, una línea blanca y el costado gris perla. Bajo la regala corre un filete rojo muy estrecho. El botalón se afina hacia el rodillo de proa. |
| [Popa y gobierno](https://www.beneteau.com/sites/default/files/styles/standard_large/public/oceanis341-ext3.jpg.webp?itok=z16_hJ96) | Cada rueda negra lleva tres radios que se abren en horquilla. Sustituyen a los ocho radios de acero. Se conservan los centros de giro, las dos palas y el sentido de gobierno. Se han añadido arcos de acero, asientos sobre patas y portillos a los lados de la entrada. |
| [Aleta](https://www.beneteau.com/sites/default/files/styles/standard_large/public/oceanis341-ext1.jpg.webp?itok=EG_4DeqP) y [planta](https://www.beneteau.com/sites/default/files/styles/standard_large/public/2022-10/oceanis341-ext7.jpg.webp?itok=TY2_DqYm) | Se redondean brazolas, cofres y escotillas. La mesa incorpora un soporte de fibra, pasamanos y bolsillo de teca. La plataforma queda recogida durante la navegación para conservar la eslora jugable. |

La ficha publica 10,77 m de eslora total y 3,57 m de manga. Se conserva la [variante jugable](../../../ASSETS.md) de 9,96 m de casco y 2 m de calado. La ficha española actual da extremos de 1,50 y 2,55 m de calado. Las fotos sirven para comparar proporciones y acabados. Las líneas sumergidas, el aparejo, la altura del mástil y la distribución interior no se han recalibrado. La cabina se representa desde fuera. Las lentes son opacas con reflexión y rugosidad diferenciadas.

## Búsqueda de modelos y condiciones

No se localizó una malla completa del 34.1 con licencia verificada para editar y distribuir en el juego web. Se consultaron únicamente las fichas y los metadatos de los modelos, sin descargar geometría. El [configurador oficial](https://configurator.beneteau.com/boat/oceanis-34.1) no acredita un permiso de reutilización. El [aviso legal de SPBI](https://www.beneteau.com/legal-notices) reserva los derechos sobre imágenes, aplicaciones y demás elementos. No se han incorporado sus fotografías, planos, logotipos ni materiales.

La [búsqueda exacta en Sketchfab](https://api.sketchfab.com/v3/search?type=models&q=Oceanis%2034.1) devolvió dos resultados ajenos al barco. Al ampliar a [Oceanis](https://api.sketchfab.com/v3/search?type=models&q=Oceanis&count=48) y [Beneteau](https://api.sketchfab.com/v3/search?type=models&q=Beneteau&count=48) aparecieron otras embarcaciones. Se verificaron las siguientes fichas.

| Ficha | Autor y fecha de publicación | Decisión |
| --- | --- | --- |
| [Oceanis 331](https://api.sketchfab.com/v3/models/8a75cb721eaa4ec08774cc1c5549751b) | nefirma, 25/12/2019 | CC BY 4.0. El autor describe una reconstrucción con 194 imágenes de un modelo de juego para estudiar su obra viva. Es otro casco y falta confirmar la procedencia de los elementos reproducidos y el interior. |
| [Beneteau Oceanis 60](https://api.sketchfab.com/v3/models/fe9fec35453f45468c5758a02d1323e8) | cpetracco, 28/06/2016 | Otra eslora. Sin descarga habilitada ni licencia de modificación y redistribución en la ficha. |
| [First 34.7](https://api.sketchfab.com/v3/models/3670986b3a7d47e8a9eaef25dcc4ca3c) | NJWarin, 07/11/2021 | Otro diseño. Sin descarga habilitada ni licencia de modificación y redistribución en la ficha. |

[BlenderKit](https://www.blenderkit.com/api/v1/search/?query=Beneteau%20Oceanis%2034.1%20asset_type:model) devolvió cero coincidencias para el nombre completo. La página pública de [GrabCAD](https://grabcad.com/library?query=Oceanis%2034.1) cargó el contenedor sin fichas comprobables. CGTrader respondió sin contenido y TurboSquid denegó la consulta. Estas limitaciones dejan abierta la posibilidad de encontrar otras fuentes.

## Comprobaciones

- Las [pruebas específicas](../../../tests/oceanis.test.mjs) lanzan rayos por ambos costados, comprueban que cada cristal sea visible, que el vinilo de popa quede sobre gelcoat y que los tres radios lleguen al aro en seis puntos con la rueda centrada y girada.
- El conjunto de casco, gobierno, botavara y cabos que monta `buildCruiser` conserva diez mallas. Al contar los triángulos con sus instancias pasa de 98 284 a 105 498 con los cantos de los herrajes redondeados. Las 57 tablas reciben un mapa de veta, relieve y rugosidad de origen fotográfico empaquetado en un único WebP local. La caja local en reposo mantiene los extremos de X en ±1,785 m, de Y en −2 y 14,242 m y de Z en −5,79 y 5,13 m, incluyendo herrajes y salvavidas.
- Se mantiene el rectángulo de 1,62 × 0,29 m para la rotulación, centrado en Z = 3,95 e Y = 0,71 m a cada banda. El filete pasa por encima. Las 57 tablas originales conservan sus coordenadas de veta y el juego de seis drizas conserva sus puntos de reenvío.
- Los recuentos proceden de Node 24. El coste en GPU y el rendimiento en Safari requieren comprobación en dispositivo.
