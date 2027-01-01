# El reflejo de una pila de Rande

| Fotografía desde el agua, antes de la ampliación | Simulador, con los dos tableros laterales |
| --- | --- |
| [![El travesaño y las pilas se reflejan a ambos lados del vano](../../pruebas/bajo-rande/fotos/rande-2014.jpg)](https://commons.wikimedia.org/?curid=41954226) | [![La luz que baja por los dos fustes reaparece entre las olas](eje.jpg)](eje.jpg) |

*[Bajo el puente de Rande](https://commons.wikimedia.org/?curid=41954226), juantiagues, 2014, [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/). La cámara del juego mira hacia Chapela desde 130 m de la pila. La foto orienta la composición. Cambian la luz, la distancia y la época del puente. [Otra foto después de la ampliación](../rande-estructura/).*

La sombra y la imagen devuelta por el agua tienen movimientos distintos. La sombra cae donde el tablero corta el paso al sol. Al mover la cabeza sigue sobre la misma agua. El reflejo depende de la dirección de la mirada y de la pendiente de cada ola.

## Sin mover la cámara

| Antes, `c2b151c5` | Ahora, `c89ecbb8` |
| --- | --- |
| [![Bajo las patas del pilono la luz se pierde en surcos horizontales](pierna-antes.jpg)](pierna-antes.jpg) | [![Dos franjas claras se deshacen al acercarse al ojo](pierna.jpg)](pierna.jpg) |
| [![Plano abierto sin lectura clara del reflejo del tablero](eje-antes.jpg)](eje-antes.jpg) | [![El reflejo del tablero continúa la dirección de los dos apoyos](eje.jpg)](eje.jpg) |

21 de junio de 2026 a las 12:30 UTC del juego, segundo 27. Viento de 4,2 kn del 175°, marea cero y ojos a 2,42 m sobre el agua en reposo. Campo vertical de 38° en la primera fila y 54° en la segunda. Chromium con WebGL 2, 800 × 600, calidad 2. El [mismo guion](../../../scripts/qa/rande-espejo.mjs) fija el encuadre y el oleaje.

El cálculo anterior muestreaba la imagen de la estructura en los vértices del mar. Ahora cada fragmento del agua cercana consulta una [forma simplificada de la pila y la carretera](../../../src/rande-espejo.ts). La sombra sigue teniendo su propio cálculo. Se conserva el camino de Ahorro y el de Cine.

## Cuánto se parece la forma reflejada

El [ensayo de agua plana](../../../scripts/qa/rande-espejo-medidas.mjs) compara dos siluetas de 480 × 320. Una se obtiene con un espejo de la geometría 3D y la otra con el cálculo de intersecciones del agua. Dividimos el área que comparten por la que cubre una u otra. Un 100 % indicaría contornos idénticos en esa vista. El ensayo no evalúa el realismo de la luz ni la velocidad en un teléfono.

| Vista | Primera aproximación | Ajuste en WebGL 2 | Ajuste en WebGPU |
| --- | ---: | ---: | ---: |
| Eje | 86,6 % | 89,4 % | 89,3 % |
| Pie del fuste | 87,6 % | 89,5 % | 89,5 % |
| Pila | 90,1 % | 96,6 % | 96,6 % |
| Canal | 89,5 % | 88,4 % | 88,4 % |
| Rasante | 84,0 % | 87,6 % | 87,6 % |
| Mirada atrás | 78,8 % | 82,2 % | 82,2 % |
| Cimbra | 69,7 % | 88,8 % | 88,8 % |

La coincidencia del canal bajó 1,1 puntos. El mayor avance está pegado a la pila. Aún faltan partes de la silueta entre el tablero y los apoyos. Las cuatro protecciones de hormigón de la primera foto se estudian por separado.

[Primera aproximación](mascaras-1.json) · [Medidas WebGL 2](mascaras-2.json) · [Medidas WebGPU](mascaras-2gpu.json)

```sh
ESPEJO=1 CALIDAD=2 SIZE=800x600 WEBGPU=0 node scripts/qa/rande-referencias.mjs /tmp/rande-agua eje pierna
WEBGPU=0 node scripts/qa/rande-espejo-medidas.mjs /tmp/rande-mascara-gl
WEBGPU=1 node scripts/qa/rande-espejo-medidas.mjs /tmp/rande-mascara-gpu
```
