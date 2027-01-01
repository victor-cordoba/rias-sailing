# La base de las casas de Redondela

[![Las casas de Chapela al pie del monte con Rande al fondo](../../pruebas/bajo-rande/fotos/rande-chapela.jpg)](https://commons.wikimedia.org/?curid=156108808)

*Fotografía de [Bene Riobó](https://commons.wikimedia.org/?curid=156108808), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Chapela en 2024. Sirve para distinguir la sombra que sujeta cada volumen al suelo en una ladera próxima. La captura se concentra en el barrio que se ve desde el vano.*

En la [vista bajo el puente](https://www.audasa.es/wp-content/uploads/MR_PONTRANDE005-e1587739418706.jpg) de Miguel Riopa se distinguen franjas oscuras bajo las paredes claras. Desde el agua, esas pequeñas zonas de sombra ayudan a percibir dónde termina un muro y empieza la pendiente. En el simulador, la [prueba de apoyo](../../../tests/rande-tejados.test.mjs) confirma que los muros llegan al suelo. Al pie de cada casa le faltaba el oscurecimiento que produce la pared al tapar parte del cielo.

| [Antes · con el arbolado](../rande-arbolado/ahora.jpg) | [Ahora · suelo y enlucido](ahora.jpg) |
| --- | --- |
| ![Casas claras sobre el terreno](../rande-arbolado/ahora.jpg) | ![Sombra al pie de los muros y luz en los aleros](ahora.jpg) |

Para aislar el cambio en las fachadas, comparar [la pasada intermedia con sombra solo en el suelo](suelo.jpg) y [la vista final](ahora.jpg). En el grupo del centro, a la izquierda de la vivienda alargada, se aprecia la transición de la cal al zócalo. Todavía se distingue la cuña de granito en las pendientes más pronunciadas.

## Cómo se calcula

El [recorte de Rande](../../../src/terrain.ts) conserva sus 95 081 vértices. Cada uno recibe una distancia a la pared más próxima, medida en planta y limitada a 8 m hacia fuera. Tras descartar las parcelas ya ocupadas por construcciones del puerto, se toma la planta girada de cada una de las 205 viviendas del [barrio](../../../src/rande-arbolado.ts). Al interpolar la distancia se obtiene una transición suave. La [oclusión](../../../src/rande-contacto.ts) llega hasta el 50 % al pie de la fachada y se anula a los 5,8 m. Representa la menor luz ambiente junto al muro. La sombra que proyecta el sol tendría que seguir además su acimut y su altura.

El efecto sobre el suelo solo se activa en el recorte de 8 m de la tesela gallega 6-2. Se atenúa con la distancia al ojo entre 1450 y 2500 m, antes del cambio de detalle de las casas. El atributo ocupa 380 324 bytes y se actualiza cuando cambia la lista de viviendas de una de las dos celdas del barrio. En la vista de control hay 1208 vértices a menos de 5,8 m de los muros. Se conservan la malla física, las texturas, las peticiones y la carta.

Al revisar el terreno con sombra aún destacaba la parte baja de los muros blancos. Al montar [las fachadas](../../../src/homes.ts) se atenúa el tono de la cal hacia la base. El cálculo tiene en cuenta el color original, la altura hasta el alero y la parte enterrada en cada esquina. El granito y la chapa conservan su acabado. Se usa el atributo de color que las casas ya tenían. El cambio afecta al RGB de 1640 vértices. La prueba que monta de una vez los edificios de la tesela completa da 79 180 vértices, 37 444 triángulos y 3 616 528 bytes de atributos e índices tanto antes como después de ajustar la cal.

## Reproducir

La [prueba](../../../tests/rande-contacto.test.mjs) invierte el orden de llegada de casas y terreno, retira una casa y gira una planta de control. Se comprueban 13 puntos de cada uno de los 820 muros del barrio sobre los triángulos del relieve. Las 10 660 muestras quedan dentro de la zona de sombra. La malla de 8 m suaviza las esquinas, por lo que las distancias interpoladas difieren de las que se medirían directamente en planta. Se comparan las alturas, los índices de dibujo, la geometría y las etiquetas de material antes y después.

Las tres capturas del 1 de enero de 2027 proceden de Chromium con WebGL 2 por software. Usan la misma base aislada que la [revisión del arbolado](../rande-arbolado/), con las copas de `dadf0839`. Las diferencias entre el primer JPEG y el último se limitan a las filas 191–496, contando desde cero. La cumbre, las bateas y el agua quedan iguales. La prueba usa el teleobjetivo del juego para observar la ladera contigua al puente. La foto enlazada mira a lo largo del tablero y sirve como referencia de contraste.

Al repetir la vista final en WebGPU por software se distinguen las mismas sombras. La raíz del error cuadrático medio entre ambos JPEG es de 2,1 niveles sobre 255. En WebGL 2, las dos últimas pasadas dibujan 578 873 triángulos en 55 llamadas cada una. En WebGPU, la vista con arbolado y las dos posteriores dibujan 752 135 en 87 llamadas. La carga asíncrona de celdas puede alterar el recuento. Estas pruebas no miden la fluidez en Safari.

Con Vite en el puerto 5197 y `CHROME_PATH` apuntando a Chromium, repetir [la vista](../rande-tejados/vistas.json) en carpetas distintas.

```sh
node --test tests/rande-contacto.test.mjs tests/rande-tejados.test.mjs
RIA_DEV_PORT=5197 MAPA=rias SIZE=1120x630 CALIDAD=2 PINTADAS=10 \
  node scripts/mapas/vistas.mjs docs/revisiones/rande-tejados/vistas.json \
  tmp/rande-contacto redondela
```

La ortofoto y el vuelo de alturas se interpretan en [casas.py](../../../scripts/costa/relieve/casas.py). Cartografía cedida por © Instituto de Estudos do Territorio. Xunta de Galicia. [Fuentes y límites](../../../GEODATA.md).
