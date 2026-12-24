# Cómo se trabaja

Normas para organizar el trabajo sin gastar de más. Las generales están en [AGENTS](../AGENTS.md). Lo que encarece el proyecto son las conversaciones largas, que obligan a releer todo en cada paso. No lo encarece tener varios encargos abiertos a la vez.

## Un encargo

- **Una sola cosa, con objetivo, límite y final.** «La caseta del J/80 más suave, sin tocar la bañera, terminada cuando la foto del juego se parezca a la real». Nunca «mejorar» en general.
- **Se propone antes de empezar** y espera el visto bueno del propietario, salvo lo que ya está en [PENDIENTES](PENDIENTES.md) con su aprobación.
- **Tres intentos como máximo.** Si al tercero no sale, se para, se guarda lo hecho en su rama y se cuenta qué se probó, por qué falló y qué habría que decidir.
- **Empieza comprobando en el código** que el punto sigue pendiente. Los documentos pueden ir por detrás.
- **Lee solo los archivos necesarios** y haz las capturas justas para comprobar el resultado: un antes y un ahora.
- **No amplíes el encargo.** Lo que descubras por el camino se apunta en el resumen de cierre para que alguien lo proponga después.

## Relevo

Un encargo que se alarga o cambia de tema se cierra y sigue en una conversación nueva, que parte solo del resumen. Lo mismo con una revisión de algo ya entregado: empieza de cero con su resumen, no en la conversación vieja.

El resumen de cierre tiene quince líneas como máximo:

1. Qué se hizo, con la rama y el SHA, y de qué rama y SHA parte.
2. Qué falta.
3. Archivos clave.
4. Decisiones tomadas y quién las tomó.
5. Qué no funcionó, para que nadie lo repita.
6. Qué se probó y con qué (pruebas de Node, WebGL, WebGPU, dispositivo real) y qué quedó sin probar.
7. Qué espera el visto bueno del propietario.

## Carriles

Dos encargos no escriben a la vez en los mismos archivos. Se abre uno por carril, y carriles distintos pueden ir a la vez.

| Carril | Archivos |
| --- | --- |
| Costa | `src/terrain.ts`, `src/homes.ts`, `src/coast-*.ts`, `src/paseo*.ts` |
| Barcos | Los cascos, el aparejo y las velas: `src/kite*.ts`, `src/bow-wave.ts`, `public/j80/` y los de cada barco |
| Tripulación | `src/skipper.ts`, `src/crew-*.ts`, `scripts/tripulacion/` |
| Fariña Express | `src/express.ts`, `src/express-*.ts` |
| Juego | `src/main.ts`, `src/sim.ts`, `src/settings.ts` |
| Cámaras | `src/cameras.ts` |
| Documentos | `docs/`, los README y el CHANGELOG |
| Publicar | Une ramas en `main`. Solo uno, nunca dos a la vez |

Si un encargo necesita un archivo de otro carril, se dice en el resumen para que quien una sepa dónde puede haber conflicto. Una rama que sale de otra sin unir lo dice también: al unirla entra la otra.

## Qué espera el visto bueno

Se puede hacer, guardar en una rama y enseñar sin preguntar. Antes de publicar, el propietario tiene que haber visto y aprobado:

- Un personaje nuevo o rehecho, y cualquier cambio en su cara, su ropa o su postura.
- La forma de un barco: casco, cubierta, bañera, aparejo.
- Pantallas e identidad: inicio, selector, menús, logo, colores y tipografía.
- Música y voces.
- Cualquier gasto, con el precio por delante.
- Lo que cambie la visibilidad del repositorio, el dominio o el alojamiento. Eso solo lo hace él.

Se le enseña con una imagen o un vídeo corto que se haya mirado antes de cerca, con la foto real o el estado anterior al lado. Lo publicado sin que lo haya visto se apunta en el resumen de la versión, y si no le gusta se quita con un commit nuevo.

Arreglos de fallos, pruebas y documentos no esperan.

## No borrar

- Lo que se sustituye se guarda: capturas en [pruebas](pruebas/), modelos y diseños descartados en su carpeta o en su rama.
- Al rehacer un personaje o un barco, el anterior no se elimina sin avisar.
- Las ramas entregadas se quedan. No se fuerza ni se reescribe ninguna.
- Los archivos que no caben en Git se guardan fuera, y el documento que los usa dice dónde se regeneran, no dónde están en una máquina.
