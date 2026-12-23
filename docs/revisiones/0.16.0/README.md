# 0.16.0 · Percebe Salvaje, Fariña y El Kraken

Pruebas en local, con Chromium y WebGL 2 por software. Sin Actions. No hay medición en un iPhone o iPad reales, ni en Safari.

![Los cuatro barcos en la 0.15.0, a la izquierda, y en la 0.16.0](flota-antes-ahora.jpg)

El J/80 tiene ya la bañera rebajada, con brazolas, apoyapiés y tarima.

![Gabi, O Capitán do Carallo y Gaspar a bordo](tripulacion.jpg)

O Capitán do Carallo se comprobó en los cuatro barcos. En el Cat 16 la cámara de tripulante queda muy cerca de las dos figuras.

| Prueba | Resultado |
|---|---|
| `npm run build` | 451 pruebas, TypeScript y paquete |
| `fleet.mjs`, `rescue.mjs`, `chart-departure.mjs`, `crossing.mjs`, `voyage.mjs` | Correctas |
| `browser.mjs` en `mandos`, `islas` y `tableta` | Correctas |
| Portada antigua guardada en el navegador | Se renueva una vez, sin bucle |
