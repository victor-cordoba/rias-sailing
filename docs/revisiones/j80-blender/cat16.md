# Cat 16 en comparación con el Hobie 16

El cambio más visible está en el patín que sale del agua. En la [vista anterior del juego](../cat16/estacion.png) tres filetes recorrían el costado de proa a popa. En las fotografías de la [galería de Hobie](https://www.hobie.com/sail/hobie-16/) la proa blanca deja leer el arrufo y el color se concentra en la aleta. En el Cat 16 las bandas nuevas toman los colores de la vela y siguen la curvatura de cada patín. Ambos cascos quedan sin nombre, números ni logotipos.

## Qué se tomó de cada vista

| Fotografía de referencia | Detalle observado y decisión |
| --- | --- |
| [En la playa, patín de estribor](https://media.hobie.com/digital_asset_profiles/digital_assets/H16_beach_DSC_0750_jpg_1600x1600__generated.jpg) | El canto de la cubierta sobresale de la carena y proyecta una sombra muy estrecha. Se separaron el brillo del labio, su retorno en sombra y el antideslizante de la zona superior. |
| [Escora vista desde popa](https://media.hobie.com/digital_asset_profiles/digital_assets/H16_action_DSC_0579_jpg_1600x1600__generated.jpg) | Los cuatro apoyos blancos se ensanchan al llegar a cubierta. Se modelaron bases elípticas, pilares oscuros, cinta de agarre en los largueros y dos mejillas con bulón en cada cabeza de timón. |
| [Vista por proa](https://media.hobie.com/digital_asset_profiles/digital_assets/H16_action_DSC_0728_jpg_1600x1600__generated.jpg) | La unión de los cables del estay a cada proa es pequeña frente al volumen del patín. Se añadieron pletinas y terminales manteniendo los anclajes. Los pasadores del tensor de cada obenque siguen el eje del cable. |
| [Al través en Tórtola](https://media.hobie.com/digital_asset_profiles/H16-action-racing-Tortola-Newsome-5162-full_jpg_1600x1600__generated.jpg) y [varado en Caimán](https://media.hobie.com/digital_asset_profiles/H16_action_cayman_beach_4137_full_jpg_1600x1600__generated.jpg) | El aparejo y la plataforma oscuros contrastan con el casco claro. El trampolín lleva una trama grafito, deformada junto a la lazada central. El cabo sube desde los ollados y vuelve a bajar al siguiente. |

Las fotos se consultaron como referencia visual. Se conservan fuera de la distribución. Los colores, la trama y la geometría se generan en [cat-hulls.ts](../../../src/cat-hulls.ts) y [cat16.ts](../../../src/cat16.ts).

## Modelos 3D y licencias

- **Hobie 16 de CogniPilot.** El [GLB](https://github.com/CogniPilot/ocean_web/blob/main/viewer/assets/hobie-hulls.glb) incluye los patines y el bastidor. Su [prueba dimensional](https://github.com/CogniPilot/ocean_web/blob/main/scripts/check-hobie-shell.mjs) comprueba la manga de 2,41 m. El [paquete de simulación](https://github.com/CogniPilot/rumoca/blob/main/content/entities/Systems/Sailboat/Hobie16/package.mo) trata las velas aparte. El [aviso del proyecto](https://github.com/CogniPilot/ocean_web/blob/main/NOTICE) declara Apache 2.0 para su geometría original. Es la referencia digital de clase más cercana de las revisadas. Sustituir solo los patines obligaría a reajustar las secciones que usa el juego para la flotación.
- **[HC16 Rando de jdb666](https://github.com/jdb666/cao_hc16).** Ensamblaje CadQuery con exportación STEP de una transformación con dos mástiles y motor. Las [medidas](https://github.com/jdb666/cao_hc16/blob/main/cotes.yaml) del ejemplar dan 5,05 m de eslora y 2 m entre ejes de patines. No se acreditó permiso de redistribución del CAD.
- **[Hobie Cat de jboynton](https://sketchfab.com/3d-models/hobie-cat-193a57aa767a475f8d12e7dd25592a50).** La [ficha de Sketchfab](https://api.sketchfab.com/v3/models/193a57aa767a475f8d12e7dd25592a50) indica 2.873 triángulos y [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). El autor identifica la familia Hobie Cat sin especificar la clase 16. En la miniatura se aprecia una representación simplificada sobre una base de agua.

No se encontró entre estas fuentes un modelo completo de serie con clase y licencia verificadas. Se conserva la malla original y se ha evitado importar activos de terceros.

## Comprobación

Las pruebas de [acabado](../../../tests/cat-finish.test.mjs) contrastan las dos carenas con las secciones de [cat-lines.ts](../../../src/cat-lines.ts), comprueban dónde se aplica el antideslizante y verifican el apoyo del tejido. En cinco posiciones de caña comprueban la unión de ambos brazos a la barra, el eje de giro y el extremo inferior de cada pala. Las [pruebas de navegación](../../../tests/cat16.test.mjs) cubren además los dos trapecios, la flotación, la espuma y el contacto con el fondo.

El [primer plano de cubierta](cubiertas.jpg) muestra la costura central y las cinchas. En la trama de 5,2 mm se recorta el hueco entre hilos mediante una máscara. Las versiones reducidas de la textura cierran los huecos que caen por debajo de un píxel. Para comparar en el juego, abrir `?barco=cat16&trapecio=doble` y mirar desde la aleta del patín alto en ambas amuras.
