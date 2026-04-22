// Utilidades para grabar PouchDB
const db = new PouchDB('mensajes');

function notificarErrorClientes(mensaje) {
  return self.clients
    .matchAll({ type: 'window', includeUncontrolled: true })
    .then(function (clientList) {
      clientList.forEach(function (client) {
        client.postMessage({ type: 'error-toast', message: mensaje });
      });
    });
}

function guardarMensaje(mensaje) {
  mensaje._id = new Date().toISOString();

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
}

// Postear mensajes a la API
function postearMensajes() {
  const posteos = [];

  return db
    .allDocs({ include_docs: true })
    .then(function (docs) {
      docs.rows.forEach(function (row) {
        const doc = row.doc;

        const fetchPom = fetch('api', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(doc),
        })
          .then(function (res) {
            if (!res.ok) {
              return notificarErrorClientes(
                'No se pudo sincronizar un mensaje con el servidor.',
              ).then(function () {
                return Promise.reject(new Error('HTTP ' + res.status));
              });
            }
            return db.remove(doc);
          })
          .catch(function () {
            return notificarErrorClientes(
              'Error al sincronizar mensajes desde la base de datos.',
            );
          });

        posteos.push(fetchPom);
      });

      return Promise.all(posteos);
    })
    .catch(function () {
      return notificarErrorClientes('Error al leer la base de datos local.');
    });
}
