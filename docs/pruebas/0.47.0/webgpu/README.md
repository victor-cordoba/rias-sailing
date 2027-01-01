# De la lonja de Cangas a la muralla de Baiona

En el puerto de Cangas, el edificio largo de la lonja divide la hilera de casas del muelle. En Baiona, la muralla de Monterreal dibuja el saliente por encima de las rocas. Para revisar estos perfiles vale la pena mirar la línea que separa las casas de las copas de los árboles, y la que separa la costa del agua.

| Fotografía | Desde el agua en WebGPU |
| --- | --- |
| [![Casas de Cangas iluminadas bajo el perfil del Morrazo](../../bajo-rande/fotos/cangas-panorama.jpg)](https://commons.wikimedia.org/?curid=9896127) | [![El paseo de Cangas y la ladera sobre el muelle en el simulador](paseo-cangas.jpg)](paseo-cangas.jpg) |
| [![Muralla, arenal, pinar y puerto de Baiona](../../bajo-rande/fotos/monterreal.jpg)](https://commons.wikimedia.org/?curid=54907094) | [![La fortaleza de Monterreal a la altura del agua en el juego](baiona.jpg)](baiona.jpg) |

*Fotos reales de [Iago Pillado, 2008](https://commons.wikimedia.org/?curid=9896127), [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), y [joselomba, 2012](https://commons.wikimedia.org/?curid=54907094), [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). Los puntos de vista y las luces son distintos. La foto de Cangas abarca más monte y costa. En la de Baiona se ve la playa desde dentro de la bahía.*

## Dos luces distintas sobre el mismo puente

| [Rande por la tarde](https://sailing.victorcordoba.com/?vista=rande) | Rande de noche |
| --- | --- |
| [![Los tirantes por delante de la ladera bajo el sol de la tarde](rande.jpg)](rande.jpg) | [![La calzada a contraluz y la estela del reflejo en el mar](noche.jpg)](noche.jpg) |

Compara el hueco bajo la calzada y el brillo del agua. En la toma nocturna cambian la iluminación y la exposición. La posición de la cámara es la misma. [Rande desde Domaio, fotografía real y observación con prismáticos](../#entre-las-dos-orillas).

## Quince comprobaciones en la compilación local

[![Hoja de contacto de las quince entradas. De izquierda a derecha, regata, vuelco y Gaspar, dos luces de Rande y Cangas, dique, paseo y San Simón, San Antón, lazareto y Vigo, Rodas, Monteferro y Baiona](escenas.jpg)](escenas.jpg)

Se usó Chromium 156 por software con una ventana táctil de 844 × 390. Las imágenes proceden del lienzo 3D a la resolución de la partida, 844 × 390 o 717 × 331. El primer plano de Fariña Express permite ver al piloto tras el parabrisas. El ensayo comprueba que el piloto elegido es Gaspar. Las quince entradas acabaron sin errores de carga, de consola ni de sombreado. La hoja reúne fotogramas independientes.

[Lecturas de cada toma](entrega.json) · [Guion de la prueba](../../../../scripts/qa/rande-entrega.mjs) · [Cómo se hizo](../../../COMO-SE-HIZO.md#0470--el-hueco-entre-la-pila-y-el-agua)

Para repetirlo, compila la 0.47.0 con `npm run check`, sirve `dist` con `npm run preview` y ejecuta `node scripts/qa/rande-entrega.mjs`. Comprueba el motor que figura en cada toma. El resultado sirve para detectar imágenes rotas. La fluidez en un dispositivo Apple se mide por separado.
