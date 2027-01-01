# La lonja de Cangas en pausa

![Fachadas y embarcaciones en la dársena de Cangas](../../../../pruebas/bajo-rande/fotos/cangas-fachadas.jpg)

La fotografía [Cangas. Galiza-45](https://commons.wikimedia.org/?curid=27060737), de Luis Miguel Bugallo Sánchez (Lmbuga), 2013, muestra las viviendas y la línea de árboles detrás del puerto. Se tomó desde otro ángulo. Es una referencia de la densidad del caserío. [Copia reducida](../../../../ASSETS.md) bajo [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).

| Antes de la corrección | Con los datos recibidos en pausa |
| --- | --- |
| ![Lonja y casas del puerto, sin las viviendas del terreno](antes.jpg) | ![La misma lonja con la ladera y el resto del caserío](ahora.jpg) |

Con la cámara quieta, detrás de la cubierta blanca de la lonja faltaba la segunda fila de fachadas. Los dos edificios claros que asoman ahora por el centro ya estaban en el juego. Se veían al volver a mover la cámara. La primera celda basta para explicar el cambio en este encuadre tan estrecho. Para comprobar lo que ocurre en el resto de la escena se han contado las mallas.

## Cómo reproducirlo

1 de enero de 2027, rama `codex/bajo-rande`. Se compara `43d7c2d0` con una copia del mismo código y solo el cambio de la pausa. El [ensayo de navegador](../../../../../scripts/qa/rande-poblacion-pausa.mjs) abre `?vista=lonja` en el juego. Usa los prismáticos, las coordenadas (−4544, −1450) y la calidad Ahorro, a 720 × 440 píxeles en Chromium con WebGL 2 por software. Se retiene solo la entrega al juego de los ficheros `casas-*.bin` hasta que las ortofotos están en pantalla y transcurren 30 turnos sin nuevos dibujos. Los contadores se añaden al módulo que sirve Vite durante la prueba.

Llegan 19 ficheros con 206 celdas. Al procesarlas se retira una que no genera geometría. Una celda puede quedar fuera de alcance o no contener edificios lo bastante altos para verse desde lejos. Se cuenta sobre el conjunto de la escena. Solo una parte entra en el encuadre.

| Comprobación | Antes | Ahora |
| --- | ---: | ---: |
| Celdas con malla tras entregar las listas | 0 | 159 |
| Celdas con geometría visible según la distancia de dibujo | 0 | 146 |
| Triángulos de estas viviendas | 0 | 435 080 |
| Dibujos adicionales hasta estabilizar | 0 | 2 |
| Celdas con malla al forzar después un redibujo | 1 | 159 |

En `43d7c2d0` se esperaron 144 turnos sin que la escena cambiara. La primera malla se construyó al simular un aviso de cambio de tamaño de la ventana. Con la corrección se completó el caserío y después pasaron otros 240 turnos sin un solo dibujo nuevo. Los dos JPEG anteriores a la entrega de datos son idénticos. El JPEG final de la versión corregida coincide también con el que se obtenía forzando un redibujo de la versión anterior.

En la segunda prueba se mantuvieron abiertos por separado los ajustes, la carta, el menú del capitán y el cuadro de paseos. Se cambió su visibilidad desde el ensayo y se esperaron doce turnos por panel. Permanecieron a cero las mallas preparadas en segundo plano. Al cerrar el último panel comenzó la carga. Al reanudar la navegación se contaron tres dibujos seguidos y tres llamadas a la construcción de edificios, una por dibujo.

## Cuándo se vuelve a dibujar

En pausa, [el bucle principal](../../../../../src/main.ts) conserva el último dibujo hasta que cambia la vista, la partida o algún recurso. La llegada de las ortofotos ya se reflejaba en esa comprobación. Los [edificios](../../../../../src/homes.ts) solo se construían al dibujar. Si los datos llegaban tarde y nadie movía la cámara, podían quedarse esperando indefinidamente.

Ahora la recepción de la última lista de la zona habilita la [preparación de casas](../../../../../src/rias-horizonte.ts) en los turnos que el juego deja libres en pausa. Se procesa como máximo una celda por turno. La vista recibe un [aviso de llegada](../../../../../src/arrivals.ts) al preparar las primeras 16 celdas y otro al terminar si hay más cambios visibles. Cuando el lote es corto basta uno. No hay temporizadores ni peticiones nuevas de fotogramas. Si cambia el lugar o se quitan los prismáticos, se usa el alcance de la nueva vista.

En `codex/bajo-rande` pasaron 41 pruebas relacionadas con el caserío, las otras costas y el dibujo. La comprobación en Node con las cuatro [cámaras del caserío](../) y sin los solares reservados del puerto produjo las mismas huellas finales que la navegación. En una copia aislada se ensayó la unión con la lancha. El código conservó el sonido de los motores y su mando. Pasaron TypeScript y 20 pruebas de esa unión.

```sh
node --test tests/rias-horizonte-pausa.test.mjs tests/rias-horizonte.test.mjs tests/homes.test.mjs
node scripts/qa/rande-poblacion-pausa.mjs capturas-pausa
```

Para contrastar otra copia del repositorio se indica su raíz mediante `RANDE_ROOT`. La [prueba de carga](../../../../../tests/rias-horizonte-pausa.test.mjs) también cubre la llegada tardía de una zona abandonada y las celdas que no se dibujan. Las capturas permiten comprobar una vista en reposo. Queda por medir el coste en Safari y en dispositivos físicos.
