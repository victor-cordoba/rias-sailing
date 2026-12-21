# O Capitán do Carallo - Conquista las Rías Baixas

[Investigación completa](docs/investigacion/README.md) · [Inicio en Codex Cloud](docs/CODEX-CLOUD.md) · [Publicación en Hostinger](docs/HOSTINGER.md)

## Identidad y alcance

El nombre comercial elegido es **O Capitán do Carallo** y el lema exacto en castellano es **Conquista las Rías Baixas**. El identificador técnico es `rias-sailing`. Conservar la tilde de Capitán y Rías. El tono puede jugar con el humor marinero gallego en desafíos y recompensas. Los mandos y la instrumentación necesitan términos náuticos claros. Una estética de club náutico atlántico con azul marino y blanco roto es una propuesta visual revisable. El usuario quiere una experiencia fotorrealista con libertad de navegación y control desde el iPad.

## Escena objetivo

Desde la bañera de un velero deportivo de ocho metros frente a la playa de Rodas, el patrón reconoce las Cíes al atardecer. Con doce nudos del nordeste inicia una virada, ve cómo flamea el foque, pierde velocidad de forma progresiva, observa el cruce de la botavara y recupera la arrancada en la nueva amura. La luz del sol, las sombras del aparejo, la espuma y el cabeceo encajan con el mismo estado de mar. Ésta es la prueba de calidad prevista.

La versión 0.1 ya arranca, calcula el viento aparente y muestra un barco genérico, una polar inventada, una ola analítica compartida y un horizonte que sigue a la cámara. Los doce nudos iniciales vienen del 015° para arrancar al través. Todavía no hay geografía real, J/80 medido, física calibrada, red meteorológica, colisiones costeras, sonido ni fotorrealismo. Mantener visible qué se ha simulado. Es un juego, nunca una ayuda para navegar en el mar.

## Progreso de la escuela de vela

