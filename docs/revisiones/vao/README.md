# Praia do Vao desde Coruxo

| Malla anterior | Salida «O Vao · Coruxo» |
| --- | --- |
| ![Orilla anterior](antes.png) | ![Arenal, casetas y vegetación](vao.png) |

### La entrada central

| Primera prueba | Tras revisar la ortofoto y las vistas |
| --- | --- |
| ![Demasiadas viviendas alineadas](primera.png) | ![Se conserva el paso entre dunas](pasarela.png) |

En el primer intento, una fila de casas tapaba la vegetación. Se retiró parte de la fila, se retranquearon las viviendas restantes y se dejaron huecos entre las dunas. En los claros hay accesos sobre postes y una cuerda que delimita la arena. Las construcciones y la vegetación son una recreación.

[Panorámica con el puente a la derecha](general.png) · [Vista rasante hacia el este](dunas.png) · [Móvil](movil.png) · [Tableta](tablet.png) · [Escritorio](escritorio.png)

### Marea y orientación de la playa

| Nivel del juego de 0 m | Con +1,2 m y los ojos a la misma altura sobre el agua |
| --- | --- |
| ![Mayor playa seca](baja.png) | ![El mar alcanza una zona más alta de la pendiente](alta.png) |

Imagen de diagnóstico con un plano de agua. Los dos encuadres parten de (−5360, 5041). La posición de la orilla se comprueba también con [pruebas sobre los triángulos de la playa y la espuma](../../../tests/vao.test.mjs). Para repetir el encuadre de salida, `?vista=vao` sitúa la cámara en (−5120, 4688) mirando a la abertura central a unos 556 m.

### Comparación en planta

![Borde, duna y límite del calado sobre la ortofoto](planta.png)

Norte arriba, 100 m por cuadro. La línea naranja señala el borde terrestre del juego. La amarilla sigue la anchura de playa estimada en los cortes del PNOA. El rojo indica el límite de la arena simulada con calado de 2 m y la marea en cero. La cruz es el objetivo de los prismáticos. Recorte de PNOA Máxima Actualidad, IGN y Xunta de Galicia, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Reproyección y superposición de las líneas descritas en [Geodatos](../../../GEODATA.md#praia-do-vao-en-coruxo). Sin validez para navegación real.

Se usaron las mallas y la cámara de Three.js con un búfer de profundidad por software. Cielo, luz, vegetación y materiales se simplifican y se omite la interfaz. Siguen pendientes los encuadres en navegador, el comportamiento de las olas en GPU y la comparación con fotografías tomadas desde el agua.
