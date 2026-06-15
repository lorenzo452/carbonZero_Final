const mongoose = require("mongoose");

const emissionSchema = new mongoose.Schema(
  {
    userEmail: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },

    title: {
      type: String,
      default: "Nouveau calcul CO₂",
    },

    period: {
      type: String,
      default: "Mensuel",
    },

    location: {
      type: String,
      default: "Cameroun",
    },

    electricityCO2: {
      type: Number,
      default: 0,
    },

    transportCO2: {
      type: Number,
      default: 0,
    },

    fuelCO2: {
      type: Number,
      default: 0,
    },

    generatorCO2: {
      type: Number,
      default: 0,
    },

    totalCO2: {
      type: Number,
      default: 0,
    },

    mainCategory: {
      type: String,
      default: "Non défini",
    },

    score: {
      type: String,
      default: "A",
    },

    details: {
      electricityKwh: {
        type: Number,
        default: 0,
      },

      transportKm: {
        type: Number,
        default: 0,
      },

      fuelLitres: {
        type: Number,
        default: 0,
      },

      generatorHours: {
        type: Number,
        default: 0,
      },

      generatorFuel: {
        type: String,
        default: "diesel",
      },
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Emission", emissionSchema);