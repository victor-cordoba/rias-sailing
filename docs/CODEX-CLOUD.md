# Continuar desde el iPad con Codex Cloud

El código, el historial y las PR del [repositorio privado](https://github.com/victor-cordoba/rias-sailing) son la referencia para recuperar el proyecto. Este hilo puede coordinar el desarrollo mientras esté disponible. La continuidad entre conversaciones depende de los cambios guardados en GitHub.

## Para jugar o revisar una propuesta

| Qué se quiere ver | Dónde abrirlo en Safari |
| --- | --- |
| Versión pública | [sailing.victorcordoba.com](https://sailing.victorcordoba.com/) y [su huella](https://sailing.victorcordoba.com/version.json) |
| Cambios pendientes | Enlace HTTPS verificado de la rama en la PR o en este chat. Consulta las [PR abiertas](https://github.com/victor-cordoba/rias-sailing/pulls). |
| Si falta el enlace | Consultar en Hostinger **Despliegues → Solicitudes de cambios abiertas**. Si tampoco hay vista allí, usar la vista privada de Cloud cuando el entorno esté operativo. |
| Evidencias sin servidor | Abrir **Prueba de mar → Artifacts → capturas** en la ejecución del commit. Son imágenes conservadas siete días. No permiten gobernar. |

Antes de probar, confirmar la rama y el commit. Si la vista sirve `dist`, contrastar `/version.json` con el build de esa rama. El servidor de desarrollo carga los fuentes sin generar ese archivo. En ese caso verificar el commit de la sesión y el cambio visible. Una URL de Actions o GitHub no es una partida.

### Prueba breve en Safari

1. Selecciona **Ría**, abre **Carta**, marca el agua y prueba el zoom. Cambia el punto de salida y la calidad en **Viento y ajustes**. En vertical y horizontal, comprueba que título, instrumentos, objetivos, botones y mandos dejan visible el rumbo. Observa la boya y el horizonte desde ambas cámaras. En pantallas de poca altura puede haber solo deslizadores.
2. En **A la boya**, usa dos dedos para llevar la caña a babor y cazar la mayor. Suelta la caña y comprueba el centrado. Reinicia y prueba una corrección corta. El objetivo exige pasar a menos de 15 m.
3. En **Cambia de amura**, espera seis segundos, mete caña a babor y suelta cerca de 090°. Verifica pérdida y recuperación de velocidad, banda de mayor y escora. Cambia la vista y vuelve a empezar.
4. Pausa, cambia el viento, vuelve a la partida, cambia de pestaña y regresa. La posición debe mantenerse durante la pausa. El aparente puede variar al editar el viento.
5. Para validación de rendimiento, anota dispositivo, sistema, Safari, orientación, modo de energía, backend que aparece en **Viento y ajustes** y comportamiento tras 15 minutos. Un objetivo de FPS o un resultado de escritorio emulado no son mediciones en el iPad.

## Guía para Codex

1. Inspecciona el entorno, las ramas y PR. Lee [AGENTS.md](../AGENTS.md). Recupera los avances pendientes antes de elegir la base. Conserva los cambios locales y no repitas el primer encargo.
2. Usa un entorno con acceso al repositorio y al registro npm, Node 24 (véase `.nvmrc`) y Chrome para los ensayos. No se necesitan credenciales de producción para el modo manual. Comprueba que el entorno arranca y que el ejecutor puede abrir el directorio de trabajo.
3. Ejecuta en la nube desde la raíz, sin delegar comandos en el jugador.

```sh
node --version
npm ci
npm run check
npm run dev -- --host 0.0.0.0
```

El servidor usa el puerto estricto 5173. Limita la exposición al entorno privado. Para probar además los archivos compilados, arranca `npm run preview` en otra sesión (4173) y ejecuta `node scripts/browser.mjs` con ambos servidores disponibles. Si Chrome está en otra ruta, define `CHROME_PATH`. El ensayo de escritorio Linux usa WebGL 2 por software. Revisa los resultados de [Prueba de mar](../.github/workflows/mar.yml) y [Verificar Hostinger](../.github/workflows/hostinger.yml).

4. Consulta **HTTP Previews** del entorno activo. Si está disponible el puerto 5173, usa su URL autenticada. Permite solo el host exacto en Vite cuando sea necesario. Si solo existe 3000, se puede servir también `dist` en ese puerto con `npm run preview -- --host 0.0.0.0 --port 3000 --strictPort`. Usa el lanzador de previsualizaciones del entorno cuando esté disponible. Comprueba la escucha, la respuesta en la interfaz de red y la rama antes de enlazar. Nunca compartas localhost como URL del iPad.
5. Si falla el registro del ejecutor, conserva el error y comprueba el estado del entorno. Continúa desde el conector GitHub y Actions si están disponibles. Un runner termina al cerrar el trabajo y no mantiene Vite accesible. Para recuperar la vista privada hace falta un entorno que arranque y ofrezca un puerto HTTP. Si falta el puerto, en **Editar entorno → HTTP Previews** añade 5173 y aplica los cambios al chat. No se resuelve cambiando DNS ni hPanel.
6. Actualiza la PR con alcance, evidencias, huella y limitaciones. Comprueba las condiciones de integración autónoma de AGENTS.md y sigue la [guía de verificación de Hostinger](HOSTINGER.md).

## Incidencia de arranque del 21 de diciembre de 2026

El registro falló con `executor_registration_failed` y no se pudieron consultar las capacidades del ejecutor. La instancia quedó en `environment_startup_failed`, sin conexión, revisión 2 y sin configuración de origen identificada. La política de red declarada era abierta. El único puerto HTTP anunciado era 3000 y faltaba una URL activa. No se pudo inspeccionar CPU, memoria, disco ni ejecutar el shell. La comprobación alternativa en GitHub Actions sí instaló y probó el proyecto en Node 24. Esto no demuestra la causa interna de la caída de Cloud.

Para recuperar el servidor privado, selecciona o crea en los ajustes de Codex Cloud un entorno para este repositorio con Node 24, acceso al registro de npm, preparación `npm ci` y HTTP Previews 5173. Aplícalo al chat y reintenta. Si vuelve a fallar antes del shell, envía a soporte de OpenAI el identificador del entorno, la hora UTC y el error de registro. Conserva la integración Git de Hostinger.

## Relevo entre conversaciones

> Continúa O Capitán do Carallo - Conquista las Rías Baixas en victor-cordoba/rias-sailing. Lee AGENTS.md y sus referencias. Contrasta main, PR abiertas, Actions y producción. Conserva la escuela de vela y los cambios existentes. Trabaja en una rama, valida con Node 24 y facilita la vista HTTPS si está disponible. Aplica las condiciones de integración autónoma de AGENTS.md. Hostinger ya está configurado. Responde en español.
