# O Capitán do Carallo - Conquista las Rías Baixas

Proyecto privado `victor-cordoba/rias-sailing`. Mantén el nombre comercial y el lema exactos de este encabezado.

Trabaja en español de España. El usuario dirige el proyecto desde un iPad y quiere probar el juego en Safari con el Mac apagado. El producto es un simulador web 3D de vela en las Rías Baixas, independiente de Learn. Lee README.md y PROYECTO.md antes de cambiar la arquitectura. Conserva la separación entre simulación, escena y controles. Las decisiones tecnológicas se pueden revisar si se demuestra una ventaja.

## Primera tarea en la nube

1. Revisa el estado actual. Parte de la versión ya incluida en el repositorio. Conserva el trabajo existente. Node 22.13+ o 24, npm ci, npm run check. Si hay un fallo de tipos, dependencia o arranque, resuélvelo y repite las pruebas.
2. Arranca npm run dev y comprueba la respuesta HTTP en el puerto 5173. Prueba la cámara exterior y la vista de bañera, la caña, la mayor, el viento y la pausa. Ofrece la vista previa HTTPS privada si está disponible. Si el proxy necesita escuchar en todas las interfaces, usa npm run dev -- --host 0.0.0.0 o sirve dist con un servidor estático en ese puerto. Limita el acceso al entorno privado. Si falta GPU en el entorno, indica qué pruebas faltan en Safari. No inventes enlaces ni cifras de FPS.
3. Haz jugable la primera maniobra. Añade una boya de práctica fija en el mundo a unos 100 m de la salida, ligeramente a estribor del rumbo inicial, distancia y marcación, objetivo de pasar a menos de 15 m y reinicio. Incluye el cambio de amura y la pérdida de velocidad al virar, dirección de escora y cambio de banda coherentes. Añade una caña táctil con pivote real y una escota que se arrastre, manteniendo alternativa accesible. Distingue ángulo de apertura y tensión. Mantén la costa marcada como simulada.
4. Escribe pruebas de la maniobra, la posición de la boya y el paso de la línea de viento. Repite npm run check y verifica a 390 × 844 y 1194 × 834. Informa de cambios, cómo probarlo y limitaciones. Deja la vista previa disponible. No publiques, no abras servicios de pago ni uses claves en el cliente. Deja los cambios listos para revisión en una rama de trabajo.

## Convenciones

- Física determinista a paso fijo, metros y segundos en el núcleo. El viento indicado viene de la dirección marcada. La caña arrastrada a babor hace caer la proa a estribor con arrancada avante. La rueda se gobierna en sentido contrario a la caña.
- Sin copiar juegos ni recursos de terceros sin permiso. Documenta procedencia y derechos por activo. Mantén las credenciales fuera del repositorio.
- No sustituir la escena por un panel de información o una imagen prerenderizada. Priorizar navegación táctil, claridad y rendimiento. No presentar datos simulados como observaciones.
