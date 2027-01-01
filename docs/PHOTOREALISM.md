# Cómo se construye una vista desde cubierta

[Dirección de seis escenas](CINEMATIC_DIRECTION.md) · [Fotos, encuadres y estudio del movimiento](VISUAL_REFERENCES.md) · [Créditos](ASSETS.md) · [Calidad visual](VISUAL_QA.md) · [Cómo se hizo](COMO-SE-HIZO.md)

| Rande desde San Simón, 24 de julio de 2026 | El simulador desde una posición estimada en la ensenada |
| --- | --- |
| [![Dos torres detrás de los reflejos del sol sobre la ría](pruebas/bajo-rande/fotos/rande-san-simon.jpg)](https://commons.wikimedia.org/?curid=201448171) | [![El brillo en la nueva superficie y las dos orillas](revisiones/rande-reflejos/ahora.jpg)](revisiones/rande-reflejos/) |

*Foto de [Bene Riobó](https://commons.wikimedia.org/?curid=201448171), [CC BY-SA 4.0][sa4]. El acimut y la altura del ojo son estimaciones. El [ajuste de cámara](VISUAL_REFERENCES.md#el-puente-visto-desde-san-simón) explica qué se conoce de la óptica.*

Para juzgar esta vista conviene tapar un instante la mitad superior. La foto conserva zonas oscuras entre reflejos diminutos hasta casi la otra orilla. En el juego, al primer intento, los destellos se unían en franjas largas. Al recuperar las pendientes de las olas que la malla suavizaba aparece más detalle. Aún se pierde demasiado pronto al fondo. Al destapar la foto aparece la segunda pista, la forma en que cada ladera se recorta detrás de los tirantes.

## Del encuadre a la navegación

1. **Fijar el plano.** Anotar la posición del casco, el ojo, el rumbo, el campo vertical, la fecha solar, el viento y la marea. Elegir una acción concreta. En [Bajo Rande](CINEMATIC_DIRECTION.md#01--bajo-rande) el patrón debe poder leer el rumbo, levantar la vista hasta el tablero y continuar gobernando.
2. **Separar escala y acabado.** Usar metros y coordenadas de la carta. Proyectar al menos dos puntos reconocibles de la fotografía. Comprobar apoyos, silueta y huecos con un material gris. En [Coto Wagner](revisiones/rande-cargadero/) se exportan las mismas 846 piezas que se dibujan en la vista próxima, con cinco cámaras y una figura de 1,75 m en Blender. La guía de escala queda fuera del juego.
3. **Iluminar la geometría.** Mirar al mediodía y a contraluz, de pie y a ras de agua. Comprobar por separado el disco solar, la dirección de la luz sobre cubierta, la porción de cielo tapada por el puente y el reflejo del agua. La [altura de los pilonos](revisiones/rande-cotas/) afecta tanto al perfil como al recorrido de la sombra.
4. **Asignar el material a escala.** Medir una repetición en metros. Conservar el color en sRGB y los datos de rugosidad, relieve y oclusión en lineal. La chapa se pule en los bordes de uso y pierde respuesta metálica donde se oxida. Las marcas de sal se quedan en la pared. La franja de humedad cambia con el nivel de agua.
5. **Dar una causa a cada movimiento.** Registrar el mismo instante de física para casco, aparejo, reflejo, cámara y sonido. Separar el movimiento del barco de la compensación del cuello. En la [rueda](https://github.com/victor-cordoba/rias-sailing/tree/7b4436ec26f20eaf51b3dd2da6e43c42c3bb7eb9/docs/revisiones/rande-manos), el eje y la tangente del aro guían los huesos de los dedos. Comparar la mano apoyada y el cambio de agarre, con giro en los dos sentidos.
6. **Volver a navegar.** Repetir el encuadre, girar la cabeza, cruzar los cambios de detalle y salir del plano por otra ruta. Revisar movimiento, entorno y sonido por separado. Guardar el instante del fallo, una imagen anterior, la corrección y los límites que queden.

## De la ortofoto al hierro

| El cargadero real, vista desde el agua | Geometría en Blender | Vista del juego |
| --- | --- | --- |
| [![Los tres cajones y la pluma sobre el carril](pruebas/bajo-rande/fotos/rande-coto-wagner.jpg)](https://commons.wikimedia.org/?curid=197121478) | ![Cajones, soportes y torre sin textura](revisiones/rande-cargadero/arcilla.jpg) | ![Posición de la máquina y letras gastadas en el hormigón](revisiones/rande-cargadero/ahora.jpg) |

*[Bene Riobó](https://commons.wikimedia.org/?curid=197121478), 2026, [CC BY-SA 4.0][sa4]. [Huella en PNOA 2023, segunda foto de 2014 y cinco comparaciones](revisiones/rande-cargadero/).*

Se conserva la base del [paquete geográfico de Vigo](../GEODATA.md) en [`58c8107`](https://github.com/victor-cordoba/rias-sailing/tree/58c810793f285699a9a37633d5eaae543f67aeb4/geodata/vigo). El 1 de enero de 2027 se cotejaron los dos ZIP con sus sumas SHA-256, el CRC de su contenido y el inventario de trece entradas distintas. Los modelos de elevaciones y las ortofotos ya forman parte del terreno. El color visto desde arriba aporta muy poca información sobre lo que hay bajo la cinta de carga. Para esa parte hacen falta la vista lateral y la estructura tridimensional.

La [geometría](../src/rande-cargadero.ts) y los [contactos](../src/rande-cargadero-site.ts) comparten coordenadas. Un hueco puede dejar pasar el casco y retener la punta del palo. La marea cambia el gálibo. Ni esta aproximación ni los ceros del modelo digital sirven para decidir si es seguro pasar con una embarcación real.

Los [cinco mapas de superficie](ASSETS.md#coto-wagner--superficies-y-señales-de-uso) proceden de tres materiales de Poly Haven. Si la cámara está lejos se mantiene el material simple. Cerca, la pintura descascarillada se mezcla con óxido, relieve y rugosidad. Permanecen pendientes el reflejo local de los apoyos y una comprobación de altura con una referencia de marea conocida.

## El puesto del patrón

El agarre, la postura y la cámara de cine que se documentan aquí pertenecen al estudio de `codex/bajo-rande`. La salida jugable de la 0.45 conserva la vista de rueda de la 0.44.

| Referencia de agarre | Juego, antes a la izquierda y después a la derecha |
| --- | --- |
| [![Mano y puño de la chaqueta bajo la lluvia](pruebas/bajo-rande/fotos/patron-rueda.jpg)](https://commons.wikimedia.org/?curid=105000140) | [![Tres parejas de agarres sobre el cuero](pruebas/bajo-rande/ensayo-agarre.webp)](https://github.com/victor-cordoba/rias-sailing/tree/7b4436ec26f20eaf51b3dd2da6e43c42c3bb7eb9/docs/revisiones/rande-manos) |

*[Sadarama](https://commons.wikimedia.org/?curid=105000140), Skagerrak, 2021, [CC BY-SA 4.0][sa4]. La foto ilustra la flexión de la mano y el apoyo del puño. Las [medidas y referencias del Oceanis 34.1](https://github.com/victor-cordoba/rias-sailing/tree/7b4436ec26f20eaf51b3dd2da6e43c42c3bb7eb9/docs/revisiones/rande-consola) se comprueban aparte.*

La prueba decisiva está en los centímetros entre la camisa, la muñeca y el aro de 28 mm. Una pinza sin penetración aún puede parecer rígida. Se mira también la continuidad de la manga, la trayectoria del codo y el contacto al soltar la rueda. Queda mejorar la piel, la costura de los puños y la transición a otras tareas de cubierta.

## Decisiones de motor

Inventario de la rama `codex/bajo-rande` al 1 de enero de 2027. Estas decisiones se revisan con una pareja de capturas, un coste medido y una ruta de vuelta.

| Técnica | Situación en el juego y siguiente comprobación |
| --- | --- |
| Three.js 0.180.0, TypeScript y Vite | [Motor actual](../src/scene.ts) con WebGPURenderer y alternativa WebGL 2. Se comprueba qué motor inicializa realmente el navegador. El código de sombreado compartido usa TSL en materiales de nodos. Evitar depender de un único lenguaje nativo de GPU. |
| Luz indirecta, IBL, HDRI y PMREM | [La luz del día](../src/daylight.ts) filtra el cielo de la misma hora y el rebote del mar con PMREM. Una panorámica HDR fija sería útil como control de taller sobre acero y gelcoat. Hay que comprobar si mantiene el sol alineado antes de usarla para navegar. |
| Sombras y oclusión | Mapa local de 2048 × 2048 con PCF y cobertura calculada para el puente. [Oclusión de contacto](revisiones/rande-contacto/) de las viviendas y proyección de las vigas del cargadero. Antes de probar cascadas de sombra o SSAO, medir la estabilidad de los bordes en la jarcia y el coste de repetir la escena. |
| Mar y reflejos | [Óptica](../src/water-optics.ts) con horizonte por acimut y reflexión plana en la calidad cinematográfica. SSR pierde objetos que salen del encuadre. La [tesela de ondulación](../src/ripple-tile.ts) usa transformada en CPU para generar detalle. FFT en GPU y espectro JONSWAP siguen como ensayos, con las mismas fases, espacio y tiempo que usa la física. |
| Cielo y bruma | [Estudios de luz](../src/sky-studies.ts), [cielo marino](../src/marine-sky.ts), fecha solar y niebla. La dispersión volumétrica y las nubes de volumen exigirían comprobar el coste a contraluz y la estabilidad del horizonte en móviles. |
| Antialiasing y resolución | Los materiales filtran los detalles finos según la huella del píxel. El [límite de resolución](../src/scene.ts) y la proporción de dibujo permiten medir el coste sin cambiar la óptica. Para TAA comprobar la estela de los obenques, manos y espuma con maniobras rápidas. |
| glTF, GLB, Meshopt y WebAssembly | [GLTFLoader con MeshoptDecoder](../src/models.ts). Se conservan los GLB instalados. Antes de introducir Draco, medir bytes, tiempo hasta que se ve el primer modelo y memoria frente a Meshopt con el mismo casco. |
| WebP, Web Workers, ASTC, KTX2 y Basis Universal | [Empaquetado de fotos](../src/photo-pack.ts) en workers para tarjetas compatibles. El resto conserva la imagen. Probar el cambio entre foto normal y comprimida al cruzar teselas. KTX2 con Basis requiere comparar la descarga, la transcodificación y la calidad del color y las normales en Safari. |
| Instancias, visibilidad y carga progresiva | Se agrupan perfiles repetidos, edificios por celdas y árboles por zonas. El tamaño de los lotes determina cuánto excluye el frustum. Se comprueba desde el mar si ocultar lo que queda tras el terreno elimina una silueta visible. Una foto de los primeros cuadros puede adelantarse a la carga de las casas. |
| Blender, Python, Playwright y FFmpeg | Blender 4.3.2 sin ventana con Cycles y [Python](../scripts/blender/rande-cargadero.py). La escena de juego se inspecciona en Chromium mediante Playwright Core 1.56.1 con Node 24.22.3. FFmpeg 7.1.5 monta los fotogramas y el audio estéreo. [Vídeo, contactos e impulsos](https://github.com/victor-cordoba/rias-sailing/tree/7b4436ec26f20eaf51b3dd2da6e43c42c3bb7eb9/docs/revisiones/rande-video). |

## Calidad de juego y calidad de salida

La navegación exige respuesta inmediata al timón. La [cámara de cine](https://github.com/victor-cordoba/rias-sailing/tree/7b4436ec26f20eaf51b3dd2da6e43c42c3bb7eb9/docs/revisiones/rande-cine) permite detener la acción y cambiar formato y óptica. El rodaje de control genera una imagen por instante de física antes de montar el vídeo. Un fichero de 30 fotogramas por segundo solo describe la reproducción. La velocidad de navegación requiere medir tiempos de cuadro en el propio dispositivo.

Las metas siguen siendo 16,7 ms por cuadro a 60 Hz y 33,3 ms a 30 Hz. Los ensayos de Cloud usan una GPU por software y permiten comprobar superficies, continuidad y errores de compilación. Quedan pendientes las medidas de MacBook Pro M3, iPad Pro 11 y iPhone 16 Pro en Safari, incluidas memoria, rotación de pantalla, pérdida de contexto y recuperación.

[sa4]: https://creativecommons.org/licenses/by-sa/4.0/
