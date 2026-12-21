# Del agua de prueba al Atlántico

La escena de referencia es una virada a la altura de Rodas con el sol bajo. Desde la bañera deben distinguirse el perfil de las Cíes y el aparejo. La proa sube cuando llega la misma cresta que se ve avanzar por el agua. Durante el cambio de amura, la luz atraviesa la tela y la estela conserva el rastro del rumbo anterior. La cámara permite observar la maniobra sin perder el horizonte.

## Decisión de motor

| Alternativa estudiada | Qué ofrece | Qué implica para este juego |
| --- | --- | --- |
| [Three.js y WebGPURenderer](https://threejs.org/manual/pages/webgpurenderer) | Biblioteca 3D, materiales nodales, TSL y respaldo WebGL 2 | Es el punto de partida de 0.1. Permite mantener la simulación en TypeScript, controlar el agua y distribuir una web estática. Los sistemas de juego los construimos nosotros. |
| [Babylon.js](https://doc.babylonjs.com/features/featuresDeepDive/scene/large_world) | Motor web con herramientas de escena y origen flotante | Alternativa válida si el terreno a gran escala o las herramientas integradas justifican una migración. Medir con el mismo barco, mar y cámara. |
| [Unity Web](https://docs.unity3d.com/6000.0/Documentation/Manual/webgl.html) | Editor de juegos y posibilidad de otros destinos de compilación | Considerarlo si crece la prioridad de una app nativa. Probar antes el tiempo de carga, la memoria y los gestos en Safari. |
| [Unreal Engine y Pixel Streaming](https://dev.epicgames.com/documentation/en-us/unreal-engine/pixel-streaming-in-unreal-engine) | Renderizado en un equipo remoto y vídeo interactivo por WebRTC | Interesante para una instalación gráfica de alta gama. Para sesiones independientes hay que presupuestar equipos, codificación de vídeo y latencia. No forma parte del despliegue de Hostinger. |

El objetivo es abrir una URL en el iPad y navegar con el Mac apagado. **Hostinger compila y sirve archivos. El dispositivo del jugador calcula la partida y dibuja la escena.** El servidor de desarrollo de Codex puede comprobar el código aunque carezca del mismo adaptador gráfico que el iPad.

## Qué hace cada capa

- **CPU.** Lee los gestos, integra el estado del barco a paso fijo, interpola datos de entorno, prepara el dibujo y ejecuta las reglas. En 0.1 también deforma la malla del mar.
- **GPU.** Ejecuta operaciones en paralelo para transformar geometría, calcular iluminación y producir píxeles. En equipos compatibles también se le pueden delegar cálculos de oleaje.
- **[WebGL 2](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API).** Interfaz gráfica del navegador basada en OpenGL ES. Permite programar vértices y fragmentos con GLSL. Es la ruta de compatibilidad. Para cálculo general requiere técnicas distintas, por ejemplo alternar texturas.
- **[WebGPU](https://developer.mozilla.org/en-US/docs/Web/API/WebGPU_API).** Interfaz gráfica y de cómputo disponible en un contexto seguro, como HTTPS, en navegadores y equipos compatibles. Permite buffers de almacenamiento y programas de cómputo en WGSL. Según navegador y plataforma puede apoyarse en Metal, Direct3D o Vulkan. Comprobar la inicialización efectiva y ofrecer un nivel alternativo.
- **Three.js.** Organiza cámaras, mallas, luces, materiales y renderizado. Su lenguaje de nodos TSL permite describir muchos efectos en JavaScript y generar WGSL o GLSL según el motor activo. Los programas específicos de cómputo necesitan una estrategia propia de respaldo.
- **Vértices, fragmentos y cómputo.** El primer tipo de programa desplaza una cresta, el segundo calcula el reflejo visto desde la bañera y el tercero puede resolver las frecuencias del oleaje antes de dibujar. Un millón de puntos a 60 actualizaciones por segundo equivale a 60 millones de evaluaciones, con varias operaciones por punto. Es un ejemplo de escala, no una medición del juego.

## Qué dibujaba la primera versión publicada

La descripción siguiente corresponde a `ed407eb`. La [auditoría](../AUDITORIA.md) documenta la rama de escuela, que añade muestreo lateral del casco, una boya fija, color por vértice según el ángulo de observación y giro de la cámara exterior.

[scene.ts](https://github.com/victor-cordoba/rias-sailing/blob/ed407eb3c1bf09a114e18b3600ae9fb210ed4dee/src/scene.ts) crea una malla de 170 × 170 celdas, con más densidad junto al barco. Cada fotograma actualiza 29.241 vértices y recalcula las normales. [wave](https://github.com/victor-cordoba/rias-sailing/blob/ed407eb3c1bf09a114e18b3600ae9fb210ed4dee/src/sim.ts) suma cuatro senos en coordenadas del mundo. El casco muestrea proa, centro y popa. La forma del agua entre vértices es una aproximación. La dirección del viento todavía no reorienta el mar y falta el muestreo lateral.

El sol y la bruma son fijos. Las tres siluetas del fondo siguen a la cámara. Funcionan para probar el timón, pero no se puede llegar a ellas. El barco usa mallas paramétricas y la botavara tiene un pivote. La mayor y el foque cambian de banda sin calcular tensiones locales. Las fotos de la portada del repositorio son referencias externas.

## Evolución del agua

| Efecto | Decisión de implementación | Cómo comprobarla |
| --- | --- | --- |
| Mar de fondo y mar de viento | Mantener trenes de ondas distintos. El mar de fondo puede entrar con una dirección diferente al viento local. Usar altura significativa, periodo, dirección y dispersión de la fuente disponible. | Al cambiar el viento 90° evitar que todo el océano gire instantáneamente. |
| Grandes olas y flotación | Mantener primero una suma analítica de ondas o una solución Gerstner común a dibujo y casco. Si hay desplazamiento horizontal, resolver la posición anterior al desplazamiento para consultar altura en una coordenada del mundo. | Comparar altura y normal a tiempo fijo en proa, popa y ambos costados contra el dibujo. |
| Detalle de alta frecuencia | Probar un espectro JONSWAP y transformadas inversas FFT en varias escalas. Reservar el detalle centimétrico para la iluminación. Evitar lecturas síncronas de la GPU a cada paso. | Comparar un recorrido repetible con y sin detalle. Medir tiempo de GPU, memoria, parpadeo y repetición a distancia. |
| Abrigo y costa | Transicionar entre interior de la ría, boca y mar abierto. Incorporar mapas de exposición al viento, fondo y rompiente cuando exista geometría fiable. | Comparar la misma hora a barlovento y sotavento de Cíes. Identificar qué fenómenos proceden de modelos y cuáles son ajustes del juego. |
| Óptica | Fresnel para el peso del reflejo por ángulo, refracción y absorción según trayecto en agua. Diferenciar arena, roca, algas y turbidez. Cáusticas solo donde llegue luz suficiente. | La playa debe aclararse al acercarse, sin una franja turquesa fija ni objetos sumergidos visibles en aguas profundas. |
| Espuma, estela y gotas | Espuma de cresta por compresión o pendiente, espuma litoral por rotura y estela por trayectoria, manga, velocidad respecto al agua y escora. Dejar que la corriente desplace el rastro. | Al virar, la estela forma una curva. Al quedar sin arrancada desaparece la generación de espuma de proa. |
| Simulación reducida | En WebGL 2, oleaje analítico y normales animadas. En WebGPU, activar cómputo solo si mejora la prueba. Mantener los mismos parámetros de juego en ambos caminos. | Una repetición de mandos debe terminar en la misma boya aunque cambien los efectos. |

El espectro es estadístico. La altura significativa no es la amplitud de cada seno. Un mar generado desde un parte meteorológico recrea condiciones, sin pretender reproducir cada ola observada. Una solución espectral de aguas profundas requiere un tratamiento específico cerca de playas, escolleras y bajos.

## Cielo, costa y fotografía

1. Determinar orientación, latitud, longitud y hora UTC. Calcular la posición astronómica del sol y, después, la luna. Compartir el vector de luz entre el disco solar, las sombras de cubierta y el reflejo. Guardar la hora local como dato de presentación.
2. Empezar con dispersión de Rayleigh y Mie, perspectiva aérea y niebla coherentes con la visibilidad. Escalonar nubes por capas, sombras de nubes y, en equipos potentes, volúmenes a resolución reducida. Aplicar rayos de luz solo donde haya oclusión y partículas. Lluvia y niebla deben afectar a distancia de visión y audio.
3. Comprobar tres situaciones a cámara fija. Contraluz sobre Rodas, temporal gris en la boca de la ría y mañana con bruma. Fijar exposición de referencia antes de activar adaptación y mapeo tonal HDR. Usar reflejos de entorno coherentes con la hora. Una panorámica iluminada al mediodía estropearía una puesta de sol.
4. Mantener la costa en coordenadas de mundo con niveles de detalle, origen local móvil y distancia de recorte adecuada. Al cambiar de origen desplazar también la boya, la estela y los puntos de colisión. Preservar la fase global del oleaje. Ensayar sombras en cascada cerca del barco y simplificarlas en móvil.
5. Para modelar acantilados, faros y puertos, combinar ortofotos con capturas laterales autorizadas desde la altura de los ojos. Una cámara de 360° ayuda a situar referencias y una serie de fotos oblicuas solapadas permite ensayar fotogrametría. Registrar hora, posición, focal, marea y permiso de cada serie. Evitar sombras pintadas sobre las texturas al cambiar la hora.
6. En Blender fijar escala, radios de cantos, herrajes, piezas con espesor y puntos de giro. Exportar GLB, materiales PBR, compresión Meshopt y texturas KTX2 cuando compense. Trabajar en espacio lineal, marcar color como sRGB, tratar rugosidad y normales como datos. Usar anisotropía para metal cepillado, brillo textil y transmisión solo cuando el material lo pida. Probar costuras, cableado y sombras de contacto con la cámara a bordo. Los [materiales físicos de Three.js](https://threejs.org/docs/pages/MeshPhysicalMaterial.html) añaden coste por píxel.
7. Audio con Web Audio tras un gesto. Viento según aparente, agua sobre el casco según velocidad relativa, flameo según trimado, tensión de cabos y golpes de ola según aceleración. Ofrecer silencio, horizonte estabilizado y reducción del movimiento. Detener el dibujo al ocultar la pestaña y evitar un salto del reloj al regresar.

## Presupuesto gráfico inicial

Estas cifras son objetivos para pruebas. La ruta ensayada en el entorno de desarrollo fue Chromium con WebGL 2 por software.

| Equipo | Objetivo | Prioridad de calidad |
| --- | --- | --- |
| MacBook Pro M3 | 60 FPS, 16,7 ms por fotograma | Probar las cascadas de mar, reflejos y nubes de mayor detalle. |
| iPad Pro 11 | 45–60 FPS, 22,2–16,7 ms | Priorizar el timón multitáctil, legibilidad y estabilidad del horizonte. Ajustar escala y sombras. |
| iPhone 16 Pro | 30–60 FPS, 33,3–16,7 ms | Empezar con cielo ligero, reflejos simples y menos vegetación. Vigilar temperatura y memoria. |

Repetir el mismo rumbo y la misma virada en frío y tras 15 minutos. Anotar dispositivo exacto, navegador, backend, escala, mediana y percentil 95 del tiempo de fotograma, tiempo hasta poder gobernar y errores. Comprobar cámara, rotación del dispositivo, pérdida de contexto y recuperación. Separar coste de simulación, actualización del agua, terreno y sombreado. Reducir primero nubes, reflejos, sombras y resolución interna. Conservar los 60 pasos físicos por segundo. Si no hay contexto 3D, explicar el problema y ofrecer una vista estática identificada.

## Referencias para experimentar

| Recurso | Qué investigar |
| --- | --- |
| [WebGPU Ocean](https://iodiot.github.io/webgpu-ocean/) · [Temporal](https://iodiot.github.io/webgpu-ocean/?preset=Storm) · [Código](https://github.com/iodiot/webgpu-ocean) | Cascadas FFT, reflejo del sol y espuma. |
| [Three.js Water Free](https://baditaflorin.github.io/threejs-water-free/demo/) · [Código](https://github.com/baditaflorin/threejs-water-free) | Combinación de oleaje, ondas largas, flotación y aguas someras. |
| [Cielo de Three.js](https://threejs.org/examples/webgpu_sky.html) · [Otros ejemplos](https://threejs.org/examples/) | Establecer un mínimo de calidad reproducible y coste del cielo. |
| [Takram Three Geospatial](https://github.com/takram-design-engineering/three-geospatial) | Atmósfera, nubes y coordenadas. Ensayar la compatibilidad de cada módulo con la versión de Three.js fijada en el proyecto. |
| [3D Tiles Renderer de NASA-AMMOS](https://github.com/NASA-AMMOS/3DTilesRendererJS) | Carga gradual del relieve, caché y selección por error proyectado. |

Los ejemplos se citan para investigación. Antes de integrar una librería, revisar licencia, atribuciones, dependencias, versión fijada y comportamiento en los tres dispositivos. Las URL externas no forman parte de la ejecución de 0.1.