[Auditoría y criterios de aceptación](docs/AUDITORIA.md) · [PR #1](https://github.com/victor-cordoba/rias-sailing/pull/1)

La referencia pública inicial es `ed407eb` con huella `e1a11d4f8675`. Las mejoras siguientes pertenecen a la rama de la escuela (`08d5b76a7050` en la auditoría). Consulta siempre [version.json](https://sailing.victorcordoba.com/version.json) y el estado de la PR.

- [Reglas de los ejercicios](src/mission.ts) independientes de Three.js. El paso de la boya se mide por segmento. La virada exige arrancada, cruce por proa, pérdida de velocidad, cambio de banda de la botavara y la escora, y recuperación. Los umbrales son de juego. Al cambiar el viento manual se descarta la maniobra en curso.
- Auditoría de 0.1. La escora pasaba grados a una función trigonométrica en radianes. Se corrige el signo y se introduce resistencia al meter caña. Se conserva la polar sintética. El porcentaje de carga de la escota es relativo y carece de calibración en newtons.
- Escena. Una única altura en coordenadas de mundo alimenta la superficie, la boya y cinco muestras de flotación. El oleaje corto responde gradualmente a la intensidad del viento y conserva una dirección fija. Se aproxima el reflejo del cielo por vértice con Fresnel y se varía la bolsa de la vela con la carga. La boya y los mandos son geometría y CSS propios sin activos externos nuevos.
- Siguiente prueba gráfica. Comparar el coste del cálculo de normales y color por vértice en CPU con una implementación TSL en ambos motores. Contrastar altura en cada punto del casco antes de añadir ondulación fina y espuma. Faltan orientación dinámica del oleaje, estela, atmósfera física y mediciones en Safari real.
- Verificación. [Prueba de mar](.github/workflows/mar.yml) comprueba la PR en Node 24 y ejecuta [Chrome](scripts/browser.mjs) con WebGL 2 por software. Las capturas de cada ejecución se guardan como artefactos durante siete días. El servidor 5173 solo dura lo que dura la prueba. Hostinger tiene activada la publicación automática de main mediante su integración Git.

### Registro de validación inicial de la PR

[Prueba de mar 6](https://github.com/victor-cordoba/rias-sailing/actions/runs/50848152729) · Node 24, 15 pruebas, tipos, compilación y HTTP 5173 correctos. Chrome con SwiftShader completó la comprobación de mandos, pausa y cámaras en 390 × 844, 1194 × 834 y 1440 × 900. Huella de dist `08d5b76a7050`. Sin medición de FPS ni validación visual en hardware Apple.

La [auditoría posterior](docs/AUDITORIA.md) amplía estas pruebas e identifica los problemas de cámara, flotación y trimado. Sus hitos definen el orden de validación.

## Líneas de trabajo

1. Consolidar los ejercicios de la PR #1 y validar el encuadre y los mandos en Safari. Usar la navegación a vela como actividad principal. Cámara desde la bañera y cámara exterior orbitable con horizonte estable. Controles para tocar, arrastrar y soltar mediante puntero, teclado y multitáctil. Pausar al ocultarse la pestaña. Instrumentos legibles al sol. Evitar que la cámara robe gestos al timón.
2. Calidad del mar y barco. Anclar las olas grandes en coordenadas de mundo y muestrear proa, popa, babor y estribor. Separar oleaje local y mar de fondo. Añadir normales multiescala, espuma por rompiente, estela, reflejos de Fresnel, agua somera según profundidad, visibilidad y bruma. Probar Gerstner y después FFT/JONSWAP en WebGPU con nivel reducido en WebGL 2. Mantener una sola fuente de altura para flotación y superficie. Sol astronómico por latitud, longitud y UTC. Nubes y lluvia progresivas, sonido de casco, viento, drizas y velas. Fotometría coherente por hora y meteo.
3. Construir una primera tesela de Cíes y Rodas con relieve medido. Extender de Vigo a Cíes, Cabo Home, Baiona, Monteferro y Cabo Silleiro. Después Ons, Sanxenxo, ría de Pontevedra y Sálvora. Mantener escala 1 a 1 y latitud/longitud reales. Preparar con GDAL, QGIS, Python y Blender. Proyectar a ETRS89 / UTM 29N, registrar transformación al eje local y origen móvil. Compatibilizar datum de mareas, alturas terrestres y batimetría. Las ortofotos sirven para suelo y copas, las vistas desde el agua requieren fotos laterales y mallas para acantilados, puertos, bateas, faros, playas y grúas. Comparar con fotos tomadas a altura de ojos. Cargar por distancia y nivel de detalle. Anotar fuente, fecha, licencia, atribución y límites del área en un manifiesto.
4. Física y flota. Empezar por un barco tipo J/80 con caña, mayor y foque. Calibrar contra polares autorizadas. Segundo barco de crucero con rueda giratoria y desmultiplicación, tipo Oceanis 34.1. Añadir vela ligera con orza móvil y peso del tripulante. Considerar catamarán más tarde. Para cada uno registrar casco, masa, flotación, manga, calado, estabilidad, área vélica, quilla, pala, centros de gravedad y esfuerzo, límites de mandos y polares. Crear en Blender con pivotes definidos y exportar a GLB con materiales PBR, texturas KTX2 y varios niveles de detalle.
5. Evolucionar a fuerzas físicas con inercia, resistencias del casco, abatimiento, escora, momento adrizante, timón según flujo y pérdida de gobierno. Para viento aparente restar velocidad del barco sobre el fondo al aire sobre el fondo. Para hidrodinámica restar la corriente a la velocidad sobre el fondo. Distinguir rumbo, trayectoria, velocidad en el agua y sobre el fondo. Deformar velas con bolsa, twist, flameo y catavientos. Añadir escotas independientes, winches, carro, contra, drizas, rizos, pajarín, cunningham y backstay donde proceda. Añadir fondeo y motor auxiliar para puertos.
6. Meteorología real. Crear adaptadores para modo manual, condiciones actuales e histórico solo si hay datos. Empezar con escenarios reproducibles. A continuación procesar en servidor viento, rachas, ola significativa, dirección, periodo, corrientes, marea, nubosidad, lluvia y visibilidad con fecha UTC, unidades, cobertura y caducidad. Interpolar vectores en espacio y tiempo. Diferenciar estaciones, modelos y efectos inventados de abrigo local. Ante fallo mostrar antigüedad y volver al modo manual. Claves en servidor. Cachear consultas sin rebasar los límites de servicio.
7. Modos paseo con trimado asistido, escuela con vectores opcionales y simulación manual. Travesías acelerables, regatas y repeticiones. Integración opcional del núcleo en Learn sin alterar ese repositorio. Multijugador a largo plazo.

## Fuentes de trabajo

- https://centrodedescargas.cnig.es/CentroDescargas/catalogo.do?Serie=MDT02 — relieve de malla de 2 m.
- https://pnoa.ign.es/pnoa-imagen/estado-del-proyecto — comprobar cobertura de ortofotos y LiDAR para cada tesela.
- https://mapas.xunta.gal/es — cartografía complementaria.
- https://zenodo.org/records/15683762 — batimetría experimental de Vigo de 10 m en zonas someras. https://emodnet.ec.europa.eu/en/bathymetry — fondo general demasiado grueso para rocas o atraques.
- https://www.meteogalicia.gal/datosred/infoweb/meteo/proxectos/meteosix/API_MeteoSIX_v4_es.pdf — MeteoSIX, clave y variables. https://thredds.meteogalicia.gal/thredds/ — consultar catálogo de WRF, USWAN, WW3, MOHID y ROMS. Verificar las variables disponibles y la cobertura de cada ría antes de diseñar la API.
- https://portus.puertos.es/ — observaciones de boyas y mareógrafos. https://www.meteogalicia.gal/datosred/infoweb/meteo/docs/rss/JSON_ultimos10min_es.pdf — estaciones.
- https://jboats.com/j80-tech-specs y https://orc.org/sailors/sailor-services/speed-guides — geometría y referencia de rendimiento. Comprobar derechos de reutilización.
- https://threejs.org/manual/pages/webgpurenderer y https://github.com/NASA-AMMOS/3DTilesRendererJS — motor y geografía.
- https://github.com/iodiot/webgpu-ocean y https://github.com/baditaflorin/threejs-water-free — referencias de oleaje. https://github.com/takram-design-engineering/three-geospatial — investigar compatibilidad de atmósfera antes de adoptarla.

## Plataforma y validación

iPad Pro 11, iPhone 16 Pro y MacBook Pro M3. Medir en hardware real la fluidez sostenida, la memoria, la carga de teselas y la legibilidad. Aspirar a 30 FPS en móvil y 60 en Mac. Documentar lo medido y no confundirlo con objetivos. Mantener simulación a 60 Hz y bajar primero resolución, reflejos y nubes. Medir antes de añadir workers, Rust/WASM o física externa. TypeScript, Three.js y Vite bastan al inicio.

El repositorio privado es `victor-cordoba/rias-sailing`. **Hostinger Cloud Startup** sirve [la web pública](https://sailing.victorcordoba.com/) mediante integración Git de `main` y compilación de Vite. El despliegue automático está activado en hPanel. Falta observar el ciclo completo de una actualización autorizada. Las ramas de trabajo permiten probar primero. La previsualización privada de Codex es independiente. El dispositivo del jugador dibuja la escena. El prototipo actual no requiere una GPU de servidor, un backend persistente ni un segundo proveedor de alojamiento.
