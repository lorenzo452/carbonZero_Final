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

function History() {
  const navigate = useNavigate();
  const user = readJSON("user", null);

  const [emissions, setEmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [filterSource, setFilterSource] = useState("Tous");

  const loadHistory = async () => {
    try {
      setLoading(true);
      setMessage("");

      const response = await fetch(`${API_URL}/api/emissions?${getUserQuery()}`);

      if (!response.ok) {
        throw new Error("Impossible de charger l’historique MongoDB.");
      }

      const data = await response.json();

      const formatted = Array.isArray(data)
        ? data.map((item, index) => ({
            id: item._id || item.id || index,
            backendId: item._id || item.id || null,
            userEmail: item.userEmail || "",
            title: item.title || `Calcul ${index + 1}`,
            period: item.period || "Mensuel",
            location: item.location || "Cameroun",
            date: item.createdAt || item.date || new Date().toISOString(),

            totalCO2: Number(item.totalCO2 || 0),
            electricityCO2: Number(item.electricityCO2 || 0),
            transportCO2: Number(item.transportCO2 || 0),
            fuelCO2: Number(item.fuelCO2 || 0),
            generatorCO2: Number(item.generatorCO2 || 0),

            mainSource:
              item.mainCategory || item.mainSource || "Non défini",
            score: item.score || "—",

            details: item.details || {},
          }))
        : [];

      setEmissions(formatted);
    } catch (error) {
      console.error(error);

      const userHistory = readJSON(getUserStorageKey("carbonHistory"), []);
      const globalHistory = readJSON("carbonHistory", []);

      const localHistory = userHistory.length > 0 ? userHistory : globalHistory;

      const formattedLocal = Array.isArray(localHistory)
        ? localHistory
            .filter((item) => {
              if (user?.role === "admin") return true;
              if (!item.userEmail) return true;
              return item.userEmail === user?.email;
            })
            .map((item, index) => ({
              id: item.backendId || item.id || index,
              backendId: item.backendId || item.id || null,
              userEmail: item.userEmail || user?.email || "",
              title: item.title || `Calcul ${index + 1}`,
              period: item.period || "Mensuel",
              location: item.location || "Cameroun",
              date: item.date || new Date().toISOString(),

              totalCO2: Number(item.totalCO2 || 0),
              electricityCO2: Number(
                item.electricityCO2 || item.emissions?.electricityCO2 || 0
              ),
              transportCO2: Number(
                item.transportCO2 || item.emissions?.transportCO2 || 0
              ),
              fuelCO2: Number(item.fuelCO2 || item.emissions?.fuelCO2 || 0),
              generatorCO2: Number(
                item.generatorCO2 || item.emissions?.generatorCO2 || 0
              ),

              mainSource:
                item.mainCategory || item.mainSource || "Non défini",
              score: item.score || "—",
              details: item.details || {},
            }))
        : [];

      setEmissions(formattedLocal);
      setMessage(
        "MongoDB est indisponible. L’historique local du compte est affiché."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const filteredEmissions = useMemo(() => {
    const q = search.toLowerCase().trim();

    return emissions.filter((item) => {
      const matchesSearch =
        item.title.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q) ||
        item.period.toLowerCase().includes(q) ||
        item.mainSource.toLowerCase().includes(q) ||
        item.userEmail.toLowerCase().includes(q);

      const matchesSource =
        filterSource === "Tous" || item.mainSource === filterSource;

      return matchesSearch && matchesSource;
    });
  }, [emissions, search, filterSource]);

  const totals = useMemo(() => {
    const totalCO2 = filteredEmissions.reduce(
      (sum, item) => sum + Number(item.totalCO2 || 0),
      0
    );

    const electricity = filteredEmissions.reduce(
      (sum, item) => sum + Number(item.electricityCO2 || 0),
      0
    );

    const transport = filteredEmissions.reduce(
      (sum, item) => sum + Number(item.transportCO2 || 0),
      0
    );

    const fuel = filteredEmissions.reduce(
      (sum, item) => sum + Number(item.fuelCO2 || 0),
      0
    );

    const generator = filteredEmissions.reduce(
      (sum, item) => sum + Number(item.generatorCO2 || 0),
      0
    );

    const average =
      filteredEmissions.length > 0 ? totalCO2 / filteredEmissions.length : 0;

    return {
      totalCO2,
      average,
      electricity,
      transport,
      fuel,
      generator,
    };
  }, [filteredEmissions]);

  const deleteCalculation = async (item) => {
    const confirmed = window.confirm(
      "Voulez-vous vraiment supprimer ce calcul ?"
    );

    if (!confirmed) return;

    try {
      if (item.backendId) {
        const response = await fetch(
          `${API_URL}/api/emissions/${item.backendId}?${getUserQuery()}`,
          {
            method: "DELETE",
          }
        );

        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.message || "Erreur de suppression MongoDB.");
        }
      }

      const updated = emissions.filter((calculation) => calculation.id !== item.id);
      setEmissions(updated);

      const userHistoryKey = getUserStorageKey("carbonHistory");
      const userHistory = readJSON(userHistoryKey, []);

      const updatedUserHistory = userHistory.filter(
        (calculation) =>
          calculation.id !== item.id &&
          calculation.backendId !== item.backendId
      );

      localStorage.setItem(userHistoryKey, JSON.stringify(updatedUserHistory));

      const globalHistory = readJSON("carbonHistory", []);

      const updatedGlobalHistory = globalHistory.filter(
        (calculation) =>
          calculation.id !== item.id &&
          calculation.backendId !== item.backendId
      );

      localStorage.setItem("carbonHistory", JSON.stringify(updatedGlobalHistory));

      setMessage("Calcul supprimé avec succès ✅");
    } catch (error) {
      console.error(error);
      setMessage(error.message || "Impossible de supprimer ce calcul.");
    }
  };

  const clearLocalHistory = () => {
    const confirmed = window.confirm(
      "Voulez-vous supprimer l’historique local de ce compte ?"
    );

    if (!confirmed) return;

    localStorage.removeItem(getUserStorageKey("carbonHistory"));

    const filtered = emissions.filter((item) => item.backendId);
    setEmissions(filtered);

    setMessage("Historique local du compte supprimé.");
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

  const getScoreStyle = (score) => {
    if (score === "A") {
      return { background: "#dcfce7", color: "#14532d" };
    }

    if (score === "B") {
      return { background: "#fef9c3", color: "#713f12" };
    }

    if (score === "C") {
      return { background: "#ffedd5", color: "#7c2d12" };
    }

    if (score === "D") {
      return { background: "#fee2e2", color: "#7f1d1d" };
    }

    return { background: "rgba(255,255,255,0.08)", color: "#d1d5db" };
  };

  return (
    <div style={s.page}>
      <aside style={s.sidebar}>
        <div>
          <div style={s.logoBox}>
            <div style={s.logoIcon}>C</div>

            <div>
              <h2 style={s.logoTitle}>
                Carbon<span style={{ color: "#22c55e" }}>ZERO</span>
              </h2>
              <p style={s.logoSub}>Historique carbone</p>
            </div>
          </div>

          <nav style={s.nav}>
            <button style={s.navBtn} onClick={() => navigate("/dashboard")}>
              📊 Dashboard
            </button>

            <button style={s.navBtn} onClick={() => navigate("/new-calculation")}>
              🧮 Nouveau calcul
            </button>

            <button style={{ ...s.navBtn, ...s.navActive }}>
              📂 Historique
            </button>

            <button style={s.navBtn} onClick={() => navigate("/reports")}>
              📄 Rapports
            </button>

            <button style={s.navBtn} onClick={() => navigate("/recommendations")}>
              🌱 Recommandations
            </button>

            <button style={s.navBtn} onClick={() => navigate("/delestage")}>
              🔔 Délestage
            </button>

            <button style={s.navBtn} onClick={() => navigate("/assistant")}>
              🤖 Guide IA
            </button>

            <button style={s.navBtn} onClick={() => navigate("/profile")}>
              👤 Profil
            </button>

            {user?.role === "admin" && (
              <button style={s.navBtn} onClick={() => navigate("/administration")}>
                ⚙️ Administration
              </button>
            )}
          </nav>
        </div>

        <div style={s.userCard}>
          <div style={s.avatar}>
            {user?.fullName ? user.fullName.charAt(0).toUpperCase() : "U"}
          </div>

          <div style={{ overflow: "hidden" }}>
            <strong style={s.userName}>{user?.fullName || "Utilisateur"}</strong>
            <span style={s.userEmail}>{user?.email || "Compte CarbonZERO"}</span>
          </div>
        </div>
      </aside>

      <main style={s.main}>
        <header style={s.topbar}>
          <div>
            <span style={s.eyebrow}>Historique personnel</span>
            <h1 style={s.title}>Historique des calculs CO₂</h1>
            <p style={s.subtitle}>
              Consultez les calculs enregistrés, comparez les sources d’émission
              et supprimez les données inutiles.
            </p>

            {user?.role === "admin" ? (
              <p style={s.adminInfo}>
                Mode administrateur : vous voyez tous les calculs.
              </p>
            ) : (
              <p style={s.userInfo}>
                Mode utilisateur : vous voyez uniquement vos propres calculs.
              </p>
            )}

            {message && <p style={s.message}>{message}</p>}
          </div>

          <div style={s.actions}>
            <button style={s.secondaryBtn} onClick={loadHistory}>
              Actualiser
            </button>

            <button style={s.secondaryBtn} onClick={clearLocalHistory}>
              Nettoyer local
            </button>

            <button
              style={s.primaryBtn}
              onClick={() => navigate("/new-calculation")}
            >
              + Nouveau calcul
            </button>
          </div>
        </header>

        <section style={s.kpiGrid}>
          <KpiCard
            label="Calculs"
            value={filteredEmissions.length}
            sub="enregistrements affichés"
            icon="📌"
          />

          <KpiCard
            label="Total CO₂"
            value={`${totals.totalCO2.toFixed(2)} kg`}
            sub="émissions cumulées"
            icon="🌍"
          />

          <KpiCard
            label="Moyenne"
            value={`${totals.average.toFixed(2)} kg`}
            sub="par calcul"
            icon="📈"
          />

          <KpiCard
            label="Source dominante"
            value={
              [
                { name: "Électricité", value: totals.electricity },
                { name: "Transport", value: totals.transport },
                { name: "Carburant", value: totals.fuel },
                { name: "Groupe", value: totals.generator },
              ].sort((a, b) => b.value - a.value)[0]?.name || "—"
            }
            sub="sur les calculs affichés"
            icon="⚡"
          />
        </section>

        <section style={s.filters}>
          <div style={s.searchBox}>
            🔎
            <input
              style={s.searchInput}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher par titre, ville, période, source ou email..."
            />
          </div>

          <select
            style={s.select}
            value={filterSource}
            onChange={(e) => setFilterSource(e.target.value)}
          >
            <option>Tous</option>
            <option>Électricité</option>
            <option>Transport</option>
            <option>Carburant</option>
            <option>Groupe électrogène</option>
            <option>Non défini</option>
          </select>
        </section>

        <section style={s.panel}>
          <div style={s.panelHead}>
            <div>
              <h2 style={s.panelTitle}>Liste des calculs</h2>
              <p style={s.panelSub}>
                Les calculs sont classés du plus récent au plus ancien.
              </p>
            </div>
          </div>

          {loading ? (
            <div style={s.emptyBox}>Chargement de l’historique...</div>
          ) : filteredEmissions.length === 0 ? (
            <div style={s.emptyBox}>
              <div style={{ fontSize: 36 }}>📭</div>
              <p>Aucun calcul trouvé pour ce compte.</p>

              <button
                style={s.primaryBtn}
                onClick={() => navigate("/new-calculation")}
              >
                Créer un calcul
              </button>
            </div>
          ) : (
            <div style={s.tableWrap}>
              <div style={{ ...s.row, ...s.headRow }}>
                <span style={{ flex: 2 }}>Calcul</span>
                <span style={s.cell}>Total</span>
                <span style={s.cell}>Électricité</span>
                <span style={s.cell}>Transport</span>
                <span style={s.cell}>Carburant</span>
                <span style={s.cell}>Groupe</span>
                <span style={s.cell}>Score</span>
                {user?.role === "admin" && <span style={s.emailCell}>Utilisateur</span>}
                <span style={s.dateCell}>Date</span>
                <span style={s.actionCell}>Action</span>
              </div>

              {filteredEmissions.map((item) => (
                <div key={item.id} style={s.row}>
                  <div style={{ flex: 2, minWidth: 180 }}>
                    <strong style={s.itemTitle}>{item.title}</strong>
                    <p style={s.itemSub}>
                      {item.location} · {item.period} · {item.mainSource}
                    </p>
                  </div>

                  <span style={s.cell}>{item.totalCO2.toFixed(2)} kg</span>
                  <span style={s.cell}>{item.electricityCO2.toFixed(2)}</span>
                  <span style={s.cell}>{item.transportCO2.toFixed(2)}</span>
                  <span style={s.cell}>{item.fuelCO2.toFixed(2)}</span>
                  <span style={s.cell}>{item.generatorCO2.toFixed(2)}</span>

                  <span style={s.cell}>
                    <span style={{ ...s.score, ...getScoreStyle(item.score) }}>
                      {item.score}
                    </span>
                  </span>

                  {user?.role === "admin" && (
                    <span style={s.emailCell}>{item.userEmail || "—"}</span>
                  )}

                  <span style={s.dateCell}>{formatDate(item.date)}</span>

                  <span style={s.actionCell}>
                    <button
                      style={s.deleteBtn}
                      onClick={() => deleteCalculation(item)}
                    >
                      Supprimer
                    </button>
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

function KpiCard({ icon, label, value, sub }) {
  return (
    <div style={s.kpi}>
      <div style={s.kpiIcon}>{icon}</div>

      <div>
        <span style={s.kpiLabel}>{label}</span>
        <strong style={s.kpiValue}>{value}</strong>
        <small style={s.kpiSub}>{sub}</small>
      </div>
    </div>
  );
}

const s = {
  page: {
    minHeight: "100vh",
    background: "#06110d",
    color: "white",
    display: "flex",
    fontFamily: "Arial, sans-serif",
  },

  sidebar: {
    width: 270,
    minWidth: 270,
    minHeight: "100vh",
    background: "#0a1f15",
    borderRight: "1px solid rgba(255,255,255,0.07)",
    padding: "22px 14px",
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
  },

  logoBox: {
    display: "flex",
    alignItems: "center",
    gap: 12,
    marginBottom: 28,
  },

  logoIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    background: "#22c55e",
    color: "#052e16",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontWeight: 900,
    fontSize: 20,
  },

  logoTitle: {
    margin: 0,
    fontSize: 18,
    fontWeight: 900,
  },

  logoSub: {
    margin: "3px 0 0",
    color: "#6b7280",
    fontSize: 12,
  },

  nav: {
    display: "flex",
    flexDirection: "column",
    gap: 7,
  },

  navBtn: {
    width: "100%",
    padding: "13px 14px",
    borderRadius: 13,
    border: "none",
    background: "transparent",
    color: "#9ca3af",
    fontWeight: 800,
    cursor: "pointer",
    textAlign: "left",
  },

  navActive: {
    background: "rgba(34,197,94,0.15)",
    color: "#22c55e",
  },

  userCard: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: 16,
    background: "rgba(255,255,255,0.05)",
  },

  avatar: {
    width: 38,
    height: 38,
    borderRadius: "50%",
    background: "rgba(34,197,94,0.17)",
    color: "#22c55e",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontWeight: 900,
  },

  userName: {
    display: "block",
    fontSize: 13,
  },

  userEmail: {
    display: "block",
    fontSize: 11,
    color: "#6b7280",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },

  main: {
    flex: 1,
    padding: 30,
    overflowY: "auto",
  },

  topbar: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 20,
    marginBottom: 22,
    flexWrap: "wrap",
  },

  eyebrow: {
    color: "#22c55e",
    fontSize: 12,
    textTransform: "uppercase",
    letterSpacing: 1.5,
    fontWeight: 900,
  },

  title: {
    margin: "7px 0",
    fontSize: 34,
    fontWeight: 900,
  },

  subtitle: {
    color: "#9ca3af",
    maxWidth: 820,
    lineHeight: 1.7,
    margin: 0,
  },

  adminInfo: {
    color: "#f59e0b",
    fontSize: 13,
    fontWeight: 700,
  },

  userInfo: {
    color: "#22c55e",
    fontSize: 13,
    fontWeight: 700,
  },

  message: {
    color: "#38bdf8",
    fontSize: 13,
    marginTop: 8,
  },

  actions: {
    display: "flex",
    gap: 10,
    flexWrap: "wrap",
  },

  primaryBtn: {
    padding: "12px 18px",
    borderRadius: 14,
    border: "none",
    background: "#22c55e",
    color: "#052e16",
    fontWeight: 900,
    cursor: "pointer",
  },

  secondaryBtn: {
    padding: "12px 18px",
    borderRadius: 14,
    border: "1px solid rgba(255,255,255,0.1)",
    background: "#10251b",
    color: "white",
    fontWeight: 800,
    cursor: "pointer",
  },

  kpiGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
    gap: 16,
    marginBottom: 20,
  },

  kpi: {
    background: "#0a1f15",
    border: "1px solid rgba(255,255,255,0.07)",
    borderRadius: 20,
    padding: 20,
    display: "flex",
    gap: 14,
    alignItems: "center",
  },

  kpiIcon: {
    width: 48,
    height: 48,
    borderRadius: 15,
    background: "rgba(34,197,94,0.14)",
    color: "#22c55e",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 22,
  },

  kpiLabel: {
    display: "block",
    color: "#9ca3af",
    fontSize: 13,
  },

  kpiValue: {
    display: "block",
    fontSize: 23,
    marginTop: 3,
  },

  kpiSub: {
    display: "block",
    color: "#6b7280",
    marginTop: 3,
  },

  filters: {
    display: "flex",
    gap: 12,
    marginBottom: 20,
    flexWrap: "wrap",
  },

  searchBox: {
    flex: 1,
    minWidth: 280,
    display: "flex",
    alignItems: "center",
    gap: 10,
    background: "#0a1f15",
    border: "1px solid rgba(255,255,255,0.07)",
    borderRadius: 16,
    padding: "12px 15px",
  },

  searchInput: {
    flex: 1,
    background: "transparent",
    border: "none",
    outline: "none",
    color: "white",
    fontSize: 14,
  },

  select: {
    minWidth: 190,
    background: "#0a1f15",
    color: "white",
    border: "1px solid rgba(255,255,255,0.07)",
    borderRadius: 16,
    padding: "12px 15px",
    outline: "none",
  },

  panel: {
    background: "#0a1f15",
    border: "1px solid rgba(255,255,255,0.07)",
    borderRadius: 24,
    padding: 24,
  },

  panelHead: {
    display: "flex",
    justifyContent: "space-between",
    marginBottom: 18,
  },

  panelTitle: {
    margin: 0,
    fontSize: 22,
  },

  panelSub: {
    margin: "5px 0 0",
    color: "#6b7280",
    fontSize: 13,
  },

  emptyBox: {
    padding: 45,
    textAlign: "center",
    color: "#9ca3af",
  },

  tableWrap: {
    overflowX: "auto",
  },

  row: {
    minWidth: 1100,
    display: "flex",
    alignItems: "center",
    gap: 12,
    padding: "15px 0",
    borderBottom: "1px solid rgba(255,255,255,0.06)",
  },

  headRow: {
    color: "#6b7280",
    fontSize: 11,
    textTransform: "uppercase",
    letterSpacing: 0.8,
    fontWeight: 900,
  },

  itemTitle: {
    display: "block",
    fontSize: 14,
  },

  itemSub: {
    margin: "4px 0 0",
    color: "#6b7280",
    fontSize: 12,
  },

  cell: {
    flex: 1,
    textAlign: "right",
    color: "#d1d5db",
    fontSize: 13,
  },

  emailCell: {
    flex: 1.5,
    textAlign: "right",
    color: "#9ca3af",
    fontSize: 12,
  },

  dateCell: {
    flex: 1.3,
    textAlign: "right",
    color: "#9ca3af",
    fontSize: 12,
  },

  actionCell: {
    flex: 1,
    textAlign: "right",
  },

  score: {
    padding: "5px 9px",
    borderRadius: 999,
    fontWeight: 900,
    fontSize: 12,
  },

  deleteBtn: {
    padding: "8px 12px",
    borderRadius: 12,
    border: "1px solid rgba(239,68,68,0.4)",
    background: "rgba(239,68,68,0.12)",
    color: "#fca5a5",
    fontWeight: 800,
    cursor: "pointer",
  },
};

export default History;