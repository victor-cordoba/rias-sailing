# Hoja de ruta · Conquista las Rías Baixas

[Backlog, dependencias, limitaciones y pruebas por prioridad](docs/BACKLOG.md) · [Referentes](docs/REFERENCIAS-SIMULADORES.md)

Paseo simplificará el gobierno y automatizará el trimado. Escuela conservará los ejercicios con ayudas graduables. Simulación dará control completo de la misma física. La prioridad es reconocer y navegar toda la ría de Vigo. Cada etapa conserva la escuela de vela, las partidas libres y los controles táctiles. Se publica un avance jugable por PR cuando supera los controles de AGENTS.md. Las tareas futuras de esta página no indican funciones disponibles.

## Entregas jugables y correcciones de navegación

[Plan de acción del jugador, V01–V15](docs/PLAN-DE-ACCION.md). Mantener la regata de Vigo y el acceso desde el capitán a Fariña Express. Revisar los contactos y las velas del tráfico antes de añadir más barcos. Unificar los instrumentos, las distancias de los paseos y las capas de la carta. Comprobar la interacción de cada patrón con la caña, las ruedas y la botavara. Comparar con las referencias la inmersión del costado, el aparejo, el puerto y la persecución por bateas de la ría ficticia.

## 1 · Vigo, Cangas, Rande y horizonte de las Cíes

- Refinar el primer relieve real. Contrastar los dos modelos Work, MDE, ortofotos y georreferencias. Preferir la costa validada más detallada con licencia suficiente. Conservar áreas externas y alinear niveles, coordenadas y bordes de las mallas.
- Vigo desde el mar. Identificar Náutico, marina, estación marítima, Trasatlánticos, A Laxe, pesquero, astilleros, Guixar y O Castro. Ajustar edificios con huellas y alturas contrastadas. Completar Cangas, Rodeira, Moaña y Domaio, vegetación, bateas y tráfico de pasajeros.
- Medir apoyos, rasante, anchura, tirantes y ampliación de Rande. Incorporar sombras, iluminación nocturna y reflejo legible. Revisar obstrucciones al mirar hacia Cíes según posición y visibilidad. No mover las islas para forzar su aparición.
- **Aceptación**. Repetir encuadres desde el agua con coordenadas y campo de visión anotados. Contrastar con fotos y puntos de control independientes, informar errores horizontales y verticales. Navegar del Náutico a Cangas y cruzar Rande por el vano central sin cortes ni atravesar sólidos.

## 2 · Ría continua

La ruta ensayada en 0.5.4 une San Simón, el vano de Rande, Vigo, Rodas y la cara atlántica a través del Freu da Porta. La 0.7.0 añade la entrada de Vigo a San Simón y el regreso Rodas → Vigo con viento de 165°. Comprobar el circuito completo con mar y viento variables, luego entrenar bordadas en condiciones desfavorables. Mantener los criterios de aceptación para el resto de la costa.

- Ampliar detalle de Bouzas, Alcabre, Samil, Toralla, Canido, Coruxo, Panxón, Praia América, Monteferro, Baiona, Cabo Home y Costa da Vela. Después ensenada e isla de San Simón, Redondela y Arcade. Aldán quedará para una ampliación.
- Detallar Monteagudo, Illa do Faro, San Martiño, Rodas y Lago dos Nenos. Diferenciar faros, acantilados, vegetación y playas, caras atlántica y protegida. Variar la absorción según fondo y profundidad documentados.
- Pasar a teselas con límites geográficos y de memoria, varios niveles de detalle, compresión, caché, carga anticipada por rumbo y origen flotante. Desacoplar el ciclo de vida de GPU y las consultas del mundo.
- **Aceptación**. Recorrer San Simón → Rande → Vigo → Cíes y volver sin saltos de posición, grietas, pantallas de carga o geometría perdida. Registrar transferencias, memoria de texturas y tiempos de fotograma.

## 3 · Océano, costa y carta

- Dar al mar, la flotación y los objetos flotantes un muestreador común de nivel, normal y velocidad. Añadir Gerstner en calidad económica y evaluar JONSWAP y FFT en WebGPU con semilla reproducible. Comparar reflejo de Fresnel, refracción, sombras, espuma, estelas y rompientes frente a referencias, desde cubierta y desde tierra.
- Consolidar mareas con fechas dinámicas, historial y predicción, UTC y Europe/Madrid, vivas y muertas, pleamar, bajamar y niveles manuales. Documentar datum y procedencia. Validar verano e invierno, horas duplicadas y pasos de medianoche. Conectar playas, rocas, humedad, calado, pantalanes, varadas y corrientes cuando existan mediciones o modelos autorizados.
- Completar carta con ortofoto autorizada, múltiples puntos de ruta, sondas y curvas, rocas, bajos, faros, boyas, balizas, canales, fondeaderos y corriente. Toda capa debe distinguir ausencias, estimaciones y observaciones. Conservar la advertencia náutica. Compartir obstáculos con el 3D y probar colisiones con costa, rocas, embarcaciones y muelles a distintas velocidades.
- **Aceptación**. Comparar dos ciclos con la fuente, revisar una cala a dos alturas y comprobar que la carta y el barco concuerdan al encallar y al reflotar.

