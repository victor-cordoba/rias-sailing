# Mirar hacia la rueda del Oceanis 34.1

Rama `codex/bajo-rande`. Comparativa de `a08e4a28` con `4d2e43b1`, antes de la siguiente revisión de los dedos.

## El contacto que buscamos

[![Agarre de la rueda con ropa de agua](../../pruebas/bajo-rande/fotos/patron-rueda.jpg)](https://commons.wikimedia.org/?curid=105000140)

*[Gegenan bei Schietwetter](https://commons.wikimedia.org/?curid=105000140)*, de Sadarama, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Skagerrak, 7 de mayo de 2021. El velero de la foto está sin identificar. Sirve para ver cómo continúa la manga desde el hombro hasta el puño al sujetar el aro. La distribución de las dos ruedas se contrastó con las vistas [de popa](https://www.beneteau.com/sites/default/files/oceanis341-ext3.jpg) y [desde arriba](https://www.beneteau.com/sites/default/files/oceanis341-ext1.jpg) de [Bénéteau](https://www.beneteau.com/oceanis/oceanis-341).

## El corte de la chaqueta

A 97 m del puente de Rande, rumbo 095°, de tarde, con 12 nudos de viento y unos 8,7° de escora. A los 27 s del reloj de escena, bajar la mirada dejaba ver las piernas a través del pecho. Al mirar por una banda aparecía un corte en el hombro. La vista desde dentro descartaba demasiada tela al retirar la cabeza y los ojos quedaban detrás de ese borde.

| En arcilla, antes a la izquierda y ahora a la derecha |
| --- |
| ![Capitán, Gabi y Nemo al inclinarse hasta el límite de la cámara](arcilla.webp) |

La arcilla aísla la ropa de la consola. Vuelve a verse la parte alta de la manga y la tela que acompaña al cuello. Los ojos se adelantan progresivamente sobre el pecho al inclinar la mirada, con más recorrido para cubrir el formato vertical. La cámara conserva el plano cercano a 7 cm. El cuerpo entero sigue haciendo sombra y al pasar a una cámara exterior se recupera su malla completa.

| Juego con WebGL 2, antes a la izquierda y ahora a la derecha |
| --- |
| ![Mirada abajo, por estribor y por babor, con los dos puestos de gobierno](bajar-la-vista.webp) |

De arriba abajo, inclinación adicional de −32° en estribor, giro de 66° al bajar del todo la mirada y giro de −56° con la amura contraria en la rueda de babor. Ojos a 1,61 m y campo vertical de 98°. El volante, la bitácora y la ropa pertenecen a la escena 3D.

## Resultados y límite del ensayo

El ensayo de geometría proyecta el borde recortado tras aplicar las matrices de los huesos. Recorre seis tripulantes, ambas ruedas, alturas de 1,51, 1,61 y 1,76 m, relaciones de aspecto de 0,462, 4/3 y 16/9, seis giros y cuatro inclinaciones. Cada proyección marca un riesgo, incluso si otro triángulo tapa el borde.

| Casos de los 2.592 ensayados | Antes | Ahora |
| --- | ---: | ---: |
| Algún punto del corte en el 92,5 % superior de la pantalla | 714 | 0 |
| Corte proyectado solo en el 7,5 % inferior | 190 | 3 |
| Algún punto del corte en horizontal, incluida la franja inferior | 572 | 0 |

Los tres casos residuales son del Capitán en vertical. En las tres capturas de control la chaqueta continúa hasta el borde. Se añade una mirada abajo con la estatura mínima.

![WebGPU, 390 × 844. Estribor y babor a 1,61 m, giro a babor con 1,76 m y vista abajo a 1,51 m](vertical.webp)

Se inspeccionaron 15 vistas a 1120 × 630 en cada motor, con la carga de los seis personajes, popa, cenit y los cambios de Cine. En seguimiento se vio al patrón desde fuera con plano cercano a 12 cm. Al volver a sus ojos, la pieza de primera persona y el recorte a 7 cm se recuperaron. La raíz del error cuadrático medio normalizado de cada par de JPEG estuvo entre 0,0037 y 0,0136. El cambio recupera de 135 a 561 triángulos de la prenda activa sin crear malla ni material adicional. En la vista abajo del Capitán hubo 124 llamadas de dibujo y 73 texturas antes y después en WebGL 2. Pruebas con Chromium y SwiftShader en Cloud. Quedan por comprobar el uso táctil y el rendimiento en dispositivos Apple.

## Repetir

Con las dependencias y Chromium de las pruebas del proyecto, desde la raíz de la rama. `OJOS_ROOT` permite apuntar a otro árbol de la misma versión del juego para comparar, conservando el guion actual.

```sh
salida=$(mktemp -d)
node --experimental-strip-types --test tests/bajo-rande-ojos-ropa.test.mjs
ARCILLA=1 node scripts/qa/rande-ojos.mjs "$salida/arcilla"
tomas="abajo frente lateral escora capitan gabi infiesta patoso pirata nemo popa arriba cine vuelo vuelta"
node scripts/qa/rande-ojos.mjs "$salida/gl" $tomas
WEBGPU=1 node scripts/qa/rande-ojos.mjs "$salida/gpu" $tomas
WEBGPU=1 SIZE=390x844 OJOS=1.61 node scripts/qa/rande-ojos.mjs "$salida/medio" frente frenteBabor
WEBGPU=1 SIZE=390x844 OJOS=1.76 node scripts/qa/rande-ojos.mjs "$salida/alto" escora
WEBGPU=1 SIZE=390x844 OJOS=1.51 node scripts/qa/rande-ojos.mjs "$salida/bajo" abajo
```
