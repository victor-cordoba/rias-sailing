<h1 align="center">Cómo se hizo<br>O Capitán do Carallo</h1>

<p align="center">
  <a href="COMO-SE-HIZO.md"><img src="proceso/ui/es-on.svg" height="40" alt="Español"></a>
  <a href="MAKING-OF.md"><img src="proceso/ui/en-off.svg" height="40" alt="English"></a>
</p>

<p align="center">Un juego de vela en 3D con las Rías Baixas de verdad, hecho en ocho días de trabajo con inteligencia artificial,<br>una persona dando órdenes y bastantes cosas que hubo que rehacer.</p>

<p align="center">
  <a href="../README.md"><img src="proceso/ui/portada-es.svg" height="54" alt="Portada"></a>
  <a href="https://sailing.victorcordoba.com/"><img src="proceso/ui/jugar-es.svg" height="54" alt="Jugar en el navegador"></a>
</p>

<p align="center">
  <img src="proceso/ui/t-astra.svg" height="34" alt="GPT Astra 6.3 · Codex">
  <img src="proceso/ui/t-claude.svg" height="34" alt="Claude Opus 5.6">
  <img src="proceso/ui/t-fable.svg" height="34" alt="Claude Fable 5.2">
  <img src="proceso/ui/t-blender.svg" height="34" alt="Blender">
  <img src="proceso/ui/t-higgsfield.svg" height="34" alt="Higgsfield · Tripo H3.1">
  <img src="proceso/ui/t-makehuman.svg" height="34" alt="MakeHuman CC0">
  <img src="proceso/ui/t-ign.svg" height="34" alt="IGN · PNOA · Xunta">
  <img src="proceso/ui/t-three.svg" height="34" alt="Three.js">
  <img src="proceso/ui/t-webgpu.svg" height="34" alt="WebGPU">
  <img src="proceso/ui/t-ts.svg" height="34" alt="TypeScript">
  <img src="proceso/ui/t-vite.svg" height="34" alt="Vite">
  <img src="proceso/ui/t-node.svg" height="34" alt="Node.js">
  <img src="proceso/ui/t-python.svg" height="34" alt="Python">
  <img src="proceso/ui/t-github.svg" height="34" alt="GitHub">
  <img src="proceso/ui/t-hostinger.svg" height="34" alt="Hostinger">
</p>

<p align="center">
  <a href="#dias"><img src="proceso/ui/ir-dias.svg" height="36" alt="Día a día"></a>
  <a href="#mapa"><img src="proceso/ui/ir-mapa.svg" height="36" alt="La ría"></a>
  <a href="#flota"><img src="proceso/ui/ir-flota.svg" height="36" alt="Los barcos"></a>
  <a href="#gente"><img src="proceso/ui/ir-gente.svg" height="36" alt="La tripulación"></a>
  <a href="#cielo"><img src="proceso/ui/ir-cielo.svg" height="36" alt="El cielo"></a>
  <a href="#antes"><img src="proceso/ui/ir-antes.svg" height="36" alt="Antes y después"></a>
  <a href="#errores"><img src="proceso/ui/ir-errores.svg" height="36" alt="Lo que salió mal"></a>
  <a href="#creditos"><img src="proceso/ui/ir-creditos.svg" height="36" alt="Créditos"></a>
</p>

<p align="center"><img src="proceso/ui/ola.svg" width="100%" alt=""></p>

![El mismo barco en las versiones 0.1.0, 0.4.0, 0.10.0 y 0.15.0](proceso/evolucion-barco.jpg)

<p align="center">Del primer prototipo a la 0.15.0, en menos de dos días. Lo que vino después está en <a href="#antes">Antes y después</a>.</p>

<a name="dias"></a>

## Día a día

El primer commit es del 21 de diciembre de 2026 por la tarde. Van ocho días de trabajo, con alguna pausa entre medias. Esto es lo que se fue sumando en cada uno, con las fechas en hora UTC.

### Día 1 · 21 de diciembre · De cero a una ría

Versiones 0.1.0 a 0.7.3.

- Un velero, un mar y unas islas inventadas. Una hora después, las islas ya eran las de verdad.
- Entra el **relieve real**: Vigo, Cangas, Rande, San Simón y las Cíes.
- Carta náutica, prismáticos, marea y paseos con piloto automático.

