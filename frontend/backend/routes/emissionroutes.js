const express = require('express');
const router = express.Router();

const { createEmission, getEmissions, getStats } = require('../controllers/emissioncontroller');

router.post('/', createEmission);
router.get('/', getEmissions);
router.get('/stats', getStats);

module.exports = router;