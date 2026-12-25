# Tráiler

Guiones con los que se graba y se monta el tráiler del juego, toma a toma, desde la propia escena.

- `guion3.py`: reparte las tomas por compases de la canción (2,724 s) y escribe `tomas3.json`, `tomas-p.json` y `montaje3.json`. Lee `prueba.json` (tomas nuevas) y `tomas.json` (tomas de la segunda versión).
- `toma.mjs`: graba una toma con cámara libre, fotograma a fotograma. Usa las claves de `docs/galeria/TOMAS.md` y además `dur`, valores `[inicio, fin]`, `claves` (recorridos de dron), `cara`, `quien`, `giro`, `dcara`, `altura` (cámara que rodea la cara de un tripulante), `avance` (recorre la cubierta) `reloj` (hora del juego, para cuadrar un rayo) y `barca` (la hinchable a la deriva: `proa` y `lado` en metros desde el barco, `rumbo`, `salto` segundos que llevan remando y `quien`, el reparto de sitios; la cámara gira alrededor de ella salvo con `camara:false`).
- `lanza3.sh TAMAÑO CARPETA`: graba en tres carriles las tomas que falten.
- `monta3.py CARPETA SALIDA.mp4`: une las tomas, pone la canción y el rótulo final.
- `hoja.sh`: hoja de contactos para revisar tomas.

Esperan estar copiados en `/tmp/tr`, con `npx vite --port 5191` sirviendo el juego. La canción y el rótulo no están en el repositorio.

## Cuarta versión, la definitiva

La que está en [docs/trailer](../../docs/trailer/README.md). Lo de arriba sigue valiendo para la tercera.

- `guion4.py`: como `guion3.py`, con 82 fotogramas de apertura antes de que entre la canción. Lee `t5.json` y escribe `tomas4.json` (las tomas que hay que grabar) y `montaje4.json` (el orden, con el fotograma de entrada de cada una).
- `toma4.mjs`: la grabadora con la que se rodó, `OUT=f4 node scripts/trailer/toma4.mjs tomas4.json nombre`. Añade a `toma.mjs` las claves `sobre`, `gaspar` (salto del delfín), `farina` (una toma de Fariña Express), `flota` (más barcos en regata) y `tintes` (velas teñidas); estas dos últimas solo existen aquí, no en el juego. Con `DOBLE=nemo:otra` sirve los archivos de otra figura en lugar de los de Nemo, para grabar a quien no está en el selector. No entiende `barca`: esa toma (`tomas-barca4.json`) se graba con `toma.mjs`.
- `toma-con-peineta.mjs` y `tomas-p4.json`: las dos tomas del gesto, con la cámara atada al barco (`abordo`). El gesto llegó a `main` con la 0.30.0, pero solo lo pide la grabadora: en la partida nadie lo hace.
- `sonido4.mjs montaje4.json juego4.wav`: el sonido del juego para cada toma, sin altavoces. `SEMILLA` fija el azar y `GAVIOTAS` sube las gaviotas.
- `monta4.py SALIDA.mp4 [ancho alto]`: une las tomas, pone la canción, el sonido del juego por debajo y el rótulo final. Espera a su lado las carpetas de imágenes `v2/`, `v3/` y `f4/`, la canción y el rótulo.

`toma4.mjs`, `toma-con-peineta.mjs` y `sonido4.mjs` se lanzan desde la raíz del repositorio. Probado solo con WebGL por software; a 1920 × 1080 cada fotograma tarda entre dos y cuatro segundos.
