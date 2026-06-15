import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";

const NAV = [
  { icon: "📊", label: "Dashboard", path: "/dashboard", section: "Principal" },
  { icon: "🧮", label: "Nouveau calcul", path: "/new-calculation" },
  { icon: "📂", label: "Historique", path: "/history" },
  { icon: "📄", label: "Rapports", path: "/reports", section: "Analyse" },
  { icon: "🌱", label: "Recommandations", path: "/recommendations" },
  { icon: "🔔", label: "Délestage", path: "/delestage", section: "Énergie" },
  { icon: "🤖", label: "Guide IA", path: "/assistant", section: "Support" },
  { icon: "👤", label: "Profil", path: "/profile", section: "Compte" },
  { icon: "⚙️", label: "Administration", path: "/administration" },
];

const COLORS = {
  electricity: "#22c55e",
  transport: "#38bdf8",
  fuel: "#f59e0b",
  generator: "#ef4444",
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

function Avatar({ name, size = 36 }) {
  const letter = name ? name.charAt(0).toUpperCase() : "U";

  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: "50%",
        background: "rgba(34,197,94,0.16)",
        color: "#22c55e",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: size * 0.4,
        fontWeight: "800",
        flexShrink: 0,
      }}
    >
      {letter}
    </div>
  );
}

function KpiCard({ icon, label, value, sub, accent }) {
  const accents = {
    green: { bg: "rgba(34,197,94,0.14)", color: "#22c55e" },
    blue: { bg: "rgba(56,189,248,0.14)", color: "#38bdf8" },
    amber: { bg: "rgba(245,158,11,0.14)", color: "#f59e0b" },
    red: { bg: "rgba(239,68,68,0.14)", color: "#ef4444" },
  };

  const a = accents[accent] || accents.green;

  return (
    <div style={s.kpiCard}>
      <div style={{ ...s.kpiIcon, background: a.bg, color: a.color }}>
        {icon}
      </div>

      <div>
        <div style={s.kpiLabel}>{label}</div>
        <div style={s.kpiValue}>{value}</div>
        <div style={s.kpiSub}>{sub}</div>
      </div>
    </div>
  );
}

function Panel({ children, style }) {
  return <div style={{ ...s.panel, ...style }}>{children}</div>;
}

function PanelHead({ title, sub, action, onAction }) {
  return (
    <div style={s.panelHead}>
      <div>
        <div style={s.panelTitle}>{title}</div>
        {sub && <div style={s.panelSub}>{sub}</div>}
      </div>

      {action && (
        <button style={s.panelBtn} onClick={onAction}>
          {action}
        </button>
      )}
    </div>
  );
}

function EmptyChart({ message, small }) {
  return (
    <div
      style={{
        padding: small ? "18px 0" : "38px 0",
        textAlign: "center",
        color: "#6b7280",
        fontSize: 13,
      }}
    >
      <div style={{ fontSize: 26, marginBottom: 8 }}>📭</div>
      {message}
    </div>
  );
}

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;

  return (
    <div style={s.tooltip}>
      <strong>{label}</strong>
      <br />
      {Number(payload[0].value || 0).toFixed(2)} kg CO₂
    </div>
  );
}

