const express = require('express');
const bodyParser = require('body-parser');
const path = require('path');

const app = express();

const publicPath = path.resolve(__dirname, '../public');
const port = process.env.PORT || 3000;
const host = process.env.HOST || 'localhost';

app.use(bodyParser.json()); // support json encoded bodies
app.use(bodyParser.urlencoded({ extended: true })); // support encoded bodies

// Directorio Público
app.use(express.static(publicPath));

// Rutas
const routes = require('./routes');
app.use('/api', routes);

app.listen(port, (err) => {
  if (err) throw new Error(err);

  const displayHost = host === '0.0.0.0' ? 'localhost' : host;
  console.log(`Servidor corriendo en puerto ${port}`);
  console.log(`URL local: http://${displayHost}:${port}`);
});
