# Cangas y detalle del agua

[Primera revisión de la PR #21](https://github.com/victor-cordoba/rias-sailing/actions/runs/50949403408) sobre `b6307d7`. Imágenes reducidas del puerto y la travesía en WebGL 2. Comparar con [0.7.1](../0.7.1/README.md).

## Dique de Cangas

En la escala de Cangas a 340° se ve la piedra hasta el agua. El selector de referencia ya no oculta la base. Hacia 031° aparece el morro con la costa de fondo. La base de piedra es más cercana a [la fotografía](https://commons.wikimedia.org/?curid=19257617), pero los bloques aún resultan regulares. Faltan detalle de la lonja, cotas medidas y mejor integración de la orilla occidental.

![Escollera, escala en Cangas](dique.jpg)
![Morro oriental](morro.jpg)

## Detección del patrón de repetición

Estas imágenes muestran **la primera prueba**, antes de corregir la textura. En Vigo se aprecian filas regulares a media distancia. En Rodas se repiten los brillos a los dos lados del casco. El periodo de esta prueba era de 27 m al este y 33 m al sur. Se sustituyó la muestra directa por una combinación precalculada de pendientes a tres escalas sobre 93 × 79 m con menos contraste. [La prueba](../../../tests/cangas.test.mjs) comprueba que la correlación absoluta a los dos desplazamientos iniciales y a los 14 m del mapa de normales queda por debajo de 0,1. La textura sigue siendo periódica. No predice olas reales.

![Antes del ajuste, regreso a Vigo](prueba-vigo.jpg)
![Antes del ajuste, Rodas](prueba-rodas.jpg)

## Segunda revisión de la PR #21

[Resultados en 8d0b842](https://github.com/victor-cordoba/rias-sailing/actions/runs/50951701318). 97 pruebas en Node y 6 en Python. Verificadas 981 secciones y el paso exterior. Las filas se atenúan en Vigo y Rodas, con algo de regularidad en las ondas largas. Se mantienen la sombra y el reflejo suave de los paños. La lonja aún tiene paredes casi lisas y una franja gris al fondo.

![Regreso a Vigo](vigo.jpg)
![Rodas al volver del faro](rodas.jpg)
![Vista hacia Rande](rande.jpg)
![Lonja antes de la revisión](lonja.jpg)
