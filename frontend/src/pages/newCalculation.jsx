import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./NewCalculation.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";

function readJSON(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value ?? fallback;
  } catch {
    return fallback;
  }
}

function getUser() {
  return readJSON("user", null);
}

function getUserStorageKey(baseKey) {
  const user = getUser();
  const email = user?.email || "guest";
  return `${baseKey}_${email}`;
}

function NewCalculation() {
  const navigate = useNavigate();
  const user = getUser();

  const [activeSource, setActiveSource] = useState("electricity");

  const [formData, setFormData] = useState({
    title: "",
    period: "Mensuel",
    location: "Cameroun",

    electricity: "",
    transport: "",
    fuel: "",

    useGenerator: false,
    generatorPower: "",
    generatorHours: "",
    generatorDays: "30",
    generatorFuelType: "diesel",
    generatorFuelPrice: "730",
  });

  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  const factors = {
    electricity: 0.215,
    transport: 0.21,
    fuel: 2.31,
  };

  const generatorFactors = {
    diesel: {
      label: "Diesel",
      co2: 2.68,
      consumptionPerKvaHour: 0.25,
    },
    essence: {
      label: "Essence",
      co2: 2.31,
      consumptionPerKvaHour: 0.3,
    },
  };

  const electricityCO2 =
    Number(formData.electricity || 0) * factors.electricity;

  const transportCO2 = Number(formData.transport || 0) * factors.transport;

  const fuelCO2 = Number(formData.fuel || 0) * factors.fuel;

  const generatorFactor = generatorFactors[formData.generatorFuelType];

  const generatorLiters = formData.useGenerator
    ? Number(formData.generatorPower || 0) *
      Number(formData.generatorHours || 0) *
      Number(formData.generatorDays || 0) *
      generatorFactor.consumptionPerKvaHour
    : 0;

  const generatorCO2 = generatorLiters * generatorFactor.co2;

  const generatorCost =
    generatorLiters * Number(formData.generatorFuelPrice || 0);

  const totalCO2 = electricityCO2 + transportCO2 + fuelCO2 + generatorCO2;

  const impact = useMemo(() => {
    if (totalCO2 === 0) {
      return {
        label: "En attente",
        className: "neutral",
        text: "Saisissez vos données pour obtenir une estimation.",
        score: "—",
      };
    }

    if (totalCO2 <= 50) {
      return {
        label: "Impact faible",
        className: "low",
        text: "Votre estimation est maîtrisée. Continuez à suivre vos consommations.",
        score: "A",
      };
    }

    if (totalCO2 <= 150) {
      return {
        label: "Impact modéré",
        className: "medium",
        text: "Des améliorations sont possibles sur vos principales sources d’émission.",
        score: "B",
      };
    }

    if (totalCO2 <= 300) {
      return {
        label: "Impact élevé",
        className: "high",
        text: "Votre empreinte est importante. Il est conseillé de réduire les postes les plus émetteurs.",
        score: "C",
      };
    }

    return {
      label: "Impact très élevé",
      className: "high",
      text: "Votre empreinte carbone est très élevée. Le groupe électrogène, le transport ou le carburant peuvent être des postes prioritaires.",
      score: "D",
    };
  }, [totalCO2]);

  const mainSource = useMemo(() => {
    const sources = [
      { name: "Électricité", value: electricityCO2 },
      { name: "Transport", value: transportCO2 },
      { name: "Carburant", value: fuelCO2 },
      { name: "Groupe électrogène", value: generatorCO2 },
    ];

    return sources.sort((a, b) => b.value - a.value)[0];
  }, [electricityCO2, transportCO2, fuelCO2, generatorCO2]);

  const recommendations = useMemo(() => {
    const list = [];

    if (electricityCO2 > 0) {
      list.push({
        icon: "⚡",
        title: "Optimiser l’électricité",
        text: "Réduisez les appareils en veille, privilégiez les équipements basse consommation et surveillez les pics de consommation.",
      });
    }

    if (transportCO2 > 0) {
      list.push({
        icon: "🚗",
        title: "Réduire les déplacements motorisés",
        text: "Favorisez le covoiturage, les transports collectifs ou le regroupement des trajets lorsque c’est possible.",
      });
    }

    if (fuelCO2 > 0) {
      list.push({
        icon: "⛽",
        title: "Maîtriser le carburant",
        text: "Adoptez une conduite plus souple, entretenez le véhicule et limitez les trajets courts très consommateurs.",
      });
    }

    if (generatorCO2 > 0) {
      list.push({
        icon: "⚙️",
        title: "Limiter l’usage du groupe électrogène",
        text: "Utilisez le groupe seulement pour les besoins essentiels pendant les délestages afin de réduire le carburant, le coût et le CO₂.",
      });
    }

    if (list.length === 0) {
      list.push({
        icon: "🌱",
        title: "Commencez votre suivi",
        text: "Saisissez au moins une donnée pour générer une première analyse carbone.",
      });
    }

    return list.slice(0, 4);
  }, [electricityCO2, transportCO2, fuelCO2, generatorCO2]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setFormData({
      ...formData,
      [name]: type === "checkbox" ? checked : value,
    });
  };

  const resetForm = () => {
    setFormData({
      title: "",
      period: "Mensuel",
      location: "Cameroun",

      electricity: "",
      transport: "",
      fuel: "",

      useGenerator: false,
      generatorPower: "",
      generatorHours: "",
      generatorDays: "30",
      generatorFuelType: "diesel",
      generatorFuelPrice: "730",
    });

    setMessage("");
    setActiveSource("electricity");
  };

  const saveCalculation = async (e) => {
    e.preventDefault();

    if (!user?.email) {
      setMessage("Vous devez être connecté pour enregistrer un calcul.");
      return;
    }

    if (totalCO2 <= 0) {
      setMessage("Veuillez saisir au moins une donnée de consommation.");
      return;
    }

    try {
      setSaving(true);
      setMessage("");

      const generatorFuelForBackend =
        formData.generatorFuelType === "essence" ? "petrol" : "diesel";

      const generatorHoursForBackend =
        formData.useGenerator && generatorLiters > 0
          ? Number((generatorLiters / 1.2).toFixed(2))
          : 0;

      const response = await fetch(`${API_URL}/api/emissions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userEmail: user.email,
          title: formData.title || "Nouveau calcul CO₂",
          period: formData.period,
          location: formData.location,

          electricityKwh: Number(formData.electricity || 0),
          transportKm: Number(formData.transport || 0),
          fuelLitres: Number(formData.fuel || 0),
          generatorHours: generatorHoursForBackend,
          generatorFuel: generatorFuelForBackend,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Erreur lors de l’enregistrement dans MongoDB."
        );
      }

      const backendEmission = data.emission;

      const result = {
        id: backendEmission?._id || Date.now(),
        backendId: backendEmission?._id || null,
        userEmail: user.email,

        title: backendEmission?.title || formData.title || "Nouveau calcul CO₂",
        period: backendEmission?.period || formData.period,
        location: backendEmission?.location || formData.location,
        date: backendEmission?.createdAt || new Date().toISOString(),

        inputs: {
          electricity: Number(formData.electricity || 0),
          transport: Number(formData.transport || 0),
          fuel: Number(formData.fuel || 0),
        },

        emissions: {
          electricityCO2: Number(
            backendEmission?.electricityCO2 ?? electricityCO2.toFixed(2)
          ),
          transportCO2: Number(
            backendEmission?.transportCO2 ?? transportCO2.toFixed(2)
          ),
          fuelCO2: Number(backendEmission?.fuelCO2 ?? fuelCO2.toFixed(2)),
          generatorCO2: Number(
            backendEmission?.generatorCO2 ?? generatorCO2.toFixed(2)
          ),
        },

        generator: {
          used: formData.useGenerator,
          power: Number(formData.generatorPower || 0),
          hours: Number(formData.generatorHours || 0),
          days: Number(formData.generatorDays || 0),
          fuelType: formData.generatorFuelType,
          fuelPrice: Number(formData.generatorFuelPrice || 0),
          liters: Number(generatorLiters.toFixed(2)),
          co2: Number(generatorCO2.toFixed(2)),
          cost: Number(generatorCost.toFixed(0)),
        },

        totalCO2: Number(backendEmission?.totalCO2 ?? totalCO2.toFixed(2)),
        mainSource: backendEmission?.mainCategory || mainSource?.name || "Aucun",
        mainCategory:
          backendEmission?.mainCategory || mainSource?.name || "Aucun",
        impactLabel: impact.label,
        impactClass: impact.className,
        score: backendEmission?.score || impact.score,
        recommendations,
      };

      localStorage.setItem("lastCarbonResult", JSON.stringify(result));
      localStorage.setItem(
        getUserStorageKey("lastCarbonResult"),
        JSON.stringify(result)
      );

      const userHistoryKey = getUserStorageKey("carbonHistory");
      const oldUserHistory = readJSON(userHistoryKey, []);
      const newUserHistory = [result, ...oldUserHistory];

      localStorage.setItem(userHistoryKey, JSON.stringify(newUserHistory));

      const oldGlobalHistory = readJSON("carbonHistory", []);
      const newGlobalHistory = [result, ...oldGlobalHistory];

      localStorage.setItem("carbonHistory", JSON.stringify(newGlobalHistory));

      if (formData.useGenerator) {
        const generatorResult = {
          id: result.id,
          userEmail: user.email,
          date: result.date,
          power: Number(formData.generatorPower || 0),
          hours: Number(formData.generatorHours || 0),
          days: Number(formData.generatorDays || 0),
          fuelType: formData.generatorFuelType,
          litersPerMonth: Number(generatorLiters.toFixed(2)),
          cost: Number(generatorCost.toFixed(0)),
          co2: Number(generatorCO2.toFixed(2)),
        };

        localStorage.setItem(
          "lastGeneratorResult",
          JSON.stringify(generatorResult)
        );

        localStorage.setItem(
          getUserStorageKey("lastGeneratorResult"),
          JSON.stringify(generatorResult)
        );

        const userGeneratorKey = getUserStorageKey("generatorHistory");
        const oldUserGeneratorHistory = readJSON(userGeneratorKey, []);

        localStorage.setItem(
          userGeneratorKey,
          JSON.stringify([generatorResult, ...oldUserGeneratorHistory])
        );

        const oldGeneratorHistory = readJSON("generatorHistory", []);

        localStorage.setItem(
          "generatorHistory",
          JSON.stringify([generatorResult, ...oldGeneratorHistory])
        );
      }

      setMessage("Calcul enregistré avec succès dans MongoDB ✅");

      setTimeout(() => {
        navigate("/dashboard");
      }, 900);
    } catch (error) {
      console.error(error);
      setMessage(
        error.message ||
          "Une erreur est survenue pendant l’enregistrement du calcul."
      );
    } finally {
      setSaving(false);
    }
  };

  const getPercent = (value) => {
    if (totalCO2 <= 0) return "0%";
    return `${Math.min((value / totalCO2) * 100, 100)}%`;
  };

  return (
    <div className="calc-page">
      <aside className="calc-sidebar">
        <div>
          <div className="calc-logo">
            <div className="calc-logo-icon">C</div>

            <div>
              <h2>
                Carbon<span>ZERO</span>
              </h2>
              <p>Carbon assessment</p>
            </div>
          </div>

          <nav className="calc-menu">
            <button onClick={() => navigate("/dashboard")}>
              📊 Dashboard
            </button>

            <button
              className="active"
              onClick={() => navigate("/new-calculation")}
            >
              🧮 Nouveau calcul
            </button>

            <button onClick={() => navigate("/history")}>
              📂 Historique
            </button>

            <button onClick={() => navigate("/reports")}>
              📄 Rapports
            </button>

            <button onClick={() => navigate("/delestage")}>
              🔔 Délestage
            </button>

            <button onClick={() => navigate("/recommendations")}>
              🌱 Recommandations
            </button>

            <button onClick={() => navigate("/profile")}>👤 Profil</button>

            {user?.role === "admin" && (
              <button onClick={() => navigate("/administration")}>
                ⚙️ Administration
              </button>
            )}
          </nav>
        </div>

        <div className="calc-user-card">
          <div className="calc-avatar">
            {user?.fullName ? user.fullName.charAt(0).toUpperCase() : "U"}
          </div>

          <div>
            <strong>{user?.fullName || "Utilisateur"}</strong>
            <span>{user?.email || "Compte CarbonZERO"}</span>
          </div>
        </div>
      </aside>

      <main className="calc-main">
        <header className="calc-topbar">
          <div className="calc-search">
            🔎
            <input placeholder="Rechercher un calcul ou un rapport..." />
          </div>

          <div className="calc-top-actions">
            <button onClick={() => navigate("/dashboard")}>Dashboard</button>
            <Link to="/">Accueil</Link>
          </div>
        </header>

        <section className="calc-header">
          <div>
            <span className="calc-label">Calculateur d’émissions</span>
            <h1>Nouveau calcul CO₂</h1>

            <p>
              Renseignez vos données de consommation pour estimer vos émissions
              carbone. Le calcul prend en compte l’électricité, le transport, le
              carburant et le groupe électrogène.
            </p>
          </div>

          <button className="calc-reset-btn" onClick={resetForm}>
            Réinitialiser
          </button>
        </section>

        <section className="calc-steps">
          <div className="calc-step done">
            <span>1</span>
            <div>
              <strong>Source</strong>
              <p>Choix des postes</p>
            </div>
          </div>

          <div className="calc-line"></div>

          <div className="calc-step current">
            <span>2</span>
            <div>
              <strong>Données</strong>
              <p>Saisie des valeurs</p>
            </div>
          </div>

          <div className="calc-line"></div>

          <div className={`calc-step ${totalCO2 > 0 ? "done" : ""}`}>
            <span>3</span>
            <div>
              <strong>Résultat</strong>
              <p>Analyse carbone</p>
            </div>
          </div>
        </section>

        <div className="calc-layout">
          <section className="calc-left">
            <div className="calc-card">
              <div className="calc-card-head">
                <div>
                  <h2>Sources d’émission</h2>
                  <p>Sélectionnez une source pour suivre votre saisie.</p>
                </div>

                <span className="calc-chip">Live preview</span>
              </div>

              <div className="source-grid">
                <button
                  type="button"
                  className={
                    activeSource === "electricity"
                      ? "source-card active"
                      : "source-card"
                  }
                  onClick={() => setActiveSource("electricity")}
                >
                  <span>⚡</span>
                  <strong>Électricité</strong>
                  <small>kWh consommés</small>
                </button>

                <button
                  type="button"
                  className={
                    activeSource === "transport"
                      ? "source-card active"
                      : "source-card"
                  }
                  onClick={() => setActiveSource("transport")}
                >
                  <span>🚗</span>
                  <strong>Transport</strong>
                  <small>km parcourus</small>
                </button>

                <button
                  type="button"
                  className={
                    activeSource === "fuel"
                      ? "source-card active"
                      : "source-card"
                  }
                  onClick={() => setActiveSource("fuel")}
                >
                  <span>⛽</span>
                  <strong>Carburant</strong>
                  <small>litres utilisés</small>
                </button>

                <button
                  type="button"
                  className={
                    activeSource === "generator"
                      ? "source-card active"
                      : "source-card"
                  }
                  onClick={() => setActiveSource("generator")}
                >
                  <span>⚙️</span>
                  <strong>Groupe</strong>
                  <small>délestage</small>
                </button>
              </div>
            </div>

            <form className="calc-card" onSubmit={saveCalculation}>
              <div className="calc-card-head">
                <div>
                  <h2>Données de consommation</h2>
                  <p>Complétez les champs pour générer le résultat.</p>
                </div>
              </div>

              <div className="form-grid">
                <div className="form-group wide">
                  <label>Nom du calcul</label>
                  <input
                    name="title"
                    value={formData.title}
                    onChange={handleChange}
                    placeholder="Ex : Bureau - Mai 2026"
                  />
                </div>

                <div className="form-group">
                  <label>Période</label>
                  <select
                    name="period"
                    value={formData.period}
                    onChange={handleChange}
                  >
                    <option>Mensuel</option>
                    <option>Hebdomadaire</option>
                    <option>Journalier</option>
                    <option>Annuel</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Localisation</label>
                  <input
                    name="location"
                    value={formData.location}
                    onChange={handleChange}
                    placeholder="Cameroun"
                  />
                </div>

                <div className="form-group">
                  <label>Électricité</label>
                  <div className="unit-input">
                    <input
                      name="electricity"
                      type="number"
                      min="0"
                      value={formData.electricity}
                      onChange={handleChange}
                      placeholder="0"
                    />
                    <span>kWh</span>
                  </div>
                </div>

                <div className="form-group">
                  <label>Transport</label>
                  <div className="unit-input">
                    <input
                      name="transport"
                      type="number"
                      min="0"
                      value={formData.transport}
                      onChange={handleChange}
                      placeholder="0"
                    />
                    <span>km</span>
                  </div>
                </div>

                <div className="form-group">
                  <label>Carburant véhicule</label>
                  <div className="unit-input">
                    <input
                      name="fuel"
                      type="number"
                      min="0"
                      value={formData.fuel}
                      onChange={handleChange}
                      placeholder="0"
                    />
                    <span>L</span>
                  </div>
                </div>
              </div>

              <div style={inline.generatorBox}>
                <div style={inline.generatorHeader}>
                  <div>
                    <h2 style={inline.generatorTitle}>
                      ⚙️ Module groupe électrogène
                    </h2>

                    <p style={inline.generatorText}>
                      Activez ce module si vous utilisez un groupe électrogène
                      pendant les délestages.
                    </p>
                  </div>

                  <label style={inline.switchLabel}>
                    <input
                      type="checkbox"
                      name="useGenerator"
                      checked={formData.useGenerator}
                      onChange={handleChange}
                    />
                    <span>Utiliser</span>
                  </label>
                </div>

                {formData.useGenerator && (
                  <div className="form-grid">
                    <div className="form-group">
                      <label>Puissance du groupe</label>
                      <div className="unit-input">
                        <input
                          name="generatorPower"
                          type="number"
                          min="0"
                          value={formData.generatorPower}
                          onChange={handleChange}
                          placeholder="Ex : 5"
                        />
                        <span>kVA</span>
                      </div>
                    </div>

                    <div className="form-group">
                      <label>Heures par jour</label>
                      <div className="unit-input">
                        <input
                          name="generatorHours"
                          type="number"
                          min="0"
                          value={formData.generatorHours}
                          onChange={handleChange}
                          placeholder="Ex : 4"
                        />
                        <span>h/j</span>
                      </div>
                    </div>

                    <div className="form-group">
                      <label>Jours par mois</label>
                      <div className="unit-input">
                        <input
                          name="generatorDays"
                          type="number"
                          min="0"
                          value={formData.generatorDays}
                          onChange={handleChange}
                          placeholder="30"
                        />
                        <span>jours</span>
                      </div>
                    </div>

                    <div className="form-group">
                      <label>Type carburant</label>
                      <select
                        name="generatorFuelType"
                        value={formData.generatorFuelType}
                        onChange={handleChange}
                      >
                        <option value="diesel">Diesel</option>
                        <option value="essence">Essence</option>
                      </select>
                    </div>

                    <div className="form-group">
                      <label>Prix du litre</label>
                      <div className="unit-input">
                        <input
                          name="generatorFuelPrice"
                          type="number"
                          min="0"
                          value={formData.generatorFuelPrice}
                          onChange={handleChange}
                        />
                        <span>FCFA</span>
                      </div>
                    </div>

                    <div className="form-group">
                      <label>Résultat groupe</label>
                      <div style={inline.generatorResult}>
                        <strong>{generatorCO2.toFixed(2)} kg CO₂</strong>
                        <span>{generatorLiters.toFixed(2)} L/mois</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {message && <p className="calc-message">{message}</p>}

              <div className="calc-actions">
                <button
                  type="button"
                  className="secondary-action"
                  onClick={resetForm}
                >
                  Effacer
                </button>

                <button
                  type="submit"
                  className="primary-action"
                  disabled={saving}
                >
                  {saving ? "Enregistrement..." : "Calculer et enregistrer"}
                </button>
              </div>
            </form>
          </section>

          <aside className="calc-right">
            <div className="result-panel">
              <div className="result-top">
                <p>Total estimé</p>

                <h2>
                  {totalCO2.toFixed(2)}
                  <span> kg CO₂</span>
                </h2>

                <div className={`impact-badge ${impact.className}`}>
                  {impact.label}
                </div>
              </div>

              <div className="score-box">
                <div>
                  <span>Score carbone</span>
                  <strong>{impact.score}</strong>
                </div>

                <p>{impact.text}</p>
              </div>

              <div className="breakdown">
                <BreakdownRow
                  icon="⚡"
                  label="Électricité"
                  value={electricityCO2}
                  percent={getPercent(electricityCO2)}
                  className="electricity"
                />

                <BreakdownRow
                  icon="🚗"
                  label="Transport"
                  value={transportCO2}
                  percent={getPercent(transportCO2)}
                  className="transport"
                />

                <BreakdownRow
                  icon="⛽"
                  label="Carburant"
                  value={fuelCO2}
                  percent={getPercent(fuelCO2)}
                  className="fuel"
                />

                <BreakdownRow
                  icon="⚙️"
                  label="Groupe électrogène"
                  value={generatorCO2}
                  percent={getPercent(generatorCO2)}
                  className="fuel"
                />
              </div>

              <div className="main-source">
                <span>Poste dominant</span>
                <strong>{totalCO2 > 0 ? mainSource.name : "Aucun"}</strong>
              </div>

              {formData.useGenerator && (
                <div style={inline.generatorSummary}>
                  <h3>Résumé groupe électrogène</h3>

                  <p>
                    Consommation estimée :{" "}
                    <strong>{generatorLiters.toFixed(2)} L/mois</strong>
                  </p>

                  <p>
                    Coût estimé :{" "}
                    <strong>{generatorCost.toFixed(0)} FCFA/mois</strong>
                  </p>

                  <p>
                    Émissions :{" "}
                    <strong>{generatorCO2.toFixed(2)} kg CO₂</strong>
                  </p>
                </div>
              )}
            </div>

            <div className="recommend-panel">
              <h3>Recommandations rapides</h3>

              {recommendations.map((item, index) => (
                <div className="recommend-item" key={index}>
                  <span>{item.icon}</span>

                  <div>
                    <strong>{item.title}</strong>
                    <p>{item.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}

function BreakdownRow({ icon, label, value, percent, className }) {
  return (
    <>
      <div className="breakdown-row">
        <span>
          {icon} {label}
        </span>
        <strong>{value.toFixed(2)} kg</strong>
      </div>

      <div className="progress-track">
        <div
          className={`progress-fill ${className}`}
          style={{ width: percent }}
        ></div>
      </div>
    </>
  );
}

const inline = {
  generatorBox: {
    marginTop: "24px",
    padding: "22px",
    borderRadius: "22px",
    background:
      "linear-gradient(135deg, rgba(245,158,11,0.12), rgba(34,197,94,0.08))",
    border: "1px solid rgba(245,158,11,0.25)",
  },

  generatorHeader: {
    display: "flex",
    justifyContent: "space-between",
    gap: "16px",
    alignItems: "center",
    flexWrap: "wrap",
    marginBottom: "18px",
  },

  generatorTitle: {
    margin: "0 0 6px",
    color: "white",
    fontSize: "20px",
  },

  generatorText: {
    margin: 0,
    color: "#9ca3af",
    lineHeight: 1.6,
  },

  switchLabel: {
    display: "flex",
    gap: "8px",
    alignItems: "center",
    color: "white",
    fontWeight: "700",
    cursor: "pointer",
  },

  generatorResult: {
    padding: "13px",
    borderRadius: "14px",
    background: "rgba(255,255,255,0.06)",
    color: "white",
    display: "flex",
    flexDirection: "column",
    gap: "4px",
  },

  generatorSummary: {
    marginTop: "18px",
    padding: "16px",
    borderRadius: "16px",
    background: "rgba(245,158,11,0.12)",
    color: "#d1d5db",
    lineHeight: 1.6,
  },
};

export default NewCalculation;