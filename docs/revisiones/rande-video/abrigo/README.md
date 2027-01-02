# Cuando la proa vuelve a tocar el agua

[Escuchar dos entradas de proa con auriculares](dos-golpes-ab.wav) · [Contactos por fotograma](contactos.csv) · [Medida global](resumen.json)

Los primeros 2,8 s llevan la mezcla del rodaje. Tras 0,4 s de silencio, vuelve a pasar exactamente el mismo barco. La diferencia se oye cuando la proa vuelve a entrar en el agua, en el grave del casco y en el agua que corre hacia popa. Se conserva el volumen de las dos tomas. El tráfico y los retornos del puente siguen su recorrido.

| Fotografía real desde el agua | El Kraken, a 12,20 s del inicio del plano |
| --- | --- |
| [![Perfil de la celosía de Rande visto desde abajo](../../../pruebas/0.45.0/dominio/rande-inferior.jpg)](https://commons.wikimedia.org/?curid=456497) | ![Luz de tarde en la mayor y vigas en sombra, con la ladera detrás](eje.jpg) |

*Foto de [Txo](https://commons.wikimedia.org/?curid=456497), dominio público. La autopista se amplió después de la toma. El ángulo de cámara y la hora también difieren. La referencia sirve para leer la altura y el entramado inferior.*

## Un solo paso

![Secuencia de la rueda al vano y salida al otro lado del tablero](contacto.jpg)

La cámara parte del puesto de estribor del Oceanis 34.1. El plano dura 26 s de los 24 a los 50 s de la simulación. Empieza mirando 25° hacia abajo. Tras 3 s se alza a lo largo de 8 s y sigue la cara inferior de la carretera. El cruce del eje cae en el fotograma 366, a menos de tres centímetros de la sección de referencia. La rueda va centrada. [La maniobra de giro se comprueba aparte](../README.md#seis-segundos-de-gobierno-con-la-costa-completa-desde-la-primera-imagen).

Los 780 fotogramas se dibujaron en Chromium 156 con WebGL 2 por software, a 1.280 × 720, calidad 2 y viento con abrigo del relieve, en [`9f81dac8`](https://github.com/victor-cordoba/rias-sailing/commit/9f81dac8). Los 30 fotogramas por segundo corresponden al archivo exportado. El render fue fuera de tiempo real. Se añadió la mezcla de [`b40ff725`](https://github.com/victor-cordoba/rias-sailing/commit/b40ff725) al mismo flujo de vídeo H.264, conservado byte a byte. Se calcularon los contactos de la toma anterior repitiendo su física a 60 Hz y contrastando la posición de los ojos en los 780 pasos grabados. El error máximo fue inferior a una billonésima de metro.

## Tres comprobaciones

**Movimiento.** La comprobación automática de la secuencia completa dio cero fotogramas repetidos. El máximo movimiento del ojo es 10,23 cm entre fotogramas y el de la mirada 1,015°. En las [16 muestras del giro](giro.jpg) de 7,13 a 8,53 s la vista se levanta hacia la mayor sin un corte. La prueba visual es por fotogramas seleccionados.

**Entorno.** Las dos manos y 91 grupos de casas están cargados desde el principio. Se pasó de 108.122 a 107.824 triángulos de fachada al atravesar un umbral de visibilidad. En [los cuatro fotogramas del cambio](ladera.jpg), 440 a 443, el borde de la ladera permanece continuo. Falta comprobar la misma zona en un iPad real.

**Sonido.** Ocho entradas de proa y nueve de popa. Cada impulso procede del contacto que ya se utiliza para dibujar el agua. A los 10,733 y 12,700 s del vídeo, la energía de los primeros 150 ms sube 1,134 y 1,054 dB. En el conjunto del plano solo sube 0,111 dB. El pico verdadero del MP4 con AAC estéreo de 48 kHz es −10,2 dBTP. Antes del primer contacto, a 3,533 s, la diferencia queda dentro de una unidad de PCM de 16 bits. Una segunda mezcla sin impulsos reprodujo los mismos valores de la tabla a tres decimales.

## Reproducir el ensayo

Hace falta el entorno indicado en [Preparar y repetir](../README.md#preparar-y-repetir). Usar una carpeta nueva. El análisis crea una mezcla sin los contactos de ola con la misma cámara y semilla, compara ventanas de 150 ms y entrega el CSV, el resumen y el WAV estéreo.

```sh
salida=$(mktemp -d)
export ABRIGO=1 INICIO=24 SEGUNDOS=26 CALIDAD=2 SIZE=1280x720 FPS=30
export COMPAS=3 ELEVACION=-25 SUBIDA=8 WEBGPU=0 ASENTAR=148
node scripts/qa/rande-video.mjs "$salida/paso" paso
node scripts/qa/rande-video-montar.mjs "$salida/paso"
node scripts/qa/rande-contactos.mjs "$salida/paso" "$salida/comparacion"
```

El código de [los dos impulsos](../../../../src/ola-sonido.ts) evita repetir un contacto al pausar. El [análisis](../../../../scripts/qa/rande-contactos.mjs) también admite como tercer argumento una referencia PCM previa del mismo rodaje. La validez de la comparación exige conservar el encuadre, el tiempo y la semilla.
