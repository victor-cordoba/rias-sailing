# La bañera del J/80 al escorar

| [Foto a bordo de un J/80](https://commons.wikimedia.org/?curid=32304389) | [Simulador frente a Cíes, WebGL 2](cubierta.jpg) |
| --- | --- |
| ![Palo, instrumento y proa frente al puente de Fehmarnsund](../../pruebas/bajo-rande/fotos/j80-cubierta.jpg) | ![Bañera, patrón a la caña y cubierta del J/80 escorado](cubierta.jpg) |

*Fehmarnsund 03*, Kresspahl, 20 de abril de 2014 · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) · [copia a escala](../../ASSETS.md). La cámara de la foto está más cerca del palo. Permite comparar la jarcia y la luz sobre el gelcoat. En la toma del juego, desde popa, se ve el fondo de la bañera con 8,94° de escora.

## Qué se corrigió

El mar continúa por debajo del casco. Una malla invisible escribe la profundidad del borde de la bañera antes de dibujar el agua. Así, las olas quedan detrás del suelo cuando este baja de la línea de flotación.

En `1b9d8415`, Three.js avisaba de la falta del atributo `normal` al compilar «Bañera · tapa del agua». [La tapa](../../../src/dry-well.ts) ahora calcula sus normales a partir de los 24 triángulos existentes. Conserva los 26 vértices, su posición y el orden de dibujo. La auxiliar hinchable usa la misma función.

Se repitió el [encuadre](../../pruebas/bajo-rande/puntos.json) con este único cambio en el juego. El JPEG de WebGL 2 fue idéntico al anterior, con SHA-256 `2e45da117df9…`. Tanto WebGL 2 como WebGPU cerraron sin avisos ni errores en Chromium con SwiftShader. Las [dos pruebas de las tapas](../../../tests/dry-well.test.mjs) fallaban antes y pasan ahora. Comprueban las normales, el orden, la escritura de profundidad y que el objeto invisible deje pasar las pulsaciones. Falta verificarlo en hardware Apple.

```sh
salida=$(mktemp -d)
node --test tests/dry-well.test.mjs tests/borda-escora.test.mjs tests/crew-reach.test.mjs
WEBGPU=0 node scripts/qa/rande-referencias.mjs "$salida/gl" j80-cubierta
WEBGPU=1 node scripts/qa/rande-referencias.mjs "$salida/gpu" j80-cubierta
```
