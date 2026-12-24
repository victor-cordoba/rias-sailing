# Contratos por zona y sistema

Reglas técnicas que hay que conservar al tocar cada parte del juego. Lee el apartado que afecte a tu cambio. Las normas generales están en [AGENTS](../AGENTS.md). Los números de versión y de PR indican cuándo nació cada regla, no el estado actual.

## Portada y controles de la rama

Mantener [README](../README.md) y su [versión inglesa](../README.en.md) iguales en contenido, igual que [Cómo se hizo](COMO-SE-HIZO.md) y [The making of](MAKING-OF.md). Mantener el README breve, centrado en jugadores, sin instrucciones de infraestructura. Al cambiar la versión o la oferta jugable, revisar el texto alternativo y las cifras de [la insignia](portada/flota.svg) y de [la inglesa](portada/flota-en.svg), el [cuaderno de mandos](JUGAR.md) y las [imágenes de la portada](portada/README.md). Las capturas de control van en [pruebas](pruebas/), nunca en la portada, y no se borran. La versión de la insignia identifica el repositorio. Confirmar por separado la web. Usar [desarrollo local](DESARROLLO.md) para la instalación y [ASSETS](../ASSETS.md) para las licencias.

El tráfico adicional de [harbour-traffic.ts](../src/harbour-traffic.ts) se activa al reiniciar una salida libre. Conservar los contactos dinámicos después del índice fijo y los tres del ferri principal al final. Las travesías guiadas conservan un solo ferri, y en escuela se retira el tráfico móvil. Al modificar posiciones, repetir [passage.mjs](../scripts/geo/passage.mjs), incluido el barrido de 2400 s. La carta y las sombras conservan grupos de tres marcadores por embarcación. En el contacto con tráfico y rivales se usan los contornos de las cuadernas proyectadas con la escora, mediante eje separador. Mantener el modelo común al cambiar posiciones. La secuencia nocturna usa otro mundo y personajes ficticios.

## Contrato de la ría

- Lee [hoja de ruta](../ROADMAP.md), [geodatos](../GEODATA.md), [activos](../ASSETS.md) y [pruebas visuales](../VISUAL_QA.md). Sigue la prioridad geográfica antes de ampliar la flota. La tarea horaria usa este mismo flujo. Comprueba conversación, commits, PR y trabajos de Actions en curso para evitar solapar cambios.
- Respeta las salidas de `src/navigation.ts`. No modifiques los ejercicios al cambiar la posición de navegación libre. La cámara, la carta, las colisiones y el relieve comparten coordenadas locales en metros, con origen 42.244 N, 8.728 O. Los ceros de la malla son máscara marina. Nunca convertir el faldón de la costa en profundidades. Conserva la advertencia de uso lúdico y las atribuciones en el producto.
- El material de Work está en dos ZIP en la rama de solo lectura `datos/ria-vigo-3d` bajo `geodata/vigo` en `58c810793f285699a9a37633d5eaae543f67aeb4`. No cambies la rama de trabajo para leerlos ni fusiones la rama de recursos. Comprueba ambos SHA256SUMS y extrae juntos con `scripts/geo/import_work.py` y Python con LZMA. Para regenerar sus derivados, comprueba el inventario, el manifiesto, licencias, origen, escala y ejes de ambos GLB. Guarda originales fuera de `public`. Compara con la malla anterior y evita dibujar dos costas sobrepuestas. Ningún script adjunto se ejecuta sin leerlo.
- Revisa las capturas de las suites locales. Compara los sectores con las referencias de VISUAL_QA y documenta defectos y correcciones. Comprueba continuidad con `python3 scripts/geo/verify.py src/vigo.b64`.

## Contrato de la escuela

- **A la boya**. Salida al 285°, viento del 015° a 12 kn, mayor a 33°. Boya fija a 100 m y 12° por estribor (demora 297°). Mantén la fase de ola mundial y puntúa al pasar a menos de 15 m, midiendo cada segmento. Indica distancia, marcación y mejor aproximación.
- **Cambia de amura**. Distingue el cruce por proa de la trasluchada. Comprueba pérdida y recuperación de velocidad, escora y cambio de banda de la mayor. El reinicio restaura reloj, condiciones, cámara, mandos y puntuación.
- Mantén independencia entre escena, simulación y controles. Paso fijo de 1/60 s, metros y segundos, X este, Z sur, Y arriba. La física usa procedencia meteorológica. Los grados muestran procedencia y las flechas siguen el flujo. Con arrancada avante, caña a babor lleva la proa a estribor. La rueda se gobierna en sentido contrario a la caña.
- Mantén dos dedos independientes para caña y escota, centrado al soltar, alternativa accesible, teclado, pausa al ocultarse y dos cámaras. Distingue apertura, carga estimada y fuerza medida. Evita que la cámara robe gestos.
- El relieve de la versión 0.2 procede de los dos GLB de Work con MDT05 y MDT25. Las ortofotos son del PNOA. La línea de costa se estima desde la malla. El velero, los edificios, el tráfico, la polar y el viento manual son simulados. No los anuncies como observaciones, un modelo calibrado ni una carta náutica. Documenta procedencia, licencia, atribución, fecha y límites de cada recurso antes de incorporarlo. No copies juegos ni activos sin permiso. Ninguna credencial en Git, JavaScript o variables `VITE_*`.

