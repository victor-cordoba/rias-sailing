# Forma de trabajo para el modelado 3D

Una pieza cada vez, de la referencia al juego. La regla de fondo: lo orgánico (caras, manos, telas, roca) parte de un modelo 3D real y lo mecánico (cascos, herrajes, jarcia), de medidas. Unir formas básicas por código queda para lo que se ve lejos.

## Pasos

1. **Referencias.** Frente, perfil y tres cuartos de la misma pieza. Las fotos de personas son privadas: ni Git, ni la web, ni servicios que León no haya aprobado.
2. **Medidas.** Escribe las reales antes de modelar y guárdalas junto al guion: estatura, eslora, diámetros. Un modelo sin medidas parece bien solo y raro al lado de los demás.
3. **Modelo de partida.** Por este orden:
   - lo que ya hay en el repositorio;
   - bases libres que permitan redistribuir (CC0, MIT), con su ficha en [ASSETS](../ASSETS.md);
   - un generador 3D, para lo orgánico. Es de pago: León aprueba el precio antes de cada uso.
4. **Blender.** Limpiar, corregir la escala con las medidas, separar por materiales, aligerar y pasar el detalle fino a relieve, color, rugosidad y sombra de contacto.
5. **Juego.** Exportar ligero, con carga bajo demanda y una versión simple para lo lejano.
6. **Comparación.** Mismo encuadre antes y después, y al lado de la referencia. De perfil, de frente y de espaldas, y en cada postura o barco donde aparezca. Si algo se ve raro, se mide antes de retocar.

## Dónde está cada cosa

| Pieza | Guiones | Notas |
| --- | --- | --- |
| Personas | [`scripts/tripulacion`](../scripts/tripulacion/README.md) | Cuerpo MakeHuman, ropa simulada, cabezas generadas |
| Barcos | `scripts/blender` | Se exportan del juego, se trabajan en Blender y vuelven |
| Árboles, monte y roca | `scripts/costa` | Sin fotos ni recursos ajenos |
| Gaspar | [`scripts/gaspar`](../scripts/gaspar/README.md) | Esculpido con distancias |

Los originales pesados (GLB, `.blend`, recortes) se guardan fuera de Git, en privado. En Git entran el resultado ligero, los guiones y los pasos.

## Proporciones de una persona

Lo que se midió para corregir a la tripulación el 23-12-2026. Sirve de control para cualquier figura nueva:

- Altura de unas 7,5 cabezas, de la barbilla a la coronilla. Con más de 8, la cabeza se ve pequeña y el cuerpo enorme.
- Estaturas: Infiesta 1,80 m, Gabi 1,75 m, Grumete Patoso 1,80 m y Pirata Fracasado 1,80 m. Se fijan con `alto` en `people.py`.
- De pie, la pelvis queda recta. Sentado, rueda hacia atrás y la espalda se redondea. Al revés, el culo sale hacia fuera.
- La palma gira unos 75° a cada lado respecto al antebrazo. Más allá, la muñeca se estrangula.

## Presupuesto

Una persona ronda los 60.000 triángulos y entre 2,5 y 3,5 MB. Antes de subir esa cifra hay que medir la fluidez en un iPhone y un iPad reales, que sigue pendiente.
