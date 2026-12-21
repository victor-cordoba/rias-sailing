# Cómo debe navegar el velero

**O Capitán do Carallo · Conquista las Rías Baixas**

La primera escena que importa es una virada frente a Rodas. Desde la bañera, el jugador ve flamear el foque, nota la pérdida de arrancada y observa cómo la mayor cruza al otro lado. Cuando el barco vuelve a acelerar, las lanitas del foque le ayudan a decidir si debe cazar o amollar. Para que pueda aprender de la maniobra, el timón, la tela, los instrumentos y el sonido deben responder al mismo estado físico.

Este documento separa lo comprobado en la versión 0.1 de las propuestas para desarrollar el simulador. Es un juego. Los datos de prueba y las rutas virtuales carecen de validez para la navegación real.

## 1. Punto de partida comprobado

Las ocho pruebas y la tabla de virada corresponden a `ed407eb`. La [PR de escuela](https://github.com/victor-cordoba/rias-sailing/pull/1) implementa los dos ejercicios del apartado 2 y modifica escora y resistencia. Consulta sus [pruebas](../../tests/mission.test.mjs) y [limitaciones](../AUDITORIA.md) antes de comparar cifras.

| Versión 0.1 | Límite en la primera publicación |
| --- | --- |
| [Simulación en TypeScript](../../src/sim.ts) con pasos de 1/60 s | La velocidad converge hacia un objetivo de juego con techo de 8 kn. La polar es sintética. |
| Viento aparente a partir de rumbo, velocidad y viento uniforme | El casco avanza alineado con la proa. No hay corriente, abatimiento ni rachas. |
| Escora, caña, botavara y cambio de banda | La escora y el giro son aproximaciones. El mando de mayor limita su ángulo de apertura. El foque acompaña visualmente a la mayor. |
| [Escena](../../src/scene.ts) con ola compartida entre agua y casco | Se muestrean tres puntos longitudinales para altura y cabeceo. Falta calcular la respuesta del casco a la ola lateral. |
| [Mandos y cámaras](../../src/main.ts) desde popa o a bordo | Hay deslizadores y flechas de teclado. La rueda, las escotas independientes y la orza interactiva están pendientes. |
| [Ocho pruebas de regresión](../../tests/sim.test.mjs) | Verifican que el programa cumple reglas de juego. La validación contra barcos reales está pendiente. |

### Una virada reproducible

El escenario de arranque usa viento del 015° de 12 kn, rumbo 285° y apertura máxima de 33°. La dirección inicial del viento pertenece al ejercicio. La escena futura de Rodas con nordeste usará otro escenario. Al empezar, el viento real entra por el través de estribor. El viento aparente llega más a proa porque el barco ya avanza.

Se reprodujo la prueba del [README](../../README.md) directamente con el código de la versión 0.1. Seis segundos con caña centrada, caña a fondo a babor hasta cruzar 090° por estribor y cinco segundos con la caña centrada. Los tiempos son de simulación.

| Instante | Rumbo | Velocidad | Ángulo del viento aparente |
| --- | ---: | ---: | --- |
| Salida, 0 s | 285° | 4,37 kn | 70° por estribor |
| Inicio del giro, 6 s | 285° | 5,92 kn | 64° por estribor |
| Se suelta la caña, 24,67 s | 090° | 3,71 kn | 60° por babor |
| Recuperación, 29,67 s | 095° | 5,43 kn | 58° por babor |

El giro sigue unos grados al soltar la caña porque el modelo conserva velocidad angular. Estas cifras sirven para detectar regresiones en la versión 0.1. Cuando cambie el modelo, conservar las comprobaciones de sentido de giro, cambio de amura y recuperación, y recalibrar las cifras con datos propios del barco.

## 2. La primera misión

La virada de arriba y el ejercicio de aproximación a una boya son dos maniobras distintas. Una boya casi recta por delante no obliga a virar. Para evitar instrucciones contradictorias, se proponen dos ejercicios seleccionables.

- **A la boya.** Situar una boya fija a 100 m de la salida y 12° a estribor del rumbo inicial. En este escenario la demora inicial es 297°. Seguir recto deja una separación mínima de unos 20,8 m, por lo que hay que corregir la trayectoria. El objetivo se cumple al pasar a menos de 15 m. Mostrar distancia, marcación relativa y mejor aproximación. Evaluar la distancia al segmento recorrido en cada paso para evitar saltarse la boya al acelerar el tiempo.
- **Cambia de amura.** Mantener la virada del README, reconocer el cruce del viento por proa, comprobar que la mayor cambia de lado y recuperar velocidad al salir. Una trasluchada cruza el viento por popa y no debe puntuar como virada. Registrar el lado anterior cuando el ángulo roce 0° o ±180° para evitar cambios espurios.

La boya conserva su coordenada horizontal aunque la cámara gire o el origen de la escena cambie. Su altura sigue la ola. El reinicio restablece el reloj, viento, barco, mandos, cámara, boya y puntuación. El juego debe poder completar ambos ejercicios sin conectividad meteorológica.

## 3. Coordenadas y viento

Usar metros, segundos, kilogramos, newtons y radianes en los cálculos nuevos. Conservar los grados en los controles y adaptar las funciones existentes de forma explícita. Un nudo equivale a 1852/3600 m/s. En la escena, X apunta al este, Z al sur e Y hacia arriba. El rumbo crece en sentido horario desde el norte. Con el ángulo en radianes, el vector horizontal de rumbo es `(sin θ, −cos θ)`.

| Magnitud | Convención |
| --- | --- |
| Viento meteorológico | La dirección indica **de dónde viene**. Convertir a vector de movimiento del aire invirtiendo el vector de esa dirección. |
| Corriente | Normalizar cada fuente a un vector que apunte **hacia donde fluye**. |
| Velocidad sobre el fondo | Movimiento del barco respecto a tierra. El módulo es SOG y la dirección es COG. El rumbo indica adónde apunta la proa. |
| Velocidad respecto al agua | Velocidad sobre el fondo menos la corriente. Este flujo determina el trabajo de la quilla y la pala. |
| Viento aparente | Velocidad del aire respecto a tierra menos velocidad del barco sobre el fondo. Para mostrar de dónde llega, observar el vector opuesto en los ejes del barco. |
| Viento para una polar | Consultar el convenio de la fuente. Si exige viento respecto al agua, restar la corriente al viento sobre el fondo una sola vez. |

**Prueba de popa.** Con viento del norte a 12 kn, rumbo sur y avance de 4 kn sin corriente, el aparente llega por popa con 8 kn. Si el barco viaja al norte a 4 kn frente a ese mismo viento, el aparente llega por proa con 16 kn. Si el vector resultante se anula, mostrar calma sin inventar una banda.

**Prueba de corriente.** Un barco sin propulsión que deriva exactamente a la velocidad de la corriente tiene velocidad nula respecto al agua. En agua uniforme, sin olas ni flujo de hélice, mover el timón en ese estado no debe producir un giro sostenido.

## 4. Del modelo sencillo a fuerzas medibles

### Primer salto de calidad

Separar por barco la tabla de velocidades objetivo según viento y ángulo, la respuesta al trimado y los tiempos de aceleración y frenado. Interpolar dentro del rango disponible, registrar huecos y señalar los datos aproximados. Incluir pérdida de velocidad por exceso de timón, pérdida de sustentación al aproar y tiempo de recuperación de las velas. Las [guías de velocidad de ORC](https://orc.org/sailors/sailor-services/speed-guides) ofrecen referencias de rendimiento. Verificar los derechos de reutilización antes de distribuir polares en la aplicación.

### Modelo dinámico posterior

1. Calcular el aire relativo de cada vela y el agua relativa de cada apéndice. En los puntos alejados del centro de gravedad, incorporar la velocidad local debida a la rotación del barco.
2. Para cada elemento, calcular presión dinámica `q = ½ ρ |V|²`, sustentación `L = q S C_L` y resistencia `D = q S C_D`. Usar la densidad del fluido correspondiente y el área de referencia de los coeficientes. Consultar las ecuaciones de [sustentación](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/lift-equation/) y [resistencia](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/drag-equation/) de NASA Glenn. Los coeficientes de vela, quilla y pala requieren datos independientes.
3. Orientar la sustentación perpendicular al flujo relativo y la resistencia en el sentido del flujo incidente sobre el elemento. Aplicar cada fuerza en su centro de esfuerzo y sumar momentos alrededor del centro de gravedad. Incluir resistencia del casco, viento sobre obra muerta y aparejo, flotación y efecto adrizante.
4. Integrar primero avance, desplazamiento lateral, guiñada y escora. Añadir después movimiento vertical y cabeceo dinámico hasta cubrir los seis grados de libertad. Los puntos de muestreo del agua deben compartir posición y tiempo con la superficie dibujada. Evitar sumar una segunda oscilación visual que duplique la flotación.
5. En régimen estacionario, comparar empuje con resistencia y momento escorante con momento adrizante. El [VPP de ORC](https://orc.org/organization/velocity-prediction-program-vpp) explica ese equilibrio. Reservar las polares para calibrar el resultado cuando el integrador ya determine la velocidad. Aplicar un motor de velocidad adicional ocultaría los errores del modelo.

Rapier puede resolver colisiones de muelles, cascos y obstáculos. Mantener una única autoridad sobre la posición del casco. Si se utiliza un motor de cuerpos rígidos, aplicarle las fuerzas y recoger su estado una sola vez por paso. Antes de migrar cálculo a Web Workers o Rust/WebAssembly, medir por separado la simulación, la geometría y el dibujo.

## 5. Los mandos y lo que el jugador debe percibir

| Elemento | Interacción propuesta | Efecto que debe apreciarse |
| --- | --- | --- |
| Caña | Arrastrar por un arco desde la mecha del timón | Con arrancada avante, caña a babor hace girar la proa a estribor. Explicitar la ayuda de centrado automático. |
| Rueda | Girar con el dedo y acumular vueltas al atravesar ±180° | Aplicar topes y desmultiplicación según el barco. Mostrar posición de la pala y una marca de centro. |
| Escotas de mayor y génova | Cazar o amollar cada cabo, elegir banda y girar el winche | La longitud limita el recorrido. La carga depende del viento y la geometría. Mostrar la diferencia entre apertura y tensión. |
| Carro, contra, pajarín y cunningham | Desplazar el carro y regular los cabos instalados | Diferenciar posición de botavara, torsión de la vela, profundidad y posición de la bolsa. |
| Drizas, rizos y backstay | Izar, arriar, reducir superficie o tensar el aparejo | Ajustar superficie efectiva, centro de esfuerzo y rigidez del aparejo según el modelo. |
| Orza y peso de la tripulación | Subir y bajar por su recorrido real, mover peso en vela ligera | La orza afecta a la resistencia lateral y al calado. El peso afecta al momento adrizante. Ocultar el control de orza en barcos de quilla fija. |
| Motor y ancla | Seleccionar avante, neutral o atrás, y filar o cobrar el fondeo | Introducir empuje, maniobra a baja velocidad y borneo condicionado por corriente, viento y fondo. |

Cada vela debe deformarse con el viento y el trimado. Conservar el arraigo en sus puños, grátil, sables y costuras. Calcular bolsa, torsión y flameo por franjas de altura. Vincular los catavientos de cada cara a la incidencia y al flujo local. La [guía de ceñida de North Sails](https://www.northsails.com/blogs/north-sails-blog/steering-upwind) relaciona lanitas, escora, velocidad y tacto del timón. La [guía de trimado de crucero](https://www.northsails.com/en-nl/blogs/north-sails-blog/cruising-sail-trim-north-sails-3di-nordac) ayuda a diseñar los ejercicios.

En iPad, asignar un identificador de puntero a cada mando y capturarlo mientras dure el gesto. Permitir caña y escota a la vez. Soltar el gesto al recibir cancelación o pérdida de foco. Reservar el gesto de cámara para las zonas libres. Mantener los controles accesibles y el teclado. Véanse [Pointer Events](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events) y [Page Visibility](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API).

## 6. Flota y datos de entrada

La flota es una propuesta de progresión. La única embarcación incluida en 0.1 es un velero genérico.

| Prioridad | Referencia | Problema de simulación que introduce |
| --- | --- | --- |
| 1 | Deportivo tipo J/80 | Caña, mayor y foque independientes, virada y trimado. |
| 2 | Crucero tipo [Oceanis 34.1](https://www.beneteau.com/oceanis/oceanis-341) | Rueda, mayor inercia, motor auxiliar y aproximación a puerto. |
| 3 | Vela ligera tipo ILCA | Orza móvil, reparto de peso y recuperación tras volcar. |
| Futuro | Bavaria Cruiser 46, Lagoon 42 e IMOCA 60 como referencias | Crucero de mayor porte, dos cascos y sustentación de apéndices en configuraciones con foils. Cada uno requiere su propia validación. |

Según la [ficha técnica de J/Boats](https://jboats.com/j80-tech-specs), el J/80 de referencia mide 8,00 m de eslora total, 6,71 m de flotación y 2,51 m de manga. El calado estándar es 1,49 m, el desplazamiento publicado es 1.315 kg y el lastre estándar es 635 kg. El fabricante declara 31,40 m² como superficie vélica al 100 %. Comprobar el inventario de velas, la carga y la versión del barco antes de aplicar esos datos. El desplazamiento ya incluye el lastre de esa configuración.

Para cada modelo, registrar unidades, procedencia, licencia, versión y si cada dato es medido, estimado o ajustado durante pruebas.

- **Casco.** Planos o CAD, línea de flotación, secciones, superficie mojada, desplazamiento en carga, centro de gravedad, momentos de inercia y curva de brazos adrizantes.
- **Aparejo.** Alturas y longitudes de referencia, anclajes, superficies por vela y por rizo, centros de esfuerzo, rango de escotas y límites de maniobra.
- **Apéndices.** Perfiles, centros y superficies de quilla, orza, pala y demás elementos. Relación entre mando y pala, topes y parámetros de motor si existe.
- **Calibración.** Polares autorizadas con configuración de velas y tripulación, tiempos de aceleración y giro, pérdida en virada, escora y abatimiento observados.
- **Modelo visual.** Fotografías propias o con permiso desde bañera, cubierta y costado. Escala métrica, pivotes y recorrido de cabos en Blender. Exportar GLB con materiales PBR, texturas comprimidas y niveles de detalle. La geometría de colisión puede ser más simple que el modelo visible.

## 7. Escuela, juego y pruebas

**Paseo.** El jugador gobierna y el trimado se automatiza. **Escuela.** Se activan por separado flechas de viento real, aparente, corriente y fuerzas, con explicaciones breves después de la maniobra. **Simulación.** El jugador gobierna todas las maniobras disponibles para ese barco. Reutilizar el núcleo en Learn en el futuro mediante una interfaz de datos, conservando los proyectos independientes.

La progresión propuesta recorre rumbos, ceñida, popa, virada, trasluchada, ajuste de las dos velas, fondeo, recogida de una persona al agua, puerto y navegación nocturna. Más adelante se pueden incorporar regatas entre boyas, contrarreloj, travesías con reloj acelerado, exploración con cámara de dron y regatas multijugador con condiciones compartidas. Al acelerar, avanzar más pasos fijos y conservar la duración de cada paso. Véase [Fix Your Timestep!](https://gafferongames.com/post/fix_your_timestep/).

### Criterios de aceptación propuestos

- **Núcleo.** Repetir la misma secuencia de entradas por paso con dibujo a 30 y 60 Hz. Verificar que trayectoria, maniobras y puntuación coinciden con la misma semilla y modelo. Probar 359° → 001°, calma, viento de popa, ambos bordos y cruce por proa frente a cruce por popa.
- **Misión.** Comprobar que pasar a 14,9 m puntúa y a 15,1 m no, que la boya permanece fija y que el reinicio no hereda un logro anterior. Confirmar que la caña, la escota y la cámara no se interfieren al usar varios dedos.
- **Física.** Comparar velocidad estabilizada por ángulo y fuerza del viento con la polar autorizada para ese barco. Reservar algunos puntos para validación y publicar errores por condición. Medir también tiempo de virada, mínima velocidad alcanzada y tiempo de recuperación. Evitar prometer precisión antes de medir.
- **Inmersión.** Revisar a velocidad normal y a cámara lenta el cruce de la botavara, el desvente del foque y el contacto casco-agua desde ambas cámaras. Vincular viento, espuma y sonido a la maniobra.
- **Dispositivos.** Arrancar con `npm ci` y `npm run check`. Medir después en Safari de iPhone e iPad y en Mac, anotando versión, resolución, motor gráfico, tiempo por fotograma y estabilidad tras una sesión prolongada. WebGL 2 en Chromium es una comprobación parcial. WebGPU y los gestos en dispositivos reales requieren pruebas propias.
