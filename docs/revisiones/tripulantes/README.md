# Tripulantes

## Selector en 3D

Capturas de `dist` en Chromium con WebGL 2 por software, hechas con [crew.mjs](../../../scripts/crew.mjs). Todo sale de los modelos del juego, sin fotografías.

| iPhone, 393 × 852 | iPad, 1194 × 834 |
| --- | --- |
| <img src="iphone-infiesta.jpg" alt="Infiesta saluda en el pantalán" width="240"> | ![Infiesta en el pantalán, con el J/80 amarrado](ipad-infiesta.jpg) |
| <img src="iphone-gaspar.jpg" alt="Gaspar asomado junto al pantalán" width="240"> | ![Gaspar asomado junto al pantalán](ipad-gaspar.jpg) |

![iPhone apaisado, con la línea del horizonte en el panel](iphone-apaisado.jpg)

Se pasa de uno en uno, con el nombre en letras enormes detrás de cada persona y su frase debajo. La letra y los colores salen de variables, para ir a juego con la pantalla de inicio. Quedan las versiones anteriores: [flechas y tarjetas](../../pruebas/selector-anterior/) y [retratos en el horizonte](../../pruebas/selector-horizonte/).

El recorrido abre el menú, pasa por varios, repite un saludo, elige y vuelve al barco. Falta medir la fluidez en un iPhone y un iPad reales. `WEBGPU=1` repite el recorrido con WebGPU por software.

## Cuatro maneras de llevar el timón

Estas vistas proceden de los triángulos de la escena y la cámara de tripulante. Se han rasterizado en CPU en V8 con fondo plano, luz aproximada y sin interfaz ni mar. Sirven para ver encuadres y gestos. La luz de los materiales, las sombras y los dispositivos físicos requieren una comprobación aparte.

| Patrón | Maniobra |
| --- | --- |
| ![Capitán Nemo](capitan-nemo.png) | J/80 con prolongador articulado, botavara a −33°. |
| ![Gaby](gaby.png) | Oceanis, manos en la rueda, botavara a 33°. |
| <img src="infiesta.png" alt="Infiesta" width="220"> | ILCA, caña y prolongador a mano en vertical. |
| ![Gaspar](gaspar.png) | J/80, 33°, mirando el nombre de la cadena. |

En la rama de desarrollo, usar **Ajustes → Salida → Tripulante → Ver**. El encuadre sigue a la figura. Los [ensayos de postura](../../../tests/skipper.test.mjs) barren vela, caña y escora, comprueban las manos en ambas ruedas y la altura de la cabeza bajo la botavara. El [guion táctil](../../../scripts/fleet.mjs) recorre las cuatro opciones.

## Selector Regata

Elegido entre los de [cinco opciones](../../pruebas/cinco-opciones/README.md), con las rayas de las bandas quietas.

![Los seis tripulantes en iPhone](regata-iphone.jpg)

![Infiesta en iPad](regata-ipad.jpg)
