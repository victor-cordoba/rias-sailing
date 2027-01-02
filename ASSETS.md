# Activos y derechos

Registrar cada recurso antes de distribuirlo. La disponibilidad de una descarga o una ficha comercial por sí sola no acredita derechos de redistribución.

| Activo | Origen y transformación | Derechos y estado |
| --- | --- | --- |
| [Relieve y ortofotos](GEODATA.md) | 2 GLB de Work, MDT05, MDT25 y PNOA. Recorte, interpolación, composición, máscara y compresión. | [IGN](https://www.ign.es/resources/licencia/Condiciones_licenciaUso_IGN.pdf) y Xunta de Galicia. CC BY 4.0 scne.es. Licencia con uso comercial y reconocimiento. Aviso y consultas en [FUENTES.txt](public/FUENTES.txt). |
| Velero, cubierta y jarcia | [Escena](src/scene.ts) y [equipamiento](src/deck.ts) procedurales originales, materiales PBR y geometría combinada. | Genérico de ocho metros. Sin marca ni geometría comercial importada. |
| [Puerto](src/port.ts), [puente](src/rande.ts) y [ferry](src/ferry.ts) | Geometría propia e instancias, ortofotos como referencia de posición, dimensiones aproximadas del puente. | No se distribuyen imágenes de referencia de terceros en el juego. No se usan horarios ni logotipos de navieras. |
| [León rampante de la vela del ILCA](src/heraldic-lion.ts) | Fig. 279, «Lion rampant», de G. Scruby, en A. C. Fox-Davies, *A Complete Guide to Heraldry* (Londres, 1909), tomada de [Project Gutenberg, libro 41617](https://www.gutenberg.org/ebooks/41617). Recortada del escudo, ampliada y vectorizada con potrace. | Dominio público por antigüedad. El aspa de Borgoña, la corona y el resto de las velas son dibujo propio. Sin marcas ni patrocinadores. |
| Three.js | Motor fijado por package-lock. | [MIT](THREE-LICENSE.txt) conservada en dist. |
| [Ajian Motion 6.5](https://github.com/Ajian-Motion/ajian-motion) | Dos movimientos: andar entre las ruedas del Oceanis (`src/crew-walk-data.ts`) y reposo de pie (`src/crew-idle-data.ts`), unos 6 KB en total | [MIT](scripts/tripulacion/AJIAN-LICENSE.txt), programa y movimientos. Su personaje tiene otra licencia, no comercial, y no se ha usado ni copiado. |
| Imágenes de desarrollo | Véanse los [créditos del README](README.md) y las [referencias de control](VISUAL_QA.md). | Solo documentación y comparación. Verificar por archivo atribución y condiciones antes de cualquier incorporación distinta. |
| Copernicus GLO-30 | Prototipo anterior en dc46807. | Sustituido en el juego por MDT. Consultar GEODATA.md antes de cualquier redistribución. |
| MBAR24 | Servicio de IHM citado en LEEME de Work. | Excluido. El paquete advierte del límite de uso no comercial. |
| Observaciones, mareas, AIS, batimetría y OSM | Pruebas de acceso y metadatos. | Sin incorporar. Faltan permisos de redistribución por producto, versión y atribución. |

## Flota pendiente

Prioridad al J/80 con [dimensiones del fabricante](https://jboats.com/j80-tech-specs). Registrar por modelo URL, autor, versión, fecha, geometría interior, licencia de modificación, uso en juego comercial y distribución web del propio recurso. Buscar en fabricante, Sketchfab, BlenderKit y GrabCAD. No hay un modelo externo validado aquí para J/80, Oceanis 34.1, ILCA, Bavaria Cruiser 46, Lagoon 42 o IMOCA 60. No se han realizado compras.

Si no se encuentra licencia adecuada, crear original con Blender o procedimientos propios. Validar escala de cubierta, calado, quilla y timón, pivotes de caña y rueda, costuras, recorridos del aparejo y primeros planos de acero, madera, gelcoat y cabos. Publicar GLB con niveles de detalle y texturas optimizadas, evitando incluir originales de autoría en dist.

### Detalle local de Rodas

[Geometría propia](src/cies.ts) para la arena, la espuma, las copas y los troncos. Alturas y ámbito general del arenal derivados del MDT25 y la ortofoto PNOA, con atribución en [FUENTES](public/FUENTES.txt). Sin texturas de terceros adicionales.

### Cuaderno de diseño

[Ubicación y trayecto de Víctor Córdoba](https://victorcordoba.com/inspiracion/#widget-mapa) y Glass Tabs del Archivo visual. Consulta de la referencia original, su modo oscuro y las demos de la galería en pantalla estrecha y ancha. La ficha acredita a @stopslopai. Se reutilizan patrones de interacción, jerarquía y color con una implementación propia en Canvas y CSS. Sin imágenes, fuentes descargadas, scripts incrustados ni geolocalización del visitante. No se distribuyen las capturas de la galería en el juego.

La caña, la mecha, la pala, los motones y los cuatro ramales de escota son geometría original. El palo y la botavara son referencias de la escena. Carga y holgura son aproximaciones. Los mandos táctiles son ilustraciones propias de madera, metal y cabo trenzado.

### Escollera y paso bajo Rande

Recreación propia con piezas instanciadas, distribución estimada en PNOA y [coordenadas de control](GEODATA.md). [Escollera de Cangas](https://commons.wikimedia.org/?curid=19257617), [pórticos de la ampliación](https://commons.wikimedia.org/?curid=156108808) y [estructura inferior anterior a la ampliación](https://commons.wikimedia.org/?curid=52986598) consultadas como referencias visuales. No se incorpora su imagen ni se da por acreditada su redistribución. La sombra y la atenuación del reflejo se generan a partir de una silueta analítica aproximada.

### Rodas y Rande

Textura de ramas, troncos y matorral generada localmente en Canvas. Grupo de planos cruzados con recorte alfa, iluminación y color por instancia. La distribución usa los derivados PNOA citados en [FUENTES](public/FUENTES.txt). Sin descargas ni servicios nuevos. Comparación visual con [Rodas](https://commons.wikimedia.org/?curid=48695675) y las referencias del puente ya registradas.

Las bateas de Rande y la plataforma de Domaio son modelos originales de flotadores, vigas, travesaños, defensas, muelle y nave. Ver [procedencia geométrica](GEODATA.md). Las miniaturas de [la galería](docs/pruebas/0.4.0/) son capturas propias del juego.

### Frentes de puerto y prismáticos

Muelle y tres pantalanes de Vigo, nuevos cuerpos del club y A Laxe, explanada de Cangas, naves, balcones y arena de Rodeira recreados para el juego. Aproximaciones basadas en las referencias ya citadas en [QA](VISUAL_QA.md) y los [nuevos recortes](GEODATA.md). Los prismáticos centran posiciones de la maqueta. Los reflejos aproximan el perfil angular del MDT y el volumen de los edificios sin incorporar fotos externas ni realizar una segunda pasada de renderizado.

### Estrecho de Rande

El recorte de relieve procede del mismo MDT05. La geometría del pantalán y de los barrios es original. Las fotos de Commons se consultaron para comparar formas y materiales. La [galería de 0.5.0](docs/pruebas/0.5.0/) contiene solo capturas del propio proyecto.

**Cíes en 0.5.2**. [MDT05 del IGN y PNOA de Work](public/geodata/cies.json), misma licencia CC BY 4.0 y créditos en [FUENTES](public/FUENTES.txt). Cinco superficies reproyectadas y dos WebP con máscara. La coloración del agua es propia. Las fotografías de comparación externas no se incluyen en la aplicación.

**Rodas en 0.5.3**. [Ortofoto PNOA del IGN](public/geodata/cies.json), CC BY 4.0 scne.es, IGN y Xunta de Galicia. Reproyectada, enmascarada y comprimida. Créditos en [FUENTES](public/FUENTES.txt). Sustituye el color anterior en la tesela 1-4. Geometría original del faro y del muelle. La vegetación baja y los bloques de granito se distribuyen por procedimiento y no son un inventario botánico o geológico.

El panorama de nubes y la textura de estela se generan localmente por código propio. Son aproximaciones ópticas. El color depende del ajuste de luz y las nubes no se alimentan de observaciones meteorológicas.

**Freu da Porta en 0.5.4**. Playa, vegetación y roca generadas con las mallas y PNOA declaradas en [geodatos](GEODATA.md). Espuma y deriva del frente de agua por código propio. La ruta se ha diseñado para la física y obstáculos del juego. Sin recursos comerciales adicionales.

## 0.5.5 · Dique do Lago

Escollera original instanciada, eje estimado a partir de PNOA 1-4. Misma atribución del recorte de 0.5.3. El modelo reutiliza las primitivas y materiales de puerto. La vista aérea dibuja primero el atlas de la escena y después las ortofotos disponibles que intersectan la pantalla. El color plano de mar indica la máscara de juego. Las fotos no aportan datos de profundidad y las rocas emergentes representadas son aproximaciones. Sin recursos remotos adicionales.

## 0.5.6 · Rompientes del Lago

[breakers.ts](src/breakers.ts) usa la textura de espuma procedural y dos grupos con descarte por distancia. Geometría generada a partir del relieve ya acreditado. Se ha usado la [foto de Rodas](docs/img/rodas.webp) como referencia visual para la discontinuidad y escala relativa de la franja blanca. No se incorpora una textura fotográfica nueva.

## 0.5.7 · Nosa Señora

Arenal, franja mojada, agua coloreada y espuma en [cies.ts](src/cies.ts). El matorral y las rocas se instancian con los materiales de Rodas, sin descargar contenido adicional. El peirao se construye en [port.ts](src/port.ts) con geometría original y variaciones de color deterministas. La escalera y los herrajes no tienen interacción de amarre. Referencias y estimaciones en [GEODATA](GEODATA.md).

[Granito](src/granite.ts) genera un mapa de 192 × 192 con juntas y vetas para las instancias. La ladera usa un segundo canal de coordenadas de textura para el relieve fino y la oclusión ambiental. Es detalle gráfico sin valor geológico. Ver [revisión anterior](docs/pruebas/0.5.6/README.md).

## 0.6.0 · Nivel de agua

Elevación y sombreado de la banda húmeda originales. No se añaden datos oceanográficos de terceros. Se reutilizan los mismos materiales y el MDT. La franja ocre representa inundación simulada en celdas de tierra.

## 0.6.1 · Puerto de Vigo

La flota de amarre y el rótulo de la Estación son piezas originales instanciadas. [Marina](src/marina.ts) propone posiciones en el marco de cada pantalán y comprueba la máscara antes de añadir cascos. Las galerías usan una textura generada en Canvas. El [encuadre público junto a A Laxe](https://commons.wikimedia.org/?curid=186230568) orienta el arbolado y el acristalamiento. La fotografía no se distribuye con el juego.

### 0.6.2 · Acceso al Náutico

El brazo interior, su escalera, los nuevos paños acristalados y las letras del portal son geometrías originales instanciadas. La curva de cuatro segmentos se estima a partir del [recorte de Vigo](https://github.com/victor-cordoba/rias-sailing/actions/runs/50856629867) de la misma ortofoto PNOA. Se conserva el crédito de origen del escenario. Sin recursos externos nuevos.

### 0.6.3 · Sillería y rótulo

[Detalle de muelle](src/quay-detail.ts). Textura determinista original de 384 × 160 RGBA con mipmaps, compartida entre Trasatlánticos, paseo y diques del club. Letras VIGO mediante cuatro contornos propios extruidos y un hueco. Sin fuentes ni imágenes de terceros nuevas. La fotografía de A Laxe solo sirve para comparar.

### 0.7.0 · Rande y Domaio

Perfil de dintel extruido con curva cuadrática e instancias compartidas entre torres. Manguitos y juntas mediante geometría propia. Naves, luminarias y puertas de Domaio con los materiales del puerto. La [fotografía de contraste](https://commons.wikimedia.org/?curid=156108808) se consulta en origen y queda fuera de los recursos del juego.

En el paseo del Náutico y A Laxe se sustituyen las esferas por tres planos cruzados por árbol, ramas y un recorte original RGBA de 192 × 192 con mipmaps generado en memoria. Sin recursos de red añadidos.

### 0.7.1 · Paños, agua y balizamiento

Dos texturas originales de 512 × 1024 en [sailcloth.ts](src/sailcloth.ts), con bandas de calado, refuerzos y paños. Sustituyen los segmentos de cilindro de las tres bandas por vela. [shapeCloth](src/cloth-shape.ts) ajusta las cuerdas de cada fila con el grátil fijo. La iluminación del agua usa dos triángulos con los tres puños transformados. Sin trazado de rayos sobre la escena completa. Los flotadores son una sola malla instanciada de esferas generadas, sin incluir píxeles de la fotografía.

### 0.7.2 · Escollera

La [fotografía del puerto de Cangas](https://commons.wikimedia.org/?curid=19257617) orienta el contraste de la base oscura, el pretil y la barandilla. Solo se consulta en origen. Las rocas reutilizan la geometría instanciada. El mapa de luz de 512 × 512 en RGBA lineal se genera junto a las normales de 256 × 256, con sus propios niveles de mipmap. Combina tres escalas de la misma pendiente con una deformación periódica. La textura adicional ocupa unos 1,33 MiB con sus niveles de detalle sin comprimir. No hay descargas adicionales.

### 0.7.3 · Lonja

Volúmenes y detalles de elaboración propia sobre el recorte PNOA ya registrado. Sillería compartida con Vigo, perfiles y herrajes instanciados. Los huecos, cierres, luces y colores de la fachada son una interpretación. Pendiente cotejo fotográfico lateral de la nave.

### 0.7.3 · Granito de Cíes

Bloques originales instanciados de 32 triángulos y un campo de fracturas generado en [granite.ts](src/granite.ts) con ruido determinista. La textura lineal de 384 × 384 en RGBA8 supone unos 768 KiB con mipmaps. Las juntas erosionadas, los tonos de la roca mojada y la distribución del brezal son simulados. Se conserva PNOA como color de base. [Rodas](docs/img/rodas.webp) sirve de referencia visual. No se ha añadido ninguna fotografía ni descarga al juego.

El canal alfa de esa misma textura guarda un segundo campo de fracturas con celdas alargadas, erosionadas y proyectadas oblicuamente sobre la ladera. La roca sigue siendo opaca. El abanico de espuma de [breakers.ts](src/breakers.ts) comparte material e índices con la rompiente. Tanto la posición de las grietas como el rebote de agua son interpretaciones visuales del juego.

### 0.7.3 · Luz en la dársena de Cangas

El material del agua aprovecha la normal perturbada de Three.js y la posición de cada fragmento para estimar la sombra y el reflejo del muelle y la fachada de la lonja. Se usan planos y colores propios aproximados con el espaciado de los cierres del modelo. La cumbrera interviene en la sombra. El cálculo local se atenúa entre 430 y 710 m de la lonja y se omite en Ahorro. No hay captura de pantalla ni descarga adicional durante la partida. No se resuelven oclusiones por otros barcos de la dársena.

Las viviendas y las cubiertas de la ladera reutilizan el atlas de ventanas y los materiales de [port.ts](src/port.ts). Las copas comparten la textura de follaje de [quay-detail.ts](src/quay-detail.ts). No se importan nuevos activos ni se altera la serie de números pseudoaleatorios del resto de los barrios. Las posiciones toman como referencia el [PNOA](GEODATA.md). En el mar se comprimen las altas luces en color lineal antes de la salida sRGB. En el modelo de reflexión son planos tanto los cierres frontales como los tres vanos de cada testero. La altura del alero limita la reflexión lateral y no se calculan rebotes múltiples.

El murete del fondo norte de la lonja es una interpretación de la pendiente entre la carretera y el puerto. Se recorta según la malla y solo se genera en tierra. Barandilla, arbolado y portones laterales son detalles visuales simulados.

## Velero de ocho metros y barcos amarrados

En [hull.ts](src/hull.ts) la carena y la quilla son originales. Objetivos de proporción del [J/80](https://jboats.com/j80-tech-specs) de 8 m de eslora, manga de 2,51 m y calado geométrico de 1,49 m. Las secciones, cubierta, bañera, herrajes, tejido, distintivo de las dos islas y pala son una interpretación propia. No se han calibrado la flotación ni las colisiones con estas líneas. La madera es una textura procedural de 512 × 1024. El contraluz se estima según la incidencia en el plano medio de cada vela. Los cascos de los pantalanes comparten otra malla de 236 triángulos por instancia.

### Modelos localizados el 22 de diciembre de 2026

- [ILCA 7 de olli tuunanen](https://github.com/ollisg/Unity-Sailing-Physics-Simulation/blob/636d34072d7493977d569265b7871d2af5215716/Assets/Graphics/Models/ILCA7.fbx), licencia [MIT](assets/ilca7/LICENSE.txt). Copia FBX 7400 de 591.292 bytes en [assets/ilca7](assets/ilca7), sin cambios, blob `b1ec02b19317764617174d356e6b8f4ddd2ed745`. El autor declara modelado propio. Aún fuera del juego y de dist. Validar la escala con la clase ILCA, comprobar orza, pala, mástil y pivotes, aplicar materiales propios, exportar GLB y conservar el aviso MIT en toda redistribución.
- [Maqueta J/80 de lindsaymcrory](https://github.com/lindsaymcrory/j80_Model/tree/7953ba5ef6e388606f2379bceb2577b2e40791c0) bajo [CC BY-NC 2.0](https://creativecommons.org/licenses/by-nc/2.0/). Modelo de impresión a escala y sin aparejo completo. La restricción comercial limita su redistribución en un proyecto abierto. No incorporado. Del [J-80 Sailboat](https://sketchfab.com/3d-models/j-80-sailboat-681513987f464be48add6cb69580f9c5) queda por verificar autoría y licencia de la descarga original.
- Fusion, sin malla con permiso de modificación y redistribución confirmados en la búsqueda de GitHub. Pendiente contrastar el catálogo del fabricante y bibliotecas externas. El uso gratuito del simulador no sustituye las condiciones de cada licencia.

## Identidad y tipografía

Icono [insignia-cies.svg](public/insignia-cies.svg) original. Referencia funcional del propietario, [Archivo visual](https://victorcordoba.com/inspiracion/#widget-mapa), tarjeta de ubicación, marfil y pestañas acristaladas. [Outfit variable](https://github.com/google/fonts/tree/ba5b6e57f9ba58c967fbe54dafb5eaa12fcc77c9/ofl/outfit), Copyright 2021 The Outfit Project Authors, [SIL OFL 1.1](public/fonts/OFL.txt). TTF original alojada con el juego, blob `466d6245f9582df39bf73da91a8b3c938fd061cd`, sin peticiones a Google en partida.

## Flota de 0.8.0

Modelos originales de geometría procedural en metros. No se distribuyen planos del fabricante ni logotipos de las clases. Se han utilizado dimensiones públicas como referencia. Los perfiles de [fleet.ts](src/fleet.ts) aproximan las respuestas al timón, el trimado y la inercia y no equivalen a ensayos de mar.

| Referencia | Casco, manga y calado | Representación |
| --- | --- | --- |
| [J/80](https://jboats.com/j80-tech-specs) | 8,00 × 2,51 × 1,49 m | Casco y cubierta deportivos, botalón recogido, caña y dos velas. |
| [Beneteau Oceanis 34.1](https://www.beneteau.com/oceanis/oceanis-341) · [ficha secundaria](https://github.com/morgan3d/sailing/blob/f08b1501e1c22047690da6755db33e38b310a6fa/cruisers/index.md.html) | 9,96 × 3,57 × 2,00 m. Eslora total de referencia 10,77 m. | [Crucero](src/cruiser.ts) con quilla profunda, cabina, doble rueda y dos palas. |
| [ILCA 7, referencia secundaria](https://github.com/lofilobzik/sail/blob/a3aae5e83717c2ca7ff4367f80f86ebd91e9ad26/docs/INDEX.md) | 4,23 × 1,37 × 0,79 m aprox. | [Monoplaza](src/dinghy.ts) con orza bajada, una mayor, caña y prolongador. El FBX MIT sigue fuera de dist. |

Los perfiles de carena, los cortes de vela y la distribución de herrajes se han interpretado para el juego. El calado se representa en el casco, sin deducir sondas del modelo de terreno.

## Recursos originales de 0.9.0

[Sonido ambiental](src/seascape-audio.ts) sintetizado con ruido filtrado, envolventes y osciladores. Las gaviotas son una interpretación sonora. La lluvia, el silbido del viento y los truenos de la tormenta se sintetizan igual, sin grabaciones. Los vehículos, bultos, playa y coches de la [escena ficticia](src/express-view.ts) son geometría procedural propia. No se incluyen muestras, mapas nuevos ni modelos de terceros.

## Fotografías de la ría

- Portada anterior · [Islas Cíes, Galicia](https://commons.wikimedia.org/wiki/File:Islas_C%C3%ADes,_Galicia.jpg) de Marta.hdz, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- Travesía · [As Illas Cíes](https://commons.wikimedia.org/wiki/File:As_Illas_C%C3%ADes.jpg) de Óscar (xindilo/fotosderianxo), [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/).
- Ambas fotografías se han recortado, redimensionado y convertido a WebP. Cada adaptación mantiene la licencia indicada para su original.

La captura de [Rodas](docs/portada/rodas.jpg) es una vista exterior del juego obtenida en la [prueba de travesía](https://github.com/victor-cordoba/rias-sailing/actions/runs/51003795368). Los distintivos y el botón de la portada son SVG propios.

## Identidad del capitán

[Retrato vectorial del emblema anterior](docs/opciones-logos/historial/02-capitan-activo.svg) original del patrón ficticio con gorra, gafas, bigote y orla de cabo. [Banderas](public/banderas.svg) reúne C, A, R, L y O del Código Internacional de Señales con la paleta de la insignia. En la portada forman «CARALLO»: cada una sale cuando termina una parte real del arranque ([hoist.ts](src/hoist.ts)). Las [banderas de Vigo](docs/opciones-logos/historial/vigo.svg) anteriores se conservan en el historial. Respeta la preferencia de movimiento reducido. El juego conserva el mismo mensaje de error si falla el arranque.

[Barlow Condensed ExtraBold](https://github.com/google/fonts/tree/main/ofl/barlowcondensed) de The Barlow Project Authors. TTF original alojado en el juego, [SIL OFL 1.1](public/fonts/Barlow-OFL.txt). Se usa en los titulares de la portada y el arcade. Outfit sigue en los instrumentos.

[Kanit Black Italic](https://github.com/google/fonts/tree/main/ofl/kanit) de Cadson Demak. Versión latina en [Kanit-BlackItalic-Latin.woff2](public/fonts/Kanit-BlackItalic-Latin.woff2), alojada en el juego, [SIL OFL 1.1](public/fonts/Kanit-OFL.txt). Se usa en el selector de tripulantes.

## Tráfico en navegación libre

[Patrulleras y veleros](src/harbour-traffic.ts), segundo catamarán, [carguero y amarres](src/port.ts) de creación propia. El carguero de 120 × 24 m se sitúa como ambientación junto a la cuarta grúa de Guixar. El color identifica dos servicios marítimos simulados sin reproducir escudos ni embarcaciones concretas. Ocupación, circuitos y horarios son ficticios. La posición de las bateas se explica en [GEODATA](GEODATA.md).

Los personajes del arcade y de su escena de carga, los edificios de la Ría do Carallo y los vehículos son originales. No se han incorporado rostros, metraje, audio ni gráficos de televisión. El escenario de la carrera está aislado de las coordenadas de la ría.

## Materiales y vehículos de 0.10.0

El trenzado de [las escotas](src/ropework.ts), el relieve del paño y el entorno reflejado por [los herrajes](src/rig-light.ts) se generan en el juego. El [catamarán propio](src/catamaran.ts) combina dos cascos, pasaje y dos estelas. Hace la línea Vigo–Cangas. Su forma se inspira en los ferris de la ría. Las dimensiones y la decoración son aproximadas.

[Vehículos](src/express-power.ts), [carguero](src/express-freighter.ts), [descarga](src/express-craft.ts), [espuma y humo](src/express-sea.ts), [ría ficticia](src/express-ria.ts), [playa](src/express-beach.ts), personajes y mezcla de audio de la carrera son originales. La carrera no usa imágenes de una serie, retratos de personas públicas, voces ajenas ni material geográfico. No se han incorporado modelos ni grabaciones externos en esta revisión.

### Agua, tráfico y fauna

[Gaspar y los arroaces](src/dolphin.ts) comparten una geometría original articulada por vértices. Gaspar es un homenaje lúdico. Su silueta, sus saltos y las gafas del episodio secreto son interpretaciones del juego. El [modelo de Gaspar](scripts/gaspar/README.md), su gorra, gafas, cadena y altavoz se generan con código propio y sin marcas comerciales. Las dos escenas de rescate y los sonidos sintetizados se han creado aquí.

[El casco y los paneles de Guixar](src/coaster.ts), las letras de A Laxe, las nubes, el acero torneado, [los rociones](src/bow-wave.ts) y la espuma se generan por código. Las fotos de [A Laxe](https://commons.wikimedia.org/?curid=186230568), [Cangas](https://commons.wikimedia.org/?curid=19257617) y [Rodas](https://commons.wikimedia.org/?curid=48695675) se usan para comparar encuadres. Ningún píxel de estas fotos se empaqueta en la escena.

### Gaspar · canción

`public/sonido/gaspar.m4a` es un corte de la canción de Gaspar, creada por el titular con una suscripción de pago a Suno (v4.5, 27-06-2026). El titular confirmó el 23-12-2026 que tiene los derechos. El [guion del corte](scripts/cancion/corte.py) toma dos compases de música, el primer estribillo y un bucle de treinta compases. El original se guarda fuera de Git. No se autoriza a terceros a reutilizar la canción.

### Gaspar · motivo sonoro

Solo suena si la canción no se ha podido descargar.

[Escuchar o descargar la muestra WAV](docs/pruebas/gaspar.wav) · mono, 24 kHz y 2,65 s. Composición propia de bajo sincopado, teclas, silbido, percusión y cuatro llamadas de síntesis por formantes en [gaspar-song.ts](src/gaspar-song.ts). Las sílabas /gas/ y /par/ se forman con pulsos, ruido filtrado y resonancias variables. Sin muestras musicales, grabaciones de personas ni servicios externos. La muestra de revisión queda fuera de la carga del juego. Se prepara un búfer al activar el sonido. En la ría solo se reproduce para Gaspar y en Fariña Express al aceptar el SOS.

- [Balcones](src/guards.ts) y [salvavidas de herradura](src/lifebuoy.ts) originales. Dimensiones escénicas en metros, integrados en los materiales existentes y sin descargas. Los soportes y tensores son de momento visuales. El material de salvamento todavía no se puede lanzar ni se acredita como equipo homologado.

- [O Berbés](docs/pruebas/berbes/). Plano y comparativas derivados de PNOA y MDT, IGN y Xunta de Galicia, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). [Transformaciones](GEODATA.md#canal-de-o-berbés-y-explanada-industrial). Nave, cubierta de chapa, lucernarios, vanos y escalas de creación propia. Textura de 512 × 128 generada en memoria y compartida por las cubiertas.

Las [cuatro roldanas](src/sheet-blocks.ts), los soportes, las [escotas](src/sheet-tube.ts) y sus vistas de control son geometría y materiales originales. Las medidas de cada herraje son aproximadas.

### Regata de Vigo

Los tres J/80 de apoyo reutilizan formas, aparejo y tejidos propios con menos subdivisiones. Las boyas hinchables, los gallardetes, la guía, los colores de los equipos y la señal sonora son originales. No se importa ningún modelo nuevo. [Diagnóstico 3D](docs/revisiones/regata/).

### Emblemas de la flota

[Sail-art](src/sail-art.ts) dibuja ESP y un delfín vectorial original sobre los paños. En los foques, el [contorno de las Cíes](src/samil-horizon.json) procede del mismo MDT de IGN y Xunta de Galicia que la insignia, CC BY 4.0. [Procedencia](GEODATA.md), [proyección desde Samil](docs/opciones-logos/) y [resultado en el tejido](docs/revisiones/j80-blender/foque.jpg).

## Tripulantes

[Geometría procedural original](src/skipper.ts) con colores por vértice y poses articuladas. Capitán Nemo es un patrón gallego de chubasquero propio del juego. Las referencias particulares aportadas para Gaby y Gaspar se usaron para la indumentaria y los accesorios, sin copiar los ficheros, fotografías de caras, logotipos comerciales ni música externa. Cada selección carga una única malla de tripulante y se conserva localmente. [Vistas de trabajo](docs/revisiones/tripulantes/).

## Jarcia de la mayor

[Envolvente del J/80](src/j80-shrouds.ts) propia del modelo virtual. La tensión y el espacio disponible limitan la apertura. Las cifras de holgura son comprobaciones geométricas en la maqueta, sin certificación del fabricante ni valor para aparejar un barco real.

## Insignia 02 y rótulo

[El velero de las Cíes](public/insignia-cies.svg) es un diseño vectorial propio a partir de la [propuesta seleccionada](docs/opciones-logos/). El perfil representa el relieve desde Samil, proyectado en perspectiva, suavizado y elevado 1,8 veces para una lectura a 44 px. Datos de elevación de IGN y Xunta de Galicia, CC BY 4.0, cambios de escala, muestreo angular y simplificación. [Fuentes completas](public/FUENTES.txt).

El [icono cuadrado](docs/opciones-logos/02-icono-cuadrado.svg) recorta la misma insignia sin el aro. De él salen `public/insignia-cies-180.png` para iPad y iPhone y los de 192 y 512 px de [app.webmanifest](public/app.webmanifest). Al cambiar la insignia, regenerar los tres. Si el dibujo cambia de verdad, usar otro nombre de archivo. El del capitán y el de las Cíes compartieron `capitan.svg` y los navegadores pueden conservar la copia antigua.

Los rótulos del inicio ([O](public/regata-o.svg), [CAPITÁN](public/regata-capitan.svg), [DO](public/regata-do.svg) y [CARALLO](public/regata-carallo.svg)) usan contornos de Kanit negra cursiva, de Cadson Demak, estirados y con canto por [regata.py](scripts/marca/regata.py). La misma letra, en su versión latina de [Fontsource](https://www.npmjs.com/package/@fontsource/kanit), se sirve en [Kanit-BlackItalic-Latin.woff2](public/fonts/Kanit-BlackItalic-Latin.woff2) para nombres y titulares, con la variable `--display`. [Licencia OFL 1.1](public/fonts/Kanit-OFL.txt). El [rótulo de la 0.17.0](docs/portada/ocaso/rotulo-ocaso.svg) usa contornos de Shrikhand, de Jonny Pinhorn, con su [licencia](docs/portada/ocaso/Shrikhand-OFL.txt). El rótulo anterior a ese, en DM Serif Display, sigue en las imágenes de la portada del repositorio, con su [licencia](public/fonts/DM-Serif-OFL.txt). El fondo archivado de la propuesta Ocaso, [ocaso-cies.svg](docs/portada/ocaso/ocaso-cies.svg), comparte la silueta de la insignia. El titular mantiene el nombre accesible. Se mantienen Outfit y Barlow para interfaz e instrumentos y el arcade.

## Baiona

[Carabela de La Pinta](src/pinta.ts) procedural original, casco orientativo de 22,8 × 6,6 m, con detalle de proximidad y modelo simplificado a 410 m. Compartir 15 cuadernas de contacto. Quedan fuera del volumen rígido el bauprés alto y la pala. [Vistas](docs/pruebas/baiona-guixar/). No se incorporaron planos ni fotos de terceros.

## 0.12.0 · Acabados y maniobras

[Herrajes](src/deck-hardware.ts), [acabado del casco](src/gelcoat.ts), [entrada de mar](src/green-water.ts), [tripulaciones](src/race-crew.ts), [nadador](src/swimmer.ts) y [mapa táctico](src/regatta-map.ts) son modelos, mapas y dibujos originales del proyecto. Se generan en el navegador. La maniobra de recuperación y el volumen sumergido se estiman a partir de las formas simuladas del casco.

[La primera línea de Baiona](src/baiona-land.ts) y la vegetación de [Monteferro y Cangas](src/woodland.ts) reutilizan el atlas y la máscara de [GEODATA](GEODATA.md). Las agrupaciones de casas y árboles son aproximaciones. El hormigón, el verdín y la chapa del [muelle](src/quay-finish.ts) se generan por procedimiento. No se han incorporado retratos, texturas de pago ni fotografías particulares.

La noche de la Ría do Carallo comparte la función de nubes del cielo de navegación. La [luna y los halos](src/express-sky.ts), [espuma](src/express-foam.ts), [acabados de las orillas](src/express-scenery.ts), [patrón ficticio](src/express-driver.ts) y [guardia, trincas y carga](src/express-watch.ts) son originales. La textura del tejido, los reflejos de las gafas y el relieve lunar se generan en código. Los focos de la llegada, el granito mojado y las luces de los caseríos son efectos visuales del escenario imaginario. Las salpicaduras de Gaspar comparten el mapa de rociones de la planeadora.

### Ventanas y galerías de las dos orillas

Tres texturas propias [generadas al cargar](src/frontage.ts) con mampostería, huecos y carpinterías. Cada una mide 432 × 432 píxeles RGBA. El canal alfa controla la respuesta del cristal. La escena comparte las texturas entre sectores. Los toldos, las divisiones de vidrio y las balconadas se dibujan con las instancias de detalle ya existentes. La referencia PNOA y sus atribuciones se mantienen en [GEODATA](GEODATA.md). Sin fotografías nuevas, modelos ajenos ni recursos externos en la partida.

### Funda de cabos, winches y caña

Modelado paramétrico propio. [Braid](src/braid.ts) genera dos texturas de 128 × 128. La de color ocupa 64 KiB y la de relieve monocanal 16 KiB, antes de mipmaps. Los ramales comparten el origen de las texturas y solo varía la transformación cuando cambia el número de repeticiones. La [caña](src/j80-tiller.ts) reutiliza la veta procedural de madera. [El cabezal](src/winch-head.ts) se añade al conjunto metálico de cada cubierta. Las dimensiones y las especies de madera son decisiones de representación. No se ha empleado un modelo de fabricante ni se acredita la homologación del aparejo.

## Illas de San Simón

[Puente de tres arcos](src/simon-bridge.ts), [pabellones, jardines y muelle](src/simon.ts) creados con geometría propia y materiales compartidos con los puertos. Ubicación aproximada a partir de [PNOA y relieve ya documentados](GEODATA.md). La decoración y el volumen de los edificios son interpretaciones. Las [comparativas](docs/pruebas/san-simon/) incluyen color del mosaico derivado de PNOA, IGN y Xunta, CC BY 4.0. No se han añadido modelos de terceros.

## Terminal de vehículos

El [portacoches Cíes y los vehículos](src/ro-ro.ts) son modelos originales de ficción. El nombre, la pintura y los herrajes se construyen en código, sin fotografías de terceros ni marcas de operadores. La [escena portuaria](src/bouzas.ts) usa la huella aproximada del frente recogida en [GEODATA](GEODATA.md). La [lámina de trabajo](docs/pruebas/bouzas/huella.png) incluye el recorte de PNOA de IGN y Xunta de Galicia, CC BY 4.0, con retícula y borde de terreno superpuestos.

## Alcabre

La [foto de detalle](public/geodata/4-4.webp), las cotas y el mapa de vegetación derivan de PNOA Máxima Actualidad, MDT05 y MDT25. IGN y Xunta de Galicia, CC BY 4.0 scne.es, consulta de Work de 22-12-2026. [Cambios y regeneración](GEODATA.md#alcabre-y-el-borde-norte-de-samil). La lámina de [Alcabre](docs/pruebas/alcabre/) marca la costa sobre la misma ortofoto. El generador opcional utiliza [jpeg-js 0.4.4](https://github.com/jpeg-js/jpeg-js/tree/v0.4.4) como herramienta externa. No se distribuye su código en el juego. El museo, la torre de celosía, los edificios y las piedras son geometría propia. Falta comprobar el alzado, color, dimensiones y linterna con vistas desde el mar.

## Samil

[Recorte de referencia y comparación](docs/pruebas/samil/) de PNOA Máxima Actualidad, IGN y Xunta de Galicia, CC BY 4.0 scne.es. Se reutiliza la [textura de Alcabre](public/geodata/4-4.webp). Los pinos, galerías, cafeterías, mobiliario y puestos de vigilancia son modelos propios e ilustrativos. El dibujo de la espuma procede de las funciones de ruido del juego.

## Herrajes del ILCA

Las mejillas, el perno, los reenvíos y la retenida son geometría original en [dinghy.ts](src/dinghy.ts). Se reutiliza la textura trenzada del juego. [Perfiles, ampliaciones y carta](docs/revisiones/orza/) calculados a partir de recursos del proyecto. Las proporciones son aproximadas.

## Illa de Toralla

La [torre de viviendas, rampas, tablero y arbolado](src/toralla.ts) son modelos originales aproximados. Las galerías reutilizan el material de fachada del proyecto. La malla, la foto 3-4 y el [recorte de situación](docs/pruebas/toralla/planta.png) proceden del lote de Work. MDT25 del IGN y PNOA Máxima Actualidad del IGN y Xunta de Galicia, bajo [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Muestreo, recorte y máscara descritos en [Geodatos](GEODATA.md#illa-de-toralla). No se han distribuido los ZIP, fotos de terceros de la fachada ni datos catastrales.

## O Vao

Pasarelas, postes, cordones, vegetación y puestos de playa de [vao.ts](src/vao.ts) con materiales propios y [hojas de duna](src/dune-grass.ts) instanciadas. Los grupos de vegetación se orientan por las zonas oscuras de la ortofoto. Las especies, casetas y casas son ilustrativas. El recorte de [situación](docs/pruebas/vao/planta.png) procede del PNOA Máxima Actualidad del IGN y Xunta de Galicia, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), reproyectado con marcas sobre el arenal. Se conserva el crédito en el juego.

### Cat 16 y tripulación

Malla y texturas originales en `cat-hulls.ts`, `cat16.ts`, `cat-crew.ts`, `crew-face.ts`, `skipper.ts` y `sailcloth.ts`. Referente de clase [Hobie 16](https://www.hobie.com/sail/hobie-16/). El nombre de juego es Cat 16. La forma de los cascos, los gráficos náuticos, el aparejo y el cálculo de fuerzas son propios. No hay logotipo ni homologación del fabricante.

- Consultamos [perfil](https://github.com/jdb666/cao_hc16/blob/main/releves/profil.jpg), [proa](https://github.com/jdb666/cao_hc16/blob/main/releves/avant.jpg), [planta](https://github.com/jdb666/cao_hc16/blob/main/releves/dessus.jpg) y [cotas de un ejemplar](https://github.com/jdb666/cao_hc16/blob/main/cotes.yaml). Usamos medidas como la eslora y la posición de las vigas. Los levantamientos particulares tienen incertidumbre. El CAD, los planos y las fotos quedan fuera de la distribución.
- La [fotografía del Sylter Catamaran Club](https://github.com/cipherpunktexe/scc-entwurf/blob/main/assets/catfestival-2022.webp) sirve para comparar proporción del foque, ventana, paños y altura de los tripulantes. Sin licencia individual acreditada. El [activo parcial de CogniPilot](https://github.com/CogniPilot/ocean_web/blob/main/viewer/assets/hobie-hulls.glb) carece de aparejo completo y no se incorpora.
- El [doble trapecio en un Whisper](https://github.com/flyinggorilla/whisper-foiling-catamaran/blob/master/whisper.jpg) de flyinggorilla ([licencia declarada en el repositorio](https://github.com/flyinggorilla/whisper-foiling-catamaran/blob/master/LICENSE)) aporta la relación entre rodillas, cadera, hombros y banda de apoyo. Es otra clase de catamarán. No trasladamos sus foils ni sus prestaciones.
- Las personas son originales. Para Gabi se tuvo en cuenta la referencia aportada por el propietario, especialmente la camiseta clara, la gorra hacia atrás y la barba. Los rostros y la trama de la ropa se generan localmente. No se distribuyen retratos, marcas de prendas ni imágenes de referencia.

### Coruxo y Toralla desde el mar

El recorte, la tesela 4-5 y la tabla de color provienen de PNOA, IGN y Xunta de Galicia, CC BY 4.0. Véanse [proceso y atribución](GEODATA.md). Las rocas, terrazas, árboles y casas son geometría propia. No se ha descargado un modelo comercial ni se atribuye exactitud catastral a las fachadas.

Se consultaron [la vista desde Toralla](https://github.com/LidiaaGP/GaliciaTour/blob/e06089fbeb2dcf339535e455d3c508ba5a549809/app/src/main/res/drawable/playa_o_vao.jpg), [el extremo sur de Samil](https://github.com/kchris099/travel/blob/c5ccadcba94ac27ac4b65959bb57f7447e1fd8db/europe/spain/images/vigo_9.jpg), [O Vao](https://github.com/kchris099/travel/blob/c5ccadcba94ac27ac4b65959bb57f7447e1fd8db/europe/spain/images/vigo_10.jpg) y [Samil hacia el norte](https://github.com/elbenxo/casas-vigo/blob/86ed69d08438457329605ecc3ceeeaeac6ab907c/web/public/images/vigo/samil.jpg). Esta última está atribuida a Alberto en el [inventario externo](https://github.com/elbenxo/casas-vigo/blob/86ed69d08438457329605ecc3ceeeaeac6ab907c/web/src/data/vigo-family.ts#L46). Solo se enlazan las fotografías. No se ha trasladado a los ficheros del juego ninguna licencia de uso de imágenes por el hecho de que su repositorio sea público.

### Gamelas y arena

Modelos originales en [gamelas.ts](src/gamelas.ts) con [carpintería compartida](src/timber.ts) y textura de desgaste. Referencia de color y proporción de los espejos en las imágenes de [Insuiña](https://github.com/clubalagua/clubalagua.github.io/blob/713660f92b5f9b799ed573d2334f192b591fdba3/img/insuinha.jpg) y [la Festa do Mar](https://github.com/clubalagua/clubalagua.github.io/blob/713660f92b5f9b799ed573d2334f192b591fdba3/img/festa-do-mar-combarro-2026.jpg). Se han observado las imágenes sin redistribuirlas ni reproducir nombres o matrículas. La embarcación de referencia es guardesa, de modo que el fondo se modeló según la documentación de Coruxo en [GEODATA](GEODATA.md). [Arena](src/strand.ts) y sombras de contacto generadas en ejecución. Sin fotos externas, compras ni nuevas descargas.

## ILCA · Regatista y cincha

Geometría, guantes y posturas originales. [Referencias fotográficas y vistas propias](docs/revisiones/ilca-hiking/). Se consultaron las fotos de ILCA como referencia visual y se mantuvieron fuera de la distribución conforme a las [exclusiones de licencia](https://github.com/morgan3d/sailing/blob/f08b1501e1c22047690da6755db33e38b310a6fa/LICENSE.txt#L2). Los JPEG de diagnóstico del repositorio se generaron a partir de las mallas del juego.

## Arbolado, monte y granito

`public/geodata/{arboles,copas}*.webp`, `monte.webp` y `roca.webp` son trabajo propio, generado el 23-12-2026 con `scripts/costa/` (Blender `bpy` y NumPy como herramientas). No contienen fotografías ni recursos de terceros. Especies, alturas, copas y grietas son escénicas: el color general sigue viniendo de la ortofoto del PNOA y ni el relieve ni las colisiones cambian.

## Tripulación modelada

`public/gente/` contiene la gente de las playas: diez figuras genéricas en bañador, generadas con `scripts/gente/banistas.py` sobre el cuerpo, las pieles, los ojos y los peinados de sistema de MakeHuman (**CC0 1.0**). Son cuerpos y caras inventados con sus mandos. No parten de fotografías ni representan a nadie.

`public/tripulacion/` contiene a Nemo, Gabi, Infiesta, Grumete Patoso, O Capitán do Carallo y Sito Miñanco, y las versiones ligeras para rivales y tráfico. Cuerpo, objetivos de forma, esqueleto, pieles, ojos y calzado parten de los datos de [MakeHuman / MPFB2](https://github.com/makehumancommunity/mpfb2) y de su paquete de recursos de sistema, publicados bajo **CC0 1.0**, sin atribución obligatoria. Se obtuvieron el 22-12-2026 del paquete npm `ara3d-data`, que los redistribuye con la misma licencia. Solo se incorporan resultados derivados: el paquete original y su programa no forman parte de la app.

Las caras se definen por parámetros en `scripts/tripulacion/people.py`. La de Nemo, la de O Capitán do Carallo y las de los rivales son originales. Sito Miñanco, patrón de Fariña Express, evoca por el bigote, el peinado y la ropa al protagonista de una serie de televisión. Su cara es inventada con los mandos de MakeHuman: no parte de fotografías ni de medidas de ningún actor o persona real. Infiesta, Gabi y Grumete Patoso recuerdan a amigos del titular, que el 23-12-2026 confirmó que los tres están de acuerdo en salir reconocibles y con ese nombre. No hay ninguna fotografía en Git ni en la web; el color de las tres cabezas lo creó el generador a partir de los recortes. Ropa, gorros, chaleco, pelo, colores y emblemas son propios, simulados y pintados con Blender (GPL, solo como herramienta) y los guiones de esa carpeta. O Capitán do Carallo (barba blanca y gorra de capitán) es el primer Infiesta del commit `b6b8185`, recuperado sin cambios; sus guiones y parámetros están en ese commit. Gaspar usa en la tripulación el mismo modelo de `public/gaspar/`, articulado en `src/gaspar-crew.ts`.

Las cabezas de Infiesta, Gabi y Grumete Patoso se generaron el 23-12-2026 con **Tripo H3.1 a través de Higgsfield**, un servicio de pago que el titular autorizó expresamente (12 créditos cada una), a partir de un recorte privado con una sola persona que dio su conformidad. Después se limpiaron, aligeraron y unieron al cuerpo con `scripts/tripulacion/cabeza.py`. En Git solo está el resultado ligero. Los originales, recortes y puntos medidos se guardan fuera. Son retratos de personas reales: su conformidad vale para este juego y no autoriza a terceros a reutilizar su imagen.

Pirata Fracasado es el titular, disfrazado. Su cabeza se generó el 24-12-2026 con **Hyper3D Rodin Gen-2.5 a través de Higgsfield** (12,5 créditos, autorizados por él) a partir de un recorte de una foto suya. `public/tripulacion/pirata*` guarda solo el resultado ligero (32.600 triángulos en la cabeza, 81.000 con cuerpo y ropa); la foto, el recorte, el modelo original de 44 MB y los archivos de Blender quedan fuera de Git y de la web. Tricornio, pañuelo, gafas redondas de espejo, trenzas con cuentas, casaca, chaleco, fajín y botas son diseño propio, hechos por código en `scripts/tripulacion/pirata.py` y `pirata_telas.py`: no copian el vestuario, la cara ni los emblemas de ninguna película. A 24-12-2026 el modelo está en el repositorio pero todavía no aparece en el selector de tripulantes.

Los archivos `*-manos.bin` se generan con `scripts/tripulacion/hands.py` a partir de los mismos datos CC0: dedos relajados y gesto de la mano derecha para el selector. Las miniaturas `*-cara.webp` son capturas de los propios modelos en el pantalán, no fotografías.

Límites: a bordo, manos cerradas y sin gestos; sin parpadeo; la figura sencilla solo aparece si falla la descarga.

### Flota · modelos de Blender y acabados de cubierta · 23 de diciembre de 2026

[Modelo y proceso de exportación](art/j80/README.md) · [Pruebas](docs/revisiones/j80-blender/)

- El casco, las dos velas, el dibujo de Gaspar, los cabos y los herrajes proceden de los constructores del juego. Las brazolas se modelaron para este proyecto. El J/80 se llama Percebe Salvaje, el ILCA 7 se llama Fariña y el Oceanis 34.1 lleva El Kraken. El dorsal 80 es decorativo. Los rótulos no llevan puerto. El Cat 16 sigue sin nombre. No se incorporan planos ni modelos del fabricante.
- [Wood Table 001](https://polyhaven.com/a/wood_table_001) de Poly Haven. Fotografía de Dimitrios Savva y tratamiento de Rico Cilliers. Tres JPG 1K originales de color, normales OpenGL y rugosidad, cortados y reordenados en catorce tablas con tapones, calafateado y desgaste en la zona de paso. Fuente CC0, sin afirmación sobre la especie de la madera. [Generador y huellas](scripts/blender/sole.mjs).
- [Rough Linen](https://polyhaven.com/a/rough_linen), fotografía de colormass y tratamiento de Rico Cilliers. Desaturación, reducción y ajuste de la trama de color, altura y rugosidad para simular una tela revestida. Es una aproximación al tejido de una vela. [Canales y huellas](scripts/blender/weave.mjs).
- [Studio Small 09](https://polyhaven.com/a/studio_small_09) de Sergej Majboroda, HDR de 1K. Se empaqueta solo en el estudio de Blender. Los recursos de Poly Haven se ofrecen bajo [CC0](https://polyhaven.com/license).
- [White Oak Veneer](https://polyhaven.com/a/white_oak_veneer), de Jenelle van Heerden, Poly Haven, CC0. JPG 1K de color, normales OpenGL y rugosidad consultados el 23 de diciembre de 2026. [Generador y huellas](scripts/blender/veneer.mjs). Se ha usado la veta de roble como aproximación visual a la tarima del Oceanis. El tono se fija por tabla.
- [Plastic001](https://ambientcg.com/a/Plastic001) de Lennart Demes, ambientCG, [CC0](https://docs.ambientcg.com/license/). Mapas de normales OpenGL y rugosidad del ZIP JPG 1K consultados el 23 de diciembre de 2026. [Conversión y huellas](scripts/blender/polyester.mjs). Solo se reutilizan la textura superficial y las variaciones de brillo para simular el desgaste del gelcoat.
- [Metal009 de ambientCG](https://ambientcg.com/a/Metal009) de Lennart Demes, [CC0](https://docs.ambientcg.com/license/). De los JPG 1K se toman color, rugosidad y altura. La versión de 384 px conserva los arañazos del cepillado y añade en el juego el torneado de la corona del winche. [Generador y huellas](scripts/blender/metal.mjs).
- [Trade Winds](https://github.com/google/fonts/tree/main/ofl/tradewinds) de Sideshow, 2011. El [TTF](public/fonts/TradeWinds-Regular.ttf) se conserva sin modificar con su [licencia SIL OFL 1.1](public/fonts/TradeWinds-OFL.txt). El J/80 lo incluye en Blender junto al texto de licencia. Las letras en USDZ son geometría evaluada. SHA-256 del TTF `bbc4c9a17927d6c5076a1957b0b165fae6c835c1bfa0fb8c07053243097e495b`.
- [Kaushan Script](https://github.com/google/fonts/tree/main/ofl/kaushanscript) de Pablo Impallari e Igino Marini, 2011, para Fariña. [SIL OFL 1.1](public/fonts/KaushanScript-OFL.txt). SHA-256 del [TTF](public/fonts/KaushanScript-Regular.ttf) `6d8d379d9bba98178bee476d68114c8f83812c18005ecccf679e70f60e03d8f6`.
- [New Rocker](https://github.com/google/fonts/tree/main/ofl/newrocker) de Pablo Impallari, Brenda Gallo y Rodrigo Fuenzalida, 2011, para El Kraken. [SIL OFL 1.1](public/fonts/NewRocker-OFL.txt). SHA-256 del [TTF](public/fonts/NewRocker-Regular.ttf) `28a499ce5b8bcf0652f8b2e25135183eaddf0c3c8c3e251259b075c71d1ef14c`. Ambos originales se consultaron el 23 de diciembre de 2026 y van sin modificar dentro del juego y del archivo de Blender correspondiente, junto a su licencia.
- [Referencias de las cuatro clases y candidatos 3D](docs/revisiones/j80-blender/). Las fotografías de fabricantes y los modelos de comparación, incluido el J-80 de BoatUS Foundation, quedan fuera de las mallas, texturas y archivos publicados por el proyecto.
- La sombra de contacto se hornea localmente con los herrajes y la cubierta propios. Los mapas WebP del juego no requieren conexiones externas. El USDZ deriva de las mallas evaluadas del archivo de trabajo y de sus texturas. La vista de estudio se renderizó con Cycles y se redujo el ruido con Open Image Denoise.
- Los alzados de Vigo y Cangas son interpretaciones de las alineaciones de las ortofotos ya acreditadas. Teja, galerías, persianas, defensas y escollera se generan en el proyecto. No se incorporan fotos de fachadas ni información nueva de navegación.

### Playa de San Martiño

| Archivo | Origen | Derechos |
| --- | --- | --- |
| `martino-arena`, `martino-matorral`, `martino-casa` (.webp) | Recortes enderezados, sin sombras amplias y sin costuras de las fotos que hizo el propietario en la playa. [Proceso](scripts/costa/playa/texturas.py). Solo zonas sin personas y sin metadatos. | Fotos propias del propietario del proyecto. Las originales no se guardan aquí. |
| `martino-arboles` y su relieve (.webp) | Pinos, eucaliptos, tojo y cañas modelados en Blender. [Proceso](scripts/costa/playa/vegetacion.py). | Original del proyecto. |
| `martino-rocas.bin`, `martino-roca` y su relieve (.webp) | Seis escaneos de roca de Poly Haven: [namaqualand_cliff_01](https://polyhaven.com/a/namaqualand_cliff_01), [namaqualand_cliff_02](https://polyhaven.com/a/namaqualand_cliff_02), [namaqualand_boulder_03](https://polyhaven.com/a/namaqualand_boulder_03), [namaqualand_boulder_04](https://polyhaven.com/a/namaqualand_boulder_04), [namaqualand_boulder_05](https://polyhaven.com/a/namaqualand_boulder_05), [namaqualand_boulder_06](https://polyhaven.com/a/namaqualand_boulder_06). Autores: Dario Barresi, Greg Zaal, Jenelle van Heerden, Rico Cilliers. Reducidos a pocas caras, color agrisado y relieve horneado en Blender. [Proceso](scripts/costa/playa/escaneos.py). | [CC0](https://polyhaven.com/license). Permite uso comercial, cambios y redistribución sin atribución. Descarga del 2026-12-23. |
| `martino-granito` (.webp) | Textura [rock_face_03](https://polyhaven.com/a/rock_face_03) de Poly Haven. Autores: Dario Barresi, Rico Cilliers. Tono ajustado al granito de la playa. Mismo proceso. | [CC0](https://polyhaven.com/license). |
| `monterreal` (.webp), `src/baiona.b64` y `src/monterreal-trace.ts` | Ortofoto PNOA 2023, relieve de 2 m y alturas de objetos del vuelo LiDAR 2009-2010, consultados el 2026-12-23 en los [servicios de la Xunta](https://ideg.xunta.gal/servizos/rest/services). Remuestreados, sin mar ni espuma. [Proceso](scripts/costa/relieve/baiona.py). | Cartografía cedida por © Instituto de Estudos do Territorio. Xunta de Galicia. Se permite el uso y la redistribución citando la fuente. |
| `casas-*.bin` y las teselas `*-*.webp` de [coast-tiles.ts](src/coast-tiles.ts) | Edificios (planta, altura, giro y color del tejado) detectados en las alturas de objetos de 2009-2010 y en la ortofoto PNOA 2023. Foto de 2023 a 2,7 m por píxel, sin mar y con las luces rebajadas. Consultados el 2026-12-23. [Proceso](scripts/costa/relieve/casas.py). Las teselas 1-3, 1-4 y 2-4 son anteriores. | La misma cesión de la Xunta que `monterreal`. |
| `arboles-*.bin` y `rocas-*.bin` | Grupos de copas y peñas de la orilla, detectados en el relieve y las alturas de 2009-2010 y en la ortofoto PNOA 2023, consultados el 2026-12-23. [Árboles](scripts/costa/relieve/arboles.py), [rocas](scripts/costa/relieve/rocas.py). Las piedras usan los escaneos de `martino-rocas.bin`. | La misma cesión de la Xunta que `monterreal`. |
| `src/cabos.b64` y `src/cies.b64` | Relieve de 2 m de 2009-2010, consultado el 2026-12-23 y remuestreado a 8 m. La orilla de las Cíes procede del MDT05 anterior, IGN, CC BY 4.0 scne.es. [Proceso](scripts/costa/relieve/cabos.py). | La misma cesión de la Xunta que `monterreal`. |
| `roca-esquisto` y `roca-esquisto-relieve` (.webp) | Textura [cliff_side](https://polyhaven.com/a/cliff_side) de Poly Haven (CC0). Autores: James Ray Cock, Jenelle van Heerden, Dario Barresi. Sin color de origen: el tono lo pone cada costa. [Proceso](scripts/costa/roca.py) |
| `roca-caliza` y `roca-caliza-relieve` (.webp) | Textura [marble_cliff_03](https://polyhaven.com/a/marble_cliff_03) de Poly Haven (CC0). Autor: Amal Kumar. Mismo proceso |
| `roca-granito-relieve` (.webp) | Relieve de [rock_face_03](https://polyhaven.com/a/rock_face_03), la misma piedra que `martino-granito`, de Poly Haven (CC0). Autores: Dario Barresi, Rico Cilliers. Mismo proceso |
| `suelo-cerca` (.webp) | Claroscuro de tres texturas aéreas de Poly Haven (CC0): [aerial_beach_01](https://polyhaven.com/a/aerial_beach_01), [aerial_grass_rock](https://polyhaven.com/a/aerial_grass_rock) y [aerial_ground_rock](https://polyhaven.com/a/aerial_ground_rock), una en cada canal y sin su color. [Proceso](scripts/costa/suelo_cerca.py) |
| `pantalan` (.webp) | Texturas [weathered_planks](https://polyhaven.com/a/weathered_planks) y [brushed_concrete](https://polyhaven.com/a/brushed_concrete) de Poly Haven (CC0). Autores: Dario Barresi, Dimitrios Savva. Solo la claridad, en rojo y verde. [Proceso](scripts/costa/pantalan.py) |
| `muralla` y `muralla-relieve` (.webp) | Textura [medieval_wall_02](https://polyhaven.com/a/medieval_wall_02) de Poly Haven. Autor: Rob Tuytel. Tono ajustado al granito de Monterreal. Mismo proceso. | [CC0](https://polyhaven.com/license). |

El relieve parte del MDT05 ya acreditado, sin sus escalones de un metro, con detalle añadido por procedimiento. El fondo es una estimación visual para el color del agua, nunca una sonda. La casa, las ruinas, el embarcadero y el arbolado se sitúan a partir de las fotos y son aproximaciones.

## Fotos de Ajustes y paseos

`public/ajustes/*.webp`: capturas del propio juego, una por barco y por salida. [Proceso](scripts/ajustes/fotos.mjs). Original del proyecto. El paisaje lleva los créditos de la cartografía y las texturas de este documento.

## Fondo de la ría

| Archivo | Origen y proceso | Licencia |
| --- | --- | --- |
| `fondo.webp` | [EMODnet Bathymetry](https://emodnet.ec.europa.eu/en/bathymetry), [DTM 2024](https://doi.org/10.12770/cf51df64-56f9-4a99-b1aa-36b8d7b743a1), cobertura `emodnet__mean`, 1/16 de minuto de arco (unos 115 m), leída el 23 de diciembre de 2026. Se une al relieve del juego y a las orillas claras de la ortofoto con [costa.mjs](scripts/mar/costa.mjs) y [fondo.py](scripts/mar/fondo.py). | CC BY 4.0 · EMODnet Bathymetry Consortium. Datos modificados. |
| `sansimon.bin` | [Batimetría de la ensenada de San Simón](https://xeocatalogo.intecmar.gal/geonetwork/srv/api/records/GLG_INTECMAR_BATIMETRIA_SANSIMON_2014), malla de 10 m, sonda multihaz de 2012, leída el 31 de diciembre de 2026. Pasada a 16 m con [sansimon.py](scripts/mar/sansimon.py). Solo la usa la carta de las lecciones. | Cualquier uso citando al INTECMAR, Xunta de Galicia (proyecto RAIAco, datos de CartoGalicia). Datos modificados. |
| `arrecife.webp` | Los mismos escaneos de roca de Poly Haven que `martino-rocas.bin`, vistos desde arriba y repartidos en una pieza continua de 34 m: piedra, altura y algas. [Proceso](scripts/mar/rocas.py). | [CC0](https://polyhaven.com/license). |

El rizado, las algas y la espuma son originales del proyecto y se generan en el dispositivo.

## Modelos de terceros · 24-12-2026

Piezas ajenas con licencia que permite redistribuir y modificar. Los originales quedan fuera de Git; en `public/modelos/` solo entra la versión aligerada por [`scripts/modelos`](scripts/modelos/README.md). El crédito va también en [FUENTES](public/FUENTES.txt), dentro del juego publicado.

| Archivo | Origen y cambios | Derechos |
| --- | --- | --- |
| `land-rover.glb`, `land-rover-arena.webp` | [Land Rover Series III](https://sketchfab.com/3d-models/land-rover-series-iii-ca52577d95004b1db1b0c10861bbf9cd), de m8mazay. Sin la insignia de la calandra, sin matrícula y sin el equipaje de la baca; sombra del equipaje borrada del techo; texturas a 1024 y 512 en WebP; 29.634 triángulos de 47.588; segunda pintura en arena. Coches de la playa de Fariña Express. | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). |
| `lancha.glb`, `lancha-verde-1.webp` a `-3.webp` | [Fast Rescue Craft Mako 655](https://sketchfab.com/3d-models/fast-rescue-craft-mako-655-8ea6bfc85e5d43b881dec5d224583f19), de Pixel (stefan.lengyel1). Copia del conjunto público [Objaverse](https://huggingface.co/datasets/allenai/objaverse), que la reparte con la misma licencia. Pintura naranja pasada a azul marino y a verde, rótulos del fabricante tapados, escalada a 9,5 m. Lanchas de los dos servicios inventados de Fariña Express. | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). |
| `guardia-civil.glb` | [Police Boat](https://sketchfab.com/3d-models/police-boat-959e50ef12a546d8a203182c4ccef17a), de agt14032013. Pintura negra pasada a verde, letras «POLICE» en relieve quitadas y rótulo «GUARDIA CIVIL» nuevo en las bandas y el espejo, franjas rojas y amarillas, sello de la cubierta de proa borrado; 68.560 triángulos de 208.715; 9,8 m de eslora y origen en la flotación. Lancha de la Guardia Civil en Fariña Express; sustituye a la Mako verde. | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). |
| `aduanas.glb` | [Patrullera Guardia Civil - Servicio Maritimo](https://sketchfab.com/3d-models/patrullera-guardia-civil-servicio-maritimo-6eb2f110f0b84359ad2e35b56e0fccc4), de Duendek86. Copia de Objaverse. Verdes de la paleta pasados a azul marino, letras «GUARDIA CIVIL» en relieve quitadas y rótulo «ADUANAS» nuevo en los dos costados, emblema del Cuerpo quitado; 10.571 triángulos; 22 m de eslora y origen en la flotación. Patrullera de Vigilancia Aduanera en Fariña Express; sustituye a la Mako azul, que queda en el repositorio sin uso junto con sus pinturas verdes. | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). |
| `planeadora.glb` | [Zodiac](https://sketchfab.com/3d-models/zodiac-c95fc3bf29e947bfb9f12a8d68066ccc), de DenisGLabrecque. Copia de Objaverse. Semirrígida de consola central al doble de su tamaño (9,3 m), sin los dos bancos de proa, con cuatro fuerabordas en lugar de dos, goma y fibra oscurecidas, parabrisas ahumado y el cintón con una banda ancha añadida sobre el flotador en naranja fosforito; 38.400 triángulos de 356.136, sin texturas; origen en la flotación. Planeadora de Fariña Express; el casco dibujado por código queda de reserva si el modelo no carga. | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). |
| `moto-agua.glb` | [Jetski-20201027T232239Z-001](https://sketchfab.com/3d-models/jetski-20201027t232239z-001-d011473f3ea64da28bdc194013480610), de cm21. Copia de Objaverse. Moto de agua de tres plazas a 3,9 m, textura a 1024 en WebP, sin rótulos ni marcas y con una banda turquesa añadida sobre la defensa; 29.034 triángulos; origen en la flotación. La turbina de Fariña Express; el casco dibujado por código queda de reserva. | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). |
| `pesquero.glb` | [Fishing boat](https://sketchfab.com/3d-models/fishing-boat-2f894eb760ca49eca14c38c2d49058a1), de aurelien.d. Copia de Objaverse. Materiales pasados a metal y rugosidad, texturas a 1024 y 512 en WebP, 15 m de eslora y origen en la flotación. Seis pesqueros atracados en la lonja de O Berbés; atraques inventados. | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). |
| `grua.glb` | [Crane Harbour](https://sketchfab.com/3d-models/crane-harbour-ae2b1da54f6a4e28ba5f7daa1c6dc5b8), de jhervianto. Copia de Objaverse. Llega sin texturas: pintura amarilla y gris puesta aquí; 42.886 triángulos de 132.354; 58 m de viga para salvar tres calles de contenedores. Cuatro pórticos de patio en Guixar; posiciones inventadas. | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). |
| `barca.glb` | [Brighton Boat RX118](https://sketchfab.com/3d-models/brighton-boat-rx118-ddc017282e254aaebd90d8d2e778dba8), de artfletch. Escaneo de una barca de pesca de madera en la playa. Sin la caseta de chapa, con una tabla oscura donde estaba; sin la arena del escaneo; 44.949 triángulos de 921.190; 9 m de eslora, apoyada en sus calzos. Cuatro barcas varadas en el muelle de la lonja de O Berbés; posiciones inventadas. Conserva la matrícula RX118 y el nombre pintados en el casco. | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). |
| `orca.glb` | [ORCA](https://sketchfab.com/3d-models/orca-db32f6164828462eaf8d3fe87c0aad85), de Cenker Turhan (cenkerturhan1). Copia de Objaverse. Macho adulto con la aleta alta, el parche del ojo y la montura gris; texturas a 1024 y 128 en WebP; 25.292 triángulos, sin simplificar; 6,2 m de largo y origen en el eje del cuerpo. La cola bate por código. Las tres orcas de los encuentros: el macho, y la misma malla al 84 % y al 56 % para la hembra y la cría. | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). |
| `grua-muelle.glb` | [Port crane "Sokol"](https://sketchfab.com/3d-models/port-crane-sokol-4964eaa7634e47c9bac4c2a74fa91c20), de Vitaliy Kovalchuk (Domender). Sin el suelo de tierra ni la carga del gancho, sin animación; texturas a 512 en WebP; 12.958 triángulos; a su tamaño, 41 m de alto. Cuatro grúas de pórtico en el muelle del astillero de O Berbés, en lugar de las de cajas; posiciones inventadas. | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). |

## Barcos amarrados y fondeados · 1-1-2027

Veintiséis modelos de Sketchfab, bajados por Objaverse salvo `catamaran-pasaje`, todos [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) según la ficha de cada autor. Están en `public/modelos/amarrados/` y los reparte [moored-fleet.ts](src/moored-fleet.ts). Cambios comunes, hechos con [estos guiones](scripts/modelos/amarrados/): escala a la eslora de la tabla, corte de la obra viva a 0,75 m, limpieza de caras ocultas, simplificación en tres niveles (entre 2.800 y 16.000 triángulos, entre 700 y 5.200, y unos 260), texturas horneadas de nuevo en WebP y una máscara para pintar cada casco de un color. Los amarres son inventados y los barcos no representan embarcaciones reales.

| Archivo | Modelo y autor | Eslora y cambios propios |
| --- | --- | --- |
| `velero` | [Sailboat](https://sketchfab.com/3d-models/76d0b1e24be14d2f9a524bfce3001aeb), de sergeif | 11,2 m; jarcia, génova enrollado, botavara y mayor recogida propios |
| `velero-regata` | [Sailboat 1](https://sketchfab.com/3d-models/048ca9ab42b0453ab344a0691fbd5058), de masterjack20 | 9,6 m; jarcia, génova enrollado, botavara y mayor recogida propios |
| `catamaran` | [Catamarano Sofia Bencini](https://sketchfab.com/3d-models/f43eeb94598b4455bba1f41ad94ef192), de unrealstudio | 12,6 m; jarcia propia |
| `motora` | [Yacht](https://sketchfab.com/3d-models/36f922655d5a4f79a48a7fb2188b6b5c), de K3DDesign | 14,5 m; sin el agua del original |
| `lancha-clasica` | [Crustacea Cape cod](https://sketchfab.com/3d-models/98aeec3157124afe8ae14d399a6ade0c), de angeloraffaelecatalano | 12 m |
| `lancha-rapida` | [Small Yacht](https://sketchfab.com/3d-models/09a9fc4a0061464fba1bc3ba76848869), de miguelangelo2k | 9,6 m; sin el rótulo de los costados |
| `lancha-consola` | [Boat](https://sketchfab.com/3d-models/dc676eac5985450a9271f9b31eb47778), de firdaussahak | 6,2 m |
| `lancha-cabina` | [Wilson Flyer](https://sketchfab.com/3d-models/a349e1d3445e4a1fbde98dd7e3463a8a), de boatusfoundation | 5,9 m |
| `semirrigida` | [Zodiac boat](https://sketchfab.com/3d-models/a10b7997f1514bd7829ece74f68c681c), de RedC130 | 6,6 m |
| `pesquero-bajura` | [Fisher boat](https://sketchfab.com/3d-models/385b039e95754dca8d8c045ed0c515cf), de Batuhan13 | 8,2 m; nombre de la aleta borrado |
| `pesquero-rojo` | [Fishing Boat](https://sketchfab.com/3d-models/43d9799d1d33481c9c1499495eec6611), de BlueHour | 9,6 m; sin el agua del original |
| `pesquero-azul` | [Fishing Boat](https://sketchfab.com/3d-models/c28524cae8f247b4a98c05fece40f276), de gozdemrl | 11 m |
| `pesquero-blanco` | [Fishing Boat](https://sketchfab.com/3d-models/649c006b72e748bf84e7cda011faaff2), de masterjack20 | 12,5 m |
| `arrastrero` | [Trawler](https://sketchfab.com/3d-models/421f3239115c44539686fcb62835f115), de JasperTobias | 24 m |
| `bateeiro` | [fishing boat](https://sketchfab.com/3d-models/1e0371ad73e14e29a13464a54105e80a), de vasanthadepu | 16 m; manga reducida en altura y suelo propio; hace de mejillonero |
| `remolcador` | [Rastar 3200 tugboat](https://sketchfab.com/3d-models/1bbadbe4ab0a4b2599cd3f450942e6fe), de davidbroutian | 28 m |
| `chalana` | [Boat_fixed for review](https://sketchfab.com/3d-models/81bc19b3bd934f0eb1d594e5f81994b0), de KimTsyhanovskyi | 4,2 m |
| `bote` | [Small Wooden Boat](https://sketchfab.com/3d-models/cd8cdc9d995645e7b16f231334bdbce7), de artfletch | 6,8 m |
| `pasaje` | [Catamaran](https://sketchfab.com/3d-models/5706f57b01d94a5ab21608cd768bcc53), de bramkreuger | 14 m; sin los adhesivos |
| `yate` | [Yacht](https://sketchfab.com/3d-models/0dd451f295d049cea20c17d3ffa87ee3), de sergeif | 28 m |
| `ferry` | [PRIDE OF KENT (P&O Ferries)](https://sketchfab.com/3d-models/f7c269fbb81e4072b72e28b085e52c7e), de ipierre | 150 m; rótulos y emblemas de la naviera borrados |
| `mercante` | [Cargo ship](https://sketchfab.com/3d-models/b7c97df584824ca682d26daabf401f87), de hungry_drifter | 110 m; casco y cubierta pintables |
| `portacontenedores` | [Small Cargo Ship](https://sketchfab.com/3d-models/6362d3e9b11e4396aaafa854c3aa6f06), de Styx | 120 m; rótulo borrado, casco pintable, obra viva roja y contenedores con colores gastados |
| `ferry-rapido` | [VESSEL SHIP BOAT](https://sketchfab.com/3d-models/9b047b0ff1b44feaa04660b7a830339c), de DALGO | 84 m; colores propios, nombre borrado y ventanas pintadas |
| `yate-grande` | [yacht](https://sketchfab.com/3d-models/de831db373194bf88f2d26fe543fd4d3), de Vizgravity | 62 m; sin el agua del original |
| `catamaran-pasaje` | [A fast passenger catamaran ferry](https://sketchfab.com/3d-models/a-fast-passenger-catamaran-ferry-1325955eece245fb91bc20ed6d666194), de kekgaminglive986 | 26 m; manga y altura un 12 y un 10 % mayores; pintura propia, sin los dibujos ni las letras del original. El autor indica que lo generó con Rodin, una herramienta de IA. Hace de los diez catamaranes de la Savina |

Los pesqueros de más de 40 m del puerto de Marín son el `arrastrero` alargado, y las barcas varadas de Portlligat, el `bote` y la `chalana`. Siguen siendo geometría propia el ferri Vigo–Cangas y su gemelo, el buque de Bouzas y dos patrulleras de Marín.

## Firmamento · 31-12-2026

| Archivo | Origen y proceso | Licencia |
| --- | --- | --- |
| `src/star-catalogue.ts` | `stars.6.json` y `constellations.lines.json` de [d3-celestial](https://github.com/ofrohn/d3-celestial), de Olaf Frohn, a partir de [XHIP](https://cdsarc.cds.unistra.fr/viz-bin/cat/V/137D) (Anderson y Francis, 2012). 1.394 estrellas hasta la magnitud 5 y 60 constelaciones, elegidas por [catalogo.mjs](scripts/cielo/catalogo.mjs). Los nombres en español y los textos son propios. El Yale Bright Star Catalogue se descartó porque no tiene una licencia clara. | BSD de 3 cláusulas; el aviso completo va en [FUENTES](public/FUENTES.txt) |

Las posiciones del Sol, la Luna y los planetas se calculan en [firmament.ts](src/firmament.ts) y se comprueban con [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/) y Astropy. Es un juego: no sustituye al Almanaque Náutico.

## Mapas de Cap de Creus e Ibiza

Los barcos amarrados son los [modelos de arriba](#barcos-amarrados-y-fondeados--1-1-2027). Casas, pinos, rocas, piedra y monte reutilizan los recursos del juego ya descritos. Las murallas, iglesias, faros y pantalanes son geometría propia. También lo son los faros de Es Freus, la torre de s’Espalmador, el molino de sal y el puerto de la Savina. Las fotos del menú (`public/ajustes/`) son capturas del juego. Datos y licencias, en [GEODATA](GEODATA.md#cap-de-creus-e-ibiza).

## Palanca del motor · 1-1-2027

`public/palanca/palanca.webp` reúne 51 posiciones de un mando monopalanca de bitácora, de 50 grados atrás a 50 avante. Modelo original hecho con Blender y dibujado con Cycles por [palanca.py](scripts/palanca/palanca.py), sin marca ni recursos de terceros.

## Costa de Vigo, galería del 1 de enero de 2027

[Cuatro perfiles de costa, sus encuadres y créditos completos](docs/pruebas/galeria/0.45.0/#cámaras-y-créditos). Las fotografías se conservan en la documentación, fuera del paquete del simulador.

- [Isla de Toralla](https://commons.wikimedia.org/?curid=67043454), Luis Miguel Bugallo Sánchez (Lmbuga). [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- [Porto de Canido](https://commons.wikimedia.org/?curid=6776235), Alberto Pérez, y [Parroquia de Aldán](https://commons.wikimedia.org/?curid=16464467), El Jim. [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/).
- [Río Lagares](docs/pruebas/0.47.0/lagares.md), PNOA 2023. Cartografía cedida por © Instituto de Estudos do Territorio. Xunta de Galicia. [Condiciones de uso](https://mapas.xunta.gal/es/aviso-legal).
- [Playa de Barcas](https://commons.wikimedia.org/wiki/File:Playa_de_Barcas.jpg), Harpagornis, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).

## Gelcoat de A Voadora · 1-1-2027

| Archivo | Procedencia y uso |
| --- | --- |
| [voadora-contact.webp](public/modelos/voadora-contact.webp) | Oclusión de los instrumentos sobre el moldeo de [Zodiac](https://sketchfab.com/3d-models/zodiac-c95fc3bf29e947bfb9f12a8d68066ccc), de DenisGLabrecque, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Se proyectan visera, columna y placas fijas de la adaptación del juego sobre sus 247 caras de fibra. [Preparación de la escena](scripts/qa/voadora-contact.mjs) y [cálculo en Blender](scripts/blender/voadora-contact.py). Mapa lineal en escala de grises de 512 × 512. |
| [polyester.webp](public/j80/polyester.webp) | Reutilización de las pendientes y la rugosidad de [Plastic001](https://ambientcg.com/a/Plastic001) de Lennart Demes, ambientCG, [CC0](https://docs.ambientcg.com/license/). |
| [Gotas y escorrentía](src/launch-finish-wet.ts) | Mapa original calculado al cargar la lancha. Se combina con la [sal y las marcas de uso](src/weather-wear.ts). La humedad evoluciona con el reloj de navegación. |

El [revestimiento del aro](src/launch-finish-grip.ts) genera una textura original de 128 × 128 con una semilla fija. Las dos pendientes, el grano y la costura comparten sus cuatro canales. [Detalle real de la costura y tomas del material](docs/revisiones/voadora-patron/acabado/#al-alcance-del-pulgar). Foto de [MB-one](https://commons.wikimedia.org/?curid=139942975), 22 de septiembre de 2023, recorte convertido a WebP bajo [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

Las [fotografías de Interboot](docs/revisiones/voadora-mandos/) y [las dos consolas de salvamento](docs/revisiones/voadora-panel/) documentan la forma y la luz en las piezas. Se conservan como referencias en la documentación.

### El volante y la palanca de A Voadora

Estas tres [fotografías de detalle](docs/revisiones/voadora-patron/contacto/) se conservan con su encuadre completo en las versiones de 960 px de ancho de Wikimedia Commons y la de 1.024 px de Flickr. Solo se usan en la documentación. Las texturas y las manos que se ven en el juego se generan con los recursos del simulador.

- [La mano en la palanca](docs/revisiones/voadora-patron/contacto/manos-960.jpg). [*At the helm. Lake James, May 2010*](https://commons.wikimedia.org/?curid=29826442), Lily Dancy-Jones, U.S. Fish and Wildlife Service Southeast Region, 25 de mayo de 2010. [Original en Flickr](https://www.flickr.com/photos/usfwssoutheast/4904716867/) · [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/).
- [Los mandos de estribor](docs/revisiones/voadora-patron/contacto/palancas-960.jpg). [*Performance 91, Interboot 2020, Friedrichshafen (IB200291)*](https://commons.wikimedia.org/?curid=94399609), Matti Blume (MB-one), septiembre de 2020. [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- [Empuñadura con un balancín a la altura del pulgar](docs/revisiones/voadora-patron/contacto/palanca-1024.jpg). [*Throttle control lever for motorboats*](https://www.flickr.com/photos/26344495@N05/52307457496/), Ivan Radic, 9 de abril de 2022. [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/).
