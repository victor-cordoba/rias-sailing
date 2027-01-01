# Seis planos jugables de las Rías Baixas

Primera pasada del 1 de enero de 2027. Las fichas distinguen las mecánicas de la versión 0.41.0 de la puesta en escena que se quiere conseguir. [Referencias y comparación con fotos](VISUAL_REFERENCES.md) · [Fotos, créditos y licencias](ASSETS.md) · [Mandos](JUGAR.md) · [Coordinación](AGENT_COORDINATION.md).

Las distancias se miden en metros de la [rejilla del juego](../GEODATA.md), X hacia el este, Z hacia el sur. Los rumbos parten del norte y el campo de visión se da en vertical. Las horas son UTC y corresponden a [estudios de luz](../src/sky-studies.ts). Las posiciones y los recorridos solo sirven para el simulador.

## 01 · Bajo Rande

[![Vista desde San Simón con dos torres contra el cielo y agua a contraluz](pruebas/bajo-rande/fotos/rande-san-simon.jpg)](https://commons.wikimedia.org/?curid=201448171)

*Fotografía de [Bene Riobó](https://commons.wikimedia.org/?curid=201448171), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).* San Simón, 24 de julio de 2026. Desde el lado opuesto a la aproximación del barco, el hueco entre los pilonos se lee incluso a contraluz. Seguir el perfil de ambas laderas hasta que lo tape el tablero.

**A la rueda de El Kraken, el Oceanis 34.1.** Desde Vigo hacia la ensenada de San Simón. El aro gira bajo los dedos, la estructura ocupa el cielo y el ruido de rodadura cruza de un costado al otro. Al mirar de nuevo a proa se sigue viendo la misma ladera. El jugador puede mantener el rumbo, orzar, parar o volver a pasar en sentido contrario.

### Dónde empieza el plano

- **Lugar.** Vano entre las dos torres de [Rande](../src/navigation.ts), centro X 5558,26 y Z −4933,49, aproximadamente 42,288368° N y 8,660477° O. La carretera sigue el eje 185,32°. Rumbo de control 95,32°. La torre de Domaio queda a babor y la de Redondela a estribor.
- **Hora y tiempo.** Tarde del 5 de septiembre de 2026 a las 18:15, nubes dispersas, viento de prueba de 12 nudos del 175°, escota a 39°. El sol entra desde popa. Para la segunda toma, puesta del 21 de septiembre a las 18:27. Fijar marea normal antes de repetir con +1,2 m.
- **Mirada.** De pie en la rueda de barlovento, con los ojos a 1,61 m sobre la teca como referencia y un campo inicial de 98° en 16:9. Conservar los antebrazos en el tercio bajo al gobernar. El cuello amortigua parte del movimiento rápido. La escora sigue siendo perceptible. El giro asistido solo se aplica al abrir el enlace de la experiencia. El timón, el arrastre, la vista libre y la preferencia de movimiento reducido lo interrumpen o evitan.
- **Composición.** Primer plano de aro, pulgares y pedestal. Entre el cielo y la cubierta quedan botavara, obenques y las vigas que pasan por encima. Las laderas enmarcan el agua libre al fondo. La luz lateral debe separar el acero del hormigón incluso por la cara inferior.

La [salida jugable](JUGAR.md#bajo-rande-desde-la-rueda) arranca a −77 m con el estudio de puesta. La serie de comparación comienza antes y permite repetir encuadres con la luz de tarde. En la 0.45 se mira desde la cámara de rueda ya publicada. Las manos y la altura de ojos descritas arriba corresponden a la [versión en estudio](pruebas/bajo-rande/).

### Qué mirar al navegar

Las distancias indican la posición del centro del casco respecto al eje. Son negativas antes de cruzar. El paso cerca del segundo 27 es una referencia para la toma de prueba. Al cambiar la marcha, todos los efectos deben seguir la posición y el reloj de la simulación. Las elevaciones se dan con el casco horizontal.

| Posición | Acción y mirada sugerida | Comprobación |
| --- | --- | --- |
| −97 m | Gobernar con una corrección pequeña. Elevar después la mirada hasta 2° sobre la horizontal, 8° a estribor. | Se distinguen la marca del aro y el giro de la rueda. Al levantar la vista aparece el borde del puente. El horizonte permanece estable al soltar. |
| −40 a −15 m | Mirar hacia la pila sur, unos 72° a estribor y 12–15° hacia arriba. | La estructura se separa de la ladera. Las uniones laterales dejan pasar cielo. Seguir una base hasta el agua para detectar apoyos flotantes. |
| −6 a +6 m | Mirar 18° a estribor y unos 50–55° hacia arriba. Dejar que la jarcia cruce la celosía. | Se lee el intradós. El sonido cambia con los vehículos y con el giro de cabeza. La rueda responde aunque se mire fuera del centro. |
| +25 m y salida | Volver a proa. Buscar la luz en el aro y en la mesa. Mirar atrás cuando el tráfico se aleje. | Se recupera el cielo abierto. Comprobar la sombra solar también más al este, donde la proyecta el sol bajo. La estela se queda en el agua. |

La [prueba de cámaras](../scripts/qa/rande-captura.mjs) guarda posiciones, orientación y campo de visión. Su inclinación se suma a la de reposo. Una inclinación programada de 80° sobre un reposo de −28° deja la vista a 52° sobre la horizontal. Cada encuadre usa por defecto el segundo 27. Para juzgar la continuidad hace falta la travesía con la física en marcha.

### Qué se aprovecha y qué conviene comprobar

**Escala y contacto.** En 0.41.0 la [vista Rueda](../src/cameras.ts) del Oceanis coloca el ojo en (±0,60, 2,98, 5,20) respecto al casco con la botavara abierta. Queda unos 1,90 m sobre la teca y 1,38 m por detrás del plano del aro. A 16:9, con 84° de campo y −22,9° de inclinación, solo entran 19° de cielo sobre el horizonte. Por eso el centro del tablero sale del cuadro a unos 120 m si la mirada permanece quieta.

Para la nueva vista usar el cuello del [patrón](../src/skipper.ts) al cambiar de rueda. El [aro](../src/cruiser.ts) tiene radio de 435 mm y tubo de 28 mm de diámetro. El centro está en (±0,99, 1,70, 3,82). Comprobar en gris el contacto con [las dos manos](../src/steer-hand.ts), al centro y a ambas bandas. Mientras una palma cambia de agarre, la otra sostiene el aro. Al mirar a popa no deben aparecer por dentro la cara o la gorra. Con [el control táctil](../src/scene.ts), arrastrar sobre el aro debe gobernar y hacerlo fuera debe mover la vista. Repetir sentado, de pie y con movimiento reducido cuando estén disponibles esas opciones.

**Luz.** Hay tres fenómenos diferentes. Bajo el tablero se ve menos cielo. La sombra del sol se desplaza según su altura y su acimut. El máximo de ruido depende de dónde pasan coches y camiones. Para una prueba rápida, una superficie horizontal a 46 m proyecta su centro sobre un receptor de cota `h` a una distancia horizontal `(46 − h) / tan(altura solar)` en dirección contraria al sol. Proyectar luego sobre la trayectoria del barco.

En la [atmósfera de partida](../src/atmosphere.ts), el 5 de septiembre el disco está a 8,19° y la luz de cubierta se eleva a 14°. Sobre un receptor a 1,70 m, los centros de sombra quedarían a unos 307 y 177 m del eje respectivamente. En la puesta del 21 de septiembre la diferencia crece todavía más. Comparar la proyección sobre el mar y sobre la teca con una dirección común. Conservar el rebote y las franjas de cielo a través de las aberturas. Evitar un fundido de toda la imagen al cruzar una coordenada.

**Materiales y movimiento.** El agarre pule los sectores de uso del aro. Los arañazos de los radios se ven al reflejar el cielo. La sal seca queda bajo los herrajes. Las juntas de la teca conservan sombra y el grano sigue la tabla. El agua que rebasa la regala moja primero la banda baja. Comparar ambas amuras y el mismo paso con poca arrancada. La [máscara de cubierta](../src/green-water.ts), la espuma y la flotación tienen que compartir la posición del casco.

**Escucha.** Con viento y mar audibles, seguir un vehículo al acercarse y al alejarse. A 45 m de distancia el sonido tarda unos 130 ms en llegar a 343 m/s. Girar la cabeza media vuelta debe invertir los lados. Al alejarse del puente se pierde antes la reverberación corta. Pausar, volver a navegar y cambiar de mapa para descartar voces duplicadas o tráfico residual.

## 02 · El chubasco

[![Frente oscuro y lluvia ante las Cíes con luz en la boca de la ría](pruebas/bajo-rande/fotos/tormenta-cies.jpg)](https://commons.wikimedia.org/?curid=50382659)

*Fotografía de [LANOEL](https://commons.wikimedia.org/?curid=50382659), [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).* Cíes y San Martiño desde la ría, 17 de marzo de 2007. La cortina de lluvia borra parte de las islas. La franja baja de cielo sigue encendida. Conservar ambas luces durante la maniobra.

**Salida del Náutico de Vigo** (150, −60). Oceanis, ojos a 1,61 m sobre la bañera, campo de 82°, mirada inicial al 290° hacia la salida de la ría. A las 18:27 del 21 de septiembre de 2026, un frente tapa el poniente. El jugador ve las primeras gotas sobre el pedestal, una racha carga la mayor y la silueta de Cangas se pierde detrás de la cortina de lluvia. Al volver la vista a Vigo aparecen las luces entre chubascos.

- **Base.** Ya hay [rachas, lluvia y rayos](../src/storm.ts), [rizos](../src/reef.ts), [niebla](../src/fog-bank.ts) y luces. Comparar la misma racha con todo el trapo y con un rizo. Mantener disponibles escota y rueda.
- **Siguiente prueba.** Enlazar nubes, caída de luz y aumento de viento con una transición continua. Mojar antes la banda expuesta, conservar gotas en el acristalamiento y dejar que se seque la teca cuando escampe. Escuchar el trueno con el retardo correspondiente. El jugador ha de poder anticipar el cambio de carga.

## 03 · Amanecer en Cíes

[![La espuma perfila la curva de la playa de Rodas al amanecer](pruebas/bajo-rande/fotos/rodas.jpg)](https://commons.wikimedia.org/?curid=48695675)

*Fotografía de [Iago Casabiell González](https://commons.wikimedia.org/?curid=48695675), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).* Rodas, 16 de agosto de 2013. Desde la arena se aprecia cómo la espuma dibuja el arco de la orilla. En el plano inverso, desde el fondeo, buscar esa misma línea sobre el agua calma.

**Frente a Rodas** (−14 016, 2368). Oceanis fondeado, 21 de septiembre de 2026 a las 06:50, bruma ligera, poca ola. Subir desde el salón con los ojos a 1,15 m del piso al incorporarse y a 1,61 m sobre la bañera al salir. Campo de 74°. Girar hacia el 280°. Tras el marco oscuro del tambucho aparecen el reflejo en las cornamusas, la cadena y la franja de arena bajo el pinar. El sol bajo viene de detrás de quien mira a la playa.

- **Base.** El [salón y la escalera](../src/cruiser-saloon.ts) están construidos para mirarlos desde fuera. Hay [noche al ancla](../src/night-watch.ts), [borneo, garreo y recogida](../src/anchor.ts), [arroaces](../src/arroaces.ts) y una [vista de Rodas](galeria/cies-rodas.jpg). Las visitas actuales esperan agua libre y arrancada.
- **Siguiente prueba.** Revisar peldaños, techo y pasamanos en gris antes de permitir subir. Adaptar exposición y sonido al salir. Fundir la bruma sin perder la costa. Levar y dejar que los animales acompañen la proa cuando haya espacio. Si se quieren ver aún al ancla, hace falta una trayectoria que respete cadena y radio de borneo.

## 04 · Hombre al agua

[![Maniquí de rescate a ras de las olas en un ejercicio de la Marina estadounidense](pruebas/bajo-rande/fotos/rescate.jpg)](https://commons.wikimedia.org/?curid=8205560)

*Fotografía de [U.S. Navy, Justin S. Webster](https://commons.wikimedia.org/?curid=8205560), dominio público en EE. UU..* Ejercicio en el Atlántico, 13 de junio de 2005. El maniquí Oscar queda casi oculto en el seno de la ola. La referencia sirve para ajustar cuánto se ve a ras de agua. El barco del ejercicio es distinto del J/80.

**Práctica «Persona al agua»** en el origen de Vigo (0, 0). J/80, mediodía del 21 de junio de 2026 a las 12:30, mar de viento. Con viento del 015°, rumbo inicial 285°. Campo de 78°. Pasar de la vista de caña a la persona caída por babor, con los ojos a unos 12 cm de la superficie al emerger. El chaleco húmedo ocupa el borde bajo, el costado da la distancia y las grúas de Vigo orientan tras una ola.

- **Base.** [La práctica](../src/overboard.ts) ya simula caída a los cinco segundos, deriva, vuelta por sotavento y recuperación. La [persona](../src/overboard-view.ts) comparte la superficie del barco. La práctica de vuelco del ILCA y del Cat 16 tiene sus propios mandos.
- **Siguiente prueba.** Ofrecer la perspectiva en el agua y volver al patrón sin perder la maniobra. Vincular burbujas, atenuación del sonido y pérdida de contraste a la altura del ojo respecto a cada ola. Verificar que reaparece la misma banda y que recoger a la persona sigue exigiendo acercarse despacio y mantener la posición.

## 05 · Encuentro con orcas

[![Dos orcas de distinta talla salen a respirar cerca de Lofoten](pruebas/bajo-rande/fotos/orcas.jpg)](https://commons.wikimedia.org/?curid=6887218)

*Fotografía de [Rene en da.wikipedia](https://commons.wikimedia.org/?curid=6887218), dominio público según la ficha.* Lofoten, Noruega. Comparar el tamaño de las aletas, el soplo y la breve arruga de agua que queda detrás. Esta imagen ilustra el movimiento de superficie. El encuentro en la ría es ficticio.

**Boca de la ría** (−5850, 1080). Oceanis al 250°, tarde del 5 de septiembre de 2026 a las 18:15, mar moderada y buena visibilidad. Ojos a 1,61 m sobre cubierta, campo de 72°. Descubrir una aleta dorsal por el través. Seguir el movimiento del agua hasta popa. La respiración se oye cerca, la estela oculta parte del lomo y las Cíes quedan al fondo.

- **Base.** Ya se pueden ensayar las visitas [tranquila](https://sailing.victorcordoba.com/?barco=oceanis&avistamiento=orcas) y [con avería ficticia](https://sailing.victorcordoba.com/?barco=oceanis&avistamiento=orcas-ataque). [El encuentro](../src/orca-visit.ts) y [la reparación](../src/faults.ts) tienen reglas propias.
- **Siguiente prueba.** Hacer legible el desplazamiento de agua de cada animal, incluso en la pasada bajo el casco. En el supuesto de avería, permitir mirar la pala y reparar al reducir la marcha. Mantener intacta la visita tranquila. Es una ficción de juego y carece de valor como recomendación de conducta ante cetáceos.

## 06 · Navegación nocturna

[![Luces de Bouzas reflejadas en el agua bajo un cielo azul oscuro](pruebas/bajo-rande/fotos/bouzas.jpg)](https://commons.wikimedia.org/?curid=9886616)

*Fotografía de [Edu](https://commons.wikimedia.org/?curid=9886616), [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/).* Bouzas, 28 de marzo de 2009. Las luces de tierra dejan trazos desiguales y rotos por el oleaje. Usar como estudio de reflejos urbanos. La derrota hacia A Guía se comprueba aparte con los datos del faro.

**Travesía hacia A Guía** desde (−1900, −1800). J/80 al 125°, cielo del 26 de septiembre de 2026 a las 20:30. Ojos de la vista Caña, Y 2,30 m en el casco, campo de 84° a 16:9. La luz tenue del instrumento permite ver la mano. Una boya se mueve respecto a las luces fijas, un pesquero cruza y la secuencia de A Guía reaparece en la oscuridad. Levantar la vista para identificar estrellas y bajarla sin encandilarse.

- **Base.** [Travesía jugable](../src/noche-travesia.ts), [faros y sectores](../src/beacons.ts), [luces urbanas](../src/night-lights.ts) y [cielo fechado](../src/firmament.ts). Mantener la práctica y sus condiciones de evaluación.
- **Siguiente prueba.** Registrar al menos 40 s, dos ciclos completos de A Guía, y comparar sus ocultaciones con la fuente de [GEODATA](../GEODATA.md). Comprobar el cambio de sector del pesquero. Distinguir la baliza de las ventanas decorativas. Revisar las luces al pasar a niebla y evitar que el reflejo salte al oscilar la cámara.

## Entrega de cada plano

1. Fijar barco, pose, coordenadas, rumbo, mirada, hora, viento, marea, estado de mar, semilla, calidad y tamaño de imagen. Mantener la misma física de 60 pasos por segundo para navegar y repetir.
2. Revisar escala, apoyos y oclusiones en gris. Añadir luz directa y de cielo. Después, materiales, humedad y movimiento. Conservar las dos capturas que permitan juzgar el cambio.
3. Repetir el tramo desde el inicio, al atravesar el punto crítico y al salir. Revisar en pasadas separadas el movimiento, el entorno y el sonido. Dejar anotados instante, defecto, causa, cambio, versión y evidencia en el [historial visual](../VISUAL_QA.md).
4. Comprobar la interacción en horizontal y vertical. Si se prepara un plano para CINEMA MODE, reencuadrar dentro del mundo 3D para 16:9, 9:16, 4:5, 1:1 y 21:9. Conservar horizonte y objeto de la acción. Guardar los movimientos de cámara aparte del registro de la maniobra para repetir la misma navegación desde otra mirada.
5. Probar WebGL 2 y WebGPU y anotar el dispositivo real cuando proceda. Cambiar a [Cap de Creus](localizaciones/cap-de-creus.md) y a [Ibiza y Formentera](localizaciones/ibiza-formentera.md). Los efectos localizados de Rande deben quedarse en Galicia.
