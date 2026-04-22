# Taller – Offline Synchronization (Sesión 15)

**Curso:** Electiva III – PWA · UPTC – Escuela de Ingeniería de Sistemas  
**Documento base:** `Sesion15-OfflineSync.docx.pdf`

Este documento resume los **pasos del taller** indicados en la guía y las **respuestas a las actividades** grupales, alineadas con el estado actual del proyecto en esta carpeta.

---

## Alcance: servidor (API) y parte visual (cliente)

Sí: la solución cubre **ambas capas** de forma coordinada.

| Capa | Qué se tocó | Rol en las actividades |
|------|-------------|-------------------------|
| **Servidor (Node/Express)** | `server/routes.js` (también `server/server.js` ya monta `/api`) | **Act. 1, 2 y 4:** autosecuencial de `_id`, `DELETE` por id, validación de campos en POST. Toda lógica de negocio y consistencia de datos vive aquí. |
| **Parte visual / front** | `public/js/app.js`, `index.html` (timeline, modal, toasts) | **Act. 3 y 5:** función para POST desde el navegador, mensajes en el `#timeline` vía `crearMensajeHTML`, toasts de error con `$.mdtoast`. |
| **PWA (service worker, offline)** | `public/js/sw-db.js`, registro y mensajes en `app.js` | **Act. 5:** errores al guardar en IndexedDB o al sincronizar: el SW notifica a la ventana; la UI muestra el mismo patrón de toast. |

- **ID autosecuencial, borrado y validación (1, 2, 4):** se implementa en el **servidor**; el cliente solo envía y consume JSON.  
- **Nuevo envío y feedback al usuario (3, 5):** se implementa en el **cliente** (y SW para almacenamiento local): lo que el usuario *ve* (burbuja, toast) es responsabilidad de `app.js` + estilos existentes en `public/css/`.

---

## Prerrequisitos y preparación (resumen del PDF)

