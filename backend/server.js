const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();

// ✅ Middleware
app.use(cors());
app.use(express.json());

// ✅ Routes
app.use('/api/emissions', require('./routes/emissionroutes'));

// ✅ Route test simple
app.get('/test', (req, res) => {
  res.send('TEST OK');
});

// ✅ Route racine
app.get('/', (req, res) => {
  res.send('Backend OK 🔥');
});

// ✅ Connexion MongoDB
mongoose.connect('mongodb://127.0.0.1:27017/lowcarbon')
  .then(() => console.log('MongoDB connecté'))
  .catch(err => console.log(err));

// ✅ Lancer serveur
app.listen(4000, () => {
  console.log('Server running on port 4000');
});