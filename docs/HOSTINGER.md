# Publicar el juego en Hostinger desde GitHub

**Objetivo.** Probar cada propuesta desde el iPad y actualizar el juego público al integrar cambios en `main`. El código fuente permanece en el repositorio privado. La web compilada se entrega al navegador y sus archivos son públicos. Para una prueba restringida, usa la previsualización privada de Codex en lugar de compartir una URL de producción.

## 1. Conexión inicial en hPanel

1. Abre [Sitios web](https://hpanel.hostinger.com/websites). En el plan **Cloud Startup** pulsa **Añadir sitio web → Tengo un sitio → Desplegar desde Git**. En otras versiones del panel puede aparecer como **Crear sitio → Web App → Importar tu repositorio Git**.
2. Usa un sitio independiente. El destino de producción elegido es `sailing.victorcordoba.com`. Comprueba el sitio y los registros DNS en hPanel antes de vincularlo. La existencia de esta guía no confirma que el dominio o el despliegue estén activos. No selecciones la raíz de la web personal ni la de Learn. Si hay un registro DNS o un sitio existente, comprueba su función antes de cambiarlo.
3. Selecciona **GitHub**. Si ya está asociado, continúa con esa conexión y busca `victor-cordoba/rias-sailing`. Si falta, comprueba los permisos de la instalación de Hostinger en GitHub. Concede acceso solo al repositorio necesario cuando sea posible, conservando las selecciones anteriores que sostienen otras aplicaciones. Un plan tiene una sola cuenta de GitHub vinculada a la vez. Evita desconectarla.
4. Elige la variante de aplicación web con compilación de **Vite**. Si la interfaz ofrece una conexión Git clásica que copia archivos a PHP/HTML sin compilar, vuelve al flujo de Web App. Subir los fuentes de TypeScript al directorio público no produce una web compilada.
5. Revisa los ajustes siguientes y pulsa **Desplegar** una vez confirmado el destino. Si aparece la opción de despliegue automático, déjala activa para `main`. La importación Git nativa configura la sincronización. No hace falta crear otro webhook, una clave SFTP o un flujo de GitHub Actions para la misma web.

| Ajuste | Valor |
| --- | --- |
| Repositorio | `victor-cordoba/rias-sailing` |
| Rama de producción | `main` |
| Directorio de aplicación | `./` (raíz) |
| Framework | Vite |
| Entorno de compilación | Node.js 24.x |
| Gestión de paquetes | npm con `package-lock.json` |
| Instalación si se permite elegir | `npm ci`. Si el panel la gestiona, deja su valor automático. |
| Comando de compilación | `npm run build` |
| Directorio de salida | `dist` |
| Entrada de servidor y variables | Ninguna para la versión 0.1 |

Node se utiliza durante la compilación. Se sirven HTML, JavaScript y recursos estáticos. El puerto 5173 de desarrollo corresponde a Codex o al ordenador local. En Hostinger se abre la web por HTTPS.

## 2. Lo que ya está preparado en el repositorio

El [package.json](../package.json) enlaza el comando estándar de compilación con las pruebas de navegación, la comprobación de tipos, Vite y [la verificación de la salida](../scripts/verify-dist.mjs). Un fallo devuelve un código de salida distinto de cero. La versión distribuida incluye la licencia de Three.js y `version.json` con la versión y una huella de los archivos compilados. Cambiar solo la documentación puede dejar la misma huella aunque cambie el commit.

Para reproducirlo localmente o en la nube con Node 24:

```sh
npm ci
npm run build
npm run preview
```

La previsualización de producción local usa el puerto 4173. `npm run check` ejecuta la misma validación y generación de archivos. El contenido de `dist` se regenera en cada compilación y queda excluido de Git.

El flujo de GitHub Actions `Prueba de mar` comprueba las solicitudes de cambios. La publicación automática de `main` corresponde a la integración Git nativa de Hostinger. Mantén ambos procesos independientes.

## 3. Comprobar la primera publicación desde el iPad

- En hPanel comprueba que el último despliegue indica la rama y el commit esperados. Abre el registro y busca «Compilación estática verificada» con la huella.
- Abre `https://sailing.victorcordoba.com/` y después `https://sailing.victorcordoba.com/version.json`. El valor de `build` debe coincidir con el del registro. Comprueba que el navegador recibe JavaScript en lugar de una respuesta HTML de error.
- En el juego comprueba la aparición del mar, el velero y los nudos. Abre **Viento y ajustes** para ver el backend activo. Prueba la caña, la mayor, el cambio de cámara, la pausa y el reinicio. Repite en Safari real. La prueba automatizada en Chromium con WebGL 2 cubre solo una parte.
- Haz la primera prueba de actualización con una mejora real en una rama. Abre una pull request hacia `main`. En aplicaciones compatibles, Hostinger deja la URL de prueba en la solicitud o en **Despliegues → Solicitudes de cambios abiertas**. Trata el enlace temporal como compartible. La vista desaparece al cerrar o fusionar la solicitud.
- Al fusionar, confirma que aparece el nuevo despliegue en hPanel sin subir un ZIP ni pulsar de nuevo «Desplegar». Contrasta el commit y el cambio visible en Safari. Cualquier push directo a `main` también activa el proceso. El chat de Codex, por sí solo, no publica cambios.

## 4. Si algo falla

| Síntoma | Comprobación y recuperación |
| --- | --- |
| El repositorio no aparece | Revisa la cuenta de GitHub vinculada y el acceso de Hostinger al repositorio privado. No lo conviertas en público. |
| No aparece el selector de Vite o pide un archivo de servidor | Verifica la modalidad de Web App, la carpeta raíz, el preset y la existencia de package.json. No arranques el servidor de desarrollo en producción. |
| El registro falla en TypeScript o en el ejecutable de Vite | Usa Node 24 y confirma que la instalación de compilación incluye las dependencias de desarrollo. Reproduce `npm ci` y `npm run check` en una copia limpia. |
| La web aparece en blanco o antigua | Comprueba HTTPS, el commit, `version.json`, el directorio `dist`, la carga de los módulos y la caché. Abre el enlace fuera del visor integrado de una app. |
| No se actualiza al cambiar código | Comprueba que el cambio llegó a la rama de producción y que la conexión es Git, no una carga manual. Revisa auto-deploy y el registro del último intento. |
| Falla una actualización | El flujo de Web App conserva la publicación anterior si el nuevo build falla. Si el build pasa pero el juego presenta una regresión, usa la reversión de hPanel si está disponible y revierte el cambio en Git mediante un nuevo commit o PR para que no reaparezca. |

No guardar credenciales en el repositorio ni en variables `VITE_*`. En la futura conexión de MeteoGalicia, usar un servicio de servidor independiente con caché. Evitar que la actualización de previsiones requiera recompilar el juego. Si el terreno crece, alojar las teselas versionadas fuera del directorio regenerado en cada despliegue.

## Referencias

- [Desplegar aplicaciones creadas con Codex en Hostinger](https://www.hostinger.com/support/how-to-deploy-apps-built-with-codex-on-hostinger/)
- [Ajustes de compilación y despliegue desde Git](https://www.hostinger.com/support/how-to-deploy-a-nodejs-website-in-hostinger/)
- [Previsualizaciones por pull request](https://www.hostinger.com/support/how-to-use-pull-request-previews-for-node-js-websites-in-hostinger/)
- [Rutas relativas en Vite](https://vite.dev/guide/build#relative-base)