## Puesto de gobierno

Conservar la referencia [Ubicación y trayecto](https://victorcordoba.com/inspiracion/#widget-mapa) y las pestañas de cristal del Archivo visual del propietario. No incrustar su web ni solicitar el GPS del jugador. Probar el mapa en claro y con puesta de sol, la carta, la caña articulada y las sucesivas pasadas de escota en dos punteros simultáneos. El mapa debe usar la misma posición que la escena, incluso al cambiar de salida. No presentar las marcas como rutas seguras. La rama auxiliar `codex/referencia-inspiracion` contiene únicamente el estudio de referencia web, no se integra en main.

## Paseo y continuidad

La [PR #5](https://github.com/victor-cordoba/rias-sailing/pull/5) comparte el piloto de [guide.ts](../src/guide.ts) entre la travesía opcional, Node y el ensayo de Chrome. Se publicó en `c3d0939` con huella `000451006886`. Contrastar PR posteriores con producción antes de continuar. Conservar los pasos de 1/60 s y comprobar cada contacto, incluso al acelerar. Solo se acelera la travesía asistida. Al tomar la caña, recuperar el ritmo normal sin reiniciar el barco. Nunca conducir automáticamente hacia una marca arbitraria ni convertir la línea de la carta en una recomendación náutica.

Revisar los seis grupos de Prueba de mar, incluidos los PNG de travesía y los controles en dist. El ensayo de Chrome muestrea el render y registra el paso de malla. No acredita una partida completa a velocidad normal, batimetría ni rendimiento en Safari.

## Bosques y relieve

El arbolado de Rodas y Rande usa el color de la ortofoto como indicio. No atribuir al IGN ubicaciones, alturas ni especies simuladas. Conservar los claros del arenal, la carretera y el vano. Probar que los grupos solo se activan sobre los mismos triángulos usados para plantar la vegetación. Comparar los prismáticos y la aproximación con la [prueba anterior](https://github.com/victor-cordoba/rias-sailing/actions/runs/50878384315).

## Puertos y escala de Cangas

La [PR #7](https://github.com/victor-cordoba/rias-sailing/pull/7) está publicada en `e9ed87a`. La [PR #8](https://github.com/victor-cordoba/rias-sailing/pull/8) está publicada en `8ec579d`. La [PR #9](https://github.com/victor-cordoba/rias-sailing/pull/9) se publicó en `69f7c1e`. La [PR #10](https://github.com/victor-cordoba/rias-sailing/pull/10) está publicada. Comprobar la [PR #11](https://github.com/victor-cordoba/rias-sailing/pull/11) y el control de Hostinger posterior al retomar. El paseo de Vigo a Cangas y vuelta comparte simulación con San Simón. La pausa frente al dique conserva el reloj, la velocidad, la posición y la derrota. Probar en dist con [crossing.mjs](../scripts/crossing.mjs) además de las otras cuatro suites. No convertir las referencias de prismáticos en marcas de navegación. La malla local de 8 m sustituye los triángulos de 32 m al acercarse. Preservar [height-field.ts](../src/height-field.ts) como fuente de alturas compartida y verificar la continuidad en el borde de cada recorte.

En Rande, preservar la prueba transversal del vano, las dos bases y las 63 bateas de la selección PNOA. El grupo de vegetación puede estar sobre los triángulos de 8 o 32 m de la misma tesela. No comprobar el gálibo con las alturas simuladas del tablero. Los accesos a tierra requieren contrastar la rasante con documentación de obra. Al modificar la carta, comprobar el encuadre de 736 × 414 en la escala de Cangas.

Para Cíes usar [el generador](../scripts/geo/cies.py) con --work y los originales verificados. Comparar las huellas con [cies.json](../public/geodata/cies.json) antes de reemplazar mallas o texturas. Las franjas de agua coloreada son ilustrativas. Preservar la llegada a Rodas a 8 m y comprobar los tres perfiles desde la boca.

### Fachadas y laderas

Las vistas `?vista=avenidas` y `?vista=paseo-cangas` usan los índices 36 y 37 al final de [landmarks](../src/landmarks.ts). Mantener el orden previo y comprobar el selector de Cangas en [crossing](../scripts/crossing.mjs). En [frontage](../src/frontage.ts), separar los materiales compartidos del atributo de cada sector para que Baiona no reescriba las plantas de Vigo. Conservar el consumo de la secuencia aleatoria al descartar parcelas sobre pendientes. Ver [comparación y límites](pruebas/fachadas/). Repetir las dos vistas con WebGL 2 y WebGPU al disponer de navegador.

## Referencias de costa

La tesela 1-4 de 0.5.3 se genera con [rodas.py](../scripts/geo/rodas.py) después de cies.py, en el mismo directorio temporal. Preservar la relación entre los dos manifiestos de origen, la malla MDT05 y las coordenadas en metros. Validar las UV tanto al llegar el mapa como al aproximarse después. No interpretar la imagen de una roca sumergida como una sonda. El Peirao de Rodas usa el mismo eje para prismáticos, puerto y colisiones. La línea ámbar de la carta solo indica hacia dónde queda una referencia. Conservar marca, destino, derrota y piloto al mirar y cerrar.

## Del interior al Atlántico

Conservar la pausa de Rodas y la opción de gobernar a mano. En esa pausa, la prolongación por el Freu da Porta inicia otro tramo del piloto, sin llamar a reset ni borrar la derrota. Verificar el recorrido de unas 15,2 M desde San Simón y la salida directa de Rodas en [passage.mjs](../scripts/geo/passage.mjs). El ensayo de [Chrome](../scripts/voyage.mjs) debe cruzar el estrecho y volver a Rodas en la misma escena. Probar también la salida directa en el faro. Solo al elegir el regreso se cambia el viento a 192°. Conservar la capacidad de retomar el timón y de reiniciar cada tramo desde su propio origen. Repetir desde San Martiño y en la cara oeste. La espuma no define bajos, las rocas de decoración se mantienen en tierra y el azul del agua no indica sondas.

En el Freu, revisar los pasos de física y las capturas de la travesía de Vite por separado de la prueba táctil de dist. Conservar la posición y el reloj en la continuación de Rodas. El reinicio del tramo empieza en Rodas. Desde el faro, el reinicio de la vuelta sale frente al faro. Si cambia el descarte de instancias lejanas, comprobar las vistas con y sin prismáticos y mantener las colisiones independientes de la cámara.

En el oeste de Cíes, mantener compartidos el eje del dique, la malla de abrigo y la altura de las olas del casco y del mar. La carta se limita al atlas y las ortofotos que Three ya cargó. Probar ampliación y reducción con dos dedos, incluidos los eventos de cancelación. Ningún gesto de ampliación debe crear una marca ni descargar una nueva tesela.

En Nosa Señora mantener 354° hacia la playa y 273° hacia Carracido desde la salida de la cala. El eje de [nosa.ts](../src/nosa.ts) también se usa en el peirao y el ensayo de colisión en agua de [passage.mjs](../scripts/geo/passage.mjs). No transformar la plataforma del promontorio en faro sin confirmar su posición y alzado.

La marea manual es una elevación relativa al juego. Nunca usar los faldones de la malla como fondo ni deducir sondas al elevar el nivel. Comprobar en pausa a 0 y +1,2 m en la misma visual. Conservar reloj, velocidad, derrota, posición y cámara. Comprobar subida de estela, ferri, pantalanes y bateas, y que los contactos y elementos fijos permanezcan invariantes. Las franjas inundadas deben seguir cerradas.

El ajuste de [Trasatlánticos](../src/waterfront.ts) es local a la superficie de Vigo y usa el eje del muelle. Conservar el original de 8 m, los bordes de la tesela y el paso abierto fuera del cantil. Repetir las pruebas de los dos lados del frente y las vistas de las dos salidas cercanas. El filtro de contacto [nearbyObstacles](../src/navigation.ts) necesita el número de sólidos fijos al construir el puerto y el puente, antes de añadir el tráfico móvil. La carta sigue utilizando la lista entera.

Los dos diques del Náutico se definen en [harbour-arms.ts](../src/harbour-arms.ts). La máscara solo retira el solapamiento en el MDT local. Preservar la boca entre los extremos, la visibilidad de los cantiles a nivel inicial y las colisiones en los dos niveles. El barrido de [passage.mjs](../scripts/geo/passage.mjs) usa posiciones de casco. No confundirlo con una maniobra a vela ni con una ruta recomendada.

El paseo de poniente usa `promenade` en [harbour-arms.ts](../src/harbour-arms.ts). Si se ajusta, conservar el barrido entre la punta y la bocana y la separación del tercer pantalán. Comparar con [las capturas de 0.6.2](pruebas/0.6.2/README.md). En los prismáticos, comprobar el identificador del objetivo ya dibujado antes de capturar una nueva referencia con demora parecida.

Para la ruta completa, conservar `inlet`, `islands`, `toVigo` y enlaces de llegada en [guide.ts](../src/guide.ts). Enlazar solo en la pausa de destino y dentro de 5 m. Reutilizar `resumeTour`, preservar el barco y el reloj del ferri, y mostrar el cambio de viento antes de aplicarlo. Mantener los dos sentidos en [passage.mjs](../scripts/geo/passage.mjs), el arranque directo, la vuelta tras Cangas y las escalas de Rodas y el faro. Los pilonos, los reflejos y los prismáticos comparten `halfSpan`.

En [wind-sea.ts](../src/wind-sea.ts) las fases son fijas en el mundo. Actualizar `tide.setWind(s.chopFrom)` antes de dibujar el tráfico y el agua. Mantener la misma altura analítica cerca del casco y el filtrado de crestas lejanas por tamaño de celda. Las boyas recreativas de Rodas comparten `swimBuoys(height)` entre carta y escena, separadas de los peligros rígidos. Al cambiar el aparejo, repetir `panos`, `rodas-ahorro` y `rodas-vela` de [voyage.mjs](../scripts/voyage.mjs) a la misma hora de llegada.

Al ajustar Cangas usa [dikeCangas](../src/cangas.ts) para la escollera, los prismáticos y el corte de la malla interpolada. El MDT original se conserva. Comprueba también las pruebas de paso por el exterior y las vistas táctiles `dique`, `morro` y `lonja`. La textura adicional de [ocean.ts](../src/ocean.ts) solo modula luz. No añadas esa variación a la flotación.

El marco local de la lonja se comparte mediante `marketPoint` y `market` de [cangas.ts](../src/cangas.ts). Repetir el barrido de [paso](../scripts/geo/passage.mjs) y `lonja` desde la escala de Cangas. Si el control de producción detecta otra versión, comparar portada, consulta con parámetro y cabeceras antes de atribuirlo a la caché. [Verificar Hostinger](../.github/workflows/hostinger.yml) debe exigir siempre coincidencia de la URL canónica y de cada recurso, sin publicar.

En el oeste del Lago, usar la pendiente de [rodas-cover.ts](../src/rodas-cover.ts) para distinguir repisa, brezal y pared. Las lajas y la humedad son detalles de la escena. Mantener la textura original en la carta. El ensayo `node scripts/browser.mjs islas` espera la tesela 1-4 aplicada y el objetivo 19 a 074° antes de comparar el cantil a dos niveles. La espuma y la flotación comparten la fase de [swell.ts](../src/swell.ts). No deducir condiciones reales, calado ni una vía navegable a partir del lavado de la roca.

Si cambia la espuma, mantener separados el primer borde seco y el recorrido sobre la roca en `washProfile`. Al reaparecer un cero del MDT tras terreno positivo, detenerse. Verificar que el índice omita perfiles sin borde, respete discontinuidades de costa y se recupere al bajar el nivel.

En [ridge.ts](../src/ridge.ts) descartar solo grupos completos de puerto tras una arista continua de la tesela fina visible, desde el ojo actual. No emplear el descarte para colisiones ni para la carta. Al modificarlo, repetir el ensayo A/B de [voyage.mjs](../scripts/voyage.mjs) con reloj detenido, comprobar contrastes y exigir igualdad RGB en cada par. Comparar las cifras redondeadas de [0.7.3](pruebas/0.7.3/README.md) solo en el mismo encuadre. Diferenciar la publicación de la base de la revisión del cambio. Consultar en Hostinger el despliegue del SHA de `main`, guardar el estado real de la web y cumplir los criterios del propietario para cada integración. Cuando haya una incidencia de publicación, investigar el origen en paralelo al desarrollo sin forzar despliegues ni dar la publicación por hecha. Agrupar cambios relacionados y conservar los seis grupos de Prueba de mar, que se pasan en local.

Para el reflejo de Cangas usar la misma geometría de referencia en [cangas.ts](../src/cangas.ts), [port.ts](../src/port.ts) y [market-light.ts](../src/market-light.ts). Conservar el material de Ahorro sin el cálculo local y la elevación original del agua para la flotación. Al revisar la lonja comprobar la demora, la escala y el ritmo del piloto al salir de Paisaje. Si cambia la cámara o la resolución, revisar la posición del recorte de agua en [crossing.mjs](../scripts/crossing.mjs).

Las vistas directas se resuelven en [chart-sight.ts](../src/chart-sight.ts) y usan salidas y referencias existentes. Mantener el inicio habitual de Vigo al abrir sin parámetros o con una vista desconocida. `?vista=lonja` debe abrir Cangas en pausa con Paisaje y los prismáticos. Probar la vuelta a los mandos y al gobierno. Los grupos del selector se reconstruyen al abrir los prismáticos, nunca al avanzar. Conservar los índices del catálogo, la opción vacía de mirada libre, el rumbo de la cámara desde la caña y el alcance desde el centro del barco, compartido con la carta. Revisar en los PNG de dist de [browser.mjs](../scripts/browser.mjs) la demora y la distancia en móvil, tableta y escritorio.

El logo abre navegación, escuela y reinicio. La tarjeta de ubicación abre la carta y Ajustes también podrá abrirla para elegir una salida y sigue disponible con los prismáticos. La flecha señala hacia dónde sopla el viento respecto a la cámara. El número, la carta y el deslizador muestran la procedencia. Usar `reciprocal` solo para calcular el flujo de la flecha y su destino explícito. No sumar 180° al retomar el piloto. Los prismáticos van junto al cambio de vista, cuyo icono indica la perspectiva de destino. `?vista=barco` abre el velero en pausa y permite orbitar. Repetir las vistas de la bañera y los mandos táctiles al cambiar el casco. No confundir geometría visual con física calibrada. Revisar licencias en [ASSETS](../ASSETS.md), incluido el ILCA de estudio. El proyecto se plantea gratuito y abierto, sin cambiar permisos o licencia general por iniciativa propia.

## Flota y perspectiva

En 0.8.0 la tripulación puede elegir un barco al abrir el engranaje. Usar [fleet.ts](../src/fleet.ts) para las dimensiones, las respuestas de juego y las colisiones. El mando interno positivo mueve la caña a estribor y gira la proa a babor. Al girar la rueda en sentido horario se ordena lo contrario. No invertir dos veces. La escuela y el piloto siguen con el J/80 probado. Al volver a navegación libre recuperar la selección. Conservar la cámara, la derrota, el viento y la pausa al cambiar de barco en navegación libre y rechazar cambios sin espacio.

Repetir [flota](../scripts/fleet.mjs), los otros cinco grupos, las salidas de los tres cascos y las pruebas de geometría. La aguja se calcula con la matriz de cámara tras dibujar. Validar en pausa, con escora y al cruzar el norte. Ajustes tiene cuatro apartados: Barco, Salida, Tiempo y Juego. Se abre por el último usado y, en una escala, por Salida con el tramo siguiente a la vista. Los paseos van siempre desplegados. Las cámaras viven en el botón del timón, nunca en Ajustes. Las fichas y los interruptores de [settings.ts](../src/settings.ts) mandan sobre listas `select.native`, que guardan el valor: para añadir una opción basta con la lista y su rótulo. Verificar la versión realmente servida tras cada integración. El control [de 0.7.3](https://github.com/victor-cordoba/rias-sailing/actions/runs/50992196299) confirmó la recuperación de la publicación nativa.

En [dashboard.ts](../src/dashboard.ts) el rumbo parte del norte, independiente de la mirada. Las flechas real y aparente muestran el flujo respecto al encuadre. El ángulo aparente físico representa entrada relativa a proa. Sumar el rumbo antes de convertir procedencia a destino. Al acelerar un paseo mostrar el tiempo `s.time` sin volver a multiplicarlo. Mantener los nudos del casco y el viento independientes del multiplicador de tiempo. Conservar la lectura accesible junto a las cifras de siete segmentos.

La rosa ampliada de [compass.ts](../src/compass.ts) se abre al tocar Rumbo. Mantener el norte arriba y separar proa, dirección horizontal de la cámara y vector real. Leer la matriz de cámara final también en los primeros planos. El control de vista previa puede mostrar la versión pública anterior. Solo la verificación completa tras integrar acredita la nueva publicación.

## Carta, orza y sonido desde 0.9.0

La [PR #23](https://github.com/victor-cordoba/rias-sailing/pull/23) se publicó en dab2ce5 y pasó el [control nativo](https://github.com/victor-cordoba/rias-sailing/actions/runs/51002582339). Consultar los controles posteriores antes de retomar. En la carta conservar el norte, la dirección real del ojo, la proa y el origen del viento. Probar gesto de pellizco y cierre modal. En ILCA, board es la fracción bajada del recorrido disponible, leeway son grados a estribor con signo. Distinguir rumbo de proa y trayectoria. La orza nunca sale del todo. El nivel del mar no acredita un calado.

Los sonidos se sintetizan en el dispositivo tras un gesto explícito. El volumen no debe tomar la caña al piloto. Conservar la escena arcade bajo demanda, aislada de la navegación y fuera de la interfaz habitual. Comprobar con [flota](../scripts/fleet.mjs) la entrada solo en pausa, el turbo y la salida al mismo punto. Los récords pertenecen al navegador. No añadir destinos reales a esa escena.

## Contactos, aparejo y carrera en 0.10.0

- `speed` conserva el signo longitudinal. Usar la velocidad sobre el agua para la corredera y la velocidad relativa normal para un impacto. Probar con viento exactamente en proa, sin viento, con arrancada atrás y en cada casco. Conservar el último estado seguro y la maniobra de separación sin teletransporte. Repetir [recovery](../tests/recovery.test.mjs) y el barrido del tráfico.
- En los tres [primeros planos de escota](../src/ropework.ts), conservar la cámara en el sistema del barco y el extremo móvil en el puño. Una vista pausada se repinta si cambia el punto de vista, el estado, la luz, la marea o las texturas disponibles. Invalidar también al volver de la carrera.
- En Fariña Express mantener el reloj a 60 Hz, la meta y el mundo inventados, el personaje original, la carga diferida y la vuelta a la misma derrota. [Flota](../scripts/fleet.mjs) prueba la interfaz y [travesía](../scripts/voyage.mjs) reproduce dos entregas con controles sintéticos y captura trece fotogramas del mismo motor. Mantener esas herramientas fuera de dist.
- Las visitas de [arroaces](../src/arroaces.ts) usan el reloj físico y excluyen ejercicios, pilotos y aguas sin margen. Reservar el rescate de Gaspar a la carrera, una vez por partida, con el tiempo de entrega congelado. Comprobar los enlaces `?avistamiento=gaspar` y `?avistamiento=arroaces` en dist.
- En Equilibrada usar una sola pasada y perfil de costa. **Cine** activa la cámara reflejada con la marea manual y mayor coste. Comparar el mismo segundo y orientación a ambas calidades. El contacto visual del tráfico se calcula tras desplazar el agua, sin diferir la actualización de la carta ni las colisiones. Conservar los límites de detalle de las galerías en las vistas de lejos.
- La versión de Ajustes se escribe al compilar. Consultar tanto la portada como [version.json](https://sailing.victorcordoba.com/version.json) y los recursos antes de anunciar una publicación.

### Dársena de Cangas

Al tocar los pantalanes o las posiciones de atraque, probar [las ocho rampas](../tests/harbours.test.mjs) a 0, 0,44 y 1,20 m, los detalles de ambas marinas al acercar la vista y el giro de los catamaranes junto a cada terminal en [el recorrido completo](../scripts/geo/passage.mjs). Conservar la separación de los seis barcos de tráfico y la secuencia de ocupación de los 117 y 179 amarres. Los recorridos son escénicos.

### Frente pesquero de Vigo

Mantén las [referencias PNOA de O Berbés](pruebas/berbes/). Tras mover las naves o las grúas, ensaya la continuidad del canal de astilleros, el borde de la lonja con el ILCA y el paso del Oceanis en `scripts/geo/passage.mjs`. Desde Cangas se alcanzan con prismáticos los portones del astillero. Las balconadas del casco urbano deben permanecer ocultas a esa distancia.

El mar se resuelve por píxel en [sea-surface.ts](../src/sea-surface.ts) con las tablas de olas de [wind-sea.ts](../src/wind-sea.ts) y [swell.ts](../src/swell.ts), las mismas que mueven el casco. No escribir otra ola en el sombreador: ampliar la tabla y [la prueba](../tests/sea.test.mjs). Hay tres materiales de agua: Ahorro, Equilibrada y Alta, y Cine. Ahorro no debe costar más que el mar de la 0.16: medir en Vigo y en Rodas antes de añadirle lecturas. Dentro de una rama `If`, leer texturas con nivel explícito y guardar antes con `toVar` lo que se use también fuera. El [fondo](../src/seabed.ts) solo colorea. Al modificar la óptica del mar, conservar el avance de fase a paso fijo en [sim.ts](../src/sim.ts), la continuidad de UV en [ocean.ts](../src/ocean.ts) y la referencia de altura única. Comparar [estas vistas de Cine](pruebas/reflejos/) con los encuadres del navegador, incluido el ILCA. El filtrado del reflejo pertenece a Cine. Equilibrada debe conservar una sola pasada.

En los dos barcos con foque, mantener la unión de la parte móvil de cada escota con la primera vuelta fija. Comparar [el recorrido](revisiones/escotas/) y probar las dos amuras al cambiar poleas, brazolas o tambores. El ILCA conserva su propio aparejo. Al tocar la [cubierta](revisiones/herrajes/), repetir las vistas opcionales `winche` y `gobierno` en ambas API. Mantener una sola referencia de la caña para el timonel y el modelo. El relieve de los cabos es independiente del tinte. El reflejo del aparejo se calcula a partir de los tres puños que ya usa el agua.

El propietario ha pedido acceso directo a Fariña desde el menú del capitán. Mantener `?modo=farina`, el botón y la combinación de toques. Al salir debe quedar la partida anterior en pausa. El modo se carga bajo demanda.

### Regata

Conservar el acceso por el capitán y `?modo=regata`. Mantener las cuatro simulaciones J/80 a 60 pasos por segundo con las mismas condiciones. La proa interpolada determina el cruce y la carta comparte las posiciones de la escena. Probar la [manga completa](../tests/regatta.test.mjs), la aproximación en vertical y la vuelta desde Fariña antes de integrar cambios de control, cámara o trimado. Agrupar las comprobaciones en una sola revisión.

### Illas de San Simón

Mantener separadas la salida de la ensenada y la de las islas. La rejilla del [paso](../src/simon-site.ts) interpola la superficie de 32 m. No etiquetarla como MDT05. Registrar el puente y el muelle antes de la carta y de la primera carga de los edificios. Mantener el paso cerrado en las tres alturas. Repetir las [vistas de control](pruebas/san-simon/) y las [pruebas del puente](../tests/simon.test.mjs) al modificar la costa o los obstáculos.

### Terminal de vehículos de Bouzas

[Pruebas del frente](../tests/bouzas.test.mjs) y [encuadres](pruebas/bouzas/). Conservar el casco, los noráis, las defensas y la planta de contacto en el mismo sistema local. En los largos y esprines solo se mueve el extremo que va a bordo. Probar el regreso al mismo nivel y verificar que en vertical cabe la silueta completa a 3×.

## Alcabre

La malla de 8 m y la ortofoto opcional de la tesela 4-4 tienen [un generador fuera de línea](../scripts/geo/alcabre.mjs) y [pruebas](../tests/alcabre.test.mjs). Conservar los JGW originales fuera del juego. Verificar la huella de la malla descomprimida, los cuatro bordes, el calce de las dos losas y la carga de la foto antes y después de la aproximación. No se debe pintar arena bajo el dique. Probar los tres cascos por ambas caras y repetir las [vistas](pruebas/alcabre/).

## Samil y la malla del mar

[Pruebas de orilla y espuma](../tests/samil.test.mjs) y [comparativas](pruebas/samil/). En la tesela 4-4 deben convivir los parches separados de Alcabre y Samil. Probar los cuatro bordes de cada uno, la llegada de la textura antes y después de la geometría y el regreso a Vigo. El faldón del relieve es gráfico. En Samil hay un [banco de arena simulado](../src/samil-bank.ts) independiente. No utilizarlo como sonda. Comprobar [orza, pala y salida del banco](../tests/samil-bank.test.mjs) en los cuatro niveles manuales y con tráfico. Conservar el cierre de la zona inundada sin sondas. Al modificar `waterGrid`, probar el interior de los triángulos transparentes en la ola, además de las posiciones de los vértices. Mantener el mismo origen relativo del agua para estela, tráfico y espuma.

## Toralla

Las dos salidas apuntan a la misma isla. Mantener un único rótulo en la carta y la tarjeta, sin mover los puntos de salida ni cambiar el nombre de la marca. El eje y las dos rampas usan [la misma geometría](../src/toralla-site.ts) para el barco y la carta. No deducir el gálibo de una altura dibujada. Comprobar [los bordes y el cierre](../tests/toralla.test.mjs) antes de cargar el detalle y al volver desde Samil. Repetir los [tres encuadres](pruebas/toralla/).

## O Vao, A Fontaíña y Samil

Los [perfiles](../src/beach-profile.ts) expresan las distancias a lo largo de la playa y hacia tierra. En O Vao y A Fontaíña se miden en X y Z, en Samil en Z y X. Comprobar ambas orientaciones al cambiar la espuma, el banco, la deriva, el remolque o el rayado de la carta. Usar [las pruebas del Vao](../tests/vao.test.mjs) y las de Samil. Validar la superficie de los triángulos además del contorno. Mantener los tres recortes de la tesela 4-4 independientes de la imagen de color. El sector de O Vao incluye las dos puntas de A Fontaíña. Conservar el contacto y la espuma sobre la misma malla. Validar [el sector](../tests/coruxo.test.mjs) y repetir la [vista desde Toralla](pruebas/coruxo/) tras cambios en 4-4 o 4-5. Los colores de la ensenada proceden de la foto de 10 m y no intervienen en el cálculo del fondo.

### Cuarta embarcación en pruebas

Conservar `cat16` en navegación libre. Revisar las dos bandas y el movimiento de la cámara con `/?barco=cat16&trapecio=doble`. En `cat-lines.ts` se definen las secciones usadas por malla, desplazamiento y contacto. Evitar rellenar el hueco entre las proas al generar colisiones. Las dos palas pueden tocar el banco. Mantener el indicador de vuelo respecto al nivel medio y la espuma respecto a la superficie local. Separar la referencia visual Hobie 16 del ajuste de juego, sin atribuirle polares medidas. Tras `npm run check` revisar también `node scripts/fleet.mjs --cat16` con la previsualización de Vite en 4173 y los [planos de control](revisiones/cat16/). Las imágenes de software sirven para revisar geometría. Mantener pendiente el control de navegador hasta tener capturas reales.

## Sistemas de navegación añadidos en diciembre de 2026

- **Rutas** ([route.ts](../src/route.ts)). Hasta doce puntos, que se dan por alcanzados a 45 m. Son marcas del jugador, nunca una ruta recomendada. No comprueban tierra ni fondo.
- **Noche** ([daylight.ts](../src/daylight.ts), [beacons.ts](../src/beacons.ts), [night-lights.ts](../src/night-lights.ts)). Los faros llevan su ritmo real, con la fuente en [GEODATA](../GEODATA.md). La posición de las farolas y las ventanas encendidas son decorado.
- **Fondeo** ([anchor.ts](../src/anchor.ts)). El agarre depende de la cadena largada, el fondo y el viento. Los textos de ayuda salen de `anchorWords` y del motivo de `refusal`.
- **Abrigo** ([lee.ts](../src/lee.ts)). Solo en navegación libre, para que la escuela, los paseos y las regatas sigan siendo repetibles. Es una estimación por la altura del relieve, no una previsión.
- **Averías** y **persona al agua**. No aparecen en la escuela ni en los paseos guiados.
- **Copia sin red**. Es opcional desde Ajustes. Sin pulsar el botón no se registra ningún service worker, para que nadie se quede con una versión vieja.
- **Spinnaker** ([kite-art.ts](../src/kite-art.ts)). Los diseños son propios, la cara de Berobreo es inventada y todos se dibujan en metros sobre el paño abierto. No copiar velas ni marcas reales. Las velas de lona (`flax`) siguen modelos españoles de los siglos XVI y XVII: [armadainvencible.org](https://www.armadainvencible.org/la-bandera-de-1588/) cita a un pintor lisboeta, Gaspar Díaz, que puso cruces de Santiago, Cristo y Calatrava en velas de galeones de 1588; la cruz de la Pinta es la de los cuadros posteriores, no un dato de 1493. El paño no puede tocar el agua dibujada: `keepDry()` sube el pujamen y se prueba con mar, escora y trasluchada. En la trasluchada los dos lados deben coincidir a mitad de giro, y lo comprueba [kite.test.mjs](../tests/kite.test.mjs).
- **Varadas** ([shoals.ts](../src/shoals.ts), [samil-bank.ts](../src/samil-bank.ts), [stranding.ts](../src/stranding.ts)). La profundidad sale de `fondo.webp`, el mismo mapa que colorea el fondo, y a menos de 26 m de un muelle se da por dragada. En Samil, O Vao y A Fontaíña manda además su perfil propio, el menor de los dos. Es una estimación del juego, no una sonda. Cada casco toca con su punto más bajo: quilla, orza o patines. La orza del ILCA (`kicked`) y las palas del ILCA y del Cat 16 suben solas. `refloat` saca el barco a agua profunda y lo deja a 62° del viento como mínimo: si se suelta sin eso, las velas lo devuelven a la arena, que era el fallo de Rodas. Lo comprueba [stranding.test.mjs](../tests/stranding.test.mjs) con los cuatro barcos y cinco vientos. En Node no hay mapa y todo es mar abierto, salvo que la prueba lo dé con `useSounder`.
