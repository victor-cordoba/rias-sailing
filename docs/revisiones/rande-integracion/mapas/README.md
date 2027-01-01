# De las Cíes a las Medes y Sa Caleta

Al cambiar de mapa se carga otro mar. La partida de las Rías ha de seguir en su sitio cuando vuelvas a Galicia. Probamos el recorrido entero dos veces en una misma pestaña, una por motor gráfico.

[El recorrido completo por los siete mapas](siete/) amplía la prueba hasta Vilassar de Mar con las fotos de cada lugar al lado de las salidas públicas de la 0.46.

## Tres pistas para reconocer la costa

| Cíes · Vigo | Medes · L’Estartit | Sa Caleta · Ibiza |
| --- | --- | --- |
| [![Las Cíes detrás de la dársena del puerto de Vigo](../../../pruebas/bajo-rande/fotos/cies-desde-vigo.jpg)](https://commons.wikimedia.org/?curid=49121432) | [![Perfil de las Medes y playa de L’Estartit desde la Roca Maura](../../../localizaciones/img/creus/estartit-foto.jpg)](https://commons.wikimedia.org/wiki/File:L%27Estartit_and_Medes_islands.jpg) | [![Varaderos al pie del pinar alrededor de la cala](sa-caleta-real.jpg)](https://commons.wikimedia.org/?curid=19766169) |
| El paso estrecho entre las islas | La pared de roca de la Meda Gran | Los tejados bajos y los varaderos al agua |

Las fotografías sitúan cada salida. La altura y la dirección de la cámara cambian respecto al barco. En Sa Caleta falta todavía detalle en los maderos de las rampas y en los huecos de las casetas.

- [Porto de Vigo e illas Cíes](https://commons.wikimedia.org/?curid=49121432), Iago Casabiell González, 2012. [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). [Ficha del archivo](../../../ASSETS.md).
- [L’Estartit and Medes islands](https://commons.wikimedia.org/wiki/File:L%27Estartit_and_Medes_islands.jpg), Alan Mattingly. [CC0](https://creativecommons.org/publicdomain/zero/1.0/). Recorte y reducción de [Localizaciones](../../../localizaciones/cap-de-creus.md).
- [The Cove of Sa Caleta](https://commons.wikimedia.org/?curid=19766169), stavros1, 28 de mayo de 2012. [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Copia de Wikimedia Commons a 960 × 720, sin recorte.

## El viaje en el simulador

| Ante las Cíes | Illes Medes | Sa Caleta | De vuelta en las Cíes |
| --- | --- | --- | --- |
| [![Salida de Galicia con los mandos táctiles](gl-rias.jpg)](gl-rias.jpg) | [![Roca de las Medes en WebGL](gl-creus.jpg)](gl-creus.jpg) | [![El barco y los varaderos en WebGL](gl-eivissa.jpg)](gl-eivissa.jpg) | [![Regreso sin perder la partida de las Rías](gl-vuelta.jpg)](gl-vuelta.jpg) |
| [![Sol entre las islas en WebGPU](gpu-rias.jpg)](gpu-rias.jpg) | [![Medes en WebGPU](gpu-creus.jpg)](gpu-creus.jpg) | [![Casetas y pinar en WebGPU](gpu-eivissa.jpg)](gpu-eivissa.jpg) | [![Las Cíes de nuevo en WebGPU](gpu-vuelta.jpg)](gpu-vuelta.jpg) |

La primera fila es el juego compilado de la 0.45.0, huella `2b7753399b98`, en WebGL 2. La segunda es el lienzo 3D de la prueba previa en `codex/costa-vigo`, WebGPU. En esta última se lee el fotograma antes de presentarlo para evitar que el compositor de Chromium oculte la capa 3D. Los controles se accionan también en esa prueba. Ambas se hicieron el 1 de enero de 2027 con Chromium 156 por software a 390 × 844.

La [prueba de partida](../../../../scripts/qa/rande-mapas.mjs) usa los controles de la portada y el menú de navegación. Al entrar en Cataluña lee la partida de las Rías. Compara el contenido íntegro del guardado al cargar Ibiza y al regresar, antes de volver a arrancar el reloj en Galicia. Verifica el mapa elegido, el guardado local de cada región y el motor gráfico. Las ocho vistas tienen imagen y las dos vueltas conservaron la partida. La [prueba de ortofotos](../ortofotos/) comprueba además el color enviado a la tarjeta al reutilizar una textura.

Con `npm run preview` en el puerto 4173, ejecuta desde la raíz del repositorio.

```sh
WEBGPU=0 OUT=/tmp/ruta-gl node scripts/qa/rande-mapas.mjs
WEBGPU=1 OUT=/tmp/ruta-gpu node scripts/qa/rande-mapas.mjs
```

El guion guarda las cuatro capturas y `travesia.json`. Para juzgar fluidez y respuesta al tacto queda repetir el recorrido en Safari sobre el dispositivo.