## 4 · Luz, física, barco y rendimiento

- Sol por fecha y posición, dispersión Rayleigh y Mie, bruma por distancia, nubes según presupuesto, sonido espacial. Comparar amanecer, mediodía, ocaso y niebla usando visibilidad documentada. Repetir con viento local y condiciones manuales.
- Sustituir polar sintética por modelo calibrado con fuerzas y momentos, deriva, escora, resistencia e inercia. Medir pérdida de gobierno, arrancada, virada y trasluchada. Separar movimiento sobre fondo y sobre agua. Mayor y foque con trimado individual, tensión, curvatura, twist, costuras y flameo.
- Calibrar el J/80 y contrastar los prototipos de Oceanis 34.1 e ILCA 7 introducidos en 0.8.0. Después, Bavaria Cruiser 46, Lagoon 42 e IMOCA 60. Validar materiales, medidas públicas, pivotes, jarcia, cabos trenzados, apéndices, texturas y niveles de detalle. Modelar caña o rueda funcional y sus relaciones físicas.
- **Aceptación**. Contrastar curvas de prueba con una polar autorizada. Revisar cubierta en primer plano y recorridos interiores. Medir en Safari físico de iPhone 16 Pro, iPad Pro y MacBook Pro M3 con WebGPU y alternativa WebGL 2. Objetivos de 60 FPS en equipos potentes y 30 FPS sostenidos en móviles compatibles. Registrar percentiles y caídas por temperatura. Si no hay mediciones, quedan pendientes.

## Después de la ría

- **Aprendizaje a bordo**. Primera persona y desplazamiento libre. Catálogo de piezas con volumen seleccionable, fuerzas, usos, errores y accionamiento. Cabos por recorridos que unan escotas, drizas, amantillo, contra, pajarín, cunningham, rizos, carro, estay, obenques y backstay con cada extremo. Añadir desafíos y regatas.
- **Fauna opcional y daños**. Distribución y estacionalidad documentadas, grupos, respiración, inmersión y seguimiento de la estela. Separar datos de los sucesos ficticios con objetos, cabos, casco o pala. Permitir desactivar encuentros. Crear averías por componente y reparación en primera persona con inspección, herramientas y recuperación del gobierno.
- **Fariña Express**. Modo arcade del menú del capitán, con espacio propio separado de la ría. También se conserva el atajo en pausa de cinco toques en el logo del capitán, dos en Rumbo y uno en el logo, sin dejar más de 3,5 s entre toques. Primera versión en 0.9.0. Isla y playa inventadas, fardos y coches ficticios, lancha multimotor y moto de agua, turbo supersónico, saltos, estelas, efectos de sonido, objetos sueltos, descarga cómica, cuenta atrás, tiempos, puntuación y récords locales.

Mantener estos modos separados de los datos físicos mediante escenarios opcionales y eventos de simulación. No utilizar recursos de terceros sin revisar licencias ni contratar servicios o modelos sin autorización.

### Siguiente validación desde el oeste de Cíes

Comparar la cámara del Lago dos Nenos y la de Rodas con el mismo viento local. Contrastar la atenuación del mar de fondo occidental y la respuesta del casco. Conservar la derrota al ampliar la ortofoto con dos dedos. Comparar en el cantil la espuma de 0.5.6 con fotos desde el mar. Validar la vuelta del Freu con viento variable y comparar Nosa Señora y Carracido desde mar y tierra. Verificar los faros secundarios y estudiar una superficie intermareal tras comprobar licencias, alturas y referencias verticales. Falta validar en Safari real.

### Del nivel manual a las mareas fechadas

En 0.6.0 se ensaya la flotación con el mar elevado. Medir el pie de cada playa contra evidencia de bajamar y pleamar, validar el datum y obtener batimetría con licencia antes de habilitar pasos, calado, varadas por profundidad o reflote. Mantener el escenario manual reproducible en los tres niveles.

### Primera línea del puerto

Conservar las vistas cercanas de la estación y los amarres. Medir dimensiones y alturas de las alas del Náutico, la grada de la dársena, los accesos y los alzados de A Laxe en fotografías marítimas. Sustituir huellas aproximadas por datos de edificios compatibles con el producto. Comprobar el alineamiento del borde vertical al pasar de la malla lejana a la local.

