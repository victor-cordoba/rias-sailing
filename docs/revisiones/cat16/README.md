# Un patín en el aire frente a O Vao

![Cat 16 con el timonel y el proel en la banda de barlovento, ambos al trapecio](tablet.png)

En la compilación de esta rama abre `/?barco=cat16&trapecio=doble` o sigue las [instrucciones de a bordo](../../JUGAR.md). Para ver este sector primero elige **O Vao · Coruxo** en la salida. El ejemplo de 20 kn conserva la posición. Entra en agua libre y deja espacio para virar.

### Qué mirar

| Al través | De cerca |
| --- | --- |
| ![Sección lateral de patines y dos timones con la gente sentada](estacion.png) | ![Estay bifurcado, apoyo en la viga y dos arneses a barlovento](trapecio.png) |
| ![Curva de baluma, paños, ventana y posición del foque](traves.png) | ![Cable, asas, prolongador y escotas en las manos](manos.png) |
| ![Timonel y proel al pasar bajo la botavara](paso.png) | ![Cinturones y sujeciones vistos desde el patín alto](borda.png) |

![Trampolín con cinchas, ollados, costura y aparejo de mayor](tela.png)

La [vista lateral del ejemplar medido](https://github.com/jdb666/cao_hc16/blob/main/releves/profil.jpg) permite contrastar el arrufo y la viga elevada. La [foto navegando](https://github.com/cipherpunktexe/scc-entwurf/blob/main/assets/catfestival-2022.webp) muestra paños de color a todo el ancho, la baluma convexa y una ventana en el foque. El dibujo, el número y los colores son propios. Al comparar el [doble trapecio en otra clase](https://github.com/flyinggorilla/whisper-foiling-catamaran/blob/master/whisper.jpg), se diferenciaron la extensión del proel y la mayor flexión de las rodillas del timonel. El cable termina en el gancho, la suela se apoya en el larguero y las manos siguen la escota y la prolongación de la caña. Se revisaron la barbilla contra el chaleco, las mangas contra los tirantes y las correas planas de la lona.

### Retratos con la misma cámara

| Tripulante | Modelo de partida | Esta iteración |
| --- | --- | --- |
| Capitán Nemo | ![Nemo anterior](nemo-antes.png) | ![Nemo con chubasquero y bigote](nemo.png) |
| Gabi | ![Gabi anterior](gabi-antes.png) | ![Gabi con gorra hacia atrás y chaleco](gabi.png) |
| Infiesta | ![Infiesta anterior](infiesta-antes.png) | ![Gorra, barba cana y solapas de Infiesta](infiesta.png) |

Se corrigieron caras y ropa en la malla común. Los retratos aíslan al tripulante del J/80 para comprobar el cambio de volumen y las texturas a poca distancia. La gorra, las manos y las articulaciones aún tienen simplificaciones visibles. Faltan la expresión en movimiento y la deformación del tejido al doblar los brazos.

### Prueba de escora

Modelo a 60 pasos por segundo, 40 segundos, 20 kn al través, mayor en automático, agua en calma. Ninguna cifra constituye una polar real.

| Peso fuera | Escora absoluta | Separación del patín alto respecto al nivel medio |
| --- | ---: | ---: |
| Los dos sentados | 20,5° | 39,8 cm |
| Solo el proel | 17,2° | 27,9 cm |
| Los dos al trapecio | 15,7° | 22,4 cm |

El patín baja al sacar peso y vuelve al agua cuando se amolla. La masa modelada suma 145 kg de barco y dos personas de 75 kg. La resistencia y el esfuerzo vélico son estimaciones. El límite de 30° es una ayuda de juego. Quedan el vuelco de catamarán y su recuperación.

### Alcance de las imágenes

[393 × 852](movil.png) · [1194 × 834](tablet.png) · [1440 × 900](escritorio.png)

Imágenes de diagnóstico en software. Se proyectan las posiciones de vértices, índices y transformaciones de Three.js mediante cámara en perspectiva y búfer de profundidad. En los tres encuadres de costa se usa el relieve del juego, la malla de agua con su fase y las estelas. Posición de prueba local (−5360, 4912), rumbo 298°, nivel medio 0 m, escora −16°, botavara −24°, tiempo 25 s. Los otros encuadres aíslan la geometría con fondo y plano de referencia sencillos. El sombreado, el cielo, el tratamiento del color, la transparencia y las texturas son aproximados. No hay interfaz superpuesta. Faltan capturas reales de navegador en WebGPU y WebGL 2. Se conservan los [créditos y las fuentes](../../../ASSETS.md) sin copiar las fotografías en el juego.
