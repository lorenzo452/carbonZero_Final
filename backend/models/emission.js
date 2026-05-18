const mongoose = require('mongoose');

const emissionSchema = new mongoose.Schema({
  electricity: Number,
  transport: Number,
  fuel: Number,
  totalCO2: Number,
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Emission', emissionSchema);