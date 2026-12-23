# Hostinger en producción

[Web pública](https://sailing.victorcordoba.com/) · [Versión](https://sailing.victorcordoba.com/version.json) · [PR de la escuela](https://github.com/victor-cordoba/rias-sailing/pull/1) · [Ejecuciones](https://github.com/victor-cordoba/rias-sailing/actions)

**El sitio ya está operativo.** El propietario confirmó en hPanel que la publicación automática está activada. Se verificó independientemente por HTTPS la compilación inicial de `main`. El [ciclo posterior al merge de la PR #1](https://github.com/victor-cordoba/rias-sailing/actions/runs/50854007484) quedó verificado el 21 de diciembre de 2026. Tras `6e14d42`, la primera consulta sirvió `e1a11d4f8675` y la siguiente, 20 segundos después, `ebb582c1f95b`. Hubo coincidencia byte por byte de los recursos. [El control tras la PR #2](https://github.com/victor-cordoba/rias-sailing/actions/runs/50861055033) confirmó también 0.2.0 con huella `071c54146265`, incluidos todos los WebP. La integración de Hostinger es el único mecanismo de publicación.

| Parámetro | Configuración existente |
| --- | --- |
| Plan y dominio | Hostinger Cloud Startup · `sailing.victorcordoba.com` · HTTPS |
| Origen | Integración nativa GitHub · repositorio privado `victor-cordoba/rias-sailing` · rama `main` |
| Aplicación | Web App Vite · raíz `./` · Node.js 24.x · npm |
| Compilación | `npm run build` · salida estática `dist` |
| Primer commit publicado | [ed407eb3c1bf09a114e18b3600ae9fb210ed4dee](https://github.com/victor-cordoba/rias-sailing/commit/ed407eb3c1bf09a114e18b3600ae9fb210ed4dee) |
| Primera versión | `0.1.0` · huella `e1a11d4f8675` |

El navegador dibuja la escena. Node se usa para compilar. La web pública no necesita un proceso Vite, puertos de desarrollo ni claves meteorológicas. El repositorio es privado y los recursos de `dist` son públicos. Mantener el sitio existente. No cambiar DNS ni duplicar el despliegue con webhooks, SFTP, archivos ZIP, workflows de publicación u otros proveedores.

## Qué comprobar en cada entrega

1. **Antes de integrar**, valida la rama en [Prueba de mar](../.github/workflows/mar.yml). Abre la vista de la PR si Hostinger la proporciona en GitHub o en **hPanel → Despliegues → Solicitudes de cambios abiertas**. Comprueba su URL y su huella contra el build de esa rama. Trátala como compartible. Si falta, sigue la [guía de vista privada](CODEX-CLOUD.md). Antes de fusionar consulta el [último control de main](https://github.com/victor-cordoba/rias-sailing/actions/workflows/hostinger.yml?query=branch%3Amain+event%3Apush) del SHA base. Si falla o falta, documenta el estado y comprueba Despliegues en hPanel. Aplica los criterios de integración vigentes en [AGENTS](../AGENTS.md). Evita abrir una PR mientras no haya capacidad para ejecutar su revisión. Una vista previa correcta solo acredita la rama.
2. **Con las condiciones de integración autónoma de AGENTS.md cumplidas**, integra en `main` y registra el SHA resultante. Hostinger inicia el despliegue por su conexión Git. Evita lanzar una segunda publicación manual que impida comprobar el automatismo.
3. **Después de integrar**, comprueba el estado de la publicación y el commit en hPanel cuando haya acceso. Revisa [Verificar Hostinger](../.github/workflows/hostinger.yml). Solo hace lecturas HTTPS. Se activa al recibir un push en `main` o por ejecución manual. Un push comprueba el SHA publicado en GitHub. Una ejecución manual comprueba la punta de `main`. Tras un push repite hasta 15 veces, con 20 segundos entre intentos. Cada intento pertenece a la misma ejecución. Si ha fallado, espera a que cambie el estado del despliegue antes de repetir la verificación.
4. **Compara las versiones**. [verify-dist.mjs](../scripts/verify-dist.mjs) incorpora la licencia de Three.js y genera `version.json` con `version` y `build`. La huella se calcula sobre los archivos de salida salvo el propio JSON. Para verificar, compara ambos campos y el contenido servido de la portada y los archivos compilados. El campo `build` no identifica un commit. Una edición documental puede conservarlo. Comprueba también el SHA de hPanel y un cambio visible en Safari.
5. **Registra el resultado** en la PR y el historial del proyecto. Anota SHA, huella, enlace al control, estado de hPanel si se pudo consultar y prueba funcional. Distingue una respuesta HTTP correcta de una partida jugable.

## Si falla

| Síntoma | Primera actuación |
| --- | --- |
| La PR funciona pero la web pública sigue igual | Comprobar si ya entró en `main`. Antes de integrar se espera que sean versiones distintas. |
| Tras integrar se sirve una huella anterior | Consultar commit, estado y registro del despliegue, caché y sincronización nativa. Repetir la comprobación cuando termine. |
| Error de instalación o compilación | Reproducir en el SHA correcto con Node 24, `npm ci` y `npm run build`. Revisar el lock, las dependencias de desarrollo y `dist`. |
| Página en blanco o JS devuelto como HTML | Comparar contenido, tipos MIME y rutas de Vite. Comprobar backend en Viento y ajustes, Safari y WebGL 2. |
| Regresión publicada | Comunicar alcance y proponer reversión autorizada. Mantener Git y Hostinger sincronizados. |

La integración nativa de GitHub y el acceso al panel mediante MCP son independientes. La falta de una herramienta de gestión en un chat no presupone una desconexión del sitio.

[Hostinger y Codex](https://www.hostinger.com/support/how-to-deploy-apps-built-with-codex-on-hostinger/) · [Configuración Git](https://www.hostinger.com/support/how-to-deploy-a-nodejs-website-in-hostinger/) · [Previsualizaciones de PR](https://www.hostinger.com/support/how-to-use-pull-request-previews-for-node-js-websites-in-hostinger/) · [Rutas de Vite](https://vite.dev/guide/build#relative-base)

## Diferenciar una versión anterior de una respuesta almacenada

Si el primer intento devuelve otra versión o huella, el control consulta además `/version.json?verify=<huella esperada>` y compara la portada con la de `dist`. Registra `age`, `cache-control`, `x-hcdn-cache-status` y `last-modified` si el servidor los ofrece. Si solo cambia el JSON con parámetro, investigar caché del documento. Si ni la portada ni la consulta con parámetro coinciden, revisar el estado de la compilación de ese SHA en hPanel. Ninguna de estas señales demuestra por sí sola la causa. Solo la coincidencia completa en las URL habituales da por válida la publicación.

### Avisos de GitHub Actions

Cada envío a la PR ejecuta **Prueba de mar**. Antes, cada envío también comprobaba la misma publicación anterior y podía generar otro correo «pull request run failed» por el mismo desfase. Mantén el control HTTPS de producción fuera de `pull_request`. Conserva sus errores como fallos y asocia la incidencia al SHA de `main`. Al investigar un aviso, comprueba el nombre del flujo, el evento y el SHA antes de repetirlo. El comentario de `hostinger[bot]` enlaza la vista temporal por separado.

### Vista temporal en la PR

El paso de tableta de [Prueba de mar](../.github/workflows/mar.yml) consulta por lectura los comentarios de la PR. [check-preview.mjs](../scripts/check-preview.mjs) reconoce el enlace HTTPS del bot de Hostinger solo para el SHA en prueba. Contrasta `version.json`, la portada y los JS y CSS con los bytes de `dist`. No sigue redirecciones ni usa credenciales en la vista previa. La ausencia de una vista o una comprobación fallida debe indicarse al compartir el enlace. El resultado aparece en el registro de tableta y es independiente de la verificación obligatoria en producción. Tras cerrar la PR el enlace puede dejar de funcionar.

### Diferenciar la pantalla abierta y el servidor

Desde 0.10.0, [verify-dist](../scripts/verify-dist.mjs) escribe en la portada el número visible junto a Ajustes antes de calcular la huella. En desarrollo indica «Local». La versión que se muestra corresponde al documento abierto, incluso si el servidor se actualiza a mitad de una partida.

Antes de integrar, el grupo de tableta registra versión, huella, nombre del módulo de entrada y cabeceras de caché de portada y JSON. Repite la lectura con un parámetro ligado al SHA de la PR. Si ambas direcciones siguen sirviendo el módulo anterior, consultar en el historial de despliegue nativo del subdominio el SHA recibido, la compilación y la activación. Evitar atribuir la causa a una caché sin evidencias. El comentario del bot acredita una vista de rama. La integración GitHub de Hostinger sigue siendo el único publicador. Actions verifica y conserva evidencias.

## Incidencia del 22 de diciembre de 2026

La [prueba de tableta](https://github.com/victor-cordoba/rias-sailing/actions/runs/51037087931/job/157575554626) confirmó `0.10.0 · 9d774480046d` en la vista de la rama `ef4c9d4`. Antes de integrar, la portada y el JSON canónicos y con parámetro devolvían `0.8.0 · 6e2d7ae14c57`, `index-B043NVoT.js`, última modificación 07:41:21 UTC, caché HCDN dinámica. En ese momento tampoco se veía 0.9.0.

El [control de 8b12fcf](https://github.com/victor-cordoba/rias-sailing/actions/runs/51039866127/job/157585021238) acabó en 8 segundos sin runner, pasos ni registro de peticiones. Hay una anotación que no se ha podido leer mediante el conector. El saldo de minutos tampoco es visible. Este estado deja abierta la publicación. Comprobar en hPanel la entrada de esa revisión en **Sitios web → sailing.victorcordoba.com → Despliegues**. Contrastar [versión](https://sailing.victorcordoba.com/version.json) y portada, y ejecutar la comparación por bytes cuando haya capacidad. Mantener la publicación nativa. El acceso a correo de Hostinger es independiente de la gestión del alojamiento.

### Contraste desde Cloud tras el relevo

El 22 de diciembre a las 15:11 UTC, el [bot de Hostinger](https://github.com/victor-cordoba/rias-sailing/pull/26#issuecomment-7952463430) confirmó `cfb328a` en la [vista pública de la PR](https://plucky-lightpink-elk-26.hostingersite.com/). Verificados 30/30 recursos de 0.12.0 · `f9b3af0b1ba4` y las dos [pruebas públicas](revisiones/0.12.0/#comprobación-pública-en-hostinger). [Producción](https://sailing.victorcordoba.com/) seguía en `8b12fcf`, 0.10.0 · `9d774480046d`, 28/28 recursos verificados. Se pudieron leer las anotaciones del control anterior y de la nueva [Prueba de mar](https://github.com/victor-cordoba/rias-sailing/actions/runs/51092035411). GitHub comunica problemas de pago o límite de gasto, sin distinguir la causa. Ningún paso llegó a empezar. No se tocaron los workflows ni la facturación.

Si Cloud proporciona HTTPS_PROXY, en Node 24 se puede ejecutar el script de contraste con `NODE_USE_ENV_PROXY=1`. El navegador de pruebas también necesita usar el proxy del entorno para la URL pública. No hace falta desactivar TLS, compartir credenciales ni cambiar la red del sitio. La disponibilidad de la vista independiente de Hostinger quedó confirmada. El acceso administrativo a hPanel no se verificó en este hilo.

### 22 de diciembre · integración de 0.13.0

A las 22:30 UTC [Hostinger identificó](https://github.com/victor-cordoba/rias-sailing/pull/26#issuecomment-7952463430) la compilación de `2639be5` en la vista previa. A las 22:34:47 UTC se integró la [PR 26](https://github.com/victor-cordoba/rias-sailing/pull/26) en [0a5a9a6](https://github.com/victor-cordoba/rias-sailing/commit/0a5a9a653e0a1c49b7411e6f5ecb9ff4775a0417). Los dos commits tienen el árbol `fc9f1dd754a02c178bfedf0d0b671200fed3446e`. El primer padre recuperable es `8b12fcf`. La vista previa se retira al cerrar la PR. GitHub registró cero ejecuciones de Actions para ambos SHA. La integración de hPanel sigue siendo la única responsable del despliegue.

**Dominio comprobado** a las 23:00 UTC. [version.json](https://sailing.victorcordoba.com/version.json) devolvió `{"version":"0.13.0","build":"daf9e8e82cc4"}`. El HTML y las [capturas de Chromium](revisiones/0.13.0/) mostraron la edición v0.13.0. El ejecutor Cloud no llegó al shell. Las capturas se tomaron por HTTPS desde el navegador de una herramienta de revisión de imágenes, sin acceso al repositorio privado.

### 23 de diciembre · integración de 0.14.0

La [PR 27](https://github.com/victor-cordoba/rias-sailing/pull/27) se integró en `51b3988` con `[skip ci]` y cero ejecuciones de Actions. Hostinger compiló ese commit con Node 24 y terminó a las 00:16 UTC. [version.json](https://sailing.victorcordoba.com/version.json) devolvió `{"version":"0.14.0","build":"0135d2489e94"}`, la misma huella que la compilación local. No se compararon los recursos byte por byte.

### Por qué pueden diferir los archivos aunque la portada sea correcta

El 22 de diciembre el servidor `hcdn` sirvió JPEG recomprimidos. Incluso una petición sin caché de 3-4 con `Accept: image/jpeg` recibió un JPEG distinto. Con `Accept` que incluye WebP recibió un WebP. La huella de los 31 archivos HTTP antes de version.json calculada como en `scripts/verify-dist.mjs` fue `f9a599af47f2`, distinta de la indicada por el build. No hubo ejecución de Actions para esta entrega. No atribuir a este hallazgo fallos históricos de cuota.

| Tesela | Píxeles | Bytes en Git | Bytes JPEG por HTTPS | Error RGB medio sobre 255 |
| --- | --- | ---: | ---: | ---: |
| 3-4 | 512 × 512 | 9 587 | 3 836 | 0,044 |
| 4-4 | 1024 × 1024 | 199 010 | 166 208 | 0,762 |
| 4-5 | 512 × 512 | 76 377 | 64 826 | 1,214 |

Mismo tamaño en píxeles, comparado tras decodificar ambos JPEG con jpeg-js. La rama siguiente conserva los originales de estas teselas con sufijo `.bin`. [El cargador](../src/ortho-tile.ts) declara el formato JPEG en el navegador. Confirmar los bytes en la próxima revisión conjunta y en el control de producción. No se han tocado los workflows, el alojamiento ni sus opciones de caché.
