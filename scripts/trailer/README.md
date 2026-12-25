# Tráiler

Guiones con los que se graba y se monta el tráiler del juego, toma a toma, desde la propia escena.

- `guion3.py`: reparte las tomas por compases de la canción (2,724 s) y escribe `tomas3.json`, `tomas-p.json` y `montaje3.json`. Lee `prueba.json` (tomas nuevas) y `tomas.json` (tomas de la segunda versión).
- `toma.mjs`: graba una toma con cámara libre, fotograma a fotograma. Usa las claves de `docs/galeria/TOMAS.md` y además `dur`, valores `[inicio, fin]`, `claves` (recorridos de dron), `cara`, `quien`, `giro`, `dcara`, `altura` (cámara que rodea la cara de un tripulante), `avance` (recorre la cubierta) `reloj` (hora del juego, para cuadrar un rayo) y `barca` (la hinchable a la deriva: `proa` y `lado` en metros desde el barco, `rumbo`, `salto` segundos que llevan remando y `quien`, el reparto de sitios; la cámara gira alrededor de ella salvo con `camara:false`).
- `lanza3.sh TAMAÑO CARPETA`: graba en tres carriles las tomas que falten.
- `monta3.py CARPETA SALIDA.mp4`: une las tomas, pone la canción y el rótulo final.
- `hoja.sh`: hoja de contactos para revisar tomas.

Esperan estar copiados en `/tmp/tr`, con `npx vite --port 5191` sirviendo el juego. La canción y el rótulo no están en el repositorio.
