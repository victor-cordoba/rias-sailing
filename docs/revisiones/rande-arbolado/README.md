# Entre las casas de Redondela

[![Bateas, antiguo cargadero y arbolado que intercala claros entre las casas de Cedeira](../../pruebas/bajo-rande/fotos/cedeira-bateas.jpg)](https://commons.wikimedia.org/?curid=105303986)

*Fotografía de [HombreDHojalata](https://commons.wikimedia.org/?curid=105303986), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Cedeira, Redondela, mayo de 2021. Fíjate en los huecos entre las copas, los huertos y la segunda fila de tejados. El cargadero ayuda a situar la vista.*

Desde el vano de Rande se veía una ladera pelada con un corte recto bajo el bosque. En la [ortofoto de la zona](../../../public/geodata/6-2.webp), abajo a la derecha, se distinguen parcelas claras entre grupos de vegetación. En [la foto de Miguel Riopa desde el agua](https://www.audasa.es/wp-content/uploads/MR_PONTRANDE005-e1587739418706.jpg) las copas tapan parte de las plantas bajas y asoman los tejados. El fotógrafo miraba a lo largo del puente. La cámara del juego gira hacia la ensenada para examinar la ladera contigua.

| [Tras corregir los tejados](../rande-tejados/ahora.jpg) | [Con el arbolado de la tesela](ahora.jpg) |
| --- | --- |
| ![Franja sin vegetación entre el bosque y las casas](../rande-tejados/ahora.jpg) | ![Copas que bajan por la izquierda, claros entre las viviendas y árboles junto al talud derecho](ahora.jpg) |

## Qué faltaba

La plantación de [Rande](../../../src/woodlots.ts) deja libre el barrio. A su vez, [el lector de laderas](../../../src/woodland.ts) omitía los árboles de toda la zona de esa plantación. Al retirar los [tejados suspendidos](../rande-tejados/) quedó a la vista el terreno que ambos métodos habían descartado.

En ese hueco hay **714 grupos de copas** de la [tesela 6-2](../../../public/geodata/arboles-6-2.bin). Comparamos el radio completo de cada grupo con las plantas giradas de [las viviendas](../../../public/geodata/casas-6-2.bin), dejando 45 cm para el vuelo de los aleros. La [prueba de geometría](../../../tests/rande-arbolado.test.mjs) calcula los 41 centros que se deben [excluir](../../../src/rande-arbolado.ts). Si se actualiza el vuelo, hay que repetir la prueba y revisar esa lista.

Se recuperan **673 grupos**. Al proyectar el centro de cada uno a seis décimas de su altura, 326 caen dentro del encuadre antes de contar las oclusiones. La distancia desde el borde de las copas al eje de la AP-9 del juego supera los 37 m de reserva.

## Coste y comprobación

| Tesela 6-2, lote de ladera | Antes | Ahora |
| --- | ---: | ---: |
| Grupos con terreno de 8 o 32 m | 5209 | 5882 |
| Triángulos por pasada cercana | 10 418 | 11 764 |
| Grupos con terreno de 64 m | 2605 | 2605 |
| Atributos de las instancias en bytes | 458 392 | 517 616 |
| Llamadas de dibujo de la vista completa en WebGL 2 | 87 | 87 |

El lote reutiliza las [texturas y el plano de dos triángulos](../../../src/trees.ts). Cada grupo añade 16 valores para la matriz, 3 de color y 3 de posición y variedad. Los 59 224 bytes de diferencia corresponden a las matrices y atributos de 32 bits. El consumo total del navegador y de la GPU incluye otras reservas. Se conserva el orden de todos los grupos anteriores y se añaden los de proximidad al final. Se mantienen las mismas descargas y la misma malla del terreno.

Comparación del 1 de enero de 2027 en Chromium por software. Se aisló el cambio sobre la misma copia de `08807557` de `codex/bajo-rande` con la corrección de tejados de `f6d32520`. La [misma cámara](../rande-tejados/vistas.json) se mantiene a 2,68 m sobre el nivel de referencia, con 17° de campo vertical. En las imágenes de WebGL 2 solo cambian píxeles entre las filas 159 y 496, contando desde cero. Se mantienen el perfil del monte, el cielo, las bateas y el agua.

También se revisó la vista con WebGPU por software. Se comprobó el motor activo al arrancar Chromium con SwiftShader y las opciones del [ensayo de estructura](../../../scripts/qa/rande-estructura.mjs). El lote visible tenía 5882 instancias y 517 616 bytes de atributos. La pasada completa registró 752 135 triángulos y 87 llamadas. La diferencia cuadrática media entre ambos JPEG, expresada como raíz en escala de 0 a 1, fue 0,0082. Falta probar el rendimiento en dispositivos reales.

Con Vite en el puerto 5197 y `CHROME_PATH` apuntando a Chromium, repetir en dos carpetas distintas.

```sh
node --test tests/rande-arbolado.test.mjs tests/woodlots.test.mjs
RIA_DEV_PORT=5197 MAPA=rias SIZE=1120x630 CALIDAD=2 PINTADAS=10 \
  node scripts/mapas/vistas.mjs docs/revisiones/rande-tejados/vistas.json \
  tmp/rande-arbolado redondela
```

**Límites.** El [generador](../../../scripts/costa/relieve/arboles.py) combina las alturas de objetos de 2009–2010 con el verde oscuro de la ortofoto de 2023. Cada centro representa varias copas. Alturas, especie y contorno se aproximan para el juego. Sigue faltando sombra al pie de las casas más claras. Cartografía cedida por © Instituto de Estudos do Territorio. Xunta de Galicia. [Fuentes y método](../../../GEODATA.md).
