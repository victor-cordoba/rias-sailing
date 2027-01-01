# El agua bajo la pila de Domaio

| Desde el mar en 2014 | Desde el vano en el juego |
| --- | --- |
| [![La luz entre cada defensa y el zócalo de la pila](../../pruebas/bajo-rande/fotos/rande-2014.jpg)](https://commons.wikimedia.org/?curid=41954226) | [![Dos defensas de hormigón exentas flanquean la zapata](webgpu/bajo.jpg)](webgpu/bajo.jpg) |

*Foto de juantiagues, [Bajo el puente de Rande](https://commons.wikimedia.org/?curid=41954226), 2014, [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/). La foto es anterior a la ampliación. La vista del juego, hacia Redondela, incluye los dos tableros laterales. La comparación sirve para comprobar que se ve agua a los dos lados de la pila.*

[Las cuatro señales del vano](balizas/) · Compara el encendido y el apagado de las luces, y la altura de la escala de Domaio con la foto de 2021.

[A contraluz en Redondela](reflejo/) · Compara el vano de 2014 y el de 2018 con la cámara del juego. Sigue el reflejo del hormigón seco hasta la parte cubierta de algas.

## El mismo punto, con la misma cámara

Desde cubierta, mirando hacia Domaio, había tierra donde debía pasar la luz. El J/80 encallaba incluso sin rozar el hormigón. Al subir la cámara se distinguía un bulto que unía la pila a la defensa más cercana a San Simón.

| Antes · [79e13e51](https://github.com/victor-cordoba/rias-sailing/commit/79e13e51) | Con la corrección de [f89d5de6](https://github.com/victor-cordoba/rias-sailing/commit/f89d5de6) |
| --- | --- |
| [![A 2,42 m de altura, el resalte de tierra corta el paso](antes/canal.jpg)](antes/canal.jpg) | [![A 2,42 m se ve la costa entre el pilar y el duque de alba](webgl/canal.jpg)](webgl/canal.jpg) |
| [![Desde 7,60 m, el resalte tapa el zócalo de la pila](antes/huella.jpg)](antes/huella.jpg) | [![Desde 7,60 m se distinguen las dos piezas y el agua entre ellas](webgl/huella.jpg)](webgl/huella.jpg) |

*WebGL 2, 960 × 640, mediodía y 27 segundos de simulación. Campo vertical de 48° en la primera fila y de 39° en la segunda. Mismas cámaras con WebGPU [desde cubierta](webgpu/canal.jpg) y [a media altura](webgpu/huella.jpg).*

## Cuatro vuelos sobre el mismo hueco

| Antes del puente · 1956–57 | Antes de la ampliación · 2014 |
| --- | --- |
| [![Perfil de la costa de Domaio sin el puente](vuelos/domaio-1956.jpg)](vuelos/domaio-1956.jpg) | [![Al este de la calzada se distingue agua entre la pila y su defensa](vuelos/domaio-2014.jpg)](vuelos/domaio-2014.jpg) |
| **Durante las obras · 2017** | **Con los carriles laterales · julio de 2023** |
| [![Estructura transversal que llega a la defensa](vuelos/domaio-2017.jpg)](vuelos/domaio-2017.jpg) | [![La sombra del tablero oscurece el agua al este de la pila](vuelos/domaio.jpg)](vuelos/domaio.jpg) |

*Vuelo Americano Serie B, Army Map Service de EE. UU., ortoimagen del IGN. PNOA 2014 y 2017, cartografía cedida por © Instituto de Estudos do Territorio. Xunta de Galicia. PNOA 2023, © Instituto Geográfico Nacional y Xunta de Galicia. Vuelos del IGN bajo [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [SCNE](https://www.scne.es/). [Procedencia, coordenadas y píxeles de control](fuentes.md). Ver también [las cuatro defensas en un solo vuelo](vuelos/eje.jpg) y [la pila de Redondela](vuelos/redondela.jpg).*

La elevación coincide con la obra. El MDT de 5 m tiene aquí un máximo de 8 m. El vuelo de 2017 muestra además una estructura provisional. Queda por determinar qué parte del puente produjo ese retorno. Se conservan el fichero original y sus alturas. Al cargar el terreno, [una máscara local](../../../src/rande-relieve.ts) comprueba el perfil de 23 vértices de la malla de 8 m y tres de la de 32 m. Si cambian las cotas o se unen a la orilla, se conserva la superficie tal como llega.

## Qué detiene todavía al barco

El [ensayo de contacto](../../../tests/rande-relieve.test.mjs) recorre 3.525 posiciones por barco y por rumbo, cada 2,5 m. A 095° y 275° desaparecen 63 encallamientos por pasada con el J/80 y 65 con el Oceanis. Al abrir el barrido hasta la defensa noroeste, la proa o la popa del Oceanis aún la tocan en dos posiciones de ida y una de vuelta. Los 3.275 puntos del vano central permanecen libres para los dos barcos en ambos sentidos.

**Es una comprobación de la escena del juego.** El paso real, las sondas y los resguardos del puente quedan fuera de la simulación.

## Hormigón a escala

| Arcilla de Blender · testigo de 1,75 m | Simulador en WebGL 2 |
| --- | --- |
| [![Hombro de la defensa visto desde arriba](arcilla/esquina.jpg)](arcilla/esquina.jpg) | [![Chaflanes y franja de marea](webgl/esquina.jpg)](webgl/esquina.jpg) |
| [![Persona de referencia sobre la coronación](arcilla/coronacion.jpg)](arcilla/coronacion.jpg) | [![Acabado de la losa y primera peana simplificada](webgl/coronacion.jpg)](webgl/coronacion.jpg) |
| [![Arcilla desde el eje del vano](arcilla/bajo.jpg)](arcilla/bajo.jpg) | [![La luz entre la pila y sus defensas desde la misma cámara](webgl/bajo.jpg)](webgl/bajo.jpg) |

La sección publicada por [Florencio del Pozo en 1978](fuentes.md#relieve-fechas-y-límites) y la planta de los vuelos dan la escala. El juego usa un canto de 8,1 m sobre tubos de 7 m de diámetro. La altura sobre el mar se estima en 4,1 m con la marea de referencia. El ancho entre caras es de 11,2 m hacia Vigo y de 13 m hacia San Simón. Los cuatro contornos de colisión se generan con las mismas secciones que el [modelo](../../../src/rande-cimentacion.ts).

[![Las defensas de Domaio de través en el juego](webgpu/traves.jpg)](webgpu/traves.jpg)

*La misma [vista en WebGL 2](webgl/traves.jpg). En WebGPU se ven de cerca [la esquina](webgpu/esquina.jpg) y [la coronación](webgpu/coronacion.jpg). En este corte aún faltan la textura del frente, los reflejos de las defensas y la forma de las cuatro señales de la [Autoridad Portuaria de Vigo](https://www.apvigo.es/es/paginas/balizamiento).*

## Por dónde se sube a la defensa

| Domaio en mayo de 2021 | Primera inspección en Blender |
| --- | --- |
| [![Los pasamanos sobre el borde de la defensa](balizas/fotos/escala-hombredhojalata.png)](https://commons.wikimedia.org/?curid=105304001) | [![La escala sube por la cara trasera y salva el borde de la tapa](balizas/arcilla/marca-escala.jpg)](balizas/arcilla/marca-escala.jpg) |

*Recorte de HombreDHojalata, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).*

Al volver a la foto se distinguieron los dos montantes de la escala nordeste. En el [estudio de los cuatro postes](balizas/fuentes.md) se ve por qué las señales se desplazan en direcciones distintas. A bordo hay que buscar dos luces rojas en Domaio y dos verdes en Redondela.

## Repetir la comparación

Las [seis cámaras](../../../scripts/qa/rande-cimentacion.mjs) comparten coordenadas entre Blender y el juego. Usar la revisión de cada columna para repetirla.

```sh
node scripts/qa/rande-cimentacion-arcilla.mjs /tmp/defensas.json
blender --background --factory-startup --python scripts/blender/rande-cargadero.py -- /tmp/defensas.json /tmp/defensas esquina coronacion bajo
node --test tests/rande-cimentacion.test.mjs tests/rande-relieve.test.mjs
for motor in 0 1
do
  CIMIENTOS=1 SIZE=960x640 WEBGPU=$motor ASENTAR=16 PINTADAS=4 node scripts/qa/rande-referencias.mjs /tmp/defensas-$motor huella canal traves esquina bajo coronacion
done
```

Los dos motores se probaron en Chromium por software. Los tiempos de dibujo dependen del equipo.
