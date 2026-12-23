# Cuaderno de insignias · O Capitán do Carallo

Los números corresponden a las dos láminas. El propietario eligió la **02 · A toda vela**. La insignia en la rama de desarrollo se redibujó con la proyección del relieve del juego desde la playa de Samil. Se conservaron todos los bocetos.

[![Vela blanca ante las Cíes](02-velero-cies.png)](02-velero-cies.svg)

[Vector editable](02-velero-cies.svg) · [PNG transparente](02-velero-cies.png) · [Pruebas de silueta y maquetas de inicio](pruebas/)

## El horizonte de Samil

El perfil de la [insignia](../../public/insignia-cies.svg), el [icono cuadrado](02-icono-cuadrado.svg) y los [foques](../revisiones/j80-blender/foque.jpg) procede de una misma proyección desde la playa. La [comparación](../revisiones/j80-blender/insignia.png) muestra la propuesta anterior desde el Náutico, la nueva y el icono de inicio.

El observador está doce metros playa adentro, en las coordenadas locales X −3955,48 y Z 3670. El arco abarca de 256,61° a 291,57°. El [generador](../../scripts/geo/samil-horizon.mjs) proyecta la malla de 8 m en un plano vertical. Muestrea la altura aparente máxima en 321 columnas, suaviza por separado cada margen del Freu da Porta y eleva el dibujo 1,8 veces para el botón de 44 px. El punto más alto queda por debajo del 5 % del ancho. La depresión de Rodas separa las lomas de O Faro y Monteagudo. Se conserva el relieve original del simulador.

Comparación visual con [Islas Cíes](https://commons.wikimedia.org/wiki/File:Islas_C%C3%ADes_(66848381).jpg), [Las Cíes tras las rocas](https://commons.wikimedia.org/wiki/File:Vigo-Samil._Las_C%C3%ADes_tras_las_rocas_(6879703029).jpg) y [Anochece en Samil](https://commons.wikimedia.org/wiki/File:Anochece_en_Samil_-_panoramio_-_nito.jpg). Las fotografías son referencias externas. IGN y Xunta de Galicia, CC BY 4.0. [Fuentes del relieve](../../public/FUENTES.txt).

Para regenerar los vectores, los PNG de 180, 192, 512 y 640 px y el contorno del foque, instala Inkscape y ejecuta desde la raíz con Node 24.

```sh
node scripts/geo/samil-horizon.mjs
node --test tests/sail-art.test.mjs
```

El rótulo marca el primer verso en redonda marfil y el segundo en cursiva ámbar. Las maquetas de orientación son ensayos de composición con los contornos del rótulo y una aproximación a la tipografía secundaria. Falta cotejo en navegador.

| Familia | Primera pareja | Segunda pareja |
| --- | --- | --- |
| Ocaso en las Cíes | 01 · Ronsel / 02 · A toda vela | 07 · O faro / 08 · Través |
| El capitán | 03 · O aceno / 04 · Mar de fondo | 09 · Bigotes / 10 · Nordés |
| Nemo de Julio Verne | 05 · Ollo de boi / 06 · Polbo | 11 · Dakkar / 12 · Nautilus |

## Bocetos

![Lámina 01 a 06](bocetos/01-06.png)

![Lámina 07 a 12](bocetos/07-12.png)

Bocetos generados para este proyecto con asistencia de IA. Nemo se inspira en el personaje literario de Julio Verne y el príncipe Dakkar. La opción 06 mezcla barba y tentáculos. Son propuestas gráficas independientes de las adaptaciones cinematográficas.

## Historial de la marca

| [Primer capitán](historial/01-capitan.svg) | [Capitán con gafas anterior](historial/02-capitan-activo.svg) | [Señales de Vigo](historial/02-vigo-banderas.svg) |
| --- | --- | --- |
| <img src="historial/01-capitan.svg" width="120" alt="Capitán con guiño"> | <img src="historial/02-capitan-activo.svg" width="120" alt="Capitán con gafas y cabo"> | <img src="historial/02-vigo-banderas.svg" width="210" alt="Vigo en banderas y morse"> |
| [160e4d4](https://github.com/victor-cordoba/rias-sailing/commit/160e4d41686f9f8a19cfd945a00ae5835535afc5) | [70cf4cc](https://github.com/victor-cordoba/rias-sailing/commit/70cf4cc1fa804f5c3d027ad770c9647edaabd199) | [70cf4cc](https://github.com/victor-cordoba/rias-sailing/commit/70cf4cc1fa804f5c3d027ad770c9647edaabd199) |

Los SVG del historial reutilizan exactamente los archivos de los dos cambios del emblema guardados en Git. La carpeta está fuera de `public/` para mantener ligero el inicio de la partida. Conservar las alternativas descartadas al incorporar nuevas opciones.
