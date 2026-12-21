# O Capitán do Carallo - Conquista las Rías Baixas

Simulador de Navegación a Vela en las Rías Baixas

**rias-sailing · Prueba de mar 0.1**

Prototipo de navegación en el navegador con Three.js, TypeScript y Vite. El barco y la costa son geometrías de prueba. El modelo de vela es una aproximación para jugar. No es cartografía ni una herramienta de navegación real.

## Arranque

En Codex Cloud, abre esta carpeta y pide «Lee AGENTS.md y PROYECTO.md, ejecuta la primera tarea y dame la vista previa privada». Elige el repositorio privado `victor-cordoba/rias-sailing` y parte de `main`. No hacen falta claves meteorológicas ni alojamiento público para la primera prueba. Usa Node 24 y los siguientes comandos.

    npm ci
    npm run check
    npm run dev

El servidor escucha en http://127.0.0.1:5173. Para probar con el iPad desde la nube, abre HTTP Previews del entorno y elige el puerto 5173. En el iPad corresponde abrir la URL HTTPS privada generada por el entorno. La dirección local del servidor solo funciona dentro de esa máquina. Si el entorno carece de esta función, usa el mismo proyecto en un entorno con previsualización o sirve el resultado de npm run build desde un alojamiento HTTPS autorizado.

## Prueba rápida

El barco arranca al rumbo 285° con viento del 015° a 12 nudos. Desde la vista exterior, mueve la caña a la izquierda y observa cómo aumenta el rumbo. Al soltarla vuelve al centro. Con la mayor cambia el ángulo máximo de apertura de la botavara. Prueba a aproar al viento para perder velocidad y vuelve a abrir el rumbo antes de perder toda la arrancada. El menú de viento permite reiniciar. Toca A bordo para cambiar la cámara. Las flechas izquierda y derecha mueven la caña, arriba y abajo ajustan la mayor con el foco fuera de los deslizadores.

El indicador de viento muestra el ángulo aparente respecto a la proa y la banda. El menú muestra el motor gráfico activo. El proyecto solicita WebGPU y usa WebGL 2 de respaldo. La escena no consume datos externos en ejecución.

## Archivos

- src/sim.ts contiene el modelo de navegación, el viento y las olas.
- src/scene.ts dibuja el barco, el mar, las siluetas de prueba y el cielo.
- src/main.ts gestiona los mandos, el reloj, los instrumentos y las cámaras.
- tests/sim.test.mjs verifica el modelo con Node.
- AGENTS.md contiene la primera tarea. PROYECTO.md conserva el alcance y las fuentes para futuras sesiones.
