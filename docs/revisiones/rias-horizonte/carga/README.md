# Cuando faltaba el barrio detrás de la lonja

En cuanto entra la dársena en los prismáticos se distinguen tres líneas. La primera la marcan los barcos, la segunda los tejados de Cangas y la tercera el monte. Al probar una interrupción breve de la red seguían ahí la lonja y el monte. Detrás del tejado se veía un hueco en el barrio.

[![La línea de embarcaciones delante de las viviendas y el monte](../../../pruebas/bajo-rande/fotos/cangas-fachadas.jpg)](https://commons.wikimedia.org/?curid=27060737)

*Cangas. Galiza-45*, Luis Miguel Bugallo Sánchez (Lmbuga), 2013, [Wikimedia Commons](https://commons.wikimedia.org/?curid=27060737), copia reducida bajo [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). La foto muestra la densidad de las viviendas desde un ángulo distinto.

## Un corte de red en los prismáticos

| Antes · `082e7e31` | Ahora · `742a37f1` |
| --- | --- |
| [![Tras el único error falta una fila de casas bajo el cielo claro](antes.jpg)](antes.jpg) | [![La misma vista en pausa recupera los dos bloques claros del centro y las casas de la izquierda](ahora.jpg)](ahora.jpg) |

El 1 de enero de 2027, en `codex/costa-vigo`, se abrió la misma vista del juego a 840 × 480 en Chromium con WebGL 2. En cada versión se hizo una visita normal y otra en la que el navegador recibió un único error HTTP 503 para `casas-4-3.bin`. El resto del contenido salió de su compilación local. Se dejó el reloj en 00:00:00, con la opción **Seguir** a la vista. No se movieron los prismáticos.

| Qué se midió | Antes | Después |
| --- | --- | --- |
| Compilación de ensayo | `0ba18a60b969` | `e815288581d4` |
| Primera visita sin fallo | 200 | 200 |
| Visita con interrupción | 503 | 503 → 200 |
| Peticiones de cada una de las otras 18 teselas | 1 | 1 |
| Diferencia media por canal en el barrio respecto a la visita normal, de 0 a 255 | 16,30 | 0,00 |

Se compararon 384 × 90 píxeles a partir de (192, 120). La captura completa tras el corte quedó idéntica, byte a byte, a la de control. El navegador por software lanzó el segundo intento a los 7,81 s del primero. El plazo mínimo cuenta desde el fallo y la consulta se hace cuando la vista vuelve a disponer de un turno. No es una medida de la velocidad de la conexión ni del rendimiento de un iPad.

La primera descarga marcaba el archivo como pedido aunque el servidor no hubiera entregado una sola casa. Ahora, si falla la red, el binario llega incompleto o hay un error transitorio, el juego tiene dos oportunidades más mientras se vea ese lugar. El primer intervalo mínimo es de 700 ms y el segundo de 2,8 s. Se respeta el tiempo que pida el servidor. Un 404 conserva su aviso. Al alejarse no se siguen preparando reintentos para esa zona. El trabajo en pausa de `7b9ae009` deja a la vista los edificios recuperados sin dar marcha al barco.

## Las 35 teselas de la travesía

El ensayo de rutas tenía otra causa. Node carece de la dirección base de una página web. Marcaba como ausentes 35 archivos correctos al intentar descargarlos con una ruta relativa. El [lector local](../../../../scripts/geo/passage-homes.mjs) de `02a9395a` abre los mismos binarios que se entregan al navegador y comprueba que el puerto los ha leído. La travesía encontró 111.234 registros y pudo dibujar 12 celdas de viviendas en Vigo y 22 en Cangas tras doce actualizaciones en cada puerto. Los recuentos se refieren a las vistas de control y a sus niveles de detalle.

```sh
npm run check
node scripts/geo/passage.mjs
node --test tests/passage-homes*.test.mjs tests/rias-horizonte-pausa.test.mjs
node scripts/qa/costa-casas.mjs /tmp/casas
```

El [control de pantalla](../../../../scripts/qa/costa-casas.mjs) usa la carpeta `dist`, Chromium y FFmpeg. Para comprobar también el defecto original, conservar el guion actual y ejecutarlo desde una copia ya compilada de `082e7e31` con `ANTES=1`. La prueba solo altera la respuesta del servidor local en esa pestaña.
