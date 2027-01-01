# Rande desde el agua

| Fotografía desde el agua, 2014 | Fotografía tras la ampliación, 2021 |
| --- | --- |
| [![Pila y ancho original de la calzada](../../pruebas/bajo-rande/fotos/rande-2014.jpg)](https://commons.wikimedia.org/?curid=41954226) | [![Tableros laterales y plano inclinado de tirantes](../../pruebas/bajo-rande/fotos/rande-cajones.jpg)](https://commons.wikimedia.org/?curid=105304001) |
| [juantiagues](https://commons.wikimedia.org/?curid=41954226) · [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/) | [HombreDHojalata](https://commons.wikimedia.org/?curid=105304001) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |

En la primera foto se distingue el entramado central desde abajo. La segunda permite comprobar cuánto se abren los cables para alcanzar las nuevas calzadas. [Créditos y alcance de cada referencia](../../ASSETS.md).

La primera fila mira hacia el apoyo sur bajo el eje de la autopista. La segunda mira arriba desde el centro del vano. En la tercera se aprecia la línea de pleamar sobre el hormigón. A la izquierda se ve la versión 0.41.0 (`3ebc3b19`), a la derecha la revisión de `codex/bajo-rande`. Ambas usan la misma cámara, el mismo tráfico y la luz de tarde de la escena en WebGPU.

![Tres vistas de Rande antes y después](antes-despues.webp)

## Qué se modeló

La [fotografía axial de MC2](https://www.mc2.es/wp-content/uploads/MC-01114_06_2017-10-25cMC2.jpg) y la [vista oblicua desde una embarcación](https://www.mc2.es/wp-content/uploads/MC-01114_03_2017-10-25cMC2.jpg) muestran las obras en octubre de 2017. Se usaron para identificar los cuatro perfiles longitudinales, sus alas y la profundidad de los diafragmas. Se omitieron grúas, andamios y plataformas provisionales. [Grupo Puentes](https://www.grupopuentes.com/proyecto/puente-de-rande/) describe la celosía entre la calzada original y las ampliaciones laterales. [Audasa](https://www.audasa.es/wp-content/uploads/MR_PONTRANDE013.jpg) permite contrastar la pila de transición con los dos cajones que continúan por el acceso. Las imágenes se consultaron el 1 de enero de 2027 y quedan en sus sitios de origen.

El modelo mantiene los 400 m entre torres que indica [MC2](https://www.mc2.es/proyecto/a-t-d-o-ampliacion-puente-de-rande/) y el eje de [la ortofoto PNOA](../../../GEODATA.md). Se conservan las cotas y curvas del simulador, incluida la transición a 347 m a cada lado del centro. La ficha de obra recoge 706 m para el tramo atirantado. En el juego la zona de celosías ocupa unos 694 m para coincidir con las pilas existentes. Son aproximaciones escénicas. El gálibo real y la batimetría quedan fuera del ensayo.

El ensayo en gris reveló que los tubos se cruzaban en un plano bajo una superficie maciza. Se sustituyeron por diagonales a dos alturas entre los cordones inferiores y la losa. En el acceso, los dos cajones comparten las esquinas de cada sección para que la curva conserve juntas cerradas. En las pilas se biselaron las aristas y se ajustaron los apoyos.

![Geometría gris desde el eje y el acceso. Original a la izquierda y revisión a la derecha](arcilla.webp)

Las vigas, cajones, celosías, perfiles de las pilas y sus materiales son originales del proyecto. Un mosaico determinista de 128 × 128 y cuatro canales, de 64 KiB antes de los mipmaps, da variación de color, escorrentía, rugosidad y relieve. La franja húmeda marca el nivel de pleamar de forma aproximada. La luz indirecta sobre la pintura depende de la claridad del cielo. Se conservan los tirantes iluminados de noche.

![Vista oblicua al atardecer y pórtico de noche](luz.webp)

## Cómo comprobarlo

Las imágenes aíslan la estructura para que se distingan los huecos y las uniones. El agua es un plano de referencia a 1 m y los ojos están 1,8 m por encima de él. Se omiten el barco, la costa, las olas y el sonido. Para la travesía interactiva hay que comprobar además las vistas de la partida.

El [guion](../../../scripts/qa/rande-estructura.mjs) fija siete encuadres de 1152 × 648, campos verticales de 32° a 52° y tráfico a los 17,25 s. La vista axial reproduce aproximadamente la perspectiva de MC2. La posición y la focal originales de la foto se desconocen. Las horas de tarde, puesta y noche son las de [los estudios de cielo](../../../src/sky-studies.ts). La hoja de contacto se compuso con FFmpeg.

Desde la raíz de la rama, con Node 24, dependencias de npm instaladas y Chromium en `CHROME_PATH` si está fuera de la ubicación por defecto, se pueden repetir las capturas.

```sh
node --experimental-strip-types --test tests/rande-detail.test.mjs
destino=$(mktemp -d)
node scripts/qa/rande-estructura.mjs "$destino" arcilla eje acceso
for api in 0 1
do
  WEBGPU=$api node scripts/qa/rande-estructura.mjs "$destino" afternoon
  WEBGPU=$api node scripts/qa/rande-estructura.mjs "$destino" sunset vano eje oblicua pilar portico canal
  WEBGPU=$api node scripts/qa/rande-estructura.mjs "$destino" night vano portico canal
done
```

Para comparar otra revisión, define `RANDE_ROOT` con la carpeta de su copia de trabajo y sus dependencias instaladas. Conserva el guion de esta rama y elige otra carpeta de destino.

## Resultados y límites

- En Chromium con SwiftShader se compararon 16 pares de JPG de WebGL 2 y WebGPU. La raíz del error cuadrático medio normalizada estuvo entre 0,0042 y 0,0184. No se detectaron errores de validación en esas tomas. Quedan pendientes Safari y la medición en hardware Apple.
- El puente original reunía 38 392 triángulos en seis mallas. La revisión tiene hasta 58 736 en nueve mallas cerca y 40 512 en ocho lejos. Las 134 celosías comparten una malla de instancias. Se retiran a 1600 m y vuelven al acercarse o usar los prismáticos. Los recuentos incluyen los vehículos y excluyen las pasadas de sombras.
- Las [pruebas](../../../tests/rande-detail.test.mjs) verifican los 48 discos, la separación de las losas por intersección de rayos, el cambio de detalle y la posición de los 50 vehículos con el reloj compartido. El barrido con el Oceanis a 95° y 275° mantiene libres 3275 posiciones por sentido en la malla de 8 m y detecta las dos bases, el resalte norte y las 63 bateas.
- En la primera revisión, el ensayo general `scripts/geo/passage.mjs` se interrumpía en la línea 95 antes de construir el puente, tanto en la base 0.41.0 como en esta revisión. Buscaba el antiguo grupo `Puerto · hull` después del cambio a `mooredFleet`. El barrido específico de Rande se ejecutó por separado. El cambio `6539f442` corrigió la búsqueda. Ya completamos las 192 salidas y la travesía hasta Rodas.
