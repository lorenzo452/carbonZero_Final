const express = require("express");

const {
  createEmission,
  getMyEmissions,
  getEmissionStats,
  deleteEmission,
} = require("../controllers/emissioncontroller");

const router = express.Router();

router.post("/", createEmission);

router.get("/", getMyEmissions);

router.get("/stats", getEmissionStats);

router.delete("/:id", deleteEmission);

module.exports = router;