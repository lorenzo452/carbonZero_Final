const path = require("path");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const User = require("./models/User");

const MONGO_URI =
  process.env.MONGO_URI || "mongodb://127.0.0.1:27017/carbonzero";

const createAdmin = async () => {
  try {
    console.log("Connexion à MongoDB...");
    console.log("URI utilisée :", MONGO_URI);

    await mongoose.connect(MONGO_URI);

    console.log("MongoDB connecté ✅");

    const adminEmail = "admin@carbonzero.com";
    const adminPassword = "Admin12345";

    const hashedPassword = await bcrypt.hash(adminPassword, 10);

    const existingAdmin = await User.findOne({
      email: adminEmail.toLowerCase(),
    });

    if (existingAdmin) {
      existingAdmin.fullName = "Admin CarbonZero";
      existingAdmin.email = adminEmail.toLowerCase();
      existingAdmin.password = hashedPassword;
      existingAdmin.role = "admin";

      await existingAdmin.save();

      console.log("Compte admin mis à jour ✅");
      console.log("Email :", adminEmail);
      console.log("Mot de passe :", adminPassword);
      console.log("Rôle : admin");

      await mongoose.disconnect();
      process.exit(0);
    }

    const admin = await User.create({
      fullName: "Admin CarbonZero",
      email: adminEmail.toLowerCase(),
      password: hashedPassword,
      role: "admin",
    });

    console.log("Compte admin créé avec succès ✅");
    console.log("Email :", admin.email);
    console.log("Mot de passe :", adminPassword);
    console.log("Rôle :", admin.role);

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error("Erreur création admin :", error.message);
    process.exit(1);
  }
};

createAdmin();