# El canal de O Berbés

El rectángulo rojo del plano señala la plataforma anterior. El relieve situaba todo ese espacio en el agua. Los dos contornos amarillos marcan las nuevas explanadas y el azul la marquesina interior.

![Planta de referencia del frente pesquero y los astilleros](mapa.png)

Obra derivada de PNOA Máxima Actualidad y MDT del IGN y Xunta de Galicia, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), scne.es. Recorte de las teselas 4-3 y 5-3 con máscara del juego y trazado superpuesto. [Datos y atribución](../../../GEODATA.md).

## Astilleros desde el canal

El encuadre conserva posición, óptica y orientación. La explanada vuelve a la orilla. Detrás de las grúas ahora se ven los talleres y los huecos entre sus cubiertas.

![Situación anterior de la plataforma](astilleros-antes.png)
![Explanada junto a los talleres](astilleros.png)

## Lonja desde la ría

Los pisos que invadían el cantil se retiran. La dirección de las siete naves sigue el trazado oblicuo de la ortofoto.

![Antiguos tejados y edificios sobre el muelle](pesquero-antes.png)
![Cubiertas inclinadas y galería del muelle interior](pesquero.png)
![Perfil de los vanos, con O Castro al fondo](lonja.png)
![Lateral de Trasatlánticos visto desde la salida de la marina](testero.png)

## Reproducción

Coordenadas locales de Three.js en metros. Altura de cámara sobre el nivel cero. Todos los encuadres usan 776 × 318 px y proyección de perspectiva.

| Vista | Cámara X, Y, Z | Objetivo X, Y, Z | Ángulo vertical |
|---|---|---|---|
| Astilleros | −1700, 65, 655 | −1550, 12, 1160 | 24° |
| Pesquero | −656, 138, −236 | −529, 17, 773 | 27° |
| Lonja | −1150, 9, 443 | −565, 8, 755 | 14° |
| Trasatlánticos | 274 / 3,9 / 124 | 191 / 3,5 / 126 | 16° |

Comparativa técnica en CPU con las geometrías de Three.js, ortofoto, nivel de agua plano y luz de diagnóstico. Vistas anteriores en `dbc1be5`. Se omiten el oleaje, el cielo, el procesado de los materiales de nodos y los atlas de ventanas dibujados con canvas. La prueba solo permite evaluar posición, volumen y ocultaciones. Falta contrastar alturas y actividad con alzados reales y revisar el aspecto del juego en navegador.
