# Monterreal a ras del mar

Desde Baiona, el muro bajo el Parador se fundía en una banda gris. Al acercarse se veían dos cúpulas ciegas y almenas cuadradas hasta el extremo de la batería. La foto de la terraza muestra un pretil continuo, con losas de remate, una hilera de salientes y una garita de cubierta apuntada. Se han modelado en la misma malla de la fortaleza. La prueba parte de `b26e0f46` en `codex/bajo-rande`. El acabado y las garitas se guardaron en `41645336`.

## De la terraza al mar

| Fotografía de 2014 | Simulador, cámara de estudio |
| --- | --- |
| [![Garita del mirador entre la terraza y la bahía](mirador-real.jpg)](mirador-real.jpg) | [![El mismo extremo visto hacia el este](mirador.jpg)](mirador.jpg) |

[JCNazza, Bayona - panoramio (33)](https://commons.wikimedia.org/?curid=57918651), 4 de julio de 2014, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Miniatura de Wikimedia Commons sin retocar. La cámara se orienta por la línea de la cornisa y el tamaño aparente de la garita. El punto geolocalizado de la foto cae unos 24 m al norte de la muralla. Se ha reconstruido el encuadre desde la terraza. En las dos imágenes de 500 × 750, la punta de la garita cae cerca de (275, 322) en la foto y se proyecta en (277, 324) en 3D. Esta coincidencia verifica el encuadre. Las cotas siguen siendo estimaciones.

| Antes desde el mar | Con la piedra revisada |
| --- | --- |
| [![Paño de granito y cúpula en la versión anterior](antes.jpg)](antes.jpg) | [![Esquina, mirilla y remate de la batería](ahora.jpg)](ahora.jpg) |

En la escena del 21 de junio de 2026 a las 12:30 UTC, con la marea a cero, la toma `garita` mira a 192,8° desde 42,12622° N, 8,84734° O, a 2,67 m de altura, con un campo vertical de 18°. Se repite en `amanecer` el 21 de septiembre a las 06:50 UTC. Las otras cámaras marítimas abarcan el paño del Parador a unos 120 m, la batería a 201 m y la [vista de archivo](../../pruebas/bajo-rande/vistas/#8--baiona) a 581 m del punto de mira.

## Geometría y luz

- El alzado de las dos garitas orientales se estima comparando a los paseantes con la piedra en las fotos [33](https://commons.wikimedia.org/?curid=57918651) y [31](https://commons.wikimedia.org/?curid=57918633) de JCNazza, ambas del 4 de julio de 2014 bajo CC BY 3.0. El cuerpo octogonal mide unos 2 m de ancho y el remate llega a 3,04 m sobre el muro. Las mirillas se hunden 34 cm. La forma, el número de huecos y la separación de las ménsulas son interpretaciones visuales. Quedan pendientes la reja interior y las piezas de artillería visibles desde tierra.
- Revisé en Blender 4.3.2 la malla de Three.js sin texturas, incluida la punta de cada cubierta. El muro conserva sus ejes, cotas y apoyos sobre el relieve. [Ortofoto y alturas](../../../ASSETS.md) de © Instituto de Estudos do Territorio, Xunta de Galicia.
- Las coordenadas de textura ya siguen la dirección de cada paño exterior, también cuando se divide para seguir la pendiente. La piedra y su relieve proceden de [medieval_wall_02](https://polyhaven.com/a/medieval_wall_02), de Rob Tuytel, Poly Haven, CC0. Las juntas se atenúan cuando la cámara se aleja. Bajo la cornisa aparecen regueros y sombra, en la base hay humedad y en el muelle bajo el brillo depende de la marea del juego.
- La muralla pasa de 14 697 a 15 031 triángulos y de 1 410 912 a 1 623 348 bytes de atributos. Se han eliminado las 70 caras sin área. La malla sigue usando las mismas texturas y una sola llamada de dibujo. En una escena de una sola luz direccional, el generador de Three conserva nueve lecturas de textura por fragmento en GLSL y WGSL. El cálculo incorpora `fwidth` y pasa de seis a dieciséis `smoothstep`. El trazado y los 27 775 obstáculos del ensayo de puerto conservan sus respectivas huellas SHA-256.

## Contraste en las mismas cámaras

La primera pasada acercaba las juntas al negro y la piedra a un gris azulado. Se redujo el contraste en las juntas y el agua escurrida, se ajustó el tono del granito y se añadió una pequeña contribución cálida en la cara en sombra, modulada por la luz del cielo. En la vista `baiona`, el gris azulado de la primera pasada daba RGB 112, 123, 125 en el paño bajo el Parador. El ajuste da 131, 120, 111.

Media y desviación de la luminancia en escala 0–255. Las tres regiones quedan dentro del muro, sin almenas, vegetación ni cielo. Se miden con FFmpeg en JPG de 960 × 540 de Chromium con SwiftShader, calidad 2. El simulador dibuja cuatro veces y actualiza el terreno 148 veces antes de la captura. La desviación mide variación local de tono. La semejanza con la piedra hay que juzgarla en las imágenes.

| Cámara y distancia horizontal al punto de mira | Antes · WebGL 2 | Piedra · WebGL 2 | Piedra · WebGPU |
| --- | --- | --- | --- |
| `baiona` · 581 m | 92,67 ± 3,21 | 122,44 ± 9,50 | 122,63 ± 9,46 |
| `bateria` · 201 m | 93,49 ± 6,03 | 117,71 ± 17,88 | 117,82 ± 17,89 |
| `garita` · 77 m | 91,37 ± 8,62 | 116,69 ± 21,83 | 116,76 ± 21,83 |

En `baiona`, la vista completa conserva los 107 dibujos y 73 texturas en WebGL 2. La primera carga en frío de WebGPU mostró solo dos celdas de casas. Al esperar las teselas del caserío se cargaron 56, igual que en WebGL 2. WebGPU también avisó de un dibujo con cero índices durante la preparación. La sonda detectó dos mallas con ese rango, el cuerpo provisional del patrón y la estela proyectada. Ninguna vista registró errores de validación. Falta probar esta escena en Safari y dispositivos Apple.

La cámara de sombras añade 208 025 triángulos y 29 dibujos del Oceanis cuando Three actualiza el mapa. La prueba dibujó la escena dos veces en el mismo fotograma del navegador y una en el siguiente. En `bateria`, con la embarcación quieta, se midieron 99, 70 y 99 dibujos. Para comparar costes hay que dejar pasar un fotograma entre capturas y asegurarse de que se ha cargado la zona.

## Matorral entre el muro y el camino

La segunda pasada corresponde a `a28ac6de`.

| Vista occidental en 2014 | Vista de estudio en el juego |
| --- | --- |
| [![Matorral, camino y garita desde el oeste](ladera-real.jpg)](ladera-real.jpg) | [![Los mismos paños desde la cámara de la ladera](ladera.jpg)](ladera.jpg) |

[JCNazza, Bayona - panoramio (35)](https://commons.wikimedia.org/?curid=57918688), 4 de julio de 2014, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Miniatura de Wikimedia Commons sin retocar. La cámara `ladera` mira a 119,6° desde 42,12659° N, 8,85009° O. Se ajustó el encuadre por la garita. La foto y el simulador discrepan en el relieve del fondo y el color del agua. El dique del puerto aparece a la izquierda en el juego y no se distingue en la foto. Se conserva su trazado, visible en las teselas [2-6](../../../public/geodata/2-6.webp) y [3-6](../../../public/geodata/3-6.webp) de la ortofoto.

| Antes desde el agua | Ahora desde el agua |
| --- | --- |
| [![Talud sin volumen junto a la batería](bateria-antes.jpg)](bateria-antes.jpg) | [![Manchas de vegetación a los pies de la batería](bateria-ahora.jpg)](bateria-ahora.jpg) |

- [El muestreo](../../../scripts/qa/rande-monterreal-mato.mjs) localiza manchas verdes entre los paños y la cinta clara del paseo sobre la [ortofoto de Monterreal](../../../public/geodata/monterreal.webp), PNOA 2023, © Instituto de Estudos do Territorio, Xunta de Galicia. En la primera prueba las copas parecían discos iguales y faltaban matas en la sombra del muro. Se midió también el exceso de verde sobre la media de rojo y azul en sombra, con una zona de 3,75 × 3,75 m por muestra. Se descartaron los centros ya arbolados y los bordes de grava o roca clara. El tono de las hojas y su altura son estimaciones. Las copas reutilizan el atlas de [trees.ts](../../../src/trees.ts), con relieve y recorte alfa. De cerca aún se percibe la repetición de las hojas. Falta el relieve menudo del sendero y de la roca en la orilla.
- Las 336 copas se elevan entre 0,82 y 2,44 m sobre el terreno. Al comprobar 24 puntos alrededor de cada copa con la marea a +1,20 m, la distancia vertical mínima a la lámina de agua fue de 4,96 m. No se desplazaron las rocas, el camino ni el caserío.
- Las mallas instanciadas de carga diferida de Baiona pasan de 25 410 a 26 082 triángulos, dentro del límite de 65 000. Los once lotes se conservan y quedan ocultos al volver a Vigo. En 33 posiciones espaciadas frente al castillo, el volumen de visión de la cámara corta las dos envolventes, la del muro y la del matorral. Es una prueba de selección geométrica sin renderizado. Los 1 036 elementos anteriores del paseo y Monteferro, incluidos los 89 coches del control, coinciden con la prueba inicial.
- La prueba de apoyo descubrió hasta 24,4 cm de aire en el extremo inferior de 150 de las 934 almenas medidas. Ahora cada base penetra en el pretil unos 5 cm como mínimo sin mover el remate. Se trazaron 2 802 rayos, uno en el centro y dos cerca de los extremos de cada almena.
- La comparación de `bateria` se hizo a 960 × 640 en WebGPU desde `41645336`, con la misma cámara, barco, hora y marea. El recuento visible de la batería pasa de 92 a 93 dibujos y mantiene 74 texturas. La caja envolvente de las copas incluye ahora el talud. En la pareja de JPG el cambio se concentra entre las filas 266 y 414. Por encima y por debajo de esa franja ningún canal cambia más de 12 niveles sobre 255.
- En las nuevas vistas de estudio `ladera`, `terraza` y `parapeto`, el punto de vista vuela sobre tierra y el Oceanis permanece en el agua fuera de plano. Se revisaron las tres vistas de 960 × 640 en WebGPU y la vista de archivo en WebGL 2. Las 17 pruebas de la zona y la comprobación de tipos pasan.

## Repetir la prueba

Desde la raíz, con Chromium y FFmpeg disponibles. Conservar los JPG y JSON de cámara de la primera pasada en `b26e0f46` con la opción `MONTERREAL=1` y los guiones de `3b4416ca` en la carpeta indicada por `ANTES`. Los cuatro controles nuevos fallan con la muralla antigua y pasan con la nueva. También pasan las otras once pruebas de la zona.

```sh
salida=$(mktemp -d)
MONTERREAL=1 node scripts/qa/rande-referencias.mjs "$salida/gl" baiona bateria garita parapeto panos amanecer
MONTERREAL=1 WEBGPU=1 node scripts/qa/rande-referencias.mjs "$salida/gpu" baiona bateria garita
MONTERREAL=1 SIZE=500x750 node scripts/qa/rande-referencias.mjs "$salida/vertical" terraza
MONTERREAL=1 WEBGPU=1 SIZE=960x640 PINTADAS=3 node scripts/qa/rande-referencias.mjs "$salida/talud" ladera bateria garita
node scripts/qa/rande-monterreal-mato.mjs --tabla | cmp - src/monterreal-acabado-mato.ts
TALUD=1 node scripts/qa/rande-monterreal-medidas.mjs
node scripts/qa/rande-monterreal-medidas.mjs "$ANTES" "$salida/gl" "$salida/gpu"
node --test tests/monterreal*.test.mjs tests/club-walls.test.mjs tests/baiona-land.test.mjs tests/coast-rocks.test.mjs
```
