# Auditoría del prototipo y hoja de ruta

[Producción](https://sailing.victorcordoba.com/) · [Versión](https://sailing.victorcordoba.com/version.json) · [PR #1](https://github.com/victor-cordoba/rias-sailing/pull/1) · [Guía para Safari](CODEX-CLOUD.md)

## Qué se ha auditado

La prueba de calidad del producto es una virada frente a Rodas. El jugador debe reconocer la costa desde cubierta, anticipar una cresta, oír y ver cómo se descarga el aparejo y recuperar velocidad en la otra amura. Esa escena aún requiere terreno real, calibración del barco, atmósfera, audio y mar de mayor detalle.

La revisión parte de dos ramas del repositorio privado. [main en ed407eb](https://github.com/victor-cordoba/rias-sailing/tree/ed407eb3c1bf09a114e18b3600ae9fb210ed4dee) contiene la primera entrega. [Escuela en b19f5db](https://github.com/victor-cordoba/rias-sailing/tree/b19f5dba74ab2ce6f7d4b24e694321c4e7afd888) es la referencia jugable de la PR antes de esta auditoría. Las correcciones de la auditoría afectan a pruebas, configuración y documentación. Se mantienen los fuentes del juego y la huella compilada.

| Área | Primera publicación | Cambios en la escuela |
| --- | --- | --- |
| Distribución | 0.1.0 · `e1a11d4f8675` | 0.1.0 · `08d5b76a7050`. Pendiente de autorización para integrar en el momento de la revisión. |
| Partida | Navegación libre de práctica, condiciones manuales, dos vistas, pausa y reinicio | Dos ejercicios con indicaciones, evaluación y reinicio independiente. Boya a 100 m y 12° a estribor. Distancia mínima por segmento. Virada distinta de la trasluchada. |
| Gobierno | Deslizadores de caña y apertura de mayor, teclado | Caña en arco y cabo táctil simultáneos. Carga relativa y apertura separadas. Cámara exterior giratoria. |
| Física | Paso fijo 60 Hz, viento aparente vectorial, velocidades objetivo sintéticas, inercia de avance y de giro, escora | Conversión correcta de grados a radianes para la escora. Penalización por meter caña. Criterios de velocidad, banda y escora al virar. |
| Mar y luz | Cuatro ondas analíticas. Tres muestras longitudinales, sol fijo y costa ficticia que sigue a la cámara | Cinco muestras de casco, balanceo y boya flotante. Las ondas cortas responden con retraso a la intensidad. Reflejo del cielo aproximado por vértice, halo solar y cambio de bolsa de la tela. |
| Contenido | Un velero genérico y aparejo paramétrico. Sin descargas meteorológicas ni cartas | Se conserva el mismo barco. El foque acompaña a la mayor. No hay trimado individual, rueda, flota ni rutas georreferenciadas. |

## Riesgos para la siguiente iteración

| Orden | Evidencia y consecuencia | Comprobación propuesta |
| --- | --- | --- |
| 1 | En 390 × 844 la boya inicial queda fuera del encuadre de ambas cámaras. El texto sigue indicando la marcación. Por debajo de 521 px de alto desaparecen los mandos dibujados y quedan los deslizadores. | Reencuadrar o mostrar una indicación en el borde. Validar en vertical y apaisado con dos dedos sin interferencia de la cámara, incluido el giro de pantalla. |
| 2 | [sim.ts](../src/sim.ts) calcula el avance con una polar sintética y la carga con otra fórmula. Con rumbo 315°, viento del 015° a 12 kn, escota a 60° y salida parada, a los 60 s hay aproximadamente 1,82 kn con carga indicada nula. | Acordar qué aporta cada vela. Verificar por separado empuje, pérdida de sustentación, carga y escora en ceñida, través y popa. |
| 3 | [mission.ts](../src/mission.ts) permite lograr la virada mientras el barco sigue girando con la caña a fondo. [main.ts](../src/main.ts) asigna banda incluso si el aparente es prácticamente cero. | Decidir si la escuela requiere estabilizar el rumbo. Añadir pruebas de giro sostenido, pequeñas oscilaciones cerca de 0° y ±180°, calma y cruce en ambas direcciones. |
| 4 | [scene.ts](../src/scene.ts) usa la misma función de altura para boya y mar. A distancia, la malla interpola triángulos grandes. Una estimación matemática en salida recta a 4,43 s da una separación vertical de unos 19 cm en la boya. | Medir error máximo y percentil 95 entre superficie interpolada y puntos de flotación, con el barco quieto y al cruzar cambios de densidad. |
| 5 | 29.241 vértices del mar recorren dos bucles de CPU más el cálculo de normales en cada dibujo, incluso en pausa. Las costuras de las dos velas suman 108 cilindros separados. | Medir tiempos, llamadas de dibujo y memoria antes de mover trabajo a TSL o agrupar geometría. Revisar los fotogramas estáticos sin impedir mover la cámara. |

Las cifras de navegación y malla son ensayos numéricos del prototipo en V8. No son mediciones del mar, validación de un J/80 ni perfiles de GPU.

## Pruebas y referencias visuales

- [Producción · ejecución 4](https://github.com/victor-cordoba/rias-sailing/actions/runs/50851546166). Con Node 24, instalación limpia, ocho pruebas de la base, tipos, Vite y verificación de salida. Por HTTPS coincidieron versión y huella. HTML, JavaScript y licencia se compararon byte a byte. Estado del despliegue automático confirmado por el propietario en hPanel. No se ha hecho una integración para forzar una publicación.
- [Escuela · ejecución 12](https://github.com/victor-cordoba/rias-sailing/actions/runs/50851546232). Node 24, `npm ci`, `npm run check`, 18 pruebas y Vite. Las tres pruebas adicionales cubren simetría de las amuras, aparente por proa y repetición en grupos de uno y dos pasos. Este último ensayo comprueba el núcleo sin simular la cadencia de un dispositivo real.
- [Pruebas de navegador](../scripts/browser.mjs). Chrome con WebGL 2 por software en Linux. Vista exterior, bañera, pausa, viento manual, caña con cambio de rumbo, escota, selección de ejercicio y reinicio. El móvil en vertical y la tableta usan dos contactos simultáneos y movimiento. El escritorio y la vista apaisada corta usan mandos alternativos. La prueba espera una actualización real del indicador tras pausar para evitar comparar una lectura antigua.
- Vite avisa del tamaño del módulo inicial. El JavaScript de la escuela ocupa 669,94 kB minificado y 186,10 kB estimados con gzip. Medir carga y tiempo hasta poder gobernar en Safari antes de dividir módulos. La estimación de gzip no mide la transferencia real.
- Pendientes Safari en dispositivos físicos, WebGPU real, sesiones largas, consumo de memoria y validación del siguiente despliegue automático. El registro del ejecutor Cloud falló durante la auditoría (executor_registration_failed). La ejecución de Actions termina y libera los puertos. No se identificó una URL HTTPS de PR en los controles ni comentarios de GitHub.

**Capturas de referencia del proyecto.** Imágenes JPEG reducidas de la partida en pausa en Chrome, con la misma huella de juego. El tamaño de cada fila identifica el área de prueba en píxeles CSS. Los PNG completos se adjuntan como artefactos temporales de Prueba de mar.

| Pantalla | Exterior | Bañera |
| --- | --- | --- |
| 390 × 844 · desarrollo | ![Exterior en móvil](pruebas/primeras/escuela-390x844-exterior.jpg) | ![Bañera en móvil](pruebas/primeras/escuela-390x844-banera.jpg) |
| 874 × 402 · dist | ![Exterior apaisado](pruebas/primeras/escuela-874x402-exterior.jpg) | ![Bañera apaisada](pruebas/primeras/escuela-874x402-banera.jpg) |
| 1194 × 834 · desarrollo | ![Exterior en tableta](pruebas/primeras/escuela-1194x834-exterior.jpg) | ![Bañera en tableta](pruebas/primeras/escuela-1194x834-banera.jpg) |
| 1440 × 900 · desarrollo | ![Exterior en escritorio](pruebas/primeras/escuela-1440x900-exterior.jpg) | ![Bañera en escritorio](pruebas/primeras/escuela-1440x900-banera.jpg) |

En móvil horizontal, tableta y escritorio se distinguen la boya por estribor y el reflejo solar. Desde la bañera el mástil se cruza con el título en móvil. Las lomas son siluetas sin detalle y falta estela. El reflejo es una aproximación cromática y la vela se deforma en bloque. Estas imágenes sirven para comparar avances futuros.

## Arquitectura recomendada

Conservar TypeScript, Three.js, Vite, WebGPU y WebGL 2. Separar responsabilidades a medida que crezca cada parte, protegiendo la partida de referencia.

| Módulo | Responsabilidad y límite |
| --- | --- |
| Simulación y barcos | Estado y paso fijo sin DOM ni Three.js. Definiciones versionadas de casco, apéndices, mandos, polares y procedencia. Un único integrador para las fuerzas. |
| Escuela | Recibir estados y entradas por paso. Objetivos, tiempos, puntuación y repeticiones sin depender del dibujo. |
| Océano | Función de altura y pendiente en coordenadas de mundo, tiempo y estado de mar. Compartir las bajas frecuencias con la flotación. Reservar el detalle fino para el sombreado. |
| Renderizado | Separar inicialización del backend, cielo y luz, agua, barco, materiales y cámaras. Consumir estados sin alterar la simulación. Perfiles por coste medido con ruta WebGL 2 ensayada. |
| Geografía | Proyección ETRS89 / UTM 29N, transformación a ejes de escena, origen móvil y teselas por nivel de detalle. Registrar por separado altura del terreno, batimetría y nivel del mar. |
| Meteorología | Adaptadores de escenarios manuales, observaciones y modelos. Vectores, unidades, UTC, antigüedad, cobertura y fallback manual. Las credenciales quedan en servidor. |
| Controles e interfaz | Traducir teclado y punteros a órdenes por paso. Separar el bucle de reloj, el estado de los gestos y la presentación del instrumental. Conservar accesibilidad y cancelación de punteros. |

## Hitos en orden de validación

| Hito | Entrega | Cómo decidir si se puede avanzar |
| --- | --- | --- |
| 0 · Referencia jugable | Escuela, encuadre, controles y seguimiento de la publicación | Ver la marca o su dirección en ambas cámaras, pasar a 14,9 m y fallar a 15 m, completar la virada y distinguir la trasluchada. Tras autorización, comprobar GitHub → Hostinger → Safari con nueva huella. |
| 1 · Física del deportivo | Calma y corriente, abatimiento, timón según flujo, masa e inercia, sustentación y resistencia, momento adrizante y dos velas | Repetir ambas amuras a igual entrada y medir tiempo de virada, mínimo de velocidad, recuperación y escora. Sin flujo por la pala, sin giro sostenido. Comparar con puntos reservados de una polar autorizada y publicar desviaciones. |
| 2 · Océano | Mar de viento direccional separado del mar de fondo. Ondas analíticas o Gerstner, normales multiescala y Fresnel por píxel en TSL, espuma y estela por trayectoria | Misma fase de crestas en casco y agua, rastro curvo al virar y cese de espuma de proa al parar. Comparar CPU y GPU. Evaluar FFT y JONSWAP solo después de medir precisión, memoria y coste. |
| 3 · Atmósfera, barco y aparejo | Sol por coordenadas y UTC, dispersión, bruma y nubes. Materiales PBR con escala física, sombras, cubierta detallada, costuras, torsión y flameo | Comparar mañana, contraluz de tarde y temporal con cámara y exposición documentadas. Disco, sombras y reflejo comparten dirección. Los puños permanecen anclados al desventar y volver a cargar. |
| 4 · Rodas a escala real | Primera tesela con relieve IGN, PNOA, batimetría compatible y referencias laterales autorizadas. Geometría de playa, acantilados y faro | Reconocer el perfil en tres fotos a altura de ojos. Validar coordenadas de ida y vuelta, continuidad de bordes, cambio de origen y nivel de marea. Publicar manifiesto de procedencia y licencias antes de distribuir los recursos. |
| 5 · Vigo–Cíes y condiciones reales | Carga progresiva de la ría, puertos y bateas. Viento, rachas, corrientes, oleaje y mareas con hora y fuente | Completar la travesía con memoria estable, ensayar pérdida de red, dato caducado y valores ausentes. Mostrar origen de cada variable y conservar un modo manual reproducible. |
| 6 · Ampliación | Baiona, Cabo Home, Ons, Sanxenxo y más zonas. Crucero con rueda, vela ligera, desafíos y regatas | Completar pruebas de referencia por barco y zona, con diferencias de gobierno y rendimiento justificadas por datos. Repeticiones consistentes en ambos motores. |

**Criterio transversal propuesto.** Medir en Safari en frío y tras 15 minutos en iPhone 16 Pro, iPad Pro y MacBook Pro M3. Registrar backend, resolución efectiva, memoria, mediana y percentil 95 del tiempo por fotograma, errores y pérdida de contexto. Objetivos iniciales de 30 FPS en iPhone, 45–60 en iPad y 60 en Mac. Reducir antes la carga gráfica que los 60 pasos físicos por segundo.

**Derechos.** Las dos fotografías del README tienen autor, modificaciones y licencia en [Créditos](../README.md#créditos). Las capturas de juego son del proyecto y Three.js se distribuye con su licencia MIT. Ninguna fuente de cartografía, meteo, modelo de barco ni polar nueva se incorporó en la auditoría. Antes de hacerlo, registrar titular, enlace original, versión, fecha, área, permiso de transformación y redistribución, atribución, unidades, sistema de referencia y limitaciones. Consultar los anexos de [geografía](investigacion/geografia.md), [velas](investigacion/vela.md) y [gráficos](investigacion/graficos.md).
