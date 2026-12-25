# Tripulación modelada

Genera `public/tripulacion/` sin conexión. No interviene en `npm run build`.

1. `sim.py <nemo|capitan|gabi|infiesta|patoso|sito|nico|wilmer>`: cuerpo, postura sentada y simulación de la ropa (Blender `bpy` 5.3.1).
2. `bake.py <id>`: gorro, pelo, chaleco, reducción de malla, atlas, pliegues y sombra de contacto.
3. `paint.py <id>`: color, relieve, rugosidad y archivo binario.
4. `lite.py nemo`: versión ligera para las tripulaciones de regata y tráfico. `gabi-equipo.*` conserva el personaje original del commit 797bd88 y no se regenera: los rivales no llevan caras de amigos.

5. `hands.py <nemo firme|gabi pulgar|infiesta abierta|patoso abierta|capitan firme>`: dedos sueltos y gesto para el selector (`<id>-manos.bin`). Se repite cada vez que se regenera el `.bin` de esa persona. Solo necesita NumPy, SciPy y `MAKEHUMAN`.
6. `drape.py <id>`: vuelve a simular el pantalón y el bajo de la prenda con el cuerpo de pie y lo añade a `<id>-manos.bin`. La ropa del `.bin` se arrugó sentada; de pie se usa esta. Va siempre después de `hands.py`, que escribe el archivo desde cero.
   Los pantalones usan `straight()`, que rellena la pernera hasta un radio dado en la rodilla y en el bajo, y `cuff()`, que abre y corta el bajo a escuadra. Una prenda suelta, como el polar de Infiesta, no sigue la cintura: `fall()` (`cloth.py`) mide cuánto sobresale el pecho por encima de cada punto y le da esa holgura. El bajo se deja libre y se corta a nivel. `resting()` lee de la malla densa la posición en reposo, sin confundir las dos capas de un pliegue.
7. `agarre.py nemo capitan`: centra el punto de agarre en el hueco del puño y lo guarda en la cabecera del `.bin`. Se pasa después de `bake.py`. Los cuerpos con cabeza generada ya salen centrados. `marcas.py`, que usa `paint.py`, borra los logotipos de las zapatillas de MakeHuman, que son fotos de modelos comerciales.

8. `node --experimental-strip-types posturas.mjs <carpeta>` y `capas.py <id> <carpeta>/posturas-<id>.json`: comprueba en 68 posturas del ILCA, el Cat 16 y el J/80 que ninguna capa de ropa atraviesa a la de encima. En Gabi y Patoso ajusta el pantalón y el bajo. En los demás solo recoge el calcetín y el pañuelo. Va siempre al final y una sola vez sobre cada `.bin` recién hecho, porque mueve vértices que `drape.py` necesita en su sitio.

9. `dedos.py <id>`: huesos de cada dedo, sus pesos y cuatro posturas de mano (`<id>-dedos.bin`): el puño del archivo, suelta, cerrada y peineta. El juego gira cada hueso de una postura a otra (`src/crew-fingers.ts`), así que los dedos se doblan por los nudillos. Solo lo pide un gesto (`src/crew-gesture.ts`), y hoy el único es la peineta de la grabadora del tráiler: en la partida no se descarga. Se repite cada vez que se regenera el `.bin`, como `hands.py`, y solo necesita NumPy, SciPy y `MAKEHUMAN`. Una postura nueva se añade en `POSES`: grados de cada falange y hacia dónde apunta el pulgar.

Si se sustituye un `.bin`, borra o regenera su `<id>-manos.bin` y su `<id>-dedos.bin`: sin él, el selector lo muestra con las manos cerradas. Un modelo de otra procedencia necesita el mismo formato y los mismos huesos. Repite después la miniatura.

Para sumar a alguien al selector: `roster` en `src/crew-select.ts`, su saludo en `src/crew-greet.ts`, su estatura en `src/crew-stage.ts`, el bajo de su ropa en `src/crew-stand.ts` y una miniatura `<id>-cara.webp` de 256 px.

`compose.py <id>` hace una vista previa. `MAKEHUMAN` apunta a los datos CC0 y `TRIPULACION_TMP` a la carpeta de trabajo. Nemo y Sito son caras originales. Sito solo sale en Fariña Express: se elige en `pilots`, en `src/express-crew.ts`. Nico y Wílmer (`nico`, `wilmer`) son los dos colombianos del Carallo II, también con cara inventada; sus texturas se guardan a 1024 px. Infiesta, Gabi y Patoso se modelan con los parámetros de `people.py` a partir de cómo son los amigos de León, que dieron su conformidad el 23 de diciembre de 2026. Ninguna fotografía entra en Git ni en la web.

## Caras medidas, pelo y manos

