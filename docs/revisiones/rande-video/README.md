# Dos tomas desde la rueda de El Kraken

La cámara va en el Oceanis 34.1. El barco sale de [Bajo Rande](../../../src/bajo-rande.ts) con viento del 175° a 12 nudos y escota a 39°. El [guion](../../../scripts/qa/rande-video.mjs) avanza la física del juego a 60 Hz desde el inicio, incluidos ferris y contactos. No recoloca el casco entre fotogramas. El contador de la toma empieza al llegar al segundo de navegación elegido.

En el primer plano el patrón consulta el compás y levanta la mirada. Al terminar ese gesto sigue el recorrido de cámara de la partida. Las vigas ocultan los vehículos cuando están justo encima. El sonido de los carriles y los dos camiones sigue el reloj del puente y la posición final del oído.

El segundo plano se rueda aparte a media tarde. El sol proyecta el tablero a varios metros del eje. La cámara queda inclinada hacia las manos. Una corrección de timón y su contramaniobra mueven el aro, cambian el agarre y afectan al rumbo. Se usa la entrada de gobierno que recibe el simulador. La prueba táctil del juego se hace por separado.

## Mirar a lo largo del tablero

| [Fotografía del vano original en 2014](https://commons.wikimedia.org/?curid=41954226) | [Ensayo de encuadre con el Oceanis en `1c9f34b5`](intrados.jpg) |
| --- | --- |
| ![Vigas del tablero original, pilas y ladera desde el agua](../../pruebas/bajo-rande/fotos/rande-2014.jpg) | ![Vista a estribor desde la rueda, con los dos tableros laterales y un borde de la vela](intrados.jpg) |

*[Bajo el puente de Rande](https://commons.wikimedia.org/?curid=41954226), juantiagues, 2014, [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/). Copia reducida, sin recorte. [Procedencia y licencias](../../ASSETS.md). El fotograma del juego procede del ensayo de cámara a los 33,97 s de navegación, con WebGPU por software en Chromium 156, calidad Alta y 960 × 540 píxeles.*

El ojo del patrón está a 2,68 m sobre el nivel de referencia del juego, con marea a cero, mirada al 164° y campo vertical de 98°. El casco ha rebasado el eje unos 19,74 m. Desde esa distancia se reconoce el ritmo de los travesaños, pero se distinguen peor las diagonales de la celosía. En la foto, anterior a la ampliación, el apoyo ocupa mucho más espacio. Sirve para comparar cómo convergen las vigas hacia la costa. Las dos franjas de cielo entre los tableros laterales y el central se contrastan mejor con la [estructura de 2021](../rande-audio/).

En la foto se ven fachadas blancas, cubiertas rojizas y manchas de arbolado de distintas alturas. En el ensayo, bajo una luz mucho más baja, las viviendas se confunden con el terreno. El agua del juego forma bandas de brillo más largas y regulares que el oleaje de la foto. Quedan por revisar los perfiles de las casas y el centelleo del mar con una óptica y una iluminación comparables.

## Plano continuo del 1 de enero de 2027

| [0,000 s · la rueda](compas.jpg) | [5,567 s · el tablero entra por arriba](alzar.jpg) |
| --- | --- |
| ![El patrón lleva ambas manos al aro y consulta la bitácora](compas.jpg) | ![El patrón alza la vista por la mayor y descubre las vigas a estribor](alzar.jpg) |

El plano arranca 31,44 m antes del eje. La mayor variación de luz y el giro más rápido de la cámara coinciden en el fotograma 167, a 15,58 m del centro. Al revisar ese intervalo en la hoja de contacto se ve cómo entran en cuadro las vigas mientras sale el compás. Entre dos imágenes consecutivas el ojo se desplaza como máximo 12,05 cm y gira hasta 1,124°. La mirada manual enlaza con la automática a los 7,7 s. El casco cruza el eje a los 11,05 s. La última imagen deja a la vista el apoyo y la ladera.

Se revisaron fotogramas y hojas de contacto. La comprobación automática decodificó las 540 imágenes y las dos pistas completas. Se conservaron las cuatro teselas, sin imágenes planas ni repetidas. Cada imagen corresponde a dos pasos de física. Los 30 fotogramas por segundo describen el MP4. En Cloud, con WebGPU por software, dos núcleos de baja prioridad y otras pruebas en marcha, la precarga llevó 79 s y las imágenes 3.652 s. Queda medir la navegación en dispositivos reales.

### Escucha original y revisiones sobre el mismo plano

La mezcla original vinculaba el filtro de la rodadura al eco del casco. Al comenzar la toma, el barco recibe poco eco y la calzada todavía oculta los vehículos. En 540 imágenes se trazaron 11.934 rayos al centro de los techos situados a menos de 340 m. Todos encontraron primero la estructura. La revisión calcula por carril la diferencia entre el trayecto directo y el que pasa por el canto de la losa. Así se atenúan los agudos antes de entrar en la sombra del puente, sin cambiar la respuesta del casco.

| MP4 de 18 s | SHA-256 del archivo, primeros 12 caracteres | Nivel integrado | Pico verdadero |
| --- | --- | --- | --- |
| Original de `1c9f34b5` | `1174ed024820` | −20,8 LUFS | −10,0 dBTP |
| Con atenuación por calzada en `ca367ad9` | `bcc2a9f6c586` | −20,9 LUFS | −10,3 dBTP |
| Mezcla final con el trayecto oblicuo | `c2940c5c48cd` | −20,9 LUFS | −10,7 dBTP |

Se conservó la misma pista H.264 de 960 × 540 sin recodificar, con idéntica huella de vídeo `e7ec7c0dc043…`. El audio es AAC estéreo a 48 kHz. Para comparar la mezcla original con la definitiva se restó de cada WAV su control sin puente y se midió la energía de los tres primeros segundos con filtros Butterworth de orden 6. La banda de 800 a 1.600 Hz baja 2,90 dB y la de 1.800 a 6.000 Hz baja 3,74 dB. Entre los segundos 8 y 14, la diferencia en ambas bandas queda por debajo de 0,01 dB.

### Del borde de la calzada a la rueda

En los primeros 147 fotogramas el techo queda a un lado. El sonido recorre la diagonal hasta el canto inferior del ala, a 20,24 m del eje. Antes se calculaba solo la distancia vertical. Para comprobar la aproximación se lanzaron 37 rayos por sección, desde la altura del oído hacia la malla. Se tomó la distancia más corta hasta los puntos alcanzados.

| Prueba | Resultado |
| --- | --- |
| Diferencia absoluta frente a la sección muestreada | De 5,62 ms de media y 15,15 ms de máximo a 0,026 y 0,042 ms, respectivamente. |
| Impulso de Web Audio con el oído a 35 m del eje y cota de 2,70 m | Antes se medían 254,81 y 525,38 ms. Ahora los dos retornos llegan a 268,94 y 539,52 ms. En el eje a cota de 2,05 m se conservan los 265,29 y 542,56 ms del [control original](../rande-audio/). |
| Plano completo con movimiento del barco | El retardo calculado cambia como máximo 0,231 ms entre imágenes en el primer retorno y 0,303 ms en el segundo. |
| [Cruce en ambos sentidos](../../../tests/rande-audio-eco.test.mjs) a 2,85 m/s, oído a cota fija de 2,70 m, 30 Hz | En cada ala, desde 44 hasta 11,73 m del eje o al revés, el cambio máximo entre imágenes es 0,2641 ms. Justo en el canto exterior de 21,55 m es 0,0162 ms. Al invertir el recorrido coinciden las 961 parejas de retardos. |

Estas medidas contrastan la síntesis con el modelo del juego. En las 361 posiciones con una superficie directamente encima, la diferencia media frente al rayo vertical es 4,38 ms y alcanza 16,38 ms en las vigas. El cálculo suaviza los cambios de sección para evitar saltos de tono. Falta una grabación estéreo autorizada desde la cubierta, con altura, posición, marea y viento conocidos y una señal reconocible del propio barco. Permitirá contrastar la intensidad y el decaimiento del eco sobre el agua y bajo el acero.

## Seis segundos de gobierno con la costa completa desde la primera imagen

| [Cedeira y sus bateas, fotografía de HombreDHojalata, 2021](https://commons.wikimedia.org/?curid=105303986) | [Cámara en la rueda a los 80 s de navegación](rueda-costa.webp) |
| --- | --- |
| ![Entre los árboles se ven cubiertas de teja y paredes claras](../../pruebas/bajo-rande/fotos/cedeira-bateas.jpg) | ![Oceanis con las dos manos en la rueda y las casas sobre la banda de estribor](rueda-costa.webp) |

La [foto real](../../ASSETS.md) se reproduce con licencia [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Desde la rueda interesa la franja de arbolado entre casas y agua. El ángulo y la luz difieren. Todavía se pierde demasiado detalle de los muros al alejarse.

![Arriba el primer ensayo, abajo el corregido. Izquierda primer fotograma, derecha último fotograma](llegada.png)

El recorte superior izquierdo reveló un fallo del rodaje. Las peticiones de red habían terminado, pero las casas seguían entrando por lotes. Las dos filas se grabaron con el mismo juego en `1b9d8415`, a media tarde. Arriba se arrancaba al terminar la descarga. Abajo se dan 148 turnos a la escena con el reloj quieto antes de capturar. La columna izquierda corresponde a 0 s y la derecha a 5,967 s del vídeo.

- En los 180 pares se compararon posición, orientación, focal, reloj y estado físico del barco. Coinciden. En la segunda toma se mantienen las 90 celdas de casas y los 111.890 triángulos visibles del caserío. El registro está en `assets.homes` y `assets.facades`.
- [Hoja de contacto](rueda-contacto.webp) de la corrección de rumbo y la sombra. Se inspeccionaron fotogramas y la hoja. FFmpeg decodificó los 6 s completos a 30 imágenes por segundo, sin duplicados. H.264 a 960 × 540 y AAC estéreo a 48 kHz. Pico de amplitud 0,258. Primeros doce caracteres del SHA-256 del MP4, `75d5fb831918`.
- Chromium 156, WebGPU por software. La espera previa solo afecta al rodaje. [La carga durante una partida](../rias-horizonte/caserio/) se mide por separado.

## Preparar y repetir

Node.js 24, dependencias del proyecto, Chromium indicado en `CHROME_PATH`, FFmpeg y FFprobe con libx264, AAC y drawtext. Ejecutar desde la raíz. Cada toma abre su propio Vite local, sin vigilancia de cambios. `RANDE_ROOT` permite usar una copia estable del juego con las dependencias ya instaladas. Se guarda una carpeta nueva en cada repetición.

```sh
salida=$(mktemp -d)
export SIZE=960x540 FPS=30 CALIDAD=2 WEBGPU=1
INICIO=16 SEGUNDOS=18 COMPAS=2.2 SUBIDA=5.5 GIRO=-2 ELEVACION=-15 \
  node scripts/qa/rande-video.mjs "$salida/paso" paso
node scripts/qa/rande-video-montar.mjs "$salida/paso"
node scripts/qa/rande-video-trafico.mjs "$salida/paso"
ASENTAR=148 INICIO=80 SEGUNDOS=6 ELEVACION=-11 \
  node scripts/qa/rande-video.mjs "$salida/rueda" rueda
node scripts/qa/rande-video-montar.mjs "$salida/rueda"
```

- `ASENTAR=0` reproduce la primera toma de la rueda. Para comparar el paso original de 18 segundos también se usa cero. El valor por defecto para nuevas tomas es 148.
- `INICIO` y `SEGUNDOS` se dan en segundos. `COMPAS` mantiene la mirada manual durante el tiempo indicado y `SUBIDA` la enlaza suavemente con el recorrido. Con `COMPAS=0` la mirada es la del juego desde el primer instante.
- `GIRO` y `ELEVACION` son grados respecto a la cámara de la rueda. `LUZ` permite fijar la iluminación de la escena. Los valores por defecto son `sunset` en el puente y `afternoon` en el plano del timón.
- `CALIDAD` admite 1.5, 2 o 3. `WEBGPU=1` exige WebGPU. El valor por defecto usa WebGL 2. En Cloud ambos pueden dibujar por software. `FPS` fija la cadencia **del archivo**. A 30 hay dos pasos de física por imagen, a 60 hay uno y a 24 se alternan tres y dos.
- `MUESTRAS=16,18,20,23.7,27.5,33.96` guarda fotos sueltas en los instantes de navegación más próximos al paso de física. Se genera `muestras.json`. El montaje rechaza este modo para evitar presentar fotos discontinuas como un plano secuencia.
- `RANDE_SHA` permite anotar la revisión del juego en el manifiesto y comprobar que coincide al montar. En Linux con CPU compartida, comprobar la afinidad de los hilos de SwiftShader después de crear el dispositivo. Pueden reasignarse al inicializar Chromium.

## Qué comprobar

El rodaje espera al tripulante, las teselas y las texturas antes de guardar la primera imagen. El manifiesto `rodaje.json` identifica las condiciones. `camara.json` registra una entrada por imagen con el reloj, la posición y el giro de la cámara, la distancia al tablero, el estado del barco, los mandos y los ángulos de agarre. `registro.ndjson` conserva esos datos a medida que se dibuja.

El [montaje](../../../scripts/qa/rande-video-montar.mjs) reproduce ese registro en la [prueba de sonido](../rande-audio/README.md). Se generan dos mezclas WAV a 48 kHz en estéreo, una con el puente y otra de control. Solo la primera acompaña al MP4. No se añade música.

Se decodifica el archivo terminado y se comprueban dimensiones, cadencia, número de imágenes, duración de ambas pistas, señal por canal y pico de audio. `continuidad.json` localiza los mayores desplazamientos del ojo, giros, cambios de agarre y diferencias de luminancia entre imágenes consecutivas. Comprueba el contraste mínimo, detecta repeticiones e indica por segundo la diferencia entre canales al aislar el puente. `contacto.jpg` incluye la primera y la última imagen. Los tiempos impresos en la hoja son relativos al comienzo del archivo. Hay que sumar `INICIO` para obtener el reloj del juego.

### Qué se oye desde debajo

Los dos camiones cruzan el centro del vano a los 26,756 y 27,490 s de simulación. La [prueba de oclusión](../../../scripts/qa/rande-video-trafico.mjs) usa la orientación exacta del ojo y la geometría de cada vehículo. Cada fotograma entre los segundos 24 y 30 aporta cinco puntos del techo por camión. En los 180 fotogramas, 1.225 de las 1.800 posiciones caen dentro del campo de visión. Los 1.225 rayos encuentran antes la estructura. Los camiones están ahí, pero desde la rueda los tapa el tablero.

Para revisar solo ese paso, extraer las 180 posiciones de cámara y escuchar la mezcla y su control.

```sh
node -e 'const fs=require("node:fs"),dir=process.argv[1]
const f=JSON.parse(fs.readFileSync(dir+"/camara.json"))
fs.writeFileSync(dir+"/camiones.json",JSON.stringify(f.filter(p=>p.tick>=1440&&p.tick<1800)))' "$salida/paso"
node scripts/qa/rande-audio.mjs "$salida/escucha" "$salida/paso/camiones.json" 30
```

En esta escucha de seis segundos, al restar la mezcla de control, el canal izquierdo domina en el primer segundo por 6,99 dB y el derecho en el último por 6,63 dB. El nivel integrado de la mezcla es de −20,8 LUFS y el pico verdadero de −9,8 dBTP. En el vídeo se sintetiza de nuevo el plano completo para mantener el ambiente y las reflexiones desde el comienzo de la toma.

## El ruido del agua a ambos lados del eje

En la [toma de 26 segundos desde estribor](abrigo/README.md) se distinguen ocho entradas de proa y nueve de popa. [Comparar los dos golpes centrales](abrigo/dos-golpes-ab.wav) al mismo volumen. La prueba usa la cámara de la rueda, el viento que deja pasar la ladera y una fotografía real de la celosía de Rande.
