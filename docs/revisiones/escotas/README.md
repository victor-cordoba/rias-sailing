# Del foque al winche

Prueba geométrica de los dos reenvíos y el tambor. La trenza conserva un paso de 48 mm y llega a la primera vuelta fija del winche. La polea orienta su eje con los dos ramales. Las cotas de los herrajes se estiman para el juego.

| J/80 | Oceanis |
|---|---|
| ![Salida de la polea de cubierta y reenvío de estribor](paso-1.png) | ![Recorrido azul hacia el winche de estribor](paso-2.png) |
| ![Soporte acodado, garganta y pasador del carro del crucero](paso-3.png) | ![Retorno de babor del crucero](paso-4.png) |

Las cuatro vistas proceden de los triángulos de Three.js rasterizados en CPU a 620 × 352. La iluminación de control omite los reflejos del entorno, sombras y posprocesado de Cine. Falta el contraste en el navegador.

En el barrido de 85 posiciones de botavara con dos cargas por barco se revisaron ambos ramales frente a las piezas fijas. La primera pasada encontró roces contra la pestaña inferior y el soporte del crucero. La segunda, tras escalonar la base y desviar el soporte, no detectó ninguno con radio de control de 5,96 mm. El barrido excluye el contacto previsto de la unión y los elementos móviles. [Las pruebas](../../../tests/ropework.test.mjs) recorren también las dos amuras del foque acuartelado, la garganta, las normales y el paso de la trenza. Las líneas representan la maniobra, todavía falta manipularla por pasos.
