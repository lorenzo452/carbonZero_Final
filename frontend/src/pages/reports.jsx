import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";

const COLORS = {
  electricity: "#22c55e",
  transport: "#38bdf8",
  fuel: "#f59e0b",
  generator: "#ef4444",
};

const fmt = (value, digits = 2) => {
  return Number(value || 0).toFixed(digits);
};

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

function readHistory() {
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

function getScoreLabel(kg) {
  if (kg <= 0) return "—";
  if (kg <= 50) return "A";
  if (kg <= 150) return "B";
  if (kg <= 300) return "C";
  return "D";
}

function getSourceValue(item, key) {
  if (key === "electricity") {
    return Number(
      item.electricityCO2 ??
        item.electricity ??
        item.emissions?.electricityCO2 ??
        0
    );
  }

  if (key === "transport") {
    return Number(
      item.transportCO2 ?? item.transport ?? item.emissions?.transportCO2 ?? 0
    );
  }

  if (key === "fuel") {
    return Number(item.fuelCO2 ?? item.fuel ?? item.emissions?.fuelCO2 ?? 0);
  }

  if (key === "generator") {
    return Number(
      item.generatorCO2 ?? item.generator ?? item.emissions?.generatorCO2 ?? 0
    );
  }

  return 0;
}

function scoreFor(kg) {
  if (kg <= 50) return { label: "A", bg: "#dcfce7", color: "#14532d" };
  if (kg <= 150) return { label: "B", bg: "#fef9c3", color: "#713f12" };
  if (kg <= 300) return { label: "C", bg: "#ffedd5", color: "#7c2d12" };
  return { label: "D", bg: "#fee2e2", color: "#7f1d1d" };
}

function formatDate(dateValue, mode = "short") {
  if (!dateValue) return "Date inconnue";

  try {
    return new Date(dateValue).toLocaleDateString("fr-FR", {
      day: "2-digit",
      month: mode === "long" ? "long" : "short",
      year: "numeric",
    });
  } catch {
    return "Date inconnue";
  }
}

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;

  return (
    <div style={styles.tooltip}>
      <strong style={{ color: "#d1d5db" }}>{label}</strong>

      {payload.map((item) => (
        <div key={item.dataKey} style={{ color: item.color, marginTop: 4 }}>
          {item.name}: {fmt(item.value)} kg CO₂
        </div>
      ))}
    </div>
  );
}

