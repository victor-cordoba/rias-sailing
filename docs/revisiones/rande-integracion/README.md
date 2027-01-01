# Dos barcos y una sola orden de salida

[![Paso en lancha a través de la ría de Vigo con el puente al fondo](../../pruebas/bajo-rande/fotos/rande-lancha.jpg)](https://commons.wikimedia.org/?curid=16994880)

*Fotografía de [juantiagues, 2011](https://commons.wikimedia.org/?curid=16994880), [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/). Muestra la estela y la escala del puente original desde otra embarcación. El tablero se amplió después.*

## Qué ve el patrón

| [La partida de Rande desde la rueda](salida.webp) | [Cambio de cámara en pausa](amura.webp) |
| --- | --- |
| ![Mandos táctiles del Oceanis con la mayor a babor](salida.webp) | ![Vista con la partida en pausa y la lista de cámaras](amura.webp) |

En el ensayo del 1 de enero de 2027, el enlace de Rande inicia la navegación con **El Kraken**, 12 nudos del 175°, la escota a 39° y el sol bajo. Se tocó **Pausa**, se abrió la lista de cámaras y se continuó. Si el enlace contiene además una elección explícita de otro barco, esa elección tiene prioridad. En la motora probamos el selector de velocidad con el dedo y verificamos volante, palanca y punto muerto con el teclado.

Son capturas de una **copia de ensayo local** en Chromium 156 con WebGL 2 por software, ventana táctil de 1024 × 768. No se publicó la función del otro equipo ni se alteraron sus ramas. El [documento de coordinación](../../AGENT_COORDINATION.md) y el [registro compartido](https://github.com/victor-cordoba/rias-sailing/issues/34) recogen el reparto y la base de cada equipo.

## Cómo se comprobó la unión

Se preparó un árbol temporal con las revisiones `f23b725c` de Rande y `73ad1476` de navegación. El [cambio de ferri](https://github.com/victor-cordoba/rias-sailing/commit/c1c94769) de la revisión `95c33c78` era posterior a la base común de la lancha. En el primer ensayo incluimos su modelo y ruta sin su contorno de choque ni su prueba. Falló un caso de los 1.127. Repetimos la prueba con los cuatro archivos de código y prueba de ese cambio juntos. Se mantienen el ferri de Vigo a Cangas y el catamarán de La Savina que eligió el equipo de navegación.

| Punto de unión | Qué se conservó |
| --- | --- |
| `main.ts` | La posición del oído del patrón en la mezcla del puente. La actualización de los fuerabordas y los mandos después de esa mezcla. |
| `scene.ts` | La cámara de rueda y los brazos solo cuando corresponden al Oceanis. La lancha conserva su modelo, su patrón y la ampliación de campo al ganar velocidad. |
| `docs/AGENT_COORDINATION.md` | Las dos tablas y ambos bloques de avisos. Ningún turno de publicación cambia por el ensayo. |

Pasaron los 1.127 casos de Node, los tipos y la compilación de la copia. La huella local `f55cd99597da` identifica ese ensayo. Para comprobar la combinación con revisiones posteriores se vuelve a tomar la punta de cada rama, se revisan los conflictos y se repiten las pruebas sobre el resultado. Para la [prueba de mandos](../../../scripts/qa/rande-juego.mjs), apuntar `BASE` al juego que incluya las dos funciones.

```sh
npm run check
LANCHA=1 SIZE=1024x768 OUT=tmp/prueba-compartida node scripts/qa/rande-juego.mjs
```

La prueba con la lancha se activa de forma explícita para que la prueba de Rande siga funcionando en una rama que solo contiene los veleros.
