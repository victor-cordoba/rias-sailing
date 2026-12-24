# Publicar una versión

Unir a `main` publica: Hostinger compila ese commit y lo sirve en menos de un par de minutos. Por eso publica un solo encargo cada vez, y lo hace con este orden. Los comandos con todas sus opciones están en [PARAMETROS](PARAMETROS.md); el alojamiento y sus incidencias, en [HOSTINGER](HOSTINGER.md).

## 1. Reunir las ramas

1. Parte de `main` recién descargada, en una rama propia. Apunta el SHA de `main`: es la versión a la que se vuelve si algo sale mal.
2. Lee el resumen de cierre de cada rama que vayas a unir: de dónde sale, qué otras lleva dentro y dónde puede chocar.
3. Une con `git merge --no-ff`, de una en una, en el orden en que dependen unas de otras. Pasa `npm test` tras cada conflicto resuelto.
4. Deja fuera lo que aún espera el visto bueno del propietario ([TRABAJO](TRABAJO.md#qué-espera-el-visto-bueno)).
5. Los archivos horneados (sombras de contacto, fondos, texturas generadas) no se mezclan a mano: se vuelven a generar con su guion cuando dos ramas tocan lo mismo.

## 2. Numerar

La versión es `mayor.menor.parche`. Cada tanda de novedades sube el número del medio (0.24.0 → 0.25.0). Un arreglo urgente sobre lo publicado sube el último (0.16.0 → 0.16.1).

El número se escribe en:

- `package.json` y `package-lock.json` (`npm version 0.25.0 --no-git-tag-version` cambia los dos).
- [CHANGELOG](../CHANGELOG.md), con un apartado nuevo arriba.
- El texto alternativo de la insignia en [README](../README.md) y [README.en](../README.en.md), y las insignias [flota.svg](portada/flota.svg) y [flota-en.svg](portada/flota-en.svg), junto con sus cifras de barcos, salidas y paseos.
- [PROGRESS](../PROGRESS.md), con la entrada de la versión.

El número que el jugador ve junto a Ajustes y el de `version.json` los pone [verify-dist.mjs](../scripts/verify-dist.mjs) al compilar, a partir de `package.json`. No se tocan a mano.

## 3. Probar

Todo en local. GitHub Actions solo arranca a mano y no se usa para esto.

1. **Pruebas de Node, tipos y compilación**: `npm ci` y `npm run check`. Deja `dist` listo y escribe `dist/version.json` con la versión y la huella.
2. **Suites de navegador con WebGL 2.** Con `npm run preview` (sirve `dist` en el 4173) y `npm run dev` (sirve el código en el 5173) en marcha, cada uno en su proceso:

   ```sh
   node scripts/browser.mjs mandos
   node scripts/browser.mjs tableta
   node scripts/browser.mjs islas
   node scripts/voyage.mjs
   node scripts/crossing.mjs
   node scripts/fleet.mjs
   node scripts/rescue.mjs
   node scripts/crew.mjs
   node scripts/title.mjs
   node scripts/chart-departure.mjs
   node scripts/cameras.mjs
   ```

   No cambies nada en `src/` mientras corren: Vite recarga la página y fallan. Si una falla, repite solo esa.
3. **Recorrido con WebGPU**, que es con lo que dibuja el iPhone y que las suites anteriores no usan. Un atributo mal nombrado o un sombreador que WebGL acepta puede dejar el fotograma en negro solo ahí. Como mínimo, sin errores de consola: inicio, los cuatro barcos por fuera y a bordo, regata, vuelco, selector de tripulantes, noche, Fariña Express con Gaspar a la vista y las vistas `?vista=` de la costa que haya cambiado. `WEBGPU=1` lo activa en los guiones que lo admiten.
4. **Mirar las capturas** de las suites en móvil, tableta y escritorio: las dos cámaras, caña, mayor, viento, pausa y reinicio.
5. Apunta qué se probó con qué. WebGL y WebGPU por software sirven para ver que se dibuja bien. No miden fluidez: eso solo lo da un dispositivo real con `?medir`.

## 4. Documentos de cada versión

Antes de unir, con la versión ya compilada.

| Documento | Qué se hace |
| --- | --- |
| [CHANGELOG](../CHANGELOG.md) | Apartado `## 0.25.0 · Título corto`, con una línea por novedad, escrita para quien juega: qué ve o qué puede hacer, no qué archivo cambió |
| [README](../README.md) y [README.en](../README.en.md) | Dicen lo mismo en los dos idiomas. Breves y para jugadores: todas las funciones que tiene el juego, con una foto que ilustre cada bloque. Revisa versión, cifras y texto alternativo de la insignia |
| [Imágenes de la portada](portada/README.md) | Para cambiar una, se guarda la nueva con el mismo nombre y proporción. La sustituida pasa a [pruebas/portada](pruebas/portada/). Su tabla dice de dónde sale cada una |
| [Galería](galeria/README.md) | Se rehacen las fotos, se miran y se regenera el índice. Pasos abajo |
| [Cómo se hizo](COMO-SE-HIZO.md) y [The making of](MAKING-OF.md) | Dicen lo mismo. Se añade la etapa nueva, los antes y después de lo que cambió, las cifras ([cifras-es.svg](proceso/ui/cifras-es.svg), [cifras-en.svg](proceso/ui/cifras-en.svg) y su texto alternativo) y el [diario de commits](proceso/commits.md) |
| [JUGAR](JUGAR.md) | Los mandos y funciones nuevos |
| [PENDIENTES](PENDIENTES.md) | Se marca lo hecho y lo que sigue faltando |
| [CONTRATOS](CONTRATOS.md) | Solo si nació una regla que hay que conservar |
| [PROGRESS](../PROGRESS.md) | Entrada de la versión: ramas unidas con su SHA, pruebas pasadas, lo que quedó sin probar, lo que el propietario aún no ha visto y la versión anterior recuperable |

En los documentos públicos solo salen renders y capturas del juego. Nunca fotos reales de personas ni comparaciones con ellas.

### Galería

La [galería](galeria/README.md) reúne las mejores fotos del juego. Cada foto está descrita en `docs/galeria/tomas.json` (las de cámara libre) o en `docs/galeria/pantallas.json` (inicio, selector y Fariña), con las claves que explica [TOMAS](galeria/TOMAS.md).

1. Arranca el servidor de desarrollo en el puerto de la galería: `npx vite --host 127.0.0.1 --port 5191 --strictPort`.
2. `node scripts/galeria/fotos.mjs` rehace todas las tomas de cámara libre, a unos veinte segundos cada una. Con nombres detrás, solo esas.
3. `node scripts/galeria/juego.mjs` rehace inicio, selector y Fariña. Fariña tarda varios minutos.
4. Mira cada foto de cerca. La que salga floja se repite o se retira; una foto que falta no sale en el índice.
5. `node scripts/galeria/indice.mjs` escribe el `README.md` de la galería. No se edita a mano.
6. Una foto nueva es una entrada nueva en `tomas.json`. Con el mismo nombre, sustituye a la anterior.
7. `docs/galeria/nota.md`, si existe, sale bajo la cabecera: avisa de lo que se ve en las fotos y aún no está publicado. Ponla al día.

Una toma con la clave `pendiente` enseña algo que espera el visto bueno. Al aprobarse, se quita la clave y pasa a su apartado.

## 5. Unir y publicar

1. Comprueba que `main` no ha cambiado desde que partiste. Si cambió, une ese `main` en tu rama y repite las pruebas afectadas.
2. Sube tu rama y adelanta `main` hasta ella, sin PR y sin forzar:

   ```sh
   git push -u origin <tu-rama>
   git push origin HEAD:main
   ```

3. No lances otro despliegue por otra vía. Hostinger es el único que publica.

## 6. Comprobar lo publicado

1. Espera uno o dos minutos y abre `/version.json` en la web. `version` y `build` deben ser los de tu `dist/version.json`.
2. Compara la portada y los JS y CSS servidos con los de `dist`. Una respuesta correcta no demuestra una partida jugable: abre el juego y entra en lo nuevo.
3. Si sale la versión anterior, espera y repite antes de tocar nada. Qué mirar después está en [HOSTINGER](HOSTINGER.md#si-falla).
4. Apunta en [PROGRESS](../PROGRESS.md) el SHA, la huella y la hora, y deja el resumen de cierre.

## 7. Volver atrás

Nunca se fuerza `main` ni se borra el commit malo. Se publica un commit nuevo con el contenido de la versión buena:

```sh
git restore --source=<sha-bueno> --staged --worktree -- .
git commit -m "Vuelve a la 0.24.0"
git push origin HEAD:main
```

Luego se comprueba como cualquier publicación: la huella debe ser la de la versión buena. Si solo falla una novedad, es mejor quitar esa novedad con un commit nuevo y conservar el resto.
