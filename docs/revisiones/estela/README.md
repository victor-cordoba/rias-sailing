# La cresta y la estela

Vigo, J/80 a 293° y 6,3 kn. Mira el hueco que se abre en la franja central. La captura del jugador mostraba ese mismo borde dentado desde cubierta.

| Antes | Con la malla ajustada al agua |
|---|---|
| ![La cresta corta la franja de espuma](antes.png) | ![El agua aireada sigue el relieve](ahora.png) |

Diagnóstico de geometría y transparencia en CPU con Three.js r180. Se aísla la superficie del casco, la interfaz y los reflejos. La prueba usa una cámara de popa en el segundo 13,4, el mismo nivel y la misma ola en ambas vistas. El color del agua es de diagnóstico. Las imágenes no son capturas de Safari ni de la web publicada.

## Qué se midió

- Origen local (−271, −217) m, velocidad 3,24 m/s, viento del 015°, nivel de referencia, oleaje 1. Malla de agua de 170 × 170 celdas, centrada al medio metro como en la escena. Cámara a 2,10 m con la altura del agua y la vista inclinada hacia popa.
- 55 instantes entre los segundos 9 y 20,88 con paso de 0,22 s. Se comparó la altura en los tres puntos medios y el centro de los triángulos no degenerados con alfa máxima de al menos 0,024. Antes, 4203 de 54 800 muestras bajo el agua, hasta 14,15 cm. Después, 0 de 930 416. La división en celdas cambia el número de muestras. El margen de representación es de 7 mm.
- El máximo de la estela en esa serie pasa de 394 a 6309 triángulos en el mismo lote. Queda medir el coste en dispositivos y contrastar la mirada de popa al virar, con la rejilla de la cubierta y los reflejos activos. Las gotas en vuelo siguen su propia trayectoria.
- [Prueba del corte de los triángulos](../../../tests/wake-projection.test.mjs) con agua de pendiente extrema, origen distante, los tres barcos, aceleración y reinicio.
