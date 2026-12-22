

# Illas de San Simón desde la ensenada

En Ajustes, elige **Illas de San Simón**. La proa sale hacia la ensenada. La cámara mira a las islas. Con los prismáticos puedes pasar del puente al lazareto y a San Antón. **San Simón** sigue siendo la salida de agua abierta cerca de Rande.

**Comparación geométrica** desde el oeste, 320 m al puente, a nivel de referencia. Las imágenes proyectan las instancias Three.js y el relieve de la rama en CPU. Se aproximan los materiales y la iluminación y el agua se representa con un plano. Faltan el océano del juego, el cielo, el barco y los mandos. Las resoluciones son tamaños de imagen. Queda pendiente la prueba en navegador y en los dispositivos del jugador.

Antes, el paso desaparecía en una única ladera.

![Vista de las islas antes del cambio](antes.png)

Después, San Antón a la izquierda, el puente y el lazareto a la derecha.

![Dos orillas con arbolado, tres arcadas y pabellones](islas.png)

[Vertical, 393 × 852](movil.png) · [Horizontal, 1194 × 834](tableta.png) · [A 100 m, 1440 × 900](arcos.png) · [Desde el este a +1,20 m](este.png) · [Acceso al lazareto a +1,20 m](muelle.png)

## Qué se ha contrastado

En la [ortofoto 7-1](../../../public/geodata/7-1.webp) se aprecian las dos masas de arbolado y los claros. Puntos de trabajo en píxeles del derivado, medidos desde la esquina noroeste.

| Punto | Columna | Fila | x, z del juego en metros |
| --- | ---: | ---: | --- |
| San Antón | 357 | 864 | 8084, −7296 |
| Paso | 368 | 884 | 8128, −7216 |
| Pabellón de San Simón | 370 | 932 | 8136, −7024 |

Se ha usado la ortofoto PNOA de IGN y Xunta, CC BY 4.0, y el relieve que ya distribuye el juego. [Fuentes, transformación y límites](../../../GEODATA.md). Ni los contornos de los pabellones ni las dimensiones de las arcadas se han levantado sobre el terreno. La vista inicial dejaba el desembarco sin unión con el edificio y el suelo demasiado despejado. Se añadieron la escalinata, matorral bajo y copas de distinto porte. Queda por cotejar desde el mar la altura de las cornisas, el trazado del muelle y las proporciones del puente.

## Cómo repetirlo

- Abrir `?vista=san-simon`, `?vista=lazareto` y `?vista=san-anton` en la compilación de la rama. Para captar los tres encuadres con Vite en 5173, ejecutar `node scripts/closeups.mjs san-simon lazareto san-anton` y repetir con `WEBGPU=1`.
- Probar las tres alturas 0, 0,44 y 1,20 m. Debe verse agua bajo las tres bóvedas. **Paso cerrado para los tres veleros**. La altura del puente y el calado disponible son desconocidos. La carta debe rechazar tanto el puente como el muelle, incluso antes de aproximarse.
- Acercar la carta a las islas. Distinguir los nombres de ambas y conservar el destino libre de la ensenada. Volver al Náutico. Repetir el viaje y comprobar que no se añaden objetos en cada visita.
- [Pruebas geométricas](../../../tests/simon.test.mjs) y [recorrido de flota](../../../scripts/geo/passage.mjs).
