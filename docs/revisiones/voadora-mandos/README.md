# A Voadora · El volante en crujía

Desde la cámara de popa, la marca naranja del volante apunta a la lancha. La velocidad queda a la izquierda. El botón **Limitador** sobre la palanca muestra el tope elegido. Tócalo para cambiarlo y vuelve a tocarlo, o toca fuera, para cerrar el menú sin elegir otro límite.

![El volante se centra debajo de la popa y el limitador muestra 70 kn sobre la palanca](centrado.webp)

## Dos puestos de gobierno reales

| Timón y mandos de la Alkyone | Puesto abierto en Friedrichshafen |
| --- | --- |
| [![Volante y mando de motor separados en la consola de la Alkyone](alkyone.jpg)](alkyone.jpg) | [![Volante con aro de acero y palanca a su derecha entre los dos asientos](interboot.jpg)](interboot.jpg) |

En [la Alkyone](https://commons.wikimedia.org/?curid=122501719), Antti Leppänen, 2022, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), se aprecia la distancia entre la rueda y la empuñadura. La [lancha de Interboot](https://commons.wikimedia.org/?curid=139942975), MB-one, 2023, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), deja la palanca al alcance de la mano derecha. Las dos fotografías proceden de Wikimedia Commons. Sirven para estudiar la disposición de los mandos. El selector de velocidad es una ayuda del juego.

## Qué ha cambiado

| Antes · el volante a babor | Ahora · el tope abierto |
| --- | --- |
| [![Volante a la izquierda y tres topes siempre visibles junto al motor](antes.webp)](antes.webp) | [![Volante en el centro y tres topes abiertos sobre el motor](limites.webp)](limites.webp) |

En una ventana de 1194 × 834 píxeles, el eje de la rueda pasa de 110 a 597 píxeles desde la izquierda. El aro se mantiene en el centro de la pantalla aunque los márgenes de seguridad de los dos lados sean distintos. La escala de la palanca y la curva de aceleración son las de la entrega de navegación.

| Con el teléfono vertical | Al girar el teléfono |
| --- | --- |
| [![El menú se abre hacia arriba](vertical.webp)](vertical.webp) | [![Con poco alto, las opciones se despliegan al lado de la palanca](horizontal.webp)](horizontal.webp) |

**Paseo** deja el tope en 30 nudos, **A fondo** en 70 y **Volando** conserva el símbolo ∞ de la lancha. El último es un modo de juego acelerado. La marcha atrás conserva su propio límite. Al elegir otra opción, la palanca se queda en su posición y cambia la velocidad que se le pide al motor. Para cancelar un toque, retira el dedo de la opción antes de soltar.

Con teclado, pulsa Intro sobre el botón, elige con ↑ o ↓ y confirma con Intro. Esc cierra el desplegable y devuelve el foco al botón. Con el menú cerrado, las flechas y la N vuelven a gobernar la lancha.

## Prueba del 1 de enero de 2027

En `codex/voadora-mandos`, [eeab27fc](https://github.com/victor-cordoba/rias-sailing/commit/eeab27fc), sobre la entrega [73ad1476](https://github.com/victor-cordoba/rias-sailing/commit/73ad1476). Las capturas de la ría son del juego en Chromium con WebGL 2 por software. Son instantes distintos de navegación. La foto del barco azul y la de la Alkyone son las referencias reales.

Al llevar la rueda con un dedo, Chromium suprimía el clic del segundo. Ahora se comprueba que el segundo dedo se levanta en el mismo botón. La prueba aislada cubre el uso de dos dedos en la rueda y en el acelerador, abrir con el segundo dedo, cancelar un toque, seleccionar los tres topes, recuperar el foco y mantener el punto muerto. Se comprobaron ocho tamaños de 320 × 568 a 1440 × 900. Las áreas de pulsación del limitador y de cada opción miden al menos 44 píxeles de alto.

[![El desplegable se abre junto a la palanca y deja espacio para girar con el otro pulgar](paisaje.webp)](paisaje.webp)

En 667 × 375 el eje de la rueda quedó a 333,5 píxeles del borde izquierdo. La captura muestra la apertura lateral para pantallas bajas. Con el primer dedo girando se puede cambiar la velocidad con el segundo o retirar ese dedo sin confirmar. Se comprobó sobre el juego en Chromium 156, con WebGL 2 a 667 × 375 y WebGPU a 844 × 390, ambos por software.

En `bc4f97a0` se corrigió la lectura del velocímetro. Entre 1,10 y 1,45 nudos el número grande sigue en 1, pero la lectura en km/h debe pasar de 2 a 3. En `bac6ee00` se separó el indicador de los tres botones y se repitieron los ocho tamaños. En el [ensayo conjunto con Rande](https://github.com/victor-cordoba/rias-sailing/tree/codex/bajo-rande/docs/revisiones/rande-integracion) también se comprobó el cambio a Volando y la vuelta a punto muerto.

Con `npm run dev` en una terminal, ejecuta en otra desde la raíz de la rama.

```sh
node --test tests/engine-lever.test.mjs tests/launch.test.mjs
AISLAR=1 OUT=/tmp/voadora-mandos node scripts/qa/voadora-mandos.mjs
VISTAS="1194x834 390x844 844x390" OUT=/tmp/voadora-mar node scripts/qa/voadora-mandos.mjs
```

La prueba rápida carga el HTML del juego y los módulos originales de la palanca y el volante sin renderizar la costa. La última orden arranca la navegación real. Las capturas de la maqueta aislada quedan fuera de esta ficha. Queda por contrastar el tacto en Safari en un dispositivo físico.