| Requisito | Acción |
|-----------|--------|
| Node.js | Instalar desde [nodejs.org](https://nodejs.org/en/download/current) |
| npm | Comprobar con `node -v` y `npm -v` |
| Cliente API | Postman, Requestly, Boomerang, Talend API Tester, etc. |

**Estructura del proyecto:** los recursos que antes estaban en `src` pasan a `public`; en `public/js` aparecen `sw-db.js`, `sw-utils.js`; en `libs` hay plugins (p. ej. **mdtoast** en `index.html`); en `server`, `routes.js` y `server.js` (Express).

**Instalación:** en la raíz del proyecto, `npm install` y, si npm reporta vulnerabilidades, `npm audit fix` (o el comando que indique su versión de npm).

**Ejecución:** el script de desarrollo está en `package.json` (p. ej. `npm run dev` con `nodemon`). En Windows, si el script falla, adaptar la línea al entorno. Antes, en `.jshintrc` o `jshintrc`, declarar la global `$` si hace falta para JSHint.

**Comprobar el servidor:** mensaje en consola del tipo “Servidor corriendo en puerto 3000” y en el navegador `http://localhost:3000`.

**API:** prefijo `/api` montado en `server.js` sobre las rutas de `routes.js`. **GET** `http://localhost:3000/api` — lista de mensajes. **POST** — creación (body JSON con `user` y `mensaje`).

**Front:** en `app.js`, `getMensajes()` hace `fetch` a `api` y pinta con `crearMensajeHTML` en el `<ul id="timeline">`. **Service Worker:** en `sw.js`, las peticiones a `/api` pasan por `manejoApiMensajes` en `sw-utils.js` (POST offline → PouchDB en `sw-db.js`; GET con *network* y *cache fallback*).

---

## Actividad 1 – ID autosecuencial por mensaje

**Enunciado:** generar automáticamente un `_id` autosecuencial; evidenciar con capturas (código y prueba).

**Implementación (servidor):** contador `nextMensajeId` en memoria: el dato semilla y cada nuevo mensaje en POST reciben `String(nextMensajeId++)`.

**Código clave** (`server/routes.js`):

```5:13:server/routes.js
var nextMensajeId = 1;

const mensajes = [
  {
    _id: String(nextMensajeId++),
    user: 'spiderman',
    mensaje: 'Hola Mundo',
  },
];
```

```36:40:server/routes.js
  const mensaje = {
    _id: String(nextMensajeId++),
    user: String(user).trim(),
    mensaje: String(texto).trim(),
  };
```

**Parte visual / cliente:** no cambia el HTML; al cargar, `getMensajes()` pinta lo que el servidor devuelve (cada item ya trae su `_id` en el JSON, aunque el template actual muestre solo `user` y texto del mensaje).

**Prueba:** Tras un POST válido, la respuesta JSON incluye `mensaje._id` como `"2"`, `"3"`, etc.

---

## Actividad 2 – Endpoint para eliminar un mensaje por `id`

**Enunciado:** endpoint que reciba el `id` en la ruta (REST) y elimine ese registro; evidenciar con capturas.

**Implementación (servidor):** `router.delete('/:id', …)`; búsqueda por `_id` y `splice`; **404** si no existe.

**Código clave** (`server/routes.js`):

```50:70:server/routes.js
// Delete mensaje por id
router.delete('/:id', function (req, res) {
  const idBuscado = String(req.params.id);
  const idx = mensajes.findIndex(function (m) {
    return String(m._id) === idBuscado;
  });

  if (idx === -1) {
    return res.status(404).json({
      ok: false,
      error: 'No existe un mensaje con el id indicado.',
    });
  }

  const eliminado = mensajes.splice(idx, 1)[0];

  res.json({
    ok: true,
    eliminado: eliminado,
  });
});
```

**Parte visual:** la guía no exige un botón “Borrar” en la UI; el borrado se prueba con **Postman/curl** (`DELETE http://localhost:3000/api/<id>`). La lista en pantalla se actualizaría con un F5 o volviendo a llamar a `getMensajes()`.

**Ejemplos:** `DELETE /api/2` (200 con `eliminado`); `DELETE /api/999` (404).

---

## Actividad 3 – Función `enviarNuevoMensaje(user, mensaje)`

**Enunciado:** POST equivalente a Postman, invocable desde la **consola del navegador**, y que el mensaje se vea en el chat.

**Implementación (cliente + parte visual):** `fetch` POST a `api`; si el servidor responde OK, se llama a `crearMensajeHTML(mensaje, user)` que inserta el `<li>` en `#timeline` (misma lógica que al enviar desde el modal).

**Código clave** (`public/js/app.js`):

```169:202:public/js/app.js
/**
 * Envía un mensaje por POST (equivalente a probar en Postman).
 * Uso en consola: enviarNuevoMensaje('spiderman', 'Hola desde consola');
 */
function enviarNuevoMensaje(user, mensaje) {
  return fetch('api', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ user: user, mensaje: mensaje }),
  })
    .then(function (res) {
      return res.json().then(function (body) {
        return { res: res, body: body };
      });
    })
    .then(function (r) {
      if (!r.res.ok || (r.body && r.body.ok === false)) {
        var msg =
          (r.body && r.body.error) || 'Error al enviar el mensaje.';
        mostrarErrorToast(msg);
        return r.body;
      }
      crearMensajeHTML(mensaje, user);
      return r.body;
    })
    .catch(function (err) {
      mostrarErrorToast('Error de red al enviar el mensaje.');
      throw err;
    });
}

window.enviarNuevoMensaje = enviarNuevoMensaje;
```

**Uso en consola (F12):**

```text
enviarNuevoMensaje('ironman', 'Hola desde la consola');
```

**Evidencia sugerida:** consola + captura del timeline con la nueva burbuja.

---

## Actividad 4 – Validación de `user` y `mensaje` en el POST

**Enunciado:** no añadir al arreglo si `user` o `mensaje` vienen vacíos o nulos.

**Implementación (servidor):** función `isNonEmptyString` y respuesta **400** con JSON de error (el cliente y Postman reciben el mismo cuerpo).

**Código clave** (`server/routes.js`):

```15:17:server/routes.js
function isNonEmptyString(value) {
  return value != null && String(value).trim() !== '';
}
```

```25:34:server/routes.js
router.post('/', function (req, res) {
  var user = req.body.user;
  var texto = req.body.mensaje;

  if (!isNonEmptyString(user) || !isNonEmptyString(texto)) {
    return res.status(400).json({
      ok: false,
      error: 'Los campos user y mensaje son obligatorios y no pueden estar vacíos o nulos.',
    });
  }
```

**Parte visual:** al enviar desde la app, `fetch` valida con `!r.res.ok` y el toast muestra el `error` del servidor (`app.js` en el manejador del botón y en `enviarNuevoMensaje`).

---

## Actividad 5 – Notificaciones de error (toast, parte visual + SW)

**Enunciado:** usar la librería de toasts del proyecto (aquí **mdtoast** vía `$.mdtoast` en `index.html`) para errores de: obtención de mensajes recientes, y almacenamiento (incl. base local en el flujo PouchDB/service worker).

**1) Toast de error reutilizable y GET de mensajes** (`public/js/app.js`):

