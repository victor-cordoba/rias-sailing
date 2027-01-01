# Dos cámaras del Láser, dos obstáculos distintos

En el primer plano, Gaspar atraviesa el sitio donde iba la cámara. En el segundo, la vela cruza la línea que une el objetivo con la cara del patrón. Los dos fallos se ven en las [pruebas de la 0.45.0](../../pruebas/0.45.0/). Aquí se puede alternar entre los dos encuadres sin mover el barco.

| Gaspar cerca del costado | Un ILCA en el agua |
| --- | --- |
| [![Se asoma la aleta de Gaspar junto al casco](../../pruebas/0.45.0/gaspar.jpg)](https://commons.wikimedia.org/?curid=4627471) | [![El regatista cruza la bañera con la proa sobre una ola en Malta](../../pruebas/bajo-rande/fotos/ilca-malta.jpg)](https://commons.wikimedia.org/?curid=110032051) |

*Fotografías de [o_sarinha_o](https://commons.wikimedia.org/?curid=4627471), 2008, [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/), y de [Vishnu saravanan22](https://commons.wikimedia.org/?curid=110032051), 2020, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). La primera identifica al animal. La segunda permite situar al navegante con respecto a la vela. El salto y la navegación de las tomas siguientes son del simulador.*

## Gaspar a los 8,43 segundos

Gira la vista **Amura** hacia proa. Cuando el delfín cruza la roda, la cámara se aparta hacia barlovento y gana un poco de altura. En vertical retrocede más para conservar el espacio de caída. Se puede seguir mirando alrededor con un dedo.

| Antes | Con el nuevo apoyo |
| --- | --- |
| [![El cuerpo de Gaspar corta la cámara en horizontal](horizontal-antes.webp)](horizontal-antes.webp) | [![Se ven el puño de la vela, la proa y el delfín a estribor](horizontal-ahora.webp)](horizontal-ahora.webp) |
| [![Encuadre vertical obstruido por el animal](vertical-antes.webp)](vertical-antes.webp) | [![En vertical se ven también el patrón y el casco completo](vertical-ahora.webp)](vertical-ahora.webp) |
| [![Cámara de WebGPU obstruida](webgpu-antes.webp)](webgpu-antes.webp) | [![En WebGPU, el sol queda detrás del animal](webgpu-ahora.webp)](webgpu-ahora.webp) |

Hicimos un par de capturas a 844 × 390 y otro a 390 × 844 en WebGL 2. Repetimos el horizontal en WebGPU. En las seis, el reloj marca el paso 507, la botavara está a −33°, el rumbo es 285° y la escora es de 16,92°. Se han cotejado la posición del delfín, la luz, la marea y el estado del barco en los datos de cada pareja. La nueva [posición de cámara](../../../src/cameras.ts) sigue el salto que ya existía.

El origen de la visita es el primer paso de simulación. Por eso el instante de la toma, a 8,43 s de la visita, corresponde a 8,45 s de la partida. [Las pruebas](../../../tests/amura-salto.test.mjs) proyectan los vértices del modelo sobre la imagen y comprueban la pausa, la vuelta al encuadre habitual, la mirada libre y la opción de reducir movimiento.

## El patrón al cambiar de banda

En **Tripulante** se solía abrir la vista a 15° por el mismo lado. Ahora el lado depende del asiento. La [cámara de retrato](../../../src/retrato-amura.ts) mide la distancia al plano de la botavara y acompaña al patrón cuando agacha la cabeza para dejarla pasar. A cero grados se ve la gorra. La persona sigue agachada.

| Botavara | Antes | Ahora |
| --- | --- | --- |
| -24° | [![Retrato inicial con la botavara a -24 grados](cara-gl--24-antes.jpg)](cara-gl--24-antes.jpg) | [![Encuadre siguiendo el asiento a -24 grados](cara-gl--24-ahora.jpg)](cara-gl--24-ahora.jpg) |
| +24° | [![Retrato inicial con la botavara a 24 grados](cara-gl-24-antes.jpg)](cara-gl-24-antes.jpg) | [![Encuadre siguiendo el asiento a 24 grados](cara-gl-24-ahora.jpg)](cara-gl-24-ahora.jpg) |
| -8° | [![Retrato inicial con la botavara a -8 grados](cara-gl--8-antes.jpg)](cara-gl--8-antes.jpg) | [![Encuadre siguiendo el asiento a -8 grados](cara-gl--8-ahora.jpg)](cara-gl--8-ahora.jpg) |
| +8° | [![Retrato inicial con la botavara a 8 grados](cara-gl-8-antes.jpg)](cara-gl-8-antes.jpg) | [![Encuadre siguiendo el asiento a 8 grados](cara-gl-8-ahora.jpg)](cara-gl-8-ahora.jpg) |
| 0° | [![Retrato inicial con la botavara a 0 grados](cara-gl-0-antes.jpg)](cara-gl-0-antes.jpg) | [![Encuadre siguiendo el asiento a 0 grados](cara-gl-0-ahora.jpg)](cara-gl-0-ahora.jpg) |
| +24° en WebGPU | [![La vela cubría la cara](cara-gpu-24-antes.jpg)](cara-gpu-24-antes.jpg) | [![Se distingue la cara debajo de la visera](cara-gpu-24-ahora.jpg)](cara-gpu-24-ahora.jpg) |

[El control geométrico](../../../tests/retrato-amura.test.mjs) sigue la mayor deformada, la botavara y la contra en las dos bandas. Estas fotos corresponden a la apertura de la vista. Arrastrar la cámara a mano sigue permitiendo mirar directamente al aparejo.

## Cómo repetirlo

Las imágenes de partida corresponden a `c891fce3`. Los cambios de retrato y Amura están en `c2051579` y `8f147771`. Los ensayos gráficos se hicieron en Chromium 156 por software. Con el servidor de desarrollo de la rama en el puerto 5173, desde otra terminal y en una carpeta de capturas nueva, se pueden reproducir las tomas con estos comandos.

```sh
node --test tests/amura-salto.test.mjs tests/retrato-amura.test.mjs
for motor in 0 1
do
  BOATS=ilca WEBGPU=$motor SIZE=390x844 BOOM=-24,24,-8,8,0 node scripts/cameras.mjs crew
  WEBGPU=$motor OUT=/tmp/amura-ria SIZE=844x390 T=8.43 node scripts/qa/amura-salto.mjs
done
OUT=/tmp/amura-ria SIZE=390x844 T=8.43 node scripts/qa/amura-salto.mjs
```

[Volver al registro visual](../../VISUAL_QA.md) · [Probar el vuelco y el adrizado](https://sailing.victorcordoba.com/?modo=vuelco)
