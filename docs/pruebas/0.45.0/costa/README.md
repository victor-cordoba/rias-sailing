# Tres siluetas desde el agua

El [recorrido en WebGPU](../../../../scripts/qa/rande-entrega.mjs) prueba 15 situaciones en la compilación de la 0.45.0. En estas tres paradas buscamos las formas de la costa que se distinguen desde el barco. Las tomas reales se hicieron desde otras posiciones, con distinta luz y focal. Sirven para comparar las formas generales.

| Lugar | Fotografía | Simulador a 844 × 390 |
| --- | --- | --- |
| [Cangas](https://sailing.victorcordoba.com/?vista=paseo-cangas) | [![Fachadas y embarcaciones amarradas bajo la ladera](../../bajo-rande/fotos/cangas-fachadas.jpg)](https://commons.wikimedia.org/?curid=27060737) | [![Fila de fachadas desde el agua, con el arbolado detrás](paseo-cangas.jpg)](paseo-cangas.jpg) |
| [Monteferro](https://sailing.victorcordoba.com/?vista=monteferro) | [![La curva de la ladera y el extremo rocoso](../../bajo-rande/fotos/monteferro.jpg)](https://commons.wikimedia.org/?curid=170672364) | [![La variación de altura de las copas suaviza el perfil del monte](monteferro.jpg)](monteferro.jpg) |
| [Monterreal](https://sailing.victorcordoba.com/?vista=baiona) | [![Recinto de Monterreal en el extremo de la playa](../../bajo-rande/fotos/monterreal.jpg)](https://commons.wikimedia.org/?curid=54907094) | [![Muro, rocas y volumen blanco del parador en Baiona](baiona.jpg)](baiona.jpg) |

**Cangas.** El perfil desciende hasta el agua y la fila de fachadas deja ver la ladera. Los huecos entre barcos, las cubiertas y la variedad de ventanas siguen siendo más ricos en la foto.

**Monteferro.** Las copas sobresalen del relieve y la franja de roca acompaña la orilla. Para ajustar la altura del bosque hace falta repetir la posición de la cámara real desde Baiona.

**Monterreal.** En la vista cercana del simulador se lee el tramo de muralla bajo el parador. La foto panorámica permite situarlo en la península. La variación de tono de la piedra es todavía discreta.

## Referencias

- [*Cangas. Galiza-45*](https://commons.wikimedia.org/?curid=27060737), Luis Miguel Bugallo Sánchez (Lmbuga), 2013. [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).
- [*Castle of Monterreal, Baiona 14*](https://commons.wikimedia.org/?curid=170672364), Joseolgon, 2025. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- [*Panoramica Castillo de Baiona*](https://commons.wikimedia.org/?curid=54907094), joselomba, 2012. [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).

[Créditos y tratamientos](../../../ASSETS.md) · [Otras tres vistas en dos versiones](../../galeria/0.44.0/).

## Cómo se comprobaron los planos

Compilación de [4a89f978](https://github.com/victor-cordoba/rias-sailing/tree/4a89f978), huella `5b067e8f97d6`. El ensayo se hizo sobre el `dist` idéntico de la rama de estabilidad. Chromium 156 y WebGPU por software. El [registro de las 15 paradas](entrega.json) incluye embarcación, luz, salida, tamaño, objetivo y errores. Se guardó directamente el lienzo 3D de cada parada y se revisó además su contenido. El ensayo no mide el rendimiento en un iPad.

Tras compilar, con `npm run preview` activo en otra terminal, se puede ejecutar toda la serie con `node scripts/qa/rande-entrega.mjs` o solo estas tres vistas.

```sh
OUT=/tmp/costa-045 SIZE=844x390 node scripts/qa/rande-entrega.mjs paseo-cangas monteferro baiona
```