Se ve en [La ría es de verdad](#mapa).

### Día 2 · 22 de diciembre · Una flota y cosas que hacer

Versiones 0.8.0 a 0.14.0.

- Cuatro barcos: **J/80, Oceanis, ILCA y Cat 16** con trapecio.
- Sonido, delfines, regata, tripulantes y logo.
- Fariña Express, el juego nocturno escondido.
- La costa crece: Baiona y de Bouzas a Coruxo.
- A última hora cambia la IA que programa. Las viradas funcionan por fin en los cuatro barcos y la regata tiene ceñida.

Se ve en [Los barcos](#flota) y [Fariña Express](#farina).

### Día 3 · 23 de diciembre · Que deje de parecer de juguete

Versiones 0.15.0 a 0.19.0.

- **Personas modeladas** en lugar de muñecos, y un selector de tripulantes en 3D.
- Bosques, luz nueva y barcos con madera, tela y metal.
- **El mar nuevo**, con fondo real y luz en cada píxel.
- Portada nueva, Sito Miñanco, Infiesta a bordo y Gaspar sentado al timón.
- Fariña Express se rehace y gana una historia.

Se ve en [La tripulación](#gente) y [Antes y después](#antes).

### Día 4 · 24 de diciembre · Cosas de marinero

Versiones 0.20.0 a 0.27.0.

- Edificios en su sitio real y relieve fino, hasta Panxón, Aldán y el fondo de la ría.
- **Spinnaker, motor, rizos, fondeo y varadas.** El palo y la botavara chocan con muelles y puentes.
- **La noche**, con luna, estrellas y faros. Después, amanecer, niebla y tormenta con truenos.
- Los barcos se comparan uno a uno con fotos de los reales. Las poleas giran.
- Pirata Fracasado, velas de colores y un segundo tripulante a elegir.
- Escuela de vela con tres lecciones.

Se ve en [La noche](#noche) y [Los barcos](#flota).

### Día 5 · 25 de diciembre · Puertos, orcas y un tráiler

Versiones 0.28.0 a 0.33.0.

- **Atraque** de costado y de popa en el Náutico de Vigo y en el Monte Real de Baiona.
- Una familia de **orcas** que acompaña al barco o va a por el timón.
- Tres amigas nuevas, de tripulantes en regata y a la deriva en una barca hinchable.
- Spinnaker en la regata, averías con niebla súbita y entrenamiento para el PER: partes del barco y quién pasa primero entre veleros.
- **Fondeo** con cabo, segunda ancla y noche al ancla; winches que giran con la escota y un vuelco que se ve caer.
- Espuma y estela nuevas, y [el tráiler](#trailer).

### Día 6 · 29 de diciembre · El tiempo de verdad

Versiones 0.34.0 y 0.35.0.

- La luz con más relieve de la puesta de sol llega al **amanecer** y a la **tarde**, que es la hora con la que abre el juego.
- **Tiempo real de la ría**: el viento, el cielo, la marea y la ola de la previsión de MeteoGalicia (MeteoSIX) para la hora en la que juegas, como opción en Ajustes. El alojamiento guarda un resumen una vez al día y el juego solo lee ese archivo.

### Día 7 · 31 de diciembre · Mirar arriba

Versiones 0.36.0 y 0.37.0.

- **Firmamento**: el cielo real de la ría, con estrellas, planetas y Luna que explican para qué sirven en la mar.
- **Guiarse por las estrellas**: cinco lecciones, de encontrar la Polar a llevar el barco sin compás.
- **Cartas de navegación** en el Entrenamiento PER: seis lecciones, la última a bordo y con prismáticos. Con la 0.37.0 son siete: entra el paso de aguja a verdadero.
- **Navegar con astrolabio**: la latitud, con el Sol a mediodía y con la Polar, en calma y con marejada.
- **Navegación nocturna**: faros, boyas y barcos por sus luces, y una travesía de noche.
- **Estrellas más redondas**, con su halo, y con el brillo y el color que les tocan.

Se ve en [El cielo y la carta](#cielo).

### Día 8 · 1 de enero · Más mar

Versión 0.38.0.

![Un J/80 navega hacia Es Vedrà con la puesta de sol](localizaciones/img/eivissa/portada.jpg)

- **La costa hasta la ría de Arousa**: Sanxenxo, Combarro, Marín, Ons, O Grove, Cambados, Vilagarcía, Ribeira y Corrubedo, con 17 salidas nuevas.
- **Unas 2.700 bateas**, colocadas donde las enseña la foto aérea. Todas frenan el barco.
- **Cap de Creus**, un mapa nuevo con Cadaqués casa por casa, Portlligat y las rocas de Tudela.
- **Ibiza y Formentera**, otro mapa, con Dalt Vila, Es Vedrà, Es Freus e Illetes.
- **Estrellas y astrolabio, más finos**: halo sin cortes, más resolución de noche y un bronce sin triángulos a la vista.
- **[Localizaciones](localizaciones/README.md)**: una página por zona, con la foto real, el antes y el después y lo que es inventado.

Después, la 0.39.0:

![El J/80 pasa ante los pantalanes de Portosín](localizaciones/img/muros/portosin-pantalan.jpg)

- **La ría de Muros y Noia**, hasta Monte Louro, con cinco salidas. Con ella están todas las Rías Baixas.
- **[Barcos, pantalanes y rocas](localizaciones/barcos-pantalanes-rocas.md)** de los tres mapas: 21 modelos de barcos en lugar de cajas, pantalanes con tablas y flotadores, y piedra fotografiada en los acantilados.
- **Creus e Ibiza, con LiDAR en toda la costa**: cada árbol y cada casa, con la altura que midió el avión.
- Al juntarlo todo, 58 barcos pisaban otro pantalán u otro barco. Un programa los encontró y esos amarres se quedaron vacíos.

Luego, la 0.40.0:

![Es Cap Bernat, en la cala de Benirràs](localizaciones/img/eivissa/cap-bernat.jpg)

- **Más sitios con roca medida cada 2 metros**: Cala Montjoi y Cala Jóncols en Creus; Benirràs, Tagomago, sa Conillera, ses Salines y los acantilados del sur de Formentera.
- **Suelo y fachadas de cerca**: arena donde la orilla salía verde, grano en el terreno y ventanas y terrazas con fondo.
- Cuatro hilos trabajaron a la vez y cada uno sumó peso. Al juntarlos, Barbaria casi se doblaba. Lo lejano se dibuja ahora con menos piezas, y Sant Antoni pesa un 19 % menos que antes de empezar.

Después, la 0.41.0:

![Un mercante en el puerto de Marín](localizaciones/img/barcos/marin-ahora.jpg)

- **[Mercantes, ferris y barcas varadas](localizaciones/barcos-pantalanes-rocas.md#mercantes-ferris-y-barcas-varadas)** con modelos reales en Vigo, Marín, Ibiza, la Savina y Portlligat.
- **El verde de los montes del norte**. La foto aérea los da azulados, y el programa no veía allí ningún bosque. Otro lo busca por oscuro y rugoso, y lo planta.
- **Fotos comprimidas en el propio móvil**. Cada versión añadía memoria. Ahora las texturas de Marín ocupan 280 MB en lugar de 482, aun con los barcos nuevos.

Y la 0.42.0:

- **Brisas según la hora**. Con poco viento, de día entra la brisa del mar y de noche sale el terral. No encontramos medidas de la brisa en la ría de Vigo, así que la fuerza es una estimación.
- **El viento de la costa, también en paseos y regatas**. Probamos los ocho paseos enteros con el piloto antes de darlo por bueno: llega en todos, aunque en algunos tarda más.
- **Once zonas de tiempo real** de Vigo a Muros. Caben en la misma llamada a MeteoGalicia, así que seguimos pidiendo el parte una sola vez al día.
- **Estima, enfilaciones y mareas**, tres lecciones más para la carta del PER. Un alumno simulado las hizo enteras, también equivocándose.
- **El spinnaker se guarda con la partida** y sale en la repetición. Al probarlo apareció otro fallo: la barra de la repetición no hacía caso al dedo.
- **[Catamaranes de pasaje en la Savina](localizaciones/barcos-pantalanes-rocas.md#catamaranes-de-la-savina)**, con un modelo que trajo Víctor. También lo probamos en la línea Vigo–Cangas, pero el ferri de antes se parece más al de verdad y ahí sigue.

![Los catamaranes del puerto de la Savina](localizaciones/img/barcos/savina-ahora.jpg)

Después, la 0.43.0:

- **[A Voadora](#voadora)**, la lancha escondida bajo una lona.
- **La palanca del motor**. Víctor la pidió como las de verdad, de las que subes y bajas. Es un modelo hecho en Blender y fotografiado en 51 posiciones: el juego enseña la que toca según va el dedo.
- **Amarrar en plena travesía**. Antes solo se podía en la práctica. Solo vale en plazas de visitantes de Vigo y Baiona, porque en los demás pantalanes no hay sitio reservado.
- **Fondear por popa y por las dos puntas**, con una corriente de marea que solo nota el barco fondeado. No tenemos medidas de esa corriente, así que es ilustrativa.
- **La unidad 1 del PER, entera**, con láminas para lo que no se ve desde fuera, como la bocina o la sentina. Las 42 preguntas del test son nuestras.
- **Marcas, pitadas y canales**. Las citas salen del reglamento publicado en el BOE. Los mercantes y pesqueros de las preguntas son los mismos de los puertos, con un mástil de señales añadido.

![La palanca del motor en cuatro posiciones](galeria/motor-palanca.jpg)

<a name="voadora"></a>

### A Voadora: de broma a barco

![La tarjeta bajo la lona y la lancha a 39, 394 y 398 nudos](galeria/lancha-voadora.jpg)

Víctor quería un modo medio oculto y gracioso: una lancha para ver toda la costa deprisa, casi volando y chocando con el agua de vez en cuando.

1. **El casco ya estaba en casa.** Es la planeadora de Fariña Express, un modelo con licencia libre. Le cambiamos la pintura y el nombre y le añadimos por código el arco de radar.
2. **Tiene su propia física.** No usa el viento: corre hasta la velocidad que pide la palanca y se tumba en las curvas. Cuando va muy deprisa, una ola la lanza, vuela un momento y cae.
3. **«Infinito» tiene truco.** Se acerca a 400 nudos, unos 740 km/h, y ahí se queda. Más deprisa podría saltarse un dique fino entre un cálculo y el siguiente.
4. **No se rompe.** Ni daños ni averías. Contra la orilla se para, y se sale marcha atrás.
5. **La lona también es 3D.** El programa deja caer una tela sobre la lancha, la ata con cabos y hace la foto de la tarjeta.

**Desde el volante, en la 0.48.0.** El patrón gira la misma rueda que se ve desde fuera. Los puntos de agarre siguen al aro. Fijamos el centro del gesto hasta levantar el dedo para que una ola no dé un volantazo por ti. Al pasar el dedo de un lado al otro del eje, dos píxeles bastaban para que el juego interpretara media vuelta. Ahora [el giro se conserva al cruzar el centro](revisiones/voadora-patron/#cuando-el-dedo-cruza-el-centro) y se reanuda sobre el aro. El límite de velocidad se elige encima de la palanca y deja libre la vista hacia proa. Después de un golpe la palanca se centraba, pero el dedo conservaba el agarre anterior. [Un píxel bastaba para volver a pedir casi 40 nudos](revisiones/voadora-patron/#si-chocas-con-el-dedo-en-la-palanca). Ahora el choque suelta el agarre y el siguiente toque parte de punto muerto. [Cómo comprobamos el centro y el giro con dos dedos](revisiones/voadora-patron/README.md#el-pulgar-y-el-limitador-con-las-siete-cartas-integradas).

| [Interboot, 2023](https://commons.wikimedia.org/?curid=139942975) | [La prueba en la ría](revisiones/voadora-patron/acabado/) |
| --- | --- |
| [![Goma, costura y acero mojado](revisiones/voadora-patron/acabado/pespunte-interboot.webp)](https://commons.wikimedia.org/?curid=139942975) | [![Las puntadas y los reflejos de los radios en el simulador](revisiones/voadora-patron/acabado/acero-mesa.webp)](revisiones/voadora-patron/acabado/acero-mesa.webp) |

*Detalle de la [foto de MB-one](https://commons.wikimedia.org/?curid=139942975), recortada para la comparación. [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).*

La primera toma nos dio una sorpresa. Se veía la costura, pero en una de las pruebas con WebGL 2 los seis tubos salían negros. El acero reapareció al dejar el filtro trilineal sin anisotropía en la textura del aro. [Las dos tomas](revisiones/voadora-patron/acabado/#por-qué-desaparecía-el-acero) explican por qué ahora medimos la luz de los radios en seco y con lluvia. [La maniobra de nueve segundos](revisiones/voadora-patron/#del-límite-de-70-nudos-al-giro-a-estribor) se rodó con dos contactos táctiles. El sonido se reconstruyó con las velocidades guardadas en cada fotograma.

Falta llevarla en un teléfono de verdad.

Y la 0.44.0, con los dos mapas del Mediterráneo mucho más grandes:

- **[Ibiza entera](localizaciones/ibiza-formentera.md)**, con un punto de relieve cada 2 metros en toda la orilla. Como no cabe todo a la vez en un teléfono, la costa va en franjas que se cargan al acercarse y se sueltan al irse.
- **[De Cerbère a las Medes](localizaciones/cap-de-creus.md)**. Víctor pidió toda Cataluña, empezando por el norte. El mapa creció 8 km hacia Francia y 20 hacia el sur.
- **Gente en las playas**. Son diez posturas hechas sobre un cuerpo de uso libre, repetidas con otra ropa y otra piel. Todos los que comparten postura se dibujan de una vez.
- **Vías y vagones en la frontera**. Los vagones de Cerbère pesaban más que el pueblo entero, así que las ruedas solo se dibujan de cerca.
- **Memoria**. Al ir de cala en cala, el juego guardaba en la memoria del móvil todo lo que dejaba atrás. Tras 17 salidas seguidas por Ibiza pasaba de 700 MB; ahora suelta lo lejano y se queda en unos 450.
- **Un fallo curioso**: en cuatro trozos de Ibiza no crecía ningún pino, porque la orilla nueva pasaba justo por el centro. Ya están plantados.

| ![Portbou y su playa](localizaciones/img/creus/portbou-juego.jpg) | ![Es Jondal con gente en la playa](localizaciones/img/eivissa/es-jondal.jpg) |
| :---: | :---: |
| Portbou | Es Jondal |

<a name="bajo-rande"></a>

### 0.45.0 · Bajo Rande desde la rueda

[**Prueba la travesía al atardecer**](https://sailing.victorcordoba.com/?experiencia=rande). Quedan 77 metros hasta la línea de los pilonos. Si mantienes el rumbo, la mirada sube para seguir las vigas del puente. La inclinación depende de los metros que quedan hasta el tablero. Así, aunque las laderas te quiten viento y el barco pierda velocidad, las vigas pasan por encima de tu cabeza justo al mirar arriba. Puedes arrastrar el cielo o gobernar para recuperar la vista. El barco sigue en tus manos durante todo el cruce.

| Desde el agua en 2014 | En el simulador |
| --- | --- |
| [![El tablero original y las dos protecciones que flanquean la pila](pruebas/bajo-rande/fotos/rande-2014.jpg)](https://commons.wikimedia.org/?curid=41954226) | [![Bajo los tres tableros mirando hacia Chapela](revisiones/rande-espejo/eje.jpg)](revisiones/rande-espejo/) |

*Fotografía de [juantiagues](https://commons.wikimedia.org/?curid=41954226), [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/). La foto es anterior a la [ampliación de la calzada](revisiones/rande-estructura/). En la captura ya se distinguen los carriles laterales. Faltan los dos bloques de protección que asoman a ambos lados de la pila.*

**Una sombra y un reflejo.** Al mirar por la borda, la sombra se queda donde el tablero tapa el sol. El reflejo cambia en cuanto giras la cabeza. Antes se calculaba en los vértices de la malla del mar y la luz se perdía en franjas horizontales. Ahora seguimos la inclinación de cada ola hasta encontrar la pila. Estas dos tomas tienen la misma cámara, el mismo viento y hasta la misma ola.

| Antes | Después |
| --- | --- |
| [![Franjas bajo el pilono](revisiones/rande-espejo/pierna-antes.jpg)](revisiones/rande-espejo/pierna-antes.jpg) | [![Dos trazos de luz se rompen en la cresta de las olas](revisiones/rande-espejo/pierna.jpg)](revisiones/rande-espejo/) |

**Prueba con auriculares.** [Escucha veinte segundos del cruce](revisiones/rande-audio/travesia.mp3). Dos camiones se acercan por babor y salen por estribor. Los oyes un poco después de verlos. El juego toma la posición de cada vehículo y calcula la distancia al oído y el camino de vuelta del sonido desde el tablero. En la [prueba de impulsos](revisiones/rande-audio/) el primer eco tardó 265 ms.

**El puerto visto de frente.** En la foto de Cangas, sigue la diagonal que baja hacia el agua a la izquierda del portón azul. El vuelo de la costa daba el contorno del dique. Hizo falta mirar de frente para entender dónde acababa la rampa, cuánto asomaba el muro y por dónde desaguaba.

| Salgueirón desde el dique | Vista aproximada en el juego |
| --- | --- |
| [![Rampa de granito, portón azul y desagüe en Cangas](revisiones/cangas-salgueiron/rampa/rampa-real.webp)](https://commons.wikimedia.org/wiki/File:Cangas._Galiza-55.jpg) | [![La rampa entra en la ría y a la derecha asoma el desagüe](revisiones/cangas-salgueiron/rampa/cantil.webp)](revisiones/cangas-salgueiron/rampa/) |

*Luis Miguel Bugallo Sánchez (Lmbuga), [Cangas. Galiza-55](https://commons.wikimedia.org/wiki/File:Cangas._Galiza-55.jpg), 12 de junio de 2013. Recorte y conversión a WebP, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). El [cotejo con el dique](revisiones/cangas-salgueiron/rampa/) mide lo que aún se desvía el portón. En Baiona repetimos el ejercicio con [las garitas de Monterreal](revisiones/baiona-muralla/).*

**La pista de los quince píxeles.** Al repetir una foto de Rodas, unos brillos cambiaban junto al dique. A 64 metros el mar pasaba de una escala de detalle a otra. Una misma ola podía coger la que no le correspondía. Ahora calculamos por separado cuánto ocupa cada píxel en las dos texturas antes de elegir. [Los dieciséis pares de fotos](revisiones/rande-integracion/cies/) coincidieron píxel a píxel, ocho por motor.

| Un J/80 real de través | Cambio de velas en el simulador |
| --- | --- |
| [![Merenhuiske con la mayor y el foque portando](pruebas/bajo-rande/fotos/j80-traves.jpg)](https://commons.wikimedia.org/?curid=59608636) | [![Doce cambios consecutivos de barco y velas](revisiones/rande-integracion/panol/doce.jpg)](revisiones/rande-integracion/panol/) |

*Foto de [Jukka from HELSINKI, Finland](https://commons.wikimedia.org/?curid=59608636), 2016, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/). El [ensayo del pañol](revisiones/rande-integracion/panol/) nació al rehacer la galería. En el sexto cambio de vela podía quedar en pantalla la foto anterior. Ahora cada material conserva sus dos texturas y cambia el dibujo de la cara al sol y de la cara a contraluz.*

### 0.46.0 · De la Costa Brava a Barcelona, y playas con gente

Víctor pidió seguir Cataluña hacia el sur y que en cada sitio saliera lo que se ve en las fotos.

- **[La Costa Brava](localizaciones/costa-brava.md), en dos mapas aparte.** Alargar el de Cap de Creus habría cargado más el móvil. Uno va de las Medes a Palamós y el otro, hasta Blanes. Entre los dos hay más de 10.000 casas sobre su planta real y calas con un punto de relieve cada 2 metros.
- **[El Maresme y Barcelona](localizaciones/maresme-barcelona.md), en otros dos mapas.** Los edificios que se reconocen desde el mar, como el Hotel Vela o las tres chimeneas, llevan su propia forma. El resto de la ciudad sale de su planta real. En el Maresme, el tren pasa junto a la arena.
- **Gente en 538 playas de las Rías.** Un programa busca la arena seca en la foto aérea y ahí reparte a la gente. El juego llena un tramo en cada fotograma al acercarse, para no dar tirones.
- **Dársenas que eran tierra.** En [Moaña](localizaciones/ria-de-vigo.md#moaña-o-con-y-punta-lagoa) y [Bueu](localizaciones/pontevedra.md#bueu-y-beluso) el relieve, con un punto cada 32 metros, tapaba el agua de los puertos. Hubo que vaciarlas antes de poner los pantalanes.
- **Un fallo de alturas.** Casi tres de cada cuatro casas, entre L'Estartit y Palamós, salían de 6 metros, porque el programa medía con las coordenadas del mapa de al lado. Se vio al hacer Blanes y se volvieron a medir todas.
- **Barcos donde los pilló el avión.** Los doce de San Martiño están en el sitio que tenían en la foto de 2023.

| ![Foto real de Calella de Palafrugell](localizaciones/img/brava/calella-foto.jpg) | ![Calella en el juego](localizaciones/img/brava/calella-juego.jpg) |
| :---: | :---: |
| Calella. Foto: [DagafeSQV](https://commons.wikimedia.org/wiki/File:Port_Bo_de_Calella_de_Palafrugell.JPG), [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/), recortada | En el juego |
| ![Rodas con gente](localizaciones/img/cies/rodas-agua-juego.jpg) | ![Silgar con gente](localizaciones/img/pontevedra/silgar-gente.jpg) |
| Rodas | Silgar |
| ![El Hotel Vela](localizaciones/img/litoral/vela-juego.jpg) | ![El tren del Maresme](localizaciones/img/litoral/tren.jpg) |
| El Hotel Vela, en Barcelona | El tren del Maresme |

<a name="rande-047"></a>

### 0.47.0 · El hueco entre la pila y el agua

En la foto de 2014 se ve mar a los dos lados de la base del pilono. En el juego, al intentar cruzar por el lado de Domaio, el J/80 encallaba. Tres puntos de la malla de terreno formaban un saliente bajo el puente. Al contrastarlos con el vuelo de 2023 separamos el agua, la zapata y las cuatro defensas de hormigón. El casco puede rozar las esquinas de cada una.

| Rande en 2014 | La pila de Redondela desde el juego |
| --- | --- |
| [![Los dos bloques separados del pilono](revisiones/rande-cimentacion/reflejo/rande-contraluz.jpg)](https://commons.wikimedia.org/?curid=41954141) | [![Dos tableros añadidos y la luz entre los apoyos](revisiones/rande-cimentacion/reflejo/redondela-ahora.jpg)](revisiones/rande-cimentacion/reflejo/) |
| **Primer ajuste** · El travesaño recibía tanta luz como el fuste | **Segundo ajuste** · La sombra se cierra en los rincones |
| [![El hormigón de los fustes y el travesaño, antes](revisiones/rande-cimentacion/reflejo/bajo-antes.jpg)](revisiones/rande-cimentacion/reflejo/bajo-antes.jpg) | [![El hormigón recoge más luz en los extremos abiertos](revisiones/rande-cimentacion/reflejo/bajo-ahora.jpg)](revisiones/rande-cimentacion/reflejo/bajo-ahora.jpg) |

*Fotografía de [juantiagues](https://commons.wikimedia.org/?curid=41954141), [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/), antes de la ampliación. [Cómo se calculó la cámara y dónde falló el primer reflejo](revisiones/rande-cimentacion/reflejo/).*

Para saber dónde faltaba sombra medimos cuánta bóveda celeste queda libre desde 402 puntos del hormigón. El juego evalúa una curva de luz al dibujar cada cara. En el agua, el mismo oleaje devuelve el color de la piedra seca o de las algas según la parte del muro que refleja. Sobre la cubierta, [el ruido de un camión](revisiones/rande-audio/ab/) cambia de lado un décimo de segundo antes cuando incluimos la inclinación de la cabeza.

En [Salgueirón](revisiones/cangas-salgueiron/talud/) la marea moja la piedra bajo los dos desagües. En el [Láser](revisiones/laser-camaras/) apartamos la cámara del salto de Gaspar y de la botavara. Para comprobar que las siete partidas seguían separadas recorrimos [los siete mapas en una misma pestaña](revisiones/rande-integracion/mapas/siete/).

**El patrón detrás de la vela.** En vertical la cámara buscaba la cara desde la banda equivocada. Con la botavara a 24° y el Láser escorado 14°, la vela ocupaba todo el centro de la imagen. Seguimos la posición del patrón y la curvatura de la mayor. [Así queda la misma maniobra en WebGL 2 y WebGPU](pruebas/0.47.0/#por-qué-había-desaparecido-el-patrón).

**Una cámara dentro de la arena.** Al poner gente en la playa de Samil aparecieron dos toallas volando sobre el Lagares. El objetivo estaba diez centímetros por debajo del suelo y encuadraba el agua a través de la orilla. En la [ortofoto de 2023 y las dos tomas](pruebas/0.47.0/lagares.md) se ve por qué trasladamos a Gabi al cauce. Ahora la cámara comprueba el relieve antes de disparar.

### 0.49.0 · Hasta el Delta de l'Ebre, y a navegar antes

Víctor pidió seguir Cataluña hacia el sur. También ofrecimos acortar la espera en el móvil, y dijo que adelante con todo.

- **[El Garraf y la Costa Daurada](localizaciones/garraf-tarragona.md), en dos mapas.** Unas 15.000 casas salen de su planta real. Lo que se reconoce desde el mar se dibujó aparte: la iglesia de Sitges, las 33 casetas de Garraf, Tamarit y el anfiteatro.
- **[La Costa Daurada Sur y el Delta de l'Ebre](localizaciones/costa-delta.md), en otros dos.** Son 13.659 casas más y 113 muscleras sacadas una a una de la foto aérea. Con ellos se navega toda la costa de Cataluña, de Portbou a Alcanar.
- **Agua de puerto.** En la foto aérea, tomada a mediodía, el hormigón sale tan blanco como una playa y el agua de las dársenas, turquesa. Ahora los muelles llevan losas y manchas, y el agua cerrada se enturbia.
- **Menos descarga antes de jugar.** El programa de los mapas de fuera va en un archivo aparte, y quien navega en Galicia ya no lo baja. El relieve lleva las mismas cotas en menos bytes.
- **Pedir todo a la vez salía peor.** El relieve y el programa se repartían la conexión, y el programa llegaba el último. Ahora el relieve se pide en cuanto llega el programa.

| Hasta la pantalla de inicio | Antes | Ahora |
| --- | :---: | :---: |
| Vigo | 11,4 s | 8,2 s |
| Cap de Creus | 11,5 s | 10,5 s |
| Ibiza | 33,9 s | 22,8 s |

*Con 10 Mbps simulados y dibujo por software, no en un teléfono real.*

| ![Las casetas de Garraf en el juego](localizaciones/img/garraf-tarragona/agua-casetes.jpg) | ![El castillo de Tamarit en el juego](localizaciones/img/garraf-tarragona/agua-tamarit.jpg) |
| :---: | :---: |
| Las casetas de Garraf | El castillo de Tamarit |
| ![El faro de Salou](localizaciones/img/costa-delta/far-salou-juego.jpg) | ![Las muscleras del Fangar](localizaciones/img/costa-delta/muscleres-juego.jpg) |
| El faro de Salou | Las muscleras del Fangar |

### 0.50.0 · Modo cine y la rueda del Oceanis

Codex tenía casi lista una rama grande cuando se quedó sin cuota: la mirada desde la rueda, una cámara de cine y el agua que golpea los bloques de Rande. Víctor dijo que la termináramos y la publicáramos.

- **Una cámara que cruza la superficie.** Cuando la ola corta la lente, media imagen es aire y media es agua. Se calcula la altura de la ola en las cuatro esquinas del objetivo, y el oído baja con el ojo. [Las pruebas](revisiones/rande-inmersion/).
- **Dedos que no atraviesan el aro.** Los radios de la rueda dejan hueco y las manos sueltan y vuelven a coger al girar. [Seis patrones comparados](revisiones/rande-manos/).
- **El agua rebota en la piedra.** En los bloques de Rande la ola sube, vuelve y deja espuma, y el casco se mueve con esa misma ola.
- **Al unirla**, la cámara del patrón de A Voadora y la de cine se pisaban: las dos querían mandar sobre la lente. Ahora manda la de cine mientras está suelta del barco.

| ![El Oceanis bajo el puente, con los mandos del modo cine](pruebas/0.50.0/cine.jpg) | ![Las manos en la rueda de estribor, con el compás y la velocidad](pruebas/0.50.0/rueda.jpg) |
| :---: | :---: |
| El modo cine | La cámara Rueda |

<a name="andar"></a>

### 0.51.0 · De una rueda a otra, andando

Víctor encontró [Ajian Motion](https://github.com/Ajian-Motion/ajian-motion), una colección abierta de movimientos de cuerpo entero con un programa que fabrica variantes, y pidió usarla si mejoraba a la tripulación. Donde más se nota es al andar.

- **Del paso de Ajian a la bañera.** El programa da una caminata para un esqueleto de 51 huesos. Un guion la ajusta a las piernas de los nuestros y a los metros que separan las dos ruedas. Queda en una tabla pequeña, y todo junto suma 3 KB a la descarga.
- **Los pies empiezan y acaban donde estaban.** El primer y el último apoyo coinciden con la postura al gobernar. Sin eso, el pie daba un salto de tres centímetros.
- **Las manos sueltan por tiempo.** Al principio dependían de la cadera y salían del aro a 6 metros por segundo. Ahora no pasan de 3.
- **El resto sigue calculado.** Gobernar, cazar, hacer banda y saludar dependen del barco, y una grabación no lo sabe seguir.

| ![O Capitán do Carallo entre las dos ruedas del Oceanis: antes, de lado y con un brazo estirado; ahora, andando](pruebas/0.51.0/andar.jpg) |
| :---: |
| El mismo instante, antes y ahora |

[![1.619 commits, 33 pull requests, 66 versiones, 1.491 pruebas automáticas, 84.760 líneas de TypeScript y 206 salidas](proceso/ui/cifras-es.svg)](../CHANGELOG.md)

*Cifras de la 0.50.0 hasta [647bab78](https://github.com/victor-cordoba/rias-sailing/commit/647bab78). Contamos las versiones del historial, las líneas de los archivos TypeScript de `src/` y las pruebas de Node que pasaron en esa revisión.*

📒 **[Todos los commits, uno a uno](proceso/commits.md)** · [Historial de versiones](../CHANGELOG.md)

## Quién y cómo

**Víctor** tuvo la idea y dirigió desde un iPad: pidió, probó, eligió y mandó repetir. Sus amigos fueron añadiendo peticiones en un grupo. El código lo escribieron tres modelos de IA, por turnos:

- **Codex, con GPT Astra 6.3**, levantó el proyecto los dos primeros días y volvió después para modelar los barcos en Blender.
- **Claude Opus 5.6** tomó el relevo la noche del día 2: viradas, luz, mar, personas, costa, Gaspar y Fariña Express.
- **Claude Fable 5.2** llegó la mañana del día 4. Desde entonces es el modelo con el que se abren los encargos nuevos, con el realismo de barcos y personas por delante. También ha reordenado esta página.

```mermaid
flowchart LR
    A["💬 Víctor pide algo<br>desde el iPad"] --> B["🧵 Un hilo por tema:<br>física, personas, noche…"]
    B --> C["🌿 Cada hilo,<br>su rama"]
    C --> D["🧪 Pruebas y capturas"]
    D --> E["🧩 Un solo hilo<br>une todo"]
    E --> F["🚀 main se publica<br>en Hostinger"]
    F --> A
```

1. **Una petición, un hilo.** Con Claude, cada tema tuvo su conversación y su rama. Así avanzaban a la vez la física, las personas y el juego nocturno.
2. **Un solo sitio donde se une.** Un hilo recogía las ramas, resolvía los choques, pasaba las pruebas y publicaba.
3. **Todo por escrito.** Una IA no recuerda la conversación de otra. Por eso el repositorio tiene [instrucciones para agentes](../AGENTS.md), [registro de avances](../PROGRESS.md) y un [texto de relevo](RELEVO.md) que sirvió para pasar el trabajo de una conversación a otra.
4. **Mirar, no suponer.** Cada cambio visual se captura y se compara con el anterior. De ahí salen las imágenes de esta página y todo el [archivo de pruebas](pruebas/).

<p align="center"><img src="proceso/ui/ola.svg" width="100%" alt=""></p>

<a name="mapa"></a>

## La ría es de verdad

![Carta del juego con la ortofoto de la ría de Vigo](proceso/carta-ortofoto.jpg)

El relieve sale de los modelos de elevación **MDT05 y MDT25** y el color de las fotos aéreas del **PNOA**. Son datos públicos del IGN y la Xunta de Galicia con licencia CC BY 4.0.

```mermaid
flowchart LR
    A["🛰️ MDT05 · MDT25<br>alturas"] --> C["🐍 Python + GDAL<br>misma rejilla"]
    B["📷 PNOA<br>foto aérea"] --> C
    C --> D["⛰️ Malla de 32 m<br>y parches de 8 m"]
    C --> E["🖼️ Teselas WebP"]
    D --> F["⛵ Juego, carta<br>y choques"]
    E --> F
```

- El mapa mide **38,9 × 30,7 km**. La malla base tiene 1217 × 961 puntos, uno cada 32 metros, y baja a 8 metros en las zonas cercanas.
- La carta, la cámara y los choques usan el mismo terreno. Si ves una roca, puedes darte con ella.
- Edificios, puentes, grúas y muelles son modelos propios, colocados sobre la foto aérea. Las alturas y las fachadas son aproximadas.
- Pinos, eucaliptos, robles, monte y granito se generaron después con Blender y NumPy, sin fotos de terceros.

![Rodas, la cara oeste de las Cíes y Vigo, antes y después del arbolado y la luz de la 0.15.0](proceso/costa-antes-despues.jpg)

### Por dentro

![El centro de Vigo desde el aire en tres capas: la malla de triángulos, las formas sin pintar y el juego](proceso/malla-vigo.jpg)

La misma vista en tres capas. A la izquierda, los triángulos: el mar es una rejilla que se afina cerca del barco y la ciudad, una maraña de cajas con tejado. En el centro, las formas sin pintar. A la derecha, lo que ves al jugar, con la foto aérea, el agua y la luz.

El proceso completo está en [Geodatos](../GEODATA.md).

### De una ría a once mapas

![Cadaqués al amanecer, con un J/80 delante](localizaciones/img/creus/portada.jpg)

La costa creció hacia el norte hasta Corrubedo y después saltó al Mediterráneo. Se trabajó por zonas a la vez, con una tarea para cada tramo y otra que las juntaba. El método fue el mismo: relieve medido, foto aérea, construir encima y comparar con fotos reales.

- En Galicia, las casas salen de las alturas que midió el avión. En Creus, la Costa Brava e Ibiza, de las plantas de OpenStreetMap, con la altura del IGN.
- La roca del Cap de Creus tiene un punto cada 2 metros, gracias a un LiDAR del Institut Cartogràfic i Geològic de Catalunya.
- Las bateas las busca un programa en la foto aérea. Las dudosas se miraron una a una.

**[Ver todas las localizaciones](localizaciones/README.md)** · [Cómo se trabaja una costa](localizaciones/como-se-trabaja.md)

<a name="flota"></a>

<a name="rueda-oceanis"></a>

## A la rueda, desde los ojos del patrón

La primera vez que pusimos la cámara a la rueda solo vimos la espalda del capitán. La mano ya agarraba el aro. Para verla desde dentro había que seguir al patrón cuando cambiaba de banda y evitar que apareciera por dentro de su propia gorra.

| Antes, detrás del patrón | Ahora, en el puesto de estribor |
| --- | --- |
| ![Dos ruedas y el capitán de espaldas](pruebas/bajo-rande/rueda-antes.webp) | ![Las dos manos, el compás y la rueda de estribor](pruebas/bajo-rande/rueda-ahora.webp) |

Acercar el plano de corte también se llevaba un trozo de las mangas. Al final usamos dos listas de triángulos de una misma persona. El ojo ve sus brazos y su cuerpo. El sol sigue viendo la silueta entera y proyecta la sombra de la gorra. Las palmas siguen el aro incluso al soltar una mano para volver a agarrarlo.

![El Oceanis frente a las vigas y los tirantes al ponerse el sol](pruebas/bajo-rande/ocaso-ahora.webp)

Desde el agua se distingue un detalle que la foto aérea oculta. Entre los tableros entra luz. Montamos [la estructura en gris](revisiones/rande-estructura/) y comparamos los apoyos con fotos desde la ría. En la ladera aparecieron [ochenta tejados en el aire](revisiones/rande-tejados/). Eran restos de las antiguas casas de referencia que seguían ahí después de incorporar las viviendas de la cartografía.

Al pasar por debajo cambian tres cosas a distinto ritmo. Primero se oye cómo se acercan los vehículos. Al cruzar el vano, las vigas tapan parte del cielo. Con el sol bajo a popa, la sombra de la carretera llega a la vela mucho después. Cada vehículo usa el mismo reloj para el dibujo y [el sonido que llega desde arriba](revisiones/rande-audio/).

[Comparar las tres fases de la sombra](pruebas/bajo-rande/) · [Fotos de referencia y método](VISUAL_REFERENCES.md) · [Seis escenas para navegar](CINEMATIC_DIRECTION.md)

## Los barcos

**Los barcos del juego son propios.** No se compró ninguno. Sí descargamos un modelo libre, el [ILCA 7 de olli tuunanen](../assets/ilca7/), con licencia MIT. Sirve para comparar proporciones y no aparece en el juego. Los cuatro cascos se construyen con código TypeScript propio, a partir de medidas públicas y fotos que solo sirvieron para mirar.

| Barco | Referencia |
| --- | --- |
| J/80 | [Ficha del fabricante](https://jboats.com/j80-tech-specs) |
| Oceanis 34.1 | [Medidas de Beneteau](https://www.beneteau.com/oceanis/oceanis-341) |
| ILCA 7 | Fotos de la clase, consultadas y no incluidas |
| Cat 16 | Inspirado en el [Hobie 16](https://www.hobie.com/sail/hobie-16/), sin usar su marca ni sus datos de velocidad |

El código dibuja el casco, la cubierta, los cabos y las poleas. También las velas, que se deforman con el viento. La física corre a 60 pasos por segundo y cada barco tiene su propia curva de velocidad. Es un juego: esas curvas no están medidas en barcos reales.

![Un J/80 en tres capas: malla de triángulos, formas sin pintar y el barco en el juego](proceso/malla-barco.jpg)

El J/80 por dentro. Casco, quilla, jarcia, velas y patrón son mallas de triángulos. Encima van los materiales, el número de vela y el mar.

### Después, a Blender

![Los cuatro barcos en el estudio de Blender](proceso/blender-flota.jpg)

El paso siguiente va al revés de lo habitual. Los barcos nacieron en código y de ahí **se exportaron a Blender**, donde Codex modeló brazolas, desgaste y sombras de contacto. Las maderas, telas y metales parten de texturas CC0 de Poly Haven y ambientCG. Ya tienen nombre: *Percebe Salvaje*, *Fariña* y *El Kraken*. El Cat 16 sigue esperando el suyo.

![Detalle de las cuatro cubiertas](proceso/blender-cubiertas.jpg)

Están en la web desde la 0.16.0.

<p align="center"><img src="proceso/ui/ola.svg" width="100%" alt=""></p>

<a name="gente"></a>

## La tripulación

### El Capitán Nemo, a la tercera

![Tres versiones de Nemo: muñeco redondeado, figura con más detalle y persona modelada](proceso/evolucion-nemo.jpg)

Los dos primeros Nemo eran figuras hechas con código. Tenían gracia, pero junto a una costa con fotos reales parecían de otro juego. El tercero se hizo con Blender.

![Nemo en malla de alambre, en arcilla y terminado](proceso/malla-nemo.jpg)

1. **Cuerpo.** Parte de [MakeHuman](https://github.com/makehumancommunity/mpfb2), que ofrece cuerpos, piel y esqueleto con licencia CC0.
2. **Cara.** Se ajusta con números en un archivo, no a mano.
3. **Ropa.** Blender simula la caída de la tela con el cuerpo ya sentado.
4. **Pintura.** Color, relieve y sombras se guardan en imágenes.
5. **Aligerar.** Nemo se queda en 49 686 triángulos y unos 2 MB. Se descarga solo si lo eliges.

Los pasos se pueden repetir con los [guiones de la tripulación](../scripts/tripulacion/README.md).

### Gaspar

![Gaspar antes y después](proceso/evolucion-gaspar.jpg)

![Gaspar en malla de alambre, en arcilla y terminado](proceso/malla-gaspar.jpg)

Gaspar es un delfín con gorra, gafas y altavoz. El primero era un muñeco. El segundo se esculpió con fórmulas: cada parte del cuerpo es una distancia matemática y el resultado se convierte en malla y se remata en Blender. Tiene 50 560 triángulos y ocupa 1,6 MB. [Así se genera](../scripts/gaspar/README.md).

### Personajes con cara de amigo

Algunos tripulantes se inspiran en amigos de Víctor, que aceptaron salir. Sus fotos originales no están en este repositorio ni en la web. Las cabezas nuevas las creó un generador a partir de esas fotos, así que su color y su forma derivan de ellas.

Es la parte más difícil. Una cara que se parece «casi» se nota mucho más que una inventada. Tras varios intentos con medidas y Blender, probamos **Higgsfield**, que genera un modelo 3D a partir de una imagen:

| | Cabeza de Higgsfield (Tripo H3.1) | Nemo entero en el juego |
| --- | --- | --- |
| Triángulos | 1,48 millones | 49 686 |
| Peso | 62,6 MB | unos 2 MB |
| Coste | 12 créditos | — |

El parecido mejoró mucho. A cambio, la nuca es inventada, porque el generador solo vio la cara, y pesa demasiado para un móvil. Después se limpió y se aligeró en Blender. Las cabezas llegaron en la 0.17.0.

<a name="farina"></a>

## Fariña Express

![Tres versiones del juego nocturno](proceso/evolucion-farina.jpg)

Empezó como una broma escondida y acabó con su propio menú. En la 0.10.0 era de neón. En la 0.12.0 ganó orillas y espuma. En la 0.15.0 el mar refleja la luna y las farolas, hay cuenta atrás y puedes elegir máquina. La resolución se adapta al teléfono.

En la 0.17.0 llegaron Sito Miñanco, con una cara inventada, y la canción de Gaspar. En la 0.19.0, una historia contada con bocadillos que salen de quien habla.

<a name="trailer"></a>

## El tráiler

[![Gaspar salta junto a un láser con la vela de España, al atardecer](trailer/portada.jpg)](https://drive.google.com/file/d/10GzYz-QpMnCOq5ZF0jwNYEtCV-ZmwTqZ/view)

El encargo fue llevar al juego el lenguaje del tráiler de un gran videojuego de mundo abierto, sin copiar nada suyo. El texto entero está en [trailer/PROMPT.md](trailer/PROMPT.md). No se generó ningún plano con vídeo por IA: una grabadora mueve la cámara dentro de la escena del juego, para el reloj y guarda una imagen por fotograma. Cada toma es una ficha con la salida, el barco, la tripulación, el viento, la luz y el recorrido de la cámara.

El montaje sigue la canción de Gaspar: un corte por compás, medios compases en los detalles y compases dobles en las vistas aéreas. El sonido de fondo es el del juego, calculado toma a toma. La ría suena sola al principio, con gaviotas, y baja casi al mínimo cuando entra la canción.

Hicieron falta cuatro versiones. En la primera las caras quedaban lejos y faltaba dron. En la tercera, un velero parecía ir derecho contra un muelle de Vigo. En la cuarta llegaron la noche en Rande, la regata con diez barcos, tres compañeras nuevas y una barca hinchable a la deriva. Con la cámara a sotavento la vela tapaba a la tripulación, así que casi todo se rodó por barlovento.

Tiene sus trampas, y están contadas: la regata del juego lleva tres rivales y aquí salen diez, y las gaviotas suenan más alto que al jugar. La lista de planos y lo que queda lejos del encargo están en [trailer/README.md](trailer/README.md).

<a name="noche"></a>

## La noche

![Un J/80 delante de la luna llena, con Vigo encendido al fondo](proceso/noche-luna.jpg)

La luna y las estrellas se calculan para una fecha concreta. Los faros parpadean con su ritmo real y los barcos llevan sus luces. Se encienden también las ventanas de los edificios de toda la ría.

En las pruebas salió una franja clara a rayas junto a la orilla. Las luces de la ciudad se juntaban en el reflejo cuando el agua estaba en calma. Se separaron antes de publicar.

<a name="cielo"></a>

## El cielo y la carta

![Orión en tres capas: solo las estrellas, las figuras con sus nombres y la ficha del juego](proceso/capas-cielo.jpg)

La misma noche en tres capas. A la izquierda, las estrellas, cada una con su brillo y su color. En el centro, las figuras y los nombres. A la derecha, lo que sale al tocar Orión: qué es y hacia dónde lleva cada línea.

```mermaid
flowchart LR
    A["⭐ Catálogo abierto<br>1.394 estrellas"] --> C["🧮 Giro de la Tierra,<br>fecha y hora"]
    B["🌙 Sol, Luna<br>y planetas"] --> C
    C --> D["🔭 Cielo de la ría"]
    D --> E["Firmamento"]
    D --> F["Guiarse por<br>las estrellas"]
    D --> G["La noche<br>del juego"]
```

- Las estrellas salen de [d3-celestial](https://github.com/ofrohn/d3-celestial). El catálogo más conocido, el de Yale, se quedó fuera porque su licencia no está clara.
- Las posiciones se comparan con las de **JPL Horizons**, el servicio de la NASA, y con Astropy. La diferencia es de pocos minutos de arco: mucho menos que el ancho de la Luna.
- Lo que dice cada lección se comprueba con ese mismo cielo. Si un texto pide buscar el Carro, una prueba confirma que a esa hora está a la vista.

![A la izquierda, una demora al Faro de Cíes con los prismáticos; a la derecha, dos demoras que se cruzan en la carta](proceso/demora-y-carta.jpg)

**Estrellas que no parecen píxeles.** Las débiles ocupaban un par de píxeles y se veían cuadradas. Ahora ninguna baja del tamaño en que un punto sale redondo, y lo que gana en ancho lo pierde en luz. Las brillantes llevan un halo suave, y las líneas de las figuras se paran antes de tocarlas.

![El astrolabio a bordo, con el Sol de mediodía y con la Polar](proceso/astrolabio-sol-y-polar.jpg)

**El astrolabio** está modelado con las proporciones de una pieza del museo de Greenwich. Sus once medidas se compararon con el Observatorio Naval de Estados Unidos: difieren menos de medio minuto.

**La noche.** El ritmo de los faros sale de la lista de la Autoridad Portuaria de Vigo, y las luces de los barcos, del reglamento de abordajes. Al contrastarlos, tres faros cambiaron de ritmo. En el primer vídeo de prueba los montes parecían iluminados de día: era un fallo de la grabación, no del juego.

**La carta la dibuja el juego.** Usa su propio relieve y los fondos de EMODnet, sin copiar ninguna carta oficial. En la última lección el barco navega de verdad: apuntas a dos sitios de la costa, trazas las dos líneas y el juego te enseña dónde estabas.

**Un alumno que no sabe nada.** Cada lección la hace antes un programa que solo obedece lo que pone en pantalla. Si se atasca, se corrige el texto.

## El logo

![Doce bocetos numerados](proceso/logos.jpg)

Doce bocetos hechos con ayuda de IA. Ganó el **02, «A toda vela»**, que después se redibujó en vectores con el perfil real de las Cíes. De ahí salen también los colores del juego. [Ver el cuaderno de marca](opciones-logos/).

<p align="center"><img src="proceso/ui/ola.svg" width="100%" alt=""></p>

<a name="antes"></a>

## Antes y después

Casi todo se hizo varias veces. Son capturas del juego, casi siempre desde el mismo sitio.

### La costa

![San Martiño, antes y ahora: la playa, la caseta de piedra y el muelle](proceso/antes-san-martino.jpg)

**San Martiño.** La arena era una mancha lisa. Ahora tiene orilla mojada, rocas escaneadas con licencia CC0, pinar, caseta y muelle. Las fotos de Víctor sirvieron de referencia y no están en el juego.

![Monteferro y Cabo Home, antes y ahora](proceso/antes-cabos.jpg)

**Los cabos.** Monteferro y Cabo Home cambian el blanco con piedras sueltas por granito, matorral y tierra.

![Baiona, antes y ahora: la muralla de Monterreal y el puerto](proceso/antes-baiona.jpg)

![El centro de Vigo, Cangas y Baiona desde el aire, antes y ahora](proceso/antes-ria.jpg)

**Toda la ría.** Los edificios salen de su sitio real, con su planta, altura y color de tejado. El relieve de 2 metros, las alturas y la foto aérea de 2023 son de la Xunta. Las ventanas y fachadas son inventadas. *Cartografía cedida por © Instituto de Estudos do Territorio. Xunta de Galicia.*

Hay muchas más comparaciones, zona a zona, en [Localizaciones](localizaciones/README.md).

#### Dos ventanas entre los pinos

A la salida del puente de Rande, hacia San Simón, faltaba el cargadero del Alemán. [Los vuelos de 2014 a 2024](revisiones/rande-aleman/medidas.md) permitieron medir la dirección de los dos largueros. Desde el agua se ve lo que falta en una ortofoto. Las patas se abren hacia los lados y la luz atraviesa los dos vanos.

| Redondela en 2014 | En el juego, desde el agua |
| --- | --- |
| [![El cargadero con la autopista al fondo](revisiones/rande-aleman/cargadero-6.jpg)](https://commons.wikimedia.org/?curid=30588901) | [![El mismo costado recreado con el puente ampliado detrás](revisiones/rande-aleman/costado.jpg)](revisiones/rande-aleman/) |

*Foto de [HombreDHojalata](https://commons.wikimedia.org/?curid=30588901), [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).*

Al mirar la estructura desde arriba apareció un pino a través del hormigón. [El vuelo sobre la maqueta y las dos tomas del juego](revisiones/rande-aleman/#una-rama-sobre-el-hormigón) muestran el despeje de las copas sin mover el resto del monte.

### El mar

![San Martiño y Rodas, antes y ahora: el agua deja ver el fondo](proceso/antes-mar.jpg)

**Un fondo de verdad.** El color del agua sale de la profundidad, con datos de EMODnet, y se calcula en cada píxel. La luz sigue la misma ola que mueve el barco.

![San Martiño antes y ahora, con rocas bajo el agua](proceso/antes-fondo.jpg)

**Rocas bajo el agua.** La segunda vuelta añadió rocas y algas en las calas de las Cíes.

### Los barcos

![Winches, mástil y barandillas, antes y ahora](proceso/antes-metal.jpg)

**Metal que parece metal.** Mástiles, winches y barandillas pierden el tono azulado.

![La espuma en la proa del Cat 16, antes y ahora](proceso/antes-espuma.jpg)

**La espuma de proa.** Era un rectángulo. Ahora se abre en V.

### La tripulación

![Gaspar al timón de los cuatro barcos, antes y ahora](proceso/antes-gaspar-timon.jpg)

**Un delfín sentado.** Dobla la cola sobre el banco y ya no atraviesa la bañera.

| ![Las manos en la caña, antes y ahora](proceso/antes-manos.jpg) | ![Las nucas de Gabi y Grumete Patoso, antes y ahora](proceso/antes-nucas.jpg) |
| :---: | :---: |
| El puño rodea la caña y la otra mano descansa | Gabi recupera la visera y Patoso, el corte de pelo |

<p align="center"><img src="proceso/ui/ola.svg" width="100%" alt=""></p>

<a name="errores"></a>

## Lo que salió mal

![El cantil de las Cíes en tres versiones: con arbustos a lunares, con grietas y con granito](proceso/evolucion-cies.jpg)

| Qué pasó | Qué hicimos | Qué aprendimos |
| --- | --- | --- |
| **Un cantil con lunares.** Los arbustos salían repartidos como en un pastel. | Roca al descubierto, matas solo en las repisas y grietas orientadas. | Lo repetido delata al ordenador antes que lo feo. |
| **Los barcos no viraban.** Se quedaban clavados de proa al viento. | Curvas de velocidad propias y arrancada suficiente en los cuatro. | Probar la maniobra completa, no solo que el timón gire. |
| **Personas de juguete.** | Tres generaciones de figuras. | Si el fondo es realista, la gente también tiene que serlo. |
| **Caras que no convencían.** Se aplazaron el mismo día que iban a salir. | La 0.15.0 se publicó sin ellas. | Se puede publicar lo bueno y dejar fuera lo que falta. |
| **Casi sin minutos de GitHub Actions.** Llevábamos 1809 de 2000. | Pruebas en local y Actions solo con arranque manual. | Una IA que guarda a menudo gasta mucha integración continua. |
| **El entorno en la nube no arrancaba.** | Se trabajó un tiempo desde GitHub, sin terminal, y se dejó escrito qué faltaba por probar. | Decir «esto no lo he comprobado» ahorra sustos. |
| **El servidor recomprimía las fotos del mapa.** | Esas teselas se guardan con extensión `.bin`. | Comprobar lo que llega al navegador, no solo lo que subes. |
| **En pausa salía el tripulante antiguo.** El nuevo terminaba de bajar y nadie repintaba. | La escena se repinta cuando llega cada modelo. | La pausa también hay que probarla. |
| **El juego se congelaba en el móvil.** Un dato de Gaspar usaba una palabra reservada de WebGPU y se perdía el fotograma entero. | Otro nombre y una protección que omite solo el objeto que falla. | Las pruebas iban con WebGL y el teléfono con WebGPU. Ahora se prueban los dos. |
| **Casas que eran árboles.** El vuelo de alturas daba 139 casas de más en Ons, y en Sálvora eran falsas todas. | Mirarlas una a una sobre la foto aérea y quitarlas. | Un dato oficial también hay que contrastarlo. |
| **Un cabo sin rocas.** El relieve estatal se acaba antes de la punta del Cap de Creus. | Se cambió al LiDAR catalán, que sí llega. | Si algo sale demasiado liso, mirar primero si hay datos. |

## Cómo lo probamos

- **Más de 1.000 pruebas automáticas** de física, costa, choques, regata, modelos, cielo y carta.
- **Un navegador real** que abre el juego, toca los mandos y saca capturas en móvil, tableta y escritorio.
- **Un piloto automático.** En la 0.2.1 navegó 13,22 millas simuladas, de San Simón a las Cíes, sin tocar nada.
- **Lo que falta.** Medir la fluidez en iPhone y iPad reales. Las capturas se hacen sin tarjeta gráfica y no sirven para eso.

## Hazlo tú

```sh
npm ci
npm run dev
```

Necesitas Node 24. Blender y Python solo hacen falta para regenerar modelos o terreno. Más detalles en [Desarrollo](DESARROLLO.md).

**Si vas a hacer algo parecido con IA**, esto es lo que más nos sirvió:

1. Pide una cosa por conversación.
2. Haz que cada cambio visual venga con una captura.
3. Guarda las decisiones en el repositorio, no en el chat.
4. Deja que una sola tarea una y publique.
5. Mira la licencia antes de usar un modelo, no después.

<a name="creditos"></a>

## Créditos

| Recurso | Uso | Licencia |
| --- | --- | --- |
| [IGN, PNOA y Xunta de Galicia](../GEODATA.md) | Relieve y fotos aéreas | CC BY 4.0 |
| [Instituto de Estudos do Territorio, Xunta de Galicia](../GEODATA.md) | Relieve de 2 m, alturas de edificios y foto aérea de 2023 | Cesión con atribución |
| [Institut Cartogràfic i Geològic de Catalunya](https://www.icgc.cat/) | Relieve de 1 m del Cap de Creus | CC BY 4.0 |
| [OpenStreetMap](https://www.openstreetmap.org/copyright) | Edificios, muelles, murallas y faros | ODbL, © colaboradores de OpenStreetMap |
| [Wikimedia Commons](localizaciones/fotos-y-licencias.md) | Fotos reales de Localizaciones, solo para comparar | Autor y licencia en cada foto |
| [EMODnet](../ASSETS.md) | Fondo del mar | CC BY 4.0 |
| [MakeHuman / MPFB2](https://github.com/makehumancommunity/mpfb2) | Cuerpos de la tripulación | CC0 |
| [Three.js](https://threejs.org/) | Motor 3D | MIT |
| [Poly Haven](https://polyhaven.com/license) y [ambientCG](https://docs.ambientcg.com/license/) | Texturas de los barcos | CC0 |
| [d3-celestial](https://github.com/ofrohn/d3-celestial) | Estrellas y constelaciones | BSD de 3 cláusulas |
| [Blender](https://www.blender.org/) | Modelado, simulación de ropa y pintura | GPL, solo como herramienta |
| [Simple Icons](https://simpleicons.org/) | Iconos de esta página | CC0. Las marcas son de sus dueños |

La lista completa está en [Activos y derechos](../ASSETS.md).

<p align="center">
  <a href="../README.md"><img src="proceso/ui/portada-es.svg" height="54" alt="Portada"></a>
  <a href="https://sailing.victorcordoba.com/"><img src="proceso/ui/jugar-es.svg" height="54" alt="Jugar en el navegador"></a>
</p>

Es un juego. No lo uses para navegar de verdad.
