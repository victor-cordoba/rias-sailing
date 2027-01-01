# Cuando desaparece el horizonte

En las pruebas de la 0.45.0 encontramos dos momentos en los que el ILCA pierde la vista de proa o la del tripulante. La simulación sigue corriendo. Estas capturas de Chromium por software conservan el fallo para poder repetirlo. [Tres comparativas de costa con fotografías](../galeria/0.44.0/) · [Registro de imagen y sonido](../../VISUAL_QA.md).

## El salto de Gaspar

[![Aparecen el hocico y la aleta dorsal entre la espuma del costado](gaspar.jpg)](https://commons.wikimedia.org/?curid=4627471)

*Fotografía de o_sarinha_o, [Gaspar (dolphin)](https://commons.wikimedia.org/?curid=4627471), 14 de agosto de 2008, [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/). La ficha de Commons identifica al animal. Se conserva el original. No consta el punto exacto de la toma.*

La línea blanca del casco y la espuma dan la escala. En el simulador el salto cruza la proa. Si la lente queda en la trayectoria del animal, la aleta pasa por delante de toda la escena.

| J/80, 3,03 s | Oceanis 34.1, 8,43 s | ILCA, 8,43 s |
| --- | --- | --- |
| [![La proa mira hacia el salto a contraluz](gaspar-j80.webp)](gaspar-j80.webp) | [![Aparece Gaspar delante de la proa del Oceanis](gaspar-oceanis.webp)](gaspar-oceanis.webp) | [![Una aleta y el vientre tapan el horizonte del ILCA](gaspar-ilca.webp)](gaspar-ilca.webp) |

Son tres casos de [la prueba de navegación](../../../scripts/voyage.mjs) con **Amura** girada 180°. Cambian la luz, el barco y la posición de la lente. Los dos últimos emplean el mismo instante de la prueba. Los tiempos son los que recibe el guion, que también simula el primer paso de 1/60 s. Para comparar el arreglo hay que repetir la última columna con el ILCA al atardecer.

## La botavara delante del rostro

| WebGL 2 a −24° | WebGL 2 a +24° | WebGPU a +24° |
| --- | --- | --- |
| [![El tripulante del ILCA visto desde la banda libre](camara-gl-ilca-crew--24.jpg)](camara-gl-ilca-crew--24.jpg) | [![La mayor y la botavara se interponen desde la otra banda](camara-gl-ilca-crew-24.jpg)](camara-gl-ilca-crew-24.jpg) | [![Se repite la oclusión con WebGPU](camara-gpu-ilca-crew-24.jpg)](camara-gpu-ilca-crew-24.jpg) |

En **Tripulante**, el encuadre inicial queda despejado al cambiar el signo del ángulo de la botavara. La geometría del aparejo corta la línea de mirada en ambos motores. Al corregir la posición inicial hay que conservar la libertad para mirar alrededor. [Cómo se agacha el patrón en un ILCA real](https://commons.wikimedia.org/?curid=110032051).

Con el servidor de desarrollo de esta versión en marcha, ejecutar en una carpeta de pruebas. El [guion de las cámaras](../../../scripts/cameras.mjs) escribe en el directorio de trabajo.

```sh
juego="$PWD"
destino=$(mktemp -d)
cd "$destino"
BOATS=ilca BOOM=-24,24 WEBGPU=0 node "$juego/scripts/cameras.mjs" crew
BOATS=ilca BOOM=-24,24 WEBGPU=1 node "$juego/scripts/cameras.mjs" crew
```

Versión de referencia en [`4a89f978`](https://github.com/victor-cordoba/rias-sailing/commit/4a89f978), huella `5b067e8f97d6`. Los dos ajustes de cámara se estudian por separado en [la rama de trabajo](https://github.com/victor-cordoba/rias-sailing/tree/codex/bajo-rande). Las capturas de esta página corresponden a la versión anterior a esos ajustes.
