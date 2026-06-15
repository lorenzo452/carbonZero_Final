import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";

function readJSON(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value ?? fallback;
  } catch {
    return fallback;
  }
}

function normalizeEmission(item, index) {
  return {
    id: item._id || item.id || index,
    title: item.title || `Calcul ${index + 1}`,
    date: item.createdAt || item.date,
    totalCO2: Number(item.totalCO2 || 0),
    electricityCO2: Number(
      item.electricityCO2 ?? item.emissions?.electricityCO2 ?? 0
    ),
    transportCO2: Number(
      item.transportCO2 ?? item.emissions?.transportCO2 ?? 0
    ),
    fuelCO2: Number(item.fuelCO2 ?? item.emissions?.fuelCO2 ?? 0),
    generatorCO2: Number(
      item.generatorCO2 ?? item.emissions?.generatorCO2 ?? 0
    ),
    mainCategory: item.mainCategory || item.mainSource || "Non défini",
    score: item.score || "—",
  };
}

function Administration() {
  const navigate = useNavigate();

  const [refreshKey, setRefreshKey] = useState(0);
  const [message, setMessage] = useState("");
  const [emissions, setEmissions] = useState([]);
  const [statsData, setStatsData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [backendError, setBackendError] = useState("");

  const user = readJSON("user", null);
  const profile = readJSON("carbonProfile", null);
  const doneActions = readJSON("czDone", []);
  const lastResult = readJSON("lastCarbonResult", null);
  const generatorResult = readJSON("lastGeneratorResult", null);
  const outageReports = readJSON("outageReports", []);

  useEffect(() => {
    const fetchAdminData = async () => {
      try {
        setLoading(true);
        setBackendError("");

        const [emissionsResponse, statsResponse] = await Promise.all([
          fetch(`${API_URL}/api/emissions`),
          fetch(`${API_URL}/api/emissions/stats`),
        ]);

        if (!emissionsResponse.ok || !statsResponse.ok) {
          throw new Error("Impossible de charger les données MongoDB.");
        }

        const emissionsData = await emissionsResponse.json();
        const stats = await statsResponse.json();

        const normalized = Array.isArray(emissionsData)
          ? emissionsData.map((item, index) => normalizeEmission(item, index))
          : [];

        setEmissions(normalized);
        setStatsData(stats);
      } catch (error) {
        console.error(error);

        const localHistory = readJSON("carbonHistory", []).map((item, index) =>
          normalizeEmission(item, index)
        );

        const total = localHistory.reduce(
          (sum, item) => sum + Number(item.totalCO2 || 0),
          0
        );

        const average = localHistory.length ? total / localHistory.length : 0;

        setEmissions(localHistory);

        setStatsData({
          totalCalculations: localHistory.length,
          totalCO2: total,
          averageCO2: average,
          lastEmission: localHistory[0] || null,
          repartition: {
            electricity: localHistory.reduce(
              (sum, item) => sum + Number(item.electricityCO2 || 0),
              0
            ),
            transport: localHistory.reduce(
              (sum, item) => sum + Number(item.transportCO2 || 0),
              0
            ),
            fuel: localHistory.reduce(
              (sum, item) => sum + Number(item.fuelCO2 || 0),
              0
            ),
            generator: localHistory.reduce(
              (sum, item) => sum + Number(item.generatorCO2 || 0),
              0
            ),
          },
          emissions: localHistory,
        });

        setBackendError(
          "Le backend est indisponible. Les données locales sont affichées."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchAdminData();
  }, [refreshKey]);

  const stats = useMemo(() => {
    const total = Number(statsData?.totalCO2 || 0);
    const avg = Number(statsData?.averageCO2 || 0);

    const electricity =
      Number(statsData?.repartition?.electricity || 0) ||
      emissions.reduce((sum, item) => sum + Number(item.electricityCO2 || 0), 0);

    const transport =
      Number(statsData?.repartition?.transport || 0) ||
      emissions.reduce((sum, item) => sum + Number(item.transportCO2 || 0), 0);

    const fuel =
      Number(statsData?.repartition?.fuel || 0) ||
      emissions.reduce((sum, item) => sum + Number(item.fuelCO2 || 0), 0);

    const generator =
      Number(statsData?.repartition?.generator || 0) ||
      emissions.reduce((sum, item) => sum + Number(item.generatorCO2 || 0), 0);

    const dominant = [
      { label: "Électricité", value: electricity },
      { label: "Transport", value: transport },
      { label: "Carburant", value: fuel },
      { label: "Groupe électrogène", value: generator },
    ].sort((a, b) => b.value - a.value)[0];

    return {
      total,
      avg,
      electricity,
      transport,
      fuel,
      generator,
      dominant,
      count: Number(statsData?.totalCalculations || emissions.length || 0),
      lastEmission: statsData?.lastEmission || emissions[0] || null,
    };
  }, [statsData, emissions]);

  const showMessage = (text) => {
    setMessage(text);
    setTimeout(() => setMessage(""), 2500);
  };

  const refreshData = () => {
    setRefreshKey((key) => key + 1);
    showMessage("Données actualisées ✅");
  };

  const exportJSON = () => {
    const data = {
      exportedAt: new Date().toISOString(),
      app: "CarbonZero",
      source: backendError ? "localStorage fallback" : "MongoDB + localStorage",
      user,
      profile,
      mongoStats: statsData,
      mongoEmissions: emissions,
      lastCarbonResult: lastResult,
      lastGeneratorResult: generatorResult,
      outageReports,
      completedActions: doneActions,
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "carbonzero_admin_backup.json";
    link.click();

    URL.revokeObjectURL(url);

    showMessage("Sauvegarde JSON exportée ✅");
  };

  const deleteOneEmission = async (id) => {
    const confirmDelete = window.confirm(
      "Voulez-vous supprimer ce calcul MongoDB ?"
    );

    if (!confirmDelete) return;

    try {
      const response = await fetch(`${API_URL}/api/emissions/${id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error("Suppression impossible.");
      }

      setEmissions((current) => current.filter((item) => item.id !== id));
      showMessage("Calcul supprimé de MongoDB ✅");
      setRefreshKey((key) => key + 1);
    } catch (error) {
      console.error(error);
      showMessage("Erreur : impossible de supprimer ce calcul.");
    }
  };

  const clearCarbonData = async () => {
    const confirmClear = window.confirm(
      "Voulez-vous supprimer tous les calculs carbone MongoDB ?"
    );

    if (!confirmClear) return;

    try {
      for (const item of emissions) {
        await fetch(`${API_URL}/api/emissions/${item.id}`, {
          method: "DELETE",
        });
      }

      localStorage.removeItem("carbonHistory");
      localStorage.removeItem("lastCarbonResult");

      setEmissions([]);
      setRefreshKey((key) => key + 1);
      showMessage("Données carbone supprimées ✅");
    } catch (error) {
      console.error(error);
      showMessage("Erreur pendant la suppression des données carbone.");
    }
  };

  const clearAssistantData = () => {
    const confirmClear = window.confirm(
      "Voulez-vous supprimer les actions cochées et données assistant ?"
    );

    if (!confirmClear) return;

    localStorage.removeItem("czDone");

    refreshData();
    showMessage("Données assistant supprimées.");
  };

  const clearAllLocalData = () => {
    const confirmClear = window.confirm(
      "Attention : cela supprimera seulement les données locales du navigateur. Les calculs MongoDB resteront conservés. Continuer ?"
    );

    if (!confirmClear) return;

    [
      "carbonHistory",
      "lastCarbonResult",
      "carbonProfile",
      "czDone",
      "lastGeneratorResult",
      "generatorHistory",
      "outageReports",
    ].forEach((key) => localStorage.removeItem(key));

    refreshData();
    showMessage("Toutes les données locales ont été supprimées.");
  };

  const formatDate = (dateValue) => {
    if (!dateValue) return "—";

    try {
      return new Date(dateValue).toLocaleString("fr-FR", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return "—";
    }
  };

  const systemModules = [
    {
      name: "Dashboard",
      status: "MongoDB",
      description: "Visualisation globale des émissions carbone.",
      path: "/dashboard",
    },
    {
      name: "Nouveau calcul",
      status: "MongoDB",
      description: "Saisie et enregistrement des données carbone.",
      path: "/new-calculation",
    },
    {
      name: "Groupe électrogène",
      status: "Intégré",
      description:
        "Calcul des émissions liées au groupe électrogène directement dans le module Nouveau calcul.",
      path: "/new-calculation",
    },
    {
      name: "Historique",
      status: "MongoDB",
      description: "Consultation des anciens calculs enregistrés.",
      path: "/history",
    },
    {
      name: "Rapports",
      status: "MongoDB",
      description: "Analyse, impression et export des rapports carbone.",
      path: "/reports",
    },
    {
      name: "Recommandations",
      status: "MongoDB",
      description: "Plan d’action personnalisé basé sur les calculs.",
      path: "/recommendations",
    },
    {
      name: "Profil",
      status: "Hybride",
      description: "Profil local avec statistiques MongoDB.",
      path: "/profile",
    },
    {
      name: "Délestage",
      status: outageReports.length ? "Local" : "À connecter",
      description: "Signalement des coupures par ville et quartier.",
      path: "/delestage",
    },
    {
      name: "Assistant IA",
      status: "Local",
      description: "Assistant intelligent basé sur des règles CarbonZero.",
      path: "/assistant",
    },
  ];

  return (
    <div style={styles.page}>
      <header style={styles.header}>
        <div>
          <span style={styles.eyebrow}>Console CarbonZero</span>

          <h1 style={styles.title}>Administration</h1>

          <p style={styles.subtitle}>
            Suivez l’état du système, les données MongoDB, les modules
            disponibles et les actions de maintenance de l’application.
          </p>

          {loading && (
            <p style={styles.infoText}>Chargement des données MongoDB...</p>
          )}

          {backendError && <p style={styles.warningText}>{backendError}</p>}
        </div>

        <div style={styles.headerActions}>
          <button style={styles.btnGhost} onClick={() => navigate("/dashboard")}>
            ← Dashboard
          </button>

          <button style={styles.btnPrimary} onClick={refreshData}>
            Actualiser
          </button>
        </div>
      </header>

      {message && <div style={styles.message}>{message}</div>}

      <section style={styles.adminHero}>
        <div>
          <h2 style={styles.heroTitle}>CarbonZero System Overview</h2>

          <p style={styles.heroText}>
            Cette interface permet de contrôler les données principales de
            l’application pendant la démonstration et la soutenance.
          </p>
        </div>

        <div style={styles.statusBadge}>
          <span>Statut système</span>
          <strong>{backendError ? "Mode local" : "Opérationnel"}</strong>
        </div>
      </section>

      <section style={styles.statsGrid}>
        <StatCard
          label="Utilisateur"
          value={user?.fullName ? "1" : "0"}
          sub={user?.fullName || "Aucun utilisateur connecté"}
          accent="#22c55e"
        />

        <StatCard
          label="Calculs carbone"
          value={stats.count}
          sub={backendError ? "données locales" : "enregistrements MongoDB"}
          accent="#38bdf8"
        />

        <StatCard
          label="Total CO₂"
          value={`${stats.total.toFixed(2)} kg`}
          sub="émissions cumulées"
          accent="#f59e0b"
        />

        <StatCard
          label="Moyenne CO₂"
          value={`${stats.avg.toFixed(2)} kg`}
          sub="par calcul"
          accent="#22c55e"
        />

        <StatCard
          label="Actions réalisées"
          value={doneActions.length}
          sub="recommandations cochées"
          accent="#38bdf8"
        />

        <StatCard
          label="Signalements délestage"
          value={outageReports.length}
          sub="coupures enregistrées"
          accent="#ef4444"
        />
      </section>

      <div style={styles.layout}>
        <section style={styles.card}>
          <h2 style={styles.cardTitle}>Données système</h2>

          <InfoRow
            label="Utilisateur connecté"
            value={user?.fullName || "Non défini"}
          />

          <InfoRow label="Email" value={user?.email || "Non défini"} />

          <InfoRow
            label="Ville profil"
            value={profile?.city || "Non définie"}
          />

          <InfoRow
            label="Objectif mensuel"
            value={`${profile?.monthlyGoal || 0} kg CO₂`}
          />

          <InfoRow
            label="Dernier calcul"
            value={
              stats.lastEmission
                ? `${Number(stats.lastEmission.totalCO2 || 0).toFixed(
                    2
                  )} kg CO₂`
                : "Aucun"
            }
          />

          <InfoRow
            label="Poste dominant global"
            value={stats.dominant?.label || "Aucun"}
          />

          <InfoRow
            label="Électricité"
            value={`${stats.electricity.toFixed(2)} kg CO₂`}
          />

          <InfoRow
            label="Transport"
            value={`${stats.transport.toFixed(2)} kg CO₂`}
          />

          <InfoRow
            label="Carburant"
            value={`${stats.fuel.toFixed(2)} kg CO₂`}
          />

          <InfoRow
            label="Groupe électrogène"
            value={`${stats.generator.toFixed(2)} kg CO₂`}
          />
        </section>

        <section style={styles.card}>
          <h2 style={styles.cardTitle}>Maintenance</h2>

          <p style={styles.cardText}>
            Ces actions servent à gérer les données stockées dans MongoDB et
            dans le navigateur pendant le développement et la soutenance.
          </p>

          <button style={styles.fullBtn} onClick={exportJSON}>
            Exporter sauvegarde JSON
          </button>

          <button style={styles.fullBtnGhost} onClick={clearAssistantData}>
            Réinitialiser actions IA
          </button>

          <button style={styles.fullBtnGhost} onClick={clearAllLocalData}>
            Supprimer données locales
          </button>

          <button style={styles.fullBtnDanger} onClick={clearCarbonData}>
            Supprimer calculs MongoDB
          </button>
        </section>
      </div>

      <section style={styles.card}>
        <h2 style={styles.cardTitle}>Derniers calculs MongoDB</h2>

        {emissions.length === 0 ? (
          <p style={styles.emptyText}>Aucun calcul enregistré.</p>
        ) : (
          <div style={styles.tableWrapper}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Date</th>
                  <th style={styles.th}>Titre</th>
                  <th style={styles.th}>Total CO₂</th>
                  <th style={styles.th}>Électricité</th>
                  <th style={styles.th}>Transport</th>
                  <th style={styles.th}>Carburant</th>
                  <th style={styles.th}>Groupe</th>
                  <th style={styles.th}>Score</th>
                  <th style={styles.th}>Action</th>
                </tr>
              </thead>

              <tbody>
                {emissions.slice(0, 8).map((item) => (
                  <tr key={item.id} style={styles.tr}>
                    <td style={styles.td}>{formatDate(item.date)}</td>
                    <td style={styles.td}>{item.title}</td>
                    <td style={styles.tdStrong}>
                      {item.totalCO2.toFixed(2)} kg
                    </td>
                    <td style={styles.td}>{item.electricityCO2.toFixed(2)}</td>
                    <td style={styles.td}>{item.transportCO2.toFixed(2)}</td>
                    <td style={styles.td}>{item.fuelCO2.toFixed(2)}</td>
                    <td style={styles.td}>{item.generatorCO2.toFixed(2)}</td>
                    <td style={styles.td}>{item.score}</td>
                    <td style={styles.td}>
                      <button
                        style={styles.smallDanger}
                        onClick={() => deleteOneEmission(item.id)}
                      >
                        Supprimer
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section style={styles.card}>
        <h2 style={styles.cardTitle}>Modules de l’application</h2>

        <div style={styles.moduleGrid}>
          {systemModules.map((module) => (
            <div key={module.name} style={styles.moduleCard}>
              <div style={styles.moduleTop}>
                <h3>{module.name}</h3>

                <span
                  style={{
                    ...styles.moduleStatus,
                    ...(module.status === "MongoDB" ||
                    module.status === "Intégré"
                      ? styles.statusActive
                      : module.status === "Hybride" || module.status === "Local"
                      ? styles.statusLocal
                      : styles.statusPending),
                  }}
                >
                  {module.status}
                </span>
              </div>

              <p>{module.description}</p>

              <button
                style={styles.moduleBtn}
                onClick={() => navigate(module.path)}
              >
                Ouvrir
              </button>
            </div>
          ))}
        </div>
      </section>

      <section style={styles.card}>
        <h2 style={styles.cardTitle}>Résumé technique</h2>

        <div style={styles.techGrid}>
          <TechItem title="Frontend" value="React + Vite" />
          <TechItem title="Backend" value="Node.js + Express" />
          <TechItem title="Base de données" value="MongoDB" />
          <TechItem title="API calculs" value="/api/emissions" />
          <TechItem title="API statistiques" value="/api/emissions/stats" />
          <TechItem title="Groupe électrogène" value="Intégré au calcul CO₂" />
          <TechItem title="Graphiques" value="Recharts" />
          <TechItem title="Assistant IA" value="Moteur local intelligent" />
          <TechItem title="Exports" value="CSV / JSON / Impression" />
        </div>
      </section>
    </div>
  );
}

function StatCard({ label, value, sub, accent }) {
  return (
    <div style={styles.statCard}>
      <span style={styles.statLabel}>{label}</span>
      <strong style={{ ...styles.statValue, color: accent }}>{value}</strong>
      <small style={styles.statSub}>{sub}</small>
    </div>
  );
}

function InfoRow({ label, value }) {
  return (
    <div style={styles.infoRow}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function TechItem({ title, value }) {
  return (
    <div style={styles.techItem}>
      <span>{title}</span>
      <strong>{value}</strong>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    padding: "34px",
    background: "#07130f",
    color: "white",
    fontFamily: "Arial, sans-serif",
  },

  header: {
    display: "flex",
    justifyContent: "space-between",
    gap: 18,
    flexWrap: "wrap",
    marginBottom: 18,
  },

  eyebrow: {
    color: "#22c55e",
    textTransform: "uppercase",
    letterSpacing: "1.5px",
    fontWeight: "800",
    fontSize: 12,
  },

  title: {
    margin: "6px 0",
    fontSize: 34,
    fontWeight: "800",
  },

  subtitle: {
    color: "#9ca3af",
    maxWidth: 720,
    lineHeight: 1.7,
  },

  infoText: {
    color: "#38bdf8",
    fontSize: 13,
    marginTop: 8,
  },

  warningText: {
    color: "#f59e0b",
    fontSize: 13,
    marginTop: 8,
  },

  headerActions: {
    display: "flex",
    gap: 10,
    height: "fit-content",
  },

  message: {
    padding: 14,
    borderRadius: 16,
    background: "rgba(34,197,94,0.14)",
    color: "#22c55e",
    fontWeight: "800",
    marginBottom: 16,
  },

  adminHero: {
    background:
      "linear-gradient(135deg, rgba(34,197,94,0.18), rgba(6,78,59,0.55))",
    border: "1px solid rgba(34,197,94,0.25)",
    borderRadius: 24,
    padding: 24,
    display: "flex",
    justifyContent: "space-between",
    gap: 18,
    flexWrap: "wrap",
    marginBottom: 18,
  },

  heroTitle: {
    margin: "0 0 8px",
    fontSize: 24,
  },

  heroText: {
    margin: 0,
    color: "#d1d5db",
    lineHeight: 1.6,
    maxWidth: 680,
  },

  statusBadge: {
    padding: "14px 18px",
    borderRadius: 18,
    background: "#dcfce7",
    color: "#14532d",
    display: "flex",
    flexDirection: "column",
    gap: 5,
    height: "fit-content",
    fontWeight: "800",
  },

  statsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
    gap: 14,
    marginBottom: 18,
  },

  statCard: {
    background: "#10251b",
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: 18,
    padding: 18,
  },

  statLabel: {
    display: "block",
    color: "#9ca3af",
    fontSize: 12,
    marginBottom: 8,
  },

  statValue: {
    display: "block",
    fontSize: 24,
    fontWeight: "800",
  },

  statSub: {
    display: "block",
    color: "#6b7280",
    marginTop: 6,
    fontSize: 12,
  },

  layout: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: 18,
    marginBottom: 18,
  },

  card: {
    background: "#10251b",
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: 24,
    padding: 24,
    marginBottom: 18,
  },

  cardTitle: {
    margin: "0 0 18px",
    fontSize: 21,
  },

  cardText: {
    color: "#9ca3af",
    lineHeight: 1.7,
  },

  emptyText: {
    color: "#9ca3af",
  },

  infoRow: {
    display: "flex",
    justifyContent: "space-between",
    gap: 15,
    padding: "13px 0",
    borderBottom: "1px solid rgba(255,255,255,0.07)",
    color: "#d1d5db",
  },

  fullBtn: {
    width: "100%",
    padding: 13,
    borderRadius: 14,
    border: "none",
    background: "#22c55e",
    color: "#052e16",
    fontWeight: "800",
    cursor: "pointer",
    marginTop: 12,
  },

  fullBtnGhost: {
    width: "100%",
    padding: 13,
    borderRadius: 14,
    border: "1px solid rgba(255,255,255,0.12)",
    background: "transparent",
    color: "white",
    fontWeight: "800",
    cursor: "pointer",
    marginTop: 10,
  },

  fullBtnDanger: {
    width: "100%",
    padding: 13,
    borderRadius: 14,
    border: "1px solid rgba(239,68,68,0.45)",
    background: "rgba(239,68,68,0.12)",
    color: "#fca5a5",
    fontWeight: "800",
    cursor: "pointer",
    marginTop: 10,
  },

  tableWrapper: {
    overflowX: "auto",
  },

  table: {
    width: "100%",
    borderCollapse: "collapse",
    minWidth: 900,
  },

  th: {
    textAlign: "left",
    padding: "12px",
    color: "#9ca3af",
    fontSize: 12,
    borderBottom: "1px solid rgba(255,255,255,0.12)",
  },

  tr: {
    borderBottom: "1px solid rgba(255,255,255,0.07)",
  },

  td: {
    padding: "12px",
    color: "#d1d5db",
    fontSize: 13,
  },

  tdStrong: {
    padding: "12px",
    color: "white",
    fontWeight: "800",
    fontSize: 13,
  },

  smallDanger: {
    padding: "8px 10px",
    borderRadius: 10,
    border: "1px solid rgba(239,68,68,0.45)",
    background: "rgba(239,68,68,0.12)",
    color: "#fca5a5",
    fontWeight: "800",
    cursor: "pointer",
  },

  moduleGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
    gap: 14,
  },

  moduleCard: {
    padding: 18,
    borderRadius: 18,
    background: "rgba(255,255,255,0.04)",
    border: "1px solid rgba(255,255,255,0.08)",
  },

  moduleTop: {
    display: "flex",
    justifyContent: "space-between",
    gap: 10,
    alignItems: "flex-start",
  },

  moduleStatus: {
    padding: "4px 9px",
    borderRadius: 999,
    fontSize: 11,
    fontWeight: "800",
  },

  statusActive: {
    background: "#dcfce7",
    color: "#14532d",
  },

  statusLocal: {
    background: "#fef9c3",
    color: "#713f12",
  },

  statusPending: {
    background: "#fee2e2",
    color: "#7f1d1d",
  },

  moduleBtn: {
    marginTop: 12,
    padding: "9px 13px",
    borderRadius: 12,
    border: "none",
    background: "#22c55e",
    color: "#052e16",
    fontWeight: "800",
    cursor: "pointer",
  },

  techGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
    gap: 14,
  },

  techItem: {
    padding: 16,
    borderRadius: 16,
    background: "rgba(255,255,255,0.05)",
    display: "flex",
    flexDirection: "column",
    gap: 6,
    color: "#d1d5db",
  },

  btnPrimary: {
    padding: "12px 18px",
    borderRadius: 14,
    border: "none",
    background: "#22c55e",
    color: "#052e16",
    fontWeight: "800",
    cursor: "pointer",
  },

  btnGhost: {
    padding: "12px 16px",
    borderRadius: 14,
    border: "1px solid rgba(255,255,255,0.12)",
    background: "#10251b",
    color: "white",
    fontWeight: "700",
    cursor: "pointer",
  },
};

export default Administration;