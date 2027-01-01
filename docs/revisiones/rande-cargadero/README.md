# Coto Wagner desde el agua

| Fotografía del 24 de julio de 2026 | Simulador · `259fb59a` |
| --- | --- |
| [![Los tres cajones de hormigón, la torre y la pasarela a tierra](../../pruebas/bajo-rande/fotos/rande-coto-wagner.jpg)](https://commons.wikimedia.org/?curid=197121478) | ![La nueva celosía y la torre desde la misma dirección](ahora.jpg) |

*[Cargadoiro de Rande](https://commons.wikimedia.org/?curid=197121478), Bene Riobó, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). [Procedencia de las fotografías](../../ASSETS.md).*

Desde la rueda del Oceanis, tras rebasar Rande hacia San Simón, el jugador debería identificar tres apoyos anchos en el agua y el perfil quebrado de la máquina. La antigua [pasarela industrial](https://github.com/victor-cordoba/rias-sailing/blob/8b5d9c75/src/port.ts#L1189-L1211) ya seguía los dos ejes aproximados. Le faltaban la escala vertical y los huecos del cargadero.

## El plano

Desde el oeste, al mediodía, una luz de verano deja ver las manchas de óxido sobre el metal descolorido. En el agua, el verdín marca la carrera de la marea. En el segundo término se tiene que distinguir el cielo a través de la celosía. Detrás quedan las dos laderas de la ensenada. La señal más útil al avanzar es el desplazamiento de la torre respecto al apoyo intermedio del ramal de tierra.

La [cámara de comprobación](../../../scripts/qa/rande-cargadero-vistas.json) mira desde la zona del Meirande. Para la foto de Bene Riobó, los 45 mm de la óptica y la resolución en el plano focal de 1344,36 píxeles por centímetro dan unos 1936 píxeles de focal en la copia de 960 × 640. El campo vertical es de 18,77°. Se han ajustado la posición, la altura y la orientación a las esquinas de los cajones. El ojo cae a unos 7,4 m. Es una hipótesis de perspectiva. No se conoce la marea y la cámara virtual está nivelada. Para las pruebas desde cubierta se baja a 2,67 m.

## Planta y materiales

[![Ortofoto de 2023, cuatro apoyos en el mar y la unión a tierra](pnoa-2023.jpg)](https://ideg.xunta.gal/servizos/rest/services/Raster/PNOA_2023/ImageServer/exportImage?bbox=528440%2C4681650%2C528680%2C4681830&bboxSR=25829&imageSR=25829&size=1600%2C1200&format=jpg&f=image)

*Cartografía cedida por © Instituto de Estudos do Territorio. Xunta de Galicia. PNOA 2023. Recorte original de 240 × 180 m en ETRS89 UTM 29N. Resolución de salida de 15 cm por píxel. [Sistema de referencia del juego](../../../GEODATA.md).*

| Elemento | Lectura de la planta |
| --- | --- |
| Eje de la celosía principal | Del píxel (226,5, 620) al (1150, 193). Aproximadamente 152,45 m por 12 m, con 24,65° hacia el norte desde el este |
| Cajones del frente | Tres, de unos 24 m, con arranques a unos 0, 64 y 127 m del extremo occidental |
| Torre | A unos 130 m del mismo extremo. Su carro cruza el bastidor |
| Ramal de tierra | Eje a unos 148 m. Apoyo intermedio hacia los 50 m transversales y llegada a la ribera a unos 93 m |

[![Pintura industrial gastada, letras en los cajones, apoyos troncopiramidales y cerchas del cargadero](../../pruebas/bajo-rande/fotos/coto-wagner-2014.jpg)](https://commons.wikimedia.org/?curid=30588900)

*[Cargadoiro Coto Wagner, Minero Siderúrgica de Ponferrada](https://commons.wikimedia.org/?curid=30588900), HombreDHojalata, 10 de enero de 2014, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). La inscripción se lee con más claridad que en 2026. El [panel de Redondela](https://commons.wikimedia.org/?curid=136335851) distingue esta instalación del cargadero del Alemán, junto al museo.*

Las alturas de los apoyos, los perfiles metálicos y los gálibos son estimaciones visuales. El [vuelo de alturas de 2009–2010](https://ideg.xunta.gal/servizos/rest/services/Elevacions/AlturaObxectos_PNOA09_10/MapServer) permite comprobar el orden de magnitud. Sus clases de altura y las zonas interpoladas sobre el agua impiden leer las cotas de las vigas o de la punta de la pluma. El paso físico del juego es solo una simulación.

## La silueta antes del óxido

| Meirande · Bene Riobó, 2026 | La geometría del juego en Blender 4.3.2 |
| --- | --- |
| [![Foto real del brazo elevado](../../pruebas/bajo-rande/fotos/rande-coto-wagner.jpg)](https://commons.wikimedia.org/?curid=197121478) | ![Arcilla con el brazo, la pasarela y los dos vanos entre los cajones](arcilla.jpg) |

En la primera versión la pluma subía ocho metros hacia fuera y su extremo caía unos 25 píxeles a la izquierda de la referencia. Al reducir ese desplazamiento a 3,15 m, la punta del brazo y el apoyo de la pasarela quedan a menos de cinco píxeles **en horizontal** de la foto de 960 × 640. En vertical se admite un error mayor por la marea y la inclinación de la cámara. [Prueba de proyección, apoyo y contacto](../../../tests/rande-cargadero.test.mjs).

![Cajón con una figura de escala sobre la coronación y perfiles de acero en primer término](apoyos.jpg)

La figura de 1,75 m y el plano de agua son guías exclusivas de Blender. Los cajones, las pilas, los carriles, cables y bastidores proceden del mismo modelo de Three.js que usa el juego. La versión cercana reúne 846 piezas en seis lotes y 13 768 triángulos. A distancia quedan 5 852 y 2 148 triángulos. El fichero editable conserva las cámaras y separa las piezas por familia.

Con Node 24 y Blender 4.3.2, desde la raíz del repositorio se puede obtener el archivo `Coto-Wagner-Rande.blend` y los cinco encuadres en gris. Para procesar solo dos, añadir por ejemplo `desde-meirande primera-pila` al último comando.

```sh
mkdir -p /tmp/coto
node scripts/qa/rande-cargadero-arcilla.mjs /tmp/coto/modelo.json
blender -b --factory-startup -noaudio -t 2 --python-exit-code 2 --python scripts/blender/rande-cargadero.py -- /tmp/coto/modelo.json /tmp/coto
```

El agua entre los cajones queda libre para el casco. Se comprueba por separado si el aparejo tropieza con el bastidor a la altura de marea del juego. El gálibo representado bajo el frente es de 7,72 m sobre el cero de la escena y de 12,1 m bajo el ramal. Son **cotas de la simulación**, sin validez náutica.

## El cambio desde cinco posiciones

| Antes · `8b5d9c75` | Con el cargadero · `259fb59a` |
| --- | --- |
| ![Pasarela baja y estrecha sobre postes desde Meirande](antes.jpg) | ![Los tres cajones desde Meirande](ahora.jpg) |
| ![Fila de postes vista desde el tablero al atardecer](antes-desde-el-puente.jpg) | ![Torre y celosía al salir del vano de Rande](desde-el-puente.jpg) |
| ![Desde la ría, antes de situar la máquina](antes-desde-la-ria.jpg) | ![La torre cae ahora a babor vista desde el norte](desde-la-ria.jpg) |
| ![Soportes lisos desde el agua](antes-primera-pila.jpg) | ![Perfil de acero, verdín en la franja húmeda, manchas bajo las pilas y sombra sobre el hormigón](primera-pila.jpg) |
| ![El ramal a tierra tenía una hilera de postes](antes-pasarela.jpg) | ![Ramificación en el extremo con pórtico de apoyo y embarque a tierra](pasarela.jpg) |

El hierro conserva zonas de pintura clara y manchas de corrosión. El hormigón recibe el dibujo de los tablones del encofrado, escurridos y una banda de algas. La humedad sigue el nivel del agua. Las letras, las sales y la marca alta de crecimiento se quedan sobre el hormigón. Las sombras de los carriles de abajo, los travesaños y la cinta se proyectan según la dirección del sol. No se ha reproducido la sombra de cada cable de la torre.

Las [texturas y su origen](../../ASSETS.md#coto-wagner--superficies-y-señales-de-uso) ocupan 187 358 bytes en cinco WebP. En la prueba desde el Náutico se mantiene la versión lejana. Al acercarse a Rande llegan los cinco ficheros una sola vez. Se cambia el material cuando están todos disponibles. Si se corta una descarga se conserva la estructura con los materiales básicos.

| WebGL 2 | WebGPU |
| --- | --- |
| ![Detalle de la primera pila en WebGL 2](primer-plano-control.jpg) | ![Detalle de la primera pila en WebGPU](primer-plano-gpu.jpg) |

La cámara de detalle está en (6012,8 m, 2,67 m, −4831 m), mira al este y cubre 38° verticales. Los dos motores dan un contraste de 47,87 y 47,83 sobre 255 en la zona central. En el par de JPEG de 960 × 640 el error cuadrático medio con raíz es de 3,63 niveles sobre 255. La medida incluye parte del mar y el monte. No aísla los materiales. WebGPU avisó de una llamada de dibujo sin índices durante la preparación. No se registró ningún error de validación.

Para repetir las cinco vistas con la cámara del juego se usa el [control de referencias](../../../scripts/qa/rande-referencias.mjs). Con Chromium instalado fuera de `/usr/bin/chromium`, indicar su ruta en `CHROME_PATH`.

```sh
COTO=1 WEBGPU=0 ASENTAR=0 PINTADAS=3 node scripts/qa/rande-referencias.mjs /tmp/coto-gl
COTO=1 WEBGPU=1 ASENTAR=0 PINTADAS=3 node scripts/qa/rande-referencias.mjs /tmp/coto-gpu desde-meirande primera-pila
node --test tests/rande-cargadero.test.mjs tests/rig-contact.test.mjs
node scripts/geo/passage.mjs
```

La comparación de cinco vistas se hizo con [vistas.mjs](../../../scripts/mapas/vistas.mjs) y el mismo [archivo de cámaras](../../../scripts/qa/rande-cargadero-vistas.json) antes y después. El control específico usa el mismo ojo desde el principio de la toma, registra los recursos cargados y guarda un JSON junto a la foto. Las teselas pueden tardar distinto tiempo en llegar. No se deben usar las diferencias de fondo de dos fotogramas como una medición del tiempo de dibujo.

**Lo que falta.** Desde Meirande aún destacan la pérdida de casas en la ladera opuesta, el poco contraste del monte y la ausencia del reflejo local de cada apoyo sobre el mar. La pareja de fotos de 2014 y 2026 ayuda a separar el deterioro real del material del cambio de sol y de marea.