- `ajuste.py <id> <marcas.pkl> <base.npz> <base_lm.npy>` ajusta los mandos de MakeHuman a 468 puntos medidos en fotografías privadas con MediaPipe (Apache 2.0), en local. Las fotos y sus puntos quedan fuera del repositorio. `caras.json` guarda solo los mandos resultantes y un desplazamiento suave.
- `hair.py` hace pelo, barba, cejas y pestañas con tiras estrechas. La franja superior del atlas lleva los mechones, con transparencia; `alphaTest` los recorta en el juego.
- `rig.py` cierra la mano sobre un cilindro de 14,5 mm de radio, el de la caña y la escota. `grip` y `thumb` son su centro y su eje.

## Ventas

Cara medida como la de Sobrina, sobre el mismo cuerpo de mujer, con 1,60 m. En `hair.py`, la clave `long` del estilo lleva sus ajustes: `tip` (hasta dónde baja la melena desde el cuello), `wave` (amplitud y largo de la onda), `part` (cuánto cruzan las raíces la raya, para que no asome piel), `fall`, `sides` y `front` (por debajo de la barbilla cada mechón toma un carril, delante de su hombro o por la espalda, y cuelga pegado al cuerpo hasta la altura de sus puntas), y los colores `fair` y `brow`. Con `swell` (amplitud y largo) los mechones vecinos ondulan casi a la vez y las crestas brillan un poco más; el pelo que nace por delante de las orejas baja junto a la mejilla y el de detrás, por la espalda. Con `tips` la cabeza va de un solo tono y el sol solo aclara las puntas. Sin esas claves el pelo largo sale como el de Sobrina.

Las gafas doradas (`gafas.py`) son una pieza aparte, con diseño propio y sin marca: aros finos algo más anchos que altos, puente, plaquetas y patillas. El plano lo fijan la ceja y la sien; donde estorban la mejilla o la nariz, el aro pasa justo por delante. El alambre lleva un marco transportado a lo largo del camino: con un «arriba» fijo se estrangulaba en los tramos verticales. Quitando `gafas=True` de `people.py` desaparecen sin tocar nada más. `tono` tiñe la piel solo en la vista previa de `compose.py`.

Falta pasarla por `bake.py`, `paint.py`, `hands.py`, `drape.py` y `capas.py`, y elegirle la ropa. No está en el selector.

## Cabezas generadas (Infiesta, Gabi y Grumete Patoso)

Para los tres amigos, la cabeza parte de un modelo 3D hecho por el generador Tripo H3.1 dentro de Higgsfield a partir de un recorte de foto con una sola persona, con su permiso. El original (unos 60 MB), el recorte, los puntos de la cara y los archivos de Blender son privados: no están en Git ni en la web. Lo que sí está es el resultado ligero y estos pasos:

1. `sim.py <id>` y `compose.py <id>`: cuerpo, postura y ropa, sin pelo ni ojos (`MADE`).
2. `cabeza.py <id> <cabeza.glb> <puntos.npy> [triángulos] [lado en px de la imagen de los puntos]`: suelda las costuras, gira y escala la cabeza hasta que sus 468 puntos coinciden con los del cuerpo, quita placas y restos, aligera cara y pelo por separado y reparte de nuevo la textura. `--frente <glb> <png>` saca la vista de frente para medir los puntos. En `people.py`, `corte` es la altura del corte en la garganta y `tope` donde se nivela por detrás: siempre por debajo del pelo de la nuca. Con `gorra`, la visera generada llega en varias hojas rotas y `cuello.sheet` cose una sola encima, con la misma forma.
3. `cabeza_piel.py` (lo usa el anterior): iguala el tono con el cuello y pasa color, relieve y rugosidad al atlas.
4. `bake.py`, `paint.py`, `hands.py` y `drape.py`, como siempre. El atlas mide 2048 × 4096: arriba el cuerpo, abajo la cabeza (`tall: 2`).

Pirata Fracasado sigue los mismos pasos con una cabeza de Hyper3D Rodin Gen-2.5, que mira hacia +Z de su archivo y no hacia +X: `mira='z'` en `people.py` y `cabeza.py --frente <glb> <png> z`. Lleva sombrero y pañuelo hechos por código encima de un pelo con volumen, así que `bajo` (inclinación del ala y grados que baja el pañuelo) aplasta el pelo contra el cráneo bajo la tela y quita el que nadie ve; con `bajo`, solo el corte de la garganta cuenta como borde al igualar la piel, porque el pelo recortado y los labios también quedan abiertos. `tope` deja el pelo de la nuca hasta el cuello, y bajo el sombrero el cráneo del cuerpo base acaba donde empieza ese pelo (`bake.py`). Las gafas (`shades` en `pirata.py`) son de glaciar, con diseño propio y sin marca: lentes redondas de espejo azul, montura negra gruesa, placa que cierra el centro de ceja a nariz y protectores laterales; se apoyan en la cara generada: ojos, cejas, pómulos y nariz. Las lentes van pintadas (cielo, horizonte y mar) y no como metal, para que no se oscurezcan con la luz del juego. Orden completo: `cabeza.py pirata <glb> <puntos.npy>`, `bake.py pirata`, `paint.py pirata`, `hands.py pirata firme`, `drape.py pirata`, `posturas.mjs <carpeta> pirata` y `capas.py pirata <carpeta>/posturas-pirata.json`. Está en `roster` entre Grumete Patoso y Nemo, con su reverencia en `crew-greet.ts` y su miniatura. La camisa va metida bajo el fajín, así que no tiene bajo que cuelgue (`lap` vacío).

