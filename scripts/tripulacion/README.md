# Tripulación modelada

Genera `public/tripulacion/` sin conexión. No interviene en `npm run build`.

1. `sim.py <nemo|gabi|infiesta>`: cuerpo, postura sentada y simulación de la ropa (Blender `bpy` 5.3.1).
2. `bake.py <id>`: gorro, pelo, chaleco, reducción de malla, atlas, pliegues y sombra de contacto.
3. `paint.py <id>`: color, relieve, rugosidad y archivo binario.
4. `lite.py <nemo|gabi>`: versión ligera para las tripulaciones de regata y tráfico.

`compose.py <id>` hace una vista previa. `MAKEHUMAN` apunta a los datos CC0 y `TRIPULACION_TMP` a la carpeta de trabajo. Las caras son originales: salen de los parámetros de `people.py`, no de fotografías.
