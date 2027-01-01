# Cuando se pierde el color de una costa

En las dos tiras se lee de izquierda a derecha la misma tesela. Primero, la ortofoto de la carta. En el centro, la textura que recibió el terreno en la [0.44 en pruebas](https://github.com/victor-cordoba/rias-sailing/commit/41ec9f98) al provocar un fallo al preparar la copia para compresión. A la derecha, la misma prueba tras corregir el préstamo de texturas en una copia aislada.

### Bahía de Roses · Creus · hoja 1-3

[![La costa, las calles y las parcelas de Roses aparecen en la primera y tercera imagen. La de en medio se vuelve magenta](creus.jpg)](creus.jpg)

### Puerto de Eivissa · Ibiza y Formentera · hoja 6-6

[![El puerto de Eivissa pierde el detalle en el mismo viaje de vuelta y lo recupera al separar los formatos](eivissa.jpg)](eivissa.jpg)

*Ortofotos reales del [PNOA de máxima actualidad, IGN](https://pnoa.ign.es/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) scne.es. [Origen y tratamiento en el juego](../../../../GEODATA.md). Aquí se leen sobre un plano de 384 × 384 píxeles por casilla, sin luz ni relieve. El fondo de la zona marítima se toma de la propia tesela. El magenta lo devolvió WebGL 2. No se coloreó a mano.*

## Qué se rompe durante el viaje

La carta puede conservar su foto mientras el paisaje la pierde. Al regresar, una copia de otra textura podía heredar el formato ASTC y los niveles ya consumidos sin identificarse como textura comprimida. Si el navegador necesitaba el formato de reserva RGBA, WebGL 2 devolvía el error 1280. Otro problema aparecía si el barco se alejaba antes de terminar la descarga. En los dos primeros desplazamientos quedaban siete imágenes a tamaño completo en terreno ya lejano.

Para separar las dos causas, el [guion de la prueba](../../../../scripts/qa/rande-terrain.mjs) espera a la imagen concreta de cada casilla y revisa la malla que sigue en escena. Además de contar cargas, lee la imagen dibujada y la compara con la de la carta. En la copia conjunta se usó [el almacén por formato, dimensiones y niveles](../../../../src/photo-pack.ts) también en la costa mediterránea. Al completar cada descarga se volvió a consultar si el barco seguía cerca. La carta conserva la foto entera incluso cuando la malla solo recibe la copia pequeña.

| Regreso a la zona de salida, tercer cuadro | Error RGB medio, antes | Error RGB medio, después | Fotos lejanas aún enteras en los tres desplazamientos |
| --- | ---: | ---: | --- |
| Roses | 135,31 | 0,00 | 7, 7, 0 → 0, 0, 0 |
| Eivissa | 138,46 | 0,00 | 7, 7, 0 → 0, 0, 0 |

El error se calcula antes de guardar el JPEG, en unidades de canal de 0 a 255. Con compresión normal puede haber pequeñas diferencias. En ese control el máximo de las tres rutas fue 2,38. El cero corresponde a la copia sin comprimir.

## Repetición

El 1 de enero de 2027 se comparó el código mediterráneo de `41ec9f98` con una prueba local de integración. En una copia con las dependencias instaladas, se puede apuntar el mismo guion de `8a4810a4` a la carpeta que se quiera comprobar. Cada salida necesita un directorio nuevo.

```sh
RANDE_ROOT="$CARPETA" WEBGPU=0 TARDIAS=1 PRUEBA=alternar \
  node scripts/qa/rande-terrain.mjs "$SALIDA" creus eivissa rias
```

Se completaron ocho muestras por mapa y tres cambios de zona con llegadas tardías. La copia corregida pasó el caso mixto tanto en WebGL 2 como en WebGPU, el caso comprimido normal en WebGL 2 y el de fotos enteras en WebGPU. Se usó Chromium 156 y SwiftShader. El fallo inducido consiste en rechazar la copia con `createImageBitmap` en cuatro de las ocho muestras. Se mantuvieron intactas las descargas, el compresor y las llamadas a la tarjeta.

Estas son comprobaciones de texturas, distintas del [recorrido por el juego](../). El ensayo mediterráneo sigue separado del código de navegación y del dominio público. [Coordinación con navegación](https://github.com/victor-cordoba/rias-sailing/issues/34#issuecomment-8285068604).

[Volver a la partida de las Cíes tras visitar las Medes y Sa Caleta](../mapas/) reúne las fotos reales y las ocho capturas de la prueba táctil en WebGL 2 y WebGPU.