Su casaca (`pirata.py`) está cortada como las del siglo XVIII, con piezas de museo como referencia: cuerpo entallado, faldones hasta encima de la rodilla, abanico de pliegues detrás de la costura lateral con su botón, abertura en el centro de la espalda, puños vueltos y botones y ojales hasta abajo. El cuerpo (`coat`) nace de la camisa simulada y `tailor` le plancha las arrugas y le mete el talle. Los faldones (`skirt`) se dibujan con el cuerpo en reposo; su forma (`TOP`, `HEM`, `flare`, `pleat`) está en `pirata_telas.py`, que comparten el sastre y la pintura. `skirt_weights` reparte sus huesos: en el talle van con el cuerpo de la casaca y más abajo cada faldón cuelga de su muslo, nunca de la pierna. `skirts` los sienta con esos mismos pesos y los asienta sobre la casaca, así que el juego los devuelve a su sitio al ponerse de pie. `bake.py` corta la textura de la casaca en delantero, espalda y mangas, y `drape.py` le plancha la espalda de pie, donde la tela pensada para estar sentado se montaba en dientes. Los botones siguen a la tela que tienen debajo.

## Bubba

Bubba navegó por las rías con el dueño del juego y dio su conformidad para aparecer. Mide 1,50 m. Es la primera figura que parte de la base femenina de MakeHuman: `macro(..., sex='female')` en `people.py`. Para que sea una mujer adulta baja y no una figura alta encogida, `talla` fija la estatura y la cabeza que le corresponde (7,2 cabezas, no las 7,8 de la base) sobre la malla original, de modo que ojos y zapatillas la siguen. Caderas, hombros y pecho son los de la base adulta.

Viste camisa blanca de lino con escote en pico y mangas remangadas por encima del codo (`prenda='lino'`), pantalón azul marino y un sombrero de paja de ala caída forrado de oscuro (`BUCKET` y `hats` en `dress.py`), que es una pieza aparte del pelo. El pelo, castaño, va peinado hacia atrás y recogido bajo en la nuca, con mechones rizados sueltos en las sienes, y lleva dos aros dorados pequeños (`hoops` en `ropa.py`). La cara está medida en dos fotografías privadas, las dos de frente y riendo, con `base.py` y `ajuste.py`; `retoque` en `people.py` devuelve la boca a su ancho en reposo. Con `SIN_SOMBRERO=1` se genera sin sombrero, para comparar la cara con las fotos. `ver.mjs <id> <carpeta> cara` la saca de frente, medio lado, perfil y nuca con el material del juego. No está en el selector; su archivo es `public/tripulacion/bubba.bin`, con el id `bubba` en `BodyId`.

Orden: `base.py bubba <carpeta>` y `ajuste.py` si cambia la cara, `sim.py bubba`, `bake.py bubba`, `paint.py bubba`, `hands.py bubba abierta`, `drape.py bubba`, `posturas.mjs <carpeta> bubba` y `capas.py bubba <carpeta>/posturas-bubba.json`, y al final `tapado.py bubba`: su malla conserva la piel de espinillas y pies bajo el pantalón largo y las zapatillas, y con la rodilla doblada asomaba por la pernera.

En `people.py`, `cabeza` guarda los ajustes de cada persona. El sombrero vaquero de Infiesta está en `dress.py`, sin usar. Sin los archivos privados no se pueden repetir los pasos 2 y 3; el juego no los necesita.

## Cuerpos

El esqueleto tiene 163 huesos con pesos profesionales de MakeHuman (CC0), agrupados en 23, con huesos de torsión en brazo, antebrazo y muslo. Es la misma base que usa Anny, de Naver. `limbs()` en `people.py` marca un poco el antebrazo y el brazo. En `rig.py`, quien tiene `cabeza` recibe proporciones humanas: cabeza mayor, hombros más estrechos, menos glúteo y la estatura de `alto`. `paint.py` añade rótula, tendón, tibia y pliegues del codo.

