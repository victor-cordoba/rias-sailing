# Las cuatro señales de Rande

Al entrar desde Vigo se ven dos destellos rojos a babor y dos verdes a estribor. Al acercarte a Domaio, busca los peldaños en el lado de tierra de la defensa. En la primera prueba llegaban por debajo de la superficie.

| Fotografía desde Domaio, 2021 | Primera versión | Escala corregida |
| --- | --- | --- |
| [![Los montantes dejan una franja de hormigón a la vista](fotos/escala-hombredhojalata.png)](https://commons.wikimedia.org/?curid=105304001) | [![La escala se pierde dentro del agua](antes/marca-escala.jpg)](antes/marca-escala.jpg) | [![La escala termina en la franja de marea](webgl/marca-escala.jpg)](webgl/marca-escala.jpg) |

*Recorte de [Ponte de Rande en maio de 2021](https://commons.wikimedia.org/?curid=105304001), HombreDHojalata, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). [Mediciones, vuelos del IGN y ficha de las luces](fuentes.md).*

Bajo la escala quedan unos 35 de los 101 píxeles de pared visibles en la foto. Al aplicar esa proporción a una coronación a 4,10 m salen 1,42 m. En el juego se pasa de 16 a 11 peldaños. La marea, la perspectiva y el desenfoque limitan la precisión. Las otras tres escalas siguen esta referencia por analogía.

## La superficie a la luz del día

| Vista | Foto anterior a la ampliación | Arcilla | Juego |
| --- | --- | --- | --- |
| Domaio hacia Vigo | [![Bastidor rojo de 2010](fotos/oeste-farrangallo.png)](https://commons.wikimedia.org/?curid=52986598) | [![Óptica y zócalo en gris](arcilla/marca-norte.jpg)](arcilla/marca-norte.jpg) | [![Señal de babor con esmalte rojo](webgpu/marca-norte.jpg)](webgpu/marca-norte.jpg) |
| Redondela hacia Vigo | [![La marca de estribor en 2014](fotos/sur-juantiagues.png)](https://commons.wikimedia.org/?curid=41954226) | [![La cara que mira al canal](arcilla/marca-sur.jpg)](arcilla/marca-sur.jpg) | [![La marca verde asoma sobre la coronación](webgpu/marca-sur.jpg)](webgpu/marca-sur.jpg) |

*Recortes de [Rande bajo el puente](https://commons.wikimedia.org/?curid=52986598), farrangallo, 2010, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) y [Bajo el puente de Rande](https://commons.wikimedia.org/?curid=41954226), juantiagues, 2014, [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/). En esos años había plataformas hacia el canal. Los vuelos posteriores a las obras y la foto de 2021 guiaron la reconstrucción.*

En la pared verde, mira la junta vertical. El parche rectangular del antiguo apoyo daba la impresión de una puerta sumergida. Ahora la mancha pierde intensidad hacia los bordes. En el poste rojo, la pintura cambia junto a la tapa y el pie, donde el agua se escurre. Las estrías de la lente se atenúan con la distancia para evitar parpadeos.

| Misma cámara en WebGL 2 | [Primera versión](https://github.com/victor-cordoba/rias-sailing/commit/47072191) | [Ajuste de materiales y escala](https://github.com/victor-cordoba/rias-sailing/commit/37aa712b) |
| --- | --- | --- |
| Domaio a mediodía | [![Domaio a mediodía · antes](antes/marca-norte.jpg)](antes/marca-norte.jpg) | [![Domaio a mediodía · webgl](webgl/marca-norte.jpg)](webgl/marca-norte.jpg) |
| Redondela y la junta | [![Redondela y la junta · antes](antes/marca-sur.jpg)](antes/marca-sur.jpg) | [![Redondela y la junta · webgl](webgl/marca-sur.jpg)](webgl/marca-sur.jpg) |
| Domaio con luz rasante | [![Domaio con luz rasante · antes](antes/marca-sol.jpg)](antes/marca-sol.jpg) | [![Domaio con luz rasante · webgl](webgl/marca-sol.jpg)](webgl/marca-sol.jpg) |
| La huella del apoyo | [![La huella del apoyo · antes](antes/esquina.jpg)](antes/esquina.jpg) | [![La huella del apoyo · webgl](webgl/esquina.jpg)](webgl/esquina.jpg) |
| La base sobre la losa | [![La base sobre la losa · antes](antes/coronacion.jpg)](antes/coronacion.jpg) | [![La base sobre la losa · webgl](webgl/coronacion.jpg)](webgl/coronacion.jpg) |

Las tomas de [la esquina](webgpu/esquina.jpg) y del [poste a la puesta de sol](webgpu/marca-sol.jpg) repiten el encuadre con WebGPU.

## Dos instantes de la misma noche

La [carta y la escena](../../../../src/rande-balizas-site.ts) comparten las posiciones, los colores, el periodo de un segundo y la altura focal. El alcance nominal de 5 millas procede del inventario portuario. Las cuatro fases coinciden por decisión de simulación. El reparto de 0,3 s de luz y 0,7 s de oscuridad queda pendiente de observación. Esta recreación es para jugar.

| Cámara WebGPU | 27,12 s | 27,62 s |
| --- | --- | --- |
| Domaio | [![centelleo en norte](webgpu/centelleo-norte.jpg)](webgpu/centelleo-norte.jpg) | [![eclipse en norte](webgpu/eclipse-norte.jpg)](webgpu/eclipse-norte.jpg) |
| Redondela | [![centelleo en sur](webgpu/centelleo-sur.jpg)](webgpu/centelleo-sur.jpg) | [![eclipse en sur](webgpu/eclipse-sur.jpg)](webgpu/eclipse-sur.jpg) |
| Aproximación desde Vigo | [![centelleo en entrada](webgpu/centelleo-entrada.jpg)](webgpu/centelleo-entrada.jpg) | [![eclipse en entrada](webgpu/eclipse-entrada.jpg)](webgpu/eclipse-entrada.jpg) |

Desde un punto situado 455 m antes del eje del tablero, con los ojos a 2,42 m y 41° de campo vertical, proyectamos cada óptica en la imagen. El [control](../../../../scripts/qa/rande-balizas.mjs) busca la mayor variación de su canal de color dentro de un radio de tres píxeles. Las cifras son valores de imagen de 0 a 255. La exposición y el JPEG influyen en ellas.

| Referencia | Color | WebGL 2, [luz](webgl/centelleo-entrada.jpg) → [oscuridad](webgl/eclipse-entrada.jpg) | WebGPU, [luz](webgpu/centelleo-entrada.jpg) → [oscuridad](webgpu/eclipse-entrada.jpg) |
| --- | --- | ---: | ---: |
| 05100 | Rojo | 255 → 23 | 255 → 25 |
| 05105 | Rojo | 255 → 4 | 255 → 8 |
| 05110 | Verde | 245 → 11 | 255 → 16 |
| 05115 | Verde | 255 → 10 | 255 → 11 |

En los primeros planos de [babor](webgl/centelleo-norte.jpg) y [estribor](webgl/centelleo-sur.jpg), el núcleo se satura. Por eso se comprueba también que el halo conserve el color. En la fase de oscuridad siguen visibles las lentes [roja](webgl/eclipse-norte.jpg) y [verde](webgl/eclipse-sur.jpg).

## Repetir la comprobación

El [acabado](../../../../src/rande-balizas.ts) comparte el mosaico de 128 × 128 del puente. Las cuatro señales juntas bajan de 1.840 a 1.664 triángulos cerca y de 344 a 336 lejos. Se mantienen los diez dibujos del puente de cerca y nueve a distancia. Las tomas a 960 × 640 proceden de Chromium con WebGL 2 y WebGPU por software. Queda por medir el coste en hardware móvil.

```sh
node --test tests/rande-balizas.test.mjs tests/rande-cimentacion.test.mjs
for motor in 0 1
do
  fotos="/tmp/luces-rande-$motor"
  CIMIENTOS=1 SIZE=960x640 CALIDAD=2 WEBGPU=$motor ASENTAR=16 PINTADAS=4 node scripts/qa/rande-referencias.mjs "$fotos" marca-escala marca-norte marca-sur marca-sol esquina coronacion centelleo-norte eclipse-norte centelleo-sur eclipse-sur centelleo-entrada eclipse-entrada
  for sitio in entrada norte sur
  do
    node scripts/qa/rande-balizas.mjs "$fotos" "$sitio"
  done
done
```

[Volver a los cimientos del puente](../README.md) · [Escala en WebGPU](webgpu/marca-escala.jpg) · [Escala en gris](arcilla/marca-escala.jpg)
