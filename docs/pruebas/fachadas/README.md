# Desde la marina de Vigo y la escollera de Cangas

Comparación de geometría de la base `d2294fa` y el lote de fachadas. Son proyecciones de diagnóstico por software de las mallas de Three.js. Se utilizó el mismo campo de alturas, el mismo encuadre y muestreo 3 × 3 en cada par. Cielo, agua, vegetación e iluminación tienen una representación simplificada. La comparación de brillos, sombras, reflejos y nitidez de los niveles lejanos requiere el navegador.

## As Avenidas desde la marina

| Antes | Con las nuevas galerías |
| --- | --- |
| ![Torre y paseo con los ventanales anteriores](avenidas-base.png) | ![Torre con paños separados, persianas y balcones a escala](avenidas.png) |

La primera prueba apuntaba al este y el edificio del Náutico ocultaba el frente. El objetivo final está en la torre, entre las dos balconadas. Los bajos se modelan por separado y hay once plantas por encima. Se ve mejor el ritmo de las persianas y los ventanales entre las pilastras.

## Paseo de Cangas

| Antes | Con los huecos a escala |
| --- | --- |
| ![Ventanas repetidas y arbolado en filas](cangas-base.png) | ![Balconadas, galerías y copas con posiciones corregidas](cangas.png) |

Las casas de tres a siete plantas compartían tres filas de ventanas. Las galerías añadían seis, incluso sobre un bajo y dos plantas. Ahora las filas coinciden con los forjados y las balconadas tienen retornos o barandillas abiertas. Se ha deshecho la alineación diagonal de las copas de los árboles. Algunas lomas todavía tapan parte de los locales y la repetición de las cubiertas es visible.

## Repetir la comparación en el juego

| Vista en la rama | Origen del estudio (X, Y, Z en m) | Objetivo (m) | Demora desde el centro |
| --- | --- | --- | --- |
| `?vista=avenidas` | 274, 2.1, 124 | 217.6, 23, 415.2 | 191° |
| `?vista=paseo-cangas` | −4544, 2.1, −1450 | −4790.0, 15, −1710.4 | 317° |

El estudio fija los ojos a 2,1 m sobre el centro del casco y usa aumentos ×3 en 920 × 320. En el juego la posición de los ojos acompaña al patrón. La demora puede variar ligeramente. Con Vite arrancado en 5173 se pueden obtener los dos encuadres con el [guion de planos cercanos](../../../scripts/closeups.mjs).

```sh
node scripts/closeups.mjs avenidas paseo-cangas
WEBGPU=1 node scripts/closeups.mjs avenidas paseo-cangas
```

También se inspeccionaron proyecciones a 393 × 852, 852 × 393, 1194 × 834 y 1440 × 900. Quedan abiertos interfaz, interacción, Safari físico y comparación con fotografías laterales independientes desde el agua. Se consultaron las ortofotos PNOA 5-3 y 4-3 del repositorio, que solo permiten contrastar la planta.

## Apoyo en las laderas

Se recorrieron 29 × 29 puntos por huella girada en los seis distritos de contexto. En la base, 420 de 2236 parcelas mostraban en alguna muestra un hueco superior a 1 cm entre terreno y base. Con el ajuste se conservan 2166 parcelas, 498 con zócalo adicional. En esta muestra ninguna deja ese hueco, se apoya a 1,2 m o menos ni tiene el tejado a menos de 2,1 m del suelo. Se han retirado 70 ubicaciones simuladas. La [prueba permanente](../../../tests/quay-finish.test.mjs) usa 13 × 13 puntos por huella y lee las matrices finales del puerto.

Las 3610 entradas del inventario de obstáculos, incluidos sus contornos, se mantuvieron idénticas antes y después. Los lotes de instancias estáticas y flotantes presentes al construir el puerto pasaron de 99 a 101. La cuenta de triángulos de todos esos lotes, antes del descarte de visibilidad, pasó de 1 049 348 a 1 060 592. No equivale al coste de un fotograma. Las viviendas comparten tres materiales y nueve lotes antes de la carga diferida de Baiona.
