# Cuatro maneras de llevar el timón

Estas vistas proceden de los triángulos de la escena y la cámara de tripulante. Se han rasterizado en CPU en V8 con fondo plano, luz aproximada y sin interfaz ni mar. Sirven para ver encuadres y gestos. La luz de los materiales, las sombras y los dispositivos físicos requieren una comprobación aparte.

| Patrón | Maniobra |
| --- | --- |
| ![Capitán Nemo](capitan-nemo.png) | J/80 con prolongador articulado, botavara a −33°. |
| ![Gaby](gaby.png) | Oceanis, manos en la rueda, botavara a 33°. |
| <img src="infiesta.png" alt="Infiesta" width="220"> | ILCA, caña y prolongador a mano en vertical. |
| ![Gaspar](gaspar.png) | J/80, 33°, mirando el nombre de la cadena. |

En la rama de desarrollo, usar **Ajustes → Salida → Tripulante → Ver**. El encuadre sigue a la figura. Los [ensayos de postura](../../../tests/skipper.test.mjs) barren vela, caña y escora, comprueban las manos en ambas ruedas y la altura de la cabeza bajo la botavara. El [guion táctil](../../../scripts/fleet.mjs) recorre las cuatro opciones.
