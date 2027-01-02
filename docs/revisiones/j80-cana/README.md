# Percebe Salvaje · la caña y el cambio de mano

1 de enero de 2027 · Codex, rama `codex/bajo-rande` · [seguimiento compartido](https://github.com/victor-cordoba/rias-sailing/issues/34).

## Qué se mira

A 97 m de Rande, el patrón gobierna sentado. Una mano rodea la espuma negra del prolongador y la otra descansa abierta sobre el muslo. Al cruzar, la mano libre rodea la pierna y recoge el tubo por detrás de la cadera. Durante el relevo, el meñique se separa y los otros cuatro dedos cierran sobre el aluminio. Un instante después la mano que llevaba el timón vuelve al muslo contrario. La junta sobre la caña de madera no cambia de sitio.

![J/80 Merenhuiske de través, con el timonel en popa](../../pruebas/bajo-rande/fotos/j80-traves.jpg)

[S/Y Merenhuiske, FIN-9106](https://commons.wikimedia.org/?curid=59608636), Jukka from HELSINKI, Finland, 2016, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/). Se distinguen la altura de la bañera, la escala del tripulante frente al casco, el arranque del timón y el espacio a popa de la botavara. En esta foto el timonel va de pie. La foto no da una medida del agarre sentado. Los diámetros de contacto salen del perfil que usa el juego en [skipper.ts](../../../src/skipper.ts).

![Cubierta de un J/80 con el puente de Fehmarnsund al fondo](../../pruebas/bajo-rande/fotos/j80-cubierta.jpg)

[Fehmarnsund 03](https://commons.wikimedia.org/?curid=32304389), Kresspahl, 2014, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). Sirve de referencia de escala y horizonte desde cubierta. Se ve otro puente, en el Báltico. Los créditos de ambas imágenes figuran también en [ASSETS](../../ASSETS.md).

## Qué fallaba

La comparación toma como base [`1b9d8415`](https://github.com/victor-cordoba/rias-sailing/commit/1b9d8415). Para mantener constantes el horizonte, la luz, el agua y la cámara, a una segunda copia de esa base se le aplicaron solo los cuatro módulos del agarre de [`5d3c2e25`](https://github.com/victor-cordoba/rias-sailing/commit/5d3c2e25). En WebGL 2, dos poses contiguas separadas 1/60 s bastaban para ver el problema.

**Antes a la izquierda y después a la derecha.** Desde popa se aprecia el problema en los pasos 43 y 44. Abajo a la izquierda, los nudillos se ven a través del abrigo y el tubo apunta al otro lado. En las dos vistas de la derecha se mantiene el apoyo y el movimiento es pequeño.

![Dos instantes de una entrega del prolongador en la bañera del J/80](transito.webp)

**Mano que gobierna y mano libre.** Las dos primeras filas muestran el agarre desde cada bancada. En la última se aprecia el pulgar que asomaba aislado por la pernera. La cámara de detalle sigue el centro del agarre en cada toma.

![Antes y después sobre la espuma y en la pierna del patrón](agarre.webp)

[Comparación animada en arcilla, MP4 de 1,62 s](relevo.mp4). La mitad izquierda muestra la base y la derecha el cambio. Se aislaron la malla del patrón y la del prolongador, con los mismos pesos y posturas que en el juego, para seguir el giro sin la cubierta. Son 97 poses a 60 por segundo, sin sonido, con una cámara de diagnóstico a popa. Se inspeccionaron las cinco hojas de contacto de FFmpeg, sin evaluar la reproducción a velocidad normal ni la tasa de fotogramas de un dispositivo.

| Instante de la prueba | Observación | Corrección y comprobación |
| --- | --- | --- |
| Reloj 27 s, cada banda | Se veía la espuma a través de los dedos. La penetración máxima según el patrón estaba entre 13,69 y 15,19 mm. Solo se abría la mano izquierda al quedar libre. | El eje se mide en cada palma y los cinco dedos se ajustan al radio del tubo. Al acercar el pulgar a la punta redonda faltaban hasta 8,94 mm de apoyo. El centro del agarre pasó de 95 a 91,5 cm desde la junta a plena extensión. |
| Pasos 43 y 44, 0,717 y 0,733 s de maniobra | Con el timón centrado el punto de agarre saltaba 71,34 cm y el extremo del prolongador 1,92 m. La mano atravesaba la espalda y el tubo aparecía de golpe en la otra banda. | La guía tangente al tronco reduce los desplazamientos a 1,31 cm y 3,10 cm en ese mismo intervalo. Las manos se separan 10 cm, sin cambiar los 1,005 m de largo de la pieza articulada. |
| Giro continuo con el patrón sentado | La elección del extremo del pulgar podía invertir la muñeca casi 180° en un paso de 0,01 del mando. | El lado del pulgar se mantiene mientras la mano gobierna. La prueba recorre 201 posiciones del mando en cada bancada. La rotación máxima de la muñeca por paso quedó en 0,022 rad, unos 1,3°. |
| Ensayo de escora sostenida | Al seguir escorado el barco después de la virada, el eje de la caña y la dirección hacia la espalda podían coincidir. El tubo invertía la dirección al pasar por ese punto. | Una ligera elevación precede al cálculo de la tangente. Se repite la virada con ambas escoras de 16° y 28° y cinco posiciones de la caña. |

## Las dos vías de dibujo

La izquierda muestra WebGL 2 a 864 × 486 y la derecha WebGPU a 768 × 432. Se igualó el tamaño para comparar el pulgar en el extremo de espuma y las dos manos juntas sobre el tramo más delgado. Las cuatro imágenes proceden del juego con el agarre de `5d3c2e25`. También se revisaron la otra bancada y el paso 44 en las dos API. Se usó Chromium con SwiftShader. Falta medir el rendimiento en Safari y en dispositivos Apple.

![Comparación del mismo agarre entre WebGL 2 y WebGPU](apis.webp)

## El cruce con la botavara cazada

Al mantener la botavara a 5° y la caña a −0,1 del recorrido de mando, la punta se levantaba desde el muslo hacia la botavara. En el paso 31 se cruzaban las dos piezas. Los ejes llegaban a estar a 3,8 mm entre sí. Con las órdenes invertidas se midieron 2,5 mm en la postura simétrica. El radio de la botavara en el juego es de hasta 67 mm en el remate y la espuma del prolongador añade otros 16 mm.

El patrón saliente ahora mantiene el prolongador bajo al moverlo hacia proa y lo levanta por el costado de la botavara. Al pasar la espalda, la mano resbala por el tubo y la punta regresa a popa. Las manos siguen el mismo eje móvil. El ajuste se aplica al patrón humano del J/80 cuando cruza de bancada. Los mandos, el ángulo de la botavara, el pivote y los otros barcos no cambian.

**Antes a la izquierda y después a la derecha.** En las dos primeras filas se ve el cruce desde popa, a 5° en cada banda. Abajo se ve de perfil. La cámara de inspección usa un campo vertical de 46°. A la izquierda desaparecía un tramo del tubo dentro de la botavara. A la derecha pasa por delante. Con la versión anterior se cruzaban 74 y 70 pares de triángulos en estas posturas. Con la nueva se midieron cero en ambas. Para comprobarlo se usaron los 984 triángulos del prolongador animado y 652 del perfil, remate y cabo bajo la botavara.

![Botavara y prolongador del J/80 en ambas bandas, antes y después](botavara.webp)

En los mismos dos instantes los ejes quedan a 166,4 y 166,3 mm, respectivamente. Un barrido adicional a ±5° y ±8° dio 111 y 117 mm como distancias mínimas entre ejes en 24.108 poses. Se combinaron 41 posiciones de la caña y tres escoras fijas de −28°, 0° y 28° con las 49 posiciones de la primera mitad del cruce, incluidas las dos orientaciones de la botavara. La prueba automática del repositorio cubre el recorrido completo en ambas direcciones para seis posiciones de la caña, escora variable y los dos extremos fijos. La separación se mide contra el segmento que llega al remate a 3,57 m del mástil. Se sigue usando un eje de referencia para el tronco, sin prometer holgura en cada pliegue de la manga.

## Volver a la misma banda al cazar a crujía

En [`e67f25da`](https://github.com/victor-cordoba/rias-sailing/commit/e67f25da) aún podía producirse contacto al interrumpir la virada. Por debajo de 4° la física puede devolver al patrón a su bancada. La mano soltaba demasiado pronto la guía lateral y al retroceder el prolongador atravesaba la botavara. En dos ensayos de inversión de la orden, con la botavara a 1,742° y a 2,405°, se cruzaban 82 y 46 pares de caras. En ambos se miden cero al mantener la guía completa hasta 2° y repartir su retirada a lo largo de una parte mayor del regreso. Se conserva el umbral físico de 4° y la trayectoria anterior a partir de 5°.

La prueba larga usa `sim.step` a 60 pasos por segundo con viento fijo de 12 nudos. Combina las dos amuras, viento a 28° o 48° del rumbo inicial, tres aperturas de escota, nueve momentos para cazar a crujía y nueve órdenes de caña. Solo se inspeccionan las posturas cerca del riesgo, con la botavara a 5° o menos y el patrón entre las bancadas. Primero se descartan las piezas que no pueden tocarse por distancia. En las demás se comprueba el cruce de aristas y triángulos del prolongador y la botavara en metros. Este recuento no incluye el paño de la vela ni los dedos.

| Medida | Antes | Después |
| --- | ---: | ---: |
| Maniobras con contacto de 972 | 118 | 0 |
| Posturas con contacto de 33.588 | 548 | 0 |
| Mayor recorrido del agarre en un paso consecutivo | 135,6 mm | 90,5 mm |

En el peor caso anterior, con viento a 28° por estribor y escota de 14°, se caza a crujía y se pone la caña a −0,1 cuando la posición de bancada baja de 0,39. A los 0,45 s de la orden la botavara está a 2,637° y se cruzan 203 pares de caras. Es la misma maniobra a ambos lados de la comparación. El ensayo cubre esas órdenes con viento fijo, sin descartar otros contactos en cambios simultáneos de viento y gobierno.

**Antes a la izquierda y después a la derecha.** La fila central corresponde al peor instante. Las filas superior e inferior están cuatro pasos antes y después, a 60 pasos por segundo. Es una vista de diagnóstico en arcilla desde popa con las mallas reales del patrón, el prolongador y la botavara, sin el resto de la cubierta. Se comprobó el mismo recorrido del prolongador con los seis patrones humanos. El punto de agarre y el tubo son comunes a todos ellos.

![El puño de espuma atraviesa la botavara en la parte central izquierda y la libra a la derecha](retorno.webp)

## Cómo repetirlo

Desde la raíz del repositorio con las dependencias instaladas y Chromium disponible. `CHROME_PATH` permite elegir su ejecutable.

```sh
node --experimental-strip-types --test tests/crew-tiller-hands.test.mjs
node --experimental-strip-types --test --test-concurrency=1 tests/{crew-*,steer-hand,skipper,race-crew,cameras}.test.mjs
node --experimental-strip-types scripts/qa/j80-cana-retorno.mjs capitan
SIZE=864x486 node scripts/qa/j80-cana.mjs /tmp/cana-arcilla arcilla eje babor descansa libre paso43 paso44 paso48
SIZE=640x360 node scripts/qa/j80-cana.mjs /tmp/cana-97 arcilla $(printf 'paso%s ' {0..96})
SIZE=864x486 node scripts/qa/j80-cana.mjs /tmp/cana-webgl juego cana eje babor descansa libre paso43 paso44 paso48
WEBGPU=1 SIZE=768x432 node scripts/qa/j80-cana.mjs /tmp/cana-webgpu juego eje babor paso44 medio
SIZE=704x396 node scripts/qa/j80-cana.mjs /tmp/cana-botavara arcilla cinco menosCinco perfil
```

Para repetir el antes, usar `CANA_ROOT` con una copia de la base que tenga `src/`, `node_modules/` y `public/`. El guion sirve esa copia por Vite sin recarga y registra junto a cada JPEG la API, el tamaño, patrón, banda, ángulo de mando, posición local, escora y recuentos disponibles. En WebGL 2 comprueba la captura de la página y en WebGPU lee el lienzo antes de presentarlo.

El ensayo `j80-cana-retorno.mjs` funciona sin navegador y admite también `gabi`, `infiesta`, `patoso`, `pirata` y `nemo`. Con `CANA_ROOT` apuntando a la versión anterior de la guía, muestra los contactos y termina con error deliberadamente. Para la comparación de la virada interrumpida se mantuvo la geometría de `e67f25da` en la copia de control.

La cámara `cana` utiliza el montaje del juego. Los macros enfocan el agarre a 38° de campo vertical y las tomas `paso0` a `paso96` lo siguen desde una cámara de inspección fija a popa, con campo de 54°. El reloj empieza en 27 s. Se usa el cielo de la tarde y viento de 12 nudos. El recorrido de control cambia de banda en 1,6 s, interpola escora y botavara con la posición y mantiene la caña a crujía. Es un barrido de posturas reproducibles. No representa la velocidad de una virada capturada en tiempo real.

## Alcance

- Se prueban los seis patrones humanos. Gaspar conserva su desplazamiento propio. La tripulación de tráfico y de regata sigue el ángulo de la botavara. La caña, su pivote, la pala, la palanca de motor y la cámara no se modifican.
- Los ensayos usan los vértices reales de los dedos después de aplicar pesos y matrices. En 252 combinaciones se mide el apoyo de cada dedo sobre el cilindro de espuma de 32 mm de diámetro, sin la punta redonda ni el relieve de las ranuras. En la entrega centrada se miden ambas manos sobre el aluminio de 20 mm. Cada medición es local. No demuestra ausencia de intersecciones en todas las posturas, especialmente cerca del collar metálico y con el timón a fondo.
- El agarre reutiliza la copia que permite los gestos del tráiler. Pide el fichero de dedos del patrón activo, unos 140 KiB sin compresión. Con los dedos quietos no se marca su geometría para otra subida. La prueba cambia de gesto, comprueba la vuelta a la postura anterior y conserva la malla compartida.
- Pendiente revisar la muñeca y la manga en los extremos de gobierno con máxima escora. La vista «Caña» sigue siendo exterior alta. La vista desde los ojos del patrón sentado se reserva para un cambio específico de cámara.
