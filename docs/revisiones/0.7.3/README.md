# Lonja de Cangas y cantil del Lago

[Capturas de fbbc82d](https://github.com/victor-cordoba/rias-sailing/actions/runs/50962028175) · Chrome, WebGL 2 por software · [última comprobación de la PR](https://github.com/victor-cordoba/rias-sailing/pull/22/checks)

## Desde la escala de Cangas a 261°

| Antes | Frente de carga y defensas |
| --- | --- |
| ![Antes](../0.7.2/lonja.jpg) | ![Lonja](lonja.jpg) |

Las puertas y los apoyos bajo la marquesina dan escala a la nave. Falta validar dimensiones y acabado de fachada desde el mar.

## Cantil occidental a 074° y 3×

| Antes | Primera prueba del granito |
| --- | --- |
| ![Matas aisladas](../0.6.0/cantil.jpg) | ![Prueba con trama excesiva](prueba-granito.jpg) |

La [foto real](../../img/rodas.webp) muestra desde el norte la roca en pendiente y el manto vegetal en la parte superior. En la prueba de la derecha se recupera la pared, pero los bloques verticales parecen añadidos y aparece una cuadrícula. Esta imagen documenta el defecto. La revisión siguiente orienta los bloques según la pendiente y usa juntas irregulares. Para comprobarla abrir **capturas-islas** en la última prueba de mar, imágenes `cantil-lago` y `cantil-alta`. Contrastar también `faro-oeste` en **capturas-tableta**.

En la textura de prueba, las dos familias de grietas periódicas dieron amplitudes 0,0814 y 0,0508 sobre una rejilla de 96 × 96. La revisión obtiene 0,0045 y 0,0046 en esas frecuencias. El ensayo en [cies.test.mjs](../../../tests/cies.test.mjs) detecta la reaparición de ese patrón concreto. El contraste contra fotografía sigue siendo visual.

## Segunda pasada · [4215426](https://github.com/victor-cordoba/rias-sailing/actions/runs/50964073230)

| Oeste del Lago, 074° | Faro de Cíes, 058° |
| --- | --- |
| ![Cantil con juntas sin cuadrícula](cantil-juntas.jpg) | ![Pared oeste del faro](faro-juntas.jpg) |

Las miniaturas de tableta conservan la revisión sin la retícula inicial. Aún destacan piedras claras aisladas. En la [referencia fotográfica](../../img/rodas.webp), tomada desde más arriba y hacia el sur, destacan las grietas largas, el brezal en la coronación y el blanco irregular al pie del granito. No se dispone de esa misma vista a nivel del mar.

## Carga de dibujo a 074°

Comparación de [4215426](https://github.com/victor-cordoba/rias-sailing/actions/runs/50964073230) con [3bfd8ca](https://github.com/victor-cordoba/rias-sailing/actions/runs/50969639693/job/157351608351). Las dos revisiones usan el mismo material y 28 texturas en este encuadre. Cifras del render de Chrome, con triángulos redondeados a millares.

| Pantalla y entrega | Miles de triángulos | Llamadas de dibujo |
| --- | --- | --- |
| 1194 × 834, Vite | 1082 → 564 | 89 → 64 |
| 874 × 402, dist | 1088 → 570 | 93 → 68 |
| 1440 × 900, dist | 1083 → 565 | 90 → 65 |

Los grupos portuarios ocultos se conservan en la carta y en la física. El ahorro depende de la posición del ojo, la marea, la forma del terreno y la orientación. Las cifras no miden FPS ni representan todos los puntos de la travesía.

## Paisaje y salpicaduras · [fc59e79](https://github.com/victor-cordoba/rias-sailing/actions/runs/50971055975)

| Vista limpia de tableta a 074° | Mismo punto, +1,2 m con mandos |
| --- | --- |
| ![Lajas del cantil en pausa](paisaje-prueba.jpg) | ![Rompiente con el agua alta](cantil-alta.jpg) |

El cambio de posición de la orilla también incluye la subida del ojo. Se aprecian mejor las fracturas y el perfil de los bloques ya no destaca tanto. Esta primera versión de las grietas largas aún muestra polígonos cerrados hacia la derecha. La revisión siguiente estrecha e interrumpe las juntas oscuras. La forma de la costa y los contactos físicos no cambian.

| Faro por el oeste a 058° | Aproximación desde el Freu |
| --- | --- |
| ![Faro y roca](faro-oeste.jpg) | ![Travesía con el faro en la cima](cantiles.jpg) |
| Dique del Lago a 107° | Móvil apaisado a 074° |
| ![Orilla y dique](dique-lago.jpg) | ![Cantil sin mandos](paisaje-movil.jpg) |

Las cuatro [comparaciones RGB](https://github.com/victor-cordoba/rias-sailing/actions/runs/50971055975/job/157356493184) dieron cero píxeles distintos al activar la oclusión. La cuarta usa la salida del Lago dos Nenos, unos 368 m al nordeste de la anterior. La abertura entre las laderas deja ver el continente. El motor envió unos 139.000 triángulos menos en ese ángulo.

### Vigo en vertical

Pulsa **Pausa** y el icono de encuadre que aparece junto a los prismáticos. Toca **Mandos** para volver. La marca, el reloj de la escala y la referencia de los prismáticos se conservan mientras no muevas la vista.

![Salida de Vigo, 390 × 844](paisaje-vigo.jpg)

## Contraluz previo a las correcciones · [3035c9b](https://github.com/victor-cordoba/rias-sailing/actions/runs/50973630606)

| Tarde a 261° | Tarde con +1,2 m |
| --- | --- |
| ![Franja blanca en la dársena](lonja-tarde.jpg) | ![Mismo sol con el ojo elevado](lonja-alta.jpg) |
| Mediodía a 261° | Grietas menos continuas a 074° |
| ![Talud detrás del edificio](lonja-mediodia.jpg) | ![Cantil en Paisaje](paisaje-cantil.jpg) |

La lonja destaca sobre una ladera casi vacía. La [ortofoto 4-3](../../../public/geodata/4-3.webp) muestra cubiertas detrás de la carretera y arbolado hacia el oeste. A la derecha del muelle se pierde textura en el reflejo solar. De los 26.880 píxeles del recorte de agua, 3.286 superan o igualan el umbral de 215 por la tarde. Esta medida incluye brillos con detalle. La pasada posterior cuenta además los píxeles que tienen algún canal a 255 en el PNG. El [solpor real en Cíes](../../img/solpor.webp) sirve como referencia del contraste del mar con el cielo. La posición del sol y el lugar difieren.

## Ladera y luz de tarde · [d4ed4f5](https://github.com/victor-cordoba/rias-sailing/actions/runs/50978282641)

| Esquina norte | Esquina sur |
| --- | --- |
| ![Primera vista desde el norte](lonja-norte-antes.jpg) | ![Primera vista desde el sur](lonja-sur-antes.jpg) |

La [travesía](https://github.com/victor-cordoba/rias-sailing/actions/runs/50978282641/job/157379960411) situó 12 viviendas sobre la pendiente. En estas primeras tomas, las puertas laterales carecen de herrajes y las imágenes del cantil y los portones se interrumpen en la esquina. La vista norte se dibujó sin esperar a la tesela 4-3. Se conserva como prueba del problema de carga. La toma sur muestra casas demasiado aisladas en la ladera lejana. La siguiente pasada añade carpintería, cierra los hastiales, comprueba la carga de la ortofoto antes de capturar y extiende la reflexión a los laterales.

### Rodas, control del brillo fuera de Cangas

![Tarde en Rodas con compresión de altas luces](rodas-brillo.jpg)

El [solpor](../../img/solpor.webp) permite distinguir ondulación también en el agua clara. En Rodas quedan crestas y trazos oscuros dentro del brillo de tarde. La foto del [Lago desde el norte](../../img/rodas.webp) muestra espuma rota y franjas de vegetación diferentes de las del juego. La espuma a 074° todavía se ve demasiado continua. No se comparan como si fueran la misma hora, altura o perspectiva.

| Ladera y destello a 261° | Mismo punto a mediodía |
| --- | --- |
| ![Tejados tras la lonja](ladera-tarde.jpg) | ![Franja blanca en el talud](ladera-mediodia.jpg) |

En el [recorte de agua de 736 × 414](https://github.com/victor-cordoba/rias-sailing/actions/runs/50978282641/job/157379960872) se miden 2.429 píxeles con nivel ponderado de al menos 215 por la tarde, con un máximo redondeado de 230. En las cuatro vistas ningún canal alcanza 255 en el recorte de 480 × 56. Sigue visible una mancha blanca del terreno a la derecha. Se ensaya un murete sobre el talud del lado norte en la siguiente pasada.

## Puesto de gobierno y velero

[Prueba de mar de 160e4d4](https://github.com/victor-cordoba/rias-sailing/actions/runs/50983266549) · Chrome con WebGL 2 por software, 0.7.3 `fbc986d16b38`. Miniaturas de los PNG de la ejecución.

| Arranque horizontal | Vista de cerca en escritorio |
| --- | --- |
| ![Capitán y mensaje de carga](arranque.jpg) | ![Velero en la ría frente al ferri](velero.jpg) |

| Vigo en vertical | Menú del capitán | Caña y escota a bordo |
| --- | --- | --- |
| ![Mapa y mandos](vigo.jpg) | ![Escuela tras tocar el logo](escuela.jpg) | ![Caña a estribor](gobierno.jpg) |

La pantalla de arranque se capturó con el módulo de entrada retenido. Las costuras y los refuerzos de la mayor se distinguen a contraluz. Falta mejorar el encuentro del espejo de popa con la estela, la sombra de los herrajes y el volumen de los cabos. Las dimensiones del casco son de referencia. El modelo original sigue sin calibrar como J/80.

![Detalle de la mayor](panos.jpg)

| Náutico en tableta | Caña articulada |
| --- | --- |
| ![Vigo y mapa en 1194 por 834](tableta-vigo.jpg) | ![Teca y aparejo de la mayor](tableta-gobierno.jpg) |

## Laterales de la lonja

| Extremo norte | Extremo sur |
| --- | --- |
| ![Portones, escalera y cantonera](lonja-norte.jpg) | ![Reflejos de los dos planos de la fachada](lonja-sur.jpg) |

Se aprecia el cambio de dirección de los reflejos al pasar la esquina. El borde blanco tras el muro del lado norte y la ladera oscura con viviendas aisladas del sur siguen pendientes de corrección. El PNOA orienta sobre las cubiertas, sin acreditar la forma de las fachadas.
