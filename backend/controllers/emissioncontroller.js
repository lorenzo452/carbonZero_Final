const Emission = require('../models/emission');

exports.createEmission = async (req, res) => {
  try {
    const { electricity, transport, fuel } = req.body;

    const totalCO2 =
      electricity * 0.05 +
      transport * 0.2 +
      fuel * 2.3;

    const emission = new Emission({
      electricity,
      transport,
      fuel,
      totalCO2
    });

    await emission.save();

    res.json(emission);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getEmissions = async (req, res) => {
  const data = await Emission.find();
  res.json(data);
};
exports.getStats = async (req, res) => {
  try {
    const emissions = await Emission.find();

    const totalCO2 = emissions.reduce((sum, item) => sum + item.totalCO2, 0);
    const count = emissions.length;
    const averageCO2 = count > 0 ? totalCO2 / count : 0;

    res.json({
      totalCO2,
      count,
      averageCO2
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};