En 0.9.0 comparar el abatimiento del ILCA al través y en popa antes de ajustar el modelo. Verificar la carta en vertical y horizontal, especialmente la lectura independiente del rumbo y la mirada. En la línea visual priorizar el contacto agua-casco, el relieve y las fachadas de Cangas.

### Iteración en curso · Validación pendiente

- **A00 y B09**. La selección de bateas de Rande pasa a 63 centros. Revisar con imágenes fechadas los polígonos de Moaña y Domaio antes de ampliarlos. Contrastar la silueta del carguero y la ocupación de pantalanes. Verificar dos ferris, dos patrulleras y dos veleros en libre, y la separación respecto al piloto. Siguen pendientes la prevención de abordajes, CPA, TCPA y rutas a las islas.
- **C13.2**. Encuentros iniciales con arroaces y Gaspar en agua abierta, aviso, vista desde la amura y preferencia local. Ampliar después respiración, inmersión y estelas. Mantener el comodín del delfín espía en el mundo de ficción. Las orcas, las averías y las reparaciones siguen en la hoja de ruta.
- **C13.3**. Segunda versión de la carrera en la ría ficticia de Augacero, con escena de carga, transformación del capitán original, calles inundadas, seis encuentros, carga y pérdida de fardos, indicador de casco y meta en Praia do Rechupe. Validar ambos vehículos, accesibilidad de los controles y retorno a la misma partida. Mantener la combinación fuera de la portada.

### Después de 0.10.0

1. **Costa y mar**. Contrastar el perfil desde el Náutico con Vigo y Cangas a la misma distancia focal. Mejorar primero los cantiles, las fachadas visibles, el muelle y las sombras junto al agua. Repetir después en Rande, San Simón, Rodas y la cara atlántica. Conservar la travesía sin cortes y documentar la procedencia de cada corrección.
2. **Barco**. Contrastar recorridos del J/80, tornillería, mordazas, sombras de contacto y paso de la mayor por los motones. Medir el giro y la pérdida de arrancada después de una virada fallida en ambos sentidos. Los tiempos del modelo no son mediciones en el mar.
3. **Carrera**. Revisar los trece encuadres de los dos recorridos, legibilidad nocturna, sensación de planeo, aviso de disparo y animación de entrega. Medir en iOS los gestos simultáneos y la liberación de recursos al repetir.

### Regata individual frente a Vigo

Primera manga triangular con cuatro J/80, salida y meta compartidas, señal de salida, dos pasos a babor, carta y resultado. Validar las diferencias de estrategia y la maniobra de los rivales ante un cruce. El multijugador y el arbitraje reglamentario siguen pendientes.

### 0.12.0 · Maniobra y recuperación

La revisión incluye las dos rutas a Baiona, los cinco módulos del relevo y la práctica de vuelco. El siguiente criterio de imagen es reconocer el material y el uso de cada zona de la cubierta al escorar, conservar una línea de flotación continua en ambas amuras y distinguir desde la bañera las fachadas y el cantil próximos de Vigo y Cangas. Comparar con referencias por distancia y luz. El ILCA usa un modelo de entrenamiento y el terreno ofrece posiciones aproximadas. Siguen pendientes la calibración y los ensayos en Safari de iPad.

### Reconocimiento desde el agua

Las dos [vistas de la primera línea](docs/revisiones/fachadas/) se incorporan al control de las salidas. En cada sector nuevo contrastar los bajos y las plantas desde cubierta, además de la posición en ortofoto. Aún se requieren comparaciones con fotografía lateral y comprobación en pantalla a la luz de mañana y de tarde.

### A00.7 · Interior de la ensenada

La [primera lectura de San Simón y San Antón](docs/revisiones/san-simon/) añade el paso cerrado y el desembarco. Falta comparar con el perfil desde Cesantes, ensayar la navegación alrededor de las islas y empalmar la costa hacia Redondela y Arcade con la misma máscara y la misma carta.

### Catamarán deportivo de dos plazas · P0, P3 y P6

El Cat 16 permite estudiar cómo varía la escora con uno y dos tripulantes en el trapecio. Mantener una sola física al cambiar de cámara. [Primer corte jugable en rama](docs/revisiones/cat16/). Siguiente hito tras compararlo con fotografías de la clase y validar en WebKit y GPU, ajustar cabeceo, clavada de proa, vuelco y adrizado a dos. Medir las prestaciones frente a referencias de navegación antes de certificar polares. La flota de crucero prevista se mantiene.

### Tramo de Coruxo

En la rama está la salida de A Fontaíña entre dos cabos, con el banco de arena jugable y [vistas reproducibles](docs/revisiones/coruxo/). Antes de cerrar el tramo, comparar desde la costa y la cubierta las fachadas y el tamaño de las copas, terminar las gamelas varadas y enlazar con Canido y Monteferro. Mantener un único relieve de referencia para malla, carta y contactos.
