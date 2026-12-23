# Desarrollo local

Para arrancar el prototipo desde una copia del repositorio, usa Node.js 24 y npm.

```sh
npm ci
npm run check
npm run dev
```

Abre [el juego en local](http://127.0.0.1:5173). La versión actual funciona sin claves meteorológicas ni servicios externos durante la partida.

[Configuración del entorno](CODEX-CLOUD.md) · [Publicación](HOSTINGER.md) · [Investigación](investigacion/README.md)

## Stack tecnológico

| Componente | Implementación actual |
| --- | --- |
| Aplicación | TypeScript y Vite. Interfaz HTML y CSS con controles táctiles. |
| Gráficos | Three.js con WebGPU y respaldo WebGL 2. [Escena y cámaras](../src/scene.ts). |
| Navegación | [Modelo propio](../src/sim.ts) a 60 pasos por segundo. Viento aparente vectorial, inercia, escora, respuesta del timón y una polar de prueba. |
| Mar | La superficie, la boya y cinco puntos del casco consultan la misma función de oleaje. |
| Controles | [Bucle de juego](../src/main.ts) con simulación independiente del ritmo de dibujo. |
| Pruebas | [Node Test Runner](../tests/sim.test.mjs), comprobación de tipos y compilación de producción con `npm run check`. [Pruebas de escuela](../tests/mission.test.mjs) y [Chrome](../scripts/browser.mjs) en local. Actions solo arranca a mano. |
