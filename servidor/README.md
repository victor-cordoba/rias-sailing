# Parte diario para «Tiempo real de la ría»

El juego es una web estática. La clave de MeteoSIX es personal y MeteoGalicia la anula si se expone, así que el navegador nunca habla con MeteoSIX: lee `tiempo-real.json`, un resumen que prepara el alojamiento.

## Qué hace [tiempo-real.php](tiempo-real.php)

- Pide a MeteoSIX (API v5) la previsión y la marea de once puntos de mar, uno por zona, de Vigo a Muros. Van todos en la misma dirección, separados por punto y coma: son dos peticiones en total, las mismas que con un solo punto, **como mucho una vez al día**, a partir de las 6:00 de Madrid: los modelos se ejecutan una vez al día, a primera hora, y pedir más no aporta nada. Si falla, no insiste antes de 55 minutos.
- Guarda el resumen a su lado y deja una copia en la carpeta pública. Cada publicación de la web vacía esa carpeta: por eso el cron pasa cada cuarto de hora y repone la copia sin llamar a MeteoSIX.
- El resumen lleva, hora a hora, viento (km/h y procedencia), estado del cielo, temperatura, lluvia, altura y periodo de ola y temperatura del agua; y la marea cada media hora en Vigo, Marín y Vilagarcía, los puertos de referencia. Ocupa unos 63 KB, 14 comprimido. No lleva la clave ni direcciones de MeteoSIX.

## Instalación

1. Una carpeta **fuera de la carpeta pública** del sitio, con `tiempo-real.php` y `meteosix.env`. Este último tiene una sola línea, `METEOSIX_API_KEY=…`, y permisos 600. No se guarda en Git.
2. Un cron cada 15 minutos: `php <carpeta>/tiempo-real.php <carpeta pública>`.
3. Comprobar que `tiempo-real.json` responde en la web y que no contiene la clave.

Vale PHP 7.4 o posterior con `curl`. Los errores solo dicen el código HTTP, nunca la dirección pedida.

## Al publicar una versión que cambie `tiempo-real.php`

La web se publica sola, pero este archivo no: hay que copiarlo a mano en la carpeta privada.

1. Publicar la web.
2. Sustituir `tiempo-real.php` en la carpeta privada por el del repositorio. `meteosix.env` y el cron no se tocan.
3. Lanzarlo una vez, o esperar al cron. Si los puntos han cambiado, pide un parte nuevo en el momento, sin esperar a mañana: ese día son dos peticiones de más.
4. Comprobar en la web que `tiempo-real.json` trae `zones` con diez zonas (la de Vigo va aparte, en `hours`) y que no contiene la clave.

El orden no rompe nada: el juego nuevo entiende el parte antiguo, y el juego antiguo lee el nuevo, con la ría de Vigo para todo. Para volver atrás basta reponer el `tiempo-real.php` anterior.

## Añadir o mover una zona

Cambiar `ZONES` en `tiempo-real.php`, con longitud y latitud de un punto de mar, y su nombre en `areas`, de [real-weather.ts](../src/real-weather.ts). En las pruebas del 1 de enero de 2027, once puntos volvieron bien en una petición. El tope de veinte es lo que cuentan otros usuarios de la API; no lo hemos podido leer en el manual.

## Si cambia la clave

Sustituir la línea de `meteosix.env` en el servidor. Nada más: ni compilar ni publicar.

Fuente de los datos: MeteoGalicia (Xunta de Galicia), MeteoSIX. Es una previsión de modelo, no una medida, y el juego no sirve para navegar.
