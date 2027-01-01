# Comandos, variables y direcciones

Con qué se lanza cada cosa. El orden en que se usan al publicar está en [PUBLICAR](PUBLICAR.md); la instalación, en [DESARROLLO](DESARROLLO.md).

## Comandos de npm

| Comando | Qué hace |
| --- | --- |
| `npm ci` | Instala las dependencias exactas del bloqueo |
| `npm run dev` | Sirve el código fuente en `http://127.0.0.1:5173` |
| `npm test` | Pruebas de Node de [tests](../tests/) |
| `npm run check` | Lo mismo que `npm run build`: pruebas, tipos, compilación en `dist` y [verify-dist.mjs](../scripts/verify-dist.mjs), que escribe la versión en la página y `dist/version.json` |
| `npm run preview` | Sirve `dist` en `http://127.0.0.1:4173` |

Una sola prueba: `node --experimental-strip-types --test tests/sim.test.mjs`.

## Suites de navegador

Todas usan Chromium con WebGL 2 por software. Las de `dist` necesitan `npm run preview` en marcha y las de desarrollo, `npm run dev`.

| Guion | Sirve de | Qué recorre | Opciones |
| --- | --- | --- | --- |
| [browser.mjs](../scripts/browser.mjs) | Los dos | Mandos, cámaras, carta y prismáticos en móvil, tableta y escritorio | `mandos`, `tableta` o `islas`. Sin nada, las tres |
| [lens.mjs](../scripts/lens.mjs) | WebGL | Prismáticos en móvil: pellizco, teclas − y + y mirar con un dedo | Ninguno |
| [voyage.mjs](../scripts/voyage.mjs) | Desarrollo | Travesías, paseos y Fariña con mandos sintéticos | |
| [crossing.mjs](../scripts/crossing.mjs) | `dist` | Vigo a Cangas y vuelta | |
| [fleet.mjs](../scripts/fleet.mjs) | `dist` | Cambio de barco, regata y entrada a Fariña | `--cat16`. Es la más larga: en una máquina lenta necesita más espera |
| [rescue.mjs](../scripts/rescue.mjs) | `dist` | Vuelco y adrizado con el dedo | |
| [crew.mjs](../scripts/crew.mjs) | `dist` | Selector de tripulantes | `ancho alto`, `WEBGPU=1` |
| [mapas/vistas.mjs](../scripts/mapas/vistas.mjs) | Desarrollo | Capturas con la cámara donde se pida en Cap de Creus o Ibiza, para compararlas con fotos reales | `vistas.json carpeta [vista…]`, `MAPA=eivissa`, `SIZE`, `WEBGPU=1`, `CALIDAD`, `ESPERA` |
| [mapas/cambio.mjs](../scripts/mapas/cambio.mjs) | `dist` | Cambia de mapa desde Ajustes, zarpa en Cap de Creus y en Ibiza, vuelve a las Rías y comprueba que su travesía sigue guardada | `carpeta ancho alto`, `WEBGPU=1`, `SALIDA=dirección` |
| [berth-free.mjs](../scripts/berth-free.mjs) | Desarrollo | Un alumno amarra en navegación libre en Vigo o Baiona, recarga la página, sigue amarrado y sale | `puerto:banda:barco`, `SIZE`, `DPR`, `PLAZO`, `SHOTS=carpeta`, `WEBGPU=1`, `SOLO=amarrado`. Necesita `NODE_OPTIONS=--experimental-strip-types` en Node 22 |
| [anchor.mjs](../scripts/anchor.mjs) | Desarrollo | Un alumno fondea en Rodas por proa, por popa o con las dos anclas, obedeciendo los avisos, y después las leva | `proa`, `popa` o `dos`, `SIZE`, `BARCO=oceanis`, `SITIO=x,z`, `PLAZO`, `SHOTS=carpeta`, `WEBGPU=1`, `RELOJ=1` si no hay tarjeta gráfica. Necesita `NODE_OPTIONS=--experimental-strip-types` en Node 22 |
| [per/alumno.mjs](../scripts/per/alumno.mjs) | Desarrollo | Un alumno hace las lecciones de la unidad 1 del entrenamiento PER y el test, y comprueba que el progreso se guarda. Sin gráfica, por tramos | `ancho alto`, `WEBGPU=1`, `FALLOS=1`, `CAPTURAS=carpeta`, `TODAS=1`, `SOLO=lección`, `DESDE=lección`, `HASTA=lección` (o `test`), `BARCO` |
| [per/cruces.mjs](../scripts/per/cruces.mjs) | Desarrollo | Un alumno hace las seis lecciones de preferencias de paso del entrenamiento PER, comprueba que el otro barco y los botones se ven y que el progreso se guarda. Sin gráfica, lección a lección | `ancho alto`, `WEBGPU=1`, `FALLOS=1`, `CAPTURAS=carpeta`, `TODAS=1`, `SOLO=lección`, `DESDE=lección`, `ESPERA=ms`, `BARCO` |
| [per/cruces-video.mjs](../scripts/per/cruces-video.mjs) | Desarrollo | Graba un cruce de cada lección fotograma a fotograma, con el reloj de la página a paso fijo, para montar el vídeo con ffmpeg | `carpeta fps`, `LECCIONES=motor,canal`, `WEBGPU=1` |
| [per/marcas.mjs](../scripts/per/marcas.mjs) | Desarrollo | Un alumno hace las lecciones de marcas de día, pitadas y señales en la niebla, y comprueba que el barco, su marca y su señal están a la vista | `ancho alto`, `WEBGPU=1`, `FALLOS=1`, `SONIDO=1`, `CAPTURAS=carpeta`, `TODAS=1`, `SOLO=lección`, `ESCALA=2` |
| [estrellas/alumno.mjs](../scripts/estrellas/alumno.mjs) | Desarrollo | Un alumno hace las cinco lecciones de «Guiarse por las estrellas», gobierna con los dos botones y comprueba que el progreso se guarda | `ancho alto`, `WEBGPU=1`, `FALLOS=1`, `CAPTURAS=`, `DESDE=`, `HASTA=`, `PASO=`, `DPR=` |
| [estrellas/video.mjs](../scripts/estrellas/video.mjs) | Desarrollo | Graba una escena de esas lecciones fotograma a fotograma, para montar el vídeo con ffmpeg | `carpeta carro\|giro\|gobernar`, `CADENCIA=`, `WEBGPU=1` |
| [per/carta.mjs](../scripts/per/carta.mjs) | Desarrollo | Un alumno hace las diez lecciones de carta: arrastra cruz, compás, regla y demoras, y toma dos a bordo. Entero tarda unos minutos; por partes, con `SOLO` | `ancho alto`, `WEBGPU=1`, `FALLOS=1`, `AGUJA=1`, `CAPTURAS=carpeta`, `ESCALA=2`, `SOLO=lección,lección`, `TRAZA=1`, `BARCO` |
| [per/carta-video.mjs](../scripts/per/carta-video.mjs) | Desarrollo | Graba las lecciones de carta fotograma a fotograma, con el dedo dibujado, para montar el vídeo con ffmpeg | `carpeta fps`, `PARTE=carta`, `PARTE=aguja` o `PARTE=abordo`, `AGUJA=1` |
| [per/noche.mjs](../scripts/per/noche.mjs) | Desarrollo | Un alumno hace las seis lecciones de navegación nocturna y la travesía obedeciendo el texto, y comprueba que la luz preguntada se ve y que el progreso se guarda. Con WebGPU por software, lección a lección | `ancho alto`, `WEBGPU=1`, `FALLOS=1`, `CAPTURAS=carpeta`, `TODAS=1`, `SOLO=lección` |
| [per/noche-video.mjs](../scripts/per/noche-video.mjs) | Desarrollo | Graba una parte de la navegación nocturna fotograma a fotograma, para montar el vídeo con ffmpeg | `carpeta parte fps`, con `faros`, `cardinales`, `barcos`, `cruces` o `travesia` |
| [tiempo/brisa.mjs](../scripts/tiempo/brisa.mjs) | Desarrollo | Brisa de mar, terral, tiempo real encendido, salida de la regata y primer tramo de un paseo | Carpeta de capturas. `SOLO=free`, `race` o `tour`, `WEBGPU=1` |
| [title.mjs](../scripts/title.mjs) | `dist` | Pantalla de inicio | `ancho alto`, `WEBGPU=1` |
| [chart-departure.mjs](../scripts/chart-departure.mjs) | `dist` | Elegir salida en la carta | |
| [cameras.mjs](../scripts/cameras.mjs) | Desarrollo | Cada cámara en cada barco | Cámaras: `aboard`, `helm`, `bow`, `crew`, `boat`, `rig`. `BOATS`, `SIZE`, `CREW`, `BOOM`, `LOOK`, `WEBGPU=1` |
| [closeups.mjs](../scripts/closeups.mjs) | Desarrollo | Primeros planos de costa y de herrajes | Nombres de vista, `WEBGPU=1` |
| [qa/regata-spinnaker.mjs](../scripts/qa/regata-spinnaker.mjs) | Desarrollo | Una manga entera en el juego real: un alumno que solo lee la pantalla gobierna, iza el spinnaker tras A, lo pasa en B y lo arría en meta | Carpeta de capturas. `SIZE`, `MINUTES`, `WEBGPU=1`. Por software tarda más de media hora |

