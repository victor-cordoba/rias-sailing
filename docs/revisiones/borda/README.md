# El agua en la borda al escorar

| Fotografía del Láser, Malta | Fotografía del J/80 Merenhuiske |
| --- | --- |
| [![Láser de frente al levantar el costado de barlovento](../../pruebas/bajo-rande/fotos/ilca-malta.jpg)](https://commons.wikimedia.org/?curid=110032051) | [![J/80 entre crestas cortas, visto desde la amura](../../pruebas/bajo-rande/fotos/j80-traves.jpg)](https://commons.wikimedia.org/?curid=59608636) |
| [Vishnu saravanan22](https://commons.wikimedia.org/?curid=110032051) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [Jukka from HELSINKI, Finland](https://commons.wikimedia.org/?curid=59608636) · [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) |

En el Láser, sigue el costado bajo hasta que desaparece en la ola. En el J/80, fíjate en cómo la espuma se interrumpe a lo largo de la obra muerta. Son [referencias de contacto](../../ASSETS.md). La escora de la prueba se fija por separado.

Ensayo del 1 de enero de 2027 en `codex/bajo-rande`, cambio `a5d45283`. El objetivo era distinguir el agua que realmente rebasa una regala de un hueco de dibujo entre la ola y el costado. Se conservan la elevación por desplazamiento, el movimiento en el oleaje, la tapa de la bañera del J/80 y el rescate del ILCA y el Cat 16. El cambio afecta a la imagen. Las averías y el agua de sentina conservan su propia simulación.

En WebGL 2, la columna izquierda muestra `c94a1159` y la derecha, la corrección. De arriba abajo se ve el ILCA con estribor bajo, con babor bajo y desde el costado. El agua sigue rebosando sobre cubierta donde la ola supera la regala.

![El ILCA antes y después, desde la popa mirando a cada banda y desde fuera del barco](escora.webp)

## Dónde aparecía la franja

En el ILCA, con 36° de escora y agua plana, la regala queda 14,1 cm bajo el agua a medio metro a popa de la sección central. Al retirar la lámina del mar por encima de cubierta, el recorte se prolongaba según la vertical **del barco**. A la altura de la ola esa vertical se había desplazado 10,3 cm hacia fuera. Por ese hueco se veía el color del fondo de la escena.

Ahora el recorte sigue la vertical de la gravedad. El agua que entra en cubierta arranca en la misma ola que ve la cámara y cae hasta la superficie curva de cubierta. Allí donde la ola ya ha cubierto la regala, el agua que trepa por el costado deja paso a esta película. Dejar las dos elevaciones a la vez producía una segunda arista oscura. Las gotas conservan su trayectoria y se difuminan en el borde.

La lámina de contacto espera a que se dibuje la tapa de la bañera del J/80, igual que el mar principal. Al mover la marea en pausa ahora se actualizan las dos láminas aunque no corra el reloj.

## Escena de referencia

El [guion](../../../scripts/qa/borda-escora.mjs) ejecuta `makeScene` en la Boca de la ría, con X −5850 m y Z 1080 m en el sistema del juego. Usa el cielo de tarde, rumbo 000°, viento de 20 nudos, escota a 32°, velocidad de 3,55 m/s y oleaje 1,28. Sitúa cada barco en poses de control. El oleaje añade su propio balanceo. Son fotogramas de diagnóstico independientes. El recorrido de rescate se comprueba por separado con la física de navegación.

| Barco | Escora de control por banda | Estribor bajo, instante y escora observada | Babor bajo, instante y escora observada |
| --- | ---: | ---: | ---: |
| ILCA 7 | 36° | 18,7 s · 34,61° | 17,3 s · 39,60° |
| J/80 | 28° | 23,5 s · 25,35° | 25 s · 27,91° |
| Oceanis 34.1 | 23° | 16 s · 23,20° | 13,3 s · 23,27° |
| Cat 16 | 30° | 28 s · 35,24° | 25 s · 29,36° |

La cámara mira hacia la regala desde cerca de popa con 52° verticales. Las coordenadas de cada cámara, marea, giro final, estado de la película y estadísticas quedan junto a cada JPG en su JSON. El primer plano lateral tiene 44° verticales.

En WebGPU se ve arriba la bañera del J/80 y la del Oceanis. En el centro aparece el trampolín del Cat 16 junto a la popa del ILCA y abajo se comprueban dos estados del ILCA, volcado y a flote. Durante el vuelco se retiran tanto la máscara de cubierta como el anillo de contacto, dejando visible el fondo del casco y la orza.

![Controles en WebGPU del J/80, Oceanis 34.1, Cat 16 e ILCA](control.webp)

## Comprobación

Con Node 24, las dependencias instaladas, Chromium y FFmpeg, desde la raíz del proyecto se puede repetir así.

```sh
node --experimental-strip-types --test --test-concurrency=2 tests/{borda-escora,green-water,seaway,displacement,hull-reflection,sea-grid,hull-contact,sea,tide,wind-sea,capsize,vuelco-caida,vao,steer-hand,cat16,boat-surfaces,oceanis,ropework,samil}.test.mjs
destino=/tmp/borda
for api in 0 1
do
  WEBGPU=$api node scripts/qa/borda-escora.mjs "$destino" laser laserBabor laserCostado laserPopa j80 j80Babor oceanis oceanisBabor cat catBabor vuelco adrizado
done
node scripts/qa/borda-comparar.mjs "$destino" gl
node scripts/qa/borda-comparar.mjs "$destino" gpu
node --experimental-strip-types scripts/qa/borda-coste.mjs
```

Para medir la base, define `BORDA_ROOT` con la ruta de una copia de `c94a1159` que tenga sus dependencias instaladas y usa un destino distinto. El guion se conserva en la rama de la revisión. El comparador devuelve código 1 si detecta la franja, como ocurre en la base.

- Pasaron 104 pruebas. Las [ocho nuevas](../../../tests/borda-escora.test.mjs) comprueban las celdas de la malla, la altura del labio sobre la ola, el cambio de marea en pausa, la transición entre los dos efectos de agua y los estados de caída, natación, adrizado y embarque con el integrador a 60 pasos por segundo, en ambas amuras.
- El [comparador](../../../scripts/qa/borda-comparar.mjs) busca píxeles próximos a RGB 178, 191, 200 con una tolerancia de tres niveles por canal. Con imágenes de 896 × 504 inspecciona dos recortes de 211 × 147 a partir de los puntos (504, 320) y (174, 320). La versión anterior tenía ocho o más píxeles seguidos de ese color en las 147 filas de cada recorte en ambos motores. Las franjas más largas medían 29 y 38 píxeles. Tras la corrección quedaron **cero filas afectadas en ambas bandas** tanto en WebGL 2 como en WebGPU.
- El color de fondo depende de este cielo y este encuadre. La inspección de las demás vistas y las mediciones geométricas son necesarias para distinguir una espuma clara de un hueco real.
- En Chromium con SwiftShader se cotejaron doce pares de imágenes. Los dos motores coincidieron en pose, cámara, marea, contacto del casco y presencia de agua embarcada. El ILCA y el J/80 llegaron a mojar la regala. En el Oceanis y el Cat se vio la cubierta seca en ambas bandas. Las once vistas con referencia anterior conservaron esos estados. La duodécima sirve de control al volver a flote.
- Al empezar a dibujar el Cat, un fotograma de WebGPU se capturó mientras cargaba la proel. El guion espera ahora a ambos tripulantes. Se repitieron las dos vistas del Cat en los dos motores. La raíz del error cuadrático medio en escala de cero a uno (`compare -metric RMSE` de ImageMagick) pasó de 0,0734 a 0,0128 en babor. El intervalo final de los doce pares fue de 0,0098 a 0,0232. Son comparaciones de JPG, con diferencias de rasterización y compresión.

## Coste de consultar la altura del agua

Al evaluar la altura de la ola en la regala se añaden 60 consultas por monocasco y fotograma. A menos de ocho metros del centro de la malla se puede predecir la celda de cada eje con un error máximo de una celda y comprobar sus límites reales. A mayor distancia se mantiene la búsqueda binaria. Se conserva la interpolación sobre el mismo triángulo que se dibuja.

El [ensayo de CPU](../../../scripts/qa/borda-coste.mjs) en Node 24.22.3 midió 262 144 consultas sobre la misma malla inmóvil, con 4 096 puntos en un radio de seis metros por eje. Se descartaron tres tandas de calentamiento y se tomó la mediana de las nueve restantes. La mediana pasó de 17,115 a 11,977 ms y la suma de alturas fue idéntica (123,14711045744845 m). Es un ensayo aislado de la consulta. El tiempo de fotograma y el rendimiento en Safari y dispositivos Apple requieren pruebas en esos equipos.