```120:126:public/js/app.js
function mostrarErrorToast(mensaje) {
  $.mdtoast(mensaje, {
    type: 'error',
    interaction: true,
    actionText: 'OK',
  });
}
```

```204:222:public/js/app.js
function getMensajes() {
  fetch('api')
    .then(function (res) {
      if (!res.ok) {
        throw new Error('HTTP ' + res.status);
      }
      return res.json();
    })
    .then((posts) => {
      console.log(posts);
      posts.forEach((post) => crearMensajeHTML(post.mensaje, post.user));
    })
    .catch(function () {
      mostrarErrorToast(
        'No se pudieron obtener los mensajes más recientes.',
      );
    });
}
```

**2) POST desde la UI: toast si el servidor responde error o red** (fragmento del manejador del botón de enviar):

```153:166:public/js/app.js
    .then(function (r) {
      if (!r.res.ok || (r.body && r.body.ok === false)) {
        var msg =
          (r.body && r.body.error) || 'Error al almacenar o enviar el mensaje.';
        mostrarErrorToast(msg);
        return;
      }
      console.log('app.js', r.body);
      crearMensajeHTML(mensaje, usuario);
    })
    .catch(function (err) {
      console.log('app.js error:', err);
      mostrarErrorToast('Error de red o del servidor al enviar el mensaje.');
    });
```

**3) Service worker → misma apariencia de error en pantalla** (el SW no puede mostrar toasts directamente; se usa `postMessage`):

```4:15:public/js/app.js
if (navigator.serviceWorker) {
  if (url.includes('localhost')) {
    swLocation = '/sw.js';
  }

  navigator.serviceWorker.register(swLocation);
  navigator.serviceWorker.addEventListener('message', function (e) {
    if (e.data && e.data.type === 'error-toast' && e.data.message) {
      mostrarErrorToast(e.data.message);
    }
  });
}
```

**4) PouchDB / sincronización** (`public/js/sw-db.js` — notificación al cliente y manejo de `put` fallido):

```4:12:public/js/sw-db.js
function notificarErrorClientes(mensaje) {
  return self.clients
    .matchAll({ type: 'window', includeUncontrolled: true })
    .then(function (clientList) {
      clientList.forEach(function (client) {
        client.postMessage({ type: 'error-toast', message: mensaje });
      });
    });
}
```

```17:40:public/js/sw-db.js
  return db
    .put(mensaje)
    .then(function () {
      self.registration.sync.register('nuevo-post');

      const newResp = { ok: true, offline: true };

      return new Response(JSON.stringify(newResp));
    })
    .catch(function () {
      return notificarErrorClientes(
        'No se pudo guardar el mensaje en la base de datos local.',
      ).then(function () {
        return new Response(
          JSON.stringify({
            ok: false,
            error: 'Error al almacenar en la base de datos',
          }),
          {
            status: 500,
            headers: { 'Content-Type': 'application/json' },
          },
        );
      });
    });
```

**Evidencia sugerida:** forzar 400 (POST inválido) y capturar el toast; detener el servidor y recargar para intentar forzar el error en `getMensajes` (dependiendo de caché/red).

---

## Nota sobre el Service Worker (caché)

Tras cambios en `sw-db.js` / `app.js`, conviene recargar forzado o subir de versión el caché en `sw.js` (p. ej. `static-v3`) para instalar el worker nuevo. En DevTools → Application → Service Workers se puede *Unregister*.

---

## Referencia rápida de endpoints (después de los cambios)

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api` | Lista todos los mensajes |
| POST | `/api` | Crea mensaje; asigna `_id` autosecuencial; valida `user` y `mensaje` |
| DELETE | `/api/:id` | Elimina el mensaje cuyo `_id` coincide con `:id` |

---

*Las capturas de pantalla pedidas en el PDF deben anexarse a la entrega en el aula; este documento incluye además **fragmentos de código** y la separación **servidor / cliente (UI + SW)** para entregar en un solo lugar.*
