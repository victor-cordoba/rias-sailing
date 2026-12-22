# Módulos de la sesión anterior

Este paquete conserva 20 ficheros de trabajo en cinco parches de código fuente, fuera del juego que se sirve. Cada parche incluye pruebas. Se guardan para el relevo sin meter en el build integraciones a medias. **No están activados.** Se reconstruyeron los pares de contenido en memoria para comprobar su integridad. Falta aplicar con Git, conectar y validar en el nuevo entorno. Los cambios de la costa, La Pinta, la fortaleza, las salidas y la insignia 02 ya van en el árbol de desarrollo.

Desde la raíz del mismo commit de relevo, revisar `git status` y ejecutar `git apply --stat docs/relevo/*.patch` y `git apply --check docs/relevo/*.patch`. En una copia de trabajo limpia, aplica por bloque con `git apply docs/relevo/01-carta.patch` y el de regata en la misma iteración. Si un archivo ya está integrado, comprueba primero los SHA y conserva la versión más reciente. Tras cada integración, retira el parche correspondiente del árbol, dejando su historial en Git. Los parches no cambian permisos ni workflows.

## 01 y 02 · Carta y regata

- Conectar el cuarto argumento opcional de installChart a un objeto `{check,move}`. check devuelve un motivo de rechazo o una cadena vacía. move confirma el traslado, cierra actividad anterior sólo al aceptar, conserva casco y preferencias y abre navegación libre. Revalidar con findContact sobre la pose nueva, marea y tráfico de ese momento. Añadir «Elegir en carta» en Ajustes y llamar a `.openTravel()`. No borrar marcas al cancelar. Comprobar botones de capas, Escape, teclado, gestos y barra de leyenda. Retirar los dos estilos de #chart-mode. En scripts/browser.mjs usar chart-layers y chart-layer-chart, chart-layer-relief, chart-layer-aerial o chart-layer-simple en vez de selectOption. El parche deja el sexto argumento race en la llamada a locate.
- En location.ts importa drawRegattaMap de regatta-map y el tipo Regatta. Acepta race?:Regatta tras selected:string en el actualizador. Mueve el cálculo de night justo tras departure(). Si hay regata, ejecuta `card.setAttribute('aria-label',drawRegattaMap(ctx,race,boat,night,height))` y vuelve. Oculta con CSS el ::before y los span de body.racing #game-chart #location. Mantén el gesto de apertura de carta.
- En main.ts usa raceWind(s.time) para actualizar c en sync y en cada paso de regata antes de coach y step, igual para jugador y rivales. Sustituye race?.tick() por race?.tick(s) después del paso. La salida cuenta con diez segundos de viento de 14 kn del 015°. Evitar que los deslizadores vuelvan a sobrescribirlo. Empezar la regata en manual con su propio estado. Aún hay que implementar medallas, compás de objetivo, confeti y botón integrado de reinicio. Sigue en el plan V20–V22.
- Ensayos aislados de IA en V8 con radios ajustados al pasar A y salidas rápidas hacia B. El agente comprobó 12 recorridos de 420 segundos sin solapes y conservó el segundo puesto en el recorrido guiado. Repetir con la versión integrada.

## 03 · Timoneles

En skipper.ts exporta `const crewFrames={turn,at,link,hinge,mix,plus}` después de hinge. Lee race-crew.ts y llama a raceCrew(display,teams) en rivals.ts una vez. Su actualización espera índice, matriz de la pose, estado y caña por rival. En el barco del jugador, playerCrew(boat) sólo debe mostrar al segundo tripulante en regata exterior de J/80. Para el tráfico a vela, trafficCrew(boat,stripe) devuelve el actualizador de tiempo, ángulo de vela y balance en radianes y muestreador opcional de trayectoria. Verificar trasluchada, pierna, manos, caña y cambio de costado.

## 04 · Entrada de agua y espuma

En scene.ts, después de scene.add(boat), crear green=makeGreenWater(boat), llamar a green.seal(balanced) y construir la estela con makeWake(scene,water,false,green.seal). Sellar también el material de cine cuando se cree. Junto al actualizador de estela invocar green.update(s,cx,cz,surfaceY,!magnified). Comprobar compilación de nodos TSL en ambos renderizadores. Probar los tres cascos y ocultación de la superficie que antes cruzaba la bañera. Este módulo no implementa la inmovilización por varada, que sigue en V24.

## 05 · Fariña Express

Conservar landingParty y sus materiales de express-craft.ts. Reexportar expressCraft y patrolCraft de express-power.ts y deckCrane de express-freighter.ts. En express-view.ts sustituir el paisaje anterior por expressRia(sea), dibujarlo con draw(s.distance,cam) tras rescue.draw y disponerlo al cerrar. Evaluar niebla .00235. Evitar cargar los dos paisajes. Actualizar la prueba de express-town y su importación. En express-sea.ts usar riaBank(±1,-z).x y .lit para las luces de las orillas. Revisar la secuencia de carga en el carguero y las alturas desde ambos vehículos. Aún faltan bateas como obstáculos físicos compartidos con el mapa, la persecución ajustada y pulir la descarga. Mantener la ría inventada y el sonido original.

No ejecutar GitHub Actions por parche. Terminar las comprobaciones de todo el lote antes de actualizar la PR. Consulta [el encargo completo](../RELEVO.md) y [el plan](../PLAN-DE-ACCION.md).
