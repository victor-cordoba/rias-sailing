# 0.13.0 en sailing.victorcordoba.com

Capturas de la web pública del 22 de diciembre de 2026 entre las 23:00 y las 23:09 UTC. [PR 26](https://github.com/victor-cordoba/rias-sailing/pull/26) · [main al publicar](https://github.com/victor-cordoba/rias-sailing/commit/c3b63235c3aa2dd909ca63caa861a3c4dd90d8ca). El [JSON](https://sailing.victorcordoba.com/version.json) indicó `0.13.0` y `daf9e8e82cc4`. La portada y las cuatro vistas indicaron `v0.13.0`.

Chromium sin interfaz con Playwright y SwiftShader. Píxeles CSS, densidad 1. Sin errores de página o peticiones HTTP fallidas registradas en las capturas. No se midió rendimiento en hardware Apple.

## [Dos al trapecio](https://sailing.victorcordoba.com/?barco=cat16&trapecio=doble)

![Cat 16 al través frente a Vigo](cat-abierto.jpg)

En 1320 × 822 se dejó correr la salida con 20 kn de viento hasta que indicó «2 fuera» y se pausó. Patín elevado unos 20 cm en esta toma. Desde el través se superponen los cuerpos de patrón y proel. La baluma se pierde detrás de los instrumentos y el reflejo fino del agua se fragmenta en puntos. Repetir con cámara de aleta y probar el filtro de las normales a distancia.

![Tripulantes al inicio de la maniobra](cat-tableta.jpg)

En 1024 × 768, pausa antes de salir al cable. Se ven los dos ocupantes, el mando de trapecio y los dos patines en el agua. El gesto del torso al pasar bajo la botavara necesita contraste lateral.

## [A Fontaíña](https://sailing.victorcordoba.com/?vista=coruxo)

<img src="coruxo-movil.jpg" width="295" alt="A Fontaíña desde la mar, pantalla vertical">

393 × 852. La vista abre en pausa con los mandos recogidos. La orilla y el arbolado se separan del fondo. Se aprecian copas facetadas y detalle insuficiente a media altura. El brillo del agua cerca del horizonte forma franjas. Las gamelas son trabajo posterior.

## [Carta de la ría](https://sailing.victorcordoba.com/?barco=j80)

![Carta en ortofoto y rumbo del J/80](carta-tableta.jpg)

980 × 768. Se tocó el widget de ubicación y, después, Capas → Ortofoto. La carta abre con norte arriba y muestra proa, vista y viento por separado. El extremo oeste queda muy cerca del marco. Probar las etiquetas en vertical y unificar la «M» de la escala con «mn».

## Integridad de las fotografías

Los 25 recursos de `public/` y la licencia de Three se solicitaron por HTTPS y se compararon con los objetos Git de la entrega. Coincidieron 23 de los 26. Se pidieron también la portada y los cuatro archivos JavaScript y CSS, incluida la carga diferida de Fariña. No se dispone de un segundo build local para compararlos. El [control de publicación](../../HOSTINGER.md) detalla las tres diferencias de imagen.

El navegador descodificó también cada una de esas tres imágenes como `Blob` JPEG. Tras revocar la URL temporal, se dibujó cada imagen en un canvas y se obtuvo alfa 255 en el centro de las tres. Ensayo aislado con imágenes públicas. El cambio de transporte en la rama aún requiere validación de extremo a extremo en Hostinger.
