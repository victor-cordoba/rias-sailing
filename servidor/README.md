# Parte diario para «Tiempo real de la ría»

El juego es una web estática. La clave de MeteoSIX es personal y MeteoGalicia la anula si se expone, así que el navegador nunca habla con MeteoSIX: lee `tiempo-real.json`, un resumen que prepara el alojamiento.

## Qué hace [tiempo-real.php](tiempo-real.php)

- Pide a MeteoSIX (API v5) la previsión de un punto entre Cangas y las Cíes (42,23 N, 8,80 O) y la marea del puerto de Vigo. Dos peticiones, **como mucho una vez al día**, a partir de las 6:00 de Madrid: los modelos se ejecutan una vez al día, a primera hora, y pedir más no aporta nada. Si falla, no insiste antes de 55 minutos.
- Guarda el resumen a su lado y deja una copia en la carpeta pública. Cada publicación de la web vacía esa carpeta: por eso el cron pasa cada cuarto de hora y repone la copia sin llamar a MeteoSIX.
- El resumen lleva, hora a hora, viento (km/h y procedencia), estado del cielo, temperatura, lluvia, altura y periodo de ola y temperatura del agua; y la marea cada media hora. No lleva la clave ni direcciones de MeteoSIX.

## Instalación

1. Una carpeta **fuera de la carpeta pública** del sitio, con `tiempo-real.php` y `meteosix.env`. Este último tiene una sola línea, `METEOSIX_API_KEY=…`, y permisos 600. No se guarda en Git.
2. Un cron cada 15 minutos: `php <carpeta>/tiempo-real.php <carpeta pública>`.
3. Comprobar que `tiempo-real.json` responde en la web y que no contiene la clave.

Vale PHP 7.4 o posterior con `curl`. Los errores solo dicen el código HTTP, nunca la dirección pedida.

## Si cambia la clave

Sustituir la línea de `meteosix.env` en el servidor. Nada más: ni compilar ni publicar.

Fuente de los datos: MeteoGalicia (Xunta de Galicia), MeteoSIX. Es una previsión de modelo, no una medida, y el juego no sirve para navegar.
