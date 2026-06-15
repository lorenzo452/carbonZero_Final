const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();

const authRoutes = require("./routes/authRoutes");
const emissionRoutes = require("./routes/emissionroutes");

const app = express();

const PORT = process.env.PORT || 4000;
const MONGO_URI =
  process.env.MONGO_URI || "mongodb://127.0.0.1:27017/carbonzero";

// Autoriser le frontend React/Vite
app.use(
  cors({
    origin: [
      "http://localhost:5173",
      "http://localhost:5174",
      "http://localhost:5175",
      "http://localhost:5176",
    ],
    credentials: true,
  })
);

// Lire les données JSON envoyées par le frontend
app.use(express.json());

// Route de test
app.get("/", (req, res) => {
  res.json({
    message: "CarbonZero backend is running",
    status: "OK",
  });
});

// Routes API
app.use("/api/auth", authRoutes);
app.use("/api/emissions", emissionRoutes);

// Gestion des routes inexistantes
app.use((req, res) => {
  res.status(404).json({
    message: "Route introuvable",
    path: req.originalUrl,
  });
});

// Connexion MongoDB + lancement du serveur
mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log("MongoDB connecté ✅");

    app.listen(PORT, () => {
      console.log(`Serveur lancé sur le port ${PORT} ✅`);
      console.log(`API disponible sur http://localhost:${PORT}`);
    });
  })
  .catch((error) => {
    console.error("Erreur MongoDB :", error.message);
  });