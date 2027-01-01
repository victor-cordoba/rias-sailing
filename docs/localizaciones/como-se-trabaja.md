# Cómo se trabaja una costa

[Localizaciones](README.md) · [Fotos y licencias](fotos-y-licencias.md) · [Geodatos](../../GEODATA.md)

Todas las zonas siguen los mismos pasos. Se empieza por lo que está medido, se añade lo que falta mirando fotos y se apunta lo que es inventado.

```mermaid
flowchart LR
    A["⛰️ Relieve<br>Xunta, IGN, ICGC"] --> D["Terreno y choques"]
    B["📷 Foto aérea<br>Xunta, PNOA"] --> E["Color del suelo,<br>tejados, árboles,<br>barcos y bateas"]
    C["🗺️ OpenStreetMap<br>plantas y faros"] --> F["Casas, muelles,<br>murallas y luces"]
    D --> G["⛵ Zona en el juego"]
    E --> G
    F --> G
    G --> H["🔍 Al lado<br>de la foto real"]
    H -->|falta o sobra algo| G
```

## Paso a paso

1. **Relieve.** Una malla de 32 metros para todo el mapa, parches de 8 en la costa y de 2 o 3 en los sitios que lo piden, como Es Vedrà, Dalt Vila o el Cap de Creus.
2. **Foto aérea.** Da el color del suelo. En Galicia es la de 2023 de la Xunta; en Creus e Ibiza, el PNOA del IGN.
3. **Casas.** En Galicia salen de las alturas medidas desde el avión. En el Mediterráneo, de las plantas de OpenStreetMap. Cada una lleva el color de tejado que se ve en la foto.
4. **Árboles y rocas.** Se plantan donde la foto enseña copas o piedra. Las rocas de cerca son escaneos con licencia CC0.
5. **Puertos.** Se devuelve la dársena al mar y se construyen encima el dique, el muelle y los pantalanes. Si lo ves, puedes chocar con ello.
6. **Lo que hace reconocible el sitio.** Un faro, una iglesia, unos hórreos o un puente se modelan aparte.
7. **Comparación.** La captura se pone al lado de la foto, desde el mismo sitio cuando se puede, y se corrige.
8. **Pruebas.** Unos programas comprueban que se entra en cada puerto sin atravesar muelles y que se llega navegando a las salidas.

## Lo que nos engañó

| Qué pasó | Dónde | Cómo se arregló |
| --- | --- | --- |
| Árboles y peñascos contados como casas | Ons, Sálvora, Cortegada, Tambo | Revisarlos sobre la foto y quitarlos. En Sálvora eran falsas todas |
| Diques convertidos en playas o montículos | Canido, Panxón, casi todos los puertos | Devolver ese suelo al mar y construir la obra encima |
| Pinares azules y pelados | O Grove | Buscar también el verde azulado de la foto |
| Montes enteros azules y pelados | De Combarro a Muros | Reconocer el bosque por oscuro y rugoso, plantarlo y devolverle el verde |
| Un edificio tapado por el terreno | Club de yates de Baiona | Mirar la altura del suelo antes de fijar la del edificio |
| Un cabo liso | Cap de Creus | Cambiar de fuente: el relieve estatal no llegaba a la punta |
| Casas sobre pilares | Dalt Vila | Esperar a tener la ciudad completa antes de enseñarla |
| Demasiados árboles | Cadaqués | Bajar de 27.900 a 11.900, y más olivos que pinos |

## Cuánto hay de verdad

| Medido | Aproximado | Inventado |
| --- | --- | --- |
| Relieve, línea de costa, sitio de casas, muelles y bateas | Alturas de muchos edificios, fondo cerca de la orilla, luces de algunos diques | Ventanas, fachadas, puertas, colores de los barcos, coches y sombrillas |

## De dónde sale cada cosa

| Fuente | Qué aporta | Condiciones |
| --- | --- | --- |
| [Xunta de Galicia](https://ideg.xunta.gal/servizos/rest/services) | Relieve de 2 m, alturas de 2009 y 2010, foto de 2023 | Cartografía cedida por © Instituto de Estudos do Territorio. Xunta de Galicia |
| [IGN y PNOA](https://www.ign.es/) | Relieve, alturas de edificios y foto aérea | CC BY 4.0 scne.es |
| [ICGC](https://www.icgc.cat/) | LiDAR de 1 m del Cap de Creus | CC BY 4.0 |
| [OpenStreetMap](https://www.openstreetmap.org/copyright) | Plantas de edificios, muelles, murallas y faros | © colaboradores de OpenStreetMap, ODbL |
| [EMODnet Bathymetry](https://emodnet.ec.europa.eu/en/bathymetry) | Fondo del mar | CC BY 4.0, modificado |

Los archivos, los programas y los pasos para repetirlo están en [Geodatos](../../GEODATA.md).

## Añadir una zona a estas páginas

1. Guarda las imágenes en `img/<zona>/`, de 1.000 píxeles de ancho como mucho.
2. Pon la foto real a la izquierda y el juego a la derecha, en archivos separados.
3. Comprueba autor y licencia en la ficha de la foto. Si no consta, usa la foto aérea oficial o solo la captura.
4. Cuenta cómo se trabajó, qué es supuesto y qué falta.
5. Apunta la foto en [Fotos y licencias](fotos-y-licencias.md) y la zona en [Localizaciones](README.md).
