<h1 align="center">O Capitán do Carallo</h1>
<p align="center"><strong>Conquista las Rías Baixas</strong></p>

![Las islas Cíes al atardecer vistas desde el interior de la ría de Vigo](docs/img/solpor.webp)

<p align="center"><em>Las Cíes desde la ría de Vigo · Fotografía de Marta.hdz</em></p>
<p align="center"><a href="#tu-primera-virada">Tu primera virada</a> · <a href="#la-travesía">La travesía</a> · <a href="#cómo-jugar">Cómo jugar</a> · <a href="#stack-tecnológico">Stack tecnológico</a></p>

[**Jugar en Safari**](https://sailing.victorcordoba.com/) · [Versión publicada](https://sailing.victorcordoba.com/version.json) · [Escuela de vela, PR #1](https://github.com/victor-cordoba/rias-sailing/pull/1) · [Auditoría y hoja de ruta](docs/AUDITORIA.md)

**La travesía que queremos recrear.** Sales de Vigo. Las Cíes están justo a proa. El viento también. ¿Alargas el bordo hacia Cabo Home o viras ya para ganar oeste?

*O Capitán do Carallo* es un juego de navegación a vela en 3D para el navegador. El reto consiste en elegir por dónde pasar, leer el viento y sacar partido a cada barco. A veces, para llegar antes a una isla, toca apuntar un buen rato en otra dirección.

**Flota en navegación libre**. En el engranaje elige **Embarcación**. Abre [J/80](https://sailing.victorcordoba.com/?barco=j80&vista=barco), [Oceanis 34.1](https://sailing.victorcordoba.com/?barco=oceanis&vista=barco) o [ILCA 7](https://sailing.victorcordoba.com/?barco=ilca&vista=barco) para ver el casco en pausa. Toca **Mandos** y después **Seguir**. La rueda gira la proa hacia el mismo lado. Con la caña la proa gira hacia la banda opuesta. La escuela y los paseos guiados usan el J/80. Selecciona **Ría · Navegación libre** en el capitán para recuperar tu barco.

**Desde el iPad**. Toca el capitán para abrir la escuela y reiniciar. El engranaje abre **Salida** con el mapa de la zona, los paseos plegados y el barco. **Viento y mar** regula el viento, la marea y el sonido opcional de la ría. Los grados verdes indican la procedencia náutica. Si lees **Del 015°**, la flecha sigue el aire que se dirige al 195°. Toca Rumbo para ver las dos direcciones. En el ILCA 7, abre **Salida**, mueve la orza y compara escora y abatimiento al través. **Imagen** reúne los primeros planos, la luz y la calidad. La tarjeta de ubicación abre la carta con el norte arriba. La proa es blanca y el sector verde corresponde a la vista. Arriba, junto a los prismáticos, el icono de cubierta te lleva a bordo y el velero completo vuelve al exterior. Usa `?vista=barco` para ver de cerca el casco y arrastra para girar la cámara. Añade `?vista=lonja` al final de la dirección del juego para abrir Cangas en pausa. Toca **Mandos** para ver la demora y la distancia a la lonja. Cierra **Prismáticos** y pulsa **Seguir** para navegar desde ahí. También puedes abrir `vigo`, `dique`, `rodeira`, `rande`, `rodas`, `cantil` y `faro`. Cada enlace usa una salida ya existente. Al abrir los prismáticos, el selector agrupa al principio las referencias que estaban a menos de una milla en ese momento. La distancia se actualiza mientras navegas.

**Instrumentos.** El primer bloque muestra la velocidad del casco en nudos y el rumbo de la proa sobre una brújula con el norte arriba. Toca **Rumbo** para ampliar la brújula. En la rosa de los vientos, cada raya corta equivale a 5°. El norte corresponde a 000°, el este a 090°, el sur a 180° y el oeste a 270°. El barco blanco señala la proa, el sector verde marca la cámara y la flecha ámbar recorre el eje del viento real desde el círculo hasta la punta. Toca la rosa para recuperar la tarjeta de ubicación.

El segundo bloque separa el viento real simulado en ámbar del aparente en azul. El aparente combina el viento con el movimiento del barco. Las dos flechas siguen la cámara, incluso en pausa. Para ver por qué banda entra el viento abre **Viento y mar**.

**Sal a navegar frente al Náutico de Vigo.** Abre **Ajustes → Salida → Zona de salida** para saltar a Cangas, el puente de Rande, Rodas, San Simón o la boca de la ría. Puedes recorrer la escena sin cambiar de zona. Toca **A bordo** y arrastra sobre el agua para mirar alrededor. **Prismáticos** amplía tres veces y muestra la demora de la cruz central. Arrastra horizontalmente para barrer el horizonte y vuelve a tocar el botón para cerrar. La otra cifra del cuadro superior es el rumbo del barco.

**Para ver la costa sin mandos**, pulsa **Pausa** y después **Paisaje** junto a los prismáticos. En pantallas estrechas se muestra solo el icono de encuadre. Puedes arrastrar la vista sin mover el barco. **Mandos** o la tecla Escape recuperan el panel y mantienen la pausa. Si no arrastras, se conserva la referencia elegida. Para probarlo frente al granito de Cíes, elige **Cantil · Oeste do Lago** y apunta los prismáticos a **Cantil do Lago** antes de ocultar el panel.

En la salida **Puente de Rande**, abre **Prismáticos → Mirada libre** para mirar a Domaio al noroeste o al pantalán al este del puente. Selecciona **Pilono norte de Rande** o **Pilono sur de Rande** para distinguir las dos torres. La orientación de la cámara es independiente de la caña. [Galería de la travesía de Vigo a Cangas](docs/revisiones/0.5.0/).

## Por Rande hasta San Simón y las Cíes

1. Abre **Ajustes → Salida → Paseos guiados** y toca **Vigo → Rande → San Simón**. Puedes enlazar este tramo al volver de Cangas o Rodas con **Continuar a San Simón**. El piloto usa viento simulado de 165° y 12 kn. Pulsa **▶▶** junto al reloj para acelerar o toca la caña para gobernar.
2. Al llegar a San Simón, deja el barco en pausa. En **Ajustes → Salida → Paseos guiados** elige **Continuar a Cíes**. Al aceptar, el viento simulado cambia de dirección. Regresas bajo el puente y pasas por Vigo antes de Rodas. Abre **Carta** para comprobar la derrota.
3. Desde la pausa de Rodas puedes seguir al faro o elegir **Volver a Vigo**. El regreso también está disponible tras volver del faro. En Vigo puedes volver a entrar en la ría. Cada enlace conserva el casco, el tiempo y la trayectoria. Pulsar **Seguir** tras una llegada final te devuelve la caña. **↻** reinicia el tramo actual.

Los paseos utilizan viento prefijado y la física del juego. La elección de ruta y el paso entre obstáculos carecen de validez náutica.

## Ida y vuelta entre los puertos

Elige **Ajustes → Salida → Paseos guiados → Vigo ⇄ Cangas**. Sales del Náutico con viento simulado de 12 kn del 032°. El piloto te deja en pausa frente a la escollera de Cangas. En **Prismáticos**, toca **Mirada libre** y selecciona **Dique de Cangas** para ver la escollera o **Morro de Cangas** para mirar al extremo oriental, junto a la bocana. Elige **Lonja de Cangas** para ver los dos pabellones, las escalas y la fachada de carga hacia el oeste. A estribor del morro puedes buscar Rodeira. La cámara sigue esa referencia mientras el barco se mueve. Arrastra sobre el paisaje para soltarla. El encuadre depende de la orografía y de la visibilidad.

Pulsa **Seguir** para regresar a Vigo con el mismo barco. Puedes tomar la caña en cualquier momento. La escala pausa la navegación frente al dique, sin amarrar. Desde Vigo prueba los prismáticos sobre el club, la Estación Marítima y A Laxe. Las referencias de observación pueden estar en tierra. No son destinos del piloto.

**Mar y velas.** El viento local simulado cambia la altura y la dirección del mar corto con retraso. Prueba a modificar **Viento y mar → Sopla hacia** durante la navegación libre. A bordo, arrastra para mirar hacia arriba y compara el embolsamiento, los refuerzos y la apertura de la parte alta de la vela al cazar y amollar. En Equilibrada y Alta, el sol y las dos velas afectan al sombreado del agua. Son aproximaciones visuales.

En **Cíes · Rodas**, elige **Prismáticos → Boyas de baño · Rodas**. Abre **Carta** para ver la fila de puntos amarillos sobre el arenal. Las boyas son elementos blandos y simulados, sin efecto de colisión. No indican el balizamiento actual de las islas.

Para reconocer las islas elige **Ajustes → Salida → Zona de salida → Boca de la ría**. Toca **Prismáticos → Mirada libre** y alterna entre **Monteagudo**, **Illa do Faro** y **San Martiño**. En **Cíes · Rodas** verás el arenal de cerca. Busca **Peirao de Rodas** y **Faro de Cíes** con los prismáticos. Cuando la loma tapa la torre aparece **Tras el relieve**. Para verla desde el oeste, cambia el punto de salida a **Atlántico · Faro de Cíes** y selecciona de nuevo el faro.

Con una referencia seleccionada, pulsa **Carta**. El rombo ámbar indica su posición y la línea de puntos marca la dirección desde el barco. Sin una marca o paseo en curso verás su demora y distancia. Cierra con **×** para volver a la misma vista. Mirar una referencia deja el piloto y tu destino intactos.

El color del agua es orientativo y carece de valor náutico.

## Paseo guiado de San Simón a Cíes

Abre **Ajustes → Salida → Paseos guiados → San Simón → Cíes**. Empiezas una partida nueva con 12 nudos del 345°. El piloto mueve la caña y la escota, pasa bajo Rande, se aproxima al Náutico de Vigo y deja el juego en pausa al alcanzar Rodas. **Seguir** te permite explorar desde ahí.

Si prefieres continuar por el Freu da Porta, en la pausa de Rodas abre **Ajustes → Salida → Paseos guiados → Continuar al faro**. El mismo barco sale entre Illa do Faro y San Martiño. Se mantienen la derrota, la velocidad, la posición y el tiempo. Con viento simulado de 12 nudos del 345°, al terminar el tramo abre **Prismáticos → Faro de Cíes** para mirar hacia la isla desde el Atlántico.

Desde la pausa del faro, abre **Ajustes → Salida → Paseos guiados → Volver a Rodas**. Al aceptar, el viento simulado rola al sur y el piloto vuelve por el Freu sin mover el casco de sitio. **Seguir** permite gobernar por tu cuenta. Para salir directamente del faro elige **Faro → Rodas**. El reinicio vuelve al origen del tramo activo.

En **Zona de salida → Nosa Señora · Cala**, mira con los prismáticos hacia **Praia de Nosa Señora** y **Peirao de Carracido**. En la carta puedes comprobar la línea de visión o marcar la cala como destino. El último tramo hasta el embarcadero exige gobierno manual.

**Puerto de Vigo.** Elige **Marina · Vigo** para mirar a los pantalanes o a la marina con los prismáticos. Prueba **Trasatlánticos · Vigo → Prismáticos → Rótulo VIGO** para observar de frente la Estación Marítima. El rumbo del velero y la dirección de la cámara son independientes.

**Marea manual.** En Rodas, pulsa **Pausa**, apunta los **Prismáticos** a **Playa de Rodas** y abre **Ajustes → Viento y mar → Marea manual**. Alterna el nivel de partida y **+1,2 m** para ver la subida del agua. En la carta, las franjas ocres siguen cerradas al paso. El nivel elegido se conserva al cambiar de salida hasta que vuelvas a elegir el inicial o recargues la página. Es una simulación sin referencia a la hora ni al cero hidrográfico.

Para ver las rompientes más cerca elige **Zona de salida → Cantil · Oeste do Lago** y usa **Prismáticos → Cantil do Lago**. Con **Lago dos Nenos · Oeste** tendrás el dique de frente.

Para hacer solo el tramo de ida elige **Rodas → Faro de Cíes**. Para observar la costa protegida del sur elige **Zona de salida → San Martiño · Praia**. El piloto sigue una ruta de juego. Sin datos de batimetría, no tiene validez náutica.

- El reloj **Tiempo a bordo** cuenta las horas, minutos y segundos de la travesía. **▶▶** acelera y **−** ralentiza entre ×1, ×8, ×32, ×64 y ×128. Se acelera el tiempo de simulación y los nudos siguen midiendo la velocidad del casco. Usa ×1 para ver el oleaje y los detalles del puente. En equipos lentos el avance puede ser menor.
- En **A bordo**, arrastra hacia abajo para mirar por encima de la proa y hacia los lados para ver los pilares. **Pausa** permite seguir moviendo la cámara.
- **Carta** dibuja el tramo pendiente a trazos y la derrota en línea continua. Puedes consultar una marca propia sin desviar el piloto.
- Pulsa **Tomar la caña**, gobierna o cambia el viento para continuar a ritmo normal. Conservas velocidad, posición y derrota. Las rutas destacadas al llegar enlazan con el tramo siguiente. El resto inicia una nueva salida. Solo sigue este itinerario del videojuego, sin validez náutica.

## El dique del Lago dos Nenos y el mar de fondo

Elige **Ajustes → Salida → Zona de salida → Lago dos Nenos · Oeste**. Pulsa **Prismáticos → Dique do Lago**. Desde el oeste se ven la escollera y la franja baja entre las dos islas. Abre **Carta → Ortofoto**. Junta dos dedos para ver el conjunto o sepáralos para ampliar alrededor del punto elegido. La carta usa la ortofoto local que ya está en memoria para la escena. Al terminar el gesto se conserva la marca. También se pueden usar los botones + y −.

Para ver las rompientes de cerca, selecciona **Cantil · Oeste do Lago → Prismáticos → Cantil do Lago**. Pulsa **Pausa** y cambia el nivel manual de 0 a +1,2 m. Sigue la base de la roca y el borde de la espuma. El cambio de nivel es una simulación para jugar y no indica profundidad disponible.

Prueba **A bordo** a ambos lados de las islas y a ritmo normal. Compara el cabeceo frente al dique con la salida **Cíes · Rodas**. El mar de fondo de poniente es simulado y las islas lo atenúan. La malla de tierra, el mar, la carta y el dique son de uso exclusivo en el juego. La lámina de agua del lago queda pendiente de una máscara intermareal contrastada.

## Ubicación y mandos

La tarjeta **Ría de Vigo** muestra el barco, la derrota y la distancia a la referencia de salida más cercana. Tócala para abrir la carta. Elige un destino de la lista o pulsa sobre el agua. Al cerrarla, la tarjeta muestra las millas que quedan y el tiempo aproximado si mantienes la velocidad de acercamiento actual. La línea recta puede cruzar tierra y obstáculos. El indicador naranja señala la dirección de las marcas situadas fuera de la tarjeta. El juego usa la posición del barco, sin pedir la ubicación del dispositivo.

- **Caña**. Desliza el mango en arco alrededor del perno. La proa gira al lado contrario de la caña. Al soltar, vuelve al centro. Para manejar la pieza tridimensional, abre **Ajustes → Imagen → Ver caña y escota en 3D**. Arrastra sobre la caña y pulsa **Ver proa** para recuperar la vista hacia delante.
- **Mayor**. Toca el cabo y arrastra hacia abajo para cazar. Desliza hacia arriba para amollar. Puedes levantar el dedo y volver a coger el cabo sin cambiar el ajuste. La mordaza mantiene lo cazado. Prueba ambas manos a la vez. En Paseo, el ajuste automático de la mayor desactiva este gesto.

## Escuela de vela

En **Ajustes → Salida** elige **Mayor automática** para que la mayor se ajuste sola o **Manual** para gobernarla manualmente. La escuela siempre usa trimado manual. El consejo de trimado y la VMG al viento se calculan con el modelo actual. Puedes cambiar la iluminación y la resolución de la imagen.

**Carta** muestra el relieve, la trayectoria, el rumbo, la posición y el viento manual. Cambia a **Ortofoto**, **Relieve** o **Simplificada**. Toca el agua para marcar un destino y ver su demora y distancia en millas. Ante una colisión o varada, **↻** vuelve a tu salida. **Ría** recupera la navegación libre desde la escuela.

El [relieve del IGN](GEODATA.md) cubre la ría. La costa es aproximada, los edificios, el puente y el velero son recreaciones. No hay sondas. Consulta el [progreso](PROGRESS.md), la [hoja de ruta](ROADMAP.md) y la [revisión visual](VISUAL_QA.md).

**A la boya** arranca con una marca naranja a 100 m, 12° a estribor. Lleva la caña a babor algo menos de un segundo y suelta. Busca una marcación próxima a 0°. Pasar a menos de 15 m completa el ejercicio. Si sigues recto, fallarás por unos seis metros.

Toca **Cambia de amura** para practicar la virada. Cada ejercicio empieza desde la misma salida. **↻** reinicia barco, reloj, puntuación, mandos, cámara y viento. Arrastra sobre el mar para girar la vista desde ambas cámaras.

## Tu primera virada

| Desde popa | A bordo |
| :--- | :--- |
| [![Vista exterior del velero con la mayor abierta a babor](docs/img/exterior.webp)](docs/img/exterior.webp) | [![Vista desde la bañera junto a la botavara y el mástil](docs/img/cubierta.webp)](docs/img/cubierta.webp) |
| Fíjate en la escora y en la banda por la que sale la botavara. | Mira hacia la proa y comprueba de qué lado entra el viento. |

*Capturas del prototipo 0.1. Toca una imagen para ampliarla.*

Selecciona **Cambia de amura**. Empiezas al **rumbo 285°**, con **12 nudos de viento del 015°**. Te entra por estribor. El desafío es conseguir que te entre por babor sin quedarte parado en mitad de la maniobra.

1. **Gana velocidad.** Deja la caña centrada seis segundos y observa cómo suben los nudos.
2. **Lleva la caña a babor.** Arrástrala hasta el extremo izquierdo o mantén pulsada la flecha ←. La proa girará a la derecha. Mantén el giro mientras el rumbo cruza el norte y pasa por 015°.
3. **Sal por la otra amura.** Suelta la caña al acercarte a 090°. Comprueba que el indicador de viento aparente ha cambiado de «Estr.» a «Bab.» y que la botavara ha cruzado.
4. **Recupera velocidad.** Prueba distintas aperturas de la mayor sin cambiar de rumbo. ¿Con cuál consigues más nudos?

Si pierdes toda la arrancada, pulsa **↻**. En el muelle puedes contar que estabas comprobando la corriente.

## La travesía

![Playa de Rodas, laguna y acantilados de las Cíes vistos desde lo alto](docs/img/rodas.webp)

*El primer destino previsto. A la izquierda, la playa de Rodas y la laguna. A la derecha, la costa abierta al Atlántico. Fotografía de Óscar (xindilo/fotosderianxo).*

**Vigo → Cíes** · Aprender a reconocer la silueta de las islas desde la bañera y buscar el rumbo hacia Rodas entre las bateas.

**Baiona → Cabo Home → Ons** · Salir al mar de fondo, notar cómo cambia el oleaje al abrigo de las islas y elegir el momento de virar.

**Ons → Sanxenxo** · Volver a entrar en la ría de Pontevedra con el sol bajo y reconocer la bocana desde el agua.

Estas rutas forman parte del [plan de desarrollo](PROYECTO.md). Falta refinar la costa, mejorar el detalle de las ortofotos, viento local, mareas fechadas y corrientes. Queremos que puedas repetir una misma travesía con la caña de un deportivo tipo J/80 o con la rueda de un crucero y descubrir por qué cada uno pide una maniobra distinta.

## Cómo jugar

Para arrancar el prototipo desde una copia del repositorio, usa Node.js 24 y npm.

```sh
npm ci
npm run check
npm run dev
```

Abre [el juego en local](http://127.0.0.1:5173). La versión actual funciona sin claves meteorológicas ni servicios externos durante la partida.

| Mando | Pantalla táctil o ratón | Teclado |
| --- | --- | --- |
| Caña | Gira la caña en arco y suelta para centrar | ← y → |
| Mayor | Arrastra el cabo hacia abajo para cazar o hacia arriba para amollar. Los grados limitan la apertura y el porcentaje estima la carga | ↑ y ↓ |
| Cámara | Alterna **A bordo** y **Exterior** | Tab y Enter sobre el botón |
| Condiciones | Abre **Ajustes → Viento y mar** para cambiar intensidad y dirección | Tab y flechas sobre cada control |

Puedes manejar caña y escota a la vez o usar los deslizadores. Para gobernar con las flechas, deja el foco fuera de los deslizadores.

<details>
<summary><strong>Probar en un iPad desde Codex Cloud</strong></summary>

Desde Safari abre la vista HTTPS de la rama que se indique en la PR o en el chat. El [procedimiento de prueba](docs/CODEX-CLOUD.md) explica cómo distinguirla de la web pública y cómo comprobar los mandos con el Mac apagado. Cuando no haya servidor disponible, revisa las capturas de **Prueba de mar** en GitHub Actions.

</details>

## Del primer bordo a la web

[**Investigación y diseño**](docs/investigacion/README.md) · [**Abrir en Codex Cloud**](docs/CODEX-CLOUD.md) · [**Verificar Hostinger**](docs/HOSTINGER.md)

Hostinger Cloud Startup ya está conectado a GitHub y sirve [sailing.victorcordoba.com](https://sailing.victorcordoba.com/). Al integrar en `main`, Hostinger ejecuta `npm run build` con Node 24 y publica `dist`. El propietario autoriza integrar avances estables tras pasar las pruebas, revisar las capturas y conservar la versión anterior. GitHub Actions valida las propuestas y contrasta el resultado publicado por HTTPS.

## Stack tecnológico

| Componente | Implementación actual |
| --- | --- |
| Aplicación | TypeScript y Vite. Interfaz HTML y CSS con controles táctiles. |
| Gráficos | Three.js con WebGPU y respaldo WebGL 2. [Escena y cámaras](src/scene.ts). |
| Navegación | [Modelo propio](src/sim.ts) a 60 pasos por segundo. Viento aparente vectorial, inercia, escora, respuesta del timón y una polar de prueba. |
| Mar | La superficie, la boya y cinco puntos del casco consultan la misma función de oleaje. |
| Controles | [Bucle de juego](src/main.ts) con simulación independiente del ritmo de dibujo. |
| Pruebas | [Node Test Runner](tests/sim.test.mjs), comprobación de tipos y compilación de producción con `npm run check`. [Pruebas de escuela](tests/mission.test.mjs) y [Chrome](scripts/browser.mjs) en Actions. |

**Próximas integraciones.** QGIS y GDAL para preparar el relieve del IGN y las ortofotos PNOA. Blender y glTF para los veleros. MeteoGalicia y Puertos del Estado para combinar modelos y observaciones. Las fuentes, el alcance y los criterios de validación están en [PROYECTO.md](PROYECTO.md).

> Simulador de entretenimiento. La costa y la física actuales son aproximaciones. Para navegar de verdad, utiliza cartas y avisos náuticos oficiales.

### Créditos

- Portada · [Islas Cíes, Galicia](https://commons.wikimedia.org/wiki/File:Islas_C%C3%ADes,_Galicia.jpg) de Marta.hdz, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- Travesía · [As Illas Cíes](https://commons.wikimedia.org/wiki/File:As_Illas_C%C3%ADes.jpg) de Óscar (xindilo/fotosderianxo), [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/).
- Ambas fotografías se han recortado, redimensionado y convertido a WebP. Cada adaptación mantiene la licencia indicada para su original. Las dos capturas proceden del propio juego.
- Motor gráfico · [Three.js](https://threejs.org/) bajo [licencia MIT](THREE-LICENSE.txt).
