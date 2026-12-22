# O Capitán do Carallo - Conquista las Rías Baixas

Conserva el nombre comercial, el lema y las tildes. Habla en español de España. Este repositorio privado es `victor-cordoba/rias-sailing`, independiente de Learn. El jugador dirige el desarrollo desde el iPad y necesita probar en Safari con el Mac apagado. La prioridad es navegar, leer el mar y reconocer las Rías Baixas desde cubierta.

## Retomar el trabajo

1. Lee [README](README.md), [PROYECTO](PROYECTO.md), [auditoría y hoja de ruta](docs/AUDITORIA.md), [Codex Cloud](docs/CODEX-CLOUD.md), [Hostinger](docs/HOSTINGER.md), [investigación](docs/investigacion/README.md) y los anexos de [gráficos](docs/investigacion/graficos.md), [geografía](docs/investigacion/geografia.md) y [navegación](docs/investigacion/vela.md).
2. Comprueba rama, cambios locales, commits, PR abiertas, últimos resultados de Actions y [versión publicada](https://sailing.victorcordoba.com/version.json). No deduzcas el estado de producción por la conversación, la fecha del README o el número de versión.
3. La [PR #1](https://github.com/victor-cordoba/rias-sailing/pull/1) de la escuela se integró y publicó. La [PR #2](https://github.com/victor-cordoba/rias-sailing/pull/2) se publicó con el relieve de la ría en `5ef6131`. La [PR #3](https://github.com/victor-cordoba/rias-sailing/pull/3) integró la travesía de prueba en `c085be6`. La [PR #4](https://github.com/victor-cordoba/rias-sailing/pull/4) publicó la tarjeta y el puesto de gobierno en `da97e02`. Comprueba el estado de las PR posteriores y parte siempre del trabajo más reciente. Para cambios independientes crea una rama desde la versión actualizada de `main`. Si dependen de avances pendientes, indica la rama base y revisa el destino antes de integrar. Conserva los cambios del usuario.
4. Ejecuta la tarea actual. Mantén actualizados la PR, el estado verificable, los riesgos, las fuentes y el siguiente hito. Las referencias de la auditoría son una instantánea histórica. Evita repetir trabajo ya integrado.
5. El propietario autoriza gestionar ramas, PR e integraciones a `main` de este proyecto de forma autónoma. Usa PR, verifica su SHA y conserva el commit anterior recuperable. Integra cada avance significativo, estable y jugable solo con compilación y pruebas correctas, capturas revisadas y sin regresiones graves. Si falla algo, corrige y repite antes de integrar. Nunca fuerces una rama ni actives la fusión automática a ciegas. Hostinger Cloud Startup ya publica `main` por GitHub en [sailing.victorcordoba.com](https://sailing.victorcordoba.com/). Conserva dominio, DNS, proveedor y conexión. Los workflows verifican, nunca despliegan.
6. Prioridad absoluta a toda la ría de Vigo de San Simón a Cíes. Empieza por el Náutico de Vigo, Cangas y Rande. Lee [progreso](PROGRESS.md) y [tareas](NEXT_TASKS.md). Comprueba si ya hay trabajo activo antes de iniciar una iteración. Evita duplicar ramas y procesos. Continúa con objetivos independientes si falta un recurso. Actualiza las evidencias de cada iteración. No alteres otros proyectos, suscripciones, dominios ni servicios de pago. No compres activos.

## Contrato de la ría

- Lee [hoja de ruta](ROADMAP.md), [geodatos](GEODATA.md), [activos](ASSETS.md) y [pruebas visuales](VISUAL_QA.md). Sigue la prioridad geográfica antes de ampliar la flota. La tarea horaria usa este mismo flujo. Comprueba conversación, commits, PR y trabajos de Actions en curso para evitar solapar cambios.
- Respeta las salidas de `src/navigation.ts`. No modifiques los ejercicios al cambiar la posición de navegación libre. La cámara, la carta, las colisiones y el relieve comparten coordenadas locales en metros, con origen 42.244 N, 8.728 O. Los ceros de la malla son máscara marina. Nunca convertir el faldón de la costa en profundidades. Conserva la advertencia de uso lúdico y las atribuciones en el producto.
- El material de Work está en dos ZIP en la rama de solo lectura `datos/ria-vigo-3d` bajo `geodata/vigo` en `58c810793f285699a9a37633d5eaae543f67aeb4`. No cambies la rama de trabajo para leerlos ni fusiones la rama de recursos. Comprueba ambos SHA256SUMS y extrae juntos con `scripts/geo/import_work.py` y Python con LZMA. Para regenerar sus derivados, comprueba el inventario, el manifiesto, licencias, origen, escala y ejes de ambos GLB. Guarda originales fuera de `public`. Compara con la malla anterior y evita dibujar dos costas sobrepuestas. Ningún script adjunto se ejecuta sin leerlo.
- Para revisar miniaturas en los registros de Actions añade `[visual]` al título de la PR antes del push. Compara los sectores con las referencias de VISUAL_QA y documenta defectos y correcciones. Comprueba continuidad con `python3 scripts/geo/verify.py src/vigo.b64`.

## Plan maestro vigente

Asigna el esfuerzo aproximadamente en proporción 60/30/10 entre geografía y realismo visual, navegación y física, y sistemas futuros. Actualiza [backlog](docs/BACKLOG.md), [referentes](docs/REFERENCIAS-SIMULADORES.md) y [cambios](CHANGELOG.md). Las tres experiencias Paseo, Escuela y Simulación deben usar la misma física. Mantén un instructor determinista antes de considerar servicios externos. Ningún servicio de pago. Evita capas de software vacías.

## Contrato de la escuela

- **A la boya**. Salida al 285°, viento del 015° a 12 kn, mayor a 33°. Boya fija a 100 m y 12° por estribor (demora 297°). Mantén la fase de ola mundial y puntúa al pasar a menos de 15 m, midiendo cada segmento. Indica distancia, marcación y mejor aproximación.
- **Cambia de amura**. Distingue el cruce por proa de la trasluchada. Comprueba pérdida y recuperación de velocidad, escora y cambio de banda de la mayor. El reinicio restaura reloj, condiciones, cámara, mandos y puntuación.
- Mantén independencia entre escena, simulación y controles. Paso fijo de 1/60 s, metros y segundos, X este, Z sur, Y arriba. Viento de procedencia. Con arrancada avante, caña a babor lleva la proa a estribor. Una futura rueda se gobierna en sentido contrario a la caña.
- Mantén dos dedos independientes para caña y escota, centrado al soltar, alternativa accesible, teclado, pausa al ocultarse y dos cámaras. Distingue apertura, carga estimada y fuerza medida. Evita que la cámara robe gestos.
- El relieve de la versión 0.2 procede de los dos GLB de Work con MDT05 y MDT25. Las ortofotos son del PNOA. La línea de costa se estima desde la malla. El velero, los edificios, el tráfico, la polar y el viento manual son simulados. No los anuncies como observaciones, un modelo calibrado ni una carta náutica. Documenta procedencia, licencia, atribución, fecha y límites de cada recurso antes de incorporarlo. No copies juegos ni activos sin permiso. Ninguna credencial en Git, JavaScript o variables `VITE_*`.

## Antes de entregar

- Node 24, `npm ci`, `npm run check`. Valida desarrollo en 5173 y la compilación de `dist`. Revisa las dos cámaras, caña, mayor, viento, pausa y reinicio. Repite en móvil, tableta y escritorio. Consulta [el procedimiento](docs/CODEX-CLOUD.md) si falla Cloud.
- Distingue pruebas de simulación, Chrome con WebGL 2 por software, WebGPU y Safari en dispositivos físicos. No inventes FPS ni enlaces. Ofrece la vista HTTPS verificada de la rama si existe y explica qué probar. Una captura o el dominio público no sustituyen la vista de la PR.
- Tras una integración autorizada, confirma el commit en `main`, el resultado de la integración nativa de Hostinger y la coincidencia de `/version.json` y los recursos con el build. Registra las evidencias y cualquier comprobación pendiente.

## Puesto de gobierno

Conservar la referencia [Ubicación y trayecto](https://victorcordoba.com/inspiracion/#widget-mapa) y las pestañas de cristal del Archivo visual del propietario. No incrustar su web ni solicitar el GPS del jugador. Probar el mapa en claro y con puesta de sol, la carta, la caña articulada y las sucesivas pasadas de escota en dos punteros simultáneos. El mapa debe usar la misma posición que la escena, incluso al cambiar de salida. No presentar las marcas como rutas seguras. La rama auxiliar `codex/referencia-inspiracion` contiene únicamente el estudio de referencia web, no se integra en main.

## Paseo y continuidad

La [PR #5](https://github.com/victor-cordoba/rias-sailing/pull/5) comparte el piloto de [guide.ts](src/guide.ts) entre la travesía opcional, Node y el ensayo de Chrome. Se publicó en `c3d0939` con huella `000451006886`. Contrastar PR posteriores con producción antes de continuar. Conservar los pasos de 1/60 s y comprobar cada contacto, incluso al acelerar. Solo se acelera la travesía asistida. Al tomar la caña, recuperar el ritmo normal sin reiniciar el barco. Nunca conducir automáticamente hacia una marca arbitraria ni convertir la línea de la carta en una recomendación náutica.

Revisar los cinco grupos de Prueba de mar, incluidos los PNG de travesía y los controles en dist. El ensayo de Chrome muestrea el render y registra el paso de malla. No acredita una partida completa a velocidad normal, batimetría ni rendimiento en Safari.

## Bosques y relieve

El arbolado de Rodas y Rande usa el color de la ortofoto como indicio. No atribuir al IGN ubicaciones, alturas ni especies simuladas. Conservar los claros del arenal, la carretera y el vano. Probar que los grupos solo se activan sobre los mismos triángulos usados para plantar la vegetación. Comparar los prismáticos y la aproximación con la [prueba anterior](https://github.com/victor-cordoba/rias-sailing/actions/runs/50878384315).

## Puertos y escala de Cangas

La [PR #7](https://github.com/victor-cordoba/rias-sailing/pull/7) está publicada en `e9ed87a`. La [PR #8](https://github.com/victor-cordoba/rias-sailing/pull/8) está publicada en `8ec579d`. La [PR #9](https://github.com/victor-cordoba/rias-sailing/pull/9) se publicó en `69f7c1e`. La [PR #10](https://github.com/victor-cordoba/rias-sailing/pull/10) está publicada. Comprobar la [PR #11](https://github.com/victor-cordoba/rias-sailing/pull/11) y el control de Hostinger posterior al retomar. El paseo de Vigo a Cangas y vuelta comparte simulación con San Simón. La pausa frente al dique conserva el reloj, la velocidad, la posición y la derrota. Probar en dist con [crossing.mjs](scripts/crossing.mjs) además de las otras cuatro suites. No convertir las referencias de prismáticos en marcas de navegación. La malla local de 8 m sustituye los triángulos de 32 m al acercarse. Preservar [height-field.ts](src/height-field.ts) como fuente de alturas compartida y verificar la continuidad en el borde de cada recorte.

En Rande, preservar la prueba transversal del vano, las dos bases y las 49 bateas. El grupo de vegetación puede estar sobre los triángulos de 8 o 32 m de la misma tesela. No comprobar el gálibo con las alturas simuladas del tablero. Los accesos a tierra requieren contrastar la rasante con documentación de obra. Al modificar la carta, comprobar el encuadre de 736 × 414 en la escala de Cangas.

Para Cíes usar [el generador](scripts/geo/cies.py) con --work y los originales verificados. Comparar las huellas con [cies.json](public/geodata/cies.json) antes de reemplazar mallas o texturas. Las franjas de agua coloreada son ilustrativas. Preservar la llegada a Rodas a 8 m y comprobar los tres perfiles desde la boca.

## Referencias de costa

La tesela 1-4 de 0.5.3 se genera con [rodas.py](scripts/geo/rodas.py) después de cies.py, en el mismo directorio temporal. Preservar la relación entre los dos manifiestos de origen, la malla MDT05 y las coordenadas en metros. Validar las UV tanto al llegar el mapa como al aproximarse después. No interpretar la imagen de una roca sumergida como una sonda. El Peirao de Rodas usa el mismo eje para prismáticos, puerto y colisiones. La línea ámbar de la carta solo indica hacia dónde queda una referencia. Conservar marca, destino, derrota y piloto al mirar y cerrar.

## Del interior al Atlántico

Conservar la pausa de Rodas y la opción de gobernar a mano. En esa pausa, la prolongación por el Freu da Porta inicia otro tramo del piloto, sin llamar a reset ni borrar la derrota. Verificar el recorrido de unas 15,2 M desde San Simón y la salida directa de Rodas en [passage.mjs](scripts/geo/passage.mjs). El ensayo de [Chrome](scripts/voyage.mjs) debe cruzar el estrecho y volver a Rodas en la misma escena. Probar también la salida directa en el faro. Solo al elegir el regreso se cambia el viento a 192°. Conservar la capacidad de retomar el timón y de reiniciar cada tramo desde su propio origen. Repetir desde San Martiño y en la cara oeste. La espuma no define bajos, las rocas de decoración se mantienen en tierra y el azul del agua no indica sondas.

En el Freu, revisar los pasos de física y las capturas de la travesía de Vite por separado de la prueba táctil de dist. Conservar la posición y el reloj en la continuación de Rodas. El reinicio del tramo empieza en Rodas. Desde el faro, el reinicio de la vuelta sale frente al faro. Si cambia el descarte de instancias lejanas, comprobar las vistas con y sin prismáticos y mantener las colisiones independientes de la cámara.

En el oeste de Cíes, mantener compartidos el eje del dique, la malla de abrigo y la altura de las olas del casco y del mar. La carta se limita al atlas y las ortofotos que Three ya cargó. Probar ampliación y reducción con dos dedos, incluidos los eventos de cancelación. Ningún gesto de ampliación debe crear una marca ni descargar una nueva tesela.

En Nosa Señora mantener 354° hacia la playa y 273° hacia Carracido desde la salida de la cala. El eje de [nosa.ts](src/nosa.ts) también se usa en el peirao y el ensayo de colisión en agua de [passage.mjs](scripts/geo/passage.mjs). No transformar la plataforma del promontorio en faro sin confirmar su posición y alzado.

La marea manual es una elevación relativa al juego. Nunca usar los faldones de la malla como fondo ni deducir sondas al elevar el nivel. Comprobar en pausa a 0 y +1,2 m en la misma visual. Conservar reloj, velocidad, derrota, posición y cámara. Comprobar subida de estela, ferri, pantalanes y bateas, y que los contactos y elementos fijos permanezcan invariantes. Las franjas inundadas deben seguir cerradas.

El ajuste de [Trasatlánticos](src/waterfront.ts) es local a la superficie de Vigo y usa el eje del muelle. Conservar el original de 8 m, los bordes de la tesela y el paso abierto fuera del cantil. Repetir las pruebas de los dos lados del frente y las vistas de las dos salidas cercanas. El filtro de contacto [nearbyObstacles](src/navigation.ts) necesita el número de sólidos fijos al construir el puerto y el puente, antes de añadir el tráfico móvil. La carta sigue utilizando la lista entera.

Los dos diques del Náutico se definen en [harbour-arms.ts](src/harbour-arms.ts). La máscara solo retira el solapamiento en el MDT local. Preservar la boca entre los extremos, la visibilidad de los cantiles a nivel inicial y las colisiones en los dos niveles. El barrido de [passage.mjs](scripts/geo/passage.mjs) usa posiciones de casco. No confundirlo con una maniobra a vela ni con una ruta recomendada.

El paseo de poniente usa `promenade` en [harbour-arms.ts](src/harbour-arms.ts). Si se ajusta, conservar el barrido entre la punta y la bocana y la separación del tercer pantalán. Comparar con [las capturas de 0.6.2](docs/revisiones/0.6.2/README.md). En los prismáticos, comprobar el identificador del objetivo ya dibujado antes de capturar una nueva referencia con demora parecida.

Para la ruta completa, conservar `inlet`, `islands`, `toVigo` y enlaces de llegada en [guide.ts](src/guide.ts). Enlazar solo en la pausa de destino y dentro de 5 m. Reutilizar `resumeTour`, preservar el barco y el reloj del ferri, y mostrar el cambio de viento antes de aplicarlo. Mantener los dos sentidos en [passage.mjs](scripts/geo/passage.mjs), el arranque directo, la vuelta tras Cangas y las escalas de Rodas y el faro. Los pilonos, los reflejos y los prismáticos comparten `halfSpan`.

En [wind-sea.ts](src/wind-sea.ts) las fases son fijas en el mundo. Actualizar `tide.setWind(s.chopFrom)` antes de dibujar el tráfico y el agua. Mantener la misma altura analítica cerca del casco y el filtrado de crestas lejanas por tamaño de celda. Las boyas recreativas de Rodas comparten `swimBuoys(height)` entre carta y escena, separadas de los peligros rígidos. Al cambiar el aparejo, repetir `panos`, `rodas-ahorro` y `rodas-vela` de [voyage.mjs](scripts/voyage.mjs) a la misma hora de llegada.

Al ajustar Cangas usa [dikeCangas](src/cangas.ts) para la escollera, los prismáticos y el corte de la malla interpolada. El MDT original se conserva. Comprueba también las pruebas de paso por el exterior y las vistas táctiles `dique`, `morro` y `lonja`. La textura adicional de [ocean.ts](src/ocean.ts) solo modula luz. No añadas esa variación a la flotación.

El marco local de la lonja se comparte mediante `marketPoint` y `market` de [cangas.ts](src/cangas.ts). Repetir el barrido de [paso](scripts/geo/passage.mjs) y `lonja` desde la escala de Cangas. Si el control de producción detecta otra versión, comparar portada, consulta con parámetro y cabeceras antes de atribuirlo a la caché. [Verificar Hostinger](.github/workflows/hostinger.yml) debe exigir siempre coincidencia de la URL canónica y de cada recurso, sin publicar.

En el oeste del Lago, usar la pendiente de [rodas-cover.ts](src/rodas-cover.ts) para distinguir repisa, brezal y pared. Las lajas y la humedad son detalles de la escena. Mantener la textura original en la carta. El ensayo `node scripts/browser.mjs islas` espera la tesela 1-4 aplicada y el objetivo 19 a 074° antes de comparar el cantil a dos niveles. La espuma y la flotación comparten la fase de [swell.ts](src/swell.ts). No deducir condiciones reales, calado ni una vía navegable a partir del lavado de la roca.

Si cambia la espuma, mantener separados el primer borde seco y el recorrido sobre la roca en `washProfile`. Al reaparecer un cero del MDT tras terreno positivo, detenerse. Verificar que el índice omita perfiles sin borde, respete discontinuidades de costa y se recupere al bajar el nivel.

En [ridge.ts](src/ridge.ts) descartar solo grupos completos de puerto tras una arista continua de la tesela fina visible, desde el ojo actual. No emplear el descarte para colisiones ni para la carta. Al modificarlo, repetir el ensayo A/B de [voyage.mjs](scripts/voyage.mjs) con reloj detenido, comprobar contrastes y exigir igualdad RGB en cada par. Comparar las cifras redondeadas de [0.7.3](docs/revisiones/0.7.3/README.md) solo en el mismo encuadre. Leer la verificación de la base de la PR antes de integrar.

Para el reflejo de Cangas usar la misma geometría de referencia en [cangas.ts](src/cangas.ts), [port.ts](src/port.ts) y [market-light.ts](src/market-light.ts). Conservar el material de Ahorro sin el cálculo local y la elevación original del agua para la flotación. Al revisar la lonja comprobar la demora, la escala y el ritmo del piloto al salir de Paisaje. Si cambia la cámara o la resolución, revisar la posición del recorte de agua en [crossing.mjs](scripts/crossing.mjs).

Las vistas directas se resuelven en [chart-sight.ts](src/chart-sight.ts) y usan salidas y referencias existentes. Mantener el inicio habitual de Vigo al abrir sin parámetros o con una vista desconocida. `?vista=lonja` debe abrir Cangas en pausa con Paisaje y los prismáticos. Probar la vuelta a los mandos y al gobierno. Los grupos del selector se reconstruyen al abrir los prismáticos, nunca al avanzar. Conservar los índices del catálogo, la opción vacía de mirada libre, el rumbo de la cámara desde la caña y el alcance desde el centro del barco, compartido con la carta. Revisar en los PNG de dist de [browser.mjs](scripts/browser.mjs) la demora y la distancia en móvil, tableta y escritorio.
