# Cómo se describe una toma

Cada entrada de [tomas.json](tomas.json) es una foto de la [galería](README.md). El nombre de la entrada es el nombre del archivo. [fotos.mjs](../../scripts/galeria/fotos.mjs) coloca el barco, lo deja navegar hasta que coge su escora y dispara desde una cámara libre.

| Clave | Qué es |
| --- | --- |
| `grupo`, `pie` | Apartado de la galería y texto bajo la foto |
| `salida` | Nombre de una salida del juego, tal como aparece en `src/navigation.ts` |
| `x`, `z` | Posición en metros, si no vale la de la salida (X este, Z sur) |
| `barco` | `j80`, `oceanis`, `ilca` o `cat16` |
| `patron` | `capitan`, `gabi`, `infiesta`, `patoso`, `pirata`, `nemo` o `gaspar` |
| `rumbo` | Rumbo del barco, en grados |
| `twa` | Ángulo del viento respecto a la proa. Positivo: entra por estribor y la tripulación va a estribor |
| `viento` | Nudos de viento, 12 si no se dice |
| `luz` | `dawn`, `noon`, `afternoon`, `sunset`, `night`, `mist`, `fog` o `storm`. Con `storm`, `estado.time` elige el segundo del reloj: hay rayos buenos en 41,9 y 61,3 |
| `vela` | Vela del pañol: `leon`, `percebe`, `solpor`, `regata`, `galicia` o `clasica` |
| `spi` | Spinnaker izado, por su diseño: `sol`, `santiago`, `pinta`, `polbo`, `marejada` o `verbena` |
| `trapecio` | En el Cat 16: `deck`, `one` o `both` |
| `gaspar` | Visita de Gaspar. `salto` son los segundos que lleva de visita: a los 8,65 salta por encima del barco |
| `orcas` | Visita de las orcas. `salto` son los segundos que llevan de visita: la hembra salta hacia el 15 y la cría hacia el 25. Con `bravas`, van por la popa a por el timón y golpean en los segundos 9, 12, 16, 19 y 23. `lado`: 1 o −1 |
| `hinchable` | Las tres amigas a la deriva en la auxiliar. `proa` y `lado` son metros desde el barco, `rumbo` el de la barca y `salto` los segundos que llevan remando. La cámara gira alrededor de la barca, salvo con `camara: false` |
| `regata` | Dibuja la línea de salida, las boyas y los rivales |
| `fondeado` | El barco está parado |
| `amarre` | Amarrado con el Oceanis en un amarre de la lección de atraque, con sus cabos: `vigo:port`, `vigo:stern`, `baiona:port`, `baiona:starboard`, `baiona:stern`. No lleva `salida`, `barco` ni `rumbo`, y `az` se da en grados absolutos |
| `estado` | Valores que se fuerzan en el estado del barco justo antes de la foto |
| `az` | Hacia dónde mira la cámara, en grados. Igual que `rumbo`: desde popa. `rumbo` + 90: desde babor |
| `dist`, `alto` | Distancia de la cámara al barco y altura sobre el agua, en metros |
| `mira` | Altura a la que apunta la cámara |
| `lado`, `proa` | Desplazan el punto al que apunta, a un lado o hacia proa |
| `fov` | Campo de visión, en grados |
| `pendiente` | Aviso que sale en la galería sobre esa foto |
| `pausa` | La toma se salta cuando se hacen todas |

Para que se vea a la tripulación, la cámara va a barlovento: con `twa` positivo, `az` cerca de `rumbo` − 90. Para lucir un spinnaker, a sotavento.

En el Cat 16 el segundo tripulante lo pone el juego: O Capitán do Carallo, o Gabi si el patrón es el capitán.

## Comprobar la costa antes del disparo

La posición del [Lagares](../pruebas/0.47.0/lagares.md) es un buen ejemplo. El agua atraviesa por debajo de la malla de tierra. Si una cámara queda dentro de la orilla, aún se ven el mar y el barco, pero una sombrilla puede parecer suspendida en el aire. [El guion](../../scripts/galeria/fotos.mjs) comprueba si el relieve detiene el casco, mide la cota del terreno bajo el ojo y descarta el disparo si la cámara queda fuera de la zona conocida o bajo la arena.

Para la entrada de Fariña Express se espera a que el juego abra el telón. Durante el disparo se ocultan las bandas de texto y el selector para guardar la planeadora. El resto de las tomas conserva todos los controles. Cada una se puede repetir desde la raíz con Vite en el puerto 5191.

```sh
node scripts/galeria/fotos.mjs lagares
node scripts/galeria/juego.mjs farina-entrada
```