function Dashboard() {
  const navigate = useNavigate();

  const user = readJSON("user", null);
  const outageReports = readJSON("outageReports", []);

  const [sideOpen, setSideOpen] = useState(true);
  const [stats, setStats] = useState(null);
  const [loadingStats, setLoadingStats] = useState(true);
  const [backendError, setBackendError] = useState("");
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [notificationList, setNotificationList] = useState(() =>
    readJSON("carbonNotifications", [])
  );

  const notifications = notificationList;

  const unreadNotifications = notifications.filter(
    (item) => item.read === false
  );

  const outageStats = {
    total: outageReports.length,
    ongoing: outageReports.filter((item) => item.status === "Coupure en cours")
      .length,
    restored: outageReports.filter((item) => item.status === "Courant revenu")
      .length,
    last: outageReports[0] || null,
  };

  useEffect(() => {
    const fetchStats = async () => {
      try {
        setLoadingStats(true);
        setBackendError("");

        const response = await fetch(
          `${API_URL}/api/emissions/stats?${getUserQuery()}`
        );

        if (!response.ok) {
          throw new Error("Impossible de charger les statistiques MongoDB.");
        }

        const data = await response.json();
        setStats(data);
      } catch (error) {
        console.error(error);
        setBackendError(
          "Le Dashboard utilise les données locales car le backend est indisponible."
        );
      } finally {
        setLoadingStats(false);
      }
    };

    fetchStats();
  }, []);

  const emissions = useMemo(() => {
    if (stats?.emissions && Array.isArray(stats.emissions)) {
      return stats.emissions.map((item, index) => ({
        id: item._id || item.id || index,
        title: item.title || `Calcul ${index + 1}`,
        date: item.createdAt || item.date,
        period: item.period || "Mensuel",
        location: item.location || "Cameroun",
        totalCO2: Number(item.totalCO2 || 0),
        electricityCO2: Number(item.electricityCO2 || 0),
        transportCO2: Number(item.transportCO2 || 0),
        fuelCO2: Number(item.fuelCO2 || 0),
        generatorCO2: Number(item.generatorCO2 || 0),
        mainSource: item.mainCategory || item.mainSource || "Non défini",
        impactLabel: item.impactLabel || "Non défini",
        score: item.score || "—",
      }));
    }

    const history = readJSON("carbonHistory", []);

    if (!Array.isArray(history)) return [];

    return history.map((item, index) => ({
      id: item.id || index,
      title: item.title || `Calcul ${index + 1}`,
      date: item.date,
      period: item.period || "Mensuel",
      location: item.location || "Cameroun",
      totalCO2: Number(item.totalCO2 || 0),
      electricityCO2: Number(item.emissions?.electricityCO2 || 0),
      transportCO2: Number(item.emissions?.transportCO2 || 0),
      fuelCO2: Number(item.emissions?.fuelCO2 || 0),
      generatorCO2: Number(item.emissions?.generatorCO2 || 0),
      mainSource: item.mainSource || "Aucun",
      impactLabel: item.impactLabel || "Non défini",
      score: item.score || "—",
    }));
  }, [stats]);

  const totalCO2 =
    stats?.totalCO2 !== undefined
      ? Number(stats.totalCO2 || 0)
      : emissions.reduce((sum, item) => sum + item.totalCO2, 0);

  const totalElec = emissions.reduce(
    (sum, item) => sum + item.electricityCO2,
    0
  );

  const totalTransport = emissions.reduce(
    (sum, item) => sum + item.transportCO2,
    0
  );

  const totalFuel = emissions.reduce((sum, item) => sum + item.fuelCO2, 0);

  const totalGenerator = emissions.reduce(
    (sum, item) => sum + item.generatorCO2,
    0
  );

  const avgCO2 =
    stats?.averageCO2 !== undefined
      ? Number(stats.averageCO2 || 0)
      : emissions.length
      ? totalCO2 / emissions.length
      : 0;

  const lastEmission = stats?.lastEmission
    ? {
        id: stats.lastEmission._id,
        title: stats.lastEmission.title || "Dernier calcul",
        totalCO2: Number(stats.lastEmission.totalCO2 || 0),
        date: stats.lastEmission.createdAt,
      }
    : emissions.length
    ? emissions[0]
    : null;

  const dominant = useMemo(() => {
    const sources = [
      { name: "Électricité", value: totalElec, color: COLORS.electricity },
      { name: "Transport", value: totalTransport, color: COLORS.transport },
      { name: "Carburant", value: totalFuel, color: COLORS.fuel },
      {
        name: "Groupe électrogène",
        value: totalGenerator,
        color: COLORS.generator,
      },
    ];

    return sources.sort((a, b) => b.value - a.value)[0];
  }, [totalElec, totalTransport, totalFuel, totalGenerator]);

  const barData = emissions
    .slice()
    .reverse()
    .map((item, index) => ({
      name: `C${index + 1}`,
      co2: item.totalCO2,
    }));

  const pieData = [
    { name: "Électricité", value: totalElec, color: COLORS.electricity },
    { name: "Transport", value: totalTransport, color: COLORS.transport },
    { name: "Carburant", value: totalFuel, color: COLORS.fuel },
    { name: "Groupe", value: totalGenerator, color: COLORS.generator },
  ];

  const scoreFor = (kg) => {
    if (kg <= 50) return { label: "A", bg: "#dcfce7", color: "#14532d" };
    if (kg <= 150) return { label: "B", bg: "#fef9c3", color: "#713f12" };
    if (kg <= 300) return { label: "C", bg: "#ffedd5", color: "#7c2d12" };
    return { label: "D", bg: "#fee2e2", color: "#7f1d1d" };
  };

  const globalScore = emissions.length ? scoreFor(avgCO2) : null;

  const markNotificationsAsRead = () => {
    const updated = notifications.map((item) => ({
      ...item,
      read: true,
    }));

    setNotificationList(updated);
    localStorage.setItem("carbonNotifications", JSON.stringify(updated));
  };

  const openNotifications = () => {
    setNotificationOpen((value) => !value);

    if (unreadNotifications.length > 0) {
      const updated = notifications.map((item) => ({
        ...item,
        read: true,
      }));

      setNotificationList(updated);
      localStorage.setItem("carbonNotifications", JSON.stringify(updated));
    }
  };

  const clearNotifications = () => {
    const confirmClear = window.confirm(
      "Voulez-vous supprimer toutes les notifications ?"
    );

    if (!confirmClear) return;

    setNotificationList([]);
    localStorage.removeItem("carbonNotifications");
    setNotificationOpen(false);
  };

  const deleteOneNotification = (id) => {
    const updated = notifications.filter((item) => item.id !== id);

    setNotificationList(updated);

    if (updated.length === 0) {
      localStorage.removeItem("carbonNotifications");
    } else {
      localStorage.setItem("carbonNotifications", JSON.stringify(updated));
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    localStorage.removeItem("carbonHistory");
    localStorage.removeItem("lastCarbonResult");
    localStorage.removeItem("carbonProfile");
    localStorage.removeItem("czDone");
    localStorage.removeItem("lastGeneratorResult");
    localStorage.removeItem("generatorHistory");

    navigate("/");
  };

  const formatDate = (dateValue) => {
    if (!dateValue) return "—";

    try {
      return new Date(dateValue).toLocaleDateString("fr-FR", {
        day: "2-digit",
        month: "short",
      });
    } catch {
      return "—";
    }
  };

  return (
    <div style={s.root}>
      <aside
        style={{
          ...s.sidebar,
          width: sideOpen ? 270 : 78,
          minWidth: sideOpen ? 270 : 78,
        }}
      >
        <div style={s.logoRow}>
          <div style={s.logoIcon}>C</div>

          {sideOpen && (
            <div style={s.logoText}>
              <span style={s.logoName}>
                Carbon<span style={{ color: "#22c55e" }}>ZERO</span>
              </span>
              <span style={s.logoSub}>Low carbon assessment</span>
            </div>
          )}

          <button
            style={s.collapseBtn}
            onClick={() => setSideOpen((value) => !value)}
          >
            {sideOpen ? "‹" : "›"}
          </button>
        </div>

        {sideOpen && (
          <button
            style={s.sideCtaBtn}
            onClick={() => navigate("/new-calculation")}
          >
            + Nouveau calcul
          </button>
        )}

        <nav style={s.nav}>
          {NAV.filter((item) => {
            if (item.path === "/administration") {
              return user?.role === "admin";
            }

            return true;
          }).map((item) => (
            <div key={item.path}>
              {item.section && sideOpen && (
                <div style={s.navSection}>{item.section}</div>
              )}

              <button
                style={{
                  ...s.navBtn,
                  ...(window.location.pathname === item.path
                    ? s.navBtnActive
                    : {}),
                  justifyContent: sideOpen ? "flex-start" : "center",
                  padding: sideOpen ? "12px 14px" : "12px 0",
                }}
                onClick={() => navigate(item.path)}
              >
                <span style={{ fontSize: 18 }}>{item.icon}</span>
                {sideOpen && <span style={s.navText}>{item.label}</span>}
              </button>
            </div>
          ))}
        </nav>

        <div style={s.sideBottom}>
          {sideOpen && (
            <div style={s.userChip}>
              <Avatar name={user?.fullName} size={38} />

              <div style={{ overflow: "hidden" }}>
                <div style={s.userName}>{user?.fullName || "Utilisateur"}</div>
                <div style={s.userEmail}>
                  {user?.email || "Compte CarbonZERO"}
                </div>
              </div>
            </div>
          )}

          <button style={s.sideLink} onClick={() => navigate("/")}>
            🏠{sideOpen && " Accueil"}
          </button>

          <button style={{ ...s.sideLink, color: "#f87171" }} onClick={logout}>
            🚪{sideOpen && " Déconnexion"}
          </button>
        </div>
      </aside>

      <main style={s.main}>
        <header style={s.topbar}>
          <div style={s.searchBox}>
            <span style={{ color: "#6b7280" }}>🔎</span>
            <input
              style={s.searchInput}
              placeholder="Rechercher un calcul ou un rapport..."
            />
          </div>

          <div style={s.topActions}>
            <button style={s.topBtn} onClick={() => navigate("/reports")}>
              Exporter rapport
            </button>

            <div style={s.notificationWrap}>
              <button
                style={s.notificationIcon}
                onClick={openNotifications}
                title="Notifications"
              >
                🔔

                {unreadNotifications.length > 0 && (
                  <span style={s.notificationBubble}>
                    {unreadNotifications.length}
                  </span>
                )}
              </button>

              {notificationOpen && (
                <div style={s.notificationDropdown}>
                  <div style={s.notificationDropdownHead}>
                    <strong>Notifications</strong>

                    <button
                      style={s.notificationCloseBtn}
                      onClick={() => setNotificationOpen(false)}
                    >
                      ✕
                    </button>
                  </div>

                  {notifications.length === 0 ? (
                    <div style={s.notificationEmpty}>
                      Aucune notification pour le moment.
                    </div>
                  ) : (
                    <>
                      <div style={s.notificationDropdownList}>
                        {notifications.slice(0, 6).map((notification) => (
                          <div
                            key={notification.id}
                            style={{
                              ...s.notificationDropdownCard,
                              background: notification.read
                                ? "rgba(255,255,255,0.04)"
                                : "rgba(239,68,68,0.13)",
                              border: notification.read
                                ? "1px solid rgba(255,255,255,0.07)"
                                : "1px solid rgba(239,68,68,0.35)",
                            }}
                          >
                            <div style={s.notificationCardTop}>
                              <strong
                                style={{
                                  color: notification.read
                                    ? "#d1d5db"
                                    : "#fca5a5",
                                }}
                              >
                                {notification.title}
                              </strong>

                              <button
                                style={s.notificationDeleteBtn}
                                onClick={() =>
                                  deleteOneNotification(notification.id)
                                }
                              >
                                ×
                              </button>
                            </div>

                            <p style={s.notificationText}>
                              {notification.message}
                            </p>

                            <small style={s.notificationDate}>
                              {notification.createdAt
                                ? new Date(
                                    notification.createdAt
                                  ).toLocaleString("fr-FR")
                                : "Date inconnue"}
                            </small>
                          </div>
                        ))}
                      </div>

                      <div style={s.notificationDropdownActions}>
                        <button
                          style={s.notificationActionBtn}
                          onClick={markNotificationsAsRead}
                        >
                          Marquer comme lu
                        </button>

                        <button
                          style={s.notificationDangerBtn}
                          onClick={clearNotifications}
                        >
                          Tout supprimer
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>

            <div style={s.topUser}>
              <Avatar name={user?.fullName} size={32} />

              <div>
                <div style={s.userName}>{user?.fullName || "Utilisateur"}</div>
                <div style={s.online}>● Connecté</div>
              </div>
            </div>
          </div>
        </header>

        <section style={s.titleRow}>
          <div>
            <span style={s.eyebrow}>Tableau de bord environnemental</span>

            <h1 style={s.h1}>Suivi des émissions carbone</h1>

            <p style={s.subtitle}>
              Analyse des émissions liées à l’électricité, au transport, au
              carburant, au groupe électrogène et aux délestages.
            </p>

            {loadingStats && (
              <p style={{ color: "#38bdf8", fontSize: 13, marginTop: 6 }}>
                Chargement des données MongoDB...
              </p>
            )}

            {backendError && (
              <p style={{ color: "#f59e0b", fontSize: 13, marginTop: 6 }}>
                {backendError}
              </p>
            )}
          </div>

          <button
            style={s.mainCtaBtn}
            onClick={() => navigate("/new-calculation")}
          >
            + Nouveau calcul CO₂
          </button>
        </section>

        <section style={s.kpiGrid}>
          <KpiCard
            icon="🌍"
            label="Total CO₂"
            value={`${totalCO2.toFixed(2)} kg`}
            sub="Émissions cumulées"
            accent="green"
          />

          <KpiCard
            icon="📌"
            label="Calculs effectués"
            value={emissions.length}
            sub="Enregistrements"
            accent="blue"
          />

          <KpiCard
            icon="📈"
            label="Moyenne CO₂"
            value={`${avgCO2.toFixed(2)} kg`}
            sub="Par calcul"
            accent="amber"
          />

          <KpiCard
            icon="🧾"
            label="Dernier calcul"
            value={
              lastEmission ? `${lastEmission.totalCO2.toFixed(2)} kg` : "— kg"
            }
            sub={lastEmission ? lastEmission.title : "Aucune donnée"}
            accent="green"
          />

          <KpiCard
            icon="🔔"
            label="Délestages"
            value={outageStats.ongoing}
            sub={
              outageStats.total > 0
                ? `${outageStats.total} signalement(s)`
                : "aucun signalement"
            }
            accent="red"
          />

          <KpiCard
            icon="🚨"
            label="Notifications"
            value={unreadNotifications.length}
            sub={
              unreadNotifications.length > 0
                ? "nouvelle(s) alerte(s)"
                : "aucune nouvelle alerte"
            }
            accent="red"
          />
        </section>

        <section style={s.gridMain}>
          <Panel style={{ minHeight: 360 }}>
            <PanelHead
              title="Évolution des émissions"
              sub="CO₂ par calcul enregistré"
              action="Voir historique"
              onAction={() => navigate("/history")}
            />

            {emissions.length === 0 ? (
              <EmptyChart message="Créez votre premier calcul pour alimenter le graphique." />
            ) : (
              <div style={s.chartBox}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barData} barSize={32}>
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 12, fill: "#9ca3af" }}
                      axisLine={false}
                      tickLine={false}
                    />

                    <YAxis
                      tick={{ fontSize: 12, fill: "#9ca3af" }}
                      axisLine={false}
                      tickLine={false}
                      width={42}
                    />

                    <Tooltip
                      content={<CustomTooltip />}
                      cursor={{ fill: "rgba(255,255,255,0.04)" }}
                    />

                    <Bar
                      dataKey="co2"
                      fill="#22c55e"
                      radius={[9, 9, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Panel>

          <Panel style={{ minHeight: 360 }}>
            <PanelHead title="Répartition" sub="Sources principales" />

            {emissions.length === 0 ? (
              <EmptyChart small message="Aucune donnée" />
            ) : (
              <>
                <div style={s.pieBox}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={58}
                        outerRadius={92}
                        paddingAngle={3}
                      >
                        {pieData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>

                      <Tooltip
                        formatter={(value) =>
                          `${Number(value || 0).toFixed(2)} kg CO₂`
                        }
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div style={s.legend}>
                  {pieData.map((item) => (
                    <div key={item.name} style={s.legendItem}>
                      <div style={s.legendName}>
                        <span
                          style={{
                            ...s.legendDot,
                            background: item.color,
                          }}
                        />
                        {item.name}
                      </div>

                      <strong>{item.value.toFixed(1)} kg</strong>
                    </div>
                  ))}
                </div>
              </>
            )}
          </Panel>
        </section>

        <section style={s.gridBottom}>
          <Panel>
            <PanelHead title="Analyse par source" sub="Détail des émissions" />

            <div style={s.sourceList}>
              {[
                {
                  icon: "⚡",
                  label: "Électricité",
                  value: totalElec,
                  color: COLORS.electricity,
                },
                {
                  icon: "🚗",
                  label: "Transport",
                  value: totalTransport,
                  color: COLORS.transport,
                },
                {
                  icon: "⛽",
                  label: "Carburant",
                  value: totalFuel,
                  color: COLORS.fuel,
                },
                {
                  icon: "⚙️",
                  label: "Groupe",
                  value: totalGenerator,
                  color: COLORS.generator,
                },
              ].map((source) => {
                const total =
                  totalElec + totalTransport + totalFuel + totalGenerator || 1;
                const percent = Math.round((source.value / total) * 100);

                return (
                  <div key={source.label}>
                    <div style={s.sourceTop}>
                      <span>
                        {source.icon} {source.label}
                      </span>

                      <strong>
                        {source.value.toFixed(1)} kg{" "}
                        <small style={{ color: "#6b7280" }}>
                          ({percent}%)
                        </small>
                      </strong>
                    </div>

                    <div style={s.progressTrack}>
                      <div
                        style={{
                          ...s.progressFill,
                          width: `${percent}%`,
                          background: source.color,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </Panel>

          <Panel style={s.globalPanel}>
            <div style={s.globalLabel}>Indicateur global</div>

            <div style={s.globalValue}>{totalCO2.toFixed(1)}</div>

            <div style={s.globalSub}>kg CO₂ suivis</div>

            {emissions.length > 0 && (
              <p style={s.globalText}>
                Poste dominant :{" "}
                <strong style={{ color: dominant?.color }}>
                  {dominant?.name || "—"}
                </strong>
              </p>
            )}
          </Panel>

          <Panel>
            <PanelHead title="Score environnemental" sub="Basé sur la moyenne" />

            {emissions.length === 0 ? (
              <EmptyChart small message="Aucune donnée" />
            ) : (
              <div style={s.scorePanel}>
                <div
                  style={{
                    ...s.scoreCircle,
                    background: globalScore.bg,
                    color: globalScore.color,
                  }}
                >
                  {globalScore.label}
                </div>

                <p style={s.scoreText}>
                  Moyenne de{" "}
                  <strong style={{ color: "white" }}>
                    {avgCO2.toFixed(2)} kg CO₂
                  </strong>{" "}
                  par calcul.
                </p>
              </div>
            )}
          </Panel>

          <Panel>
            <PanelHead
              title="Suivi délestage"
              sub="Signalements communautaires récents"
              action="Ouvrir"
              onAction={() => navigate("/delestage")}
            />

            {outageStats.total === 0 ? (
              <EmptyChart small message="Aucun délestage signalé pour le moment." />
            ) : (
              <div style={{ marginTop: 14 }}>
                <div style={{ marginBottom: 12 }}>
                  <strong style={{ color: "white", fontSize: 26 }}>
                    {outageStats.ongoing}
                  </strong>

                  <span style={{ color: "#9ca3af", marginLeft: 8 }}>
                    coupure(s) en cours
                  </span>
                </div>

                {outageStats.last && (
                  <div style={s.outageBox}>
                    <strong style={{ color: "#22c55e" }}>
                      Dernier signalement
                    </strong>

                    <br />

                    {outageStats.last.city} - {outageStats.last.district}

                    <br />

                    Statut : {outageStats.last.status}

                    <br />

                    Début : {outageStats.last.startTime || "Non défini"}
                  </div>
                )}

                <p style={{ color: "#9ca3af", fontSize: 13, marginTop: 12 }}>
                  Conseil : évitez de démarrer le groupe électrogène
                  immédiatement pour les coupures courtes.
                </p>
              </div>
            )}
          </Panel>

          <Panel>
            <PanelHead
              title="Centre de notifications"
              sub="Alertes récentes CarbonZero"
              action={
                unreadNotifications.length > 0
                  ? "Marquer comme lu"
                  : "Voir délestage"
              }
              onAction={
                unreadNotifications.length > 0
                  ? markNotificationsAsRead
                  : () => navigate("/delestage")
              }
            />

            {notifications.length === 0 ? (
              <EmptyChart small message="Aucune notification pour le moment." />
            ) : (
              <div style={s.notificationList}>
                {notifications.slice(0, 4).map((notification) => (
                  <div
                    key={notification.id}
                    style={{
                      ...s.notificationCard,
                      background: notification.read
                        ? "rgba(255,255,255,0.04)"
                        : "rgba(239,68,68,0.12)",
                      border: notification.read
                        ? "1px solid rgba(255,255,255,0.07)"
                        : "1px solid rgba(239,68,68,0.35)",
                    }}
                  >
                    <strong
                      style={{
                        color: notification.read ? "#d1d5db" : "#fca5a5",
                      }}
                    >
                      {notification.title}
                    </strong>

                    <p style={s.notificationText}>{notification.message}</p>

                    <small style={s.notificationDate}>
                      {notification.createdAt
                        ? new Date(notification.createdAt).toLocaleString(
                            "fr-FR"
                          )
                        : "Date inconnue"}
                    </small>
                  </div>
                ))}

                {notifications.length > 0 && (
                  <button
                    style={s.clearNotificationBtn}
                    onClick={clearNotifications}
                  >
                    Supprimer les notifications
                  </button>
                )}
              </div>
            )}
          </Panel>
        </section>

        <Panel>
          <PanelHead
            title="Historique récent"
            sub="Derniers calculs enregistrés"
            action="Voir tout"
            onAction={() => navigate("/history")}
          />

          {emissions.length === 0 ? (
            <EmptyChart message="Aucun historique disponible. Créez votre premier calcul." />
          ) : (
            <div style={s.table}>
              <div style={{ ...s.tableRow, ...s.tableHead }}>
                <span style={{ flex: 2 }}>Calcul</span>
                <span style={{ flex: 1, textAlign: "right" }}>Total CO₂</span>
                <span style={{ flex: 1, textAlign: "right" }}>Électricité</span>
                <span style={{ flex: 1, textAlign: "right" }}>Transport</span>
                <span style={{ flex: 1, textAlign: "right" }}>Carburant</span>
                <span style={{ flex: 1, textAlign: "right" }}>Groupe</span>
                <span style={{ flex: 1, textAlign: "right" }}>Date</span>
              </div>

              {emissions.slice(0, 5).map((item) => (
                <div key={item.id} style={s.tableRow}>
                  <div style={{ flex: 2 }}>
                    <strong style={s.tableTitle}>{item.title}</strong>
                    <div style={s.tableSub}>{item.mainSource}</div>
                  </div>

                  <span style={s.tableCell}>
                    {item.totalCO2.toFixed(2)} kg
                  </span>

                  <span style={s.tableCell}>
                    {item.electricityCO2.toFixed(1)}
                  </span>

                  <span style={s.tableCell}>
                    {item.transportCO2.toFixed(1)}
                  </span>

                  <span style={s.tableCell}>{item.fuelCO2.toFixed(1)}</span>

                  <span style={s.tableCell}>
                    {item.generatorCO2.toFixed(1)}
                  </span>

                  <span style={s.tableCell}>{formatDate(item.date)}</span>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </main>
    </div>
  );
}

const s = {
  root: {
    display: "flex",
    alignItems: "stretch",
    minHeight: "100vh",
    background: "#060f0a",
    color: "white",
    fontFamily: "Arial, sans-serif",
    overflow: "hidden",
  },

  sidebar: {
    display: "flex",
    flexDirection: "column",
    background: "#0a1f15",
    borderRight: "1px solid rgba(255,255,255,0.06)",
    padding: "20px 12px 16px",
    transition: "width 0.25s ease, min-width 0.25s ease",
    overflow: "hidden",
    flexShrink: 0,
    minHeight: "100vh",
    height: "auto",
    alignSelf: "stretch",
  },

  logoRow: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    marginBottom: 20,
  },

  logoIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    background: "#22c55e",
    color: "#052e16",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontWeight: "900",
    fontSize: 18,
    flexShrink: 0,
  },

  logoText: {
    display: "flex",
    flexDirection: "column",
    overflow: "hidden",
  },

  logoName: {
    fontWeight: "900",
    color: "white",
    fontSize: 16,
  },

  logoSub: {
    fontSize: 11,
    color: "#6b7280",
  },

  collapseBtn: {
    marginLeft: "auto",
    background: "none",
    border: "none",
    color: "#6b7280",
    cursor: "pointer",
    fontSize: 20,
    padding: "2px 6px",
    flexShrink: 0,
  },

  sideCtaBtn: {
    width: "100%",
    padding: "13px 0",
    borderRadius: 14,
    background: "#22c55e",
    color: "#052e16",
    border: "none",
    fontWeight: "900",
    fontSize: 14,
    cursor: "pointer",
    marginBottom: 18,
  },

  nav: {
    flex: 1,
    overflow: "hidden",
    paddingBottom: 12,
  },

  navSection: {
    fontSize: 10,
    letterSpacing: "1px",
    textTransform: "uppercase",
    color: "#4b5563",
    fontWeight: "800",
    padding: "15px 8px 6px",
  },

  navBtn: {
    width: "100%",
    display: "flex",
    alignItems: "center",
    background: "transparent",
    border: "none",
    color: "#9ca3af",
    cursor: "pointer",
    borderRadius: 12,
    marginBottom: 5,
    transition: "0.2s ease",
  },

  navBtnActive: {
    background: "rgba(34,197,94,0.14)",
    color: "#22c55e",
  },

  navText: {
    marginLeft: 10,
    fontSize: 14,
    fontWeight: "800",
  },

  sideBottom: {
    borderTop: "1px solid rgba(255,255,255,0.06)",
    paddingTop: 14,
    display: "flex",
    flexDirection: "column",
    gap: 5,
    marginTop: "auto",
  },

  userChip: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    padding: "10px",
    borderRadius: 14,
    background: "rgba(255,255,255,0.04)",
    marginBottom: 10,
  },

  userName: {
    fontSize: 13,
    fontWeight: "900",
    color: "white",
    whiteSpace: "nowrap",
  },

  userEmail: {
    fontSize: 11,
    color: "#6b7280",
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },

  sideLink: {
    background: "transparent",
    border: "none",
    color: "#9ca3af",
    cursor: "pointer",
    fontSize: 13,
    textAlign: "left",
    padding: "10px",
    borderRadius: 10,
    width: "100%",
  },

  main: {
    flex: 1,
    overflowY: "auto",
    padding: "28px 32px",
    display: "flex",
    flexDirection: "column",
    gap: 18,
  },

  topbar: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 16,
    flexWrap: "wrap",
  },

  searchBox: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    background: "rgba(255,255,255,0.05)",
    border: "1px solid rgba(255,255,255,0.07)",
    borderRadius: 14,
    padding: "11px 16px",
    flex: 1,
    maxWidth: 500,
  },

  searchInput: {
    background: "transparent",
    border: "none",
    outline: "none",
    color: "white",
    fontSize: 14,
    width: "100%",
  },

  topActions: {
    display: "flex",
    gap: 12,
    alignItems: "center",
    flexWrap: "wrap",
  },

  topBtn: {
    padding: "11px 18px",
    borderRadius: 14,
    fontSize: 13,
    fontWeight: "900",
    background: "rgba(255,255,255,0.06)",
    border: "1px solid rgba(255,255,255,0.1)",
    color: "#d1d5db",
    cursor: "pointer",
  },

  notificationWrap: {
    position: "relative",
  },

  notificationIcon: {
    position: "relative",
    width: 42,
    height: 42,
    borderRadius: 14,
    background: "rgba(255,255,255,0.06)",
    border: "1px solid rgba(255,255,255,0.1)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    cursor: "pointer",
    color: "white",
    fontSize: 18,
  },

  notificationBubble: {
    position: "absolute",
    top: -6,
    right: -6,
    minWidth: 20,
    height: 20,
    borderRadius: "50%",
    background: "#ef4444",
    color: "white",
    fontSize: 11,
    fontWeight: "900",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },

  notificationDropdown: {
    position: "absolute",
    top: 52,
    right: 0,
    width: 360,
    maxHeight: 460,
    background: "#0a1f15",
    border: "1px solid rgba(34,197,94,0.25)",
    borderRadius: 18,
    boxShadow: "0 25px 70px rgba(0,0,0,0.45)",
    zIndex: 9999,
    overflow: "hidden",
  },

  notificationDropdownHead: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "14px 16px",
    borderBottom: "1px solid rgba(255,255,255,0.08)",
  },

  notificationCloseBtn: {
    background: "transparent",
    border: "none",
    color: "#9ca3af",
    cursor: "pointer",
    fontSize: 16,
  },

  notificationEmpty: {
    padding: 22,
    textAlign: "center",
    color: "#9ca3af",
    fontSize: 13,
  },

  notificationDropdownList: {
    maxHeight: 310,
    overflowY: "auto",
    padding: 12,
    display: "flex",
    flexDirection: "column",
    gap: 10,
  },

  notificationDropdownCard: {
    padding: 13,
    borderRadius: 14,
  },

  notificationCardTop: {
    display: "flex",
    justifyContent: "space-between",
    gap: 10,
    alignItems: "flex-start",
  },

  notificationDeleteBtn: {
    background: "transparent",
    border: "none",
    color: "#fca5a5",
    cursor: "pointer",
    fontSize: 18,
    lineHeight: 1,
  },

  notificationDropdownActions: {
    display: "flex",
    gap: 8,
    padding: 12,
    borderTop: "1px solid rgba(255,255,255,0.08)",
  },

  notificationActionBtn: {
    flex: 1,
    padding: "10px 12px",
    borderRadius: 12,
    border: "none",
    background: "#22c55e",
    color: "#052e16",
    fontWeight: "900",
    cursor: "pointer",
  },

  notificationDangerBtn: {
    flex: 1,
    padding: "10px 12px",
    borderRadius: 12,
    border: "1px solid rgba(239,68,68,0.45)",
    background: "rgba(239,68,68,0.12)",
    color: "#fca5a5",
    fontWeight: "900",
    cursor: "pointer",
  },

  topUser: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    padding: "8px 14px",
    background: "rgba(255,255,255,0.04)",
    borderRadius: 14,
    border: "1px solid rgba(255,255,255,0.07)",
  },

  online: {
    fontSize: 11,
    color: "#22c55e",
  },

  titleRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 20,
    flexWrap: "wrap",
  },

  eyebrow: {
    display: "block",
    fontSize: 12,
    letterSpacing: "1.8px",
    textTransform: "uppercase",
    color: "#22c55e",
    fontWeight: "900",
    marginBottom: 5,
  },

  h1: {
    fontSize: 32,
    fontWeight: "900",
    margin: "0 0 6px",
    color: "white",
  },

  subtitle: {
    fontSize: 14,
    color: "#9ca3af",
    lineHeight: 1.6,
    maxWidth: 760,
  },

  mainCtaBtn: {
    padding: "13px 22px",
    borderRadius: 15,
    fontWeight: "900",
    fontSize: 14,
    background: "#22c55e",
    color: "#052e16",
    border: "none",
    cursor: "pointer",
    flexShrink: 0,
  },

  kpiGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
    gap: 18,
  },

  kpiCard: {
    background: "#0a1f15",
    border: "1px solid rgba(255,255,255,0.07)",
    borderRadius: 20,
    padding: "22px",
    display: "flex",
    alignItems: "flex-start",
    gap: 16,
    minHeight: 110,
  },

  kpiIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 21,
    flexShrink: 0,
  },

  kpiLabel: {
    fontSize: 13,
    color: "#9ca3af",
    marginBottom: 5,
  },

  kpiValue: {
    fontSize: 26,
    fontWeight: "900",
    color: "white",
  },

  kpiSub: {
    fontSize: 12,
    color: "#6b7280",
    marginTop: 4,
  },

  gridMain: {
    display: "grid",
    gridTemplateColumns: "minmax(0, 2fr) minmax(340px, 1fr)",
    gap: 22,
  },

  gridBottom: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(270px, 1fr))",
    gap: 22,
  },

  panel: {
    background: "#0a1f15",
    border: "1px solid rgba(255,255,255,0.07)",
    borderRadius: 22,
    padding: "24px",
  },

  panelHead: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 10,
    marginBottom: 8,
  },

  panelTitle: {
    fontSize: 17,
    fontWeight: "900",
    color: "white",
  },

  panelSub: {
    fontSize: 13,
    color: "#6b7280",
    marginTop: 4,
  },

  panelBtn: {
    fontSize: 13,
    color: "#22c55e",
    background: "transparent",
    border: "none",
    cursor: "pointer",
    fontWeight: "900",
    flexShrink: 0,
  },

  chartBox: {
    height: 280,
    marginTop: 18,
  },

  pieBox: {
    height: 230,
    marginTop: 12,
  },

  legend: {
    display: "flex",
    flexDirection: "column",
    gap: 10,
    marginTop: 12,
  },

  legendItem: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    fontSize: 14,
  },

  legendName: {
    display: "flex",
    alignItems: "center",
    gap: 9,
    color: "#9ca3af",
  },

  legendDot: {
    width: 10,
    height: 10,
    borderRadius: "50%",
    flexShrink: 0,
  },

  sourceList: {
    display: "flex",
    flexDirection: "column",
    gap: 17,
    marginTop: 18,
  },

  sourceTop: {
    display: "flex",
    justifyContent: "space-between",
    marginBottom: 8,
    fontSize: 14,
    color: "#9ca3af",
  },

  progressTrack: {
    height: 8,
    background: "rgba(255,255,255,0.07)",
    borderRadius: 999,
    overflow: "hidden",
  },

  progressFill: {
    height: "100%",
    borderRadius: 999,
  },

  globalPanel: {
    background: "linear-gradient(135deg, #0a2e1e, #064e3b)",
    border: "1px solid rgba(34,197,94,0.25)",
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    alignItems: "center",
    textAlign: "center",
    gap: 8,
  },

  globalLabel: {
    fontSize: 12,
    letterSpacing: "1.5px",
    textTransform: "uppercase",
    color: "#22c55e",
    fontWeight: "900",
  },

  globalValue: {
    fontSize: 50,
    fontWeight: "900",
    lineHeight: 1,
  },

  globalSub: {
    fontSize: 14,
    color: "#9ca3af",
  },

  globalText: {
    marginTop: 8,
    fontSize: 13,
    color: "#9ca3af",
    maxWidth: 220,
    lineHeight: 1.6,
  },

  scorePanel: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 14,
    marginTop: 18,
  },

  scoreCircle: {
    width: 82,
    height: 82,
    borderRadius: "50%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 36,
    fontWeight: "900",
  },

  scoreText: {
    fontSize: 13,
    color: "#9ca3af",
    textAlign: "center",
    lineHeight: 1.6,
  },

  outageBox: {
    padding: 15,
    borderRadius: 16,
    background: "rgba(255,255,255,0.05)",
    color: "#d1d5db",
    lineHeight: 1.7,
  },

  notificationList: {
    display: "flex",
    flexDirection: "column",
    gap: 11,
    marginTop: 15,
  },

  notificationCard: {
    padding: 15,
    borderRadius: 16,
    color: "white",
  },

  notificationText: {
    margin: "7px 0",
    color: "#d1d5db",
    fontSize: 13,
    lineHeight: 1.5,
  },

  notificationDate: {
    color: "#6b7280",
  },

  clearNotificationBtn: {
    padding: "11px 14px",
    borderRadius: 13,
    border: "1px solid rgba(239,68,68,0.45)",
    background: "rgba(239,68,68,0.12)",
    color: "#fca5a5",
    fontWeight: "900",
    cursor: "pointer",
  },

  table: {
    marginTop: 18,
    display: "flex",
    flexDirection: "column",
    gap: 1,
    overflowX: "auto",
  },

  tableRow: {
    display: "flex",
    alignItems: "center",
    gap: 12,
    padding: "14px 0",
    borderBottom: "1px solid rgba(255,255,255,0.05)",
    minWidth: 760,
  },

  tableHead: {
    background: "transparent",
    fontSize: 11,
    color: "#6b7280",
    textTransform: "uppercase",
    letterSpacing: "0.8px",
    paddingBottom: 10,
  },

  tableTitle: {
    color: "white",
    fontSize: 14,
  },

  tableSub: {
    fontSize: 11,
    color: "#6b7280",
    marginTop: 2,
  },

  tableCell: {
    flex: 1,
    textAlign: "right",
    fontSize: 13,
    color: "#9ca3af",
  },

  tooltip: {
    background: "#0a1f15",
    border: "1px solid rgba(255,255,255,0.1)",
    borderRadius: 12,
    padding: "10px 14px",
    fontSize: 13,
    color: "white",
  },
};

export default Dashboard;