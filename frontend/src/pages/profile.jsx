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

function getUserQuery() {
  const user = readJSON("user", null);

  return `userEmail=${encodeURIComponent(user?.email || "")}&role=${
    user?.role || "user"
  }`;
}

function getUserStorageKey(baseKey) {
  const user = readJSON("user", null);
  const email = user?.email || "guest";

  return `${baseKey}_${email}`;
}

function readUserHistory() {
  const user = readJSON("user", null);

  const userHistory = readJSON(getUserStorageKey("carbonHistory"), []);
  const globalHistory = readJSON("carbonHistory", []);

  const source = userHistory.length > 0 ? userHistory : globalHistory;

  if (!Array.isArray(source)) return [];

  if (user?.role === "admin") {
    return source;
  }

  return source.filter((item) => {
    if (!item.userEmail) return true;
    return item.userEmail === user?.email;
  });
}

function Profile() {
  const navigate = useNavigate();

  const user = readJSON("user", {
    fullName: "Utilisateur CarbonZero",
    email: "user@carbonzero.com",
    role: "user",
  });

  const savedProfile = readJSON(getUserStorageKey("carbonProfile"), {
    fullName: user?.fullName || "",
    email: user?.email || "",
    city: "Douala",
    district: "",
    housingType: "Appartement",
    monthlyGoal: "150",
    energyPreference: "Réseau électrique",
    userType: "Particulier",
  });

  const [profile, setProfile] = useState(savedProfile);
  const [message, setMessage] = useState("");
  const [statsData, setStatsData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [backendError, setBackendError] = useState("");

  useEffect(() => {
    const fetchStats = async () => {
      try {
        setLoading(true);
        setBackendError("");

        const response = await fetch(
          `${API_URL}/api/emissions/stats?${getUserQuery()}`
        );

        if (!response.ok) {
          throw new Error("Impossible de charger les statistiques MongoDB.");
        }

        const data = await response.json();
        setStatsData(data);
      } catch (error) {
        console.error(error);
        setBackendError(
          "Le backend est indisponible. Les statistiques locales du compte sont affichées."
        );

        const localHistory = readUserHistory();

        const total = localHistory.reduce(
          (sum, item) => sum + Number(item.totalCO2 || 0),
          0
        );

        const average = localHistory.length ? total / localHistory.length : 0;

        setStatsData({
          totalCalculations: localHistory.length,
          totalCO2: total,
          averageCO2: average,
          lastEmission: localHistory[0] || null,
          emissions: localHistory,
        });
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  const stats = useMemo(() => {
    const count = Number(statsData?.totalCalculations || 0);
    const total = Number(statsData?.totalCO2 || 0);
    const avg = Number(statsData?.averageCO2 || 0);
    const last = statsData?.lastEmission || null;
    const goal = Number(profile.monthlyGoal || 0);

    return {
      count,
      total,
      avg,
      last,
      goal,
      goalStatus:
        goal > 0 && avg > 0
          ? avg <= goal
            ? "Objectif respecté"
            : "Objectif dépassé"
          : "Non évalué",
    };
  }, [statsData, profile.monthlyGoal]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setProfile({
      ...profile,
      [name]: value,
    });
  };

  const saveProfile = (e) => {
    e.preventDefault();

    const cleanProfile = {
      ...profile,
      fullName: profile.fullName || "Utilisateur CarbonZero",
      email: profile.email || user?.email || "user@carbonzero.com",
    };

    localStorage.setItem(
      getUserStorageKey("carbonProfile"),
      JSON.stringify(cleanProfile)
    );

    const oldUser = readJSON("user", {});

    const updatedUser = {
      ...oldUser,
      fullName: cleanProfile.fullName,
      email: cleanProfile.email,
      role: oldUser.role || user?.role || "user",
    };

    localStorage.setItem("user", JSON.stringify(updatedUser));

    setProfile(cleanProfile);
    setMessage("Profil enregistré avec succès ✅");

    setTimeout(() => setMessage(""), 2500);
  };

  const resetProfile = () => {
    const confirmReset = window.confirm(
      "Voulez-vous vraiment réinitialiser le profil ?"
    );

    if (!confirmReset) return;

    localStorage.removeItem(getUserStorageKey("carbonProfile"));

    const defaultProfile = {
      fullName: user?.fullName || "",
      email: user?.email || "",
      city: "Douala",
      district: "",
      housingType: "Appartement",
      monthlyGoal: "150",
      energyPreference: "Réseau électrique",
      userType: "Particulier",
    };

    setProfile(defaultProfile);
    setMessage("Profil réinitialisé.");
  };

  const getLastDominantSource = () => {
    const last = stats.last;

    if (!last) return "Non défini";

    return last.mainCategory || last.mainSource || "Non défini";
  };

  return (
    <div style={styles.page}>
      <header style={styles.header}>
        <div>
          <span style={styles.eyebrow}>Compte CarbonZero</span>

          <h1 style={styles.title}>Profil utilisateur</h1>

          <p style={styles.subtitle}>
            Personnalisez vos informations afin d’adapter les calculs, les
            recommandations et les rapports carbone.
          </p>

          {user?.role === "admin" ? (
            <p style={styles.adminInfo}>
              Mode administrateur : vous consultez les statistiques globales.
            </p>
          ) : (
            <p style={styles.userInfo}>
              Mode utilisateur : vous consultez seulement vos statistiques.
            </p>
          )}

          {loading && (
            <p style={styles.infoText}>Chargement des statistiques MongoDB...</p>
          )}

          {backendError && <p style={styles.warningText}>{backendError}</p>}
        </div>

        <div style={styles.headerActions}>
          <button style={styles.btnGhost} onClick={() => navigate("/dashboard")}>
            ← Dashboard
          </button>

          <button
            style={styles.btnPrimary}
            onClick={() => navigate("/new-calculation")}
          >
            Nouveau calcul
          </button>
        </div>
      </header>

      <section style={styles.profileHero}>
        <div style={styles.avatar}>
          {profile.fullName ? profile.fullName.charAt(0).toUpperCase() : "U"}
        </div>

        <div style={{ flex: 1 }}>
          <h2 style={styles.heroName}>
            {profile.fullName || "Utilisateur CarbonZero"}
          </h2>

          <p style={styles.heroText}>
            {profile.userType} • {profile.city || "Ville non définie"}{" "}
            {profile.district ? `• ${profile.district}` : ""}
          </p>

          <p style={styles.heroEmail}>{profile.email || user?.email}</p>
        </div>

        <div style={styles.goalBadge}>
          <span>Objectif mensuel</span>
          <strong>{profile.monthlyGoal || 0} kg CO₂</strong>
        </div>
      </section>

      <section style={styles.statsGrid}>
        <StatCard
          label="Calculs enregistrés"
          value={stats.count}
          sub={
            user?.role === "admin"
              ? "tous les utilisateurs"
              : "sur votre compte"
          }
          accent="#22c55e"
        />

        <StatCard
          label="Total CO₂"
          value={`${stats.total.toFixed(2)} kg`}
          sub="émissions cumulées"
          accent="#38bdf8"
        />

        <StatCard
          label="Moyenne CO₂"
          value={`${stats.avg.toFixed(2)} kg`}
          sub="par calcul"
          accent="#f59e0b"
        />

        <StatCard
          label="Statut objectif"
          value={stats.goalStatus}
          sub="selon votre moyenne"
          accent={
            stats.goalStatus === "Objectif respecté" ? "#22c55e" : "#ef4444"
          }
        />
      </section>

      <div style={styles.layout}>
        <form style={styles.card} onSubmit={saveProfile}>
          <h2 style={styles.cardTitle}>Informations personnelles</h2>

          <div style={styles.formGrid}>
            <Input
              label="Nom complet"
              name="fullName"
              value={profile.fullName}
              onChange={handleChange}
              placeholder="Ex : Lorenzo EBOA Vivian Carlos"
            />

            <Input
              label="Email"
              name="email"
              type="email"
              value={profile.email}
              onChange={handleChange}
              placeholder="exemple@email.com"
            />

            <div>
              <label style={styles.label}>Type d’utilisateur</label>

              <select
                style={styles.input}
                name="userType"
                value={profile.userType}
                onChange={handleChange}
              >
                <option>Particulier</option>
                <option>Étudiant</option>
                <option>Entreprise</option>
                <option>École / Campus</option>
                <option>Administration</option>
              </select>
            </div>

            <div>
              <label style={styles.label}>Type de logement</label>

              <select
                style={styles.input}
                name="housingType"
                value={profile.housingType}
                onChange={handleChange}
              >
                <option>Appartement</option>
                <option>Maison individuelle</option>
                <option>Résidence étudiante</option>
                <option>Bureau</option>
                <option>Site professionnel</option>
              </select>
            </div>

            <div>
              <label style={styles.label}>Ville</label>

              <select
                style={styles.input}
                name="city"
                value={profile.city}
                onChange={handleChange}
              >
                <option>Douala</option>
                <option>Yaoundé</option>
                <option>Bafoussam</option>
                <option>Garoua</option>
                <option>Maroua</option>
                <option>Bamenda</option>
                <option>Autre</option>
              </select>
            </div>

            <Input
              label="Quartier"
              name="district"
              value={profile.district}
              onChange={handleChange}
              placeholder="Ex : Bonamoussadi, Makepe, Akwa..."
            />

            <Input
              label="Objectif mensuel CO₂"
              name="monthlyGoal"
              type="number"
              value={profile.monthlyGoal}
              onChange={handleChange}
              placeholder="150"
              suffix="kg CO₂"
            />

            <div>
              <label style={styles.label}>Préférence énergétique</label>

              <select
                style={styles.input}
                name="energyPreference"
                value={profile.energyPreference}
                onChange={handleChange}
              >
                <option>Réseau électrique</option>
                <option>Groupe électrogène</option>
                <option>Solaire</option>
                <option>Mixte : réseau + groupe</option>
                <option>Mixte : réseau + solaire</option>
              </select>
            </div>
          </div>

          {message && <p style={styles.message}>{message}</p>}

          <div style={styles.actions}>
            <button type="submit" style={styles.btnPrimary}>
              Enregistrer le profil
            </button>

            <button
              type="button"
              style={styles.btnDanger}
              onClick={resetProfile}
            >
              Réinitialiser
            </button>
          </div>
        </form>

        <aside style={styles.card}>
          <h2 style={styles.cardTitle}>Résumé CarbonZero</h2>

          <div style={styles.summaryBox}>
            <span>Dernier calcul</span>

            <strong>
              {stats.last
                ? `${Number(stats.last.totalCO2 || 0).toFixed(2)} kg CO₂`
                : "Aucun"}
            </strong>
          </div>

          <div style={styles.summaryBox}>
            <span>Poste dominant récent</span>
            <strong>{getLastDominantSource()}</strong>
          </div>

          <div style={styles.summaryBox}>
            <span>Préférence énergétique</span>
            <strong>{profile.energyPreference}</strong>
          </div>

          <div style={styles.summaryBox}>
            <span>Rôle du compte</span>
            <strong>{user?.role === "admin" ? "Administrateur" : "Utilisateur"}</strong>
          </div>

          <div style={styles.tipBox}>
            <h3>Conseil profil</h3>

            <p>
              Si vous utilisez souvent un groupe électrogène pendant les
              délestages, ajoutez le module groupe électrogène afin d’obtenir
              une estimation plus réaliste.
            </p>
          </div>

          <button
            style={styles.fullBtn}
            onClick={() => navigate("/recommendations")}
          >
            Voir les recommandations
          </button>

          <button
            style={styles.fullBtnGhost}
            onClick={() => navigate("/history")}
          >
            Voir l’historique
          </button>
        </aside>
      </div>
    </div>
  );
}

function Input({ label, suffix, ...props }) {
  return (
    <div>
      <label style={styles.label}>{label}</label>

      <div style={styles.inputWrap}>
        <input style={styles.input} {...props} />

        {suffix && <span style={styles.suffix}>{suffix}</span>}
      </div>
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
    marginBottom: 22,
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
    maxWidth: 680,
    lineHeight: 1.7,
  },

  adminInfo: {
    color: "#f59e0b",
    fontSize: 13,
    fontWeight: 800,
    marginTop: 8,
  },

  userInfo: {
    color: "#22c55e",
    fontSize: 13,
    fontWeight: 800,
    marginTop: 8,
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
    flexWrap: "wrap",
    height: "fit-content",
  },

  profileHero: {
    background:
      "linear-gradient(135deg, rgba(34,197,94,0.18), rgba(6,78,59,0.55))",
    border: "1px solid rgba(34,197,94,0.25)",
    borderRadius: 24,
    padding: 24,
    display: "flex",
    alignItems: "center",
    gap: 18,
    flexWrap: "wrap",
    marginBottom: 18,
  },

  avatar: {
    width: 70,
    height: 70,
    borderRadius: "50%",
    background: "#22c55e",
    color: "#052e16",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 32,
    fontWeight: "900",
  },

  heroName: {
    margin: 0,
    fontSize: 25,
  },

  heroText: {
    color: "#d1d5db",
    marginTop: 5,
  },

  heroEmail: {
    color: "#9ca3af",
    marginTop: 5,
    fontSize: 13,
  },

  goalBadge: {
    padding: "14px 18px",
    borderRadius: 18,
    background: "rgba(255,255,255,0.08)",
    display: "flex",
    flexDirection: "column",
    gap: 5,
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
    fontSize: 22,
    fontWeight: "800",
  },

  statSub: {
    display: "block",
    color: "#6b7280",
    marginTop: 6,
  },

  layout: {
    display: "grid",
    gridTemplateColumns: "1.4fr 0.8fr",
    gap: 18,
  },

  card: {
    background: "#10251b",
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: 24,
    padding: 24,
  },

  cardTitle: {
    margin: "0 0 18px",
    fontSize: 21,
  },

  formGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: 16,
  },

  label: {
    display: "block",
    color: "#d1d5db",
    fontSize: 13,
    marginBottom: 7,
    fontWeight: "700",
  },

  inputWrap: {
    position: "relative",
  },

  input: {
    width: "100%",
    padding: "13px 14px",
    borderRadius: 14,
    border: "1px solid rgba(255,255,255,0.12)",
    background: "#07130f",
    color: "white",
    outline: "none",
    boxSizing: "border-box",
  },

  suffix: {
    position: "absolute",
    right: 13,
    top: "50%",
    transform: "translateY(-50%)",
    color: "#6b7280",
    fontSize: 12,
  },

  message: {
    color: "#22c55e",
    fontWeight: "700",
    marginTop: 16,
  },

  actions: {
    display: "flex",
    gap: 10,
    flexWrap: "wrap",
    marginTop: 20,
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

  btnDanger: {
    padding: "12px 18px",
    borderRadius: 14,
    border: "1px solid rgba(239,68,68,0.45)",
    background: "rgba(239,68,68,0.12)",
    color: "#fca5a5",
    fontWeight: "800",
    cursor: "pointer",
  },

  summaryBox: {
    padding: 16,
    borderRadius: 16,
    background: "rgba(255,255,255,0.05)",
    marginBottom: 12,
    display: "flex",
    justifyContent: "space-between",
    gap: 12,
  },

  tipBox: {
    marginTop: 18,
    padding: 18,
    borderRadius: 18,
    background:
      "linear-gradient(135deg, rgba(34,197,94,0.16), rgba(6,78,59,0.45))",
    color: "#d1d5db",
    lineHeight: 1.6,
  },

  fullBtn: {
    width: "100%",
    marginTop: 16,
    padding: 13,
    borderRadius: 14,
    border: "none",
    background: "#22c55e",
    color: "#052e16",
    fontWeight: "800",
    cursor: "pointer",
  },

  fullBtnGhost: {
    width: "100%",
    marginTop: 10,
    padding: 13,
    borderRadius: 14,
    border: "1px solid rgba(255,255,255,0.12)",
    background: "transparent",
    color: "white",
    fontWeight: "800",
    cursor: "pointer",
  },
};

export default Profile;