function Reports() {
  const navigate = useNavigate();
  const user = readJSON("user", null);

  const [rawHistory, setRawHistory] = useState([]);
  const [period, setPeriod] = useState("all");
  const [view, setView] = useState("overview");
  const [exporting, setExporting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [backendError, setBackendError] = useState("");

  useEffect(() => {
    const fetchReports = async () => {
      try {
        setLoading(true);
        setBackendError("");

        const response = await fetch(`${API_URL}/api/emissions?${getUserQuery()}`);

        if (!response.ok) {
          throw new Error("Impossible de charger les rapports MongoDB.");
        }

        const data = await response.json();
        setRawHistory(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error(error);
        setRawHistory(readHistory());
        setBackendError(
          "Le backend est indisponible. Les rapports locaux du compte sont affichés."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchReports();
  }, []);

  const data = useMemo(() => {
    const normalized = rawHistory.map((item, index) => {
      const total = Number(item.totalCO2 || 0);

      return {
        id: item._id || item.id || index,
        userEmail: item.userEmail || "",
        title: item.title || `Calcul CO₂ ${index + 1}`,
        date: item.createdAt || item.date || new Date().toISOString(),
        period: item.period || "Mensuel",
        location: item.location || "Cameroun",
        totalCO2: total,
        electricity: getSourceValue(item, "electricity"),
        transport: getSourceValue(item, "transport"),
        fuel: getSourceValue(item, "fuel"),
        generator: getSourceValue(item, "generator"),
        mainSource: item.mainCategory || item.mainSource || "Non défini",
        impactLabel: item.impactLabel || "Non défini",
        score: item.score || getScoreLabel(total),
        recommendations: item.recommendations || [],
      };
    });

    const sorted = normalized.sort((a, b) => {
      return new Date(a.date) - new Date(b.date);
    });

    if (period === "all") return sorted;

    const now = new Date();
    const cutoff = new Date();

    if (period === "3m") cutoff.setMonth(now.getMonth() - 3);
    if (period === "6m") cutoff.setMonth(now.getMonth() - 6);
    if (period === "12m") cutoff.setFullYear(now.getFullYear() - 1);

    return sorted.filter((item) => new Date(item.date) >= cutoff);
  }, [rawHistory, period]);

  const totalCO2 = data.reduce((sum, item) => sum + item.totalCO2, 0);
  const totalElectricity = data.reduce((sum, item) => sum + item.electricity, 0);
  const totalTransport = data.reduce((sum, item) => sum + item.transport, 0);
  const totalFuel = data.reduce((sum, item) => sum + item.fuel, 0);
  const totalGenerator = data.reduce((sum, item) => sum + item.generator, 0);

  const averageCO2 = data.length ? totalCO2 / data.length : 0;
  const bestCO2 = data.length
    ? Math.min(...data.map((item) => item.totalCO2))
    : 0;
  const worstCO2 = data.length
    ? Math.max(...data.map((item) => item.totalCO2))
    : 0;

  const trend =
    data.length >= 2 && Number(data[0].totalCO2 || 0) > 0
      ? ((Number(data[data.length - 1].totalCO2 || 0) -
          Number(data[0].totalCO2 || 0)) /
          Number(data[0].totalCO2 || 0)) *
        100
      : 0;

  const averageScore = scoreFor(averageCO2);

  const sourceData = [
    {
      name: "Électricité",
      value: totalElectricity,
      color: COLORS.electricity,
      icon: "⚡",
    },
    {
      name: "Transport",
      value: totalTransport,
      color: COLORS.transport,
      icon: "🚗",
    },
    {
      name: "Carburant",
      value: totalFuel,
      color: COLORS.fuel,
      icon: "⛽",
    },
    {
      name: "Groupe électrogène",
      value: totalGenerator,
      color: COLORS.generator,
      icon: "⚙️",
    },
  ];

  const sourceTotal =
    totalElectricity + totalTransport + totalFuel + totalGenerator || 1;

  const dominantSource = sourceData.reduce((max, item) => {
    return item.value > max.value ? item : max;
  }, sourceData[0]);

  const timelineData = data.map((item, index) => ({
    name: formatDate(item.date),
    title: item.title || `Calcul ${index + 1}`,
    co2: item.totalCO2,
    elec: item.electricity,
    tr: item.transport,
    fuel: item.fuel,
    generator: item.generator,
  }));

  const reportAnalysis = useMemo(() => {
    if (!data.length) {
      return {
        title: "Aucune donnée disponible",
        text: "Aucun rapport ne peut être généré pour le moment. Effectuez d’abord un calcul carbone.",
      };
    }

    if (trend < 0) {
      return {
        title: "Évolution positive",
        text: `Vos émissions sont en baisse de ${fmt(
          Math.abs(trend),
          1
        )} %. Cela montre une amélioration de votre comportement carbone.`,
      };
    }

    if (trend > 0) {
      return {
        title: "Émissions en hausse",
        text: `Vos émissions ont augmenté de ${fmt(
          trend,
          1
        )} %. Le poste prioritaire à surveiller est ${dominantSource.name}.`,
      };
    }

    return {
      title: "Émissions stables",
      text: `Vos émissions sont globalement stables. Le poste dominant reste ${dominantSource.name}.`,
    };
  }, [data.length, trend, dominantSource.name]);

  const handleExportCSV = () => {
    if (!data.length) {
      alert("Aucune donnée à exporter.");
      return;
    }

    setExporting(true);

    const headers =
      user?.role === "admin"
        ? [
            "Date",
            "Utilisateur",
            "Titre",
            "Localisation",
            "Periode",
            "Total CO2 kg",
            "Electricite kg",
            "Transport kg",
            "Carburant kg",
            "Groupe kg",
            "Poste dominant",
            "Score",
          ]
        : [
            "Date",
            "Titre",
            "Localisation",
            "Periode",
            "Total CO2 kg",
            "Electricite kg",
            "Transport kg",
            "Carburant kg",
            "Groupe kg",
            "Poste dominant",
            "Score",
          ];

    const rows = [
      headers,
      ...data.map((item) => {
        const base = [
          formatDate(item.date, "long"),
          item.title,
          item.location,
          item.period,
          fmt(item.totalCO2),
          fmt(item.electricity),
          fmt(item.transport),
          fmt(item.fuel),
          fmt(item.generator),
          item.mainSource,
          item.score,
        ];

        if (user?.role === "admin") {
          return [base[0], item.userEmail || "—", ...base.slice(1)];
        }

        return base;
      }),
    ];

    const csv = rows.map((row) => row.join(";")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download =
      user?.role === "admin"
        ? "rapport_carbonzero_admin.csv"
        : "rapport_carbonzero_personnel.csv";

    link.click();

    URL.revokeObjectURL(url);

    setTimeout(() => setExporting(false), 1500);
  };

  const handlePrint = () => {
    window.print();
  };

  const VIEWS = [
    { id: "overview", label: "Vue globale" },
    { id: "timeline", label: "Évolution" },
    { id: "breakdown", label: "Par source" },
    { id: "table", label: "Tableau" },
  ];

  const PERIODS = [
    { id: "3m", label: "3 mois" },
    { id: "6m", label: "6 mois" },
    { id: "12m", label: "12 mois" },
    { id: "all", label: "Tout" },
  ];

  return (
    <div style={styles.page}>
      <header style={styles.header}>
        <div>
          <span style={styles.eyebrow}>CarbonZero reports</span>

          <h1 style={styles.title}>Rapports carbone</h1>

          <p style={styles.subtitle}>
            Visualisez, analysez et exportez les résultats carbone enregistrés
            dans l’application CarbonZero.
          </p>

          {user?.role === "admin" ? (
            <p style={styles.adminInfo}>
              Mode administrateur : tous les rapports sont visibles.
            </p>
          ) : (
            <p style={styles.userInfo}>
              Mode utilisateur : seuls vos rapports personnels sont visibles.
            </p>
          )}

          {loading && (
            <p style={styles.infoText}>Chargement des rapports MongoDB...</p>
          )}

          {backendError && <p style={styles.warningText}>{backendError}</p>}
        </div>

        <div style={styles.headerActions}>
          <button style={styles.btnGhost} onClick={() => navigate("/dashboard")}>
            ← Dashboard
          </button>

          <button style={styles.btnGhost} onClick={handlePrint}>
            🖨 Imprimer
          </button>

          <button
            style={{
              ...styles.btnPrimary,
              opacity: exporting ? 0.7 : 1,
            }}
            onClick={handleExportCSV}
          >
            {exporting ? "✓ Exporté" : "⬇ Exporter CSV"}
          </button>
        </div>
      </header>

      <section style={styles.reportIdentity}>
        <div>
          <h2 style={styles.reportTitle}>CarbonZero Environmental Report</h2>

          <p style={styles.reportText}>
            Rapport généré le {formatDate(new Date().toISOString(), "long")} —
            période analysée :{" "}
            <strong>
              {period === "all"
                ? "toutes les données"
                : period === "3m"
                ? "3 derniers mois"
                : period === "6m"
                ? "6 derniers mois"
                : "12 derniers mois"}
            </strong>
            .
          </p>

          <p style={styles.reportText}>
            Compte :{" "}
            <strong>
              {user?.role === "admin"
                ? "Administrateur"
                : user?.email || "Utilisateur"}
            </strong>
          </p>
        </div>

        <div style={styles.reportBadge}>
          Score moyen : <strong>{averageScore.label}</strong>
        </div>
      </section>

      <section style={styles.toolbar}>
        <div style={styles.tabGroup}>
          {PERIODS.map((item) => (
            <button
              key={item.id}
              style={{
                ...styles.tab,
                ...(period === item.id ? styles.tabActive : {}),
              }}
              onClick={() => setPeriod(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div style={styles.tabGroup}>
          {VIEWS.map((item) => (
            <button
              key={item.id}
              style={{
                ...styles.tab,
                ...(view === item.id ? styles.tabActive : {}),
              }}
              onClick={() => setView(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </section>

      {data.length === 0 ? (
        <section style={styles.emptyState}>
          <div style={styles.emptyIcon}>📄</div>

          <h2>Aucun rapport disponible</h2>

          <p>
            Aucun calcul carbone n’a encore été enregistré pour ce compte. Faites
            d’abord un nouveau calcul pour générer un rapport CarbonZero.
          </p>

          <button
            style={styles.btnPrimary}
            onClick={() => navigate("/new-calculation")}
          >
            Faire un calcul
          </button>
        </section>
      ) : (
        <>
          <section style={styles.kpiGrid}>
            <KpiCard
              label="Total CO₂"
              value={`${fmt(totalCO2)} kg`}
              sub={`${data.length} calcul(s) analysé(s)`}
              accent="#22c55e"
            />

            <KpiCard
              label="Moyenne"
              value={`${fmt(averageCO2)} kg`}
              sub="CO₂ par calcul"
              accent="#38bdf8"
            />

            <KpiCard
              label="Meilleur résultat"
              value={`${fmt(bestCO2)} kg`}
              sub="Émission la plus faible"
              accent="#16a34a"
            />

            <KpiCard
              label="Résultat le plus élevé"
              value={`${fmt(worstCO2)} kg`}
              sub="Émission maximale"
              accent="#f59e0b"
            />

            <KpiCard
              label="Tendance"
              value={`${trend >= 0 ? "+" : ""}${fmt(trend, 1)}%`}
              sub={trend < 0 ? "en baisse" : "à surveiller"}
              accent={trend < 0 ? "#22c55e" : "#f59e0b"}
            />

            <KpiCard
              label="Score moyen"
              value={averageScore.label}
              sub={`${fmt(averageCO2)} kg en moyenne`}
              accent={averageScore.color}
              badgeBg={averageScore.bg}
              badgeColor={averageScore.color}
            />
          </section>

          <section style={styles.analysisCard}>
            <div>
              <span style={styles.analysisLabel}>Analyse automatique</span>

              <h2>{reportAnalysis.title}</h2>

              <p>{reportAnalysis.text}</p>
            </div>

            <div style={styles.dominantBox}>
              <span>Poste dominant</span>
              <strong style={{ color: dominantSource.color }}>
                {dominantSource.icon} {dominantSource.name}
              </strong>
              <small>{fmt(dominantSource.value)} kg CO₂</small>
            </div>
          </section>

          {view === "overview" && (
            <section style={styles.grid2}>
              <Panel title="Émissions dans le temps">
                <div style={styles.chartBox}>
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={timelineData}>
                      <defs>
                        <linearGradient
                          id="carbonzeroArea"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="5%"
                            stopColor="#22c55e"
                            stopOpacity={0.3}
                          />
                          <stop
                            offset="95%"
                            stopColor="#22c55e"
                            stopOpacity={0}
                          />
                        </linearGradient>
                      </defs>

                      <CartesianGrid
                        stroke="rgba(255,255,255,0.05)"
                        strokeDasharray="3 3"
                      />

                      <XAxis
                        dataKey="name"
                        tick={{ fontSize: 11, fill: "#9ca3af" }}
                        axisLine={false}
                        tickLine={false}
                      />

                      <YAxis
                        tick={{ fontSize: 11, fill: "#9ca3af" }}
                        axisLine={false}
                        tickLine={false}
                        width={40}
                      />

                      <Tooltip content={<CustomTooltip />} />

                      <Area
                        type="monotone"
                        dataKey="co2"
                        name="Total CO₂"
                        stroke="#22c55e"
                        fill="url(#carbonzeroArea)"
                        strokeWidth={3}
                        dot={{ fill: "#22c55e", r: 4 }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </Panel>

              <Panel title="Répartition par source">
                <div style={styles.sourceList}>
                  {sourceData.map((source) => {
                    const percent = Math.round(
                      (source.value / sourceTotal) * 100
                    );

                    return (
                      <SourceProgress
                        key={source.name}
                        source={source}
                        percent={percent}
                      />
                    );
                  })}
                </div>
              </Panel>
            </section>
          )}

          {view === "timeline" && (
            <Panel title="Évolution détaillée par source">
              <div style={styles.largeChartBox}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={timelineData}>
                    <CartesianGrid
                      stroke="rgba(255,255,255,0.05)"
                      strokeDasharray="3 3"
                    />

                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 11, fill: "#9ca3af" }}
                      axisLine={false}
                      tickLine={false}
                    />

                    <YAxis
                      tick={{ fontSize: 11, fill: "#9ca3af" }}
                      axisLine={false}
                      tickLine={false}
                      width={40}
                    />

                    <Tooltip content={<CustomTooltip />} />

                    <Line
                      type="monotone"
                      dataKey="co2"
                      name="Total CO₂"
                      stroke="#ffffff"
                      strokeWidth={3}
                      dot={{ r: 4 }}
                    />

                    <Line
                      type="monotone"
                      dataKey="elec"
                      name="Électricité"
                      stroke={COLORS.electricity}
                      strokeWidth={2}
                      strokeDasharray="4 3"
                      dot={{ r: 3 }}
                    />

                    <Line
                      type="monotone"
                      dataKey="tr"
                      name="Transport"
                      stroke={COLORS.transport}
                      strokeWidth={2}
                      strokeDasharray="4 3"
                      dot={{ r: 3 }}
                    />

                    <Line
                      type="monotone"
                      dataKey="fuel"
                      name="Carburant"
                      stroke={COLORS.fuel}
                      strokeWidth={2}
                      strokeDasharray="4 3"
                      dot={{ r: 3 }}
                    />

                    <Line
                      type="monotone"
                      dataKey="generator"
                      name="Groupe"
                      stroke={COLORS.generator}
                      strokeWidth={2}
                      strokeDasharray="4 3"
                      dot={{ r: 3 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Panel>
          )}

          {view === "breakdown" && (
            <section style={styles.grid2}>
              <Panel title="Comparaison par source">
                <div style={styles.largeChartBox}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={timelineData} barSize={16}>
                      <CartesianGrid
                        stroke="rgba(255,255,255,0.05)"
                        strokeDasharray="3 3"
                      />

                      <XAxis
                        dataKey="name"
                        tick={{ fontSize: 10, fill: "#9ca3af" }}
                        axisLine={false}
                        tickLine={false}
                      />

                      <YAxis
                        tick={{ fontSize: 10, fill: "#9ca3af" }}
                        axisLine={false}
                        tickLine={false}
                        width={35}
                      />

                      <Tooltip content={<CustomTooltip />} />

                      <Bar
                        dataKey="elec"
                        name="Électricité"
                        fill={COLORS.electricity}
                        radius={[5, 5, 0, 0]}
                      />

                      <Bar
                        dataKey="tr"
                        name="Transport"
                        fill={COLORS.transport}
                        radius={[5, 5, 0, 0]}
                      />

                      <Bar
                        dataKey="fuel"
                        name="Carburant"
                        fill={COLORS.fuel}
                        radius={[5, 5, 0, 0]}
                      />

                      <Bar
                        dataKey="generator"
                        name="Groupe"
                        fill={COLORS.generator}
                        radius={[5, 5, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Panel>

              <div style={styles.sourceCards}>
                {sourceData.map((source) => {
                  const percent = Math.round(
                    (source.value / sourceTotal) * 100
                  );

                  return (
                    <div key={source.name} style={styles.sourceCard}>
                      <div
                        style={{
                          ...styles.sourceIcon,
                          background: `${source.color}22`,
                        }}
                      >
                        {source.icon}
                      </div>

                      <div style={{ flex: 1 }}>
                        <div style={styles.sourceCardTop}>
                          <span>{source.name}</span>
                          <strong>{fmt(source.value)} kg</strong>
                        </div>

                        <div style={styles.track}>
                          <div
                            style={{
                              ...styles.fill,
                              width: `${percent}%`,
                              background: source.color,
                            }}
                          />
                        </div>

                        <small>{percent}% du total</small>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {view === "table" && (
            <Panel title={`Données du rapport — ${data.length} enregistrement(s)`}>
              <div style={styles.tableWrapper}>
                <table style={styles.table}>
                  <thead>
                    <tr style={styles.tableHeadRow}>
                      {[
                        "#",
                        "Date",
                        ...(user?.role === "admin" ? ["Utilisateur"] : []),
                        "Titre",
                        "Total CO₂",
                        "Électricité",
                        "Transport",
                        "Carburant",
                        "Groupe",
                        "Score",
                      ].map((head) => (
                        <th key={head} style={styles.th}>
                          {head}
                        </th>
                      ))}
                    </tr>
                  </thead>

                  <tbody>
                    {data.map((item, index) => {
                      const score = scoreFor(item.totalCO2);

                      return (
                        <tr key={item.id} style={styles.tr}>
                          <td style={styles.td}>{index + 1}</td>
                          <td style={styles.td}>{formatDate(item.date)}</td>

                          {user?.role === "admin" && (
                            <td style={styles.td}>{item.userEmail || "—"}</td>
                          )}

                          <td style={styles.td}>{item.title}</td>

                          <td style={styles.tdStrong}>
                            {fmt(item.totalCO2)} kg
                          </td>

                          <td style={{ ...styles.td, color: COLORS.electricity }}>
                            {fmt(item.electricity)} kg
                          </td>

                          <td style={{ ...styles.td, color: COLORS.transport }}>
                            {fmt(item.transport)} kg
                          </td>

                          <td style={{ ...styles.td, color: COLORS.fuel }}>
                            {fmt(item.fuel)} kg
                          </td>

                          <td style={{ ...styles.td, color: COLORS.generator }}>
                            {fmt(item.generator)} kg
                          </td>

                          <td style={styles.td}>
                            <span
                              style={{
                                ...styles.scoreBadge,
                                background: score.bg,
                                color: score.color,
                              }}
                            >
                              {score.label}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Panel>
          )}
        </>
      )}

      <footer style={styles.footer}>
        <button style={styles.footerLink} onClick={() => navigate("/dashboard")}>
          ← Dashboard
        </button>

        <button
          style={styles.footerLink}
          onClick={() => navigate("/recommendations")}
        >
          Recommandations →
        </button>
      </footer>
    </div>
  );
}

function KpiCard({ label, value, sub, accent, badgeBg, badgeColor }) {
  return (
    <div style={styles.kpiCard}>
      <span style={styles.kpiLabel}>{label}</span>

      <strong
        style={{
          ...styles.kpiValue,
          color: badgeColor || accent,
          background: badgeBg || "transparent",
          padding: badgeBg ? "3px 12px" : 0,
          borderRadius: badgeBg ? "999px" : 0,
        }}
      >
        {value}
      </strong>

      <small style={styles.kpiSub}>{sub}</small>
    </div>
  );
}

function Panel({ title, children }) {
  return (
    <section style={styles.panel}>
      <h2 style={styles.panelTitle}>{title}</h2>
      {children}
    </section>
  );
}

function SourceProgress({ source, percent }) {
  return (
    <div>
      <div style={styles.sourceLine}>
        <span>
          {source.icon} {source.name}
        </span>

        <strong>
          {fmt(source.value)} kg{" "}
          <small style={{ color: "#6b7280" }}>({percent}%)</small>
        </strong>
      </div>

      <div style={styles.track}>
        <div
          style={{
            ...styles.fill,
            width: `${percent}%`,
            background: source.color,
          }}
        />
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    padding: "34px",
    background: "#07130f",
    color: "white",
    display: "flex",
    flexDirection: "column",
    gap: 18,
    fontFamily: "Arial, sans-serif",
  },

  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 16,
    flexWrap: "wrap",
  },

  eyebrow: {
    display: "block",
    fontSize: 12,
    letterSpacing: "1.5px",
    textTransform: "uppercase",
    color: "#22c55e",
    fontWeight: "800",
    marginBottom: 6,
  },

  title: {
    fontSize: 34,
    margin: "0 0 8px",
    fontWeight: "800",
  },

  subtitle: {
    color: "#9ca3af",
    fontSize: 14,
    lineHeight: 1.7,
    maxWidth: 700,
    margin: 0,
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

  reportIdentity: {
    background:
      "linear-gradient(135deg, rgba(34,197,94,0.18), rgba(6,78,59,0.55))",
    border: "1px solid rgba(34,197,94,0.22)",
    borderRadius: 24,
    padding: 24,
    display: "flex",
    justifyContent: "space-between",
    gap: 18,
    flexWrap: "wrap",
  },

  reportTitle: {
    margin: "0 0 8px",
    fontSize: 22,
  },

  reportText: {
    margin: "5px 0 0",
    color: "#d1d5db",
    lineHeight: 1.7,
  },

  reportBadge: {
    background: "#dcfce7",
    color: "#14532d",
    borderRadius: 18,
    padding: "13px 18px",
    fontWeight: "800",
    height: "fit-content",
  },

  toolbar: {
    display: "flex",
    justifyContent: "space-between",
    gap: 12,
    flexWrap: "wrap",
  },

  tabGroup: {
    display: "flex",
    gap: 5,
    background: "#10251b",
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: 14,
    padding: 5,
    flexWrap: "wrap",
  },

  tab: {
    padding: "8px 15px",
    borderRadius: 10,
    border: "none",
    background: "transparent",
    color: "#9ca3af",
    cursor: "pointer",
    fontSize: 13,
    fontWeight: "700",
  },

  tabActive: {
    background: "rgba(34,197,94,0.16)",
    color: "#22c55e",
  },

  emptyState: {
    background: "#10251b",
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: 24,
    padding: 50,
    textAlign: "center",
  },

  emptyIcon: {
    fontSize: 45,
    marginBottom: 12,
  },

  kpiGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
    gap: 14,
  },

  kpiCard: {
    background: "#10251b",
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: 18,
    padding: 18,
  },

  kpiLabel: {
    display: "block",
    fontSize: 12,
    color: "#9ca3af",
    marginBottom: 8,
  },

  kpiValue: {
    display: "inline-block",
    fontSize: 22,
    fontWeight: "800",
  },

  kpiSub: {
    display: "block",
    color: "#6b7280",
    fontSize: 12,
    marginTop: 6,
  },

  analysisCard: {
    background: "#10251b",
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: 24,
    padding: 24,
    display: "flex",
    justifyContent: "space-between",
    gap: 18,
    flexWrap: "wrap",
  },

  analysisLabel: {
    color: "#22c55e",
    fontWeight: "800",
    fontSize: 12,
    letterSpacing: "1px",
    textTransform: "uppercase",
  },

  dominantBox: {
    minWidth: 220,
    padding: 18,
    borderRadius: 18,
    background: "rgba(255,255,255,0.05)",
    display: "flex",
    flexDirection: "column",
    gap: 6,
  },

  grid2: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
    gap: 16,
  },

  panel: {
    background: "#10251b",
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: 22,
    padding: 22,
  },

  panelTitle: {
    margin: 0,
    fontSize: 17,
    fontWeight: "800",
  },

  chartBox: {
    height: 240,
    marginTop: 16,
  },

  largeChartBox: {
    height: 320,
    marginTop: 16,
  },

  sourceList: {
    marginTop: 18,
    display: "flex",
    flexDirection: "column",
    gap: 18,
  },

  sourceLine: {
    display: "flex",
    justifyContent: "space-between",
    marginBottom: 8,
    fontSize: 14,
    color: "#d1d5db",
  },

  track: {
    height: 8,
    background: "rgba(255,255,255,0.08)",
    borderRadius: 999,
    overflow: "hidden",
  },

  fill: {
    height: "100%",
    borderRadius: 999,
    transition: "width 0.6s ease",
  },

  sourceCards: {
    display: "flex",
    flexDirection: "column",
    gap: 14,
  },

  sourceCard: {
    background: "#10251b",
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: 20,
    padding: 18,
    display: "flex",
    alignItems: "center",
    gap: 16,
  },

  sourceIcon: {
    width: 48,
    height: 48,
    borderRadius: 15,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 22,
    flexShrink: 0,
  },

  sourceCardTop: {
    display: "flex",
    justifyContent: "space-between",
    marginBottom: 8,
    color: "#d1d5db",
  },

  tableWrapper: {
    overflowX: "auto",
    marginTop: 16,
  },

  table: {
    width: "100%",
    borderCollapse: "collapse",
    fontSize: 13,
  },

  tableHeadRow: {
    borderBottom: "1px solid rgba(255,255,255,0.12)",
  },

  th: {
    padding: "10px 12px",
    textAlign: "left",
    color: "#9ca3af",
    fontWeight: "800",
    fontSize: 11,
    textTransform: "uppercase",
    letterSpacing: "0.8px",
  },

  tr: {
    borderBottom: "1px solid rgba(255,255,255,0.06)",
  },

  td: {
    padding: "12px",
    color: "#d1d5db",
  },

  tdStrong: {
    padding: "12px",
    color: "white",
    fontWeight: "800",
  },

  scoreBadge: {
    padding: "4px 10px",
    borderRadius: 999,
    fontSize: 12,
    fontWeight: "800",
  },

  footer: {
    display: "flex",
    justifyContent: "space-between",
    gap: 12,
    flexWrap: "wrap",
    paddingTop: 18,
    borderTop: "1px solid rgba(255,255,255,0.08)",
  },

  footerLink: {
    background: "transparent",
    border: "none",
    color: "#22c55e",
    fontSize: 14,
    fontWeight: "800",
    cursor: "pointer",
  },

  tooltip: {
    background: "#0a1f15",
    border: "1px solid rgba(255,255,255,0.12)",
    borderRadius: 12,
    padding: "10px 14px",
    fontSize: 12,
    color: "white",
  },
};

export default Reports;