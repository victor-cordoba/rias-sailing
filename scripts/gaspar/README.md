# Gaspar modelado

Genera `public/gaspar/` sin conexión. No interviene en `npm run build`.

`python build.py` necesita `bpy` 5.3.1, `scikit-image`, `scipy` y `Pillow`. Se puede repetir un solo paso con `parts [pieza]`, `bake` o `paint`. `GASPAR_TMP` apunta a la carpeta de trabajo.

- `shape.py`: cuerpo, boca, ojos y pliegues como distancias con signo.
- `kit.py`: gorra, gafas, cadena, placa, altavoz y dientes.
- `paint.py`: color, relieve, rugosidad y archivo binario.

El aspecto sigue la imagen de referencia que aportó León. Ningún píxel de ella entra en las texturas, en Git ni en la web. El altavoz lleva la marca propia RÍAS.
