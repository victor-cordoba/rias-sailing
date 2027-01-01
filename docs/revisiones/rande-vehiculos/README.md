# El tráfico de Rande desde el agua

A los 28,212 s, un camión rojo cruza por el ala de Vigo. Desde el mar se ve la cabina entre dos tirantes. El canto de la calzada tapa los faros bajos. Al mirar hacia la zaga se distinguen las dos luces rojas de gálibo, por encima de los puntos blancos fijos del pretil.

[![Izquierda, las dos cajas de la revisión anterior. Derecha, cabina y carga nervada. Arriba, mediodía. Abajo, pilotos de noche.](desde-el-mar.webp)](desde-el-mar.webp)

En cada fila coinciden cámara, luz y reloj. A la izquierda está el puente de [`b155dd99`](https://github.com/victor-cordoba/rias-sailing/commit/b155dd99), a la derecha la revisión de los [vehículos](../../../src/rande-vehiculos.ts). Son ampliaciones con la cámara libre y los [estudios de mediodía y noche](../../../src/sky-studies.ts) del juego.

| Vista | Cámara en la cuadrícula del juego | Rumbo | Altura | Campo vertical |
| --- | --- | --- | --- | --- |
| Arriba, mediodía | 42,28782° N · 8,66240° O | 70,49° | 2,30 m | 4,3° |
| Abajo, noche | 42,28929° N · 8,66266° O | 125,28° | 2,35 m | 4,1° |

La [revisión de la calzada](calzada/) muestra cómo cambiaron los báculos, las luces del pretil y la pintura después de estas capturas.

## Desde el tablero

| Fotografía de la AP-9 | Cámara libre del simulador |
| --- | --- |
| [![La calzada central y sus dos pórticos](rande-trafico-joseolgon.jpg)](https://commons.wikimedia.org/?curid=150142548) | [![Tráfico y pórticos desde el acceso sur](calzada.jpg)](calzada.jpg) |

[Rande bridge (3)](https://commons.wikimedia.org/?curid=150142548), Joseolgon, 7 de julio de 2024. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Miniatura de 960 px de Wikimedia Commons, sin retoques.

Los datos EXIF indican 25,7 mm en una Sony DSC-RX100M4, equivalentes a 70 mm. La toma del juego conserva el formato 3∶2 y los 19,46° verticales de esa focal. La posición se estimó a partir de los dos pórticos y el turismo blanco, a 274 m del pilono sur y 3,29 m sobre la rasante.

En las dos imágenes de 960 × 640, la coronación del pilono lejano ronda la fila 310. El travesaño oscuro más próximo queda unos 35 píxeles por encima de la foto. En el simulador aún faltan las marcas viales, los báculos curvos del tablero central y las viviendas de la ladera izquierda. El tráfico es más espaciado.

[![Camión a plena luz y con los faros encendidos de noche, visto desde encima del pretil](cabina.webp)](cabina.webp)

Los turismos miden 4,50 × 1,80 m y los camiones 10 × 2,50 m. Son dimensiones ilustrativas. Los dos perfiles de turismo, los bastidores, las cajas y las cabinas comparten pintura, cristal, gomas y ópticas en dos texturas de 512 × 320. Los faros emiten luz en su superficie al caer la noche. Aún falta proyectar sus haces sobre el asfalto y modelar las ruedas en volumen para primeros planos.

En Chromium con SwiftShader se contaron los píxeles luminosos en cuadrados de 13 × 13 centrados en cada óptica proyectada. En WebGL 2 y WebGPU se obtuvieron 106 y 103 píxeles blancos en los faros de esta vista, y 17 y 39 rojos en los dos gálibos desde el agua. En los cuatro puntos el modelo anterior dio cero. La medición se hizo en los JPEG a 960 × 540 antes de montar las hojas de contacto en FFmpeg.

## Movimiento y escucha

[![Seis instantes consecutivos del paso del camión, de izquierda a derecha y de arriba abajo](paso.webp)](paso.webp)

- El [guion de captura](../../../scripts/qa/rande-vehiculos.mjs) compara el centro de la puerta roja en los píxeles con su proyección desde el bastidor. En seis imágenes espaciadas 1/12 s, el camión avanza 1,50 m entre muestras. Con la cámara fija en WebGL 2 y WebGPU, el centro pasó de 490 a 891 píxeles con un error máximo de un píxel. La prueba recorre fotogramas sueltos.
- Los [ensayos](../../../tests/rande-vehiculos.test.mjs) comprueban los apoyos, la orientación en las curvas, la pausa y la oclusión de las luces. Los camiones de los carriles a 6,55 m y 18 m cruzan la vertical a los 26,756 s y 27,490 s. Con el oído a 2,05 m en el centro del vano, el [sonido](../../../src/rande-audio.ts) tarda aproximadamente 136 y 145 ms en llegar.
- Se mantienen [50 vehículos, sus seis carriles y el mismo reloj](../../../src/rande-traffic.ts). Dos lotes reúnen 2460 triángulos. En total el puente suma 41 996 triángulos en nueve lotes de lejos y 60 220 en diez de cerca, sin contar las pasadas de sombras. En pausa no se reenvían las matrices.

## Repetir la comparación

Desde la raíz y con Chromium disponible. Se puede indicar su ruta con `CHROME_PATH`. Cada ejecución escribe las capturas y `datos.json` con la cámara, hora de simulación, motor, medidas y avisos.

```sh
node --experimental-strip-types --test tests/rande-*.test.mjs tests/bajo-rande-luz.test.mjs
BASE=b155dd99 node scripts/qa/rande-vehiculos.mjs /tmp/rande-antes mar noche faros
node scripts/qa/rande-vehiculos.mjs /tmp/rande-despues
WEBGPU=1 node scripts/qa/rande-vehiculos.mjs /tmp/rande-gpu mar noche faros referencia paso-0 paso-1 paso-2 paso-3 paso-4 paso-5
ffmpeg -framerate 12 -i /tmp/rande-despues/paso-%d.jpg -vf 'scale=480:-2:flags=lanczos,tile=3x2:nb_frames=6:padding=4:color=0x182736' -frames:v 1 -c:v libwebp -quality 93 -compression_level 5 /tmp/rande-despues/paso.webp
```