La navegación sin navegador se prueba con `node scripts/geo/passage.mjs`.

## Variables de entorno

| Variable | Para qué | Si no se pone |
| --- | --- | --- |
| `CHROME_PATH` | Ejecutable de Chromium o Chrome | `/usr/bin/google-chrome` |
| `RIA_DEV_PORT` | Puerto del servidor de desarrollo | 5173; 5191 en los guiones de la galería |
| `WEBGPU=1` | Dibuja con WebGPU por software en vez de WebGL 2 | WebGL 2 |
| `SIZE` | Tamaño de la ventana, `390x844` | El de cada guion |
| `BOATS` | Barcos de `cameras.mjs`, separados por comas | `j80,ilca,cat16,oceanis` |
| `BOOM` | Ángulos de botavara de `cameras.mjs` | `-24,24` |
| `OUT` | Carpeta de salida de la galería, para probar sin tocar `docs/galeria` | `docs/galeria` |
| `CALIDAD` | Calidad gráfica de las fotos de la galería | 3, que es Cine |

### WebGPU por software

`WEBGPU=1` lanza Chromium con `--headless=new --enable-unsafe-webgpu --enable-unsafe-swiftshader --use-webgpu-adapter=swiftshader --enable-features=Vulkan --use-vulkan=swiftshader --use-angle=vulkan`. Para un recorrido propio, lanza Chromium con esas opciones y abre el juego sin `?motor=webgl`. Es lo más parecido a Safari que hay sin un iPhone: detecta sombreadores rechazados y fotogramas en negro. No mide fluidez.

