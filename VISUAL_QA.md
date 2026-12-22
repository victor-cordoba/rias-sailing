# Control visual en la ría

## Reproducción

Con Node 24 ejecutar `npm ci` y `npm run check`. Usar el [procedimiento de CI](.github/workflows/mar.yml) para arrancar Vite en 5173 y la compilación en 4173 y lanzar [browser.mjs](scripts/browser.mjs) con Chrome. [Prueba de mar](https://github.com/victor-cordoba/rias-sailing/actions/workflows/mar.yml) guarda PNG durante siete días. Con `[visual]` en el título de la PR se incluyen miniaturas JPEG en el registro privado. Seleccionar una salida en los ajustes reinicia la cámara, el barco y el reloj. Los valores de [navigation.ts](src/navigation.ts) son metros desde 42,244° N y 8,728° O, eje X este y Z sur. La dirección inicial exterior se aproxima al ángulo de la tabla. Para comprobar un encuadre desde cubierta elegir A bordo y arrastrar hasta alinear el elemento. Aún faltan vistas laterales exactamente calibradas.

| Salida | X, Z | Dirección | Comparación |
| --- | --- | --- | --- |
| Vigo · Náutico | 150, −60 | 151° | Grúas, muros, pasarela, edificio de A Laxe y altura del frente urbano |
| Cangas | −4544, −1450 | 352° | Abrigo, pantalanes, casas y pendiente del monte |
| Puente de Rande | 4953, −5000 | 95° | Vano, tirantes, silueta de los pilonos y gálibo aparente |
| Cíes · Rodas | −14016, 2368 | 280° | Cordón de arena, vegetación, color del agua y separación de los promontorios |
| San Simón | 7296, −6912 | 218° | Puente desde el interior y continuidad de las dos orillas |
| Boca de la ría | −5850, 1080 | 262° | Silueta lejana de Cíes y deslumbramiento del sol |

La suite cambia además Rande a bruma, Rodas a mediodía y la boca a puesta de sol. [Las horas](src/atmosphere.ts) se fijan en UTC. Son estudios de iluminación, sin observación meteorológica. Comparar contornos antes que colores. Registrar navegador, backend, hora, posición y limitaciones. Validar también la carta y la vista aérea, controles con dos dedos, pausa, cambio de cámara y reinicio en la escuela.

## Comparación histórica

[Capturas del primer relieve](https://github.com/victor-cordoba/rias-sailing/actions/runs/50854974237) y [revisión c5c095c con datos de Work](https://github.com/victor-cordoba/rias-sailing/actions/runs/50857553709). WebGL 2 con SwiftShader, Chrome de Linux. Comprobaciones en 390 × 844, 1194 × 834, 1440 × 900 y dist en 874 × 402. Miniaturas de la segunda revisión, anteriores a la nueva iluminación. Obra derivada de PNOA Máxima Actualidad, MDT05 y MDT25, servicios IGN consultados el 22-12-2026 según el manifiesto de Work. CC BY 4.0 scne.es · IGN y Xunta de Galicia. [Licencia](https://creativecommons.org/licenses/by/4.0/).

| Zona | Imagen real del juego | Referencia consultada y diferencias |
| --- | --- | --- |
| Vigo | ![Puerto](docs/img/pr2-vigo.jpg) | [A Laxe desde tierra](https://commons.wikimedia.org/?curid=186230568). Acristalamiento horizontal y pasarela. Se recolocaron instalaciones y grúas de Guixar con la ortofoto. Las fachadas se repiten, falta una toma comparable desde el mar. |
| Cangas | ![Cangas](docs/img/pr2-zona-1.jpg) | [Ferry y dique](https://commons.wikimedia.org/?curid=19257617). En la foto se distinguen el escollado, el barco blanco y azul oscuro y la bruma de fondo. La ladera del juego muestra textura estirada y faltan cantos en el dique. |
| Rande | ![Puente](docs/img/pr2-zona-2.jpg) | [Pilonos y bosque](https://commons.wikimedia.org/?curid=156108808). Corregido el eje con PNOA. Faltan detalle en los pórticos claros, vegetación y viviendas de ladera. Revisar el encuentro del tablero con tierra. |
| Rodas | ![Rodas](docs/img/pr2-zona-3.jpg) | [Arenal y cabos](https://commons.wikimedia.org/?curid=48695675). Se desplazó la salida a agua libre. Faltan arco de arena, arbolado y transparencia sobre fondos claros. El brillo anterior domina el encuadre. |

Las fotografías externas solo sirven como referencia visual. Anotar licencia y atribución individual antes de redistribuir cualquier imagen. En la salida de la boca la silueta fue casi invisible. Revisar precisión de profundidad y luz a distancia. Repetir después de cada corrección.

## Pendientes de aceptación

- Probar en Safari físico, WebGPU y WebGL 2. Medir tiempo de fotograma, estabilidad, memoria y carga fría y caliente. Objetivos de 30 FPS sostenidos en móvil y 60 FPS en equipos compatibles.
- Completar una travesía con mandos y contacto del casco en vez de inferir navegabilidad de una imagen. Contrastar con navegantes de la ría y fotografías con geolocalización, altura y focal conocidas.
- Un mismo punto de partida y luz son reproducibles, pero el instante del fotograma capturado depende todavía de la velocidad de renderizado.

## 0.2.0 · Prueba de mar del 21 de diciembre

[Resultado 429a81b](https://github.com/victor-cordoba/rias-sailing/actions/runs/50859520163) · 30 pruebas del juego y seis del importador correctas. Se generaron 23 capturas en las cuatro resoluciones. Chrome WebGL 2 por software. Mismos créditos de PNOA, MDT y licencia que las capturas anteriores.

| Rande con bruma | Rodas al mediodía |
| --- | --- |
| ![Rande](docs/img/020-luz-2.jpg) | ![Rodas](docs/img/020-luz-3.jpg) |
| **Islas al atardecer** | **Ortofoto de la carta** |
| ![Siluetas](docs/img/020-luz-5.jpg) | ![Carta](docs/img/020-ortofoto.jpg) |

Se distingue el perfil de Cíes con la puesta de sol después de ajustar la cámara exterior. Al cambiar de salida el primer fotograma aún muestra cambios de detalle. En Cangas se estira la ortofoto. La espuma del velero se corta en ángulo. El color de Rodas es una decisión artística. En comparación con la fotografía faltan árboles y textura de arena. La revisión 0.2.1 debe repetir con prismáticos, dar tiempo al cambio de teselas y comprobar la legibilidad de la demora.

## Pruebas de la tarjeta y los mandos

Se revisaron en Chrome las [referencias de 1280 y 390 px](https://github.com/victor-cordoba/rias-sailing/actions/runs/50861968806) y sus [variantes interactivas](https://github.com/victor-cordoba/rias-sailing/actions/runs/50862138499). En el juego comparar el marcador con la carta, la transición hacia el pie, el contraste a contraluz y el destino elegido. Probar la demora y la estimación al acercarse y alejarse.

En `scripts/browser.mjs`, comprobar que ambos mandos reciben punteros independientes, que la escota no salta al agarrarla, conserva la apertura al soltarla y que la caña vuelve al centro. Verificar que los nuevos mandos no tapan la carta ni las salidas. Repetir en Safari físico. Observar la caña a cada banda y la botavara durante una virada.

[Estudio de pantalla con DPR 2](https://github.com/victor-cordoba/rias-sailing/actions/runs/50863885249) de dedd5d0. 402 × 874, 375 × 667, 874 × 402, 1024 × 1366 y 1366 × 1024. El panel de carta abierta cubre deliberadamente la cabecera. Sin solapes entre los controles medidos durante el gobierno. En la tarjeta pequeña, el texto largo del puente chocaba con la distancia. Se acortó a Rande y se reservó un área para las cifras. La vista de popa no dejaba ver la caña a los pies del timonel. Añadida una cámara específica con un gesto sobre la pieza 3D. La conversión de la posición del dedo se hace en el plano local del mango y sigue la escora.

## 0.4.0 · Desde San Simón

Contrastar las capturas de [la PR #5](https://github.com/victor-cordoba/rias-sailing/pull/5) con [las fotografías en Commons](https://github.com/victor-cordoba/rias-sailing/actions/runs/50854343801) y los recortes de [GEODATA](GEODATA.md). En 0.3.0 la tarjeta tapaba el club en tableta y este quedaba fuera del campo visual en vertical. Se giró la cámara sin mover el casco. Cangas tenía un dique recto en mitad del agua. La foto 19257617 muestra dos barandillas claras, farolas finas y escollera oscura. Se modelaron las dos alineaciones y se abrió la boca norte. Frente a 156108808 faltaba el arco de los pórticos. La foto histórica 52986598 muestra una celosía en el intradós. Se añadieron travesaños, portales claros y sombreado aproximado, conservando las plataformas de la ampliación.

Los grupos de Actions son **mandos**, **tableta** y **travesia**. Los dos primeros prueban el juego interactivo con [browser.mjs](scripts/browser.mjs). El tercero ejecuta [voyage.mjs](scripts/voyage.mjs) contra Vite. Se gobierna una sola embarcación con el mismo piloto, paso a paso, con 12 kn del 345°. Se renderiza en una sola escena a mediodía, con un máximo de 150 s simulados entre muestras y vistas específicas en el puente. El registro imprime la tesela del barco, las resoluciones de Rande y Vigo, la posición del ferry y los encuadres guardados a 960 × 540. Las distancias entre muestras no permiten detectar todos los saltos de un solo fotograma ni evaluar FPS. Falta la travesía con una persona al timón, la vuelta y la comparación en hardware Apple.

## 0.4.1 · Laderas y llegada a Rodas

En [las vistas anteriores](https://github.com/victor-cordoba/rias-sailing/actions/runs/50878384315) con prismáticos en Cíes se distinguen líneas de troncos con copas esféricas. En la foto 48695675 se ven manchas densas, huecos irregulares y árboles bajos en el borde de la playa. En 52986598 se ve la vegetación continua de las márgenes del puente. Contrastar las nuevas capturas de llegada, aproximación, salida y lente-3 con esos encuadres. Vigilar textura recortada, contacto con la arena y el salto de detalle a 4,6 km del centro de la tesela. La prueba de viaje cuenta las instancias activas en las dos zonas y su desactivación en Vigo. Queda medir el coste en Safari real y suavizar los cambios de vegetación lejana.

[Comparación de la versión publicada con el primer ensayo de vegetación](docs/revisiones/0.4.0/). En c67055a había 33 754 grupos activos en el vano y una ladera de color demasiado uniforme. Se redujo la densidad en tierra firme y se introdujo variación espacial en altura y color. El contador de rendimiento ahora se reinicia antes de cada renderizado para no sumar muestras entre ciclos de animación. Revisar el nuevo encuadre **bateas** a 1070 m del centro de Rande antes de la aproximación. Se amplían a ocho las vistas del paseo.

## Vigo ⇄ Cangas · 0.5.0

[Primera prueba del relieve](https://github.com/victor-cordoba/rias-sailing/actions/runs/50888934284) y [resultados de integración](https://github.com/victor-cordoba/rias-sailing/pull/7). En 1194 × 834 el Náutico queda tras el mástil en vez de en el margen, y la salida de Cangas encuadra el dique a menor distancia. En 390 × 844 el club queda detrás de un duque de alba. Usar los prismáticos para comprobarlo en movimiento. La franja de agua ante las casas seguía demasiado luminosa. Se incorporó una aproximación angular al reflejo que se desactiva en Ahorro.

Comparar con las huellas PNOA de ambos puertos y con [A Laxe](https://commons.wikimedia.org/?curid=186230568) para el volumen acristalado y la pasarela. La toma es terrestre. [La escollera de Cangas](https://commons.wikimedia.org/?curid=19257617) muestra más variación en el perfil y la piedra que el modelo. Faltan fotografías calibradas desde el agua, detalle de fachadas y contraste de cotas.

El trabajo puertos ejecuta [crossing.mjs](scripts/crossing.mjs) sobre dist con pantalla táctil horizontal. Comprobar selección de referencias, liberación de la mirada, carta, escala y retorno sin reinicio. Revisar también la legibilidad del selector en vertical, los mandos de caña y mayor y la travesía larga. Las imágenes de Chrome no certifican Safari ni GPU física.

## Estrecho y carta compacta · 0.5.1

[Antes de la revisión](docs/revisiones/0.5.0/) y [PR #8](https://github.com/victor-cordoba/rias-sailing/pull/8). La captura de aproximación del [paseo](https://github.com/victor-cordoba/rias-sailing/actions/runs/50890485317) muestra unas laderas muy claras y una casa aislada en la punta. En [la foto 52986598](https://commons.wikimedia.org/?curid=52986598) destacan piedras, arbolado y claros. [La vista 156108808](https://commons.wikimedia.org/?curid=156108808) ayuda a distinguir tonos y forma de las cubiertas. Los encuadres son distintos. Para ubicar los núcleos y el pantalán se utilizó el recorte PNOA, sin deducir alturas de las fotos.

Repetir las vistas zona-2, lente-2, aproximacion, bateas y salida. Revisar las nuevas referencias de prismáticos domaio y pantalan. Comparar mar-puertos-carta con [esta imagen](docs/revisiones/0.5.0/carta.jpg). En 736 × 414 los dos nombres del interior se superponían. Deben separarse u ocultarse si no caben.

La [primera vista con el nuevo recorte](https://github.com/victor-cordoba/rias-sailing/actions/runs/50892595640) recuperó roca y vegetación baja junto al apoyo norte. En el perfil del eje se detectó la intersección de la rasante antigua con la ladera. Comprobar de nuevo los accesos curvos y el tráfico desde la salida y desde el interior. La luz proyectada sobre el agua sigue siendo una aproximación. [Método de contraste](GEODATA.md).

## Cíes · 0.5.2

Comparar las vistas 3 y 4 de la [ortofoto](https://github.com/victor-cordoba/rias-sailing/actions/runs/50895656452), [Rodas desde el agua](https://commons.wikimedia.org/?curid=48695675) y la [vista anterior](https://github.com/victor-cordoba/rias-sailing/actions/runs/50893545850). Desde la boca, comprobar con los prismáticos los perfiles de norte a sur, la separación de San Martiño y la continuidad de las laderas. Desde Rodas revisar el arco pálido, la línea mojada y el verde azulado hacia el este. Confirmar el paso de 8 m en la llegada del paseo. Comparar en tableta y revisar que funcionen la caña y la escota simultáneas. Sigue pendiente cotejar el lago, los faros, la textura forestal, el aspecto de la arena y los fondos.

## Rodas y cara atlántica · 0.5.3

- [Versión de comparación 0.5.2](https://github.com/victor-cordoba/rias-sailing/actions/runs/50896231234). Desde X −14016, Z 2368 a 278°, el promontorio del fondo era una mancha gris detrás del Lago dos Nenos. En la [galería](docs/revisiones/0.5.3/) de la [primera revisión](https://github.com/victor-cordoba/rias-sailing/actions/runs/50899875706), la llegada del paseo con luz de mediodía muestra una banda de arena clara y roca entre manchas de vegetación. El dibujo pasó de unos 345 mil a 372 mil triángulos y de 145 a 147 llamadas en esa muestra. Comprobar de nuevo tras el cambio de cielo. No equivalen a FPS.
- Comparar [foto de las islas](docs/img/rodas.webp) y [puesta de sol](docs/img/solpor.webp) con la duna, la entrada del lago y el horizonte. Los encuadres y la fecha de las fotos no son idénticos a los del juego. Contrastar contra PNOA con la [rejilla de la nueva tesela](GEODATA.md). La textura de color se carga al acercarse.
- Con los prismáticos en Rodas, mirar Peirao de Rodas a unos 345° y Faro de Cíes a unos 235°. La loma se eleva unos 22 m por encima de la línea al faro. Se espera el aviso **Tras el relieve**. En **Atlántico · Faro de Cíes** mirar el mismo hito a unos 57°. La torre debe verse por encima de los acantilados.
- En móvil, seleccionar Náutico de Vigo y abrir Carta desde los prismáticos. En tableta repetir con Illa do Faro desde la boca. El rombo y la línea ámbar son una visual. Al elegir Cangas como destino se conserva la marca y el piloto. Cerrar y volver a abrir. Borrar la marca debe recuperar los datos de la visual.
- En el atardecer se esperan estratos de nube con bordes cálidos. En la salida al mediodía comprobar que la espuma pierde opacidad al llegar al borde y no se arrastra al reiniciar. Cielo precalculado y espuma ilustrativa, pendientes nubes volumétricas y estela hidrodinámica.

Resultados del último SHA y comparación de producción en [PR #10](https://github.com/victor-cordoba/rias-sailing/pull/10).

## Revisión 0.5.3 y continuación por el Freu

[Capturas de la versión integrada](docs/revisiones/0.5.3/README.md) · [Ensayo](https://github.com/victor-cordoba/rias-sailing/actions/runs/50901618565). En tableta se ve la torre desde el oeste, a unos 58°. Desde el este se ve la ladera arbolada y el aviso a 235°. El color del cielo de poniente conserva la separación entre las tres siluetas. Todavía falta textura a la roca de la vertiente occidental. Se distingue el peirao de Rodas a 345°. En 390 × 844 la carta conserva los controles de caña y escota y muestra la demora al Náutico, 149°. Los mandos en pantalla, la escala de Cangas y la llegada a Vigo se comprobaron en Chrome con WebGL 2 por software. Faltan dispositivos Apple reales.

### Repetir en 0.5.4

- En 874 × 402 iniciar **Paseo · Rodas → Faro de Cíes**. Pausar y ampliar la carta. La ruta debe apuntar a Sur de Rodas y tomar la caña debe desactivar el piloto sin mover el barco.
- En el paseo largo desde San Simón, esperar a que el piloto se detenga en Rodas. Pulsar **Viento y ajustes → Continuar al faro sin reiniciar** y contrastar la derrota antes y después. El reloj debe continuar. La salida para un reinicio posterior pasa a Rodas. En Chrome, el ensayo de travesía recorre los dos tramos con muestras visuales y el mismo estado del barco. Verificar también la transición mediante la interfaz en Safari.
- En 1194 × 834 elegir **San Martiño · Praia**, abrir los prismáticos y elegir **Praia de San Martiño**. Revisar la curvatura y el contacto entre vegetación y arena. Comparar con el recorte sur de PNOA. Al atravesar el Freu mirar el granito y las crestas bajo el faro, luego la vista hacia el este. Los rompientes y el color del fondo son interpretaciones. Faltan fotografías laterales con igual demora y altura de cámara.

Resultados y capturas de la nueva pasada en [PR #11](https://github.com/victor-cordoba/rias-sailing/pull/11).

### Corrección de la geometría del Freu

En [455ea2c](https://github.com/victor-cordoba/rias-sailing/actions/runs/50903879810) la simulación llegó al Atlántico tras 530 080 pasos, 15,213 M. En la muestra de los cantiles, X −15475, Z 3909, mirada 018°, las piedras se repetían en hileras paralelas. La foto de [Rodas desde el norte](docs/img/rodas.webp) muestra granito expuesto en grupos y franjas de olas de distinto ancho. El ángulo de la foto es distinto. En la segunda pasada comparar el mismo punto con el reparto nuevo, la sombra de las vaguadas y la espuma rota. A la llegada al Atlántico, rumbo 276°, mirada 057°, comparar los 1177 mil triángulos de la primera captura con los del nuevo descarte de detalle lejano. Son muestras de carga de dibujo, sin medida de FPS.

Además del muestreo físico de Vite, el ensayo en dist opera la interfaz táctil a 736 × 414 con búfer de dibujo reducido, usa el botón de ritmo hasta ×128 y debe pasar la pausa de Rodas, la llegada al faro, la carta, el reinicio en Rodas y la toma de caña.

## 0.5.5 · Dique do Lago y ortofoto local

1. En tableta abrir Lago dos Nenos · Oeste. Comparar la silueta con [la foto desde el norte](docs/img/rodas.webp) y la posición con el [recorte IGN](GEODATA.md). La cámara del juego está más baja y al oeste. El tramo de piedra debe cruzar la zona baja entre las dos laderas. Revisar el dique en los prismáticos a unos 107°.
2. En pausa con la misma referencia, abrir Carta y Ortofoto. Juntar dos dedos para alejar un nivel, separar para recuperar la escala. Mirar si permanecen la visual y el destino. La prueba de tableta registra las peticiones a geodata y el cambio de escala de la carta.
3. Revisar el mar de fondo en las salidas de la cara oeste y el abrigo de San Martiño y Rodas. Los ensayos numéricos controlan la exposición y que el modelo interior en Vigo se conserve. Revisar balance y cabeceo en movimiento en dispositivos reales.

[Comparación anterior del Freu](docs/revisiones/0.5.4/README.md) · [Nueva verificación y publicación](https://github.com/victor-cordoba/rias-sailing/pull/12).

## 0.5.6 · Cantil y regreso por el Freu

- Comparar `dique-lago`, `zona-9` y `cantil-lago` con [Rodas](docs/img/rodas.webp) y el recorte PNOA de Rodas. La foto mira desde altura. Desde el mar se comprueban espuma exterior, escalón de roca y pendiente en la visual de 074°. En la anterior vista al dique faltaban las rompientes en toda la base del relieve.
- Desde San Simón registrar Rodas, el paso por el Freu hacia el Atlántico y la vuelta hasta `abrigo`. En dist táctil a 736 × 414 comprobar el aviso de viento, `vuelta` y `derrota-completa`. La velocidad acelerada debe detenerse en cada llegada. Reiniciar el regreso y recuperar la caña. Resultados e imágenes en la [PR #13](https://github.com/victor-cordoba/rias-sailing/pull/13).
- No extrapolar rendimiento de SwiftShader a Safari. Falta contrastar textura, escala de las olas y perfil del cantil desde una embarcación real.

## 0.5.7 · Nosa Señora y Carracido

Contrastar `zona-10`, `nosa`, `peirao-carracido` y `carta-carracido` con el recorte PNOA `faro` y la [tesela 1-4](public/geodata/1-4.webp). Seguir el borde de arena, los cambios de color a ambos lados y el eje del muelle. Revisar en el regreso por el Freu la muestra `carracido` y la alineación de la cabeza con la referencia de prismáticos. Falta una foto lateral desde el mar que permita validar el alzado, la textura y las alturas.

## 0.6.0 · Nivel de agua

Comparar `rodas-base` y `rodas-alta` con la misma hora, pausa y referencia de la playa. La arena debe reducirse y la espuma desplazarse hacia tierra. Mirar la línea de costa de la [referencia fotográfica](docs/img/rodas.webp) sin deducir su nivel en metros. Revisar `rodas-inundacion` y `marea-movil` en la carta y confirmar que no se tapa el aviso. Volver al nivel inicial y comprobar posición y pausa. En el Náutico, contrastar los barcos amarrados con el muelle. Pendiente trabajar con fotografías fechadas y niveles medidos.

## 0.6.1 · Frente marítimo

Comparar las vistas de 0.6.0 y 0.6.1 de la estación y el club desde la salida original. Buscar la línea del cantil donde antes había una franja de textura estirada. En `rotulo` comprobar lectura de VIGO y galería. Revisar `amarres`, `marina` y `marina-alta`. El mástil sigue al casco cuando sube la marea y los muelles fijos mantienen su nivel. Contrastar el eje de la estación y la posición de los grupos de amarres con [PNOA 5-3](public/geodata/5-3.webp) y las fachadas y arbolado con la [vista de A Laxe](https://commons.wikimedia.org/?curid=186230568), tomada desde tierra. Falta una fotografía de referencia desde cada nueva salida y medir el coste de las instancias en Safari.

## 0.6.2 · Bocana del Náutico

[Antes](docs/revisiones/0.6.1/README.md) · repetir `zona-11`, `amarres`, `marina`, `marina-alta`, `rotulo`, `zona-12`, `vigo` y `estacion`. Comparar el hueco de agua entre los diques con [PNOA](https://github.com/victor-cordoba/rias-sailing/actions/runs/50856629867), la cabeza interior con `bocana` y el rótulo con el trazado anterior. Contrastar las puertas y el ritmo del vidrio con la [referencia urbana de A Laxe](https://commons.wikimedia.org/?curid=186230568). Faltan referencias de alzado desde el mar.

## 0.6.3 · Paseo y estación

[Comparativa inicial](docs/revisiones/0.6.2/README.md). Desde Marina repetir `zona-11`, `paseo` a unos 198° y `amarres`. Comprobar continuidad del cantil junto al dique interior y el agua libre en la carta. Comparar la alineación con PNOA y la cadencia de mobiliario y árboles con la [panorámica terrestre de A Laxe](https://commons.wikimedia.org/?curid=186230568). En `rotulo` buscar aristas abiertas en G y O. Verificar que cambiar entre referencias con demoras parecidas mueve realmente la cámara. Pendiente cotejo a nivel del agua.

## 0.7.0 · Desde Vigo hacia Rande

[Antes](docs/revisiones/0.6.3/README.md). Desde la salida Puente de Rande, comparar `pilono-norte` y `pilono-sur` a 3× y `zona-2` a 1×. El [encuadre de referencia](https://commons.wikimedia.org/?curid=156108808) es oblicuo y terrestre. Buscar el arco blanco, los soportes grises y dos planos de cable. Revisar sombra y reflejos en `aproximacion`, cielo bajo el tablero en `cruce` y el contacto del muelle industrial con el agua en `domaio` frente a PNOA. Comparar la entrada al vano `desde-vigo` y la carta al llegar a San Simón `escala-simon`. La prueba táctil se ejecuta en Chromium. Quedan pendientes una foto desde la misma derrota y pruebas de Safari físico.

Repetir también `paseo` y `laxe`. La referencia urbana de A Laxe muestra luz entre las ramas y huecos entre árboles. Verificar los bordes de los nuevos recortes de copa y la legibilidad de las barandillas a la misma distancia.

## 0.7.1 · Cíes, maniobra y mar de viento

Comparar con [0.7.0](docs/revisiones/0.7.0/README.md). Repetir el paso por Rande, la llegada a Vigo y la entrada en Rodas. Contrastar ondulación y contraste con las fotos de [Rodas](https://commons.wikimedia.org/?curid=48695675) y [Cangas](https://commons.wikimedia.org/?curid=19257617). Son otras condiciones y posiciones. En `boyas-rodas` y `boyas-carta` buscar la referencia amarilla al oeste y el balizamiento paralelo al arenal.

En la pausa tras regresar del faro, comparar `rodas-ahorro` con `rodas-vela` sin adelantar la física, a 101° de giro de cámara y −8° de inclinación respecto al encuadre exterior. Mirar la forma de las crestas, el sombreado junto al casco y las discontinuidades en el reflejo. En `panos` revisar uniones del grátil, torsión, costuras y bandas de calado desde la bañera. Verificar la carga de la escota y que la prueba de caña sigue respondiendo. El número de dibujos de la escena no mide la velocidad en Safari.

## 0.7.2 · Escollera de Cangas

En el paseo a Cangas, esperar la escala y comparar `dique`, `morro` y `lonja` en 736 × 414. En [la vista real](https://commons.wikimedia.org/?curid=19257617) se ven rocas hasta el agua y una barandilla clara continua. La posición y el día no son idénticos. Verificar que el selector no tape la base del dique ni los controles. Abrir la carta después de cerrar los prismáticos. Repetir `abrigo`, `rodas-ahorro` y `rodas-vela` frente a [0.7.1](docs/revisiones/0.7.1/README.md) y comprobar a contraluz que los brillos no se cortan con el cambio de malla.

[Primera inspección del dique y del patrón del agua](docs/revisiones/0.7.2/README.md). Para repetir el contraste tras la corrección comparar `vigo` y `rodas-vela` de la suite de travesía con los mismos encuadres de la primera revisión. Buscar filas repetidas en el agua, bandas coincidentes con la rejilla y pérdida de contraste en el reflejo del barco.

## 0.7.3 · Lonja de Cangas

En la pausa de Cangas seleccionar la lonja en los prismáticos, a unos 261°. Comparar con [la revisión anterior](docs/revisiones/0.7.2/README.md). Comprobar la banda de humedad del muelle, las sombras bajo los aleros, las defensas y el pie de la nave. La ortofoto permite comparar orientación y superficie de las cubiertas. Falta comprobar el alzado de la fachada contra una vista desde el mar.

### Cantil occidental del Lago

Abrir **Cantil · Oeste do Lago**, pausar y elegir **Prismáticos → Cantil do Lago**. La posición inicial es (−15090, 2420) y el objetivo a 3× está al 074°. La panorámica de [Rodas](docs/img/rodas.webp) mira desde el norte y desde mayor altura. Se distinguen fracturas oblicuas, pie oscuro lavado y manto vegetal sobre las repisas. La vista [anterior a 074°](docs/revisiones/0.6.0/cantil.jpg) mostraba matas redondas también sobre las pendientes más fuertes. Revisar grietas, alineación del granito y repetición del material. Falta una foto desde el agua con el mismo ángulo.

En la suite `islas`, comparar `zona-9`, `cantil-lago` y `cantil-alta` en tableta 1194 × 834 (desarrollo), móvil apaisado 874 × 402 y escritorio 1440 × 900 (dist). Las dos últimas vistas requieren la ortofoto 1-4 aplicada y la referencia 19 dibujada, primero a 0 y luego a +1,2 m de nivel simulado. Comprobar el borde húmedo y la espuma en cada captura. El ojo del patrón también sube con el agua. No atribuir la diferencia completa de píxeles a la inundación.

[Primera comparación de lonja y cantil](docs/revisiones/0.7.3/README.md). En la revisión posterior, comprobar la ausencia de líneas cruzadas periódicas a 074° y la transición a la pared del faro a 058°. En la vista del cantil, el contador de triángulos y llamadas se registra al final de cada render. El ensayo de Chrome comprueba valores positivos sin imponer una tasa de fotogramas.

### Oclusión y rompiente atlántica

En `travesia`, [voyage.mjs](scripts/voyage.mjs) renderiza dos veces la misma vista en WebGL 2 a 960 × 540 y compara los canales RGB en memoria, antes de comprimir. Apunta desde Cantil al propio cantil a 0 y +1,2 m y al dique a 0 m. Repite el dique desde Lago dos Nenos. El contraste del canal rojo debe superar 50 en cada vista y la reducción de triángulos es obligatoria en las dos de Cantil do Lago. Las capturas de las tres pantallas se revisan aparte.

Comparar con las [miniaturas anteriores](docs/revisiones/0.7.3/README.md). Revisar continuidad entre lajas y textura a 074°, cambios de escala a 058° y la espuma desde el exterior en `mar-paseo-cantiles`. El agua pulverizada solo aparece tras las crestas suficientemente expuestas. Las capturas de una pausa pueden mostrar fases distintas del mar entre ejecuciones.

En `paisaje-vigo` y `paisaje-cantil` verificar que la vista limpia mantiene el crédito cartográfico y el botón **Mandos**. En vertical y apaisado, salir con un toque. En escritorio, usar Escape y comprobar que los prismáticos conservan la referencia. La tecla de trimado no debe modificar la escota mientras los mandos estén ocultos. Probar el arrastre para soltar una referencia por separado.

### Luz de la lonja de Cangas

En la escala de `puertos`, mirar la nave a 261° en dist, 736 × 414. Revisar `lonja-tarde`, `lonja-ahorro`, `lonja-alta` y `lonja-mediodia`. En las cuatro tomas se ocultan los mandos. El barco sigue a la espera, con la misma demora y ritmo ×128. Revisar la sombra de la nave a poniente y el contacto con la sillería, en especial el borde derecho y las crestas más iluminadas.

[El ensayo](scripts/crossing.mjs) lee los píxeles del PNG original de X 128 a 607 e Y 265 a 320. Registra la media de los niveles sRGB ponderados y cuántos superan o igualan 215 sobre 255. Se trata de un indicador visual, sin calibración fotométrica. Ahorro también omite el perfil lejano y el reflejo de paños. La comparación entre calidades no aísla el coste ni la contribución de un solo efecto.

Al mirar oblicuamente por las esquinas de la lonja, comprobar que la imagen de los cierres no se prolonga bajo el piso. Ejemplo en el marco local del modelo con origen del rayo U 58, V 75, Y 0. Por cada metro hacia tierra, V disminuye 1,3 m e Y aumenta 0,02 m. Pasa junto al frontal a V 68,5 m, fuera del cantil. Alcanza la fachada en V 35,35 m a solo 0,61 m de alto, por lo que la contribución de esa fachada debe ser cero.

### Dos esquinas de la lonja y accesos desde el iPad

En [voyage.mjs](scripts/voyage.mjs) las vistas `lonja-norte`, `lonja-sur` y `lonja-sur-ahorro` se dibujan al acabar la travesía en el mismo lienzo de 960 × 540. Posiciones en el marco de la lonja U = 134 m, V = −128 o +128 m. Objetivo U = 35 m, V = −49 o +49 m, Y = 6,4 m. La prueba exige contacto libre antes de dibujar. El casco de prueba se usa para orientar la cámara y no representa una llegada simulada desde las islas. Comprobar que los cierres laterales y el muro se reflejen solo en el lado visible. En `puertos` registrar también el máximo de brillo y el número de píxeles con algún canal a 255. Conservar el destello de tarde.

En `mandos` y `tableta`, abrir `/?vista=lonja` en dist. Esperar la imagen 4-3 y la referencia 6. Comparar `lonja-vista` y `lonja-alcance` en 874 × 402, 1194 × 834 y 1440 × 900. Desde la salida de Cangas la distancia a la lonja debe ser 0,13 M. Tocar **Mandos**, elegir **Mirada libre**, cerrar **Prismáticos** y pulsar **Seguir**. En la escala asistida de Cangas, revisar el orden del primer grupo, dique, lonja, morro y Rodeira. La distancia al objetivo es horizontal, desde el centro del barco. No implica una ruta sin obstáculos.

### Arranque y primer plano del velero

Contrastar `arranque` de dist con la vista de Vigo. El título y el mensaje «Descargando fardos…» se retiran al iniciar la escena. La prueba bloquea temporalmente el módulo de entrada, espera el icono y la hoja de estilos, y captura el fotograma mediante CDP. El logo en partida abre la escuela. Verificar la lectura del viento y el acceso único a la carta desde la tarjeta de ubicación. Revisar `barco` en Paisaje, el espejo de popa, los candeleros y la sombra de la caña en `cana` y `gobierno`. Contrastar los paños de Rodas en Ahorro y Equilibrada. Ninguna de estas pruebas mide la polar ni sustituye un iPhone real.

[Capturas revisadas de 160e4d4](docs/revisiones/0.7.3/README.md#puesto-de-gobierno-y-velero). En 390 × 844 se distinguen el viento, el acceso a la escuela y la caña. En 874 × 402 la tarjeta de Cangas y los prismáticos no cubren el selector de referencias. En 1440 × 900 se ve la cubierta y el ferri por la aleta. La prueba de arranque ya alcanza la vuelta a los mandos. Queda validar la interacción y las áreas seguras en Safari físico.

### 0.8.0 · Flota y rosa de viento

Repetir `node scripts/fleet.mjs` en dist. Comparar las capturas de 390 × 844, 874 × 402, 1194 × 834 y 1440 × 900. La fila de iconos debe tener un eje común y áreas de 44 × 44. La vista cercana al girar en pausa mantiene rumbo, velocidad y dirección meteorológica. La aguja apunta hacia el destino del flujo según la nueva vista. El viento inicial del 015° apunta al 195°. Probar 000°, 359° y calma. Revisar zona de salida y mapa desde el primer toque, rutas plegadas, pestañas, prismáticos, velero en la vista a bordo y cubierta en el exterior. Contrastar [Glass Tabs y Ubicación y trayecto](https://victorcordoba.com/inspiracion/#widget-mapa) con las tomas Salida y Paseos. El giro horario de rueda en pantalla y a bordo da una orden de estribor. Comprobar su centrado al soltar, el cambio a caña y la recuperación del ILCA al salir de la escuela. Repetir en Safari físico. El perfil Alta no acredita por sí solo el fotorrealismo de la ría.

En pausa inicial se esperan 4,4 kn al 285°, viento real simulado de 12 kn hacia 195° y aparente de 12,8 kn hacia 175°. Al girar la vista deben girar ambas flechas y permanecer fijos los grados y la brújula. Abrir un paseo y comprobar que con ×128 el reloj avanza sin multiplicar la corredera. Verificar la separación del avance y los mandos en vertical y apaisado. En pausa, reducir y acelerar sin mover el reloj. Al retomar la caña debe desaparecer la barra de tiempo.

[Comparativa de Cangas y primeras vistas de las bañeras](docs/revisiones/0.8.0/README.md). La vegetación y el sombreado reducen el salto de color que producía el tejado sobre el terreno. La cota del muro y la calle detrás de la lonja siguen pendientes de una referencia a nivel del agua.

En las capturas `brujula` y `giro`, comprobar que el sector verde se desplaza mientras la silueta y el eje del viento permanecen inmóviles en pausa. La rosa debe poder cerrarse desde la cara del instrumento y con Escape. Revisar que las cotas 000, 090, 180 y 270 queden junto a N, E, S y O y que la escota siga accesible en las cuatro resoluciones.

## 0.9.0 · Carta, ILCA y agua

En la [PR #23](https://github.com/victor-cordoba/rias-sailing/pull/23) la carta de tableta repartía los botones por todo el ancho, tapaba parte de la barra superior y no indicaba la orientación de la cámara. Comparar con las capturas carta-390, carta-874 y carta-1440 de flota, además de carta y ortofoto en tableta. Probar la pinza y las marcas. El número verde indica procedencia y la flecha sigue el flujo. Al través comparar orza, orza-arriba y orza-navegando. Al subirla, conservar algo de pala en el agua. Examinar espuma en proa con los tres cascos.

En pausa, comprobar la secuencia de ROADMAP. Revisar lancha, moto, turbo y regreso con posición y mandos intactos. Confirmar en un dispositivo con altavoz que se oyen las capas de agua y viento, que las llamadas de gaviota son intermitentes y que la pausa silencia la escena. Chrome automático solo permite validar el grafo y los controles.

[Galería de referencia de 0.9.0](docs/revisiones/0.9.0/README.md). Reutilizar estos resultados al investigar esa compilación. Guardar futuras capturas del entorno de desarrollo y agrupar varios cambios antes de la revisión de conjunto.

## 0.10.0 · Revisión conjunta

La [captura de Rodas](docs/portada/rodas.jpg) procede de la travesía anterior. No usarla como evidencia del lote en curso.

1. Node 24, `npm ci`, `npm run check` y `node --experimental-strip-types scripts/geo/passage.mjs`. Revisar los dos costados del carguero, plazas ocupadas de Vigo y Cangas y los 63 centros. Exigir 18 contactos del tráfico libre, sin coincidencias en el muestreo de 2400 s, mismas posiciones en física y dibujo y las 39 salidas libres. Mantener la travesía guiada de ida y vuelta.
2. Renderizar a 390 × 844, 874 × 402, 1194 × 834 y 1440 × 900. Comprobar en el arranque el retrato y banderas V I G O, texto progresivo sin punto, movimiento reducido, error legible y miniatura del capitán a 44 px. En el README comprobar botón, insignias, imagen, enlaces de barco y lectura en modo oscuro.
3. Desde el Náutico mirar a Guixar, buscar los dos ferris y los veleros con prismáticos y revisar la transición a los atraques. Desde Cangas comparar la marina y Rodeira con PNOA. Revisar las bateas al oeste del vano. Comprobar las siluetas de los barcos desde ambas bandas y el desplazamiento con la marea. Confirmar que los objetos móviles desaparecen de la carta al cambiar de modo.
4. Probar carga, salto de escena, cuenta atrás, selección de planeadora y moto, vistas estrechas, minimapa, turbo, disparo fallido y acertado, pérdida de carga y daños. Confirmar la entrega de tres fardos, descarga y vuelta a la misma posición en pausa. Medir tiempos de dibujo y revisar el audio en altavoces.

5. En [flota](scripts/fleet.mjs) comprobar `aparejo-j80`, `aparejo-oceanis`, `aparejo-ilca` y `aparejo-giro`. La boca del winche y las espiras deben conservar el mismo eje. La escota de la vela ligera cambia de dirección en la roldana. En `aproado` y `botavara` la asistencia debe verse sin tapar los mandos. Probar el regreso desde el arcade en pausa.
6. En [travesía](scripts/voyage.mjs), tras el último plano de la lonja, inspeccionar las dos aletas del ferri a los 315 s de simulación, el costado y las trazas de las hélices. Comparar con [la foto de referencia de Cangas](https://commons.wikimedia.org/?curid=19257617). Revisar los trece planos de Augacero y el registro de las dos entregas. Son estados sucesivos calculados a 60 pasos por segundo, con entradas sintéticas. Los FPS del dispositivo se miden por separado.

**Previsión visual auxiliar del 22 de diciembre**. En el render de geometría se comprobó la silueta de los tres primeros planos, la forma de los dos cascos del ferri y los seis motores. La costa junto al morro ahora rompe la línea recta con bloques a distinta altura. Al comparar con el ferri de Cangas y Rodas se mantienen diferencias en los cristales, la vegetación, la mezcla de roca y arena y el perfil urbano. Faltan evaluación en pantalla Retina, audio en iOS y validación de WebGPU físico.

### Repetición sobre la PR #25

El [primer pase completo](https://github.com/victor-cordoba/rias-sailing/actions/runs/51026319889) corresponde a `67122de`. En el plano de través del catamarán el oleaje apenas marcaba el casco y las vaguadas del fondo perdían contraste. En Rodas la segunda malla de arena dejaba cruces grises. El canal nocturno mostraba una retícula de luz y partículas duras. Conservar el mismo encuadre en la revisión de los cambios.

| Vista | Criterio de revisión |
| --- | --- |
| `mar-reflejo-*` | Comparar 1.5 y 3 en el mismo paso, cada barco a 13° de escora. Verificar posición idéntica, sombra de vela y reflejo roto por ondas, sin recursión ni duplicar la línea de flotación. |
| `mar-ferri-*` y `mar-guixar-*` | Observar espuma de las dos amuras y hélices desde costado y aleta. Comprobar galerías y cotas en Guixar, sin saltos de altura ni contenedores suspendidos. |
| `mar-proa-*` y `mar-flota-avistamiento-*` | Reproducir en la boca de la ría a 3,03 y 8,43 s. Inspeccionar arco sobre la proa, aletas, salpicaduras, aviso en móvil y tableta y desactivación desde el engranaje. |
| `mar-augacero-*` | Seguir la carga hasta cubierta, el paso a planeo, la estela y la descarga. En moto comprobar espía, torpedos y rescate. En `flota`, un toque, pausa y retorno a vela. |
| Costa | Comparar la fachada de [A Laxe](https://commons.wikimedia.org/?curid=186230568) y línea de arena de [Rodas](https://commons.wikimedia.org/?curid=48695675). Las focales y perspectivas diferirán. Distinguir el frente modelado de la foto aérea. |

Pendientes Safari e iOS físicos, GPU Apple, sonido en altavoces, fluidez y coste térmico. La generación de los programas WGSL y GLSL sin dispositivo y la rasterización auxiliar de la geometría solo sirven como pruebas preliminares.

### Resultado de 0.10.0

[Galería y cifras de la ejecución final](docs/revisiones/0.10.0/). 226 capturas generadas, de las que se inspeccionó una selección de cada una de las seis suites, con los tres pares de reflejo, ambos costados de tráfico, las dos mareas en Rodas, los cuatro avistamientos y trece fotogramas del arcade. En la serie `mar-guixar` cambian también el agua y el nivel, por lo que no aísla el efecto del reflejo. El par `mar-reflejo-j80` mantiene la pose. La fachada de piedra junto a A Laxe necesita distintos retranqueos, la ladera de Domaio sigue demasiado lisa y los contornos de Cine bajo el casco se marcan en exceso. La textura del acero no muestra aún el contraste de un tambor pulido. Chrome usó WebGL 2 y avisó de normales ausentes en varias geometrías. Revisar las láminas de espuma en la siguiente pasada.

### Rompientes y estelas en la rama

En 0.10.0 se aprecia una franja de espuma demasiado continua en Cantil do Lago. La corrección posterior deja claros entre crestas del modelo atlántico. En 104 puntos del borde exterior del Lago con paso de 4 m, a los 0, 1,2, 3,8, 6 y 9,4 s del ensayo, 26, 48, 33, 52 y 48 perfiles, respectivamente, muestran un factor de espuma inferior a 0,18. Comprobación numérica del modelo y comparación auxiliar de geometría a los 0 y 3,8 s. Revisar además el encuadre de la galería con nivel cero y +1,2 m en Chrome. La espuma y el remonte son ilustrativos.

En el recorrido auxiliar de escena ya no falta el atributo de normales en las 126 geometrías únicas inspeccionadas al cambiar de barco. En las láminas transparentes sin iluminación se usa la vertical media. Pendiente confirmar en el registro de Three.js que no reaparece el aviso.

### Vela y bañera de los tres cascos

En la rama posterior a 0.10.0 se contrastó el perfil de las tres mayores desde popa con una rasterización auxiliar sin materiales de GPU. Con carga 0,7 y botavara a −41°, +51° y −47° se corrigió la separación del pujamen. El barrido de [aparejo](tests/ropework.test.mjs) cubre 840 posturas de cinco cortes. Las cintas de refuerzo terminan en las costuras. El mapa lineal de relieve de cada vela tiene 512 × 1024 texeles y ocupa un solo canal. La tinta queda fuera de ese mapa.

En el crucero se revisó la veta con una aproximación por CPU desde (0,71, 2,31, 3,34) hacia (0,76, 1,495, 2,91) con campo vertical de 52°. Se atenuó el naranja de las tablas. Verificar en navegador que el relieve no parpadea al navegar, el paño transmite luz por ambas caras y las guías no brillan como el acero. Los programas GLSL y WGSL se han generado en V8, falta probar el compilador de cada dispositivo.

### Cangas desde la dársena

Vistas auxiliares con el puerto y sin el resto de la escena. Fabricación a escala del juego, pendientes de la toma con luz y agua en navegador.

| Ojo (x, y, z) en m | Destino (x, y, z) | Campo vertical | Inspección |
| --- | --- | --- | --- |
| (−4490, 4.45, −1905) | (−4648, 6.31, −1818) | 26° | Fachada de la estación y accesos desde la dársena |
| (−4544, 3.43, −1450) | (−4648, 11, −1808) | 11° | Sur y cubiertas sobre la escollera |
| (−4494, 15, −1994) | (−4620, 4, −1936) | 28° | Final del brazo norte frente a PNOA 4-3 |
| (−4491.8, 3.42, −1877.44) | (−4506.8, 2.4, −1879.94) | 35° | Motoras amarradas. Repetir a 12,4 m al sur para ver la variante bimotor |

El recorte por distancia de los equipos de las 296 embarcaciones amarradas se comprueba en [passage.mjs](scripts/geo/passage.mjs). Se conservan cascos y mástiles en la silueta lejana. Revisar los saltos de detalle en un acercamiento continuo y el coste de las 16 808 instancias de primer plano repartidas entre dos puertos.

### Salida de Marina · Vigo

[Comparativa en planta con el norte arriba](docs/revisiones/salida-marina.svg). El rojo termina con la primera colisión de la versión anterior. El verde muestra dos minutos a 064° con viento de serie. Esquema del simulador en metros, sin cartografía para uso real. En el navegador comprobar que se sigue viendo la marina al elegir la zona, la proa apunta hacia la bocana y la cinta del compás marca 064°. Trasatlánticos y Vigo · Náutico mantienen 285°. Repetir después de reiniciar y pasar a vista a bordo. La prueba de navegador de travesía lee los dígitos en las dos primeras zonas de detalle.

### Estela desde popa · 293° y 6,3 kn

[Antes y después en CPU](docs/revisiones/estela/). Mirar desde popa durante una cresta y repetir al cambiar de rumbo y nivel, en móvil vertical y en Cine. No deben aparecer dientes que corten las burbujas cuando el agua sube. La oclusión por una ola más cercana debe mantenerse. Comprobar uso de CPU y de las transferencias de vértices en Safari y WebGPU. No subir la espuma en bloque ni desactivar la prueba de profundidad.

### Entrada de Gaspar

Activar el sonido de la ría en Ajustes y elegir Boca de la ría con `?avistamiento=gaspar`. La entrada suena una vez por visita, también si se enciende el audio con el delfín presente. Desactivar la fauna, silenciar o pausar debe cortar el motivo. Contrastar con `?avistamiento=arroaces`, sin canción. En el arcade activar «Con sonido» antes de salir, llamar a Gaspar al aparecer SOS, pausar y continuar. El rescate no debe duplicar las cuatro llamadas ni prolongarlas al volver al velero. Escuchar las consonantes y el bajo sobre el motor de los dos vehículos. La [muestra](docs/revisiones/gaspar.wav) contiene solo el motivo.

### Proa y popa de los dos veleros de quilla

[Posiciones, imágenes de control y límites](docs/revisiones/cubierta/). Comprobar el grátil a contraluz y el borde de la vela al cruzar de amura. Desde cubierta mirar hacia popa con el J/80 a 293° y revisar el giro de los tubos sobre la estela. Vigilar la unión de cada poste con la cubierta y que los salvavidas no invadan el paso central ni se monten en los volantes.

### O Berbés · geometría en revisión

[Antes, después y coordenadas](docs/revisiones/berbes/). Se repasó la explanada desde el canal y se retiraron viviendas generadas sobre las cubiertas industriales. En la vista frontal de la lonja se aprecia la franja de acceso. En Trasatlánticos hay piedra y escala entre defensas en los extremos. Repetir en navegador a ±30° de esos cuatro encuadres y en pleamar. Verificar las jambas, sombras y separación de los tejados con prismáticos. Falta cotejo de las fachadas con fotografía a ras del agua.

### Cine y dirección del oleaje

[Comparación de las tres embarcaciones y de la vista vertical](docs/revisiones/reflejos/). Al virar, el rizado debe seguir el viento y conservar su fase al cruzar el norte, al pausar, al navegar a ritmo acelerado y al recentrar la malla. En Cine comprobar la imagen reflejada a la altura del agua, con ola fuerte y cielo de tarde o niebla. La contribución difusa usa el tono del cielo activo. Se necesitan imágenes reales WebGL 2 y WebGPU, coste de la cadena de mipmaps y repetición en iPhone al rotar entre ambas bandas.

[Escotas del J/80 y Oceanis](docs/revisiones/escotas/). Cuatro vistas diagnósticas y barrido de interferencias en V8. Pendientes primeros planos a bordo con luz rasante y giro del tambor en navegador.

### Salida y viraje en la regata

[Secuencia de encuadres en CPU](docs/revisiones/regata/). Comprobar además `?modo=regata` con las luces, la costa y los mandos activos. A 390 × 844 y 1194 × 834 las dos banderas y cuatro cascos deben quedar visibles desde la salida. En A se debe ver el cambio de amura y el paso marcado a babor. En la carta tienen que caber los tres vértices. Pausar durante el último segundo, girar la cámara, reanudar, volver a salir con el capitán y comprobar que el reloj vuelve a 10 s. Probar la combinación con `?modo=farina` y el regreso al velero anterior.

### Instrumentos y paños

[Vista de los tejidos](docs/revisiones/velas/). En el navegador, comprobar la lectura de ESP por ambas bandas y el horizonte del foque. En pausa mover la cámara a 0°, 90°, 180° y 270°. En ambas esferas el punto rojo debe marcar el mismo norte y moverse con la cámara aunque el viento esté en calma. Verificar el acceso directo Auto con el control de Salida, el regreso al trimado manual y el gesto de cazar. Comparar la carta y el progreso total en los seis paseos.

## Cambio de banda

[Encuadres de las cuatro figuras](docs/revisiones/tripulantes/) y estado de validación. Repetir con botavara cruzando crujía, a ambas amuras y con el mando al tope, en horizontal y vertical. Desde cubierta ninguna figura debe obstruir la vista. El primer plano de escotas y la inspección de la rueda siguen disponibles.

## Vientos, abordaje y vida del casco

Al norte de Vigo, buscar el velero rojo o el azul. Con el tiempo en pausa invertir el viento al través. Las dos velas deben cambiar de banda y el puño del foque debe permanecer tras el estay. Verificar en la cámara exterior que una aproximación oblicua admite pasar junto a la proa. Tocar con el costado, apartarse, volver a tocar en menos de un segundo y comparar la barra bajo la brújula con la de Embarcación. Cambiar a un casco indemne con espacio libre y volver al primero. Registrar el vídeo de navegador aparte del [ensayo matemático](tests/hull-contact.test.mjs).

## Altavoz

Escuchar [la muestra](docs/revisiones/sonido/). En Safari probar altavoz y auriculares, bloqueo y llamada, campanadas con la partida pausada, animación de la señal tras el control de volumen, entrada en Fariña y cambio de vehículo. Comprobar que silenciar y volver a vela no deja un segundo motor activo. El guion táctil comprueba muestras en las dos vistas.

## Mayor abierta

En el J/80, amollar a tope, arrumbar a ambos largos y cambiar de banda con viento flojo y fuerte. Vigilar el borde de la cruceta y el tramo inferior del obenque desde el patrón y desde popa. Las [holguras automáticas](tests/j80-shrouds.test.mjs) complementan esta prueba. El texto del controlador es «Tensión» y el porcentaje sigue siendo una estimación.

## Baiona y terminal

[Comparativa en CPU](docs/revisiones/baiona-guixar/). Repetir en navegador con `?vista=baiona`, `?vista=pinta`, `?vista=monteferro` y `?vista=guixar`. Comprobar ambos niveles de detalle de la carabela, contacto de popa, pantalanes, defensas y discontinuidad de Rande. Aún no hay foto lateral de contraste para Baiona.

## 0.12.0 · Línea de flotación, recuperación y Augacero

[Galería de capturas](docs/revisiones/0.12.0/). Con Vite, dist y Chromium disponible en `CHROME_PATH`, después de los seis grupos de navegador ejecutar también lo siguiente.

```sh
node scripts/closeups.mjs
WEBGPU=1 node scripts/closeups.mjs barco
node scripts/rescue.mjs
node scripts/chart-departure.mjs
```

- A 1280 × 735 observar las dos bandas del ILCA a 33°, Oceanis a 23°, J/80 por popa a 18°, 6,3 nudos y rumbo 293°. Comparar el horizonte hacia Rande a 042° en Equilibrada y Cine. El ángulo de cámara es independiente del rumbo. Contrastar con [la guía del jugador](docs/JUGAR.md).
- En Chromium sin pantalla, el compositor de Vulkan devolvía un solo color después de presentar la textura. Para WebGPU, capturar el lienzo en el mismo turno del último dibujo. Verificar el backend antes de guardar. En el J/80 el resultado permite leer herrajes, velas y contacto de ambas bandas igual que en WebGL 2.
- En 852 × 393 se corrigieron un panel que tapaba al patrón en el agua y una acción activa al pausar. La nueva prueba mantiene un contacto real en cada fase. En 393 × 852 se probaron dos cierres con Escape, la marca previa, tierra, agua, confirmación, rueda, virada y el inicio del paseo de Vigo a Baiona. La insignia 02 se observó en cuatro tamaños, incluido 1194 × 834 con movimiento reducido.
- En el primer plano de la carrera se corrigió el solapamiento de pelo, boca y bandas de la chaqueta. Se repitieron los trece encuadres de viaje de los dos vehículos. El contraplano del rescate de Gaspar ahora comparte el mapa de salpicaduras. WebGPU se comprobó también en cuatro vistas nocturnas. La tasa física de 60 Hz no acredita 60 fotogramas por segundo. Falta medir en Safari de iPad y iPhone.

### As Avenidas y paseo de Cangas · Después de 0.12.0

[Comparativas de proyección y encuadres](docs/revisiones/fachadas/). En Vite, ejecutar `node scripts/closeups.mjs avenidas paseo-cangas` con ambas API. En dist, abrir cada vista, cambiar de referencia y volver al gobierno. Verificar que al salir de los prismáticos se conservan posición, destino y reloj. Probar el reflejo a contraluz, la nitidez de las persianas, la franja de agua y la desaparición de detalle al alejarse. Repetir la vuelta desde Baiona. Quedan pendientes el navegador, el contraste fotográfico a la altura de la cubierta y las mediciones en Safari físico.

### Maniobra y reflejos del aparejo

Repetir [los encuadres de diagnóstico](docs/revisiones/herrajes/) en el juego con `node scripts/closeups.mjs winche gobierno` y `WEBGPU=1 node scripts/closeups.mjs winche gobierno`. Son vistas opcionales, fuera de la batería por defecto. Comprobar en el J/80 y el Oceanis la transición del hilo claro al pasar de la polea a la primera vuelta, las sombras y el asiento del brazo fijo. Virar y observar el reflejo sobre los tambores y escotillas. Cambiar a ILCA para comprobar que el foque ausente no se refleja. En el J/80 girar de tope a tope y comprobar la mano. Repetir en móvil en vertical, tableta y escritorio con las tres calidades. Pendientes la revisión de navegador del lote y la comparación con herrajes fotografiados a bordo.

## Illas de San Simón

[Comparar ambas orillas, los tres arcos y el desembarco](docs/revisiones/san-simon/). Las vistas con 393 × 852, 1194 × 834 y 1440 × 900 son proyecciones de CPU. Se ha corregido la unión del desembarco con el primer pabellón y la falta de sotobosque. Repetir en WebGL 2, WebGPU y Safari la llegada desde Rande y desde el este, la vista en los tres niveles de agua y la vuelta al Náutico. Verificar posición de rótulos, paso cerrado bajo las bóvedas y ausencia de oclusión del puente por el relieve. Faltan fotos laterales tomadas en la ría.

## Bouzas · Terminal

[Antes y después](docs/revisiones/bouzas/). Probar `?vista=bouzas` y `?vista=terminal` en las dos API. Revisar que los prismáticos a 3× en vertical no cortan los extremos del barco. En vista oblicua comprobar continua la cara exterior del muelle, defensas por delante del muro y extremos de amarras a flote y en norái. Los niveles de control son 0, 0,44 y 1,20 m. Verificar que nunca se repite la textura del nombre en la rampa. El nombre y el barco son ficticios.

## Alcabre

[Comparación, referencia y vistas de control](docs/revisiones/alcabre/). Repetir `?vista=alcabre` y `?vista=espigon` con WebGL 2 y WebGPU a 393 × 852, 1194 × 834 y 1440 × 900. Recorrer en ambos sentidos la costa desde Bouzas y comprobar el cambio de mapa en la carta y a través de los prismáticos. Bloquear solo la imagen 4-4 y repetir con atlas. En el lado de la playa debe verse el muro hasta el agua y en la cara opuesta, las piedras sobre la pendiente. Comparar la arena con niveles 0, 0,44 y 1,20 m. Buscar una referencia lateral para validar torre, alzados y materiales.

## Samil

[Antes, después y detección del corte de espuma](docs/revisiones/samil/). Repetir `?vista=samil` en móvil, tableta y escritorio con el oleaje de poniente y después con levante. Acercarse por el oeste al puesto central. Pausar, alternar los niveles 0, +0,4, +0,8 y +1,2 m y regresar al inicio. Inspeccionar cortes, cintas suspendidas, charcos separados de la rompiente y halos al pasar de la malla general a la malla local. Cambiar Equilibrada/Cine y WebGL 2/WebGPU. Comprobar también las uniones con Alcabre, la transparencia del follaje y los tiempos de fotograma en iOS.

### Pala y orza del ILCA

[Perfil y comparación de tres cartas](docs/revisiones/orza/). Acercar la cámara a la popa y girar la caña a ambas bandas con la pala arriba y abajo. Verificar en los tres modos de carta el cambio de rayas al modificar orza, barco y marea. Confirmar en pantalla estrecha que se puede leer la alerta y pulsar Pedir ayuda y Parar ayuda. Con el barco parado, levantar la orza y soltar la pausa. Revisar que el buque flota donde estaba, sin salto ni reinicio del daño.

## Illa de Toralla

[Comparativa y referencia en planta](docs/revisiones/toralla/). Se revisaron vistas a nivel del mar, detalle a 3× y tres proporciones de pantalla por software. Desde Samil la torre perdía el puente y los árboles a simple vista. Se amplió la distancia del perfil y se conservaron los pasamanos solo de cerca. Se variaron los tejados y las copas y se revisaron las rampas en la costa baja.

Pendiente en navegador. Con Vite ejecutar `node scripts/closeups.mjs toralla ponte-toralla poniente` y repetir con `WEBGPU=1`. Vigilar reflejos y juntas de las terrazas, contacto con el tablero desde los dos lados, visibilidad del cierre al ampliar la carta y lectura del único rótulo en la isla desde Samil. Contrastar con perfiles laterales autorizados antes de dar por bueno el alzado.

## O Vao · Coruxo

[Comparativa](docs/revisiones/vao/) desde el mismo punto antes y después. Se revisaron por software las vistas de 393 × 852, 1194 × 834 y 1440 × 900. Comprobar con Vite y `node scripts/closeups.mjs vao` en ambos motores. Al pasar por el costado del arenal, vigilar hojas flotantes, la línea de arena seca y los extremos de la pasarela. En los prismáticos, las casetas deben quedar por delante del arbolado. Confirmar la desaparición del detalle de hierba sin salto de color.

Con el barco orientado al sur, alternar vientos de 0° y 180° para comparar el retorno de espuma, y niveles de 0 a +1,2 m. Se analizaron por software 146 880 puntos interiores de los triángulos en tres zonas y cuatro niveles, con rumbos de viento de 334° y 26°. En ellos la espuma quedó por encima del agua y el relieve. Faltan comprobaciones del búfer de profundidad, el mezclado y la imagen final en Safari.

## Cat 16 · trapecio, personas y aparejo

[Retratos anteriores y actuales, carro, cincha, cambio de banda y costa de O Vao](docs/revisiones/cat16/). Se inspeccionaron tres relaciones de aspecto, detalle del tejido, postura y barrido de la botavara. Una primera postura escondía la barbilla del proel detrás del chaleco. Una corrección posterior de la altura dejaba las manos bajo la lona. Ahora las articulaciones se ajustan a la curva del trampolín y se comprueba la holgura en virada y trasluchada.

Con Vite en 5173 repetir `node scripts/closeups.mjs cat16 trapecio arnes barra carro` en WebGL 2 y con `WEBGPU=1`. Con la compilación en 4173 probar `node scripts/fleet.mjs --cat16` y verificar el selector rápido con una mano ocupada en la caña. Comparar 0, 1 y 2 tripulantes fuera al través y ambos sentidos de giro. Mirar la estela a ras de agua, comprobar que el foque conserva su ventana al cambiar de amura y revisar el campo de visión desde el arnés. Quedan por hacer esas pruebas y las de Safari en dispositivos. El diagnóstico por software excluye controles, efectos de GPU y medidas de rendimiento.

### A Fontaíña, Samil y puente de Toralla · 22/12/2026

[Serie de comparación con referencias reales y ortofoto](docs/revisiones/coruxo/). Se inspeccionó el cambio de silueta por la corrección de cota, la línea de pleamar y la unión con O Vao. Ráster de diagnóstico en CPU de las mallas y cámaras, con aproximación de materiales. Los formatos de pantalla prueban encuadres. Quedan pendientes probar la interfaz táctil y el agua con WebGL 2 y WebGPU en hardware y cotejar las aristas del puente. Las fachadas y los árboles siguen lejos de la referencia fotográfica.

### Gamelas · A Fontaíña, O Baluarte y Samil

[Serie de revisión](docs/revisiones/gamelas/) del varadoiro. Inspeccionados los perfiles de casco, apoyo y discontinuidades de la textura, con encuadres horizontales y verticales. Primera versión demasiado uniforme. Se añadieron remates, desgaste, cabo y marca en la arena, y se corrigió el anclaje de la boza al espejo. La aproximación en CPU muestra bloques en la arena al muestrear al vecino más próximo. Pendiente contraste con el filtrado real en Safari y comprobación de parpadeo de las sombras en móvil.

## Producción 0.13.0 · 22 de diciembre UTC

[Cuatro capturas reales de Chromium](docs/revisiones/0.13.0/). Cat 16 al arrancar y con los dos fuera, Coruxo vertical y carta de Vigo en ortofoto. Repetir la maniobra desde una aleta. La recompresión se comprobó por separado en [la web pública](docs/HOSTINGER.md). Quedan Safari, WebGPU y pantallas físicas.

## ILCA · Maniobra en la rama de trabajo

[Ocho imágenes de diagnóstico y secuencia para repetir](docs/revisiones/ilca-hiking/). El brazo de proa ahora recoge la escota y el prolongador queda separado de las piernas. En vertical se conserva la proa en ambos bordos. Verificar aún el paso bajo la vela con escora, la vista real de Safari y el cambio entre cámara exterior y a bordo en WebGL 2 y WebGPU.
