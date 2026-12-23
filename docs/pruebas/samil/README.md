# Samil desde el agua

En la rama de desarrollo elige **Samil · Praia** y abre los prismáticos en **Praia de Samil**. El enlace de prueba es `?vista=samil`. La vista apunta al puesto central, con el paseo y las copas de los pinos detrás. El rumbo inicial de 248° se aleja de la costa.

| En 0effda9 | Con el paseo y el pinar |
| --- | --- |
| ![Anterior, con la ortofoto sobre el relieve](antes.png) | ![Actual, con la misma posición, hora y escala](despues.png) |

![Puesto, escaleras, paseo y terrazas](puesto.png)

![Perfil oblicuo de la playa](oblicua.png)

Vistas a 3× para [móvil](movil.png), [tableta](tableta.png) y [escritorio](escritorio.png). La [ortofoto con retícula de 100 m](posicion.png) muestra en naranja el contacto de tierra al nivel de referencia. La distribución de pinos deja claros frente a los edificios. Las fachadas, las especies y los puestos estacionales son aproximaciones. PNOA Máxima Actualidad, IGN y Xunta de Galicia, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Recorte de la imagen de Work, reproyección a los ejes del juego y contorno añadido.

## Por qué se cortaba la espuma

En el primer pase las olas cortas cruzaban la pendiente varias veces. El agua atravesaba la cinta transparente entre vértices y dejaba trozos aislados de playa. La comparación en planta marca en rojo cada fragmento de espuma que quedaría oculto. Al suavizar las olas cortas en los últimos metros se conserva el paso de la cresta sin duplicar los vértices.

| Primer pase | Tras el ajuste | +1,2 m, siguiendo la orilla |
| --- | --- | --- |
| ![Antes, con cortes rojos](corte.png) | ![Misma ola sin cortes detectados](espuma.png) | ![Marea alta en la pendiente](marea.png) |

Sección central con viento de 270°, intensidad de oleaje 1,45 y segundo 4. El centro de la malla de agua está en (−3960, 3472). En la tercera imagen la vista se ha desplazado 21 m al este. La [prueba de regresión](../../../tests/samil.test.mjs) lee diez puntos interiores por triángulo en la zona próxima al barco a dos niveles.

Las proyecciones de la costa se obtuvieron con la cámara de Three.js y un búfer de profundidad por software en V8, con cielo y agua planos. Los diagramas de espuma usan los triángulos de mar, arena y espuma, la opacidad y la textura de la rompiente. El color de fondo solo distingue agua y arena. Pendientes la comparación con fotos desde el mar, la luz y los reflejos del navegador, los mandos táctiles y la medición en dispositivos.
