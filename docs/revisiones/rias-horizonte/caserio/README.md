# La otra orilla desde Cangas

Al mirar hacia Vigo, el juego levantaba el caserío desde la posición del barco hacia fuera. Durante las primeras 33 actualizaciones del banco de pruebas, todas las casas de la orilla opuesta quedaban en espera. Ahora el primer grupo de edificios de esa franja entra en la cuarta actualización. Los tres turnos iniciales siguen dedicados a las casas más cercanas.

Si la cámara ya estaba detenida cuando llegaban los datos, las casas podían quedarse sin dibujar. La [prueba de la lonja en pausa](pausa/) muestra el efecto y comprueba que la carga se detiene al abrir la carta o los ajustes.

![Un pesquero y un velero delante de la fachada marítima de Vigo, vistos desde Cangas](../../../pruebas/bajo-rande/fotos/vigo-fachadas.jpg)

En [Barco desde Cangas](https://commons.wikimedia.org/?curid=27013260), de Luis Miguel Bugallo Sánchez (Lmbuga), 2013, se distingue la continuidad de las fachadas incluso detrás del pesquero. La [vista desde las piedras del dique](../../../pruebas/bajo-rande/fotos/cangas-vigo.jpg) sitúa la ciudad al otro lado del canal. Son referencias de densidad tomadas desde otros ángulos. Las dos [fotografías](../../../ASSETS.md) se reproducen bajo [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).

![Cinco cortes desde Cangas hacia Vigo, con el eje de la torre y la ladera de la derecha](vigo.png)

**Desde Cangas hacia Vigo** · WebGL 2, rumbo 106,5°, ojo a 2,67 m y campo vertical de 24°. Las filas corresponden a las actualizaciones 4, 16, 24, 60 y 144. El cambio en la primera es pequeño. En la segunda fila, detrás de la torre, ya asoman las manzanas que suben por la ladera. En la cuarta se empiezan a unir ambos frentes.

En el último corte coinciden los píxeles de la franja de 448 × 80. En la escena completa quedan 71 celdas visibles del caserío y 168 086 triángulos en ambas versiones. El resultado de la cámara completa presenta pequeñas diferencias en 593 de sus 443 904 píxeles.

## La dársena y la ladera

| Puerto de Cangas en 2013 | El juego en la actualización 24 |
| --- | --- |
| ![El dique y la baliza roja de Cangas, con Vigo y los montes a la espalda](../../cangas-baliza/dique-real.jpg) | ![Dos grupos de edificios detrás de la baliza y del ferri](norte-24.jpg) |

La foto es una reducción de [Cangas. Galiza-6](https://commons.wikimedia.org/wiki/File:Cangas._Galiza-6.jpg), de Luis Miguel Bugallo Sánchez (Lmbuga), del 12 de junio de 2013, bajo licencia [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). Se tomó desde el norte del puerto, hacia el sursureste. El [encuadre desde la dársena](../../cangas-escalera/#una-segunda-referencia-para-mirar-a-vigo) se ajustó con la baliza y la escalera. La posición del fotógrafo es aproximada. El cielo real estaba cubierto. En el juego se mantuvo el mediodía de verano en ambas versiones.

![Vista desde la dársena en cinco momentos, con la torre roja para situar las fachadas](norte.png)

**Desde el norte del puerto** · WebGPU, rumbo 159,44°, ojo a 4,8 m y campo vertical de 13,69°. La cuarta actualización conserva la misma imagen. En la 16 ya se distinguen dos grupos de fachadas a ambos lados de la baliza. En la 24 aparecen árboles en las dos versiones. Aún faltan la densidad de las construcciones y el tono oscuro del monte que se ven en la foto. En la 144 coinciden los dos JPEG completos, con 74 celdas visibles del caserío y 165 182 triángulos.

Las [capturas](../../../../scripts/qa/rande-poblacion-fotos.mjs) proceden del lienzo del simulador a 816 × 544 píxeles y calidad 2 en Chromium con SwiftShader, sin mandos. Se fija la marea a cero, el viento a 10 nudos y el reloj de escena a 0,25 s. Se empieza a contar una vez disponibles las listas de edificios. Se actualiza el mundo en cada paso y solo se dibujan los cinco cortes. Son imágenes fijas. El arbolado y otros modelos pueden terminar de cargarse en turnos distintos. Las [hojas de contacto](../../../../scripts/qa/rande-poblacion-hoja.mjs) recortan 448 × 80 píxeles desde (368, 216) y 448 × 144 desde (0, 144), sin ampliar ni cambiar el contraste.

## Cómo se reparten los turnos

El [orden de carga](../../../../src/rias-horizonte.ts) interviene solo en los pasos de Vigo a Cangas y de Rande a San Simón. El [caserío](../../../../src/homes.ts) conserva su límite de una malla por actualización. Cada malla reúne los edificios de una celda de 1024 m de lado. Las solicitudes de red, la distancia de dibujo, los tipos de cubierta y la geometría final siguen siendo los mismos.

En los turnos 4, 8, 12 y 16 se puede adelantar una celda de la franja lejana. Debe reunir al menos 24 edificios que se dibujarían a esa distancia. Tres de los cinco puntos de control entre el barco y la celda deben caer en la máscara de agua. Entre las candidatas pesa más un frente ancho y alto, con agua por delante. Se favorece el cambio de dirección para que al virar la mirada haya otro tramo de costa ya construido.

Los dos primeros grupos admiten hasta 384 edificios en origen. El tercero admite 960 y el cuarto 576. En una angostura con pocas candidatas se adelantan menos grupos. Si todavía no ha llegado ninguna lista apta, la siguiente celda cercana aprovecha el hueco. Al separarse más de 1024 m del inicio se vuelve a evaluar el reparto.

## Cuándo aparecen los edificios

Primera actualización que aporta triángulos a la franja lejana. A la derecha, recuento acumulado de triángulos antes → ahora en cada corte de la [prueba de CPU](../../../../scripts/qa/rande-poblacion.mjs).

| Mirada | Primera | 4 | 16 | 24 | 60 | 144, sin cambios |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Náutico → Cangas | 28 → 4 | 0 → 786 | 0 → 4506 | 0 → 4506 | 1608 → 5160 | 7216 |
| Cangas → Vigo | 34 → 4 | 0 → 299 | 0 → 11 407 | 0 → 11 407 | 9768 → 20 876 | 22 215 |
| Cangas, desde el norte | 32 → 8 | 0 → 0 | 0 → 3807 | 0 → 3807 | 3317 → 5976 | 7599 |
| Rande → Redondela | 9 → 4 | 0 → 490 | 721 → 1211 | 5355 → 5845 | 12 214 → 12 214 | 12 356 |

Se cuentan los triángulos activos cuyo centro cae en el ángulo horizontal de la cámara y a más de 1800 m en la dirección de la mirada. Algunos se ocultan detrás de otros edificios, árboles o laderas. Para aislar la carga se usa el relieve del juego con los [edificios de la Xunta](../../../../GEODATA.md#relieve-y-foto-de-la-xunta) en memoria. En este ensayo se dejan libres los solares de los modelos propios del puerto. La escena completa de las capturas sí reserva esos solares. Cartografía cedida por © Instituto de Estudos do Territorio. Xunta de Galicia.

En el cuarto turno una celda próxima espera una actualización más. Desde Cangas quedan 20 942 triángulos del caserío a menos de 1500 m en lugar de 23 922. En el corte 16 se recuperan los 31 669 originales. También coinciden las tres vistas restantes en todos los cortes a partir del 16.

El último grupo se construye en los turnos 87, 81, 87 y 91, en el orden de la tabla, tanto antes como ahora. Coinciden los índices, atributos y recuentos finales de dibujo de las cuatro vistas al comparar la huella SHA-256 de las mallas sin tener en cuenta el orden de llegada. Los informes [antes](antes.json) y [ahora](ahora.json) conservan las cuatro huellas y los datos de cada corte.

## Tiempo de construcción

Milisegundos de CPU en el hilo principal con Node 24.22.3, una pasada de calentamiento y siete repeticiones por vista. Las primeras 24 actualizaciones se suman por repetición y se toma la mediana. El percentil 95 y el máximo corresponden a actualizaciones individuales hasta completar el caserío. La última columna es la media por actualización una vez completo.

| Vista | Primeras 24 | Percentil 95 | Máximo | Estable |
| --- | ---: | ---: | ---: | ---: |
| Náutico → Cangas | 196,29 → 138,02 | 17,64 → 13,38 | 232,64 → 95,54 | 0,077 → 0,060 |
| Cangas → Vigo | 101,16 → 85,18 | 14,42 → 12,00 | 69,18 → 251,06 | 0,073 → 0,070 |
| Cangas, desde el norte | 99,94 → 76,40 | 12,01 → 9,02 | 71,93 → 122,14 | 0,049 → 0,054 |
| Rande → Redondela | 56,48 → 58,71 | 11,25 → 10,89 | 88,04 → 63,41 | 0,095 → 0,058 |

La mediana de arranque sube 2,23 ms en Redondela. En Cangas hay picos puntuales de hasta 251 ms. La prueba se ejecutó en un solo núcleo de una máquina compartida, con listas ya descargadas y sin dibujar. La resolución del contador de CPU deja algunas muestras individuales a cero. El tiempo real transcurrido varía con la carga del equipo y queda en el campo `wall` de cada informe. Estas cifras no permiten estimar los fotogramas por segundo en Safari, iPhone ni iPad.

En otra prueba se cronometró únicamente la elección de celdas. Se prepararon las listas ya ordenadas de los 16 primeros turnos y se repitió el recorrido 64 veces por tanda con un selector nuevo en cada recorrido. La mediana de siete tandas dividida entre 64 da 0,34 ms en el Náutico, 0,18 ms en Cangas, 0,23 ms en la dársena norte y 0,14 ms frente a Redondela. Cada cifra incluye los 16 turnos.

## Repetir la prueba

1 de enero de 2027, rama `codex/bajo-rande`. La referencia es `5a6b5a92`. El cambio se guardó en `43d7c2d0`. La segunda copia utiliza el mismo código, los mismos recursos y solo los dos cambios de carga del caserío. La variable `RANDE_ROOT` permite señalar cada copia por separado. Si se omite, se mide la versión del directorio actual. Las [cuatro cámaras](../../../../scripts/qa/rande-poblacion-vistas.mjs) mantienen el barco 60 m detrás del ojo para que no tape la comparación.

```sh
SERIES=7 node --expose-gc scripts/qa/rande-poblacion.mjs prueba.json
WEBGPU=0 node scripts/qa/rande-poblacion-fotos.mjs capturas-gl cangas-vigo
WEBGPU=1 node scripts/qa/rande-poblacion-fotos.mjs capturas-gpu norte
node --test tests/rias-horizonte.test.mjs tests/homes.test.mjs tests/mundos.test.mjs tests/rande-{arbolado,contacto,tejados}.test.mjs
```

Tras capturar las dos versiones, se puede repetir el montaje con `node scripts/qa/rande-poblacion-hoja.mjs anterior nueva cangas-vigo pareja.png`. Requiere FFmpeg con el filtro `drawtext` y una carpeta por versión. Se puede sustituir `cangas-vigo` por `norte`.

Pasaron TypeScript y 33 pruebas. Los [controles automáticos](../../../../tests/rias-horizonte.test.mjs) cubren el reparto, la máscara de agua, los prismáticos, los límites de zona y el regreso al mismo lugar. En un ensayo adicional con el relieve y las listas de Cadaqués y del puerto de Ibiza, las dos versiones produjeron las mismas mallas en el mismo orden durante 144 actualizaciones. En Cadaqués se construyeron 45 celdas y en Ibiza 29. La prioridad nueva solo se activa con el mapa de Galicia.
