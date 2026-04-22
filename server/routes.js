// Routes.js - Módulo de rutas
var express = require('express');
var router = express.Router();

var nextMensajeId = 1;

const mensajes = [
  {
    _id: String(nextMensajeId++),
    user: 'spiderman',
    mensaje: 'Hola Mundo',
  },
];

function isNonEmptyString(value) {
  return value != null && String(value).trim() !== '';
}

// Get mensajes
router.get('/', function (req, res) {
  res.json(mensajes);
});

// Post mensaje
router.post('/', function (req, res) {
  var user = req.body.user;
  var texto = req.body.mensaje;

  if (!isNonEmptyString(user) || !isNonEmptyString(texto)) {
    return res.status(400).json({
      ok: false,
      error: 'Los campos user y mensaje son obligatorios y no pueden estar vacíos o nulos.',
    });
  }

  const mensaje = {
    _id: String(nextMensajeId++),
    user: String(user).trim(),
    mensaje: String(texto).trim(),
  };

  mensajes.push(mensaje);

  res.json({
    ok: true,
    mensaje: mensaje,
  });
});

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

module.exports = router;
