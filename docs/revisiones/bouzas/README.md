

# Frente de Bouzas

Desde **Ajustes → Bouzas · Terminal**, activa los prismáticos y selecciona **Portacoches de Bouzas**. El barco de carga *Cíes* y su ocupación del atraque son ficticios. La salida mira al muelle y el velero enfila la boca de la ría.

## Antes y después desde el agua

Misma proyección desde x = −2742,8 m, z = 826,0 m, ojo a 2,47 m, aumento 3×, nivel de referencia. La salida jugable queda más lejos para poder ver el barco entero en vertical.

![Malla anterior con franja de tierra bajo el relleno](antes.png)

![Muro, defensas, vehículos y portacoches en la explanada](costado.png)

[Proa y amarre a +0,44 m](proa.png) · [Rampa de popa a +1,20 m](popa.png) · [Largo de proa a +1,20 m](amarre.png)

Vista de salida en [móvil vertical](vertical.png), [tableta](salida.png) y [escritorio](escritorio.png). La primera posición cortaba ambos extremos en el encuadre de 393 × 852 a 3×. La nueva queda a unos 905 m del centro del buque. En la segunda inspección se corrigieron el escobén bajo la chapa de proa, las normales del casco y la cara del muelle vista en escorzo.

Las imágenes son proyecciones de CPU de las geometrías Three.js con luz aproximada y plano de agua. El diagnóstico de la proyección descartaba triángulos muy largos cuando cruzaban el plano cercano. El muro se ha dividido en 47 vanos sin cambiar el contorno del muelle. Quedan por evaluar en el navegador el océano, las sombras, la oclusión y la escala desde la cámara real.

## Encaje con la costa

![Ortofoto del relleno, costa del juego anterior en naranja y cuadrícula a 128 m](huella.png)

Recorte del mosaico PNOA de IGN y Xunta de Galicia, CC BY 4.0. Origen (1168, 976), 160 × 96 píxeles del atlas. Retícula de 128 m y costa anterior en naranja. [Ajuste de la línea](../../../GEODATA.md). Las naves, luces, 182 m de eslora y pintura del buque son interpretaciones. Falta contraste fotográfico desde el canal.

- Para capturar la versión de navegador, con Vite en 5173, ejecutar `node scripts/closeups.mjs bouzas terminal` y repetir con `WEBGPU=1`.
- [Ensayos de geometría y encuadre](../../../tests/bouzas.test.mjs) y [travesía de flota](../../../scripts/geo/passage.mjs). Los tres cascos pasan en paralelo al costado a 36 m del frente y contactan en la zona central a 33 m. Son distancias de prueba del juego.
- Los extremos en tierra de las cinco líneas se mantienen a 6,22 m. El extremo del barco sube desde 9,50 a 10,70 m. La flecha del cabo se representa visualmente. Las fuerzas de amarre, la compresión de las defensas y la maniobra del portacoches quedan pendientes.
