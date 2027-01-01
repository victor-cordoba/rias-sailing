# Modelos de terceros

Cómo entra en el juego un modelo 3D ajeno. Antes de bajarlo: la licencia tiene que permitir redistribuir y modificar (CC0 o CC BY), comprobada en la página del autor, y su ficha va en [ASSETS](../../ASSETS.md) y en [FUENTES](../../public/FUENTES.txt).

1. Guarda el original fuera de Git.
2. Añade su receta en [`recetas.mjs`](recetas.mjs): largo en metros, piezas que sobran (insignias, matrículas), tamaño de las texturas y cuánto se simplifica.
3. Instala las herramientas sin tocar `package.json` y aligéralo:

   ```
   npm i --no-save @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions sharp meshoptimizer
   node scripts/modelos/aligerar.mjs land-rover original.glb public/modelos/land-rover.glb
   ```

   Sale en metros, apoyado en `y=0`, centrado y con el morro o la proa hacia `+Z`.
4. En el juego se pide con `model('nombre')`, de [`src/models.ts`](../../src/models.ts). Llega después del primer fotograma.
5. Mira el resultado con el banco de pruebas, con `npm run dev` en marcha:

   ```
   node scripts/modelos/prueba.mjs prueba-farina /tmp/capturas
   ```

   `prueba-farina` enseña los coches de la playa, `prueba-lancha` las patrulleras, `prueba-planeadora` la planeadora y la moto de agua con su patrón y sus fardos, y `prueba-puerto` los pesqueros de O Berbés y las grúas de Guixar. Con `WEBGPU=1` dibuja con WebGPU.

Para mirar un modelo suelto, sin el juego: `node scripts/modelos/ver.mjs /modelos/guardia-civil.glb /tmp/capturas`.

Una receta puede llevar `retocar`, que trabaja sobre la malla antes de aligerarla: quita trozos sueltos (letras en relieve), reparte pinturas y añade placas con rótulos. Y `rematar`, que trabaja sobre el modelo ya en metros y en su sitio: `banda()` le pega una banda de color que sigue el casco. El material `Banda` conserva algo de color propio de noche en Fariña Express ([express-craft](../../src/express-craft.ts)).

Si el modelo es grande y se ve desde lejos, hazle una versión con menos triángulos. El número es lo que puede moverse la superficie, en metros; a la distancia a la que entra no debe llegar a un píxel:

```
node scripts/modelos/lejos.mjs grua .15
node scripts/modelos/lejos.mjs barca .1
node scripts/modelos/lejos.mjs grua-muelle .12
```

Revisa siempre las texturas ajenas por si traen marcas, matrículas o rótulos reales.

## Barcos amarrados

Los de puertos y fondeos siguen otro camino, porque se ven cientos a la vez: una sola textura por barco y tres niveles de detalle. Hace falta Blender como módulo de Python (`pip install bpy`).

```
python3 scripts/modelos/amarrados/hornear.py <originales> <horneado> velero ferry
node scripts/modelos/amarrados/empaquetar.mjs <horneado> public/modelos/amarrados velero ferry
```

Cada barco tiene su receta en [`recetas.py`](amarrados/recetas.py): índice del original, proa, eslora, calado y qué se pinta. En el juego los coloca [`moored-fleet.ts`](../../src/moored-fleet.ts): cada puerto pide `moor(tipo, eslora, tono)` y el barco cercano sale entero, el de media distancia simplificado y el lejano con unos 260 triángulos.
