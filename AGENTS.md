# O Capitán do Carallo - Conquista las Rías Baixas

Proyecto privado `victor-cordoba/rias-sailing`. Mantén el nombre comercial y el lema exactos de este encabezado.

Trabaja en español de España. El usuario dirige el proyecto desde un iPad y quiere probar el juego en Safari con el Mac apagado. El producto es un simulador web 3D de vela en las Rías Baixas, independiente de Learn. Lee [README.md](README.md), [PROYECTO.md](PROYECTO.md) y el [índice de investigación](docs/investigacion/README.md). Consulta sus anexos de física, gráficos y geografía según el trabajo. El [prompt de arranque](docs/CODEX-CLOUD.md) y la [guía de Hostinger](docs/HOSTINGER.md) conservan el flujo de entrega. Conserva la separación entre simulación, escena y controles. Las decisiones tecnológicas se pueden revisar si se demuestra una ventaja.

## Primera tarea en la nube

1. Revisa el estado actual. Parte de la versión ya incluida en el repositorio. Conserva el trabajo existente. Usa Node 24, `npm ci` y `npm run check`. Si hay un fallo de tipos, dependencia o arranque, resuélvelo y repite las pruebas.
2. Arranca npm run dev y comprueba la respuesta HTTP en el puerto 5173. Prueba la cámara exterior y la vista de bañera, la caña, la mayor, el viento y la pausa. Ofrece la vista previa HTTPS privada si está disponible. Si el proxy necesita escuchar en todas las interfaces, usa npm run dev -- --host 0.0.0.0 o sirve dist con un servidor estático en ese puerto. Limita el acceso al entorno privado. Si falta GPU en el entorno, indica qué pruebas faltan en Safari. No inventes enlaces ni cifras de FPS.
3. Haz jugable la primera maniobra. Separa «A la boya» de «Cambia de amura» como indica [vela.md](docs/investigacion/vela.md). Sitúa la boya a 100 m y 12° a estribor del rumbo inicial. Mantén su posición en el mundo, muestra distancia y marcación y puntúa al pasar a menos de 15 m. En el segundo ejercicio, comprueba el cruce por proa, la pérdida y recuperación de velocidad al virar, la dirección de escora y el cambio de banda. Permite reiniciar cada ejercicio. Añade una caña táctil con pivote real y una escota que se arrastre, manteniendo alternativa accesible. Distingue ángulo de apertura y tensión. Mantén la costa marcada como simulada.
4. Escribe pruebas de la maniobra, la posición de la boya y el paso de la línea de viento. Repite npm run check y verifica a 390 × 844 y 1194 × 834. Informa de cambios, cómo probarlo y limitaciones. Deja la vista previa disponible. Prepara una rama de trabajo y abre una pull request hacia `main` cuando el encargo lo autorice. La rama de producción para Hostinger es `main`. Una vez conectado el sitio, los cambios que lleguen a esa rama se desplegarán automáticamente. No fusiones la solicitud por iniciativa propia, no cambies de proveedor ni uses claves en el cliente.

## Convenciones

- Física determinista a paso fijo, metros y segundos en el núcleo. El viento indicado viene de la dirección marcada. La caña arrastrada a babor hace caer la proa a estribor con arrancada avante. La rueda se gobierna en sentido contrario a la caña.
- Sin copiar juegos ni recursos de terceros sin permiso. Documenta procedencia y derechos por activo. Mantén las credenciales fuera del repositorio.
- No sustituir la escena por un panel de información o una imagen prerenderizada. Priorizar navegación táctil, claridad y rendimiento. No presentar datos simulados como observaciones.
