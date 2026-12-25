<h1 align="center">Cómo se hizo<br>O Capitán do Carallo</h1>

<p align="center">
  <a href="COMO-SE-HIZO.md"><img src="proceso/ui/es-on.svg" height="40" alt="Español"></a>
  <a href="MAKING-OF.md"><img src="proceso/ui/en-off.svg" height="40" alt="English"></a>
</p>

<p align="center">Un juego de vela en 3D con la ría de Vigo de verdad, hecho con dos inteligencias artificiales,<br>una persona dando órdenes y bastantes cosas que hubo que rehacer.</p>

<p align="center">
  <a href="../README.md"><img src="proceso/ui/portada-es.svg" height="54" alt="Portada"></a>
  <a href="https://sailing.victorcordoba.com/"><img src="proceso/ui/jugar-es.svg" height="54" alt="Jugar en el navegador"></a>
</p>

<p align="center">
  <img src="proceso/ui/t-astra.svg" height="34" alt="GPT Astra 6.3 · Codex">
  <img src="proceso/ui/t-claude.svg" height="34" alt="Claude Opus 5.6">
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
  <a href="#cifras"><img src="proceso/ui/ir-cifras.svg" height="36" alt="En cifras"></a>
  <a href="#mapa"><img src="proceso/ui/ir-mapa.svg" height="36" alt="La ría"></a>
  <a href="#flota"><img src="proceso/ui/ir-flota.svg" height="36" alt="Los barcos"></a>
  <a href="#gente"><img src="proceso/ui/ir-gente.svg" height="36" alt="La tripulación"></a>
  <a href="#antes"><img src="proceso/ui/ir-antes.svg" height="36" alt="Antes y después"></a>
  <a href="#errores"><img src="proceso/ui/ir-errores.svg" height="36" alt="Lo que salió mal"></a>
  <a href="#creditos"><img src="proceso/ui/ir-creditos.svg" height="36" alt="Créditos"></a>
</p>

<p align="center"><img src="proceso/ui/ola.svg" width="100%" alt=""></p>

![El mismo barco en las versiones 0.1.0, 0.4.0, 0.10.0 y 0.15.0](proceso/evolucion-barco.jpg)

<p align="center">Del primer prototipo a la 0.15.0, en menos de dos días. Lo que vino después está en <a href="#antes">Antes y después</a>.</p>

<a name="cifras"></a>

## En cifras

<p align="center"><img src="proceso/ui/cifras-es.svg" width="600" alt="799 commits, 33 pull requests, 46 versiones, 692 pruebas automáticas, 46 900 líneas de TypeScript y unas 40 horas con actividad"></p>

Son datos tomados al preparar la 0.31.0, el 25 de diciembre de 2026. Las horas son las que se estimaron con la 0.21.0 y no se han vuelto a calcular.

> **De dónde salen las 40 horas.** Son una estimación. Nadie llevó un reloj. Hemos tomado la hora de 345 commits de todas las ramas, sin contar fusiones, y hemos sumado el tiempo entre uno y el siguiente cuando pasan 60 minutos o menos. Salen 39,3 horas. Con un límite de 45 minutos salen 35,0 y con uno de 90, 40,6.
>
> Miden cuándo hubo actividad en el repositorio, no horas de una persona al teclado. Las IA trabajaron también de noche y a veces varias tareas a la vez. Falta lo anterior al primer commit, como la investigación.

## Quién hizo qué

| | Papel |
| --- | --- |
| **León** | Tuvo la idea, dirigió desde un iPad, probó, eligió y mandó repetir. Sus amigos fueron pidiendo cosas en un grupo. |
| **Codex, con GPT Astra 6.3** | Levantó el proyecto: el motor, la ría, los cuatro barcos, la regata, la escuela y el primer Fariña Express, de la 0.1.0 a la 0.13.0. Después volvió para modelar los barcos en Blender. |
| **Claude Opus 5.6** | Tomó el relevo en la 0.14.0: viradas, regata con ceñida, luz y mar, personas modeladas, costa con edificios reales, Gaspar, el nuevo Fariña Express, las maniobras, la noche y esta documentación. |

Los commits no indican qué modelo de GPT usó Codex. Ese dato es de León.

## Cómo trabajamos

