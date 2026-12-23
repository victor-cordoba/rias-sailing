# Tripulación modelada

Genera `public/tripulacion/` sin conexión. No interviene en `npm run build`.

1. `sim.py <nemo|gabi|infiesta|patoso>`: cuerpo, postura sentada y simulación de la ropa (Blender `bpy` 5.3.1).
2. `bake.py <id>`: gorro, pelo, chaleco, reducción de malla, atlas, pliegues y sombra de contacto.
3. `paint.py <id>`: color, relieve, rugosidad y archivo binario.
4. `lite.py nemo`: versión ligera para las tripulaciones de regata y tráfico. `gabi-equipo.*` conserva el personaje original del commit 3c491f9 y no se regenera: los rivales no llevan caras de amigos.

5. `hands.py <nemo firme|gabi pulgar|infiesta abierta|patoso abierta>`: dedos sueltos y gesto para el selector (`<id>-manos.bin`). Se repite cada vez que se regenera el `.bin` de esa persona. Solo necesita NumPy, SciPy y `MAKEHUMAN`.

Para sumar a alguien al selector: `roster` en `src/crew-select.ts`, su saludo en `src/crew-greet.ts`, su estatura en `src/crew-stage.ts`, el bajo de su ropa en `src/crew-stand.ts` y una miniatura `<id>-cara.webp` de 256 px.

`compose.py <id>` hace una vista previa. `MAKEHUMAN` apunta a los datos CC0 y `TRIPULACION_TMP` a la carpeta de trabajo. Nemo es una cara original. Infiesta, Gabi y Patoso se modelan con los parámetros de `people.py` a partir de cómo son los amigos de León, que dieron su conformidad el 23 de diciembre de 2026. Ninguna fotografía entra en las texturas, en Git ni en la web.
