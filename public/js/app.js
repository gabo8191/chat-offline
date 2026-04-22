var url = window.location.href;
var swLocation = '/sw.js';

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

// Referencias de jQuery

var titulo = $('#titulo');
var nuevoBtn = $('#nuevo-btn');
var salirBtn = $('#salir-btn');
var cancelarBtn = $('#cancel-btn');
var postBtn = $('#post-btn');
var avatarSel = $('#seleccion');
var timeline = $('#timeline');

var modal = $('#modal');
var modalAvatar = $('#modal-avatar');
var avatarBtns = $('.seleccion-avatar');
var txtMensaje = $('#txtMensaje');

// El usuario, contiene el ID del hÃ©roe seleccionado
var usuario;

// ===== Codigo de la aplicaciÃ³n

function crearMensajeHTML(mensaje, personaje) {
  var content = `
    <li class="animated fadeIn fast">
        <div class="avatar">
            <img src="img/avatars/${personaje}.jpg">
        </div>
        <div class="bubble-container">
            <div class="bubble">
                <h3>@${personaje}</h3>
                <br/>
                ${mensaje}
            </div>

            <div class="arrow"></div>
        </div>
    </li>
    `;

  timeline.prepend(content);
  cancelarBtn.click();
}

// Globals
function logIn(ingreso) {
  if (ingreso) {
    nuevoBtn.removeClass('oculto');
    salirBtn.removeClass('oculto');
    timeline.removeClass('oculto');
    avatarSel.addClass('oculto');
    modalAvatar.attr('src', 'img/avatars/' + usuario + '.jpg');
  } else {
    nuevoBtn.addClass('oculto');
    salirBtn.addClass('oculto');
    timeline.addClass('oculto');
    avatarSel.removeClass('oculto');

    titulo.text('Seleccione Personaje');
  }
}

// Seleccion de personaje
avatarBtns.on('click', function () {
  usuario = $(this).data('user');

  titulo.text('@' + usuario);

  logIn(true);
});

// Boton de salir
salirBtn.on('click', function () {
  logIn(false);
});

// Boton de nuevo mensaje
nuevoBtn.on('click', function () {
  modal.removeClass('oculto');
  modal.animate(
    {
      marginTop: '-=1000px',
      opacity: 1,
    },
    200,
  );
});

// Boton de cancelar mensaje
cancelarBtn.on('click', function () {
  if (!modal.hasClass('oculto')) {
    modal.animate(
      {
        marginTop: '+=1000px',
        opacity: 0,
      },
      200,
      function () {
        modal.addClass('oculto');
        txtMensaje.val('');
      },
    );
  }
});

function mostrarErrorToast(mensaje) {
  $.mdtoast(mensaje, {
    type: 'error',
    interaction: true,
    actionText: 'OK',
  });
}

// Boton de enviar mensaje
postBtn.on('click', function () {
  var mensaje = txtMensaje.val();
  if (mensaje.length === 0) {
    cancelarBtn.click();
    return;
  }

  var data = {
    mensaje: mensaje,
    user: usuario,
  };

  fetch('api', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  })
    .then(function (res) {
      return res.json().then(function (body) {
        return { res: res, body: body };
      });
    })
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
});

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

// Obtener mensajes del servidor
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

getMensajes();

// Detectar cambios de conexión
function isOnline() {
  if (navigator.onLine) {
    // tenemos conexión
    // console.log('online');
    $.mdtoast('Online', {
      interaction: true,
      interactionTimeout: 1000,
      actionText: 'OK!',
    });
  } else {
    // No tenemos conexión
    $.mdtoast('Offline', {
      interaction: true,
      actionText: 'OK',
      type: 'warning',
    });
  }
}

window.addEventListener('online', isOnline);
window.addEventListener('offline', isOnline);

isOnline();