En una página con el juego hay tres lienzos y el último es la carta. Para capturar la escena, usa `body>canvas`.

## Direcciones del juego

Valen en local y en la web publicada. Un enlace con parámetros abre siempre lo que indica y no toca la travesía guardada.

| Parámetro | Valores | Qué abre |
| --- | --- | --- |
| `?barco=` | `j80`, `oceanis`, `ilca`, `cat16`, `lancha` | Ese barco. `lancha` es A Voadora, la escondida |
| `?tripulante=` | `capitan`, `gabi`, `infiesta`, `patoso`, `nemo`, `gaspar` y los que añada [skipper.ts](../src/skipper.ts) | Ese patrón |
| `?experiencia=rande` | | [Bajo Rande](JUGAR.md). Entra gobernando el Oceanis al atardecer, con la cámara en Rueda |
| `?vista=` | `barco`, `aparejo`, `tripulante`, y las de costa: `vigo`, `lonja`, `rande`, `rodas`, `faro`, `baiona`, `pinta`, `monteferro`, `guixar`, `avenidas`, `samil`, `toralla`, `coruxo`… La lista entera está en [chart-sight.ts](../src/chart-sight.ts) | Una salida en pausa mirando a esa referencia. Una vista desconocida abre Vigo |
| `?modo=` | `regata`, `vuelco`, `farina` | Regata, práctica de vuelco o Fariña Express |
| `?trapecio=doble` | | El Cat 16 con los dos al trapecio |
| `?avistamiento=` | `gaspar`, `arroaces`, `orcas`, `orcas-ataque`, `barca` | Esa visita desde el principio. `orcas` son las mansas y `orcas-ataque`, las que van al timón; `barca`, la hinchable a la deriva, en cuanto haya agua libre |
| `?averia=` | `via`, `electrico`, `niebla` | Ese contratiempo a los seis segundos de navegar, desde la boca de la ría |
| `?calidad=cine` | | Calidad Cine, sin tocar la preferencia guardada |
| `?motor=webgl` | | Fuerza WebGL 2 aunque haya WebGPU |
| `?texturas=enteras` | | Sube las fotos sin comprimir, para comparar o si una se viera mal |
| `?resolucion=auto` | | Deja que la resolución se ajuste sola también en un navegador automatizado |
| `?medir` | Segundos por tramo, 11 si no se dice, hasta 300 | Medidor de fluidez |

Se combinan con `&`: `?barco=j80&vista=barco&calidad=cine`.

### Medir la fluidez

`/?medir` recorre Vigo, Rodas y la regata en Ahorro, Equilibrada y Cine, sin ajuste de resolución, y al terminar ofrece **Compartir** el resultado. Tarda algo más de dos minutos con el móvil quieto. Con la batería en ahorro, el iPhone no pasa de 30 imágenes por segundo. Es la única medida de fluidez que vale: las de un navegador por software no cuentan.

## Capturas y fotos

