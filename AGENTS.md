# O Capitán do Carallo - Conquista las Rías Baixas

Juego web de vela en la ría de Vigo, hecho con Three.js, TypeScript y Vite. Publicado en [sailing.victorcordoba.com](https://sailing.victorcordoba.com/). Esta página es la entrada: lo que hay que saber antes de tocar nada y dónde está lo demás. La historia queda en el [archivo](docs/archivo/INSTRUCCIONES-2026-12-23.md), en [PROGRESS](PROGRESS.md) y en el [CHANGELOG](CHANGELOG.md).

## Qué buscamos

- **Reconocer la ría desde cubierta con calidad casi fotográfica y navegar sin cortes.** Primero la ría de Vigo entera, de San Simón a Cíes y Baiona. Barcos, personas, costa y mar.
- **Que no parezca hecho con bloques.** Curvas suaves y acabados reales. Nada de cajas, cilindros o esferas a la vista. Antes un modelo y una textura reales que una forma escrita en código.
- **Cada pieza se contrasta con fotos reales** del barco, del sitio o de la prenda, y se entrega con un antes y un ahora, o con la foto real al lado.
- Es un juego, no una ayuda a la navegación.

## Qué leer

| Para | Documento |
| --- | --- |
| Organizar un encargo, pasar el relevo y saber qué espera el visto bueno | [TRABAJO](docs/TRABAJO.md) |
| Probar, unir, numerar la versión, publicar, comprobar y volver atrás | [PUBLICAR](docs/PUBLICAR.md) |
| Comandos, variables y direcciones para pruebas, capturas y medidas | [PARAMETROS](docs/PARAMETROS.md) |
| Saber qué falta y en qué orden | [PENDIENTES](docs/PENDIENTES.md) |
| Tocar una zona o un sistema del juego | Su apartado en [CONTRATOS](docs/CONTRATOS.md) |
| Costa, relieve, coordenadas y fuentes | [GEODATA](GEODATA.md) |
| Añadir un modelo, una textura o un sonido | [ASSETS](ASSETS.md), [MODELADO-3D](docs/MODELADO-3D.md) y [modelos de terceros](scripts/modelos/README.md) |
| Revisar la imagen | [VISUAL_QA](VISUAL_QA.md) |
| El alojamiento y sus incidencias | [HOSTINGER](docs/HOSTINGER.md) |
| Explicar los mandos | [JUGAR](docs/JUGAR.md) |

## Normas del propietario

- Habla en español de España. Conserva el nombre comercial, el lema y las tildes.
- **No borres nada**: ni capturas, ni ramas, ni versiones anteriores de un modelo o de un personaje. Lo sustituido se guarda. Las capturas de control van en [pruebas](docs/pruebas/), nunca en la portada.
- **No empieces mejoras que nadie ha pedido.** Un encargo tiene objetivo, límite y final, y tres intentos como máximo. Detalle en [TRABAJO](docs/TRABAJO.md).
- Lo que cambia el aspecto de un personaje, de un barco o de una pantalla se enseña al propietario antes de publicarlo.
- Este repositorio es `victor-cordoba/rias-sailing`, independiente de otros proyectos. No los alteres, ni tampoco dominios, DNS, suscripciones o facturación.
- No compres activos ni contrates servicios. No copies juegos ni recursos sin permiso. Documenta procedencia, licencia, atribución y límites de cada recurso antes de incorporarlo.
- Los retratos y fotografías particulares quedan fuera de Git y de la web.
- Ninguna credencial en Git, en JavaScript ni en variables `VITE_*`. Tampoco correos, datos personales, enlaces privados ni rutas de una máquina concreta en los documentos.
- Conserva en el producto la advertencia de uso lúdico y las atribuciones. No presentes como observación lo que es simulado, ni como sonda lo que es relleno.

## Commits y ramas

- Firma con el nombre y el correo del propietario, los mismos de los commits de `main`. Sin coautores, enlaces de sesión ni textos de «generado por» en commits, PR o documentos.
- Cada encargo va en su rama y se entrega con su SHA. No se abre PR: quien publica une las ramas.
- Consulta ramas y SHA antes de cada push para no pisar otro trabajo. Parte de la versión más reciente y conserva los cambios ajenos. Nunca fuerces una rama.
- **Unir a `main` publica**: Hostinger despliega solo. Une a la vez un único encargo, el que publica, con todo lo de [PUBLICAR](docs/PUBLICAR.md) pasado y el commit anterior recuperable.
- **GitHub Actions solo arranca a mano**, por petición del propietario. No añadas `push`, `pull_request` ni `schedule` a los flujos, y no lances ninguno sin que lo pida: una Prueba de mar gasta entre 50 y 80 minutos de cupo. Con eso, `[skip ci]` no hace falta.

## Reglas del código

- Física a paso fijo de 1/60 s en [sim.ts](src/sim.ts), en metros y segundos, X este, Z sur, Y arriba. El origen es 42.244 N, 8.728 O. Paseo, Escuela y Simulación usan la misma física. Escena, simulación y controles se mantienen independientes.
- El viento se guarda por su procedencia. Las flechas muestran hacia dónde sopla.
- La cámara, la carta, las colisiones y el relieve comparten coordenadas. Los ceros de la malla son máscara marina, no profundidad.
- El bucle de [main.ts](src/main.ts) ya pide el siguiente fotograma al empezar. No añadas otro `requestAnimationFrame`.
- Ese archivo asigna `oninput` a todos los `input`. En un control nuevo usa `addEventListener` o [press.ts](src/press.ts).
- Pide los archivos de `public/` con `stamped()` o con un cargador de Three. Los que tienen nombre fijo se quedan en la caché del jugador.
- No llames a un atributo con una palabra reservada de WGSL, como `trait`. El iPhone dibuja con WebGPU y un error de validación anula el fotograma entero.
- No llames a `dispose()` en texturas que comparten otros materiales.
- Todo material que brille por sí solo pasa por `moonlit()` o se multiplica por `skyShare`, de [daylight.ts](src/daylight.ts). Si no, se verá encendido de noche.
- Lo que se guarda en el dispositivo se lee con comprobación, y un dato dañado se descarta.

## Antes de entregar una rama

1. `npm ci` y `npm run check`, con la versión de Node que pide [package.json](package.json).
2. Las suites de navegador que toquen tu cambio, con WebGL 2, y lo mismo con WebGPU, que es lo que usa el iPhone. Cómo, en [PUBLICAR](docs/PUBLICAR.md) y [PARAMETROS](docs/PARAMETROS.md).
3. Mira de cerca cada captura o vídeo antes de enseñarlo. Los justos: un antes y un ahora.
4. Las prácticas se prueban con un alumno simulado que solo obedece el texto en pantalla. Si no termina, se corrige el texto.
5. Deja el resumen de cierre de [TRABAJO](docs/TRABAJO.md), con la rama, el SHA y lo que no se pudo probar.

Distingue siempre lo probado en simulación, con WebGL por software, con WebGPU y en un dispositivo real. No inventes fluidez ni enlaces. Si algo no se pudo pasar, déjalo escrito.

## Documentación al día

- Al cerrar un punto, actualiza [PENDIENTES](docs/PENDIENTES.md) y el [cuaderno de mandos](docs/JUGAR.md). Si nace una regla que hay que conservar, añádela a [CONTRATOS](docs/CONTRATOS.md).
- Quien publica cambia la versión y pone al día el CHANGELOG, el README en sus dos idiomas, «Cómo se hizo» y la galería. Los pasos, en [PUBLICAR](docs/PUBLICAR.md#documentos-de-cada-versión).
