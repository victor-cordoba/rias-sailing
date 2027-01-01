# Desde el mar, el monte y el barrio

En la foto de Monteferro, los árboles dibujan una franja continua sobre el granito. En el juego, esa misma ladera parecía recién talada si antes habías navegado por Rodas. Ir directamente a Baiona ocultaba el defecto.

[![Monteferro desde Monterreal, con la roca a la izquierda y los tejados a la derecha](../../../pruebas/bajo-rande/fotos/monteferro.jpg)](https://commons.wikimedia.org/?curid=170672364)

*Fotografía de Joseolgon, 2025. [Castle of Monterreal, Baiona 14](https://commons.wikimedia.org/?curid=170672364) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).*

[![Monteferro en el simulador. Arriba se ven agujas tras visitar Rodas. Abajo se lee la masa de copas](desde-rodas.webp)](desde-rodas.webp)

**Arriba, antes. Abajo, después.** En ambas tomas se llega desde Rodas. Las piedras del borde de la playa necesitan distintas inclinaciones. El generador conservaba el último giro y lo aplicaba a cada árbol nuevo, incluso al cambiar de puerto. En [b43895c8](https://github.com/victor-cordoba/rias-sailing/commit/b43895c8) las copas usan su propia transformación. Se mantienen su lugar y su tamaño.

| Punto de la travesía | Grupos de copas activos | Con el giro heredado antes | Después |
| --- | ---: | ---: | ---: |
| Rodas | 21 060 | 13 701 | 0 |
| Monteferro | 37 814 | 37 814 | 0 |
| Cangas | 87 417 | 87 417 | 0 |

En el encuadre de Monteferro se conservan las 192 llamadas de dibujo, 80 texturas y 793 mil triángulos redondeados. Es un recuento de trabajo gráfico. La velocidad real en un dispositivo depende de su GPU.

## Desde Cangas hacia Vigo

[![Pesquero en primer plano y zonas claras de viviendas entre las manchas de monte de la otra orilla](../../../pruebas/bajo-rande/fotos/vigo-fachadas.jpg)](https://commons.wikimedia.org/?curid=27013260)

*Lmbuga, 2013. [Barco desde Cangas](https://commons.wikimedia.org/?curid=27013260) · [CC BY-SA 3.0][sa3].*

[![Perfil de Vigo, con la ladera original muy clara arriba y el monte diferenciado de las viviendas abajo](cangas-vigo.webp)](cangas-vigo.webp)

El segundo problema se veía incluso sin visitar Rodas. Con el sol de frente, los barrios y el monte se fundían en una capa clara. El [mapa de cobertura](../../../ASSETS.md) aprovecha las posiciones de los árboles y edificios de las 36 parejas de ficheros de la ría. Cada celda mide 32 m. Al alejarnos, el color pasa gradualmente del de las copas cercanas al de la ladera, conservando las manchas claras de las casas.

En la banda del monte situada a la izquierda de Vigo, el valor medio de color sRGB pasa de (125, 135, 120) a (95, 109, 112). Se mantienen 168 086 triángulos de caserío. Se puede comprobar la diferencia al [llegar también aquí desde Rodas](despues-rodas-cangas.webp).

## Desde el Náutico hacia Cangas

[![Cangas se extiende sobre la orilla, al pie de un monte cubierto de árboles](../../../pruebas/bajo-rande/fotos/cangas-panorama.jpg)](https://commons.wikimedia.org/?curid=9896127)

*Iago Pillado, 2008. [Cangas do Morrazo](https://commons.wikimedia.org/?curid=9896127) · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/).*

[![Al despejarse el tono verde pálido se distinguen las casas a media ladera en Cangas](nautico-cangas.webp)](nautico-cangas.webp)

Las fotografías ayudan a comparar la silueta, la densidad y la separación entre tejados y copas. Las horas, las cámaras y los años de las fotografías son distintos de los de la simulación. Los dos fotogramas de cada tira sí comparten cámara, barco, luz y reloj.

## Qué cambia al fondo

| Sitio | Fotografía real | Simulador, antes arriba y después debajo |
| --- | --- | --- |
| Rande | [![El puente de Rande desde San Simón](../../../pruebas/bajo-rande/fotos/rande-san-simon.jpg)](https://commons.wikimedia.org/?curid=201448171) | [![Laderas durante la aproximación al puente](aproximacion.webp)](aproximacion.webp) |
| Monteferro, llegada directa | [![La península desde el castillo](../../../pruebas/bajo-rande/fotos/monteferro.jpg)](https://commons.wikimedia.org/?curid=170672364) | [![La llegada directa, sin el giro de las rocas](monteferro.webp)](monteferro.webp) |
| Baiona | [![Línea de la muralla de Monterreal](../../../pruebas/bajo-rande/fotos/monterreal.jpg)](https://commons.wikimedia.org/?curid=54907094) | [![La ladera detrás de la muralla, antes y después](baiona.webp)](baiona.webp) |

Rande desde San Simón, Bene Riobó, 2026, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Monteferro, Joseolgon, licencia indicada arriba. Monterreal, joselomba, 2012, [CC BY-SA 3.0][sa3]. Todas las fotos proceden de Wikimedia Commons. La aproximación del juego va en sentido contrario a la foto desde San Simón.

En las cinco comparaciones de cobertura las bandas de cielo y agua conservaron los valores de los píxeles de control. El efecto en Monteferro y Baiona es pequeño al acercarse. Queda por mejorar la repetición de las copas a distancia de paseo y las fachadas individuales desde el agua.

## Repetir los dos experimentos

Se usó la versión `8b74c338` con cambios aislados por prueba. En una copia de trabajo con Node 24, Chromium, FFmpeg y `npm ci`, ejecutar desde la rama actual. La captura usa el programa de pruebas de la rama y carga el juego desde la carpeta temporal.

```sh
set -eu
salida=$(mktemp -d)
juego="$salida/juego"
git worktree add --detach "$juego" 8b74c338
ln -s "$PWD/node_modules" "$juego/node_modules"
export RANDE_ROOT="$juego" WEBGPU=0 PINTADAS=3 ASENTAR=148 CALIDAD=2 SIZE=960x540
serie() {
  node scripts/qa/rande-referencias.mjs "$salida/$1" cangas-vigo nautico-cangas aproximacion monteferro baiona
}
serie control
git -C "$juego" restore --source=6eb700e6 -- src/land-cover.ts src/trees.ts src/rias-horizonte-monte.ts public/geodata/rias-ladera.webp
serie cobertura
node scripts/qa/rande-ladera.mjs "$salida/control" "$salida/cobertura" "$salida/mapa"
node scripts/qa/rande-referencias.mjs "$salida/ruta0" rodas monteferro cangas-vigo
git -C "$juego" restore --source=b43895c8 -- src/woodland.ts
node scripts/qa/rande-referencias.mjs "$salida/ruta1" rodas monteferro cangas-vigo
node scripts/qa/rande-ladera.mjs "$salida/ruta0" "$salida/ruta1" "$salida/ruta" monteferro cangas-vigo
node --test tests/rias-horizonte-troncos.test.mjs tests/rias-horizonte-monte.test.mjs
```

La segunda ruta se recorre en una sola sesión por versión. La clave `canopy` en cada JSON cuenta las transformaciones. El orden de las cámaras importa. El comparador rechaza tomas con distinta cámara, hora o cantidad de viviendas visibles.

[sa3]: https://creativecommons.org/licenses/by-sa/3.0/