| Para | Guion |
| --- | --- |
| Comprobación táctil de [Bajo Rande](pruebas/bajo-rande/) | `node scripts/qa/rande-juego.mjs` con `BASE=http://127.0.0.1:4173/` en la compilación o el servidor de desarrollo por defecto. Admite `SIZE=390x844`, `OUT`, `WEBGPU=1` y `LANCHA=1` para probar también los mandos de A Voadora |
| WebGPU antes de publicar | Con la vista previa activa, `node scripts/qa/rande-entrega.mjs`. Acepta nombres sueltos como `noche gaspar san-simon`. Sin argumentos recorre 15 paradas y guarda los lienzos con `entrega.json`. Admite `BASE`, `OUT`, `SIZE` y `CHROME_PATH`. [Ejemplos y fotografías reales](pruebas/0.45.0/) |
| Versión y ficheros servidos | Tras compilar, `node scripts/qa/entrega-web.mjs` lee el dominio público. Con `BASE=http://127.0.0.1:4173/` comprueba la vista previa. Se pueden añadir rutas del paquete sin red como argumentos, sin consulta de versión. Compara el contenido con `dist` y comprueba la versión al principio y al final |
| Galería | `scripts/galeria/fotos.mjs`, `juego.mjs` e `indice.mjs`. Pasos en [PUBLICAR](PUBLICAR.md#galería) |
| Amanecer, niebla y tormenta | `scripts/tiempo/video.mjs` saca los fotogramas de cada cielo con cámara libre; `WEBGPU=1` lo pasa con WebGPU. `TOMAS=archivo.json` da a `fotos.mjs` otra lista de tomas para pruebas. `CLOCK=41.8` empieza la toma en ese segundo del reloj, para caer en un rayo. `BANCO=1` echa encima el banco de niebla súbita (de 0 a 1) sobre ese cielo. `scripts/tiempo/sonido.mjs` calcula en un WAV el sonido del juego para esos mismos segundos, con sus truenos |
| Astrolabio | `scripts/per/astrolabio.mjs` pasa las cinco pruebas con un alumno simulado (`DESDE=`, `SOLO=1`, `MEDIDAS=1`, `FALLOS=1`, `CAPTURAS=`, `WEBGPU=1`); `scripts/per/astrolabio-video.mjs carpeta leccion` graba una medida |
| Tiempo real de la ría | `scripts/tiempo/real.mjs [carpeta]`, con el juego en desarrollo, enciende la opción con un parte de mentira, comprueba mandos y avisos, salta a Muros, cruza una linde y la apaga; `WEBGPU=1` lo pasa con WebGPU. No gasta peticiones a MeteoSIX |
| Firmamento | `scripts/cielo/firmamento.mjs [carpeta]`, con el juego en desarrollo, recorre la pantalla en un móvil, toca estrellas y guarda capturas; `WEBGPU=1` lo pasa con WebGPU y guarda además el lienzo solo. `ANCHO`, `ALTO` y `ESCALA` cambian la pantalla. `scripts/cielo/catalogo.mjs carpeta` rehace el catálogo. `scripts/cielo/tiempo-real.mjs carpeta momento [nombre]` enseña la noche con el tiempo real en el momento que se pida y comprueba cómo la llama Ajustes |
| Luz sobre el barco y la tripulación | `scripts/luz/video.mjs` saca los fotogramas de tres tomas (`cerca`, `lejos`, `banera`) para comparar un antes y un ahora. `LUZ` elige el cielo (`sunset` si no se dice) y `BARCO`, el barco (`j80`). También `TOMAS`, `FRAMES`, `AZ`, `RUMBO`, `WEBGPU=1` |
| Vistas fijas de Cap de Creus o Ibiza, con la hora del reloj | `scripts/mapas/vistas-reloj.mjs mapa vistas.json carpeta [nombres]`, con el juego en desarrollo, guarda una captura por cámara para comparar con fotos. `SIZE`, `CALIDAD`, `ESPERA`, `WEBGPU=1`; en cada vista, `ojo`, `mira`, `fov`, `luz` y `reloj` |
| Fotos de las salidas en Ajustes | [scripts/ajustes/fotos.mjs](../scripts/ajustes/fotos.mjs) |
| Banco de pruebas de un modelo de terceros | [scripts/modelos/prueba.mjs](../scripts/modelos/prueba.mjs), con `CHROMIUM`, `ESPERA` y `WEBGPU`. Pasos en [su guía](../scripts/modelos/README.md) |
| Bañeras y marcas de los barcos | [scripts/blender/cockpits.mjs](../scripts/blender/cockpits.mjs) y [marks.mjs](../scripts/blender/marks.mjs) |
| Tripulación: cuerpos, ropa y posturas | [scripts/tripulacion](../scripts/tripulacion/README.md) |

Las fotos para enseñar se hacen a 1600 × 900 en calidad Cine. Para una prueba rápida, `SIZE=800x450 CALIDAD=1.5 OUT=/tmp/prueba`.

## Procesos largos

Las suites completas y la galería duran más que una orden normal. Lánzalas separadas de la terminal, con su registro en un archivo, y consulta el registro por tandas. Un proceso atado a la terminal muere si se corta la sesión.
