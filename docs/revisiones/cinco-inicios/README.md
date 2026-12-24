# Cinco inicios y selectores (23-12-2026)

Pruebas de la mezcla de «La ría» (escena 3D) y «Marejada» (letras gigantes). Son bocetos: nada de esto está en el juego.

| N.º | Nombre | Letra (OFL) | Idea | Entrada al juego |
| --- | --- | --- | --- | --- |
| 1 | Marejada | Anton | Letras altísimas que ondean detrás del barco | La ola se las lleva |
| 2 | Islas | Unbounded 900 | Letras con volumen, de pie en el agua | La cámara pasa entre ellas |
| 3 | Ventanas | Gasoek One | Pared coral con el nombre recortado | Zoom a través de una letra |
| 4 | Regata | Kanit 900 cursiva | Bandas inclinadas y cortes rápidos | Barrido diagonal |
| 5 | Anillo | Bowlby One | El nombre gira en 3D alrededor del barco | El anillo se abre |

- `cinco-opciones.jpg`: lámina con todas.
- `opts.js`: cámara y letras de cada inicio. `five.cjs` y `g3.cjs` graban, `join.sh` une inicio y selector, `sheet.cjs` hace la lámina. Usan rutas temporales (`/tmp`), hay que adaptarlas.
- `gancho-escena.patch`: el único cambio de `src/scene.ts` para grabar, sobre 7c98820.
- Los selectores están en la rama `leon/project-thread-dvyvfl`, con `?estilo=1…5`.
- Vídeos y letras: carpeta del proyecto `logo-colores/cinco-opciones/`.
- Grabado a tamaño iPhone con WebGL por software. Faltan iPad, apaisado, WebGPU y fluidez en un iPhone real.
- `opts4b.js` y `4-regata-sin-bandas.jpg`: variante de la 4 con letras rectas que flotan, sin bandas, según lo que León pidió para el selector.
