# El tráiler

[![Gaspar salta junto a un láser con la vela de España, al atardecer y con las Cíes al fondo](portada.jpg)](https://drive.google.com/file/d/10GzYz-QpMnCOq5ZF0jwNYEtCV-ZmwTqZ/view)

**[Ver el tráiler](https://drive.google.com/file/d/10GzYz-QpMnCOq5ZF0jwNYEtCV-ZmwTqZ/view)** · 1 min 34 s · 1920 × 1080 · con la canción «Gaspar»

Todo lo que se ve está grabado dentro del propio juego, fotograma a fotograma, con una cámara libre. No hay ni un plano generado con vídeo por IA. El encargo original, copiado tal cual, está en [PROMPT.md](PROMPT.md); los guiones para repetirlo, en [scripts/trailer](../../scripts/trailer/README.md).

![Hoja de contactos con las treinta tomas en orden](hoja.jpg)

## Los dieciséis documentos del encargo, en breve

1. **Concepto.** Una ría que existe aunque nadie mire: gente que navega, se pica, se pierde y vuelve a puerto. El delfín Gaspar es el secreto que se va asomando.
2. **Tratamiento.** Fragmentos sin explicación. Primero el sitio, luego las caras, después el lío. Ninguna voz en off y ningún texto hasta el rótulo final.
3. **Dirección artística.** La del juego: costa real, luz de cada hora y barcos contrastados con fotos. Encima, una corrección de color suave, viñeta y un grano muy fino iguales para todo el vídeo.
4. **Moodboard.** La hoja de contactos de arriba hace ese papel: atardecer malva en Rande, turquesa de las Cíes, gris de tormenta, noche de luna y el naranja del rótulo.
5. **Estructura.** Intriga (ría sola y puente), descubrimiento (barcos y caras), conexión (detalles, San Martiño, los piques), expansión (Gaspar, regata, tormenta), escalada (Fariña, Vigo, las compañeras, noche y amanecer), clímax (la barca hinchable y Gaspar al timón) y rótulo.
6. **Storyboard.** La misma hoja de contactos, con dos fotogramas por toma.
7. **Lista de planos.** Abajo, numerada.
8. **Línea de tiempo.** En la misma tabla, con entrada, salida y duración.
9. **Instrucciones de cada escena.** No hay prompts de generación: cada toma es una ficha con salida, barco, tripulación, rumbo, viento, luz y cámara, en `scripts/trailer/t5.json` y los demás `.json` de esa carpeta.
10. **Movimientos de cámara.** Dron que baja hacia el barco, travelling a la altura de cubierta, cámara atada a una cabeza que la rodea despacio, cámara a bordo y cámara fija con la acción cruzando el encuadre.
11. **Luz y color.** Atardecer, mediodía, tarde, tormenta, noche, amanecer y la noche de Fariña Express, alternados para que ningún tramo se parezca al anterior.
12. **Transiciones.** Solo cortes directos, casi todos sobre el compás. Contraste de escala (dron a cara), de luz (tormenta a puesta de sol) y de tono (calma a pique). Un único fundido, al rótulo.
13. **Sonido por escena.** El sonido es el del juego, calculado para cada toma: mar, viento según su fuerza, motor en Fariña, lluvia y truenos en las tormentas, gaviotas al empezar.
14. **Música.** La canción «Gaspar» entera. Entra a los 2,7 segundos, cuando la ría ya ha sonado sola; a partir de ahí el ambiente baja casi al mínimo y solo sube un poco en las tormentas. Un corte por compás (2,724 s), con medios compases en los detalles y compases dobles en las aéreas.
15. **Continuidad.** Cada personaje lleva siempre su ropa y su barco de referencia; Gaspar no aparece hasta la mitad; el Capitán solo sale en su primer plano; Baiona queda lejos de Rande en el montaje.
16. **Producción.** Grabar cada toma por separado con `toma4.mjs`, revisarla en una hoja de contactos, montar con `monta4.py` sobre la canción y mezclar con el sonido que escribe `sonido4.mjs`. Cuatro versiones hasta la definitiva.

## Lista de planos

| N.º | Entrada | Salida | Toma | Qué se ve | Cámara y luz |
| ---: | --- | --- | --- | --- | --- |
| 1 | 0:00,0 | 0:02,7 | `apertura` | La ría sola junto a Rande, con gaviotas y sin música | A ras de agua, atardecer |
| 2 | 0:02,7 | 0:08,2 | `rande-dron` | El puente de Rande y un velero que pasa debajo | Dron, atardecer |
| 3 | 0:08,2 | 0:13,7 | `gabi-oceanis` | Gabi solo en el Oceanis | Travelling a bordo, tarde |
| 4 | 0:13,7 | 0:16,4 | `infiesta-cara` | Infiesta, muy de cerca | Rodea la cara, mediodía |
| 5 | 0:16,4 | 0:19,1 | `capitan-cara` | O Capitán do Carallo, muy de cerca | Rodea la cara, tarde |
| 6 | 0:19,1 | 0:20,5 | `detalle-proa` | La proa cortando el agua | Detalle |
| 7 | 0:20,5 | 0:21,9 | `detalle-cana` | La caña y la estela | Detalle |
| 8 | 0:21,9 | 0:24,6 | `patoso-cara` | Grumete Patoso, muy de cerca | Rodea la cara, atardecer |
| 9 | 0:24,6 | 0:30,0 | `sanmartino-dron` | San Martiño y el agua turquesa de las Cíes | Dron, mediodía |
| 10 | 0:30,0 | 0:32,8 | `peineta-infiesta` | Infiesta le dedica un gesto al otro barco | Cámara atada al barco |
| 11 | 0:32,8 | 0:35,5 | `peineta-gabi` | Gabi se lo devuelve | Cámara atada al barco |
| 12 | 0:35,5 | 0:38,2 | `gaspar-laser` | Gaspar salta junto a un láser con la vela de España, con las Cíes al fondo | A bordo, puesta de sol |
| 13 | 0:38,2 | 0:40,9 | `gaspar-timon` | Gaspar al timón del J/80 | Popa, tarde |
| 14 | 0:40,9 | 0:43,7 | `cat-virada` | El Cat 16 con uno al trapecio | Travelling, tarde |
| 15 | 0:43,7 | 0:46,4 | `regata` | Diez J/80 en regata con velas de colores | Baja desde popa, tarde |
| 16 | 0:46,4 | 0:49,1 | `tormenta-rayo` | Un rayo cae junto al barco | Fija, tormenta |
| 17 | 0:49,1 | 0:51,8 | `spi-santiago` | Spinnaker con la cruz de Santiago | Proa, puesta de sol |
| 18 | 0:51,8 | 0:57,3 | `farina-playa` | Sito Miñanco llega en la planeadora a la playa de los Land Rover | La del juego, noche |
| 19 | 0:57,3 | 1:02,7 | `vigo-dron` | Vigo y su puerto, hasta el velero que sale | Dron que baja, atardecer |
| 20 | 1:02,7 | 1:05,4 | `sobrina-cat` | Sobrina al trapecio del Cat 16 con Gabi | Travelling, mediodía |
| 21 | 1:05,4 | 1:08,2 | `pirata-cara` | Pirata Fracasado, muy de cerca | Rodea la cara, puesta de sol |
| 22 | 1:08,2 | 1:10,9 | `gabi-tormenta` | Gabi aguanta el temporal | Rodea la cara, tormenta |
| 23 | 1:10,9 | 1:13,6 | `rande-noche` | De noche junto al puente de Rande | Travelling, noche de luna |
| 24 | 1:13,6 | 1:16,3 | `amanecer-infiesta` | Infiesta sale de San Simón | Lateral, amanecer |
| 25 | 1:16,3 | 1:19,1 | `ventas-oceanis` | Ventas a la rueda en Rodas | Plano medio, mediodía |
| 26 | 1:19,1 | 1:21,8 | `bubba-j80` | Bubba a la caña, con su sombrero | Plano medio, tarde |
| 27 | 1:21,8 | 1:24,5 | `baiona-dron` | Baiona desde el aire | Dron, tarde |
| 28 | 1:24,5 | 1:27,2 | `barca` | Las tres, a la deriva en una barca hinchable, con Bubba a los remos | Desde el barco que pasa, mediodía |
| 29 | 1:27,2 | 1:30,0 | `gaspar-pirata` | Gaspar al timón del Cat 16 con Pirata Fracasado de tripulante | Rodea por barlovento, puesta de sol |
| 30 | 1:30,0 | 1:34,3 | `final` | El velero se aleja y entra el rótulo | Dron, tarde |

## Lo que es solo del tráiler

- La regata del juego tiene tres rivales con velas blancas a franjas. Los diez barcos y las velas teñidas del plano 15 los pone la grabadora.
- El gesto de los planos 10 y 11 no sale en la partida: solo lo pide la grabadora. Las tres compañeras no se pueden elegir en el selector; en el juego salen en la regata del J/80 y en la barca hinchable, desde la 0.29.0.
- Las gaviotas del principio son las del juego, subidas de volumen, y los truenos van adelantados algo más de un segundo para que caigan dentro de su plano.

## Lo que queda lejos del encargo

- Se grabó a 1920 × 1080 y 30 fotogramas por segundo, no en 4K a 24. El tráiler enlazado, en Google Drive, va a 1920 × 1080; en el repositorio queda una copia, `trailer.mp4`, a 1280 × 720 para que pese poco.
- No hay diálogos ni foley de pasos o ropa: el juego no los tiene.
- La mezcla se ajustó midiendo niveles, sin escucharla en el entorno donde se montó.
- Las tomas se grabaron con WebGL por software. No se probó ninguna con WebGPU.