`cuerpo` en `people.py` da a cada persona su musculatura con `flesh(edad, peso, altura, base, músculo, fuerza)`. `rig.py` la aplica solo del cuello para abajo, así que la cara no cambia. `paint.py` marca en la piel el bíceps, el tríceps, el antebrazo, el cúbito, el gemelo, el tendón de Aquiles y los isquiotibiales. `HANG` en `cloth.py` dice cuánto se separa el bajo de la prenda. `pit_open` abre la axila de la manga corta. En `drape.py`, `unfold` alisa el centro del bajo trasero, donde la tela se quedaba vuelta del revés, y se deja sitio al muslo para que el pantalón no asome por la chaqueta al cargar el peso en una pierna. Tras cambiar un cuerpo, repetir las pruebas del saludo y del arnés: dependen de los hombros y de la cintura.

De pie en el Oceanis, `src/crew-stand.ts` cambia por delante el bajo arrugado de la postura sentada por uno que cuelga; necesita `<id>-manos.bin`. Mientras llega se ve el cuerpo sentado normal.

## Sin generador: cara medida sobre cuerpo de mujer (Sobrina)

Sobrina navegó en el viaje original y dio su conformidad. No lleva cabeza generada: su cara sale de los mandos de MakeHuman ajustados a puntos medidos en fotos privadas, como las primeras, sobre un cuerpo de mujer. No está en el selector; es para regatas y tomas.

1. `people.py`: `mujer=True`, `melena=True`, `alto` en metros, `macro(..., sex='female')` y piel `young_caucasian_female`. `rig.py` lleva el cuerpo a esa estatura y `proxy()` hace lo mismo con ojos y zapatos.
2. `base.py <id> <carpeta>`: cabeza neutra de frente, sin perspectiva (`base-<id>.jpg` y `.npz`). Se miden sus 478 puntos y los de dos o tres recortes de la persona (frente y tres cuartos) con MediaPipe, en local; el guion de medir y los recortes quedan fuera del repositorio.
3. `ajuste.py <id> <puntos.pkl> base-<id>.npz base-<id>-lm.npy` escribe sus mandos en `caras.json`. Las fotos sonriendo ensanchan boca y mentón: `retoque`, en `people.py`, corrige a ojo encima del ajuste.
4. `sim.py`, `bake.py`, `paint.py`, `hands.py <id> abierta`, `drape.py`, `dedos.py`, `posturas.mjs <carpeta> <id>` y `capas.py`, como los demás.
5. `node scripts/tripulacion/ver.mjs <id> <carpeta> [cara|cuerpo]`, con `npm run dev` en marcha, la saca sola con el material del juego de frente, medio lado, perfil y nuca. Es la vista que vale para comparar con las fotos: `compose.py <id> caras` es más rápida, pero no pinta el cuero cabelludo.

La melena (`long` en `STYLE`, `hair.py`) son 1500 mechones de 12 tramos, para caber en los 65.536 vértices de una persona. Las raíces junto a la raya nacen al otro lado y tapan la piel (`part`). El pelo sigue el cráneo solo por encima de los ojos; por debajo de la barbilla cada mechón toma un carril, delante de su hombro o por la espalda, y cuelga sobre la ropa hasta la altura de sus puntas (`fall`, `sides`, `front`). Se borra el que cruza la garganta. Usa los mechones gruesos de `pelo.webp`, que de lejos se leen mejor, recorridos de ida y vuelta porque un mechón pintado mide un palmo; uno de cada cuatro lleva debajo una cinta entera y más oscura que hace de fondo. `mane()` en `paint.py` reparte el pelo entre cabeza, cuello y pecho, para que no atraviese los hombros al girar la cabeza. Lleva forro polar crema con ribete azul marino en cuello, puños y bajo, de diseño propio y sin marca.

## Ventas

Sigue los pasos de Sobrina (cara medida, sin cabeza generada): `sim.py ventas`, `bake.py ventas`, `paint.py ventas`, `hands.py ventas abierta`, `drape.py ventas`, `dedos.py ventas`, `posturas.mjs <carpeta> ventas` y `capas.py ventas <carpeta>/posturas-ventas.json`. Mide 1,60 m. Lleva el corte del cortavientos de Gabi, en coral y sin marcas, y pantalón azul marino. El pelo largo es el mismo de Sobrina; lo suyo va en claves propias de `long` en `hair.py` (`swell` para las ondas y el pelo delantero junto a la mejilla, `tips` para las puntas aclaradas, `back` para el ancho de la capa de fondo). Con 1050 mechones se queda en 58.700 triángulos. Las gafas doradas (`gafas.py`) son una pieza aparte: sin `gafas=True` en `people.py` no salen.
