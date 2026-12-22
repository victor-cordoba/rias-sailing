# A ras de cubierta

Mismo viento y misma cámara en cada pareja. En las imágenes de la izquierda el tubo se pierde dentro del foque. A la derecha se ve el borde inferior de la vela apoyado hacia dentro. Cámara en metros del barco, proa en Z negativa.

| Antes | Balcón y foque revisados |
|---|---|
| ![J/80 · tubos atravesando la vela](marina-old-fore-j80.png) | ![J/80 · entrada del paño](marina-new-fore-j80.png) |
| ![Oceanis · montantes y botalón](marina-old-fore-cruiser.png) | ![Oceanis · hueco sobre botalón](marina-new-fore-cruiser.png) |

## Popa

| J/80 · estribor desde la bañera | J/80 · babor desde fuera |
|---|---|
| ![Pasamanos curvado y cable de guardamancebos](aft-j80.png) | ![Salvavidas de herradura y soporte](buoy-outside.png) |

![Oceanis · espejo de popa](buoy-oceanis.png)

Son renders de inspección por CPU con mallas Three.js. El fondo liso y los materiales simplificados permiten examinar las uniones. Faltan las comprobaciones de brillo, sombras, paños, entorno y reflejos del navegador.

| Encuadre | Ojo | Referencia | Campo vertical |
|---|---|---|---|
| J/80, proa | (−2,1 · 1,86 · −4,47) | (0,02 · 1,04 · −3,49) | 35° |
| Oceanis, proa | (−2,1 · 2,25 · −5,71) | (−0,23 · 1,54 · −4,47) | 33° |
| J/80, bañera | (0,76 · 2,10 · 2,53) | (0,87 · 0,64 · 4,36) | 40° |
| J/80, popa | (−1,66 · 1,65 · 5,43) | (−0,571 · 0,964 · 4,03) | 34° |
| Oceanis, popa | (1,58 · 2,17 · 6,52) | (1,04 · 1,44 · 4,93) | 32° |

Repetir con ambas amuras, 33° de mayor y carga relativa de 0,7. La [prueba geométrica](../../../tests/guards.test.mjs) recorre también los extremos de apertura. Estas aproximaciones no sustituyen las dimensiones de los fabricantes ni una simulación de paños por elementos finitos.
