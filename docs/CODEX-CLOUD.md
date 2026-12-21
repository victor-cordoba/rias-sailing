# Abrir el proyecto en Codex Cloud

El repositorio y las conversaciones son independientes. La primera tarea se crea al enviarla en Codex. El repositorio ya contiene código ejecutable, ocho pruebas de navegación en la versión de partida y toda la investigación de esta fase.

## Desde el iPad

1. Abre [Codex Cloud](https://chatgpt.com/codex/cloud) con la cuenta de ChatGPT que tenga acceso al proyecto. Si usas la aplicación móvil, entra en Codex y elige un entorno de nube disponible.
2. Selecciona un entorno con acceso a **victor-cordoba/rias-sailing**, rama **main**. Si aparece un entorno predeterminado, puedes pedir que abra el repositorio desde él. Si necesitas crear un entorno, usa la web o la app de escritorio. Conecta la cuenta de GitHub correcta y limita el acceso al repositorio cuando sea posible. Que GitHub esté conectado en otro chat no garantiza acceso en este entorno.
3. Usa Node.js 24 y npm. Si el entorno pide un comando de instalación, usa `npm ci`. Para la prueba de mar basta el acceso al registro de paquetes. No añadas contraseñas de Hostinger, tokens de GitHub ni claves meteorológicas al prompt.
4. Pega el texto siguiente y envíalo. Deberías ver la nueva conversación y el resultado de la primera comprobación.

## Prompt de arranque

```text
Continúa O Capitán do Carallo - Conquista las Rías Baixas en el repositorio privado victor-cordoba/rias-sailing. Parte de main, revisa el estado y trabaja en una rama nueva sin pisar cambios. Lee AGENTS.md, README.md, PROYECTO.md, docs/investigacion/README.md, sus tres anexos y docs/HOSTINGER.md. El juego ya existe. Conserva el nombre, el lema, la arquitectura y la distinción entre costa simulada y geografía real.

Ejecuta npm ci y npm run check con Node 24. Implementa ahora la primera tarea de AGENTS.md. Quiero practicar la aproximación a una boya y la virada como ejercicios distintos, con caña de pivote y escota arrastrables a la vez en iPad, mandos alternativos accesibles, reinicio y pruebas. Prioriza el juego a pantalla completa y la vista desde la bañera. Mantén WebGPU y el respaldo WebGL 2.

Comprueba 390 × 844 y 1194 × 834, repite npm run check y arranca npm run dev en el puerto 5173. Dame la vista previa HTTPS privada si el entorno la ofrece. Distingue qué has probado de lo que queda por comprobar en Safari y en hardware físico. Responde en español.

Deja los cambios en una pull request hacia main si tienes permiso. No la fusiones. Hostinger es el destino de publicación automática de main. No cambies el dominio, no añadas otro hosting ni incluyas secretos. Si algo bloquea la vista previa, conserva el código, informa del error preciso y termina las pruebas que sí puedas hacer.
```

## Probar y publicar

- Si **HTTP Previews** está disponible, abre el puerto 5173 desde la propia tarea. Si falta, añade el puerto en los ajustes de ese entorno, aplica los cambios al chat y vuelve a abrirlo. La dirección `127.0.0.1` del servidor remoto es interna.
- Si no aparece una vista previa, se puede revisar la rama con la vista temporal de Hostinger una vez conectado GitHub. Comprueba que la URL procede de la solicitud de cambios correcta. No pongas datos privados en esa prueba.
- Revisa la partida y fusiona la solicitud cuando te convenza. El paso que activa la publicación automática es la llegada del cambio a `main` una vez conectada la web en Hostinger.
- Para otra sesión, vuelve a abrir el mismo chat o pide a Codex que consulte la rama y los cambios recientes. No hace falta transcribir el historial. Actualiza el estado del proyecto cuando complete un hito.

[Guía de Codex Cloud](https://learn.chatgpt.com/docs/cloud) · [Entornos y previsualización](https://learn.chatgpt.com/docs/environments/cloud-environments) · [Guía de Hostinger](HOSTINGER.md)
