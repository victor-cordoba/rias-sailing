# A Fontaíña desde Toralla

En la partida, elegir **A Fontaíña** o abrir `?vista=coruxo&barco=cat16` en pausa. Para salir al doble trapecio, cierra los prismáticos, pulsa reproducir y utiliza **Probar al través** con agua libre. El encuadre de contraste mira desde el lado de Toralla hacia O Vao y las laderas de Coruxo. El punto de la foto se ha estimado.

![Vista desde Toralla](desde-toralla.png)

## Material de contraste

- [O Vao desde la isla](https://github.com/LidiaaGP/GaliciaTour/blob/e06089fbeb2dcf339535e455d3c508ba5a549809/app/src/main/res/drawable/playa_o_vao.jpg), [vista hacia el norte](https://github.com/kchris099/travel/blob/c5ccadcba94ac27ac4b65959bb57f7447e1fd8db/europe/spain/images/vigo_10.jpg) y [perspectiva desde Samil](https://github.com/kchris099/travel/blob/c5ccadcba94ac27ac4b65959bb57f7447e1fd8db/europe/spain/images/vigo_9.jpg).
- [Frente de Samil](https://github.com/elbenxo/casas-vigo/blob/86ed69d08438457329605ecc3ceeeaeac6ab907c/web/public/images/vigo/samil.jpg). Las fotografías se han utilizado para comparar, sin incluirlas en el juego.
- [Recorte de la ortofoto](ortofoto.png) · PNOA IGN y Xunta de Galicia, CC BY 4.0. Procedencia y tratamiento en [GEODATA.md](../../../GEODATA.md).

## Cómo se corrigió la forma de la costa

Cámara de referencia en metros locales `[-5902, 4.28, 4796]`, orientación hacia `[-5232, 7.28, 5202]`, campo vertical de 51°, zoom 1,21 y lienzo de 633 × 427. El relieve previo formaba una cuña que llegaba a la fila 420 antes de cortarse. Con los controles del borde, la orilla ocupa aproximadamente las filas 326 a 359 frente a 321 a 365 en la foto. El apoyo del puente queda cerca de la columna 545 frente a 547. La masa de edificios blanca de la izquierda aún necesita ajuste. Estas diferencias son lecturas en imagen, sin precisión topográfica.

| Encuadre | Anterior | Primer ajuste | Revisión |
| --- | --- | --- | --- |
| Desde Toralla | [Costa](anterior.png) | [Perfil](primera.png) | [Orilla](desde-toralla.png) |
| Ladera | [Terreno](modelo-base.png) | [Vegetación](primera-ladera.png) | [Tableta](tableta.png) |

## Otros encuadres revisados

[Vertical](movil.png) · [Escritorio](escritorio.png) · [Rocas](cantil.png) · [Playa](playa.png) · [Espuma](espuma.png) · [Marea a +1,2 m](pleamar.png) · [Samil](samil.png) · [Puente](ponte.png)

Son proyecciones de la escena 3D con el ráster de diagnóstico de [project.mjs](../../../scripts/qa/project.mjs). Permiten evaluar proporciones, cotas y huecos. Luz, cielo y superficie del agua se aproximan. Faltan capturas del juego en navegador, comparación en Safari y más trabajo de arena, arbolado, rocas y reflejos. La pendiente bajo el agua se simula. Sin validez para navegar.
