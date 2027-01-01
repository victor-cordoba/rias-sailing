# Del volante de El Kraken a la cara inferior de Rande

[Probar la salida](https://sailing.victorcordoba.com/?experiencia=rande) · [Cómo se gobierna](../../../JUGAR.md#bajo-rande-desde-la-rueda) · [Cangas, Monteferro y Baiona](../costa/)

La partida empieza a 77 metros del puente. Deja unos segundos el timón al centro para que la mirada suba hacia la calzada. Mueve la rueda o arrastra el cielo si prefieres llevar tú la mirada. El tiempo que tardas en pasar depende del viento que llegue al barco.

| Desde la rueda, camino de San Simón | En pausa, desde Amura mirando a popa |
| --- | --- |
| [![Oceanis al atardecer en la partida pública, con el patrón a estribor](salida.jpg)](salida.jpg) | [![Estela del Oceanis mirando hacia Vigo y el sol bajo sobre el agua](amura.jpg)](amura.jpg) |

## Qué buscar al levantar la vista

| Bajo la calzada central en 2005 | Las calzadas laterales ya instaladas en 2021 |
| --- | --- |
| [![La celosía bajo la calzada y los dos fustes de una pila](rande-inferior.jpg)](https://commons.wikimedia.org/?curid=456497) | [![Los cajones blancos de la ampliación, uno a cada lado de la carretera antigua](../../bajo-rande/fotos/rande-cajones.jpg)](https://commons.wikimedia.org/?curid=105304001) |

*Fotos reales de [Txo](https://commons.wikimedia.org/?curid=456497), dominio público, y de [HombreDHojalata](https://commons.wikimedia.org/?curid=105304001), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). La primera se tomó antes de la ampliación. La celosía de acero continúa entre los dos cajones nuevos. Los encuadres y la luz son distintos.*

[![El puente de frente desde el agua con la orilla de San Simón al fondo, en el simulador](rande.jpg)](rande.jpg)

La [vista de Rande](https://sailing.victorcordoba.com/?vista=rande) abre otro encuadre. Desde el J/80 se distinguen los dos pilonos y las líneas de los tirantes. [Comprobación en WebGPU](entrega.json) en el dominio público.

## Comprobación del dominio

El 1 de enero de 2027 se publicó [`128f3a8d`](https://github.com/victor-cordoba/rias-sailing/commit/128f3a8d8f69c1041bc26d44a97d76c47542451e). A las 20:11 UTC, [el verificador de recursos](../../../../scripts/qa/entrega-web.mjs) cotejó por HTTPS 49 rutas contra la compilación local y leyó la versión antes y después. Las 51 respuestas sumaron 9.757.479 bytes. La huella fue `5b067e8f97d6` en ambas lecturas.

En [la prueba táctil](../../../../scripts/qa/rande-juego.mjs) se abrió la salida con el Oceanis, se pausó, se pasó a Amura y se reanudó la marcha. Luego se abrió la misma dirección con `&barco=lancha`. Se comprobó que A Voadora seguía disponible, que respondía el selector de velocidad y que se podía dejar la palanca en punto muerto.

[![A Voadora en la 0.45.0 todavía con sus tres límites a la vista](lancha.jpg)](lancha.jpg)

Esta es la lancha de la **0.45.0**. El [volante centrado y el limitador sobre la palanca](https://github.com/victor-cordoba/rias-sailing/tree/codex/voadora-patron/docs/revisiones/voadora-patron/) se prueban por separado. Las capturas con botones se tomaron en Chromium 156 con WebGL 2 por software a 844 × 390. Queda por comprobar Safari en un equipo real.
