# O Capitán do Carallo - Conquista las Rías Baixas

Conserva el nombre comercial, el lema y las tildes. Habla en español de España. Este repositorio privado es `victor-cordoba/rias-sailing`, independiente de Learn. El jugador dirige el desarrollo desde el iPad y necesita probar en Safari con el Mac apagado. La prioridad es navegar, leer el mar y reconocer las Rías Baixas desde cubierta.

## Retomar el trabajo

1. Lee [README](README.md), [PROYECTO](PROYECTO.md), [auditoría y hoja de ruta](docs/AUDITORIA.md), [Codex Cloud](docs/CODEX-CLOUD.md), [Hostinger](docs/HOSTINGER.md), [investigación](docs/investigacion/README.md) y los anexos de [gráficos](docs/investigacion/graficos.md), [geografía](docs/investigacion/geografia.md) y [navegación](docs/investigacion/vela.md).
2. Comprueba rama, cambios locales, commits, PR abiertas, últimos resultados de Actions y [versión publicada](https://sailing.victorcordoba.com/version.json). No deduzcas el estado de producción por la conversación, la fecha del README o el número de versión.
3. La [PR #1](https://github.com/victor-cordoba/rias-sailing/pull/1) contiene la primera escuela. Mientras esté abierta, continúa ese trabajo en `codex/escuela-de-vela` cuando corresponda. Para cambios independientes crea una rama desde la versión actualizada de `main`. Si dependen de avances pendientes, indica la rama base y revisa el destino antes de integrar. Conserva los cambios del usuario.
4. Ejecuta la tarea actual. Mantén actualizados la PR, el estado verificable, los riesgos, las fuentes y el siguiente hito. Las referencias de la auditoría son una instantánea histórica. Evita repetir trabajo ya integrado.
5. El propietario autoriza gestionar ramas, PR e integraciones a `main` de este proyecto de forma autónoma. Usa PR, verifica su SHA y conserva el commit anterior recuperable. Integra cada avance significativo, estable y jugable solo con compilación y pruebas correctas, capturas revisadas y sin regresiones graves. Si falla algo, corrige y repite antes de integrar. Nunca fuerces una rama ni actives la fusión automática a ciegas. Hostinger Cloud Startup ya publica `main` por GitHub en [sailing.victorcordoba.com](https://sailing.victorcordoba.com/). Conserva dominio, DNS, proveedor y conexión. Los workflows verifican, nunca despliegan.
6. Prioridad absoluta a toda la ría de Vigo de San Simón a Cíes. Empieza por el Náutico de Vigo, Cangas y Rande. Lee [progreso](PROGRESS.md) y [tareas](NEXT_TASKS.md). Comprueba si ya hay trabajo activo antes de iniciar una iteración. Evita duplicar ramas y procesos. Continúa con objetivos independientes si falta un recurso. Actualiza las evidencias de cada iteración. No alteres otros proyectos, suscripciones, dominios ni servicios de pago. No compres activos.

## Contrato de la escuela

- **A la boya**. Salida al 285°, viento del 015° a 12 kn, mayor a 33°. Boya fija a 100 m y 12° por estribor (demora 297°). Mantén la fase de ola mundial y puntúa al pasar a menos de 15 m, midiendo cada segmento. Indica distancia, marcación y mejor aproximación.
- **Cambia de amura**. Distingue el cruce por proa de la trasluchada. Comprueba pérdida y recuperación de velocidad, escora y cambio de banda de la mayor. El reinicio restaura reloj, condiciones, cámara, mandos y puntuación.
- Mantén independencia entre escena, simulación y controles. Paso fijo de 1/60 s, metros y segundos, X este, Z sur, Y arriba. Viento de procedencia. Con arrancada avante, caña a babor lleva la proa a estribor. Una futura rueda se gobierna en sentido contrario a la caña.
- Mantén dos dedos independientes para caña y escota, centrado al soltar, alternativa accesible, teclado, pausa al ocultarse y dos cámaras. Distingue apertura, carga estimada y fuerza medida. Evita que la cámara robe gestos.
- El velero, la costa, la polar y el viento manual son simulados. No los anuncies como observaciones, un modelo calibrado ni una carta náutica. Documenta procedencia, licencia, atribución, fecha y límites de cada recurso antes de incorporarlo. No copies juegos ni activos sin permiso. Ninguna credencial en Git, JavaScript o variables `VITE_*`.

## Antes de entregar

- Node 24, `npm ci`, `npm run check`. Valida desarrollo en 5173 y la compilación de `dist`. Revisa las dos cámaras, caña, mayor, viento, pausa y reinicio. Repite en móvil, tableta y escritorio. Consulta [el procedimiento](docs/CODEX-CLOUD.md) si falla Cloud.
- Distingue pruebas de simulación, Chrome con WebGL 2 por software, WebGPU y Safari en dispositivos físicos. No inventes FPS ni enlaces. Ofrece la vista HTTPS verificada de la rama si existe y explica qué probar. Una captura o el dominio público no sustituyen la vista de la PR.
- Tras una integración autorizada, confirma el commit en `main`, el resultado de la integración nativa de Hostinger y la coincidencia de `/version.json` y los recursos con el build. Registra las evidencias y cualquier comprobación pendiente.
