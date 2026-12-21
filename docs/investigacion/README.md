# Investigación de O Capitán do Carallo

**Conquista las Rías Baixas** · Simulador web de vela en 3D.

Este es el contexto de diseño y desarrollo de la conversación inicial. Reúne lo que se quiere construir, las alternativas consideradas y las decisiones vigentes. [PROYECTO.md](../../PROYECTO.md) fija la dirección general. [AGENTS.md](../../AGENTS.md) define el primer encargo para Codex. El código y los resultados de las pruebas determinan qué existe hoy.

| Si vas a trabajar en… | Empieza por… |
| --- | --- |
| Una partida en el iPad o un cambio en el código | [Continuar en Codex Cloud y probar desde el iPad](../CODEX-CLOUD.md) |
| Dirección de arte, agua, shaders y rendimiento | [Del agua de prueba al Atlántico](graficos.md) |
| Física, caña, rueda, escotas, escuela y flota | [Cómo debe navegar el velero](vela.md) |
| Ortofotos, elevación, fondos, observaciones, modelos y mareas | [Las Rías Baixas desde la bañera](geografia.md) |
| Despliegue, prueba de la versión y recuperación | [Publicación automática en Hostinger](../HOSTINGER.md) |

## Estado de referencia

Los anexos conservan los cálculos y propuestas de la investigación inicial. Las cifras de la versión de partida corresponden a `ed407eb`. Para distinguir producción y rama de escuela, consulta [la auditoría](../AUDITORIA.md), la [PR #1](https://github.com/victor-cordoba/rias-sailing/pull/1) y la [versión publicada](https://sailing.victorcordoba.com/version.json). Hostinger Cloud Startup tiene activada la integración de GitHub con `main`.

## El juego que queremos hacer

Una persona abre una URL, elige barco, lugar y condiciones, y toma la caña o la rueda. Puede salir de Vigo con el tiempo de ese día, poner doce nudos del nordeste para practicar o repetir una regata cuando exista una serie histórica válida. El barco responde al viento aparente, el trimado y las olas. Al mirar desde cubierta se reconocen las islas por su silueta. La primera referencia visual es Rodas al atardecer. La experiencia debe seguir funcionando cuando falte un proveedor de datos.

La partida corta enseña a llegar a una boya. La larga permite salir de una ría, sentir el cambio del mar y reconocer otra entrada desde la bañera. La diversión se apoya en decidir cuándo virar, cómo aprovechar el abrigo de la costa y cómo ajustar el barco. La escala real admite acelerar el reloj durante las travesías y volver a velocidad normal antes de maniobrar.

### Itinerarios de diseño

- **Vigo → Cíes.** Primera zona reconocible. Puerto, grúas, bateas, perfil de las islas y aproximación a Rodas.
- **Baiona → Cíes y vuelta a las islas.** Comparar la cara protegida con el mar abierto. La prueba visual incluye Cabo Silleiro, Monteferro y Cabo Home.
- **Cíes → Ons y Sanxenxo → Ons.** Navegación entre islas, faros y referencias cruzadas en la ría de Pontevedra.
- **Vigo → Sanxenxo y Sanxenxo → Sálvora.** Travesías más largas, meteorología variable, carga progresiva del terreno y cambios de luz.
- **Interior de la ría.** Puente de Rande y ensenada de San Simón como extensión.

Son escenarios de juego. No constituyen derrotas verificadas para navegar en el mar.

### Modos y motivación

| Modo | Experiencia | Señal de éxito |
| --- | --- | --- |
| Paseo y exploración | Elegir hora, viento y barco. Trimado asistido, cámara exterior, bañera y futura cámara de dron. | Reconocer una isla desde cubierta y llegar a su zona de juego. |
| Escuela de vela | Ayudas opcionales para babor, estribor, viento real y aparente, rumbo, corriente, catavientos y fuerzas. | Repetir una virada sin flechas y recuperar velocidad. |
| Simulación | Ajustar cada vela, carro, rizos y aparejo según el barco. Maniobras de puerto, fondeo y navegación nocturna. | Conseguir comportamientos distintos y coherentes para cada barco con el mismo parte. |
| Regatas | Boyas, cronómetro, mejor aproximación y repeticiones. Más adelante, clasificaciones y multijugador con tiempo compartido. | Comparar intentos con la misma semilla, estado de mar, equipamiento y versión física. |

El producto es independiente de Learn. Si resulta útil en la escuela, exponer la simulación como módulo sin dependencia de Three.js. Learn podría consumir el rumbo, el ángulo aparente, las fuerzas y el estado de cada mando sin duplicar las reglas de navegación.

## Nombre y voz

El nombre elegido es **O Capitán do Carallo** y el lema es **Conquista las Rías Baixas**. La marca une humor gallego con la precisión visual de un club náutico. Como propuesta, usar azul marino, marfil, tipografía de carácter editorial, un banderín y un centollo original. El mar y el barco ocupan la pantalla. Los instrumentos y los mensajes de maniobra siempre se leen con claridad. Reservar el humor para la bienvenida, los resultados y los desafíos.

Entre las ideas de progresión están Grumete, Mariñeiro, Patrón de Batea, Lobo de Mar, Capitán do Carallo y Almirante das Rías. Carallo Sailing Club puede ser el club ficticio del juego. «Moito patrón e pouca vela» es una posible frase de reto. Son ideas opcionales. No se han comprobado derechos de marca, dominios ni disponibilidad comercial.

<details>
<summary>Archivo de nombres explorados antes de elegir la marca</summary>

- Internacionales y deportivos. Sailicia, Rías, Rías Sailing, Atlantic Skipper, Vento, Galician Sailor, Rías Racing, Nordés Sailing, Rías Offshore y Sail the Rías.
- Con arraigo local. A Virada, Vento de Proa, Boa Proa, Mar Adiante, A Toda Vela, Entre Bateas, A Bordo, Mareira, Barlovento y Leva Áncoras.
- Humor y club. Capitán do Carallo, Sailing do Carallo, Vento do Carallo, Regatas do Carallo, Navega, Carallo!, Patrón de Batea, Galicia Sailidade, GaliSEA, O Rei das Bateas, Carallo Sailing Club, Mal de Mar, Sardiña Sailing, Percebe Racing, Centolo Sailing Club y Sentidiño Sailing.

</details>

## Arquitectura y decisiones

| Capa | Decisión para la prueba de mar | Cuándo ampliarla |
| --- | --- | --- |
| Interfaz | HTML, CSS y eventos de puntero en TypeScript. | React y Zustand son opciones si crecen los menús, preferencias y pantallas de misión. Evitar actualizaciones del árbol de interfaz por cada fotograma. |
| Gráficos | Three.js 0.180.0, WebGPURenderer, respaldo WebGL 2 y Vite. | TSL o WGSL para agua y atmósfera con una ruta gráfica reducida comprobada. |
| Física | Núcleo TypeScript propio a 60 Hz en unidades físicas con una polar sintética. | Rapier para colisiones, Web Workers para aislar cálculo, Rust y WebAssembly solo según perfiles medidos. |
| Creación de activos | Geometría paramétrica de prueba. | Blender, GLB/glTF, PBR, KTX2, Meshopt, fotogrametría autorizada. |
| Territorio | Fondo simulado. | QGIS, GDAL y Python para preprocesado. Niveles de detalle, instancias y 3D Tiles cuando convenga. |
| Ambiente | Viento manual, mar analítico y sol fijo. | Python, NumPy y xarray para NetCDF. Servir datos reducidos desde servidor. Valorar Node.js en Hostinger o FastAPI en un entorno que soporte Python si el procesamiento lo exige. |
| Persistencia | Sin cuentas ni base de datos. | PostgreSQL y PostGIS para recorridos, consultas espaciales o escenarios cuando exista una necesidad probada. |
| Distribución | GitHub privado para fuentes. Hostinger para la web compilada desde main. | Caché y distribución de objetos grandes tras medir almacenamiento y tráfico. Mantener Hostinger como alojamiento. Medir primero las necesidades de la tesela de Rodas. |
| Experiencia | Sesión de un jugador en navegador, con ratón, teclado y táctil. | Web Audio, PWA instalable y caché de una zona concreta. WebSockets y Colyseus como opción para regatas con servidor autoritativo. |

### Quién hace qué

- **Work y Codex Cloud.** Se puede preparar y probar código a distancia. Un repositorio conserva archivos y commits. Una conversación comienza al enviar una tarea en un entorno. El servidor de desarrollo se usa para probar y puede detenerse.
- **GitHub.** Guarda versiones, ramas y solicitudes de cambios. Abrir una conversación por sí solo no actualiza el repositorio. Los cambios deben llegar a la rama seleccionada para desplegarse.
- **Hostinger.** Importa el repositorio privado mediante GitHub, ejecuta la compilación y sirve la salida estática. La vista temporal de una solicitud de cambios y la URL de producción tienen funciones distintas.
- **Mac.** Opcional para Blender, datos geográficos voluminosos y perfiles de GPU. El iPad y el iPhone requieren validación propia de Safari, gestos y temperatura.

## Plan de producción y supuestos iniciales

Son rangos de trabajo de la primera conversación para orientar un prototipo. No hay un estudio de horas, precio cerrado ni fecha de entrega. Los rangos no son acumulables sin revisar alcance y solapamientos.

| Hito | Rango inicial | Demostración exigible |
| --- | --- | --- |
| Océano, cielo, sol y cámara | 1–2 semanas | Misma ola bajo casco y proa. Comparar tres horas del día. |
| Deportivo con caña y flotación | 1–3 semanas | Gobierno con arrancada y pérdida de eficacia al detenerse. |
| Viento, trimado y maniobras | 3–6 semanas | Virada y trasluchada distinguibles, foque y mayor ajustables por separado. |
| Cíes y Rodas | 2–4 semanas | Silueta contrastada a ras de mar y aproximación continua con escala correcta. |
| Modelos y observaciones | 1–3 semanas | Fuente y hora visibles, respuesta ante ausencia o caducidad y transición manual. |
| Ría de Vigo, puertos y vegetación | 4–8 semanas | Recorrido prolongado sin saltos de terreno y presupuesto móvil medido. |
| Flota adicional, escuela y regatas | Iterativo | Añadir un barco solo tras documentar su comportamiento diferencial. |

**Presupuesto exploratorio inicial en euros.** Las herramientas abiertas no requieren comprar una licencia de desarrollo para este prototipo. El uso de datos y activos sigue sujeto a sus condiciones. Para explorar encargos se reservaron 50–500 € por modelo comercial y 0–200 € para materiales adicionales. Para una fase con servicios externos se estimaron 5–30 €/mes de servidor y 0–30 €/mes de almacenamiento y distribución. En la hipótesis más pequeña, los objetos extra se estimaron en 0–10 €/mes. Son hipótesis alternativas, sin cotizaciones ni horas de arte, pruebas, desarrollo, datos de rendimiento o capturas. Con la app estática se busca aprovechar el plan Hostinger existente, sin contratar servicios adicionales.

Para revisar costes, medir megabytes transferidos por travesía después de caché, multiplicar por las sesiones mensuales y comparar con los límites del plan. Calcular almacenamiento de teselas por separado de las descargas. Hacer una prueba con la primera isla antes de procesar toda la costa.

## Qué queda sin resolver

La versión 0.1 no sustituye una carta náutica. Aún hay que validar materiales y medidas del primer barco, derechos de polares y modelos, licencias de redistribución geográfica, referencias de profundidad y cobertura real de corrientes. Tampoco hay mediciones de rendimiento en el hardware objetivo. Conservar la etiqueta de costa simulada hasta disponer de la primera zona georreferenciada validada.
