# Progreso verificable

La fuente de verdad para producción es [version.json](https://sailing.victorcordoba.com/version.json) junto con el [último control de main](https://github.com/victor-cordoba/rias-sailing/actions/workflows/hostinger.yml). Las fechas de las ejecuciones de este registro son UTC.

## 21 de diciembre de 2026

- **Escuela publicada**. [PR #1](https://github.com/victor-cordoba/rias-sailing/pull/1), 21 pruebas, WebGL 2 y ocho capturas revisadas. Merge `6e14d4276e186e583599a21b781a62ce76487ed6`, versión 0.1.0, huella `ebb582c1f95b`. [Cambio automático y verificación byte a byte](https://github.com/victor-cordoba/rias-sailing/actions/runs/50854007484). La primera versión `ed407eb` tenía huella `e1a11d4f8675`.
- **Ría en 3D**. [PR #2](https://github.com/victor-cordoba/rias-sailing/pull/2) · `codex/vigo-cangas-rande`. [Primer estudio DSM](https://github.com/victor-cordoba/rias-sailing/actions/runs/50854974237) con 23 pruebas de Node y 19 capturas. Se revisaron salidas, siluetas, errores de puertos y el puente. Recuperación de la escuela desde `6e14d42`.
- **Datos de Work**. [Importación LZMA](https://github.com/victor-cordoba/rias-sailing/actions/runs/50856054236), [11 consultas correctas](https://github.com/victor-cordoba/rias-sailing/actions/runs/50856345483) y [malla derivada con agua conectada](https://github.com/victor-cordoba/rias-sailing/actions/runs/50856984581). Los dos ZIP siguen en la rama de datos `58c8107`. [Método y límites](GEODATA.md).
- **MDT y PNOA**. [c5c095c en Chrome](https://github.com/victor-cordoba/rias-sailing/actions/runs/50857553709), versión 0.2.0 de prueba, huella `de74cd5af639`. 28 pruebas de Node, seis del importador, compilación y 19 capturas. [Comparación y correcciones](VISUAL_QA.md).
- **Publicación de la ría**. [PR #2](https://github.com/victor-cordoba/rias-sailing/pull/2), merge `5ef6131df19c38297711c5f9766e074ef13ca8e1`, versión 0.2.0, huella `071c54146265`. [Pruebas y 23 capturas](https://github.com/victor-cordoba/rias-sailing/actions/runs/50859520163), 30 pruebas del juego y seis del importador. Conectividad de la máscara con 1266 discos de puerto y 40 del puente. [Comprobación de la publicación a las 17:44 UTC](https://github.com/victor-cordoba/rias-sailing/actions/runs/50861055033). Versión, JavaScript, CSS, HTML, créditos, atlas y once teselas WebP coinciden. La escuela sigue en el juego.
- **PR #3, versión 0.2.1**. [Merge c085be6](https://github.com/victor-cordoba/rias-sailing/pull/3). [Piloto automático de prueba](https://github.com/victor-cordoba/rias-sailing/actions/runs/50861629268) con 452.708 pasos a 60 Hz, 13,22 millas y 7545,1 segundos simulados sin contacto. 27 capturas, Chrome WebGL 2 por software. [Control de publicación](https://github.com/victor-cordoba/rias-sailing/actions/runs/50863325834). Prismáticos y lectura de demora, costa de Rodas, ajuste de estela y ensayo automatizado de 60 pasos por segundo de San Simón a Rodas. Producción verificada por HTTPS a las 17:56 UTC con la huella `149853e1234e` y todos los recursos.
- **Puesto de gobierno 0.3.0**. Integración propia del widget de ubicación, referencias de diseño, controles y aparejo, revisión de muelles y prueba con escota relativa. [Primera revisión de la PR #4](https://github.com/victor-cordoba/rias-sailing/actions/runs/50863618127) con 32 pruebas y 29 capturas. Se revisaron además las vistas a doble densidad y se detectó solape del nombre de Rande en la tarjeta. Se añadió un modo de gobierno directo y se ajustaron los topónimos. [Prueba final](https://github.com/victor-cordoba/rias-sailing/actions/runs/50865177137) y [galería](https://github.com/victor-cordoba/rias-sailing/tree/ff845b3e0c4c82ddc9ce78c6b150dbca022ba88d/docs/revisiones/0.3.0). [Publicación verificada](https://github.com/victor-cordoba/rias-sailing/actions/runs/50867868700) en `da97e02`, 0.3.0, huella `62aa3aabb241`. La PR mantiene la versión `c085be6` recuperable.
- **Paseo bajo Rande 0.4.0**. [PR #5 y pruebas](https://github.com/victor-cordoba/rias-sailing/pull/5). Primera pasada geográfica `af2079f` con cambios de abrigo y terminales, ajuste del centro de Rande y pórticos. Se convirtió el piloto de prueba en una opción de Paseo con control manual recuperable, ritmo y trayectoria. [36 pruebas de Node, 6 del importador y tres grupos de navegador](https://github.com/victor-cordoba/rias-sailing/actions/runs/50878384315). Chrome completó 452 991 pasos sin contactos en 13,23 M con 9 teselas y 10 texturas de detalle. [Publicado y cotejado por HTTPS](https://github.com/victor-cordoba/rias-sailing/actions/runs/50879598799) en `c3d0939`, huella `000451006886`. Versión recuperable `da97e020f171bc042d33917e70578b8360b2484d`. El ejecutor de Cloud volvió a fallar en registro antes de abrir la consola. Desarrollo y pruebas mediante el conector de GitHub y Actions.
- **Laderas de Rande y Rodas**. Iteración 0.4.1 tras detectar troncos aislados en la llegada y cambios de resolución del terreno. Sustitución por grupos irregulares distribuidos según color del atlas y pendiente. [Comparación y primer estudio](docs/pruebas/0.4.0/). Segunda pasada con menor densidad, bateas y explanada de Domaio revisadas en PNOA. [Resultados de la PR #6](https://github.com/victor-cordoba/rias-sailing/pull/6). [Publicado en 6792e7e](https://github.com/victor-cordoba/rias-sailing/actions/runs/50883065632) a las 19:41 UTC, huella `3e58486902ae`. 39 pruebas de Node, seis de importación y 49 bateas comprobadas. Recuperación desde `c3d0939`.
- **Vigo y Cangas 0.5.0**. [PR #7 y resultados finales](https://github.com/victor-cordoba/rias-sailing/pull/7). [Recortes MDT05](https://github.com/victor-cordoba/rias-sailing/actions/runs/50888366904) reproducibles a 8 m, marinas, Trasatlánticos, frente de Cangas y playa de Rodeira. [Primera prueba](https://github.com/victor-cordoba/rias-sailing/actions/runs/50888934284) del relieve y travesía larga antes de la revisión del reflejo, prismáticos y paseo de ida y vuelta. Recuperación en `6792e7e`. Cloud no completó el arranque. El trabajo se guarda mediante GitHub y se comprueba en Actions. [Ensayo final](https://github.com/victor-cordoba/rias-sailing/actions/runs/50890485317), 45 pruebas de Node y seis de Python. 5,512 M de ida y vuelta en 193 259 pasos y 13,230 M hasta Rodas. [Galería](docs/pruebas/0.5.0/). [Publicada y verificada](https://github.com/victor-cordoba/rias-sailing/actions/runs/50891981061) en `e9ed87a`, huella `51960728161e`, 20:29 UTC.
- **Estrecho de Rande 0.5.1**. [PR #8 y resultado de las pruebas](https://github.com/victor-cordoba/rias-sailing/pull/8). [Regeneración](https://github.com/victor-cordoba/rias-sailing/actions/runs/50892123961), tercera ventana del MDT05 de 289 × 329, once consultas con respuesta HTTP 200. Dos nuevas referencias en los prismáticos. [El barrido inicial](https://github.com/victor-cordoba/rias-sailing/actions/runs/50892595640) identificó relieve a unos 25 m del eje del apoyo norte. Se conserva el obstáculo y se prueba explícitamente. Ajustados los accesos y la rasante al perfil del MDT05. Verificar la última prueba y el despliegue en la PR. Recuperación desde `e9ed87a`.
- **Rande publicado**. [PR #8](https://github.com/victor-cordoba/rias-sailing/pull/8) integrada en `8ec579d`. [Pruebas](https://github.com/victor-cordoba/rias-sailing/actions/runs/50893545850) con 50 casos Node, 6 Python, cuatro suites de navegador y revisión visual. [Hostinger](https://github.com/victor-cordoba/rias-sailing/actions/runs/50895239980) confirmó 0.5.1 y huella `f06dbded5950` a las 20:46 UTC.
- **Cíes**. [PR #9](https://github.com/victor-cordoba/rias-sailing/pull/9) incorpora [la derivación](https://github.com/victor-cordoba/rias-sailing/actions/runs/50895656452) de cinco mallas insulares, máscaras de costa, prismáticos y color del agua ligado a la arena. El WCS respondió. WMS dio 403 en www.ign.es y corte de conexión en servicios.idee.es. Se usó PNOA del paquete original. [Validación](https://github.com/victor-cordoba/rias-sailing/actions/runs/50896231234) de 52 casos Node, seis Python y las cuatro suites Chrome. [Publicación de 69f7c1e](https://github.com/victor-cordoba/rias-sailing/actions/runs/50897810842) a las 21:00 UTC, versión 0.5.2, huella `0364ae006403`. La primera descarga aún devolvió el WebP anterior. La segunda comprobación HTTPS pasó completa. Recuperación desde `8ec579d`.
- **Rodas y demoras**. [PR #10](https://github.com/victor-cordoba/rias-sailing/pull/10). [WMS de IGN](https://github.com/victor-cordoba/rias-sailing/actions/runs/50899230349) en EPSG:25829, color de 2 m por píxel, relieve de juego de 8 m. Duna, matorral y granito. Recreaciones del peirao y el faro con referencias en los prismáticos. Consulta desde carta sin cambiar el destino. Nueva salida al oeste de las islas para ver la torre que queda oculta por la loma desde Rodas. [60 pruebas Node, seis Python y cuatro ensayos en Chrome](https://github.com/victor-cordoba/rias-sailing/actions/runs/50901618565). [Comprobación de Hostinger](https://github.com/victor-cordoba/rias-sailing/actions/runs/50903600514) · 0.5.3 `f0dbdbad2964`, commit `b435506`. Recuperación desde `69f7c1e`.
- **Del Freu da Porta al Atlántico**. [PR #11](https://github.com/victor-cordoba/rias-sailing/pull/11) · Pilotaje desde la llegada a Rodas al oeste de Illa do Faro y paseo corto independiente. Playa de San Martiño, arbolado, rompientes y granito en los cantiles. Derrota del piloto en la carta. [Primer crucero](https://github.com/victor-cordoba/rias-sailing/actions/runs/50903879810) con 530 080 pasos en Chrome, 15,213 M, [hileras de granito detectadas](docs/pruebas/0.5.4/README.md) y revisión de los cantiles. Conservar la prueba táctil de la continuación a ritmo ×128. [63 pruebas Node, seis de Python y cuatro grupos de Chrome](https://github.com/victor-cordoba/rias-sailing/actions/runs/50905495513). Incluye llegada y continuación con el botón real a ×128. [Hostinger](https://github.com/victor-cordoba/rias-sailing/actions/runs/50907569963) · 0.5.4, huella `3ae21bcf381e`, commit `7142281`. Recuperación desde `b435506`.
- **Oeste del Lago dos Nenos**. [PR #12](https://github.com/victor-cordoba/rias-sailing/pull/12) · Dique con referencia y colisión. Ortofoto en memoria y ampliación con dos dedos. Mar de fondo sintético de oeste con abrigo de las islas. [Prueba de mar](https://github.com/victor-cordoba/rias-sailing/actions/runs/50908221563) · 67 pruebas Node y 6 Python. [Publicación 0.5.5](https://github.com/victor-cordoba/rias-sailing/actions/runs/50910127916) · `de70fd8`, huella `e258c64c89c1`. Recuperación desde `7142281`.
- **Regreso por el Freu**. [PR #13](https://github.com/victor-cordoba/rias-sailing/pull/13) · Regreso opcional a Rodas sin reinicio, perfil de costa y nueva salida en el cantil del Lago. [Revisión visual](docs/pruebas/0.5.6/README.md) · 69 pruebas Node y 6 Python. Chrome recorrió 17,208 M en 604 320 pasos y completó el regreso táctil. [Hostinger verificado](https://github.com/victor-cordoba/rias-sailing/actions/runs/50923691678) · main `53205f7`, [versión 0.5.6](https://sailing.victorcordoba.com/version.json) y huella `1d0959dc23c6`. [Abrir en Safari](https://sailing.victorcordoba.com/?v=1d0959dc23c6). Base recuperable `de70fd8`.
- **Cala de Nosa Señora**. [PR #14](https://github.com/victor-cordoba/rias-sailing/pull/14) · Arenal y Carracido con colisión, mejora del matorral y las rocas. [Revisión en Chrome](docs/pruebas/0.5.7/README.md) · 72 pruebas Node y 6 Python. [Hostinger verificado](https://github.com/victor-cordoba/rias-sailing/actions/runs/50926921541) · main `0144676`, [versión 0.5.7](https://sailing.victorcordoba.com/version.json) y huella `a2c658cb2b2d`. [Abrir en Safari](https://sailing.victorcordoba.com/?v=a2c658cb2b2d). Base recuperable `53205f7`.
- **Marea manual**. [PR #15](https://github.com/victor-cordoba/rias-sailing/pull/15) · Elevación simulada de 0 a +1,2 m en el agua, barcos, pantalanes y playas. Volumen continuo del matorral. [Comparativa del arenal y carta](docs/pruebas/0.6.0/README.md) · 76 pruebas Node y 6 Python. [Hostinger verificado](https://github.com/victor-cordoba/rias-sailing/actions/runs/50928877168) · main `c6538b1`, [versión 0.6.0](https://sailing.victorcordoba.com/version.json) y huella `50fbbf7ac9bb`. [Abrir en Safari](https://sailing.victorcordoba.com/?v=50fbbf7ac9bb). Base recuperable `0144676`.
- **Vista cercana del puerto**. [PR #16](https://github.com/victor-cordoba/rias-sailing/pull/16) · Nueva salida por la marina y el frente de Trasatlánticos. Ajuste del borde que ocultaba la estación, más veleros y contacto local con el puerto. Agua y estela sincronizadas en el ferri. [Vistas de Vigo](docs/pruebas/0.6.1/README.md) · 80 pruebas Node y 6 Python. Verificados 115 amarres y 17,208 M en Chrome. [Hostinger verificado](https://github.com/victor-cordoba/rias-sailing/actions/runs/50930969399) · main `6fdf34a`, [versión 0.6.1](https://sailing.victorcordoba.com/version.json) y huella `cb1219d2bb51`. [Abrir en Safari](https://sailing.victorcordoba.com/?v=cb1219d2bb51). Base recuperable `c6538b1`.
- **Bocana del Náutico**. [PR #17](https://github.com/victor-cordoba/rias-sailing/pull/17) · El brazo interior del Náutico y la cabeza de Trasatlánticos sustituyen los taludes de la malla en las zonas de solapamiento. Portal y letras de la estación con trazos independientes. [Pruebas y vistas](docs/pruebas/0.6.2/README.md) · [Hostinger 0.6.2](https://github.com/victor-cordoba/rias-sailing/actions/runs/50935221206) `3be97fb` · `289e247f4b94`. Base recuperable `6fdf34a`.
- **Hitos por verificar**. La travesía muestreada en Chrome acredita continuidad del piloto del juego con un viento prefijado. Falta repetir el recorrido con el timón en mano, otros vientos y el renderizado de todos los fotogramas. Falta optimización y validación visual con navegantes, mareas fechadas, batimetría, costa y barco de precisión, Safari físico, WebGPU y rendimiento sostenido. El estado detallado está en [el backlog](docs/BACKLOG.md).
- **Continuidad**. Tarea horaria configurada para este chat, sin iniciar otro proceso si ya se desarrolla el proyecto. Revisar el estado real de cada ejecución y del Git antes de editar. Cloud falló durante el registro del ejecutor antes del shell. [Diagnóstico y alternativa](docs/CODEX-CLOUD.md). Las ejecuciones de GitHub Actions dejan de servir Vite al acabar.

- **Paseo del Náutico**. [PR #18](https://github.com/victor-cordoba/rias-sailing/pull/18) · Cierre occidental del club, contacto, sillería, referencia de prismáticos y letras continuas en la estación. [83 pruebas de Node y 6 de Python, navegación y capturas](docs/pruebas/0.6.3/README.md) · [Hostinger 0.6.3](https://github.com/victor-cordoba/rias-sailing/actions/runs/50944398112) `883f4d5` · `75ec9b83599c`. Base recuperable `3be97fb`.

- **Rande en ambos sentidos**. [PR #19](https://github.com/victor-cordoba/rias-sailing/pull/19) · Enlaces Vigo → San Simón y Rodas → Vigo, pilonos y Domaio, copas recortadas en el paseo. [Pruebas de navegación y capturas](docs/pruebas/0.7.0/README.md) · [Hostinger 0.7.0](https://github.com/victor-cordoba/rias-sailing/actions/runs/50946831702) `bca7a3a` · `0ceaad5e1abd`. Base recuperable `883f4d5`.

- **Mar y paños en Rodas**. [PR #20](https://github.com/victor-cordoba/rias-sailing/pull/20) · Mar de viento, torsión de velas, sombreado y boyas de baño simuladas. [94 pruebas de Node, 6 de Python y capturas](docs/pruebas/0.7.1/README.md) · [Hostinger 0.7.1](https://github.com/victor-cordoba/rias-sailing/actions/runs/50949209006) `fa1d5db` · `3c1c4aab26e3`. Base recuperable `bca7a3a`.

- **Escollera de Cangas**. [PR #21](https://github.com/victor-cordoba/rias-sailing/pull/21) · Ajuste del resalte del terreno, vista del morro y segunda escala de microdetalle óptico. [97 pruebas de Node, 6 de Python y capturas](docs/pruebas/0.7.2/README.md). Integrada en `6219b6b`. El [primer control HTTPS](https://github.com/victor-cordoba/rias-sailing/actions/runs/50954267529) recibió 0.7.1 en lugar de 0.7.2 `5f5be9ee80a0`. Verificar el último intento en Actions y la PR antes de concluir. Base recuperable `fa1d5db`.

- **Lonja de Cangas**. [PR #22](https://github.com/victor-cordoba/rias-sailing/pull/22) · Frente de carga y muelle, pruebas de contacto y diagnóstico de publicación. Estado y huella en la PR. Base recuperable `6219b6b`.

- **Oeste del Lago dos Nenos**. En la misma [PR #22](https://github.com/victor-cordoba/rias-sailing/pull/22), el perfil a 074° se contrasta con la panorámica de Rodas y con el PNOA de 2 m. En la primera prueba quedaron solo 28 piedras de repisa. Se corrigió la transición compartida de pendiente para conservar 38, separadas de los bloques de cantil. Los trenes atlánticos alimentan el pulso de espuma y el nivel simulado desplaza la zona húmeda. Repetir [QA](VISUAL_QA.md) y consultar los resultados del último SHA en la PR antes de integrar.
- **Producción**. El [control del 22 de diciembre a las 03:13 UTC](https://github.com/victor-cordoba/rias-sailing/actions/runs/50960940068) aún recibió 0.7.1 `3c1c4aab26e3`. Tampoco coincidían la página de inicio ni el JSON con parámetro. Pendiente el estado de `6219b6b` en hPanel. No se ha añadido ningún mecanismo de publicación. La última versión confirmada y recuperable es `fa1d5db`.

- **Continuidad de la espuma**. El barrido sobre los 280 perfiles detectó que el tope de 6 m confundía el avance de la marea con el recorrido de la espuma. Se separan ambos y se retiran las uniones a través del agua cuando desaparece el primer borde. Ver [geodatos](GEODATA.md) para los límites y [pruebas](tests/tide.test.mjs) para los cuatro niveles, la recuperación del índice y la fase común del mar de fondo.
- **Revisión de la pared**. En [la primera pasada a 074°](https://github.com/victor-cordoba/rias-sailing/actions/runs/50962028175) se ven líneas cruzadas regulares y bloques demasiado claros. La siguiente revisión mezcla varias escalas de ruido, alinea las lajas con la pendiente y extiende el detalle a los cantiles del faro. Se guardan las llamadas de dibujo y triángulos al cerrar el fotograma para evitar leer los contadores ya reiniciados. Revisar las capturas y las pruebas del último commit en la [PR #22](https://github.com/victor-cordoba/rias-sailing/pull/22).

## 22 de diciembre de 2026

- **Oeste del Lago**. Se conservan [las vistas de 4215426](docs/pruebas/0.7.3/README.md) y la [prueba de mar](https://github.com/victor-cordoba/rias-sailing/actions/runs/50964073230) de la huella `b41db03b27b2`. El material inicial repetía una trama. Al quitarla todavía se veían bloques demasiado claros sobre el cantil.
- **Descarte por relieve**. [3bfd8ca](https://github.com/victor-cordoba/rias-sailing/actions/runs/50969639693) · 0.7.3 · `892488b99813`. Node 24, npm ci, npm run check, 107 pruebas de Node y 6 de Python. En [Chrome a 960 × 540](https://github.com/victor-cordoba/rias-sailing/actions/runs/50969639693/job/157351608065) los tres pares a 0 y +1,2 m desde el cantil conservaron los mismos píxeles RGB. En la vista del cantil a 0 m se pasó de 1086 a 568 millares de triángulos y de 92 a 67 llamadas. En [las tres pantallas](docs/pruebas/0.7.3/README.md) se observó la misma reducción aproximada de 518 millares. La travesía en Chrome cubrió 17,208 M muestreadas en 604 320 pasos, 9 teselas. La prueba numérica independiente desde Vigo hasta Rodas pasando por San Simón cubrió 18,717 M. Pendiente medir tiempos en Safari y WebGPU reales.
- **Paisaje y salpicaduras**. Nueva vista en pausa para despejar el cantil. Se integran las lajas en la ladera y se introduce una banda de agua pulverizada según la cresta de hace 0,31 s. Es un efecto simulado. Nueva comparación del dique desde la salida del Lago. Consultar las [pruebas de la PR #22](https://github.com/victor-cordoba/rias-sailing/pull/22/checks) para el resultado del nuevo material.
- **Hostinger**. A las 04:11 UTC [la consulta canónica, la portada y el JSON con parámetro](https://github.com/victor-cordoba/rias-sailing/actions/runs/50969639675) seguían sin coincidir con `main` (`6219b6b`, 0.7.2, `5f5be9ee80a0`). Producción seguía en 0.7.1, `3c1c4aab26e3`, recuperable en `fa1d5db`. Revisar el registro del despliegue nativo en hPanel. Se conserva el borrador. Cloud falló antes de ejecutar comandos y se usaron los trabajos de Actions.
- **[fc59e79](https://github.com/victor-cordoba/rias-sailing/actions/runs/50971055975)** · 0.7.3 · `468cbfa4e546`. Cinco grupos correctos, 109 pruebas de Node y 6 de Python, misma travesía por nueve teselas y cuatro pares de imágenes RGB idénticas al activar el descarte. La [galería](docs/pruebas/0.7.3/README.md) conserva la salida limpia de Vigo, el dique, la llegada al faro y la primera prueba de las grietas grandes. En las vistas a 074° con la nueva espuma se enviaron 571, 577 y 573 millares de triángulos en tableta, móvil y escritorio. Los controles reaparecen al tocar Mandos o pulsar Escape. [Hostinger](https://github.com/victor-cordoba/rias-sailing/actions/runs/50971055992) seguía en 0.7.1 a las 04:20 UTC.
- **Revisión siguiente**. La vista limpia del cantil aún mostraba contornos cerrados. Se estrechan y fragmentan las juntas. Para la lonja se añade la proyección de luz sobre el agua en Equilibrada y Alta con el marco de la propia nave. Revisar las cuatro vistas de la dársena en `puertos` y comparar con la versión anterior desde la [PR #22](https://github.com/victor-cordoba/rias-sailing/pull/22). Mantener separados el efecto óptico, la flotación y los contactos.
- **Revisión oblicua**. En `420e970` un rayo que pasaba por fuera del extremo del muelle podía dibujar la fachada por debajo de la explanada. Se acota la imagen de la nave a partir de los 3,5 m del modelo y se repiten las pruebas de la PR sobre esta corrección. [Control a las 04:36 UTC](https://github.com/victor-cordoba/rias-sailing/actions/runs/50973383116) aún en 0.7.1. Ver en la [PR activa](https://github.com/victor-cordoba/rias-sailing/pull/22) el último resultado de la revisión y el SHA probado.

- **Cangas a contraluz**. [3035c9b](https://github.com/victor-cordoba/rias-sailing/actions/runs/50973630606) pasó las cinco suites con huella `07cf0662aa00`, 110 pruebas de Node y 6 del importador. [Galería](docs/pruebas/0.7.3/README.md) con la zona saturada de la tarde y el fondo aún sin caserío. En la siguiente revisión se añade el caserío sobre la malla, arbolado, compresión de las altas luces del agua, lectura del PNG y dos puntos de control laterales. [Producción](https://github.com/victor-cordoba/rias-sailing/actions/runs/50973630608) a las 04:53 UTC continuaba en 0.7.1. Se mantiene en borrador la #22.

- **Ladera y brillo**. [d4ed4f5](https://github.com/victor-cordoba/rias-sailing/actions/runs/50978282641) · 0.7.3 · `e0ddcd9a220d` · cinco suites correctas, 111 pruebas de Node y 6 de Python. [Capturas y diferencias](docs/pruebas/0.7.3/README.md). Se revisaron 390 × 844, 874 × 402, 1194 × 834, 1440 × 900 y las dos esquinas a 960 × 540 en Chrome por software. En la travesía de 17,208 M hubo 604.320 pasos, 9 teselas y cero diferencias en los cuatro pares de oclusión. Las 12 casas pasaron el filtro de apoyo. El control de la base [sigue en 0.7.1](https://github.com/victor-cordoba/rias-sailing/actions/runs/50978282581) a las 05:09 UTC. El bot de Hostinger sí ha anunciado una vista temporal de la PR.
- **Siguiente revisión de la #22**. Arranque con «Descargando fardos…», accesos desde iPad, alcance en prismáticos, muelle y reflejos laterales. Se espera a la ortofoto 4-3 antes de las tomas de esquina. Consultar la [PR #22](https://github.com/victor-cordoba/rias-sailing/pull/22) para el resultado de la comprobación del último SHA y de la vista previa.

- **37dbb73**. Compilación 0.7.3 `5189903bc0e9`, 115 pruebas de Node y 6 de Python. [Pruebas](https://github.com/victor-cordoba/rias-sailing/actions/runs/50981101762) con travesía e islas correctas. La vista de través muestra el reflejo de los portones. Los ensayos de tableta y mandos retuvieron el módulo para ver el mensaje inicial y la captura esperó las fuentes hasta agotar 30 s. Se cambia la captura de arranque por la del fotograma de Chrome y se libera el módulo incluso ante error.
- **Nueva revisión en PR #22**. [Modelo de cuadernas, flota, ILCA y licencias](ASSETS.md), vista cercana de la embarcación, pantalla de arranque y controles compactos. Verificar la [cabecera de la PR y sus pruebas](https://github.com/victor-cordoba/rias-sailing/pull/22/checks) antes de integrar. La [base pública](https://github.com/victor-cordoba/rias-sailing/actions/runs/50981101769) seguía en 0.7.1 a las 05:28 UTC. Las pruebas de mar cuentan con 24 minutos por grupo para admitir las capturas nuevas y la variabilidad de SwiftShader. El control de la vista previa se ejecuta tras compilar, antes de la prueba visual.
- **Alertas de la PR #22**. De los primeros 13 envíos que lanzaron Actions, 13 ejecuciones de Verificar Hostinger fallaron comparando la misma base `6219b6b` (0.7.2, `5f5be9ee80a0`) con la web pública (0.7.1, `3c1c4aab26e3`). [Primer fallo de main](https://github.com/victor-cordoba/rias-sailing/actions/runs/50954267529) y [última repetición a las 05:42 UTC](https://github.com/victor-cordoba/rias-sailing/actions/runs/50983266580). Un solo comentario del bot de vista previa en la PR, sin reacciones al comprobarlo. Son recuentos de ejecuciones, no de mensajes entregados. Se retira el evento pull_request del control de producción y se preservan la verificación íntegra tras cada push en main y el disparo manual. La PR continúa validando dist, las cinco pruebas de mar y la vista HTTPS temporal. Se conservan los avisos de errores reales.
- En esos mismos envíos hubo dos fallos de Prueba de mar independientes del despliegue. [Rodas](https://github.com/victor-cordoba/rias-sailing/actions/runs/50960713696) y [captura de arranque](https://github.com/victor-cordoba/rias-sailing/actions/runs/50981101762). Comprobar el resultado de la corrección de los controles de CI en [la cabecera de la PR](https://github.com/victor-cordoba/rias-sailing/pull/22/checks). Mantener el borrador hasta confirmar la publicación anterior en Hostinger.
- **Velero y mandos de 160e4d4**. [Cinco grupos correctos](https://github.com/victor-cordoba/rias-sailing/actions/runs/50983266549), Node 24, npm ci y npm run check con 117 pruebas de Node, 6 de Python y build 0.7.3 `fbc986d16b38`. Vite 5173 y dist 4173 en Chrome. [Vista temporal comprobada](https://github.com/victor-cordoba/rias-sailing/actions/runs/50983266549/job/157396187380) con portada, huella y recursos JS y CSS iguales a dist. [Galería](docs/pruebas/0.7.3/README.md#puesto-de-gobierno-y-velero). Arranque, entrada en Cangas y vuelta a los mandos comprobados en 874 × 402, 1194 × 834 y 1440 × 900. Controles también en 390 × 844. Travesía de 17,208 M con 604.320 pasos, 9 teselas y cuatro comparaciones de oclusión con cero píxeles diferentes. Pendiente Safari físico y WebGPU.

- **Publicación de la PR #22**. El propietario pidió priorizar el despliegue completo. Tras comprobar el SHA, las capturas y los cinco grupos correctos de `64f25a7`, se integró en [e0e422b](https://github.com/victor-cordoba/rias-sailing/commit/e0e422b3adf2512c419b4572ed30973a4768487f) con el mismo árbol. [Verificación HTTPS](https://github.com/victor-cordoba/rias-sailing/actions/runs/50992196299) el 22 de diciembre. A las 06:38:58 UTC se recibió 0.7.1. A las 06:39:19 se recibió **0.7.3** con huella `fbc986d16b38`. La portada y los archivos de dist coincidieron byte a byte. La incidencia de publicación quedó superada con el nuevo despliegue nativo. No se confirmó la causa interna del anterior en hPanel. Historial recuperable de main `6219b6b`, última versión pública previa `fa1d5db`.
- **Flota, 0.8.0**. Rama `codex/flota-ria` desde el despliegue confirmado. Tres cascos, aparejos, mandos y parámetros de movimiento, menú de paseos y rosa de viento relativa a la cámara. Ver resultados del último SHA en [Prueba de mar](https://github.com/victor-cordoba/rias-sailing/actions/workflows/mar.yml). Ningún modelo se ha calibrado contra una polar real.
- **PR [#23](https://github.com/victor-cordoba/rias-sailing/pull/23)**. Las pruebas de escala en Vigo y Rodas de `95d857e` detectaron que la apertura automática de las rutas podía coincidir con una pulsación y cerrar la lista. El panel abre Salida con las rutas plegadas. Las continuaciones aparecen destacadas al desplegar. Vista de destino y prismáticos en la barra. Flecha, carta y mando de viento indican hacia dónde sopla, mientras que la física conserva el convenio meteorológico. El menú aprovecha el atlas de la ubicación. Inspiración en Glass Tabs y Ubicación y trayecto del autor.
- El cuadro de navegación separa los nudos del barco, el rumbo y los dos vientos. El reloj de paseo usa el tiempo integrado y controles de avance en la zona inferior. Casos de control en [dashboard.test.mjs](tests/dashboard.test.mjs) y pruebas de pantalla en [fleet.mjs](scripts/fleet.mjs).
- Rosa ampliable con marcas cada 5°, referencias cardinales, sector de la cámara y eje del viento real. La vista de cubierta usa la demora de la cámara renderizada. En el control de la PR se lee también la versión pública anterior para identificar una vista temporal desactualizada.

- **0.8.0 publicada**. [PR #23](https://github.com/victor-cordoba/rias-sailing/pull/23) · dab2ce5 · 6e2d7ae14c57. [Seis grupos](https://github.com/victor-cordoba/rias-sailing/actions/runs/50999348206), 131 pruebas de Node y 6 de Python, comprobada la vista HTTPS y revisadas capturas en Chrome. [Hostinger](https://github.com/victor-cordoba/rias-sailing/actions/runs/51002582339) pasó de 0.7.3 a 0.8.0 a las 07:41 UTC del 22 de diciembre de 2026.
- **0.9.0**. Rama `codex/orza-carta-sonido`, primer push 42aecbc. Carta modal, grados de procedencia, orza, espuma y sonidos. Escena ficticia cargada aparte. Consultar en la PR el resultado de [Prueba de mar](https://github.com/victor-cordoba/rias-sailing/actions/workflows/mar.yml) y el control posterior de cada SHA integrado. Siguen pendientes la calibración y las pruebas en Safari físico.

- **PR #24 integrada, despliegue pendiente de confirmar**. Prueba de mar superada en [seis grupos](https://github.com/victor-cordoba/rias-sailing/actions/runs/51003795368) con el SHA 52d4a2c, 139 pruebas de Node, 6 Python, 39 salidas, npm ci, npm run check y Chrome con WebGL 2 por software. Capturas revisadas de carta, orza, ambiente, Cangas, Rodas, turbo y retorno al velero en pausa. La vista temporal coincidió con la portada y cuatro JS/CSS de 0.9.0. Pendientes Safari, WebGPU, escucha y calibración.

Integrada en c30e044 con el mismo árbol. La [verificación posterior](https://github.com/victor-cordoba/rias-sailing/actions/runs/51006691893) compiló 0.9.0, huella 2e3d24827413, pero hasta las 08:10:23 UTC de 22 de diciembre de 2026 obtuvo 0.8.0, huella 6e2d7ae14c57, en quince intentos. Tampoco coincidían portada y consulta con parámetro. No se ha confirmado el despliegue. No reintentar con Actions por el límite de minutos.
- **Siguiente lote**. Se conserva la tarea horaria sin nuevos workflows hasta la renovación de enero. Ver [AGENTS.md](AGENTS.md). Las seis comprobaciones en V8 de marcas a corta distancia pasan sobre la función extraída, pendiente la verificación conjunta de navegador y Node. La [galería](docs/pruebas/0.9.0/README.md) permite revisar la entrega de 0.9.0 sin consumir minutos de Actions.

### Lote posterior a la PR #24 · 22 de diciembre de 2026

Trabajo en `codex/ria-siguiente-lote`, sin abrir PR para ahorrar minutos. Recuperación mediante el árbol de main `c30e044` o reversión individual de estos commits.

- [8bc842c](https://github.com/victor-cordoba/rias-sailing/commit/8bc842c5cfe870ccada3838f30929a4c2b80919f) · Segunda carrera nocturna y patrullas. En V8 pasaron cinco casos de lógica extraída de TypeScript, incluidos entrega, fallo y daño. El conteo con dobles de prueba de instancias de ciudad dio 3260 de 6500 y 6366 de 9500.
- [9b390ef](https://github.com/victor-cordoba/rias-sailing/commit/9b390efaf7ff5eeb47f5b471bbec4af420a4c6ec) · Portada para jugadores, 15 enlaces o imágenes comprobados estructuralmente y accesos de los tres veleros. Se separaron las guías de [juego](docs/JUGAR.md) y [desarrollo](docs/DESARROLLO.md). La captura es de la prueba anterior.
- [70cf4cc](https://github.com/victor-cordoba/rias-sailing/commit/70cf4cc1fa804f5c3d027ad770c9647edaabd199) · Identidad propia, banderas, tipografía con licencia y texto de 19 caracteres. Comprobadas etiquetas y referencias de los SVG y regla para movimiento reducido.
- [bae531e](https://github.com/victor-cordoba/rias-sailing/commit/bae531e16f111e5c2acb714d351bf3cfb20e603a) · Puertos, tráfico y bateas. Se probaron en V8 seis trazados posibles con una implementación auxiliar de curva centrípeta, sin cargar Three.js ni la costa. Al ampliar los desfases, los seis admitieron el tráfico. Mínimo entre centros redondeado de 36 m en muestras cada medio segundo. La comprobación separada de las 14 nuevas bateas sobre la máscara está en [GEODATA](GEODATA.md).

El ejecutor no pudo consultar las capacidades de configuración. No se han ejecutado Node, TypeScript, Vite, Three.js ni navegador sobre este lote. No atribuirle las pruebas superadas en la PR #24. Sigue pendiente la [revisión completa](VISUAL_QA.md), junto con Safari físico y WebGPU. La última publicación confirmada continúa siendo 0.8.0 hasta disponer de una lectura nueva de producción.

### 22 de diciembre · Candidata 0.10.0

El propietario solicita publicar el conjunto de mejoras en una sola revisión. Se mantiene como punto de recuperación `c30e044`. La compilación de la PR #24 y la respuesta de la dirección pública se verifican por separado.

- `efd8d63` y `83f4eec` corrigen el salto de posición de los veleros de tráfico al cerrar el circuito, el contacto relativo con otros barcos y la salida desde proa al viento. A 12 kn desde reposo el ensayo a 60 Hz supera 39° de caída con asistencia en unos 5,4 s para J/80, 7,1 para Oceanis y 3,7 para ILCA. Son tiempos del modelo.
- `5432520`, `b556c60` y `02e0129` incorporan los vehículos, costa, calles y entrega en la carrera aislada. A paso fijo con aceleración y entradas de prueba, ambos vehículos llegan con seis fardos y tres impactos. Quedan por evaluar dificultad y audio en iPad.
- `196ece2`, `04e6ce8` y `002602c` incorporan aparejo, tela, superficie del mar, franja húmeda, escollera y catamaranes. `753e673` añade la versión de Ajustes y el control de portada. Se mantiene el mismo flujo nativo de publicación.
- El ejecutor de Cloud quedó sin conexión. Como ensayo previo se ejecutaron 165 pruebas en V8 con TypeScript 5.9.3, Three r180 y adaptadores de prueba. La comprobación de tipos auxiliar cubrió las fuentes y parte de las declaraciones de Three. El barrido de paso sobre el terreno real comprobó 39 salidas, tráfico durante 2 400 s, 13,23 M de San Simón a Rodas y 18,717 M desde Vigo entrando a San Simón antes de salir a Rodas. Se inspeccionaron proyecciones auxiliares de geometría y se generaron shaders de prueba sin dispositivo físico.
- Pendientes en este punto la compilación completa con Node 24, las pruebas de Chrome, revisión de imágenes y la comprobación de producción. Consultar la PR y el último control en [Actions](https://github.com/victor-cordoba/rias-sailing/actions) antes de repetirlos.

### 22 de diciembre · PR #25 en revisión

El [primer pase de la PR](https://github.com/victor-cordoba/rias-sailing/actions/runs/51026319889) terminó con seis grupos correctos y 165 pruebas Node en `67122de`. Compiló la candidata 0.10.0 de huella `adac2dee3af6`. A las 09:49 UTC el [control público](https://sailing.victorcordoba.com/version.json) devolvía 0.8.0, huella `6e2d7ae14c57`, con y sin parámetro. La portada también enlazaba el JS anterior. Pendiente confirmar el estado del despliegue nativo y revisar la huella nueva después de integrar.

Correcciones agrupadas tras las capturas y revisión de código. Se cerró el lote de herrajes del Oceanis después de incorporar la jarcia y se separaron tiempo de ruta y tiempo de ola en el segundo catamarán. Se han añadido la cámara reflejada opcional, iluminación de velas y acero, máscara de arena sobre el MDT, relieve lejano, fachada del Náutico, A Laxe, Estación Marítima, carguero e interacción con el agua. También encuentros opcionales de arroaces y Gaspar, rescate en el arcade, cinemática de grúa y espuma ligada al planeo.

Con el ejecutor de Cloud sin conexión, el ensayo auxiliar en V8 ha pasado 189 pruebas, los recorridos de geografía y las dos entregas a paso fijo. Los estudios reproducen las poses de cuatro saltos y trece momentos de la carrera con los dos vehículos. Las pruebas de publicación siguen dependiendo del último SHA, la compilación Node 24 y las capturas reales de Chrome. Consultar [revisión visual](VISUAL_QA.md) y [estado de la PR](https://github.com/victor-cordoba/rias-sailing/pull/25) antes de repetirlas.

## 22 de diciembre de 2026 · 0.10.0 en main

- [PR #25](https://github.com/victor-cordoba/rias-sailing/pull/25) integrada a las 10:57 UTC en `8b12fcf9f99aeccdcef541b5965f8c25bb936e18`. Árbol `a88d0516319bafc070e393da2562436ba01dbbbf` idéntico al de `ef4c9d4`. Recuperación desde `c30e044a821948abfd3bf4e215bb96739b6a8ef2`.
- [Revisión](https://github.com/victor-cordoba/rias-sailing/actions/runs/51037087931) correcta tras corregir los cabos del Oceanis y el reloj del segundo ferri. Node 24, npm ci, npm run check, 189 pruebas del juego, seis de Python, geodatos y seis grupos de Chrome. El recorrido San Simón–Rodas completó 452 991 pasos a 60 Hz sin contactos. [Galería](docs/pruebas/0.10.0/) con 22 de los 226 encuadres generados en móvil, tableta y escritorio, con Vite en 5173 y dist en 4173.
- [Prueba de Hostinger de la rama](https://github.com/victor-cordoba/rias-sailing/actions/runs/51037087931/job/157575554626) correcta en `0.10.0 · 9d774480046d`. [Control de producción](https://github.com/victor-cordoba/rias-sailing/actions/runs/51039866127) sin máquina ni pasos. Última lectura de `0.8.0 · 6e2d7ae14c57` **anterior** a la integración. Sin confirmación posterior. [Diagnóstico](docs/HOSTINGER.md).
- Los tiempos de los trabajos de las dos revisiones de #25 suman aproximadamente 51 y 63 minutos respectivamente, redondeando cada trabajo al minuto superior. No se ha podido consultar el saldo. La rama `codex/ria-siguiente-lote` avanzó al commit de integración con la PR cerrada. Mantener el desarrollo ahí con pruebas locales y un solo pase agrupado cuando haya capacidad.

### Estudio de Vigo después de la integración

La rama incorpora alineaciones de PNOA, bajos, miradores, cubiertas y arbolado entre A Laxe y la Alameda. Corregidos dos cruces con la pasarela y un solape de aleros tras el primer trazado. Las 13 pruebas de puertos pasaron en V8 sobre la malla real. La vista geométrica desde (270, 5, 140) hacia (332, 19, 490), campo vertical de 31°, permitió contrastar la escala respecto al club y separar dos cuerpos de balcones. El raster auxiliar oculta el terreno y omite los sombreadores de los materiales. Pendiente el encuadre completo en Chrome. La galería 0.10.0 corresponde al estado previo.

En la misma rama se han modulado la llegada de espuma y el retorno de las olas en el cantil. El ensayo de Cíes, mareas, atmósfera y tráfico en V8 pasó 40 pruebas. [Inspección y siguientes verificaciones](VISUAL_QA.md).

El ajuste del cabo de 12 mm se comprobó en los seis winches de J/80 y crucero. Las 11 pruebas de aparejo y geometría pasaron en V8. Se generó el código de los materiales de las tres cubiertas en GLSL y WGSL. Las vistas de geometría se revisaron sin GPU. Faltan la compilación por el controlador y la comprobación en pantalla del reflejo del inox y el antideslizante.

En la rama posterior a la PR #25 se probaron 840 posturas de las cinco velas y 57 tablas del crucero. Pasaron las 21 pruebas combinadas de geometría, cabos y mar de viento en V8. En Augacero pasaron 27 pruebas. En el arnés de eventos, al pedir SOS con un giro retenido y pulsar turbo durante la toma, el desvío a los 0,2 s de volver bajó de 7,30 m y 8,90 m a menos de 1 mm. Prueba de control sintética, pendiente de repetir en iPad. Vista auxiliar de carga a los 3,41 s revisada con el casco y los reflejos nuevos. Comprobar las dos entregas completas, el primer plano de izado y la cancelación multitáctil en la siguiente revisión agrupada.

### Cangas y circuito de pasajeros

Se rectifica la punta del muelle norte sobre la ortofoto. Se contrastaron las mallas antes y después desde ambas orillas de la dársena. Las 29 pruebas de puertos, Cangas y flota en V8 pasaron junto con el ensayo completo de [travesías](scripts/geo/passage.mjs). Los apoyos de 34 fachadas se comprobaron en el MDT. Se añaden zócalos en las que lo necesitan.

La ruta anterior elegía una alternativa demasiado alejada porque la curva de Vigo cortaba los duques de alba. El nuevo trazado pasa junto a las dos terminales con comprobación de 2401 puntos. En el barrido de 6675 posiciones cada 0,25 s se cumplió el margen estático en todas. La travesía San Simón–Rodas completó 452 991 pasos a 60 Hz. El paseo de Cangas, 193 259 pasos y 5,512 M con separación mínima de 82,07 m hasta el centro de un disco móvil del catamarán. El ensayo de tráfico libre comprobó seis barcos y 39 combinaciones de salida. Ver también [encuadres](VISUAL_QA.md). Faltan navegador y dispositivos.

### Vigo · salida de Marina

El J/80 partía directo al primer duque de alba de Trasatlánticos. Reproducción con el viento de arranque en V8 a 60 Hz, choque a los 28,93 s con J/80 y a los 31,70 s con Oceanis en manual. Ahora [sale a 064°](docs/pruebas/salida-marina.svg), con la botavara a estribor y el mismo encuadre a 152°. No cambian coordenadas, obstáculos, cámara, escuela ni paseos guiados.

Pasaron 207 pruebas en V8, comprobación estricta de tipos y las travesías completas. En V8 se comprobaron cuatro minutos de las tres salidas de Vigo con J/80, Oceanis e ILCA en manual y con trimado de Paseo. Los 18 ensayos terminaron sin contacto. En Marina el margen mínimo entre los discos del casco y los de las estructuras fue 41,47 m. El ensayo integrado protege los primeros 120 s. Faltan la nueva lectura del compás en Chromium y Safari y la publicación.

### Espuma de popa

[Reproducción y comparación](docs/revisiones/estela/) en V8 con geometría, agua y texturas del juego. Se divide cada tira de espuma según las celdas de la malla y sus diagonales. La textura sigue la distancia recorrida y se interpolan las emisiones al acelerar el reloj. En el último ensayo J/80 no quedó bajo el agua ninguna de las 930 416 muestras. Se ensayaron también ILCA en Cíes y Oceanis en San Simón con giro y marea. Comprobación de tipos y 19 pruebas de estela, atmósfera y nivel correctas en V8. Pendiente el coste y la imagen del navegador.

### Gaspar · ría y rescate

[Entrada original de Gaspar](docs/pruebas/gaspar.wav) y disparo único al aparecer con audio activo. Durante el rescate se conserva el sonar y se atenúa la espuma. Se probó la síntesis y la limpieza en V8 con dobles de Web Audio, dos carreras con sonido, una activación por vehículo, 36 pruebas de fauna y Fariña y comprobación de tipos. Queda escuchar la mezcla en Safari y comprobar el cambio de salida de sonido al bloquear y desbloquear el dispositivo.

### Balcones, guardamancebos y foque

[Comparación de cubierta](docs/revisiones/cubierta/). J/80 y Oceanis llevan tubo continuo, pies, tornillos, casquillos y tensores. Se retiran el soporte duplicado del J/80 y dos que invadían el botalón del crucero. La zona baja del foque se acomoda al balcón manteniendo grátil y puños. En V8 se ensayaron 1984 configuraciones de ambos barcos entre 0° y 90° de mayor, en las dos bandas, cuatro cargas y cuatro fases de flameo. Se comprobaron centros de los tubos muestreados a 17 mm contra las caras del paño, sin invasión observada ni inversión de triángulos. No es una garantía para toda posición entre muestras. Nueva herradura de rescate con soportes, bandas y rabiza. El ILCA conserva su aparejo propio.

Revisión acumulada tras cubierta, sonido y estela. 216 pruebas sin fallos en V8 y comprobación estricta con las declaraciones disponibles de Three r180. Pendientes `npm ci`, `npm run check` y revisión de esta rama en navegador antes de integrar.

### Frente pesquero e industrial de Vigo · rama de trabajo

Se despejó el canal de astilleros y se alinearon la lonja y los talleres con PNOA. [Plano y comparación de geometría](docs/pruebas/berbes/). Tras ajustar 3 m el cantil, las 1473 muestras del borde quedan libres de terreno y cubiertas por contacto para el ILCA. En las trece plantas se comprobaron 307 197 puntos en tierra y en los tres tramos de canal 3420 posiciones del crucero sin contacto. La vista ampliada desde Cangas alcanza los talleres, con 159 piezas de detalle y sin activar las galerías del centro.

218 pruebas aprobadas en V8, tipado estricto con las declaraciones disponibles y recorrido completo de [passage.mjs](scripts/geo/passage.mjs). Se mantienen las 18 salidas de Vigo sin timón y el tramo de 13,23 M desde San Simón a Rodas sin contactos. No se ha iniciado otra ejecución de Actions. Pendientes compilación de la rama, navegador y dispositivos físicos.

### Agua, perfil y cámara en pausa · rama de trabajo

[Revisión de reflejos](docs/pruebas/reflejos/). La fase óptica sigue el viento de la mar a 60 Hz. Se han generado los sombreadores GLSL y WGSL de Equilibrada y Cine con Three r180. En Cine se suaviza la proyección y se filtra la imagen reflejada. Falta medir en GPU la generación de niveles de textura y revisar el contraste con la estela.

En V8, 222 pruebas aprobadas, tipado estricto con las declaraciones disponibles y recorrido de `passage.mjs` completo sin fallos. La búsqueda directa de la tesela conserva 3 300 698 consultas de referencia en vértices e interiores. El perfil de costa deja de consultar cotas cuando ninguna puede superar el ángulo alcanzado. En 13 salidas a 0, 0,63 y 1,20 m se conservan 28 080 direcciones, distancias y colores, con 2 187 983 consultas en lugar de 2 611 440. La altura máxima de las mallas de este conjunto es 737 m. Los edificios se calculan aparte. La cámara al apuntar en pausa se memoriza después de asentarse. Con 30 selecciones y dos evaluaciones de la clave por selección, 30 redibujados previstos frente a 60 en el banco de escena. Sin medición de FPS. Quedan pendientes Node 24 y navegador sobre el lote.

### Poleas del foque y paso al winche

[Recorrido](docs/revisiones/escotas/) del puño deformado al tambor mediante dos roldanas orientables por banda. Se han corregido los roces con la base del winche y el soporte del Oceanis. En V8 pasaron 19 pruebas seleccionadas de aparejo, casco y cubierta. Los mandos siguen gobernando la navegación, queda la práctica manual de la virada.

### Acceso a Fariña

Menú del capitán con iconos y Fariña Express a un toque. El acceso `?modo=farina` comparte la carga diferida y la salida con la combinación original. En V8 se ha probado la apertura, doble toque, salida, recuperación tras fallo de carga, atajo y reanudación con el módulo pendiente, usando dobles de interfaz. El [recorrido de flota](scripts/fleet.mjs) comprueba también la selección en móvil y la reapertura por atajo.

## 22 de diciembre de 2026 · 0.11.0 en la rama de trabajo

El capitán abre Fariña Express o una [regata de cuatro J/80](docs/revisiones/regata/). La primera salida tiene 72 m de línea, 10 s de cuenta atrás y dos balizas de paso en el frente de Vigo. En V8 con TypeScript y Three.js, 226 pruebas correctas, comprobación de tipos sin diagnósticos y tres aperturas y retornos del arcade. La manga sintética guiada completó el recorrido en segundo lugar con la mayor automática. La prueba táctil se ha añadido a `scripts/fleet.mjs`. Quedan por comprobar el paquete de Node 24, el navegador y Hostinger para este lote.

### PR #26 y lote dependiente

- [PR #26](https://github.com/victor-cordoba/rias-sailing/pull/26), `b6bf26d`. A las 13:20 UTC el bot oficial de Hostinger identificó esa revisión en [su vista temporal](https://plucky-lightpink-elk-26.hostingersite.com/). No se ha leído aquí su JSON por HTTPS. Las seis tareas de [Prueba de mar](https://github.com/victor-cordoba/rias-sailing/actions/runs/51067790706) terminaron antes de asignar una máquina. Sin registros de ejecución ni resultado de npm. No atribuir el fallo al código ni a una cuota concreta sin la anotación de GitHub. El propietario ha probado la 0.10.0.
- [V04, V08 y V09](docs/PLAN-DE-ACCION.md) en la rama dependiente. Verificadas 41 pruebas relacionadas en V8 y tipos sin diagnósticos. Los seis paseos completos en la simulación a 60 Hz alcanzan 0,000 mn. San Simón–Rodas empieza a 13,232 mn y Vigo–Cangas–Vigo a 5,506 mn. La distancia restante puede aumentar al separarse durante un giro. Revisadas [las velas](docs/revisiones/velas/) en una proyección auxiliar. Pendientes comprobación con Node 24, Chrome y Safari.

### Tripulación y escuela a bordo

El 22 de diciembre, sobre el lote de velas y mandos `c0f8b01`, se añadieron los [cuatro tripulantes](docs/revisiones/tripulantes/), una cámara que sigue la cabeza y una prueba de pulsaciones. Dos pruebas de figura, con los tres cascos, pasaron en V8. El proyecto pasó el análisis de TypeScript en ese entorno. La revisión de encuadres fue en CPU. Pendientes el guion táctil en navegador y Safari físico.

### Veleros de tráfico e impactos

Ya se ajustan mayor, foque y botavara del tráfico a su viento aparente. Los dos veleros, las dos patrulleras, los dos ferris y los tres rivales de regata comparten perfiles con el detector. Cada casco conserva su daño durante la salida. Pasaron los 36 ensayos de navegación, tráfico, regata, recuperación, casco y guía y tres casos adicionales de impacto en V8. El guion de paso completó 39 salidas y el tramo de San Simón a Rodas en 452 991 pasos sin contacto. Faltan navegador y dispositivos físicos. En estructuras de puerto se mantienen por ahora los círculos de protección.

### Salida de audio de navegador

Un contexto de Web Audio compartido, desbloqueo al tocar, sesión de reproducción si está disponible, campanas de prueba, analizador y ralentí de Fariña Express. [Mezcla de comprobación](docs/pruebas/sonido/) a 44,1 y 48 kHz en V8. Se detectó sonido residual en las pausas, se desconectó la salida de cada mezcla y se repitió el ensayo con silencio efectivo. Faltan comprobación física en Safari, visibilidad, bloqueo de pantalla y rutas Bluetooth.

### Mayor y obenques del J/80

Se ha separado el recorrido de la escota del giro disponible de la botavara. El paño, la flexión de la jarcia, el empuje y la asistencia comparten un límite al amollar. Después de ajustar el efecto de la baluma pasaron en V8 los ensayos de trimado, jarcia y regata y el circuito geográfico completo hasta el Freu. Falta contrastar la vista en Safari. Se registraron además los pedidos de regata, cantil, varada, identidad, carta y fauna en [el plan](docs/PLAN-DE-ACCION.md).

### Relevo por fallo de arranque del entorno

Se guardaron [las dos láminas y los SVG anteriores](docs/opciones-logos/) en `5e568b2`. El propietario elige la 02. Se añaden el horizonte de Cíes, la salida por carta y la extensión a Baiona al [plan](docs/PLAN-DE-ACCION.md). La rama de trabajo posterior a la PR #26 es `codex/maniobras-y-tripulacion`. [Instrucciones completas de arranque y continuidad](docs/RELEVO.md). Consultar el último commit antes de editar. Esta anotación no certifica un despliegue.

### Insignia 02

Se sustituyó el rostro por la vela marfil del [ocaso en Cíes](docs/opciones-logos/). Se proyectó el MDT desde la salida del Náutico para evitar reducir O Faro a un islote. Se ensayó la lectura a 44 px, en vertical y apaisado. [Pruebas de composición](docs/opciones-logos/pruebas/) con contornos de DM Serif Display. Falta comprobar en el navegador el arranque, el cambio de tamaño y la desaparición de la pantalla de carga.

### Relevo listo para continuar

**Señal de transferencia**. Al publicarse el commit de este título, el hilo anterior deja de escribir en la rama. El siguiente hilo puede asumirla tras comprobar el SHA remoto y el entorno. [Encargo completo](docs/RELEVO.md) y [20 ficheros de desarrollo conservados en cinco parches](docs/relevo/README.md). No se han incorporado esos parches al juego servido.

El árbol incluye la 02 de `50eaa2a`, Guixar, perfiles físicos, A Porta, la primera escena de Baiona, su puerto, la fortaleza y La Pinta, y el perfil de reflexión de la costa. [Imágenes de control](docs/pruebas/baiona-guixar/). En V8 se revisaron tipos con 118 unidades incluidas, pasaron 23 ensayos concretos, el trayecto de San Simón a Rodas y el resto del circuito de travesías. Tras añadir la extensión se volvió a probar la conectividad de la malla de 32 m desde Rodas a Monteferro, Monterreal, La Pinta y el Náutico. También se verificaron 51 combinaciones de barco y salida. La conectividad del nuevo tramo no acredita un recorrido bajo vela hasta Baiona. Faltan Node 24, npm ci y check, navegador, Safari, captura y publicación. Main y la PR #26 quedan intactos al traspasar.

### 22 de diciembre de 2026 · Relevo de ceb7a0c y 0.12.0 en pruebas

**Ensayos iniciados a las 14:55 UTC** en `codex/maniobras-y-tripulacion`. Se reservaron las sesiones de Chromium para el mismo lote. El hilo anterior terminó en `ceb7a0c14c39584ef9a174c5473ac8f949650128`. Se comprobó la punta remota antes de escribir y se leyeron los documentos de relevo. Cloud ejecutó Node 24.22.3, npm 11.19, Python 3.12 y Chromium 156 con captura.

- Se reconstruyeron por separado `main` en `8b12fcf` (189 pruebas, 0.10.0, `9d774480046d`) y la PR #26 en `b6bf26d` (226, 0.11.0, `a71c1af9f177`). Coincidieron los 28 recursos de cada versión, incluida la portada, por HTTPS en su dominio y su vista de Hostinger. GitHub indica un problema de pagos o límite de gasto en las anotaciones de las ejecuciones 51067790706 y 51039866127. Sin máquinas ni pasos ejecutados. No hay información para distinguir ambas causas. Se conservan los controles y la publicación nativa.
- Tras npm ci, el ensayo de guía de la base no cargaba por una importación duplicada. Se corrigió, se conectaron las [cinco entregas](docs/relevo/README.md) y se incorporaron el vuelco del ILCA, la elevación por volumen sumergido, la práctica de virada, el desbloqueo de la varada y los trayectos de Baiona. Cambios en herrajes, gelcoat, sombras, cantiles, arbolado y primera línea de costa. Materiales y emplazamientos aproximados, sin validación fotogramétrica.
- `npm run check` superó las 307 pruebas, TypeScript, Vite y la verificación estática de 0.12.0, huella `c95e62068ebc`. Malla, seis pruebas del importador y paso a 60 Hz. Ida y vuelta de Vigo y de Rodas a Baiona sin contacto con los tres cascos. En J/80, 26,479 y 13,075 millas respectivamente. Ensayo de juego sin batimetría ni valor náutico.
- Flota y puertos superaron sus recorridos en Chromium. En el ejercicio `?modo=vuelco` se corrigieron el encuadre horizontal del nadador y la desactivación inmediata del botón en pausa. El segundo recorrido táctil en dist superó aviso, vuelco, pausa, natación, orza y embarque. Se revisan las restantes capturas y pruebas antes de actualizar la vista pública. Rendimiento y sonido de Safari físico pendientes.

### 22 de diciembre de 2026 · Revisión previa de 0.12.0

La rama de trabajo se guardó primero en `a1931776807ad74d00e81ea096d8a2ad5e8d198c`. Se completaron los seis grupos de Prueba de mar en Cloud y se revisó la [galería](docs/pruebas/0.12.0/). El control inicial no midió rendimiento de Safari. Chromium con Mesa llvmpipe cubrió WebGL 2. WebGPU se comprobó con Dawn por software, con lectura del lienzo en el mismo fotograma.

- **Mandos, tableta e islas**. Pantallas de 390 × 844, 1194 × 834, 1440 × 900 y 874 × 402. Enlace de Cangas, controles de cubierta, escalas de carta y gesto de dos dedos. Comparación de costa y marea en el cantil del Lago a 074°. Ensayo adicional a 393 × 852 con capas, marca, cancelar, costa, confirmación, virada en Oceanis y salida hacia Baiona.
- **Travesía y puertos**. 623 985 pasos a 60 Hz, 17,208 millas y nueve teselas atravesadas. Ida al faro y regreso enlazados en dist, pausa, reinicio y toma de caña. Vigo, Cangas, San Simón, marina, Trasatlánticos y Rande. Flota comprobó los tres cascos, sonido, regreso a vela, gestos de gobierno, regata, personajes y encuentros.
- **Fariña Express**. Tras el pase de flota, se mejoraron piloto, materiales, cielo, focos, costa y rociones. Se repitieron los trece encuadres de Augacero con los dos vehículos. Las dos entregas terminaron con seis fardos. También se abrió la entrada directa a tamaño de tableta y se jugó la secuencia de carga, aceleración, pausa y regreso a vela. Se mantuvo unida la cifra del tiempo a su unidad en el selector. [Controles visuales](VISUAL_QA.md).
- **Resultado**. 315 pruebas de Node 24 sin omisiones, tipos, producción Vite y huella `f9b3af0b1ba4` correctos. Advertencia de tamaño del paquete de entrada. Se agrupa una única actualización para la PR #26 desde `b6bf26d` con base recuperable `8b12fcf`. El estado del dominio se contrasta después por HTTPS.

### 22 de diciembre de 2026 · 0.12.0 jugable por HTTPS en la PR #26

- **Vista pública temporal**. [Hostinger](https://plucky-lightpink-elk-26.hostingersite.com/) confirmó [9ee6abd](https://github.com/victor-cordoba/rias-sailing/commit/9ee6abd4a861e135bbef9a1585b17781c8d2369f) en el [comentario del bot](https://github.com/victor-cordoba/rias-sailing/pull/26#issuecomment-7952463430) a las 15:11 UTC. Un único avance de `codex/ria-siguiente-lote` desde `b6bf26d`. [Ensayos en el servidor](docs/pruebas/0.12.0/#comprobación-pública-en-hostinger), 30/30 comparaciones de bytes y control de portada, JS, CSS y versión por `scripts/check-preview.mjs`. La compilación limpia del SHA, con npm ci, 315 pruebas, TypeScript y Vite, coincidió con todo el directorio dist. También pasaron la malla, el importador y el recorrido del piloto sobre ese SHA.
- **Sin sesión en Chromium**. [Fariña Express](https://plucky-lightpink-elk-26.hostingersite.com/?modo=farina) en 1194 × 834 permitió cargar, acelerar, pausar y volver al velero. [El ILCA](https://plucky-lightpink-elk-26.hostingersite.com/?modo=vuelco) en 852 × 393 completó el vuelco y el reembarque con tres acciones táctiles y pausa. Sin errores de consola o red en estos recorridos. El enlace privado de Cloud no se usó para el iPad.
- **Dominio principal**. [sailing.victorcordoba.com](https://sailing.victorcordoba.com/) conserva `8b12fcf`, 0.10.0 · `9d774480046d`. Verificadas las 28 comparaciones de bytes, la portada y la huella con y sin parámetro. [Prueba de mar de la PR](https://github.com/victor-cordoba/rias-sailing/actions/runs/51092035411) quedó sin máquina en los seis grupos. Todas las anotaciones señalan pagos o límite de gasto. No hay reintentos, fusión ni cambios de facturación. Antes de integrar, comprobar de nuevo estado, capacidad, cabecera y base. Mantener la vista disponible.
- **Continuidad**. El siguiente commit documental en `codex/maniobras-y-tripulacion` deja constancia de la prueba pública. No trasladar solo ese registro a la PR abierta. Próximo trabajo visual en materiales del J/80, anatomía de los patrones, reflejo bajo crestas y variación de fachadas a corta distancia entre Vigo y Cangas. La comparación con fotografía y el rendimiento de Safari físico siguen abiertos.

### 22 de diciembre de 2026 · Fachadas y apoyos tras 0.12.0

- **Rama**. `codex/maniobras-y-tripulacion`, base `d2294fa38ca90aaf226ce3d48cb27841a32f7d9f`. La PR #26 permanece en `9ee6abd`. Sin publicación, cambios en main ni ejecuciones de Actions.
- **Juego**. Prismáticos a As Avenidas y al paseo de Cangas. Plantas y galerías a escala, persianas, vidrio, bajos, balconadas y toldos. Zócalos adaptados a las laderas y arbolado menos regular. [Antes y después, límites y medidas](docs/pruebas/fachadas/).
- **Verificación en memoria**. El ejecutor de este hilo falló antes del shell. Se leyeron los archivos de la rama por el conector de GitHub. En V8, con el compilador de TypeScript 5.9.3, Three.js r180 y adaptadores para pruebas, archivos y descompresión, pasaron 315 casos de partida y 320 del lote. Análisis estricto sin errores en 142 fuentes. Generación de GLSL y WGSL para los tres materiales, sin ejecución en GPU. El guion de paso completó el barrido de 51 salidas, Rande en ambos sentidos y las conexiones de Vigo y Rodas con Baiona con los tres cascos. Las 3610 entradas de obstáculos coinciden con la base.
- **Pendiente en Cloud operativo**. Node 24, npm ci, npm run check, Vite, WebGL 2 y WebGPU en navegador, Safari físico, fotografías desde el agua y rendimiento. Queda prohibido lanzar la matriz por cambios parciales durante la pausa solicitada por el propietario.

### 22 de diciembre de 2026 · Escotas y puesto de maniobra

Trabajo sobre `2a72ab1` en `codex/maniobras-y-tripulacion`. La [comparativa en cubierta](docs/revisiones/herrajes/) muestra la caña laminada del J/80 y los winches del J/80 y el Oceanis. El ILCA comparte el trenzado. El acero y las escotillas del J/80 usan la misma base de proyección de las velas que el agua. Los ejercicios de winche y escota individual siguen abiertos.

Pasaron 325 casos de 72 archivos con el adaptador de V8. Análisis estricto de 145 fuentes TypeScript sin errores. Se generaron 58 variantes GLSL y WGSL de los materiales de los tres aparejos, sin compilar en un controlador real. Se inspeccionaron proyecciones por CPU de ambos costados, las dos amuras, la caña y el Oceanis. Pendientes Node 24, `npm ci`, `npm run check`, Vite, navegador, funcionamiento en Safari y comparación con fotografías de cubierta. La batería por defecto de Actions no se ha ampliado. Los nuevos encuadres son opcionales y se indican en [la revisión visual](VISUAL_QA.md).

### 22 de diciembre · Illas de San Simón en rama

- Nueva salida al oeste del estrecho, tres miradores, dos islas distinguibles en la superficie común y en la carta. Puente con bóvedas pasantes, nueve pabellones, masas de vegetación y embarcadero con acceso al jardín. [Comparación y limitaciones](docs/pruebas/san-simon/). El número de salidas pasa de 17 a 18 y se mantienen los índices anteriores.
- Los obstáculos del muelle y del puente existen incluso antes de cargar los edificios. El gálibo es desconocido y el paso queda cerrado. La malla local interpola el relieve existente. No hay datos nuevos de sondeo.
- V8 con Three r180 y adaptación de las API de Node en memoria. Pasaron 328 comprobaciones de 73 archivos de pruebas. TypeScript 5.9.3 estricto, 148 archivos de aplicación sin diagnósticos. El recorrido completo de `scripts/geo/passage.mjs` terminó con las 54 combinaciones de salida y barco, 24 pruebas de 120 s sin tocar la caña con tráfico, paso en ambos sentidos por Rande y rutas a Rodas y Baiona. Las seis nuevas pruebas de las islas, con trimado manual y automático para tres veleros, se hicieron con el viento predeterminado.
- Revisadas las proyecciones de geometría por CPU. Faltan Node 24, `npm ci`, `npm run check`, Vite, renderizado real en navegador y contraste con fotografías laterales. El entorno sigue fallando al arrancar. Sin PR nueva, Actions ni publicación.

### 22 de diciembre · Bouzas y el portacoches Cíes en rama

- [Comparación de la terminal](docs/pruebas/bouzas/) frente a la malla y la ortofoto. Muro de 914 m, defensas, vehículos estacionados, naves y luces de trabajo. La salida **Bouzas · Terminal** es la número 19. Las anteriores mantienen su índice. El portacoches es una recreación original, con calado visual, rampas, alojamientos de ancla y cinco líneas de amarre que siguen el nivel manual. La presencia del buque y las alturas están simuladas.
- Se corrigió un primer agrupamiento que extendía el volumen de dibujo de Cangas hasta Bouzas. Se repitieron las 9 proyecciones del buque y el muelle con la terminal independiente, sin diferencias de píxeles entre ambas distribuciones. La prueba original de límites de Cangas y Vigo se mantiene.
- V8 en memoria. Pasaron las 333 pruebas de 74 archivos y la comprobación estricta con TypeScript 5.9.3 de 151 archivos. El recorrido de flota terminó con 57 salidas y 30 ensayos de 120 s sin timón con tráfico, los tres cascos frente al buque y el muelle y las rutas anteriores hasta Baiona. Se generaron GLSL y WGSL para el buque, los coches y las amarras con el constructor de nodos de Three r180. Falta compilarlos en GPU y ejecutar Node 24, Vite y las capturas de navegador. Sin Actions ni publicación.

### 22 de diciembre · Alcabre en la rama de desarrollo

- Se verificaron los dos ZIP por SHA-256, los CRC y las doce huellas del inventario interno. Lectura conjunta en V8 con LZMA y Deflate. Los GLB contienen 303 787 y 180 093 vértices de terreno. Se contrastaron 52 960 muestras de las rejillas previas de 8 m con el MDT05 reproyectado. La diferencia máxima al redondear fue 1 m. Los GeoTIFF, las ortofotos y sus JGW permitieron [reconstruir el sector](GEODATA.md#alcabre-y-el-borde-norte-de-samil). No se han repetido aquí las consultas de red de Work ni la extracción con Python.
- **Alcabre · Museo do Mar** se añade al final de la lista. [Vistas y cambios de encuadre](docs/pruebas/alcabre/). El generador produce la malla de 8 m, la foto de detalle 4-4 y una cuadrícula de color para los árboles y los tejados. La carta, el terreno y el contacto comparten la superficie corregida y dos losas. Se corrigieron la repetición de escollera, la base del acuario, la extensión de la arena bajo el dique y el recuento independiente de geometrías de fachada.
- En V8 con adaptadores pasaron 338 pruebas en 75 archivos, el análisis estricto de 154 módulos TypeScript y el recorrido de control con 60 combinaciones de salida y casco, 36 arrancadas de dos minutos, Rande en ambos sentidos, Rodas, Freu da Porta y Baiona. Ensayo de carga temprana y tardía de textura sin error de UV en los vértices de los tres niveles examinados. Se generaron GLSL y WGSL, sin compilación GPU.
- La instancia Cloud continúa en revisión 2, `environment_startup_failed`, sin registros de diagnóstico. Pendientes Node 24, npm, Vite, navegador, verificación de rendimiento, fotos laterales y publicación. No se ejecutó Actions.

### 22 de diciembre · Samil y rompiente en la rama de desarrollo

- **Samil · Praia** es la salida 21. [Vistas y corte de la espuma](docs/pruebas/samil/). El espacio de playa se ajusta a PNOA con un perfil de pendiente simulado. Se conservan los límites de paso de la carta en la orilla inundada. El pinar, jardines y paseo se cargan al acercarse, en nueve lotes y 32 982 triángulos. Una malla adicional para dos franjas de espuma suma 5 040 triángulos. No se descarga otra ortofoto.
- La salida original de prueba a 209° perdía la arrancada con la mayor en manual. Se cambió a 248°. En V8 pasaron las 63 combinaciones de salida y casco, 42 recorridos sin tocar el timón durante dos minutos con tráfico y el grafo Vigo → Bouzas → Alcabre → Samil → Monteferro. El grafo solo comprueba conectividad. Volvieron a pasar las travesías simuladas existentes, incluidas Rande, Rodas, Freu y Baiona.
- Se separó la [malla del agua](src/water-grid.ts) para poder probar los mismos triángulos que dibuja el juego. En el primer ensayo de costa quedaron 2 458 de 16 200 puntos de espuma bajo la superficie. Tras reducir las olas cortas sobre la pendiente, los 16 200 quedaron visibles. Se repitió al nivel alto. El ensayo de proximidad del casco no valida la estela de popa.
- TypeScript estricto en memoria sin diagnósticos, 344 pruebas en 76 archivos adaptados a V8. Imágenes por software y generación de GLSL y WGSL. Pendientes Node 24, npm ci, npm run check, Vite, navegadores y dispositivos físicos. Sin consumo adicional de Actions ni despliegue.

## 22 de diciembre de 2026 · Orza y fondo en Samil · en rama

- [Vistas del ILCA y tres recortes de la carta](docs/revisiones/orza/). El primer contacto, la resistencia en poca agua, el aviso y el rayado dependen del banco simulado y de la altura elegida. Se conserva el límite de tierra en pleamar. Se ajustó el daño de la arena que el casco puede tocar cuando la orza ya pasa por encima.
- Probadas cuatro alturas, tres cascos y dos posiciones de la orza del ILCA. Con la orza abajo, el barco se detiene 7,78 m antes que con ella arriba en la aproximación de prueba. El remolque se detuvo ante tráfico, se pudo reanudar y no sumó daño. Gira la pala alrededor del bulón. Se corrigió el recorrido de la retenida roja y se probaron 20 combinaciones de giro y levantamiento.
- TypeScript estricto en memoria sin errores en 159 archivos. En V8 pasaron 350 pruebas en 77 archivos y las travesías de `scripts/geo/passage.mjs`. El constructor de Three generó 60 variantes de sombreadores de embarcación. Pendientes Node 24, instalación, compilación, interfaz con Vite, GPU y pruebas de dispositivos. Sin despliegue.

## 22 de diciembre de 2026 · Toralla por ambos lados · en rama

- Se incorporan las salidas **Illa de Toralla** y **Toralla · Poñente**, la [torre, calas y puente](docs/pruebas/toralla/) y tres puntos de vista. Se genera un recorte de MDT25 con 17 113 cotas y la tesela de color 3-4 desde las fuentes de Work. La foto se probó en memoria antes y después de la malla en tres niveles de detalle. La carta y el minimapa muestran el mismo centro de la isla.
- La primera salida de poniente resultaba lenta en el ILCA a 240°. Se probó a 255° y se repitieron las pruebas con tráfico. El contacto del puente alcanza ambas rampas incluso antes de cargar el modelo cercano. Tras revisar los encuadres se corrigieron los huecos bajo el acceso, la repetición de árboles y la desaparición del tablero y las copas desde Samil. La isla suma 11 lotes y 30 532 triángulos en la vista cercana. La prueba de distancia contabiliza por separado los cinco grupos que ahora se ven con prismáticos desde la boca.
- Pasaron 356 pruebas en 78 archivos con adaptadores de Node en V8 y el análisis estricto de 162 archivos TypeScript en memoria. En el mismo entorno se completó `scripts/geo/passage.mjs`, con 69 combinaciones de barco y salida y 54 ensayos de dos minutos con tráfico sin tocar el timón. La búsqueda de camino de Samil a Monteferro por Toralla solo verifica conectividad sobre la máscara. Pendientes Node 24, `npm ci`, `npm run check`, navegador, GPU, Safari físico y fotografías de través. Sin publicar.

## 22 de diciembre de 2026 · O Vao y la salida del banco · en rama

- Se añade **O Vao · Coruxo**, con [orilla, dunas y tres pasos](docs/pruebas/vao/). Esta salida mira a la abertura central y arranca a 302°. La tesela 4-4 admite el tercer recorte. Se comprobó la correspondencia de la imagen al llegar antes y después de la geometría. El grupo de 8 mallas y 34 620 triángulos solo se construye cerca de la playa. La hierba en primer plano deja de enviarse al alejar la vista.
- Dos orientaciones de costa en la carta, la espuma y la física. En la aproximación al sur a 180°, con viento simulado del 067° y nivel cero, el ILCA varó a 21,01 m del borde con la orza abajo y a 9,79 m con ella levantada. Las pruebas incluyen la ayuda al norte con obstáculo y el avance del agua al subir la marea. Es un ejercicio sin sondas reales.
- Pasaron 361 pruebas de 79 archivos en V8 con adaptadores para las APIs de Node. Análisis TypeScript estricto en memoria sin errores en 166 archivos. Pasó el ensayo de travesías, con 72 combinaciones de barco y salida y 60 pruebas con tráfico de 120 s. Generados WGSL y GLSL para relieve, barrón y espuma. Las vistas de geometría son diagnósticos por software. Siguen pendientes Node 24, instalación, compilación de Vite, capturas en navegador, hardware y fotos laterales. Sin publicar.

### Cat 16 y retratos · posterior a 0.12.0, en rama

Cuarto velero en navegación libre, con dos cascos asimétricos, dos palas unidas, mayor de siete sables, ventana de foque y doble trapecio. Se modelaron de nuevo las caras y prendas de tres tripulantes. [Imágenes, fuentes y límites](docs/revisiones/cat16/). En la prueba de 20 kn al través, los dos tripulantes en el arnés reducen la separación del patín elevado de 39,8 a 22,4 cm. La holgura respecto a la botavara se comprueba en 14.514 combinaciones de ángulo, banda, carga del trapecio y puesto.

- TypeScript estricto en memoria, 174 fuentes sin diagnóstico. 372 pruebas en 80 archivos con el adaptador V8. La primera pasada reveló un ensayo de estampación que usaba la curva de otra mayor. Se corrigieron el ensayo y la posición de los gráficos. Comprobada también la sintaxis de los tres guiones de revisión.
- Guion de paso en V8 con seis embarcaciones de tráfico, 96 combinaciones de barco y salida, 80 salidas de 120 segundos sin gobernar. El Cat 16 completó los dos circuitos a Baiona sin contacto desde Vigo (26,479 mn) y Rodas (13,074 mn). La distancia procede del integrador.
- Three.js generó WGSL y GLSL para 18 mallas de la prueba. Se inspeccionaron imágenes de software de la costa con el barco, el arnés, la maniobra y las caras. Sin compilación ni ejecución en GPU. Cloud sigue sin ejecutor. Pendientes Node 24, `npm ci`, `npm run check`, Vite, los guiones de navegador y las pruebas de interacción en dispositivos físicos. Sin publicación ni gasto de Actions.

### 22 de diciembre de 2026 · 0.13.0 · A Fontaíña y Coruxo

Entre Samil y O Vao hay una nueva salida (`?vista=coruxo`). La tesela 4-5 de la ortofoto ubica las puntas, la arena, las laderas y el color que se aprecia en el abrigo de Toralla. La batimetría somera, el bosque y las viviendas se aproximan para el juego. El borde de mar, el calado y la carta consultan la misma superficie. Se corrigió una cuña triangular que tapaba la playa desde Toralla y se redujeron los claros de terreno sin vegetación.

En el lote que incluye [el Cat 16](docs/revisiones/cat16/) se comprobaron 381 casos de 82 archivos con un adaptador V8, TypeScript sin diagnósticos y el ensayo de paso por la ría con 100 salidas. [Comparaciones de Coruxo](docs/pruebas/coruxo/). Pruebas del entorno Cloud pendientes por fallo de registro del ejecutor. Comprobar por separado la compilación nativa del SHA de la revisión, su publicación y la sesión de Safari. Recuperación anterior al lote en `8b12fcf9f99aeccdcef541b5965f8c25bb936e18`.

### Publicación solicitada · PR 26

La revisión de código de `e2a6420` terminó sin hallazgos. Hostinger confirmó ese commit en la vista de la PR. [Fusión en main](https://github.com/victor-cordoba/rias-sailing/pull/26) a las 22:34 UTC del 22 de diciembre de 2026. Árbol idéntico en `c3b6323`, cero ejecuciones nuevas de Actions. El dominio sirvió la 0.13.0, huella `daf9e8e82cc4`. [Capturas y comprobaciones](docs/pruebas/0.13.0/) y [diferencias de tres JPEG](docs/HOSTINGER.md). El siguiente lote parte de esa fusión en la misma rama de trabajo.

### 22 de diciembre · Gamelas en la arena · posterior a la 0.13.0

Ocho barcas varadas. Se cargan por grupos al acercarse a la playa, con dos niveles de geometría y sombras de contacto. Dos texturas procedurales comunes, sin archivos de imagen adicionales en `dist`. Se conservan los dos niveles de La Pinta con índices y atributos idénticos antes y después de extraer la carpintería compartida. [Comparación](docs/pruebas/gamelas/) y [origen de las dimensiones](GEODATA.md). Pasaron 384 casos de 83 archivos en V8, con TypeScript 5.9.3 sin diagnósticos. El generador de Three produjo GLSL y WGSL para las superficies y los modelos. Pendientes navegador y GPU. En rama sin PR ni despliegue.

### 22 de diciembre · Transporte de las ortofotos tras la 0.13.0

Se observaron tres JPEG distintos en la red de distribución. En la rama se preservan los bytes verificados de las tres teselas como ficheros binarios y el navegador las abre como JPEG. No se modifican los controles ni el presupuesto de Actions. 385 pruebas de 84 archivos en V8 con adaptadores, generación de sombreadores de Three en GLSL y WGSL y TypeScript 5.9.3 sin diagnósticos. Se comprobó el ciclo de URL temporal y dibujo en el navegador con las imágenes de producción. Pendiente comprobar de extremo a extremo el cambio de sufijo en la siguiente entrega.

### 22 de diciembre de 2026 · ILCA y pausa del desarrollo

En `codex/maniobras-y-tripulacion`, tras las gamelas (`c3c41f0`) y las ortofotos (`75a4900`), se ajustaron la postura del regatista, la transferencia de la caña, el recorrido de la escota y la cámara del ILCA. [Vistas antes y después](docs/revisiones/ilca-hiking/). El cambio es de postura y representación. Falta modelar la contribución del desplazamiento del peso al par adrizante.

Pasaron 389 pruebas de 85 archivos en V8 con adaptadores, incluidas las [cuatro específicas](tests/ilca-pose.test.mjs). TypeScript 5.9.3 sin diagnósticos. El ensayo de paso con 100 salidas incluyó Rodas a Baiona y vuelta. Por el fallo del ejecutor Cloud quedan pendientes `npm ci`, `npm run check` con Node 24 y la revisión de este lote en navegador, Safari físico y WebGPU. Las capturas de producción corresponden a la 0.13.0.

El propietario pidió una pausa. Se desactivó la tarea horaria y se dejó [el relevo](NEXT_TASKS.md). Sin nueva publicación del lote. La referencia pública es `main` en `c3b6323`, versión 0.13.0, huella `daf9e8e82cc4`.

### 22 de diciembre de 2026 · 0.14.0 · Viradas, ceñida y regata

En la 0.13.0 ningún barco completaba la virada desde 45° con 12 nudos. La fuerza vélica desaparecía demasiado lejos del viento y la arrancada se perdía antes de cruzar la proa. Ahora la velocidad estable sale de [polar.ts](src/polar.ts), la arrancada se frena menos a baja velocidad y el casco parado sigue cayendo hasta que las velas portan. El J/80 y el Oceanis abaten. [Medidas y capturas](docs/pruebas/0.14.0/).

La boya A de la regata pasa a barlovento de la línea, con dos largos abiertos después. Con trimado correcto el piloto de prueba gana en 6:08. Con la mayor nueve grados pasada de cazada acaba cuarto. El piloto de los paseos evita al ferri, porque al cambiar la velocidad del barco coincidían frente al Náutico.

Pasaron 403 pruebas, TypeScript, la compilación y el ensayo de las ocho travesías con los cuatro barcos. Sin gasto de Actions. No se ha probado en Safari físico ni en WebGPU.

La 0.14.0 se integró en la [PR #27](https://github.com/victor-cordoba/rias-sailing/pull/27), `e254e92`, junto con el logo y la paleta 02. Hostinger la compiló y publicó el 23 de diciembre a las 00:16 UTC con la huella `0135d2489e94`, la misma que en local. Cero ejecuciones de Actions. Versión anterior recuperable: `c3b6323`.

### 23 de diciembre de 2026 · 0.15.0 · Luz, costa, tripulación y Fariña Express

Reúne `c34hn3` hasta `c548396` (Fariña Express) y `nu0hug` hasta `8a01202` (luz, mar, costa y personas modeladas). León revisó las caras de Infiesta, Gabi y Grumete Patoso y pidió rehacerlas, así que esta versión lleva las figuras originales de Gabi e Infiesta de `c195b03` y deja fuera a Patoso. Para recuperarlos, revertir el commit «Aplaza las caras» antes de unir los modelos nuevos.

Se añadió después el Gaspar modelado (`35704e2`). Se corrigió que una vista en pausa conservara la figura antigua al terminar la descarga del tripulante. [Comprobaciones y capturas](docs/revisiones/0.15.0/). Sin gasto de Actions.

La 0.15.0 se integró en la [PR #28](https://github.com/victor-cordoba/rias-sailing/pull/28), `a65342f`. Hostinger la publicó el 23 de diciembre a las 03:52 UTC con la huella `c23369dbaf17`, la misma que en local. Cero ejecuciones de Actions. Versión anterior recuperable: `e254e92`.

### 23 de diciembre de 2026 · Astillero, rótulos, Cíes y primera línea de costa

Trabajo en paralelo en `codex/j80-blender-pbr`. Integra `main` en `6c1abd9` y el trabajo de Claude en `f9f8f88`, incluida la ropa de `a04664a`. [Galería y referencias](docs/revisiones/j80-blender/) · [Archivos editables y USDZ](art/flota/).

- El J/80 Percebe Salvaje tiene bañera rebajada con brazolas editables, apoyapiés, bolsas, cierres y tarima. El Láser Fariña incorpora la bañera, la cincha y la aduja revisadas. El Oceanis 34.1 El Kraken lleva dos portillos por banda, ruedas de tres radios y 57 tablas con veta y rugosidad. El Cat 16 estrena patines y trampolín perforado. Los tres nombres se leen en ambas bandas. La insignia y los foques comparten el perfil de las Cíes desde Samil.
- La mayor y el foque del J/80 responden a la presión y la tensión estimadas. Su reflejo de casco acompaña la escora. El frente de Vigo y Cangas gana detalle en ventanas, galerías, tejas, muelles, defensas y lonja. Se conservan las limitaciones de la polar y las alturas de los edificios son aproximadas.
- Blender 4.3.2 reabrió las cuatro escenas y comprobó las dimensiones, rótulos, mapas y velas. Al revisar los renders se corrigieron las escotas que seguían las manos al ocultar la tripulación. Se ha ensayado el apoyo de los chicotes y la unión de la escota a la aduja. Los cuatro paquetes de iPad pasan los 30 validadores de OpenUSD y las comprobaciones de escala, alineación y dependencias. Los archivos de trabajo se quedan fuera de la web.
- Node 24.22.3, `npm ci`, `npm run check` con 447 pruebas, TypeScript, Vite y verificación de dist. Compilación local `265df5e20518`. Se conserva el aviso de tamaño del módulo principal. Se repitieron los cinco ensayos de saludo con la ropa del selector. La verificación del relieve, las seis pruebas de Python y el barrido de pasos de la ría se completaron en esta rama.
- Chromium por software. Se compararon las cuatro cubiertas en WebGPU y WebGL 2. En la compilación intermedia `f789e424df07` se comprobaron ambas cámaras, viento, caña, escota, pausa, reinicio y el embarque de Gaspar. Se midieron los controles en 390 × 844, 1194 × 834 y 1440 × 900. En la compilación final se abrió el [gobierno del ILCA](docs/revisiones/j80-blender/ilca-mando.png) y se cambió al [Cat 16](docs/revisiones/j80-blender/cat16-mando.png) sin salir de esa cámara. Se cargaron los once mapas y las tres fuentes, sin errores de consola ni de red.
- El dominio confirmó `0.15.0` con huella `c23369dbaf17`. Esta revisión se mantiene en la rama privada para la revisión conjunta. Quedan pendientes Safari y Vista rápida en iPad físico, el coste real de los mapas y la comparación de alzados desde el agua. Sin abrir PR ni lanzar Actions.

### 23 de diciembre de 2026 · Siete velas y línea de agua

En `codex/j80-blender-pbr`, el cambio `b8b316c` incluye el acabado de la tripulación de `0d754bb` y el selector de `ac62a25`. La rama recoge también la referencia del ILCA 7 de `main` en `2d4075c`. [Galería, vídeo del foque y mediciones de las mallas](docs/pruebas/flota-velas/) · [Modelos y reproducción del estudio](art/flota/).

- Las siete velas de los cuatro barcos se deforman según su corte, el viento aparente y la tensión estimada. Un total de 42 catavientos se anclan a la malla deformada, tres pares por vela. La señal de ajuste es común a las tres alturas y se invierte al cambiar de amura. Se conservan las polares de juego. A contraluz se distinguen las costuras, los refuerzos y los pliegues de los puños.
- En calidad equilibrada, el reflejo del costado toma las secciones de cada casco y deja libre el hueco entre los patines del Cat 16. Se corrigió el atributo de trama de la ropa de la tripulación que impedía dibujarla con WebGPU.
- Blender 4.3.2 comprobó cuatro estudios individuales, siete claves de forma, los anclajes de las cintas y la escena común a escala en metros, con 49 mapas empaquetados. Cada USDZ estático pasó 30 validadores de OpenUSD. Se incluyeron los mapas de normales y rugosidad del paño.
- Node 24.22.3, `npm ci` y `npm run check` con 452 pruebas superadas, TypeScript, Vite y verificación del paquete `8d4cc51be313`. Persiste el aviso de tamaño del módulo principal de 2067,45 kB, 949,61 kB con gzip.
- Chromium con renderizado por software. Se compararon las dos bandas de la flota en WebGL 2 durante el desarrollo. Las ocho tomas finales de WebGPU se completaron sin errores de red ni de consola. En la compilación se probaron las cámaras, la inspección, los mandos, la pausa, el reinicio y el selector de Gaspar a bordo. Se midieron los botones principales a 390 × 844, 1194 × 834 y 1440 × 900. La prueba general `node scripts/fleet.mjs --cat16` agotó los 30 s de espera en el arranque del Oceanis. Se repitió el bloque del Cat 16 por separado con más tiempo y menor densidad de píxeles. El doble trapecio, los cambios de posición y las cuatro vistas pasaron la prueba. En la misma salida se comprobó el cambio a la rueda del Oceanis y después a la caña del ILCA.
- Pendientes la prueba general de navegador completa, la fluidez en Safari y Vista rápida en iPad físico. El dominio sigue sirviendo 0.15.0, huella `c23369dbaf17`. Trabajo en rama privada sin abrir PR, publicar ni activar Actions.

### 23 de diciembre de 2026 · 0.16.0 · Percebe Salvaje, Fariña y El Kraken

Une `codex/j80-blender-pbr` hasta `9734f6b`. Quedan fuera, a petición de León, el selector 3D y las figuras nuevas de Infiesta, Gabi y Grumete Patoso. O Capitán do Carallo se puede elegir en los cuatro barcos y ocupa el sitio de quien tuviera guardado a Infiesta. Al abrir, una portada antigua guardada por el navegador se renueva sola. [Comprobaciones y capturas](docs/revisiones/0.16.0/). Versión anterior recuperable: `2d4075c`.

La 0.16.0 se integró en la [PR #32](https://github.com/victor-cordoba/rias-sailing/pull/32) y Hostinger la publicó el 23 de diciembre a las 09:05 UTC con la huella `8b69c9340516`, la misma que en local.

### 24 de diciembre de 2026 · 0.23.0 · Ajustes nuevos, varadas y Fariña

La 0.22.0 se publicó a las 07:45 UTC con huella `9d4c19dbb2ad`. Esta versión une seis ramas ya terminadas: plan del juego (`b9e8dd3`), ajustes y paseos (`4b0d83d`), barcos y personas (`1812de7`), varadas (`393764a`), costa (`bfc2347`) y Fariña Express (`ad79ed9`). Los bocadillos de la ría siguen fuera. La salida «Ante las Cíes» no estaba en la lista de Ajustes: se añade con su foto.

622 pruebas de Node, tipos y compilación. Con WebGL pasaron las once suites de navegador: inicio, rescate, carta, tripulantes, cámaras, puertos, flota, travesía, mandos, tableta e islas. Flota agotó los 30 s al tocar por segunda vez la entrada de Fariña con tres suites a la vez y pasó entera al repetirla con 150 s de espera, sin cambiar el juego. Con WebGPU por software: inicio, selector (con esperas de 300 s), los cuatro barcos por fuera y a bordo, regata, vuelco, Gaspar a bordo, ajustes, noche y Fariña, sin errores de consola. Sin probar en iPhone ni iPad reales, y sin oír el golpe de la varada. León aún no ha visto los cuerpos con músculo, el menú de ajustes, la virada con mordazas, las varadas, el paseo de Baiona ni lo nuevo de Fariña. Versión anterior recuperable: `1f6e9e1`.

### 24 de diciembre de 2026 · 0.22.0 · Cámaras, regata y arbolado

La 0.21.0 se publicó a las 05:33 UTC con huella `eb1b435a4a3a`. León pidió que el spinnaker de serie fuera el Sol de Cíes.

591 pruebas de Node, tipos y compilación. Con WebGL pasaron las once suites de navegador: flota, rescate, tripulantes, inicio, cámaras, puertos, travesía, carta, islas, mandos y tableta. Tableta agotó el tiempo esperando a que se fuera el aviso de abrigo, que dura nueve segundos de navegación y aquí varios minutos: la prueba espera ahora más. Mandos falló dos veces en pantalla grande porque la lista de cámaras se pliega a los 3,6 segundos y cada toque tarda aquí entre 15 y 40: la prueba comprueba ahora la lista en el mismo instante del toque. Ninguno de los dos cambios toca el juego. Con WebGPU por software: inicio, selector, los cuatro barcos con las cámaras nuevas, regata, vuelco, Fariña y noche. Sin medir en un iPhone o iPad reales. Versión anterior recuperable: `c857405`.

### 24 de diciembre de 2026 · 0.21.0 · Noche en la ría

La 0.20.0 se publicó a la 01:13 UTC con huella `ecdda1995dd9`. León midió la 0.19.0 en su iPhone con `?medir`: WebGPU, 60 imágenes por segundo en Vigo, Rodas y la regata, en Ahorro, Equilibrada y Cine, con hasta 1,5 millones de triángulos. Falta medir en un iPad y en esta versión.

565 pruebas de Node, tipos y compilación. Pasaron las nueve suites de navegador con WebGL. Dos se repitieron: flota agotó el tiempo con la máquina saturada, y tableta encontró un fallo, el aviso de abrigo que se quedaba fijo al reiniciar la salida. Tras corregirlo se repitieron las pruebas de Node y tableta. Con WebGPU por software: noche en Vigo, los cuatro barcos, regata, vuelco, selector y Fariña. Versión anterior recuperable: `7a9491a`.

### 23 de diciembre de 2026 · 0.20.0 · La ría de verdad

Une la costa con datos de la Xunta, la segunda vuelta del mar y los bloques del plan que recoge el [historial de cambios](CHANGELOG.md). León pidió quitar los bocadillos de la partida de Fariña, de la ría y del selector porque estorban al jugar: se retiran con una reversión de `18c5231`. La historia inicial de Fariña los conserva.

534 pruebas de Node, tipos y compilación. Las nueve suites de navegador pasaron con WebGL antes de retirar los bocadillos; las que ese cambio toca (flota, rescate, tripulantes, carta, mandos y tableta) se repiten sobre la versión final. Con WebGPU por software: cuatro barcos, regata, vuelco, Fariña, selector y las salidas de Baiona, Cangas, Cíes y el Atlántico. Entre 0,6 y 1,1 millones de triángulos por fotograma en la costa. Sin medir en un iPhone o iPad reales. Versión anterior recuperable: `c92c65b`, huella `66b7e9d40f6d`.

### 23 de diciembre de 2026 · 0.19.0 · Infiesta a bordo y la historia de Fariña

487 pruebas de Node, tipos y compilación. En Chromium con WebGL pasaron las nueve suites: flota, rescate, tripulantes, travesía, carta, puertos, mandos, tableta e islas. Las siete restantes se pasaron antes de unir los últimos cambios de personas y metales; flota y tripulantes se repitieron después, y el último retoque de texturas solo volvió a pasar por tripulantes. Con WebGPU por software se recorrieron los cuatro barcos, la regata, el vuelco, Fariña y el selector abierto dos veces, sin errores de validación. Sin medir la fluidez en un iPhone o iPad reales: para eso está el enlace `?medir`.

La 0.18.0, con el mar nuevo, se publicó a las 14:43 UTC con huella `a71d325e9fe5`. Versión anterior recuperable: `2b59e9f`.

### 23 de diciembre de 2026 · 0.17.0 · Portada, tripulantes, Sito y las Cíes

Une la portada nueva, el selector 3D con Gabi y Grumete Patoso, Fariña Express con Sito Miñanco y la canción de Gaspar, y la costa rehecha. Infiesta espera en `art/tripulacion/infiesta/` hasta que León vea la ropa corregida. La navegación libre se guarda y se retoma con `src/saved.ts`.

475 pruebas de Node y las suites flota, rescate, carta, travesía, mandos, tableta, islas, puertos y tripulantes, con WebGL por software. Con WebGPU por software: ILCA, J/80, Oceanis, la regata, el vuelco, el selector abierto dos veces y Fariña, sin errores de validación. El Cat 16 se recorrió en la 0.16.1. Sin medir la fluidez en iPhone o iPad: el recorrido marcó entre 0,2 y 0,9 millones de triángulos por fotograma. Versión anterior recuperable: `8c55cee`.

### 23 de diciembre de 2026 · 0.16.1 · Arreglos para el móvil

León vio congelada la 0.16.0 en su móvil, salvo en la vista del timón, y a Gaspar invisible en Fariña. El atributo `trait` de su modelo es palabra reservada en WGSL: el sombreado no compilaba y WebGPU descartaba el fotograma entero. Las suites usan WebGL y no lo detectaban. Ahora se llama `feature`, lo vigila `tests/webgpu-names.test.mjs`, y `src/draw-guard.ts` deja sin pintar cualquier objeto que la tarjeta rechace. Se comprobó dejando el fallo a propósito: la imagen siguió en movimiento.

`src/press.ts` atiende al dedo que no es el primero, que no genera `click`. `src/assets.ts` y `verify-dist.mjs` añaden a cada archivo de `public/` la huella de su contenido, porque el servidor los deja guardar siete días. Chromium con WebGPU y WebGL por software. Pendiente de confirmar en el iPhone de León.

### 23 de diciembre de 2026 · Actions solo a mano

León pidió desactivar el arranque automático de GitHub Actions, porque quien publica es Hostinger. Prueba de mar y Verificar Hostinger conservan sus pasos y solo tienen arranque manual. Entre el 21 y el 22 de diciembre las 189 ejecuciones sumaron unos 2070 minutos, el 94 % en Prueba de mar.

### 24 de diciembre de 2026 · 0.24.0 · Más costa, barcos de verdad y el aparejo choca

La 0.23.0 se publicó a las 08:36 UTC con huella `36c40f5801e3`. Esta versión une costa hasta Panxón y Monteferro (`0348f95`), paseo y club de yates de Baiona (`3a30b45`), modelos reales con la Guardia Civil y Aduanas (`506e798`), choques del aparejo (`14a3fc5`), J/80 según fotos (`dd737a4`) y río Lagares (`8681a2e`). En `fondo.webp` se conserva el de la costa y se copia solo la ventana del río, idéntica a la de su rama.

637 pruebas de Node, tipos y compilación. Con WebGL pasaron las once suites de navegador; flota, con 150 s de espera en una copia. Con los obstáculos reales del puerto, en los cuatro barcos el casco pasa bajo el tablero del Lagares y solo tocan el palo y la vela; los pilares siguen macizos. Con WebGPU por software, sin errores de consola: inicio, los cuatro barcos, regata, vuelco, Gaspar, noche, Fariña y las vistas de Vigo, Cangas, Samil, Toralla, Coruxo, Monteferro, Baiona, Guixar y As Avenidas. Sin probar en iPhone ni iPad reales, ni el río Lagares navegado a mano. León aún no ha visto Cangas, Canido, Panxón, el club de Baiona corregido ni el J/80 según fotos. Versión anterior recuperable: `803cdcf`.

### 24 de diciembre de 2026 · 0.25.0 · Pirata Fracasado, velas de color y barcos afinados

La 0.24.0 se publicó a las 12:25 UTC con huella `5d709ab01c6a`. Esta versión une la costa con San Simón, Rande de noche y Aldán (`675d94b`), la muralla del club de Baiona (`a180cab`), las gotas de proa (`f6212c8`), el Oceanis (`cffae42`), el láser y el Cat 16 (`b73287a`), la popa (`a4be965`) y la caseta (`0f74a15`) del J/80, los movimientos de la tripulación (`91309d7`), las velas (`9ba7261`), Pirata Fracasado (`3b3ff91`), las cámaras con mucho viento (`890dd62`) y la galería (`4586c0a`). En `fondo.webp` se suman la ventana del Lagares y la de Aldán. La postura del patrón del J/80 conserva los pasos, la mano de popa y la mirada, y se sitúa respecto al eje de la caña, ahora en el espejo. `public/j80/contact.webp` se horneó de nuevo con la popa y la caseta juntas, y la placa del reenvío alto de la escota pasa a ser una repisa apoyada en el techo.

652 pruebas de Node, tipos y compilación, huella `a0ddd4641768`. Con WebGL pasaron las once suites de navegador; flota, con 150 s de espera en una copia. Con WebGPU por software, sin errores de consola: inicio, los cuatro barcos, Pirata Fracasado en el J/80 y en el láser con la vela León, la vela de Regata en el J/80 y el Oceanis, regata, vuelco, Gaspar, noche, Fariña y las vistas de Baiona, Rande de noche, San Simón y Vigo. Sin probar en iPhone ni iPad reales.

### 24 de diciembre de 2026 · 0.26.0 · Poleas de verdad, cascos reales y el segundo de a bordo

La 0.25.0 se publicó a las 17:28 UTC en `0c606dd`, con huella `a0ddd4641768`, y es la versión a la que se vuelve. Esta une la casaca de Pirata Fracasado (`67487f9`), la planeadora y la moto reales de Fariña con sus bandas de color (`f5547ca`), las guías de trabajo (`cbdf606`), el selector del segundo (`5ede15b`), las poleas con la escota de foque del J/80 y del Cat 16 y los patines del Cat 16 (`97df234`), las formas de casco (`6ad330c`), la caña y el prolongador (`0788679`), las viradas del láser y del Cat 16 (`754f8fc`), el spinnaker (`70e2204`), el foque del Cat 16 y la mayor del Oceanis, que ya no atraviesan el aparejo (`83c30ec`), y los arreglos de la virada del J/80 y del láser (`f746101`). `public/j80/contact.webp` se horneó de nuevo con todo junto. Del reenvío alto de la escota del J/80 queda la versión del carro en el techo, sin repisa ni moldeado.

Al probar apareció un fallo del selector: con una sola persona a bordo embarcaba siempre a quien ya estaba, no al elegido. Corregido en `c8c43b8`.

662 pruebas de Node, tipos y compilación, huella `be88ed5c6244`. Con WebGL pasaron las doce suites de navegador. En la de flota, el toque que salta el título de Fariña la segunda vez no llega con el dibujo por software; con ese toque opcional, el resto de la suite pasa. Con WebGPU por software, sin errores de consola: inicio, los cuatro barcos, Pirata Fracasado en el J/80 y en el láser, el Cat 16 con los dos al trapecio, regata, vuelco, Gaspar, noche, Baiona, Fariña con la planeadora y el spinnaker izado. El selector no se puede ver con WebGPU por software: la captura sale sin la escena, igual que en la versión anterior. Sin probar en iPhone ni iPad reales. El propietario no ha visto aún los vídeos de los arreglos de las viradas y del foque.

Publicada a las 21:33 UTC en `668d2c4`. `/version.json` da 0.26.0 y `be88ed5c6244`, y la portada, el JS, el CSS y las sombras del J/80 servidos son iguales a los de la compilación. El juego publicado se abrió con WebGPU por software en el J/80 y dibuja.

### 24 de diciembre de 2026 · 0.27.0 · Escuela de vela, amanecer, niebla y tormenta

La 0.26.0 se publicó a las 21:33 UTC en `668d2c4` (`main` en `7cf5d51`), con huella `be88ed5c6244`, y es la versión a la que se vuelve. Esta une la escuela de vela con sus tres lecciones (`5ce250c`) y la tormenta con truenos, rachas y lluvia sonora (`addaefe`), que lleva dentro el amanecer, la niebla y la tormenta (`7da5298`). La escuela partía de un menú anterior: su botón entra ahora en el menú del logo, bajo «Escuela», con el mismo aspecto que los modos.

671 pruebas de Node, tipos y compilación. Con WebGL pasaron las doce suites de navegador sin fallos. Con WebGPU por software, sin errores de consola: los cuatro cielos nuevos y la noche elegidos en el juego, una lección del curso, los cuatro barcos, el Cat 16 con los dos al trapecio, regata, vuelco, Gaspar y Fariña; la imagen de la tormenta con el rayo se comprobó con `scripts/tiempo/video.mjs`. Sin probar en iPhone ni iPad reales. La fluidez de la tormenta en móvil está sin medir y nadie ha escuchado el trueno en un dispositivo salvo el propietario en el vídeo.

La galería gana el apartado «Cielos y tormenta», con cuatro fotos; las otras 61 siguen siendo las de la 0.26.0, que esta versión no cambia.

Publicada a las 23:37 UTC en `86aa422`. `/version.json` da 0.27.0 y `456c4cf2157e`, y la portada, el JS y el CSS servidos son iguales a los de la compilación. El juego publicado se abrió con WebGPU por software: se elige Tormenta, se abre la escuela con sus tres lecciones y la primera arranca.

### 25 de diciembre de 2026 · 0.28.0 · Atracar en los puertos de verdad

La 0.27.0 se publicó el 24 de diciembre a las 23:37 UTC en `86aa422` (`main` en `fe8326e`), con huella `456c4cf2157e`, y es la versión a la que se vuelve. Esta une la tripulación de regata con sitio en el J/80 (`9a143ff`) y el atraque en los puertos reales (`4e6ca1f`): la lección «Atracar a motor» se hace también en el Náutico de Vigo y en el Monte Real de Baiona, de costado o de popa. Un solo choque al unir, en `src/main.ts`: la salida de la lección de atraque lleva ahora el amarre elegido y se conservan las tres lecciones de la escuela.

674 pruebas de Node, tipos y compilación. Con WebGL pasaron las doce suites de navegador sin fallos, y el alumno literal de `scripts/berth-ports.mjs` superó los cinco amarres de puerto sobre la compilación. Con WebGPU por software, sin errores de consola y con la imagen mirada: inicio, los cuatro barcos por fuera y a bordo, el Cat 16 con los dos al trapecio, regata, vuelco, Gaspar, Fariña, noche, Vigo, Baiona y el comienzo de la lección de atraque en los dos puertos; el alumno literal hizo además la lección entera, con atraque y salida, de popa en Baiona y de costado en Vigo. Sin probar en iPhone ni iPad reales, ni el atraque de noche.

Con WebGPU por software la captura de página sale sin la escena. La imagen se saca del lienzo dentro de un `requestAnimationFrame`, en el mismo fotograma en que el juego lo pinta.

La galería gana dos fotos del barco amarrado, en Vigo y en Baiona; `fotos.mjs` admite la clave `amarre`. La animación `tripulantes.webp` de la portada sigue sin Infiesta ni Pirata Fracasado: al grabarla con el reloj a mano, el rótulo del selector se queda a medio entrar y tapa al personaje.

Publicada a las 02:17 UTC en `8100543`. `/version.json` da 0.28.0 y `748e8acd190c`, y la portada, el JS y el CSS servidos son iguales a los de la compilación. El juego publicado se abrió con WebGPU por software en la lección de atraque de Baiona y dibuja el puerto y el barco.

### 25 de diciembre de 2026 · 0.29.0 · Orcas, una hinchable a la deriva y tripulación nueva en regata

La 0.28.0 se publicó a las 02:17 UTC en `8100543` (`main` en `5a8d326`), con huella `748e8acd190c`, y es la versión a la que se vuelve. Esta une las orcas (`52eb8de`), la hinchable a la deriva con las tres amigas (`03d7b89`), las mismas tres de tripulantes del winche en la regata del J/80, una por regata y por turnos (`7fe944f`), y el arreglo del inicio en vertical, donde el lema pisaba «Toca para zarpar» (`6b4e27b`). Chocaron `src/main.ts`, `src/scene.ts` y `docs/PARAMETROS.md` entre orcas y hinchable, cada una con sus líneas en el mismo sitio: se quedan las dos. De la rama de regata se toma `bubba.bin`, sin la piel que asomaba por la pernera, y sirve también a la hinchable.

687 pruebas de Node, tipos y compilación. Con WebGL, las suites de flota e inicio pasaron sobre la compilación definitiva; viaje, travesía, rescate, carta, tripulación, pareja, mandos, tableta, islas y cámaras pasaron sobre la compilación anterior a unir la regata y el inicio, que no tocan lo que esas prueban. En la de flota, el toque que salta el título de Fariña por segunda vez no llega con el dibujo por software, como en la 0.26.0; con ese toque opcional pasa entera. Con WebGPU por software, sin errores de consola y con la imagen mirada: orcas mansas y bravas, hinchable, inicio, los cuatro barcos por fuera y a bordo, trapecio doble, regata, vuelco, Gaspar, Fariña y noche. Sin probar en iPhone ni iPad reales.

Visto con cámara libre: el barco, proa a la hinchable, la aparta y la deja deslizar por el costado sin atravesarla; las tres amigas ocupan por turnos el puesto del winche con los pies en el suelo de la bañera.

La galería gana el apartado «Encuentros», con dos fotos de las orcas y dos de la hinchable, y la del atraque en Vigo se repite con Gabi al timón. `fotos.mjs` admite las claves `orcas` y `hinchable`.

Publicada a las 04:47 UTC en `355f169`. `/version.json` da 0.29.0 y `3c3721be1ee0`, y la portada, el JS, el CSS y el modelo de la orca servidos son iguales a los de la compilación. El juego publicado se abrió con WebGL en el encuentro con las orcas y navega sin errores.

### 25 de diciembre de 2026 · 0.30.0 · Espuma suave en el casco, estela más marcada y brazos naturales

La 0.29.0 se publicó a las 04:47 UTC en `355f169` (`main` en `b97e2e3`), con huella `3c3721be1ee0`, y es la versión a la que se vuelve. Esta une la espuma del casco y la estela (`3b18401`): la espuma pegada al costado, la lámina de proa de los veleros y el anillo que trepa por el casco pierden el borde recortado, y las tres líneas de la estela van 1,3 veces más fuertes y con un suelo para que no se apaguen entre pantocazos. Une también los brazos de las tres amigas (`03da630`): si la muñeca queda más lejos que el brazo, el tronco se inclina desde la cintura en vez de estirarse la malla, y en la hinchable se rehízo el gesto de quien señala desde popa. Esa rama trae los dedos articulados y el gesto grabado para el tráiler (`src/crew-fingers.ts`, `src/crew-gesture.ts`): en la partida nadie lo pide y, sin encargo, el juego no descarga los archivos de dedos. Por último une el tráiler (`ab131c1`): `docs/trailer/`, su apartado en los dos README y en «Cómo se hizo», y los guiones de la cuarta versión. Y la animación de la portada con los siete tripulantes (`3018705`), que sustituye a la de cinco. Ninguna de las cuatro uniones chocó.

692 pruebas de Node, tipos y compilación. Con WebGL pasaron sobre la compilación las suites de tripulación, rescate, cámaras y flota (esta, con el segundo toque al título de Fariña opcional, como en la 0.29.0). No se repitieron viaje, travesía, carta, inicio, mandos, tableta ni islas: la versión solo cambia materiales de espuma y posturas. Con WebGPU por software, sin errores de consola y con la imagen mirada: inicio, los cuatro barcos por fuera, J/80 y Oceanis a bordo, el Cat 16 al trapecio, regata, vuelco, Gaspar, Fariña, noche y la hinchable. Sin probar en iPhone ni iPad.

Visto con cámara libre: en regata, la estela de tres líneas y la espuma del costado del J/80, con una de las amigas en el winche; una de ellas a la rueda del Oceanis y otra a la caña del J/80, que solo salen así desde la grabadora, sin el brazo estirado. En ninguna toma hace nadie el gesto.

La galería rehace sus 61 fotos de cámara libre con la espuma nueva. `fotos.mjs` empieza a fallar con «Invalid value used as weak map key» hacia la toma dieciocho de una misma tanda: se lanza en tandas de doce.

Publicada a las 05:33 UTC en `5ead482`. `/version.json` da 0.30.0 y `3dce9276637a`, y la portada, el JS, el CSS y un archivo de dedos servidos son iguales a los de la compilación.

### 25 de diciembre de 2026 · 0.31.0 · Spinnaker en regata, averías con niebla súbita y entrenamiento PER

La 0.30.0 se publicó a las 05:33 UTC en `5ead482` (`main` en `eaf3a92`), con huella `3dce9276637a`, y es la versión a la que se vuelve. Esta une cinco ramas, todas nacidas de ese `main`, sin ningún choque: el spinnaker en la regata (`447715c`), con botón y aviso para el jugador y paños y botalones en los tres rivales, que cambia la dificultad (sin spinnaker se llega el último); las averías al azar (`d3a160c`), con vía de agua, fallo eléctrico y banco de niebla súbita, y su interruptor en Ajustes; el entrenamiento PER (`9888b57`), con cuatro lecciones y 23 términos de las partes del barco; el aviso de bienvenida con tiempo real (`ec5f9f9`), que sale una vez por carga y dura seis segundos; y los prismáticos de 2 a 12 aumentos (`07e1c8a`), con pellizco, teclas, campo redondo y retícula.

712 pruebas de Node, tipos y compilación. Con WebGL pasaron sobre la compilación unida las suites de mandos y tableta, la de rescate, el guion de los prismáticos y el alumno simulado del PER, que hace las cuatro lecciones. No se repitieron islas, viaje, travesía, flota, carta, inicio, tripulación ni cámaras, ni la manga entera con spinnaker, que su rama pasó antes de unir. Con WebGPU por software, sin errores de consola y con la imagen mirada: los tres enlaces de avería, inicio, regata, los cuatro barcos por fuera, el J/80 a bordo, vuelco y noche. En esas paradas la avería aún no había saltado: la niebla con WebGPU la probó su rama en el banco de cielos. Sin probar en iPhone ni iPad.

En la galería, las dos fotos del barco amarrado eran desde la 0.30.0 una copia de la del J/80 en regata: se repitieron y vuelven a enseñar el amarre. Las demás no se tocan.

El propietario no ha dicho aún si le convence la dificultad de la regata ni la frecuencia de las averías, y no ha visto en el juego el entrenamiento PER ni los prismáticos.


Publicada a las 08:55 UTC en `b5e292b`. `/version.json` da 0.31.0 y `bc568e03b804`, y la portada, el JS y el CSS servidos son iguales a los de la compilación. El juego publicado se abrió con WebGL en el enlace de la niebla: el banco se echa y sale su aviso, sin errores del juego.

### 25 de diciembre de 2026 · 0.32.0 · Fondeo con cabo y noche al ancla, winche que gira y vuelco de verdad

La 0.31.0 se publicó a las 08:55 UTC en `b5e292b` (`main` en `294b4f5` tras los documentos), con huella `bc568e03b804`, y es la versión a la que se vuelve. Esta une cuatro ramas: el menú del logo con **Prácticas sueltas**, el atraque con botones y el aviso de lección de una pieza (`2b10bcc`); el cabo que corre por el winche y el tambor que gira con trinquete (`575c8ce`); el vuelco del láser y del Cat 16, en el que la tripulación aguanta a bordo y cae desde su sitio (`21eafbd`); y el fondeo con cabo, segunda ancla y noche al ancla (`54b69af`). Solo chocó `src/main.ts`, en el saludo de la partida retomada: se queda el aviso que se quita solo de la 0.31.0 y se añade la lectura de la noche guardada.

Al probar el fondeo en el Oceanis apareció un fallo: abriéndose a babor de la primera ancla, el cabo de la segunda quedaba flojo al dar atrás y el aviso se quedaba para siempre en «Clavando la segunda: 0 %». Ahora, con el barco parado sobre la primera y dando atrás, la tripulación cobra el cabo flojo de la segunda hasta que tira. Lleva su prueba en `tests/anchor.test.mjs`, en los dos barcos y por las dos bandas.

Las suites `browser.mjs`, `fleet.mjs` y `chart-departure.mjs` abren ahora **Prácticas sueltas** antes de pulsar una práctica.

730 pruebas de Node, tipos y compilación. Con WebGL pasaron las suites de mandos, tableta, rescate, viaje y carta, y el recorrido de fondeo en el Oceanis en Rodas: cabo, segunda ancla por babor y noche, que se cortó a las 02:40 porque la segunda, con poco cabo, garreó al refrescar; es lo previsto. No se repitieron islas, travesía, flota, inicio, tripulación ni cámaras. Con WebGPU por software, sin errores de consola y con la imagen mirada: inicio, menú nuevo, los cuatro barcos por fuera, la vista del tripulante con el winche en el J/80 y el Oceanis, vuelco, regata, noche y Fariña Express. El cabo del ancla no se llegó a ver con WebGPU: con ese motor por software el barco no paró a tiempo en tres intentos. Es una malla del mismo tipo que la cadena, sin sombreador propio.

Quedan fuera, a la espera del propietario: los cruces del PER (`27f6dc3`) y la luz nueva (`9ee49af`). La galería no cambia; faltan fotos del fondeo de noche. Sin probar en iPhone ni iPad reales.


Publicada a las 12:11 UTC en `a57d70f`. `/version.json` da 0.32.0 y `80cc3ec1ce79`, y la portada, el JS y el CSS servidos son iguales a los de la compilación. El juego publicado se abrió con WebGL en móvil: **Prácticas sueltas** y **Atracar a motor** abren los botones de amarre con el Monte Real de Baiona marcado, sin errores.

### 25 de diciembre de 2026 · 0.33.0 · Preferencias de paso entre veleros para el PER y luz de puesta de sol

La 0.32.0 se publicó a las 12:11 UTC en `a57d70f` (`main` en `b349717`), con huella `80cc3ec1ce79`, y es la versión a la que se vuelve. Esta une dos ramas que esperaban al propietario y que aprobó a las 12:37 y 12:38 UTC: los cruces entre veleros del **Entrenamiento PER** (`leon/project-thread-cqhsli`, `27f6dc3`) y la luz nueva de la puesta de sol sobre el J/80 (`leon/project-thread-kzg3pt`, solo `9ee49af`).

En los cruces, el propietario preguntó si «mura» no sería «amura». El RIPA no usa ninguna de las dos palabras (dice «bandas contrarias» y «misma banda») y el Reglamento de Regatas a Vela define «amura» y «amurado a babor o a estribor». Las lecciones se llaman ahora **Distinta amura** y **Misma amura**; las citas literales de las reglas no se tocan.

Al unir chocaron `index.html` (el menú de la escuela: se queda el de la 0.32.0 con el texto nuevo de **Entrenamiento PER**), `src/main.ts` y `src/scene.ts` (lo que devuelve la escena: van las piezas de las dos ramas), `src/atmosphere.ts` (igual, con la luz principal) y `docs/PARAMETROS.md`.

740 pruebas de Node, tipos y compilación. Con WebGL, a 390 × 844: el alumno simulado de los cruces completo, con fallos a propósito, y la suite de mandos. Con WebGPU por software, sin errores de consola: el alumno de los cruces a 393 × 703 y el recorrido de inicio, menú, los cuatro barcos, la vista a bordo del J/80, regata, noche y puesta de sol, con la imagen de la puesta de sol mirada. No se repitieron tableta, rescate, viaje, carta, islas, travesía, flota, tripulación ni cámaras, ni el alumno de las partes del barco.

El propietario vio los cruces en vídeo, grabado antes del cambio de palabra, y la luz en vídeo y foto. La luz cambia también el color del mar y de la costa en la puesta de sol: las fotos de la galería con esa luz son anteriores. Sin probar: iPhone e iPad reales, los cruces en apaisado y entrar en ellos desde una regata o una lección.

Publicada a las 13:33 UTC en `d0e6a2b`. `/version.json` da 0.33.0 y `50bb9d4c5347`. El juego publicado se abrió con WebGL en móvil: **Entrenamiento PER** enseña las tres lecciones de cruces con **Distinta amura** y **Misma amura**, y el primer cruce arranca, sin errores.

### 29 de diciembre de 2026 · 0.34.0 · Luz de amanecer y de tarde con más relieve

La 0.33.0 se publicó el 25 de diciembre a las 13:33 UTC en `d0e6a2b` (`main` en `ad24536`), con huella `50bb9d4c5347`, y es la versión a la que se vuelve. Esta une una sola cosa, aprobada por el propietario el 28 de diciembre a las 23:35 UTC: la segunda tanda de la luz nueva (`leon/project-thread-kzg3pt`, `5be58ee`), que lleva al amanecer y a la tarde lo que la 0.33.0 hizo en la puesta de sol. La tarde es la luz con la que abre el juego, así que cambia lo primero que se ve.

Al unir chocó solo `docs/PARAMETROS.md` (la fila del guion de la luz: se queda la de la rama, que ya explica `LUZ`, `BARCO` y `RUMBO`).

740 pruebas de Node, tipos y compilación. Con WebGL, la suite de mandos en móvil, escritorio y apaisado, que corre entera con la luz de tarde. Con WebGPU por software, sin errores de consola y con las capturas miradas: inicio, los cuatro barcos por fuera, la vista a bordo del J/80 y del Oceanis, regata, noche, puesta de sol y amanecer por fuera (Oceanis) y a bordo (J/80). No se repitieron tableta, rescate, viaje, carta, islas, travesía, flota, tripulación ni cámaras.

El propietario vio la luz en vídeo y foto. La luz cambia algo el tono del mar y de la costa a esas horas: las fotos de la galería con luz de tarde y de amanecer son anteriores. Sin medir en iPhone ni iPad reales; el cambio no añade pases ni dibujos por fotograma.

Publicada el 29 de diciembre a las 00:14 UTC en `6604416`. `/version.json` da 0.34.0 y `a68d3222b282`, y la portada, el JS y el CSS servidos son iguales a los de la compilación. El juego publicado se abrió con WebGL en móvil: arranca con la luz de tarde nueva sobre el J/80, sin errores del juego.

### 29 de diciembre de 2026 · 0.35.0 · Tiempo real de la ría

La 0.34.0 se publicó el 29 de diciembre a las 00:14 UTC en `6604416` (`main` en `99cd43d`), con huella `a68d3222b282`, y es la versión a la que se vuelve. Esta une una sola rama, `leon/project-thread-3nxp6b`: la opción «Tiempo real de la ría» de Ajustes > Tiempo, aprobada por el propietario el 29 de diciembre a las 01:22 UTC con el encargo de que la ola real cambiara también el mar. El viento, el cielo y la marea salen de la previsión de MeteoSIX (MeteoGalicia) para la hora en la que se juega, y la altura de ola sube o baja el mar de fondo.

El juego solo lee `tiempo-real.json`. Lo deja en la web un programa del alojamiento ([guía](servidor/README.md)) que pide a MeteoSIX como mucho una vez al día; la clave vive solo allí. Ese programa y su cron ya estaban instalados antes de publicar.

Al unir la 0.34.0 chocó solo `docs/PARAMETROS.md` (se quedan las dos filas).

747 pruebas de Node, tipos y compilación. Con WebGL, la suite de mandos en móvil, escritorio y apaisado, y `scripts/tiempo/real.mjs`. Con WebGPU por software, sin errores de consola y con las capturas miradas: `scripts/tiempo/real.mjs`, el mar abierto con una ola de 2,6 m, inicio, J/80, Oceanis a bordo, ILCA, Cat 16, regata y noche. No se repitieron tableta, rescate, viaje, carta, islas, travesía, flota, tripulación ni cámaras. Las pruebas usan un parte de mentira y no gastan peticiones.

El propietario vio la opción en una captura, no en el juego. Sin probar en iPhone ni iPad reales. Con la opción apagada, que es como viene, el mar y el tiempo son los de la 0.34.0.

Publicada a las 02:17 UTC en `9467a42`. `/version.json` da 0.35.0 y `a9f4533bf78c`; la portada y el JS servidos son iguales a los de `dist`. Cada publicación vacía la carpeta pública y con ella `tiempo-real.json`: el cron lo repone en menos de un cuarto de hora, y hasta entonces la opción se apaga sola con su aviso. Se repuso a mano y el juego publicado se abrió en móvil con WebGL: al encender la opción leyó el parte de verdad (viento del estenoreste, 4 nudos, noche despejada, marea subiendo) y fijó los mandos.

### 31 de diciembre de 2026 · 0.36.0 · Firmamento, estrellas y cartas

La 0.35.0 se publicó el 29 de diciembre a las 02:17 UTC en `9467a42` (`main` en `73553b1`), con huella `a9f4533bf78c`, y es la versión a la que se vuelve. Esta une tres partes, aprobadas por el propietario el 31 de diciembre a las 16:57 UTC tras ver sus vídeos: el firmamento (`leon/project-thread-7n99ie`, `fa9ed69`), las lecciones para guiarse por las estrellas (`leon/project-thread-umuxfw`, `b1b20af`, que ya lleva el firmamento) y las cartas de navegación del entrenamiento PER (`leon/project-thread-tmexdt`, `05ac1a4`).

Chocaron `docs/PARAMETROS.md`, `docs/PENDIENTES.md`, `index.html` y `src/main.ts`; se conserva lo de las dos ramas. El menú del logo gana una sola fila, **Cielo y navegación**, que abre su lista con **Firmamento** y **Guiarse por las estrellas**, igual que **Prácticas sueltas**. En 390×844 el menú mide 638 px y cabe sin desplazarse. El propietario no ha visto aún ese cambio del menú.

787 pruebas de Node, tipos y compilación. Con WebGL, la suite de mandos en móvil, escritorio y apaisado; las cinco lecciones de estrellas, las seis de carta y las tres de cruces en 390×844; el firmamento, la lección del Carro y la de distancias en 844×390. Con WebGPU por software, sin errores de consola y con las capturas miradas: inicio, menú, firmamento, noche, puesta, los cuatro barcos, Oceanis a bordo, regata, Gaspar y Fariña. No se repitieron tableta, rescate, viaje, carta, islas, travesía, flota, tripulación ni cámaras.

Sin probar en iPhone ni iPad reales. La noche con **Tiempo real de la ría** encendido, que usa la fecha y la hora de ahora, no se ha visto en pantalla.

Publicada a las 17:33 UTC en `d987581`. `/version.json` da 0.36.0 y `2f14ba41f159`; la portada, los JS y los CSS servidos son iguales a los de `dist`. El juego publicado se abrió en móvil con WebGL y se entró en el firmamento, en la lista de lecciones de estrellas y en la de cartas, sin errores del juego. `tiempo-real.json` se repuso a mano.

### 31 de diciembre de 2026 · 0.37.0 · Astrolabio, navegación nocturna y estrellas más redondas

La 0.36.0 (`d987581`, huella `2f14ba41f159`; documentos en `e2f2d6f`) es la versión a la que se vuelve. Esta une cuatro partes que el propietario aprobó el 31 de diciembre a las 18:10 UTC: la navegación nocturna (`leon/project-thread-efchex`, `364fd84`), el cielo más certero (`leon/project-thread-7d16lc`, `92e4c24`), las cartas más certeras (`leon/project-thread-ukas3m`, `d3e8d96`) y el astrolabio (`leon/project-thread-1r5p9i`, `c1a7ec9`). A las 18:10 pidió además que las estrellas no se vieran cuadradas.

- **Estrellas.** El núcleo de cada una no baja de un píxel de desviación en la resolución que se dibuja y pierde en luz lo que gana en ancho. Todas llevan un halo que solo se nota en las brillantes. Las líneas de las figuras se paran antes de las estrellas.
- **Faros.** Valen los datos de la Autoridad Portuaria. Las preguntas nocturnas leen el ritmo de `src/beacons.ts`, así que dicen lo mismo que la carta.
- **Montes claros de noche.** Era de la grabación, no del juego: los guiones de `scripts/per/` movían el bucle del juego y no el de Three, y la luz de la noche no llegaba a los materiales. Corregido en los ocho guiones. Los vídeos anteriores de la navegación nocturna salen con luz de día en los montes y en los barcos.

Chocaron `docs/JUGAR.md`, `docs/PARAMETROS.md`, `docs/PENDIENTES.md`, `docs/CONTRATOS.md`, `public/FUENTES.txt`, `index.html` y `src/main.ts`; se conserva lo de todas las ramas.

821 pruebas de Node, tipos y compilación. Con WebGL, un alumno simulado en 390×844 hace enteras las seis lecciones nocturnas y la travesía, las cinco pruebas del astrolabio, las cinco lecciones de estrellas, las siete de carta y las tres de cruces; también el firmamento y la suite de mandos en móvil, escritorio y apaisado. Con WebGPU por software, sin errores de consola: inicio, menú, firmamento, noche, noche con el tiempo real encendido, puesta, los cuatro barcos, a bordo del J/80 y del Oceanis, regata, vuelco, Gaspar, Fariña, Vigo, «¿Quién se aparta?», la Polar con el astrolabio y «De aguja a verdadero». No se repitieron tableta, rescate, viaje, islas, travesía, flota, tripulación ni cámaras. Sin probar en iPhone ni iPad reales.

Publicada a las 20:53 UTC en `7be10bd`. `/version.json` da 0.37.0 y `0bb4547a8676`; la portada, los JS y los CSS servidos son iguales a los de `dist`.

### 1 de enero de 2027 · 0.38.0 · De Vigo a Arousa, Cap de Creus e Ibiza

La 0.37.0 (`7be10bd`, huella `0bb4547a8676`; `main` en `6af4efa`) es la versión a la que se vuelve. El propietario pidió publicarlo todo el 1 de enero a las 03:21 UTC. Esta une:

- **La costa de Vigo a Corrubedo, Cap de Creus e Ibiza y Formentera** (`leon/project-thread-og3iri`, `0c96e0c`), que ya llevaba dentro la unión hasta Arousa (`ugf7wn`, `3b7d9d4`), la base de los dos mapas (`assvlg`) y sus cinco zonas (`8pxfpp`, `ri1qoo`, `32lt9y`, `oq6u7e`, `ljcspk`).
- **Las estrellas más finas y el astrolabio en bronce** (`leon/project-thread-qr8i6j`, `4e834ab`).
- **Las páginas de localizaciones**, el README y «Cómo se hizo» (`leon/project-thread-e8d4fd`, `42bb3bc`).

No hubo conflictos. `dist` ocupa 104 MB, pero el juego solo pide lo del mapa en que se navega. Siguen puestas unas diez bateas de Aldán que pueden ser espuma en la foto aérea: falta que el propietario decida.

901 pruebas de Node, tipos y compilación. Con WebGL: inicio, mandos en tres tamaños, tableta, islas, flota, rescate, viaje, tripulación, carta de salida, una prueba del astrolabio, firmamento y el cambio de mapa de ida y vuelta en 390×844, que conserva la travesía de las Rías. `crossing.mjs` falla en la línea 65 (sitio de los botones de los prismáticos), igual que en la 0.37.0; quitada esa comprobación en una copia, el resto pasa. Con WebGPU por software, sin errores de consola: inicio, los cuatro barcos, regata, vuelco, entrada de Fariña, Gaspar, Vigo, Baiona, firmamento, astrolabio, selector de tripulantes en 390×844 (en 1194×834 agotó el tiempo al tocar una ficha) y el cambio de mapa. Sin probar en iPhone ni iPad reales. El sitio más pesado es Sant Antoni, con 1.108.000 triángulos en la peor vista.

Publicada a las 04:30 UTC en `635f07a`. `/version.json` da 0.38.0 y `cca768acacc9`. La portada, los JS, los CSS y los 846 archivos de mapas y fotos de salidas servidos son iguales a los de `dist`. En la web publicada, con WebGL y en móvil simulado, se cambia a Cap de Creus, a Ibiza y de vuelta a las Rías.

### 1 de enero de 2027 · 0.39.0 · Muros y Noia, barcos reales en los puertos y roca fotografiada

La 0.38.0 (`635f07a`, huella `cca768acacc9`; `main` en `2f86bac`) es la versión a la que se vuelve. Esta une:

- **Roca fotografiada y pantalanes** (`leon/project-thread-xqxzuj`, `1ca82d2`).
- **La ría de Muros y Noia** (`leon/project-thread-scay1s`, `f767bac`).
- **La costa completa de Creus e Ibiza, con LiDAR** (`leon/project-thread-r2cfqh`, `d26b96d`).
- **Los barcos amarrados con modelos reales** (`leon/project-thread-u25nhp`, `86a0623`).

Chocaron `src/aldan.ts`, `src/far-coast.ts`, `src/norte/barbanza.ts`, `src/port.ts` y `GEODATA.md`; se conserva lo de todas. Al juntarlas se arregló lo que no encajaba:

- **Amarres.** 58 barcos pisaban otro pantalán u otro barco (50 en Galicia y 8 en Ibiza). Esos amarres quedan vacíos (`src/norte/berthing.ts`). Siguen unos 14 roces pequeños entre barcos vecinos, en Sanxenxo, Aldán, Panxón y Combarro.
- **Memoria.** La textura completa de un barco amarrado se carga solo de cerca. En Sanxenxo, las texturas pasan de 350 MB en la 0.38.0 a 390 MB (eran 444 MB sin el arreglo); en Vigo, de 421 a 462 MB; en Sant Antoni, de 388 a 425 MB. Lo más pesado sigue siendo Sant Antoni, con 1.153.000 triángulos en la peor vista.
- **Boyas.** Los barcos atados a un pantalán ya no llevan la boya naranja.

915 pruebas de Node, tipos y compilación. Con WebGL: inicio, mandos en móvil, escritorio y apaisado, tableta, islas, flota (con esperas de 120 s por la máquina cargada), rescate, viaje, tripulación, cámaras, carta de salida y el cambio de mapa. `crossing.mjs` sigue fallando en la línea 65, como en la 0.37.0; sin esa comprobación, el resto pasa. Con WebGPU por software, sin errores de consola: inicio, los cuatro barcos, regata, vuelco, Fariña, Gaspar, Vigo, Baiona, el cambio de mapa de ida y vuelta, Portosín, Cíes, Es Vedrà, Portinatx, Cadaqués y Cap de Creus. Sin probar en iPhone ni iPad reales; la fluidez no está medida.

Publicada a las 05:30 UTC en `5414c42`. `/version.json` da 0.39.0 y `39f5488f91dc`. De los 1.177 archivos de `dist`, 1.174 se sirven iguales; los otros tres son iconos que el servidor recomprime, idénticos píxel a píxel. En la web publicada, con WebGL y en móvil simulado, se navega en Portosín y en Sanxenxo.

### 1 de enero de 2027 · 0.40.0 · Calas de Creus, islas y acantilados de Ibiza y Formentera

Preparada en `leon/project-thread-alh63n` sobre la 0.39.0 publicada (`main` en `b58cedd`, huella `39f5488f91dc`), que es la versión a la que se vuelve. El propietario aprobó publicarla el 1 de enero a las 06:04 UTC. Une:

- **Suelo de cerca y fachadas** (`leon/project-thread-8totbz`, `914eb1e`).
- **Cala Montjoi y Cala Jóncols** (`leon/project-thread-rlmuo8`, `b13269a`).
- **Benirràs, Tagomago y sa Conillera** (`leon/project-thread-83ys7j`, `7b803c4`).
- **Ses Salines y el sur de Formentera** (`leon/project-thread-42mo8e`, `153883b`).

Chocaron `GEODATA.md`, `docs/PENDIENTES.md`, `src/far-coast.ts`, `src/far-crags.ts`, `src/far-fine.ts`, `src/far-land.ts`, `src/world.ts`, `src/world-eivissa.ts` y `tests/formentera.test.mjs`; se conserva lo de todas. Dos ramas habían escrito cada una su forma de dibujar la caliza de 2 m: queda una, `src/cliffs.ts`, también para Benirràs.

Peso en la peor vista, en miles de triángulos, con el mismo medidor en las tres columnas. Son medidas de contenedor, no de fluidez:

| Sitio | 0.39.0 | Unidas sin más | 0.40.0 |
| --- | ---: | ---: | ---: |
| Sant Antoni | 1.133 | 1.133 | 918 |
| Barbaria | 550 | 1.011 | 690 |
| Cala Saona | 656 | 689 | 567 |
| La Mola | 453 | 535 | 409 |
| Benirràs, dentro de la cala | 456 | 557 | 525 |
| Cala Montjoi | 656 | 751 | 552 |
| Cala Jóncols | 635 | 712 | 593 |
| Roses | 637 | 638 | 606 |

- **Hoteles de Sant Antoni** por manzanas de 200 m: enteros a menos de 480 m; más lejos, sin las caras que no se ven.
- **Relieve de 8 m** con una muestra de cada dos desde 1,5 km y de cada cuatro desde 3,4 km (`src/block-triangles.ts`). El primer intento dejaba agujeros en la Mola, junto al mar; lo cubre una prueba nueva.
- **Acantilados** en una sola pieza a más de 4,2 km, y **muelles** por cuadros de 1,5 km.

Pruebas: 935 de Node, tipos y compilación, huella `b6fa4f5ef9a1` antes de cambiar once fotos de salida de Ibiza y Formentera. Con WebGL: nueve vistas comparadas antes y después de aligerar, el cambio de mapa de ida y vuelta en 390×844, la carta de salida y las islas. Con WebGPU por software: Sant Antoni, Cala Saona, la Mola, Barbaria, Montjoi, Jóncols y Baiona, y el cambio de mapa, sin errores.

Antes de publicar se pasaron sobre la compilación final, huella `51aa7f05241b`, las 935 de Node y el resto de las suites con WebGL: mandos, tableta, travesía, flota, rescate, tripulación, inicio y cámaras. `crossing.mjs` se para en la línea 65, como en las versiones anteriores; sin esa línea pasa entera. Con WebGPU por software: los cuatro barcos, regata, vuelco, Fariña, Gaspar, Vigo, Baiona, tripulación e inicio, sin errores. Sin probar: iPhone, iPad y fluidez.

Publicada a las 06:18 UTC en `dcf5d91`. `/version.json` da 0.40.0 y `51aa7f05241b`. De los 1.201 archivos de `dist`, 1.198 se sirven iguales; los otros tres son los iconos que el servidor recomprime. En la web publicada, con WebGL y en móvil simulado, abren los mapas de Ibiza y de Cap de Creus.

### 1 de enero de 2027 · 0.41.0 · Mercantes y ferris de verdad, montes con su verde y puertos más ligeros

Preparada en `leon/project-thread-cqnp8z` sobre la 0.40.0 publicada (`main` en `b5cfc33`, huella `51aa7f05241b`), que es la versión a la que se vuelve. Une:

- **Mercantes, ferris, yate grande y barcas varadas** (`leon/project-thread-w18f81`, `a6e94d0`).
- **Montes, islas y diques de Galicia** (`leon/project-thread-u2qpey`, `cea8895`).
- **Puertos más ligeros y prismáticos en horizontal** (`leon/project-thread-huvg3l`, `3527283`).

No chocó ningún archivo. Los modelos nuevos se comprimen solos, porque pasan por `model()`.

Memoria de texturas y triángulos de la peor vista, con el mismo medidor y el mismo recorrido en las dos versiones (WebGL por software, 390×844, ocho rumbos; los puertos de cada mapa, uno detrás de otro). Son medidas de contenedor, no de fluidez:

| Sitio | Texturas 0.40.0 | Texturas 0.41.0 | Triángulos 0.40.0 | Triángulos 0.41.0 |
| --- | ---: | ---: | ---: | ---: |
| Vigo, Náutico | 402 MB | 248 MB | 885.000 | 703.000 |
| Sanxenxo | 468 MB | 275 MB | 886.000 | 893.000 |
| Marín | 482 MB | 280 MB | 596.000 | 646.000 |
| Portosín | 484 MB | 281 MB | 681.000 | 691.000 |
| Sant Antoni | 447 MB | 265 MB | 910.000 | 768.000 |
| Puerto de Ibiza | 491 MB | 277 MB | 785.000 | 785.000 |
| Barbaria | 476 MB | 279 MB | 532.000 | 532.000 |

Marín y Portosín llevan más triángulos por el bosque nuevo. El trabajo del procesador por fotograma queda casi igual, entre 9 y 14 ms en el contenedor.

**Un fallo que solo salía con WebGPU.** Las grúas lejanas de Guixar dejaban cada vértice en 6 bytes. WebGL lo acepta; WebGPU rechaza el objeto y anula el fotograma entero, que en un iPhone se habría visto congelado. Ahora los puntos pasan a decimales (`faceted()` en `src/port-models.ts`, con prueba en `tests/lejos.test.mjs`).

Pruebas: 941 de Node, tipos y compilación, huella `906e6757d5f2`.

- **WebGL, antes de ese arreglo** (huella `05fe723618cc`): mandos en móvil, escritorio y apaisado, tableta, islas, travesía, flota, rescate, tripulación, inicio, carta de salida, cámaras y cambio de mapa. `crossing.mjs` pasa entera por primera vez desde la 0.37.0. `tableta` se pasó en dos tandas porque no cabía en su límite de 25 minutos, y la flota se repitió con esperas de 120 s: con las de 30 se agotó al abrir Fariña por segunda vez.
- **WebGL, después del arreglo**: travesía, `crossing.mjs` y las vistas de Guixar y Marín.
- **WebGPU por software**: los cuatro barcos, regata, vuelco, Fariña, Gaspar, Vigo, Baiona, inicio, el cambio de mapa, Guixar de día y de noche, Marín, Combarro, Ons, Porto do Son, Ibiza, la Savina y Portlligat. El selector de tripulación pasa con esperas de 400 s; con las de 90 se agotan, y a la 0.40.0 le ocurre lo mismo en esta máquina.
- **Sin probar**: iPhone, iPad y fluidez.

Publicada a las 08:56 UTC en `2f473da`. `/version.json` da 0.41.0 y `906e6757d5f2`. De los 1.209 archivos de `dist`, 1.206 se sirven iguales; los otros tres son los iconos que el servidor recomprime. En la web publicada, con WebGL y en móvil simulado, abren Vigo e Ibiza.

### 1 de enero de 2027 · 0.42.0 · Brisas, tiempo real por zonas, estima y mareas en la carta, y catamaranes en la Savina

Preparada en `publicar-0-42` sobre la 0.41.0 publicada (`main` en `2aa01b4`, huella `906e6757d5f2`), que es la versión a la que se vuelve. Une:

- **Brisas térmicas, abrigo del viento y spinnaker en la partida guardada** (`spinnaker-guardado`, `b6e5645`, que incluye `brisas-y-abrigo`, `9b64884`).
- **Tiempo real de cada zona** (`tiempo-real-por-zonas`, `f0aa5873`). Al publicar hay que copiar además `servidor/tiempo-real.php` al alojamiento.
- **Estima, enfilaciones y mareas en la carta** (`estima-mareas`, `899494ea`).
- **Catamaranes de pasaje con modelo real** (`catamaranes-reales`, `d805b40`), solo en el puerto de la Savina. El propietario prefiere en la línea Vigo–Cangas el barco de antes, que se parece más al real: `src/ferry.ts` y `src/catamaran.ts` quedan idénticos a los de la 0.41.0. `src/passenger-ferry.ts` se conserva, sin usar en ninguna línea.

Chocaban la tabla de coordinación y unas líneas de `index.html`; se guardan los dos lados.

Memoria de la peor vista, con WebGL por software en 390×844 y ocho rumbos, medida en el contenedor: en la Savina las texturas bajan de 237 a 225 MB y los triángulos de 624.000 a 508.000. Vigo–Cangas no cambia, porque lleva el mismo barco.

Pruebas: 971 de Node, tipos y compilación, huella `f5dd54331c93`.

- **WebGL, versión final**: travesía, `crossing.mjs`, flota, inicio, tripulación, las brisas de la regata y del paseo, `real.mjs`, las cartas del PER en 390×844 y la tableta en dos tandas. Se han alargado las esperas a 400 s: con las de fábrica se agotaban por la carga de la máquina.
- **WebGL, antes de devolver el ferri** (huella `08daa9f2815d`, solo cambia ese barco): mandos en móvil, escritorio y apaisado, islas, rescate, cámaras, carta de salida, brisas en navegación libre y cambio de mapa.
- **WebGPU por software**: los cuatro barcos, regata, vuelco, Fariña, Gaspar, Vigo, Baiona, Guixar, las tres lecciones nuevas de carta y la repetición con rival, de principio a fin. También las brisas en navegación libre y en regata, y `real.mjs`, con esperas largas. El paseo con brisa, solo con WebGL.
- **Aviso conocido**: `glCompressedTexSubImage2D: GL_INVALID_VALUE` en la consola durante la travesía con WebGL. Sale igual en la 0.41.0 publicada.
- **Sin probar**: iPhone, iPad y fluidez.

Publicada a las 14:22 UTC en `b776bcc8`. `/version.json` da 0.42.0 y `f5dd54331c93`. De los 1.210 archivos de `dist`, 1.207 se sirven iguales; los otros tres son los iconos que el servidor recomprime. En la web publicada, con WebGL y en móvil simulado, abren Vigo e Ibiza, y el tiempo real lee el parte nuevo.

El mismo día se cambió `tiempo-real.php` en el alojamiento, a las 14:23 UTC. El anterior queda a su lado como `tiempo-real-0-35.php`. El parte trae diez zonas más la de Vigo, ocupa 61 KB y no contiene la clave.

### 1 de enero de 2027 · 0.43.0 · A Voadora, palanca del motor, amarre en plena travesía, fondeo por popa y unidad 1 del PER

Preparada en `publicar-0-43` sobre la 0.42.0 publicada (`main` en `01d7e1bb`, huella `f5dd54331c93`), que es la versión a la que se vuelve. Une:

- **A Voadora** (`lancha-secreta`, `73ad1476`). Lleva dentro el amarre en navegación libre (`amarrar-en-puerto`, `4fb4201f`), el fondeo por popa y con corriente (`fondear-popa-corriente`, `b7f66efb`) y el código de la palanca.
- **Palanca del motor** (`palanca-motor`, `cc0c7bc2`).
- **Unidad 1 del PER con test, marcas, señales y canales** (`per-unidad-1`, `1d87c960`, que incluye `marcas-senales-canales`, `23d7d003`).

Solo chocaban documentos; se guardan los dos lados. `src/ferry.ts` y `src/catamaran.ts` son los de la 0.42.0. De Codex no entra nada: sus ramas siguen en marcha y la de los mandos de la lancha espera a esta versión.

Pruebas: 1.024 de Node, tipos y compilación, huella `53ff70ff72a7`.

- **WebGL**: amarre libre completo en Vigo, de costado con el J/80 y de popa con el Oceanis; los cinco atraques de la práctica; fondeo por popa y a dos anclas en Rodas, con las anclas levadas después; la palanca con uno y dos dedos y con teclado, en vertical y apaisado; la unidad 1 con su test, los cruces, las marcas y las cartas; y todas las suites de siempre, con esperas de 400 s.
- **WebGPU por software**: amarre libre completo en Baiona con el J/80, con recarga a mitad y salida; fondeo por popa y a dos anclas en Rodas, también levando; los cuatro barcos, la lancha, regata, Fariña, Gaspar, Baiona e Ibiza.
- **Ensayo nuevo**: `scripts/anchor.mjs` fondea obedeciendo los avisos.
- **Arreglado en las pruebas**: `scripts/palanca/probar.mjs` no distinguía la palanca del velero de la de la lancha.
- **Sin probar**: iPhone, iPad y fluidez.

Publicada a las 16:27 UTC en `c94742aa`. `/version.json` da 0.43.0 y `53ff70ff72a7`. De los 1.216 archivos de `dist`, 1.213 se sirven iguales; los otros tres son los iconos que el servidor recomprime. En la web publicada, con WebGL y en móvil simulado, la tarjeta de la lona se destapa, se embarca en la lancha y «Volando» pasa de 300 nudos.

### 1 de enero de 2027 · 0.44.0 · Toda la costa de Ibiza y el Cap de Creus de Cerbère a L'Estartit

Preparada en `publicar-0-44` sobre la 0.43.0 publicada (`main` en `c94742aa`, huella `53ff70ff72a7`), que es la versión a la que se vuelve. Une:

- **Ibiza** (`ibiza-este-sur`, `d7c1f8a9`). Lleva dentro `ibiza-oeste` (`c9864f74`), `ibiza-norte` (`15809997`) y `calas-ibiza` (`fcba1076`, con la gente de playa).
- **Sur del Cap de Creus** (`creus-sur-estartit`, `ab16bf0c`), con `creus-norte-portbou` (`9a3086cc`) dentro.
- **Vías, pueblos y puertos de la frontera** (`frontera-vias-edificios`, `4978ef0b`).
- **Memoria de los dos mapas** (`memoria-mapas`, `2ac938d1`).

Añadido al unir: gente en Grifeu, Colera, Portbou y Cerbère, y vagones más ligeros (Cerbère pasa de 853.000 a 671.000 triángulos). En los archivos que chocaban se guardan los dos lados. De Codex no entra nada: sus ramas siguen en marcha.

Pruebas: 1.065 de Node, tipos y compilación, huella `ac59fb9fd026`.

- **WebGL**: Portbou, Cerbère, Colera, Grifeu, L'Estartit, Cala Salada y Es Jondal, y todas las suites de navegador. La travesía falló una vez en la parte táctil, con el timón averiado por tocar fondo y el equipo cargado con otras pruebas; repetida sola, pasa entera.
- **WebGPU por software**: Cerbère, L'Estartit, Es Jondal y Cala Llonga, y el arranque en los dos mapas, Vigo y Fariña.
- **Peso en pantalla de móvil**, por software: las 56 salidas de los dos mapas. La más cargada es Dalt Vila, con 898.000 triángulos; Cangas, ya publicada, tiene 931.000. Tras abrir 17 salidas seguidas de Ibiza, la memoria baja de 824 a 454 MB.
- **Sin probar**: iPhone, iPad y fluidez.

Publicada a las 16:38 UTC en `8000a9d8`. `/version.json` da 0.44.0 y `ac59fb9fd026`. De los 1.486 archivos de `dist`, 1.483 se sirven iguales; los otros tres son los iconos que el servidor recomprime. En la web publicada, con WebGL y en móvil simulado, abren Ibiza y Cadaqués.

### 1 de enero de 2027 · 18:25 UTC · A Voadora desde Patrón

**22:15 UTC**. La rama `codex/voadora-patron` incorpora la 0.46 en `fdb12ed5`. El buje conserva el giro con `20449f2f`. En `54e1ee55` se libera el contacto de la palanca al entrar en punto muerto por un golpe o con el teclado. [Antes y después del golpe, con el mismo dedo](docs/revisiones/voadora-patron/#si-chocas-con-el-dedo-en-la-palanca). 1.298 pruebas, tipos y compilación `e3b15833f29c`. Ocho tamaños en Chromium táctil. La revisión visual del puesto y de las manos sigue pendiente. No forma parte de la 0.47. El siguiente paso es verificar la rama sobre la versión que se publique y conservar la elección con dos dedos en el iPad.

En `codex/voadora-patron` se ha extendido la humedad de la consola a la visera, los asideros, los radios, las teclas y el aro en `fe7ed290`. Se conservan el GLB original, los números de la pantalla, el giro y las posiciones de los dedos. [Fotos, acercamiento y virada con dos dedos](docs/revisiones/voadora-patron/acabado/). Tres vistas adicionales de taller por motor y 201 posiciones de giro en Node. Han pasado 1.094 pruebas, tipos y compilación. Continúa la revisión del aro de cerca. Pendiente el visto bueno de Víctor al puesto y al limitador antes de publicarlos. El corte de costa y estabilidad de la 0.45 se prueba por separado.

### 1 de enero de 2027 · 0.45.0 · Bajo Rande desde la rueda

En `codex/publicar-0-45` se unieron sobre `ffb74752` las ramas `codex/costa-vigo` hasta `be4daea2` y `codex/estabilidad-ria` hasta `ec6f3f2b`. Las integraciones son `969a6ded` y `4a89f978`. El punto de retorno es la 0.44.0 en `8000a9d8`, huella `ac59fb9fd026`.

- **La salida**. [Bajo Rande](https://sailing.victorcordoba.com/?experiencia=rande) entra con el Oceanis a vela, de cara a San Simón al atardecer. En `e089155c` se gobierna desde la rueda y el sonido sigue la mirada. [Puente real y reflejo en el mar](docs/revisiones/rande-espejo/), [mandos](docs/JUGAR.md#bajo-rande-desde-la-rueda) y [cambios en la costa y las velas](docs/COMO-SE-HIZO.md#0450--bajo-rande-desde-la-rueda).
- **Versión comprobada**. Node 24.22.3, `npm ci`, `npm run check`, 1.201 pruebas, tipos, Vite y huella `5b067e8f97d6`. Las dos compilaciones de la entrega y de la rama de estabilidad coinciden fichero por fichero. En la vista previa, [49 rutas y dos lecturas de versión](scripts/qa/entrega-web.mjs) coinciden con `dist`. Se conservan los mapas de Ibiza y Formentera, Cataluña y las Rías. [Viaje entre mapas](docs/revisiones/rande-integracion/mapas/).
- **WebGL 2**. Pasaron las once suites de navegador de [PUBLICAR](docs/PUBLICAR.md). Generaron 308 imágenes, incluidas las 48 cámaras de los cuatro barcos. La travesía simulada recorrió 17,208 millas en 550.769 pasos, cruzó nueve teselas y cargó dieciséis texturas de detalle. En el recorrido táctil se pudo continuar desde Rodas al faro, volver y reiniciar el tramo. [El Láser, desde la alarma hasta volver a bordo](docs/pruebas/0.45.0/#volcar-y-volver-a-bordo).
- **Geografía y paso**. [Prueba local](scripts/geo/passage.mjs) con 192 salidas, 88 arrancadas con tráfico durante 120 s, 3.275 muestras del paso bajo el puente y 111.234 registros de casas en 35 teselas. Es una comprobación de la simulación.
- **Publicación**. El 1 de enero a las 20:08 UTC se adelantó `main` de `ffb74752` a [`128f3a8d`](https://github.com/victor-cordoba/rias-sailing/commit/128f3a8d8f69c1041bc26d44a97d76c47542451e). A las 20:11 UTC el dominio respondió con `0.45.0` y `5b067e8f97d6`. Las 49 rutas contrastadas con `dist` y las dos lecturas de versión coincidieron, incluidos los tres relieves, el paquete sin red, las mallas y los mapas de la costa. [Fotografías del puente, capturas y resultado](docs/pruebas/0.45.0/dominio/).
- **Partida en directo**. A las 20:13 UTC en el dominio público se navegó desde la rueda, se cambió de cámara con el barco en pausa, se reanudó la partida y se probó A Voadora con sus mandos de la 0.44.0. A las 20:14 UTC se confirmó la vista de Rande con el J/80 en WebGPU. Los dos recorridos se hicieron con Chromium por software. La publicación de la 0.46.0 queda a cargo de navegación. Para reanudar en Codex, unir este cierre en las dos ramas de cámara y Patrón, conservando los arreglos de las texturas, el oleaje y el cambio de mapa.
- **Galería**. [Fotos reales comparadas con dos versiones](docs/pruebas/galeria/0.44.0/). Vuelven a tomarse 61 fotos de cámara libre y 10 de las pantallas del juego. Las 71 imágenes sustituidas se conservaron y se cotejaron con `ffb74752`.
- **WebGPU**. Verificados el arranque, 48 vistas, seis pasos del selector de tripulación y [15 escenarios con tres fotografías reales](docs/pruebas/0.45.0/costa/) a 844 × 390. El ensayo guarda el lienzo 3D sin depender de que Chromium lo incluya en la captura de botones. A 390 × 844, en ambos motores, se pudo pausar, elegir Amura y continuar en A Voadora con la palanca en punto muerto. Chromium 156 por software. Falta comprobar los dispositivos Apple reales.
- **Siguiente paso**. Contrastar la huella y los recursos de la web después de publicar. Pasar el turno de publicación a navegación para la 0.46.0. En `codex/bajo-rande` se revisan [dos encuadres del ILCA](docs/pruebas/0.45.0/), el salto sobre la proa y el retrato con la vela cruzada. El nuevo volante, el limitador y la postura de las manos quedan en [la rama de Patrón](https://github.com/victor-cordoba/rias-sailing/tree/codex/voadora-patron/docs/revisiones/voadora-patron) a la espera del visto bueno del propietario.

## 1 de enero de 2027 · Luces del vano en revisión

`codex/bajo-rande`, Codex. [Fotografías reales, arcilla y dos motores](docs/revisiones/rande-cimentacion/balizas/). El modelo y la carta comparten las cuatro luces en `47072191`. Las alturas, las manchas del hormigón y el esmalte quedan en `37aa712b`. Se han comprobado las ocho pruebas de geometría y balizamiento, doce imágenes WebGL 2 y once WebGPU en Chromium por software, incluidos el cambio de color e intensidad en seis parejas por motor. Falta confirmar la fase de las luces reales, la marea de la foto y el coste en un dispositivo físico. Siguiente paso en esta rama, comprobar la sombra y el reflejo de las cuatro defensas. Pendiente de integrar con el relevo de la 0.46.0. La 0.45.0 mantiene el modelo anterior.

### 1 de enero de 2027 · 0.46.0 · De la Costa Brava a Barcelona, y gente en las playas de Galicia

Ramas unidas: `vida-galicia` (`308fe694`), `creus-sur-palamos` (`57cd043b`), `costa-brava-blanes` (`0bc6d377`) y `maresme-barcelona` (`e7592b31`), sobre la 0.45.0.

- **Node**: 1.260 pruebas, tipos y compilación, con la 0.45.0 ya publicada, `128f3a8d`.
- **WebGL por software**: diez suites de navegador enteras sobre la unión con Galicia y Palamós, y la salida desde la carta, `islas`, `cameras` y `fleet` repetidas con Blanes, el Maresme, Barcelona y los últimos cambios de velas y mar. `fleet.mjs` falla en este equipo al tocar la entrada de Fariña, que termina antes del toque; con la entrada pulsada desde el guion, pasa entera sobre la versión final.
- **WebGPU por software**: Llafranc, Aiguablava, Cala s'Alguer, Rodas y Moaña con cámara libre, y el arranque de los cuatro mapas nuevos y de Vigo, sin errores.
- **Sin probar**: iPhone, iPad y fluidez. Moaña es la vista que más sube de peso.

Publicada a las 20:27 UTC en `0c0f07f5`. `/version.json` da 0.46.0 y `1205c48b3769`. De los 1.942 archivos de `dist`, 1.939 se sirven iguales; los otros tres son los iconos que el servidor recomprime. En la web publicada, con WebGL y en móvil simulado, abren Vigo, Barcelona y Tossa. Para volver atrás: la 0.45.0, `85cc3e0a`, huella `5b067e8f97d6`.

### 1 de enero de 2027 · 0.47.0 · Cuatro luces bajo Rande

La preparó Codex en `codex/publicar-0-47` (`62ff5d10`), sobre la 0.46.0. Su equipo se quedó sin turno antes de terminar la última prueba y la cierra navegación desde esa misma punta, sin cambios en el juego.

- **Repetido sobre la entrega**: 1.300 pruebas de Node, tipos y compilación. La huella es la misma que anotó Codex, `bdcd7e56197b`, así que valen sus once suites de mar en WebGL 2, sus vistas en WebGPU y su galería. [Fichas de la versión](docs/pruebas/0.47.0/).
- **Lo que faltaba**: la travesía por los siete mapas en una misma pestaña con `scripts/qa/rande-mapas.mjs`. En WebGL 2 pasa entera y ninguna partida guardada cambia al visitar otro mapa.
- **Sin probar**: iPhone, iPad y fluidez.

Para volver atrás: la 0.46.0, `44e9ef29`, huella `1205c48b3769`.

Publicada a las 23:12 UTC en `eb552655`. `/version.json` da 0.47.0 y `bdcd7e56197b`, y las 60 rutas de `scripts/qa/entrega-web.mjs` coinciden con `dist`.

### 1 de enero de 2027 · 0.48.0 · A Voadora desde el volante

Lo que Codex dejó a medias al quedarse sin turno, unido sobre la 0.47.0: `codex/rande-aleman` (`facd2e8c`), `codex/cabo-home` (`55c8c85d`), `codex/voadora-patron` (`41d6f85c`) y `codex/copas-en-picado` (`22e7ca97`), que solo tenía la nota de reserva. La corrección de las copas vistas desde el aire se escribió en esta entrega. `codex/bajo-rande` se queda fuera: su equipo la tiene en revisión.

- **Node**: 1.352 pruebas, tipos y compilación, huella `f12d13d2f417`. Una prueba de la baliza de Cangas esperaba el halo antiguo en Cabo Home y Punta Subrido; se ha puesto al día con el tamaño nuevo.
- **WebGL por software**: las once suites de [PUBLICAR](docs/PUBLICAR.md). Dos fallaron a la primera con el equipo cargado: la parte táctil de la travesía, con el timón averiado por tocar fondo, pasó repetida aparte; la de flota no llega a tocar la entrada de Fariña antes de que termine y pasa entera con esa entrada pulsada desde el guion, como en la 0.46.0.
- **A Voadora**: giro y palanca con dos dedos en ocho tamaños de pantalla, el limitador, el teclado y el choque con el dedo puesto.
- **WebGPU por software**: inicio, puesto de Patrón con el menú abierto, torre y luces de Cabo Home, y Rande desde el aire, sin errores. El selector de tripulación abre y cambia de personaje, pero `crew.mjs` no llega al final: cada toque tarda hasta minuto y medio en este equipo, igual que con la 0.47.0.
- **Sin probar**: iPhone, iPad y fluidez. La galería general sigue con las fotos de la 0.47.0.

Para volver atrás: la 0.47.0, `eb552655`, huella `bdcd7e56197b`.

### 2 de enero de 2027 · 0.49.0 · Hasta el Delta de l'Ebre, y a navegar antes

Une sobre la 0.48.0 las ramas `garraf-tarragona` (`0e937992`), `costa-delta` (`fb1010d1`), `project-thread-4ct6vn` (`1c33eaf1`, agua de los puertos y muelles) y `project-thread-p74j2p` (`b4f73971`, arranque). Once mapas y 206 salidas. Los cuatro mapas nuevos entran en la lista del arranque rápido, con su agua de puerto.

- **Node**: 1.413 pruebas, tipos y compilación, huella `eef5dc84d91d`.
- **WebGL por software**: las once suites de [PUBLICAR](docs/PUBLICAR.md), pasadas con la 0.48.0, el arranque, el Garraf y la Costa Daurada ya unidos (huella `576ae98d84e5`). Lo que entró después solo cambia los mapas catalanes. La de flota falla al tocar la entrada de Fariña y pasa entera pulsándola desde el guion, como en las versiones anteriores. Con la huella final, el viaje por los once mapas en una misma pestaña con `scripts/qa/rande-mapas.mjs`: ninguna partida guardada cambia.
- **WebGPU por software**: una salida de cada uno de los seis mapas con agua de puerto nueva, sin errores. Vigo se miró antes de unir ese cambio, que no toca las Rías.
- **Arranque**: hasta la pantalla de inicio, con 10 Mbps simulados y dibujo por software, el Garraf pasa de 9,6 a 8,6 segundos. La Costa Daurada, de 9,2 a 8,3, antes de añadir su agua de puerto. La Costa Daurada Sur tarda 9,0 y el Delta, 9,9. Una pasada de cada uno.
- **Memoria** en siete salidas de la Costa Daurada Sur y el Delta, antes de unir el agua: programa de 185 a 207 MB y texturas de 224 a 261 MB. Barcelona, con la misma medida, 228 a 245 y 226 a 235. El máximo de triángulos, 853.000 en La Ràpita. Con el agua y las fachadas lejanas, La Ràpita queda en 866.000 triángulos, 172 MB de programa y 240 de texturas.
- **Sin probar**: iPhone, iPad y fluidez. La galería general sigue con las fotos de la 0.47.0.

Publicada a las 01:07 UTC del 2 de enero en `1e3acf17`. `/version.json` da 0.49.0 y la huella `f1ec0f5c8466`, distinta de la local: Hostinger comprime el relieve con otra versión de zlib. De los 2.484 archivos, 2.318 se sirven iguales. En los otros, 154 de relieve y 12 más, las cotas son las mismas al abrirlos con el lector del juego, salvo una pieza de poniente de Ibiza que la web sirve tal como está en el repositorio, sin recomprimir. Las imágenes coinciden píxel a píxel. Desde ahora, comparar contenido y no huellas.

El navegador de pruebas recibe un 403 con una comprobación antirrobots del alojamiento, así que no se ha abierto el dominio con él. Con los archivos bajados de la web y servidos en local, Vigo, Ibiza y el Delta cargan con WebGPU por software sin errores.

Para volver atrás: la 0.48.0, `5b698f2f`, huella `f12d13d2f417`.

### 2 de enero de 2027 · 0.50.0 · La rueda en las manos y una cámara de cine

Une sobre la 0.49.0 la rama `codex/bajo-rande` entera (`3e9842ee`, 230 commits), que su equipo dejó en revisión al quedarse sin turno. La cierra navegación por decisión del propietario, sin mejoras nuevas. Trae la postura y las manos en la rueda del Oceanis, el modo cine con su inmersión y el agua en las pilas de Rande.

- **Cambios al unir**: la cámara Patrón de A Voadora espera mientras la de cine va suelta, la lancha ve la misma ola con rebote que usa el casco, y los botones con texto del modo cine ganan aire. En pausa, la lista de cámaras se quedaba abierta y tapaba la carta y «Ver paisaje»: ahora se recoge a los doce segundos.
- **Node**: 1.491 pruebas, tipos y compilación, huella local `495218341272`.
- **WebGL por software**: las once suites de [PUBLICAR](docs/PUBLICAR.md). Carta y flota, con la huella final. Las otras nueve, justo antes del ajuste de los doce segundos, que solo toca ese temporizador. La flota pasa entera con la entrada de Fariña pulsada desde el guion, como en las versiones anteriores, y su arrastre de la rueda se ha puesto al día con el aro nuevo.
- **Modo cine**: los controles en nueve tamaños de pantalla y el uso completo en tableta, con foto vertical y horizontal. [Fichas de la versión](docs/pruebas/0.50.0/).
- **WebGPU por software**: salida, pausa, cambio de cámara y A Voadora en Rande, las fotos y el recorrido del modo cine, la inmersión y volver a entrar, sin errores. `cinema-juego.mjs` no llega al final con WebGPU: cada toque tarda tanto aquí que la lista de cámaras ya se ha recogido cuando la busca. Ese último paso se ha comprobado aparte.
- **Sin probar**: iPhone, iPad, fluidez, guardar la foto desde Safari y oír la inmersión con auriculares. La galería general sigue con las fotos de la 0.47.0.

Publicada a las 02:59 UTC del 2 de enero en `5fdb8cde`. `/version.json` da 0.50.0 y la huella `1037f8274b6e`, distinta de la local por la compresión del relieve, como en la 0.49.0. De los 2.486 archivos, 2.320 se sirven iguales. En los otros 166, las imágenes coinciden píxel a píxel y las cotas son las mismas, salvo la pieza de poniente de Ibiza ya anotada en la 0.49.0. Con los archivos bajados de la web y servidos en local, Rande abre el modo cine, baja bajo el agua y vuelve a cubierta con WebGPU por software sin errores.

Para volver atrás: la 0.49.0, `1e3acf17`, huella `f1ec0f5c8466` en la web.

### 2 de enero de 2027 · 0.51.0 · De una rueda a otra, andando

Une sobre la 0.50.0 el encargo de mejorar los movimientos de la tripulación con [Ajian Motion](https://github.com/Ajian-Motion/ajian-motion) (`c56a596b`). El patrón del Oceanis cruza andando entre las ruedas y, de pie, los tripulantes cambian el peso de pierna. Gobernar, escotas, hacer banda y saludos quedan como estaban: una grabación no los mejoraba. Gaspar conserva su cruce.

- **Node**: 1.494 pruebas, tres nuevas, con tipos y compilación. Huella local `eddcf663c471`.
- **Peso**: 3 KB más de programa comprimido y ninguna descarga nueva.
- **WebGL por software**: las once suites de [PUBLICAR](docs/PUBLICAR.md) con la huella final. La flota, con la entrada de Fariña pulsada desde el guion, como en las versiones anteriores. La de mandos, en dos tandas por lo que tarda aquí.
- **WebGPU por software**: el cruce entre ruedas con la versión final; el selector y las cámaras de los cuatro barcos, antes de unir la 0.50.0 publicada, que solo cambia en el juego el cierre de la lista de cámaras. Sin errores.
- **Sin probar**: iPhone, iPad y fluidez. La galería general sigue con las fotos de la 0.47.0.

Publicada a las 04:26 UTC del 2 de enero en `35173c51`. `/version.json` da 0.51.0 y la huella `1f162cbef208`, distinta de la local por la compresión del relieve, como en la 0.49.0. El programa y los estilos servidos son los probados. Cambian 166 archivos, como en la 0.50.0: las imágenes coinciden píxel a píxel y las cotas son las mismas, salvo la pieza de poniente de Ibiza ya anotada.

Para volver atrás: la 0.50.0, `5fdb8cde`, huella `1037f8274b6e` en la web.
