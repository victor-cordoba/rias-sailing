# O Capitán do Carallo - Conquista las Rías Baixas

Juego web de vela en la ría de Vigo, hecho con Three.js, TypeScript y Vite. Publicado en [sailing.victorcordoba.com](https://sailing.victorcordoba.com/). Aquí solo están las normas vigentes. La historia queda en el [archivo](docs/archivo/INSTRUCCIONES-2026-12-23.md), en [PROGRESS](PROGRESS.md) y en el [CHANGELOG](CHANGELOG.md).

## Qué leer

| Para | Documento |
| --- | --- |
| Saber qué falta y en qué orden | [PENDIENTES](docs/PENDIENTES.md) |
| Tocar una zona o un sistema del juego | Su apartado en [CONTRATOS](docs/CONTRATOS.md) |
| Costa, relieve, coordenadas y fuentes | [GEODATA](GEODATA.md) |
| Añadir un modelo, una textura o un sonido | [ASSETS](ASSETS.md) y [MODELADO-3D](docs/MODELADO-3D.md) |
| Revisar la imagen | [VISUAL_QA](VISUAL_QA.md) |
| Publicar | [HOSTINGER](docs/HOSTINGER.md) |
| Explicar los mandos | [JUGAR](docs/JUGAR.md) |

## Normas del propietario

- Habla en español de España. Conserva el nombre comercial, el lema y las tildes.
- Prioridad: reconocer la ría desde cubierta con calidad casi fotográfica y navegar sin cortes. Primero la ría de Vigo entera, de San Simón a Cíes y Baiona.
- Este repositorio es `victor-cordoba/rias-sailing`, independiente de otros proyectos. No los alteres, ni tampoco dominios, DNS, suscripciones o facturación.
- No compres activos ni contrates servicios. No copies juegos ni recursos sin permiso. Documenta procedencia, licencia, atribución y límites de cada recurso antes de incorporarlo.
- Los retratos y fotografías particulares quedan fuera de Git y de la web.
- Ninguna credencial en Git, en JavaScript ni en variables `VITE_*`.
- Es un juego, no una ayuda a la navegación. Conserva esa advertencia y las atribuciones en el producto. No presentes como observación lo que es simulado, ni como sonda lo que es relleno.
- No borres capturas. Las de control van en [pruebas](docs/pruebas/), nunca en la portada.

## Commits y ramas

- Firma como `victor-cordoba <hola@victorcordoba.com>`, sin coautores, enlaces de sesión ni textos de «generado por» en commits, PR o documentos.
- Consulta ramas, PR y SHA antes de cada push para no pisar otro trabajo. Parte de la versión más reciente y conserva los cambios ajenos. Nunca fuerces una rama ni actives la fusión automática a ciegas.
- El propietario autoriza gestionar ramas e integrar en `main` cada avance estable y jugable, solo con compilación y pruebas correctas, capturas revisadas y sin regresiones graves. Conserva recuperable el commit anterior.
- Integrar en `main` publica: Hostinger despliega solo. Un único hilo integra a la vez.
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

## Antes de entregar

1. `npm ci` y `npm run check`, con la versión de Node que pide [package.json](package.json).
2. Las suites de navegador de [scripts](scripts/) en local, con WebGL 2. `browser.mjs` admite `mandos`, `tableta` e `islas` por separado. `dist` se sirve en 4173 y el desarrollo en 5173. No cambies `src/` mientras corren.
3. Un recorrido con WebGPU, que las suites no usan: vistas exteriores y a bordo, los cuatro barcos, la regata y Fariña con Gaspar a la vista.
4. Revisa móvil, tableta y escritorio: las dos cámaras, caña, mayor, viento, pausa y reinicio.
5. Las prácticas se prueban con un alumno simulado que solo obedece el texto en pantalla. Si no termina, se corrige el texto.
6. Tras integrar, comprueba el commit desplegado, `/version.json` y los recursos contra la compilación.

Distingue siempre lo probado en simulación, con WebGL por software, con WebGPU y en un dispositivo real. No inventes fluidez ni enlaces. Si algo no se pudo pasar, déjalo escrito.

## Documentación al día

- Al cerrar un punto, actualiza [PENDIENTES](docs/PENDIENTES.md) y el [cuaderno de mandos](docs/JUGAR.md). Si nace una regla que hay que conservar, añádela a [CONTRATOS](docs/CONTRATOS.md).
- [README](README.md) y [README.en](README.en.md) dicen lo mismo, igual que [Cómo se hizo](docs/COMO-SE-HIZO.md) y [The making of](docs/MAKING-OF.md). El README es breve y para jugadores.
- Quien publica cambia la versión y el CHANGELOG.
