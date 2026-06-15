const Emission = require("../models/emission");

const getMainCategory = (values) => {
  const categories = [
    { name: "Électricité", value: values.electricityCO2 },
    { name: "Transport", value: values.transportCO2 },
    { name: "Carburant", value: values.fuelCO2 },
    { name: "Groupe électrogène", value: values.generatorCO2 },
  ];

  const highest = categories.reduce((max, item) =>
    item.value > max.value ? item : max
  );

  if (!highest || highest.value === 0) {
    return "Non défini";
  }

  return highest.name;
};

const getScore = (totalCO2) => {
  if (totalCO2 <= 50) return "A";
  if (totalCO2 <= 150) return "B";
  if (totalCO2 <= 300) return "C";
  return "D";
};

const getUserFilter = (req) => {
  const userEmail = String(req.query.userEmail || "").toLowerCase().trim();
  const role = String(req.query.role || "user").toLowerCase().trim();

  if (role === "admin") {
    return {};
  }

  if (!userEmail) {
    return null;
  }

  return { userEmail };
};

const createEmission = async (req, res) => {
  try {
    const {
      userEmail,
      title = "Nouveau calcul CO₂",
      period = "Mensuel",
      location = "Cameroun",
      electricityKwh = 0,
      transportKm = 0,
      fuelLitres = 0,
      generatorHours = 0,
      generatorFuel = "diesel",
    } = req.body;

    if (!userEmail) {
      return res.status(400).json({
        message: "Email utilisateur obligatoire pour enregistrer le calcul.",
      });
    }

    const cleanUserEmail = String(userEmail).toLowerCase().trim();

    const electricityCO2 = Number(electricityKwh || 0) * 0.215;
    const transportCO2 = Number(transportKm || 0) * 0.21;
    const fuelCO2 = Number(fuelLitres || 0) * 2.31;

    const generatorFactor = generatorFuel === "petrol" ? 2.31 : 2.68;
    const generatorLitres = Number(generatorHours || 0) * 1.2;
    const generatorCO2 = generatorLitres * generatorFactor;

    const totalCO2 =
      electricityCO2 + transportCO2 + fuelCO2 + generatorCO2;

    const values = {
      electricityCO2,
      transportCO2,
      fuelCO2,
      generatorCO2,
    };

    const mainCategory = getMainCategory(values);
    const score = getScore(totalCO2);

    const emission = await Emission.create({
      userEmail: cleanUserEmail,
      title,
      period,
      location,

      electricityCO2: Number(electricityCO2.toFixed(2)),
      transportCO2: Number(transportCO2.toFixed(2)),
      fuelCO2: Number(fuelCO2.toFixed(2)),
      generatorCO2: Number(generatorCO2.toFixed(2)),
      totalCO2: Number(totalCO2.toFixed(2)),

      mainCategory,
      score,

      details: {
        electricityKwh: Number(electricityKwh || 0),
        transportKm: Number(transportKm || 0),
        fuelLitres: Number(fuelLitres || 0),
        generatorHours: Number(generatorHours || 0),
        generatorFuel,
      },
    });

    res.status(201).json({
      message: "Calcul carbone enregistré avec succès.",
      emission,
    });
  } catch (error) {
    res.status(500).json({
      message: "Erreur lors de l’enregistrement du calcul carbone.",
      error: error.message,
    });
  }
};

const getMyEmissions = async (req, res) => {
  try {
    const filter = getUserFilter(req);

    if (filter === null) {
      return res.status(400).json({
        message: "Email utilisateur manquant.",
      });
    }

    const emissions = await Emission.find(filter).sort({ createdAt: -1 });

    res.json(emissions);
  } catch (error) {
    res.status(500).json({
      message: "Erreur lors de la récupération des calculs.",
      error: error.message,
    });
  }
};

const getEmissionStats = async (req, res) => {
  try {
    const filter = getUserFilter(req);

    if (filter === null) {
      return res.status(400).json({
        message: "Email utilisateur manquant.",
      });
    }

    const emissions = await Emission.find(filter).sort({ createdAt: -1 });

    const totalCalculations = emissions.length;

    const totalCO2 = emissions.reduce(
      (sum, item) => sum + Number(item.totalCO2 || 0),
      0
    );

    const averageCO2 =
      totalCalculations > 0 ? totalCO2 / totalCalculations : 0;

    const electricityTotal = emissions.reduce(
      (sum, item) => sum + Number(item.electricityCO2 || 0),
      0
    );

    const transportTotal = emissions.reduce(
      (sum, item) => sum + Number(item.transportCO2 || 0),
      0
    );

    const fuelTotal = emissions.reduce(
      (sum, item) => sum + Number(item.fuelCO2 || 0),
      0
    );

    const generatorTotal = emissions.reduce(
      (sum, item) => sum + Number(item.generatorCO2 || 0),
      0
    );

    res.json({
      totalCalculations,
      totalCO2: Number(totalCO2.toFixed(2)),
      averageCO2: Number(averageCO2.toFixed(2)),
      lastEmission: emissions[0] || null,

      repartition: {
        electricity: Number(electricityTotal.toFixed(2)),
        transport: Number(transportTotal.toFixed(2)),
        fuel: Number(fuelTotal.toFixed(2)),
        generator: Number(generatorTotal.toFixed(2)),
      },

      emissions,
    });
  } catch (error) {
    res.status(500).json({
      message: "Erreur lors du calcul des statistiques.",
      error: error.message,
    });
  }
};

const deleteEmission = async (req, res) => {
  try {
    const { id } = req.params;
    const userEmail = String(req.query.userEmail || "").toLowerCase().trim();
    const role = String(req.query.role || "user").toLowerCase().trim();

    const filter = role === "admin" ? { _id: id } : { _id: id, userEmail };

    const deletedEmission = await Emission.findOneAndDelete(filter);

    if (!deletedEmission) {
      return res.status(404).json({
        message: "Calcul carbone introuvable ou non autorisé.",
      });
    }

    res.json({
      message: "Calcul supprimé avec succès.",
    });
  } catch (error) {
    res.status(500).json({
      message: "Erreur lors de la suppression du calcul.",
      error: error.message,
    });
  }
};

module.exports = {
  createEmission,
  getMyEmissions,
  getEmissionStats,
  deleteEmission,
};