```mermaid
flowchart LR
    A["💬 León pide algo<br>desde el iPad"] --> B["🧵 Un hilo por tema:<br>física, personas, noche…"]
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

<a name="fases"></a>

## Las etapas

| Cuándo (UTC) | Versiones | Qué pasó |
| --- | --- | --- |
| 21 dic, 16:09 | 0.1.0 | Primer commit. Un velero, un mar y unas islas inventadas. |
| 21 dic, 17:11 | 0.2.0 → 0.7.3 | Entra el relieve real. Vigo, Cangas, Rande, San Simón y las Cíes, con carta, prismáticos, marea y paseos con piloto. |
| 22 dic, 06:49 | 0.8.0 → 0.12.0 | J/80, Oceanis e ILCA. Sonido, delfines, Fariña Express, regata, tripulantes, logo y Baiona. |
| 22 dic, 17:23 | 0.13.0 | Cat 16 con trapecio y la costa de Bouzas a Coruxo. |
| 22 dic, 23:38 | 0.14.0 | Llega Claude. Las viradas funcionan en los cuatro barcos y la regata tiene ceñida. |
| 23 dic, 01:07 | 0.15.0 | Personas modeladas, bosques, luz nueva y Fariña Express rehecho. |
| 23 dic, 09:06 | 0.16.0 → 0.17.0 | Barcos con madera, tela y metal. Portada nueva, selector de tripulantes en 3D y Sito Miñanco. |
| 23 dic, 14:43 | 0.18.0 | El mar nuevo, con fondo real y luz en cada píxel. |
| 23 dic, 20:41 | 0.19.0 | Infiesta a bordo, Gaspar sentado y la historia de Fariña Express. |
| 24 dic | 0.20.0 → 0.21.0 | Edificios y relieve reales, spinnaker, motor, rizos y noche con luna y faros. |
| 24 dic | 0.22.0 → 0.24.0 | Cámaras en un botón, inicio «Regata», ajustes nuevos, varadas, más costa hasta Panxón y un aparejo que choca. |
| 24 dic | 0.25.0 → 0.26.0 | Pirata Fracasado, velas de color, barcos comparados con fotos reales, poleas que giran y un segundo tripulante a elegir. |
| 24 dic | 0.27.0 | Escuela de vela con tres lecciones, amanecer, niebla y tormenta con rayos y truenos. |
| 25 dic | 0.28.0 | Atraque de costado y de popa en el Náutico de Vigo y en el Monte Real de Baiona, y más sitio para la tripulación del J/80 en regata. |
| 25 dic | 0.29.0 | Una familia de orcas que acompaña al barco o va a por el timón, tres amigas a la deriva en una hinchable y las mismas tres de tripulantes en regata. |
| 25 dic | 0.30.0 | Espuma más suave pegada al casco, estela de tres líneas más marcada y brazos naturales en las tres amigas. |
| 25 dic | 0.31.0 | Spinnaker en la regata, también en los rivales; vía de agua, fallo eléctrico y niebla súbita; entrenamiento PER con las partes del barco; prismáticos de 2 a 12 aumentos. |

📒 **[Los 799 commits, uno a uno](proceso/commits.md)** · [Historial de versiones](../CHANGELOG.md)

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

El proceso completo está en [Geodatos](../GEODATA.md).

<a name="flota"></a>

## Los barcos

**Los barcos del juego son propios.** No se compró ninguno. Sí descargamos un modelo libre, el [ILCA 7 de olli tuunanen](../assets/ilca7/), con licencia MIT. Sirve para comparar proporciones y no aparece en el juego. Los cuatro cascos se construyen con código TypeScript propio, a partir de medidas públicas y fotos que solo sirvieron para mirar.

| Barco | Referencia |
| --- | --- |
| J/80 | [Ficha del fabricante](https://jboats.com/j80-tech-specs) |
| Oceanis 34.1 | [Medidas de Beneteau](https://www.beneteau.com/oceanis/oceanis-341) |
| ILCA 7 | Fotos de la clase, consultadas y no incluidas |
| Cat 16 | Inspirado en el [Hobie 16](https://www.hobie.com/sail/hobie-16/), sin usar su marca ni sus datos de velocidad |

El código dibuja el casco, la cubierta, los cabos y las poleas. También las velas, que se deforman con el viento. La física corre a 60 pasos por segundo y cada barco tiene su propia curva de velocidad. Es un juego: esas curvas no están medidas en barcos reales.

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

Algunos tripulantes se inspiran en amigos de León, que aceptaron salir. Sus fotos originales no están en este repositorio ni en la web. Las cabezas nuevas las creó un generador a partir de esas fotos, así que su color y su forma derivan de ellas.

Es la parte más difícil. Una cara que se parece «casi» se nota mucho más que una inventada. Tras varios intentos con medidas y Blender, probamos **Higgsfield**, que genera un modelo 3D a partir de una imagen:

| | Cabeza de Higgsfield (Tripo H3.1) | Nemo entero en el juego |
| --- | --- | --- |
| Triángulos | 1,48 millones | 49 686 |
| Peso | 62,6 MB | unos 2 MB |
| Coste | 12 créditos | — |

El parecido mejoró mucho. A cambio, la nuca es inventada, porque el generador solo vio la cara, y pesa demasiado para un móvil. Después se limpió y se aligeró en Blender. Las cabezas llegaron en la 0.17.0.

## Fariña Express

![Tres versiones del juego nocturno](proceso/evolucion-farina.jpg)

Empezó como una broma escondida y acabó con su propio menú. En la 0.10.0 era de neón. En la 0.12.0 ganó orillas y espuma. En la 0.15.0 el mar refleja la luna y las farolas, hay cuenta atrás y puedes elegir máquina. La resolución se adapta al teléfono.

En la 0.17.0 llegaron Sito Miñanco, con una cara inventada, y la canción de Gaspar. En la 0.19.0, una historia contada con bocadillos que salen de quien habla.

## El tráiler

[![Gaspar salta junto a un láser con la vela de España, al atardecer](trailer/portada.jpg)](trailer/trailer.mp4)

El encargo fue llevar al juego el lenguaje del tráiler de un gran videojuego de mundo abierto, sin copiar nada suyo. El texto entero está en [trailer/PROMPT.md](trailer/PROMPT.md). No se generó ningún plano con vídeo por IA: una grabadora mueve la cámara dentro de la escena del juego, para el reloj y guarda una imagen por fotograma. Cada toma es una ficha con la salida, el barco, la tripulación, el viento, la luz y el recorrido de la cámara.

El montaje sigue la canción de Gaspar: un corte por compás, medios compases en los detalles y compases dobles en las vistas aéreas. El sonido de fondo es el del juego, calculado toma a toma. La ría suena sola al principio, con gaviotas, y baja casi al mínimo cuando entra la canción.

Hicieron falta cuatro versiones. En la primera las caras quedaban lejos y faltaba dron. En la tercera, un velero parecía ir derecho contra un muelle de Vigo. En la cuarta llegaron la noche en Rande, la regata con diez barcos, tres compañeras nuevas y una barca hinchable a la deriva. Con la cámara a sotavento la vela tapaba a la tripulación, así que casi todo se rodó por barlovento.

Tiene sus trampas, y están contadas: la regata del juego lleva tres rivales y aquí salen diez, y las gaviotas suenan más alto que al jugar. La lista de planos y lo que queda lejos del encargo están en [trailer/README.md](trailer/README.md).

## La noche

![Un J/80 delante de la luna llena, con Vigo encendido al fondo](proceso/noche-luna.jpg)

La luna y las estrellas se calculan para una fecha concreta. Los faros parpadean con su ritmo real y los barcos llevan sus luces. Se encienden también las ventanas de los edificios de toda la ría.

En las pruebas salió una franja clara a rayas junto a la orilla. Las luces de la ciudad se juntaban en el reflejo cuando el agua estaba en calma. Se separaron antes de publicar.

## El logo

![Doce bocetos numerados](proceso/logos.jpg)

Doce bocetos hechos con ayuda de IA. Ganó el **02, «A toda vela»**, que después se redibujó en vectores con el perfil real de las Cíes. De ahí salen también los colores del juego. [Ver el cuaderno de marca](opciones-logos/).

<p align="center"><img src="proceso/ui/ola.svg" width="100%" alt=""></p>

<a name="antes"></a>

## Antes y después

Casi todo se hizo varias veces. Son capturas del juego, casi siempre desde el mismo sitio.

### La costa

![San Martiño, antes y ahora: la playa, la caseta de piedra y el muelle](proceso/antes-san-martino.jpg)

**San Martiño.** La arena era una mancha lisa. Ahora tiene orilla mojada, rocas escaneadas con licencia CC0, pinar, caseta y muelle. Las fotos de León sirvieron de referencia y no están en el juego.

![Monteferro y Cabo Home, antes y ahora](proceso/antes-cabos.jpg)

**Los cabos.** Monteferro y Cabo Home cambian el blanco con piedras sueltas por granito, matorral y tierra.

![Baiona, antes y ahora: la muralla de Monterreal y el puerto](proceso/antes-baiona.jpg)

![El centro de Vigo, Cangas y Baiona desde el aire, antes y ahora](proceso/antes-ria.jpg)

**Toda la ría.** Los edificios salen de su sitio real, con su planta, altura y color de tejado. El relieve de 2 metros, las alturas y la foto aérea de 2023 son de la Xunta. Las ventanas y fachadas son inventadas. *Cartografía cedida por © Instituto de Estudos do Territorio. Xunta de Galicia.*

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

## Cómo lo probamos

- **692 pruebas automáticas** de física, costa, choques, regata y modelos.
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
| [EMODnet](../ASSETS.md) | Fondo del mar | CC BY 4.0 |
| [MakeHuman / MPFB2](https://github.com/makehumancommunity/mpfb2) | Cuerpos de la tripulación | CC0 |
| [Three.js](https://threejs.org/) | Motor 3D | MIT |
| [Poly Haven](https://polyhaven.com/license) y [ambientCG](https://docs.ambientcg.com/license/) | Texturas de los barcos | CC0 |
| [Blender](https://www.blender.org/) | Modelado, simulación de ropa y pintura | GPL, solo como herramienta |
| [Simple Icons](https://simpleicons.org/) | Iconos de esta página | CC0. Las marcas son de sus dueños |

La lista completa está en [Activos y derechos](../ASSETS.md).

<p align="center">
  <a href="../README.md"><img src="proceso/ui/portada-es.svg" height="54" alt="Portada"></a>
  <a href="https://sailing.victorcordoba.com/"><img src="proceso/ui/jugar-es.svg" height="54" alt="Jugar en el navegador"></a>
</p>

Es un juego. No lo uses para navegar de verdad.
