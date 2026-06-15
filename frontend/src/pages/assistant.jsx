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

function clean(text) {
  return String(text || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function Assistant() {
  const navigate = useNavigate();

  const [stats, setStats] = useState(null);
  const [backendError, setBackendError] = useState("");
  const [activeTab, setActiveTab] = useState("discussion");
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([
    {
      from: "bot",
      text:
        "Bonjour 👋 Je suis le Guide CarbonZero. Je peux expliquer CarbonZero, les calculs CO₂, les recommandations, le délestage, le groupe électrogène, les rapports, le Dashboard, les bugs et t’aider à préparer ta soutenance.",
    },
  ]);

  const outageReports = readJSON("outageReports", []);
  const notifications = readJSON("carbonNotifications", []);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await fetch(
          `${API_URL}/api/emissions/stats?${getUserQuery()}`
        );

        if (!response.ok) {
          throw new Error("Impossible de charger les statistiques.");
        }

        const data = await response.json();
        setStats(data);
      } catch (error) {
        console.error(error);
        setBackendError("Données MongoDB indisponibles.");
      }
    };

    fetchStats();
  }, []);

  const assistantContext = useMemo(() => {
    const emissions = Array.isArray(stats?.emissions) ? stats.emissions : [];

    const totalCO2 = Number(stats?.totalCO2 || 0);
    const averageCO2 = Number(stats?.averageCO2 || 0);

    const electricity = Number(stats?.repartition?.electricity || 0);
    const transport = Number(stats?.repartition?.transport || 0);
    const fuel = Number(stats?.repartition?.fuel || 0);
    const generator = Number(stats?.repartition?.generator || 0);

    const dominant = [
      { name: "Électricité", value: electricity },
      { name: "Transport", value: transport },
      { name: "Carburant", value: fuel },
      { name: "Groupe électrogène", value: generator },
    ].sort((a, b) => b.value - a.value)[0];

    return {
      emissions,
      totalCO2,
      averageCO2,
      electricity,
      transport,
      fuel,
      generator,
      dominant: dominant?.value > 0 ? dominant.name : "Aucun",
      count: Number(stats?.totalCalculations || emissions.length || 0),
      outageTotal: outageReports.length,
      outageOngoing: outageReports.filter(
        (item) => item.status === "Coupure en cours"
      ).length,
      notificationsUnread: notifications.filter((item) => item.read === false)
        .length,
    };
  }, [stats, outageReports, notifications]);

  const buildAnswer = (question) => {
    const q = clean(question);

    const ctx = assistantContext;

    const personalSummary =
      `Selon vos données actuelles, vous avez ${ctx.count} calcul(s), ` +
      `un total de ${ctx.totalCO2.toFixed(2)} kg CO₂, une moyenne de ${ctx.averageCO2.toFixed(
        2
      )} kg CO₂ par calcul, et votre poste dominant est ${ctx.dominant}.`;

    if (
      q.includes("c est quoi carbonzero") ||
      q.includes("carbonzero c est quoi") ||
      q.includes("definition") ||
      q.includes("qu est ce que carbonzero") ||
      q.includes("quoi carbonzero")
    ) {
      return (
        "CarbonZero est une application web de suivi des émissions carbone. " +
        "Elle permet à un utilisateur de saisir ses consommations liées à l’électricité, au transport, au carburant et au groupe électrogène. " +
        "L’application calcule ensuite les émissions de CO₂, affiche les résultats dans un Dashboard, conserve l’historique, génère des rapports et propose des recommandations pour réduire l’impact environnemental."
      );
    }

    if (
      q.includes("pourquoi") ||
      q.includes("objectif") ||
      q.includes("but") ||
      q.includes("sert")
    ) {
      return (
        "CarbonZero sert à aider les utilisateurs à comprendre leur impact carbone et à prendre de meilleures décisions. " +
        "Le but est de transformer des données simples comme les kWh, les kilomètres, les litres de carburant ou les heures de groupe électrogène en indicateurs CO₂ faciles à lire. " +
        "L’application aide aussi à suivre l’évolution des émissions et à identifier les postes prioritaires à réduire."
      );
    }

    if (
      q.includes("cameroun") ||
      q.includes("afrique") ||
      q.includes("douala") ||
      q.includes("yaounde")
    ) {
      return (
        "CarbonZero peut aider le Cameroun parce que le pays fait face à des enjeux d’électricité, de délestage, de transport urbain, d’utilisation de carburant et de groupes électrogènes. " +
        "L’application permet de sensibiliser les ménages, étudiants, entreprises et administrations à leurs émissions. " +
        "Elle peut aussi aider à mieux comprendre l’impact des coupures d’électricité, à limiter l’utilisation excessive des groupes électrogènes et à encourager des comportements plus sobres."
      );
    }

    if (
      q.includes("calcul") ||
      q.includes("calculer") ||
      q.includes("co2") ||
      q.includes("emission") ||
      q.includes("formule")
    ) {
      return (
        "Le calcul CO₂ de CarbonZero repose sur des facteurs d’émission. " +
        "L’électricité est estimée à partir des kWh consommés, le transport à partir des kilomètres parcourus, le carburant à partir des litres utilisés et le groupe électrogène à partir des heures d’utilisation et du type de carburant. " +
        "Exemple : électricité = kWh × facteur CO₂, transport = km × facteur CO₂, carburant = litres × facteur CO₂. " +
        personalSummary
      );
    }

    if (
      q.includes("electricite") ||
      q.includes("kwh") ||
      q.includes("courant")
    ) {
      return (
        "La partie Électricité mesure l’impact carbone lié à la consommation électrique. " +
        "L’utilisateur saisit sa consommation en kWh. CarbonZero multiplie cette valeur par un facteur d’émission pour obtenir une estimation en kg CO₂. " +
        "Pour réduire ce poste, il faut éteindre les appareils inutilisés, utiliser des ampoules LED, limiter la climatisation excessive et suivre régulièrement sa consommation."
      );
    }

    if (
      q.includes("transport") ||
      q.includes("voiture") ||
      q.includes("taxi") ||
      q.includes("moto") ||
      q.includes("km")
    ) {
      return (
        "La partie Transport calcule les émissions liées aux déplacements. " +
        "Plus la distance parcourue avec un véhicule thermique est élevée, plus les émissions augmentent. " +
        "Pour réduire ce poste, il est conseillé de regrouper les trajets, utiliser le transport en commun quand c’est possible, marcher pour les petites distances, faire du covoiturage et limiter les déplacements inutiles."
      );
    }

    if (
      q.includes("carburant") ||
      q.includes("essence") ||
      q.includes("diesel") ||
      q.includes("litre")
    ) {
      return (
        "La partie Carburant mesure les émissions liées aux litres d’essence ou de diesel consommés. " +
        "Le carburant est un poste important parce que sa combustion émet directement du CO₂. " +
        "Pour réduire ces émissions, il faut éviter les moteurs qui tournent inutilement, entretenir le véhicule, réduire les trajets courts motorisés et suivre la consommation mensuelle."
      );
    }

    if (
      q.includes("groupe") ||
      q.includes("electrogene") ||
      q.includes("delestage")
    ) {
      return (
        "Le groupe électrogène est intégré dans le module Nouveau calcul. " +
        "Il sert à estimer les émissions produites pendant les délestages. " +
        "L’utilisateur active le module, indique les heures d’utilisation et le type de carburant. " +
        "CarbonZero estime ensuite le CO₂ généré. " +
        "Le conseil principal est d’éviter de démarrer le groupe pour les coupures très courtes, de mutualiser son usage et de réduire les appareils branchés pendant son fonctionnement."
      );
    }

    if (
      q.includes("recommandation") ||
      q.includes("solution") ||
      q.includes("reduire") ||
      q.includes("ameliorer") ||
      q.includes("baisser")
    ) {
      return (
        "CarbonZero propose des recommandations selon le poste dominant. " +
        "Pour l’électricité : réduire les appareils en veille, utiliser des LED et optimiser la climatisation. " +
        "Pour le transport : limiter les trajets inutiles, utiliser le covoiturage ou les transports collectifs. " +
        "Pour le carburant : réduire la consommation, entretenir les véhicules et éviter les moteurs allumés à l’arrêt. " +
        "Pour le groupe électrogène : limiter les heures d’utilisation et prioriser les équipements essentiels. " +
        personalSummary
      );
    }

    if (
      q.includes("dashboard") ||
      q.includes("tableau de bord") ||
      q.includes("accueil")
    ) {
      return (
        "Le Dashboard est la page principale de suivi. " +
        "Il affiche le total CO₂, le nombre de calculs, la moyenne, le dernier calcul, les délestages, les notifications, les graphiques d’évolution, la répartition par source et l’historique récent. " +
        "C’est la page qui donne une vue globale de la situation carbone de l’utilisateur."
      );
    }

    if (
      q.includes("historique") ||
      q.includes("ancien calcul") ||
      q.includes("liste")
    ) {
      return (
        "La page Historique conserve les anciens calculs carbone de l’utilisateur connecté. " +
        "Elle permet de revoir les résultats, les dates, les sources d’émission et de supprimer un calcul si nécessaire. " +
        "Avec la nouvelle correction, chaque utilisateur voit seulement ses propres calculs, tandis que l’administrateur peut tout voir."
      );
    }

    if (
      q.includes("rapport") ||
      q.includes("export") ||
      q.includes("pdf") ||
      q.includes("csv") ||
      q.includes("imprimer")
    ) {
      return (
        "La page Rapports sert à analyser les résultats de façon plus détaillée. " +
        "Elle présente le total CO₂, la moyenne, les meilleurs et plus mauvais résultats, la tendance, le poste dominant et permet l’export ou l’impression. " +
        "Elle est utile pour présenter les résultats pendant une soutenance ou pour suivre l’évolution dans le temps."
      );
    }

    if (q.includes("profil") || q.includes("objectif") || q.includes("ville")) {
      return (
        "La page Profil permet de personnaliser les informations de l’utilisateur : nom, ville, type d’utilisateur, objectif mensuel et préférences énergétiques. " +
        "Elle affiche aussi des statistiques personnelles basées sur les calculs du compte connecté."
      );
    }

    if (
      q.includes("administration") ||
      q.includes("admin") ||
      q.includes("administrateur")
    ) {
      return (
        "La page Administration est réservée à l’administrateur. " +
        "Elle permet de voir l’état global du système, les calculs enregistrés, les statistiques, les modules actifs et certaines actions de maintenance. " +
        "Dans la nouvelle logique, l’administrateur peut voir tous les calculs, tandis qu’un utilisateur normal ne voit que ses propres données."
      );
    }

    if (
      q.includes("bug") ||
      q.includes("erreur") ||
      q.includes("page blanche") ||
      q.includes("ne marche pas")
    ) {
      return (
        "Pour résoudre un bug dans CarbonZero, il faut vérifier trois choses : " +
        "1) la console du navigateur avec F12, 2) le terminal du frontend React, 3) le terminal du backend Node.js. " +
        "Une page blanche vient souvent d’une erreur JavaScript, d’un mauvais import, d’une route inexistante ou d’un composant mal exporté. " +
        "Si MongoDB ne répond pas, il faut vérifier que le backend tourne sur le port 4000."
      );
    }

    if (
      q.includes("soutenance") ||
      q.includes("presentation") ||
      q.includes("presenter") ||
      q.includes("jury")
    ) {
      return (
        "Pour présenter CarbonZero en soutenance, commencez par le problème : les utilisateurs ne connaissent pas toujours l’impact carbone de leurs activités. " +
        "Ensuite présentez la solution : une application web qui calcule, suit, analyse et recommande des actions de réduction. " +
        "Montrez le parcours : connexion, nouveau calcul, Dashboard, historique, rapports, recommandations, délestage et administration. " +
        "Terminez par l’intérêt pour le Cameroun : sensibilisation, réduction des émissions, meilleure gestion des délestages et aide à la décision."
      );
    }

    if (
      q.includes("architecture") ||
      q.includes("technologie") ||
      q.includes("stack") ||
      q.includes("react") ||
      q.includes("mongodb") ||
      q.includes("node")
    ) {
      return (
        "CarbonZero utilise une architecture web moderne. " +
        "Le frontend est développé avec React et Vite. Le backend utilise Node.js et Express. " +
        "Les calculs carbone sont stockés dans MongoDB. " +
        "Les pages communiquent avec le backend à travers des routes API comme /api/emissions et /api/emissions/stats. " +
        "Certaines données communautaires comme les signalements de délestage sont gardées localement pour la démonstration."
      );
    }

    if (
      q.includes("mes donnees") ||
      q.includes("statistique") ||
      q.includes("moyenne") ||
      q.includes("total")
    ) {
      return personalSummary;
    }

    return (
      "Je peux répondre sur CarbonZero, les calculs CO₂, l’électricité, le transport, le carburant, le groupe électrogène, le délestage, le Dashboard, les rapports, les recommandations, l’administration, les bugs et la soutenance. " +
      personalSummary +
      " Reformulez votre question avec un mot-clé comme calcul, solution, Cameroun, Dashboard, rapport, délestage, groupe électrogène ou soutenance."
    );
  };

  const sendMessage = (textFromButton) => {
    const question = textFromButton || input.trim();

    if (!question) return;

    const userMessage = {
      from: "user",
      text: question,
    };

    const botMessage = {
      from: "bot",
      text: buildAnswer(question),
    };

    setMessages((current) => [...current, userMessage, botMessage]);
    setInput("");
  };

  const quickQuestions = [
    "C’est quoi CarbonZero ?",
    "Pourquoi CarbonZero est utile au Cameroun ?",
    "Comment faire un calcul CO₂ ?",
    "Explique le groupe électrogène",
    "Comment réduire mes émissions ?",
    "Comment présenter CarbonZero en soutenance ?",
    "À quoi sert le Dashboard ?",
    "Que faire en cas de page blanche ?",
  ];

  const tabs = [
    { id: "discussion", label: "Discussion" },
    { id: "mode", label: "Mode d’emploi" },
    { id: "features", label: "Fonctionnalités" },
    { id: "bugs", label: "Aide bugs" },
    { id: "presentation", label: "Présentation" },
  ];

  return (
    <div style={styles.page}>
      <header style={styles.header}>
        <div>
          <span style={styles.eyebrow}>CarbonZero AI</span>
          <h1 style={styles.title}>Guide intelligent CarbonZero</h1>
          <p style={styles.subtitle}>
            Posez une question sur l’application, les calculs carbone, les
            solutions, le Cameroun, les délestages, le groupe électrogène, les
            bugs ou la soutenance.
          </p>

          {backendError && <p style={styles.warning}>{backendError}</p>}
        </div>

        <button style={styles.btnGhost} onClick={() => navigate("/dashboard")}>
          ← Dashboard
        </button>
      </header>

      <section style={styles.statsGrid}>
        <StatCard
          label="Calculs"
          value={assistantContext.count}
          sub="enregistrés"
          color="#22c55e"
        />

        <StatCard
          label="Total CO₂"
          value={`${assistantContext.totalCO2.toFixed(2)} kg`}
          sub="émissions suivies"
          color="#38bdf8"
        />

        <StatCard
          label="Délestages"
          value={assistantContext.outageOngoing}
          sub="en cours"
          color="#ef4444"
        />

        <StatCard
          label="Notifications"
          value={assistantContext.notificationsUnread}
          sub="non lues"
          color="#f59e0b"
        />
      </section>

      <nav style={styles.tabs}>
        {tabs.map((tab) => (
          <button
            key={tab.id}
            style={{
              ...styles.tabBtn,
              ...(activeTab === tab.id ? styles.tabActive : {}),
            }}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      {activeTab === "discussion" && (
        <section style={styles.chatLayout}>
          <div style={styles.chatBox}>
            <div style={styles.messages}>
              {messages.map((message, index) => (
                <div
                  key={index}
                  style={{
                    ...styles.message,
                    ...(message.from === "user"
                      ? styles.userMessage
                      : styles.botMessage),
                  }}
                >
                  {message.text}
                </div>
              ))}
            </div>

            <div style={styles.inputRow}>
              <input
                style={styles.input}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") sendMessage();
                }}
                placeholder="Ex : comment réduire mon transport ?"
              />

              <button style={styles.sendBtn} onClick={() => sendMessage()}>
                ↑
              </button>
            </div>
          </div>

          <aside style={styles.quickPanel}>
            <h2 style={styles.cardTitle}>Questions rapides</h2>

            {quickQuestions.map((question) => (
              <button
                key={question}
                style={styles.quickBtn}
                onClick={() => sendMessage(question)}
              >
                {question}
              </button>
            ))}
          </aside>
        </section>
      )}

      {activeTab === "mode" && (
        <InfoPanel title="Mode d’emploi">
          <p>
            1. Connectez-vous ou créez un compte. 2. Allez dans Nouveau calcul.
            3. Renseignez l’électricité, le transport, le carburant et le groupe
            électrogène si nécessaire. 4. Enregistrez le calcul. 5. Consultez le
            Dashboard, l’Historique, les Rapports et les Recommandations.
          </p>
        </InfoPanel>
      )}

      {activeTab === "features" && (
        <InfoPanel title="Fonctionnalités principales">
          <p>
            CarbonZero propose l’authentification, le calcul CO₂, le Dashboard,
            l’historique, les rapports, les recommandations, le profil, le
            délestage communautaire, les notifications, l’administration et le
            Guide IA.
          </p>
        </InfoPanel>
      )}

      {activeTab === "bugs" && (
        <InfoPanel title="Aide en cas de bug">
          <p>
            Vérifiez le terminal React, le terminal Node.js, la console du
            navigateur, le port 4000 du backend, la connexion MongoDB et les
            routes React. Une page blanche vient souvent d’un import incorrect,
            d’une route manquante ou d’une erreur JavaScript.
          </p>
        </InfoPanel>
      )}

      {activeTab === "presentation" && (
        <InfoPanel title="Présentation pour la soutenance">
          <p>
            Présentez d’abord le problème environnemental, puis la solution
            CarbonZero, ensuite l’architecture technique React, Node, Express et
            MongoDB. Montrez le parcours utilisateur : connexion, calcul,
            Dashboard, historique, rapports, recommandations, délestage et
            administration. Terminez par l’impact pour le Cameroun.
          </p>
        </InfoPanel>
      )}
    </div>
  );
}

function StatCard({ label, value, sub, color }) {
  return (
    <div style={styles.statCard}>
      <span style={styles.statLabel}>{label}</span>
      <strong style={{ ...styles.statValue, color }}>{value}</strong>
      <small style={styles.statSub}>{sub}</small>
    </div>
  );
}

function InfoPanel({ title, children }) {
  return (
    <section style={styles.infoPanel}>
      <h2 style={styles.cardTitle}>{title}</h2>
      <div style={styles.infoText}>{children}</div>
    </section>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    padding: 34,
    background: "#07130f",
    color: "white",
    fontFamily: "Arial, sans-serif",
  },

  header: {
    display: "flex",
    justifyContent: "space-between",
    gap: 18,
    flexWrap: "wrap",
    marginBottom: 20,
  },

  eyebrow: {
    color: "#22c55e",
    textTransform: "uppercase",
    letterSpacing: "1.5px",
    fontWeight: "900",
    fontSize: 12,
  },

  title: {
    margin: "6px 0",
    fontSize: 34,
    fontWeight: "900",
  },

  subtitle: {
    color: "#9ca3af",
    lineHeight: 1.7,
    maxWidth: 860,
  },

  warning: {
    color: "#f59e0b",
    fontSize: 13,
  },

  btnGhost: {
    height: "fit-content",
    padding: "12px 16px",
    borderRadius: 14,
    border: "1px solid rgba(255,255,255,0.12)",
    background: "#10251b",
    color: "white",
    fontWeight: "800",
    cursor: "pointer",
  },

  statsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
    gap: 16,
    marginBottom: 20,
  },

  statCard: {
    background: "#10251b",
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: 20,
    padding: 20,
  },

  statLabel: {
    display: "block",
    color: "#9ca3af",
    fontSize: 13,
    marginBottom: 8,
  },

  statValue: {
    display: "block",
    fontSize: 26,
    fontWeight: "900",
  },

  statSub: {
    color: "#6b7280",
    fontSize: 12,
  },

  tabs: {
    display: "flex",
    gap: 12,
    flexWrap: "wrap",
    background: "#10251b",
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: 18,
    padding: 10,
    marginBottom: 20,
  },

  tabBtn: {
    padding: "12px 18px",
    borderRadius: 13,
    border: "none",
    background: "transparent",
    color: "#9ca3af",
    fontWeight: "900",
    cursor: "pointer",
  },

  tabActive: {
    background: "rgba(34,197,94,0.16)",
    color: "#22c55e",
  },

  chatLayout: {
    display: "grid",
    gridTemplateColumns: "minmax(0, 2fr) minmax(320px, 0.9fr)",
    gap: 20,
  },

  chatBox: {
    background: "#0a1f15",
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: 24,
    overflow: "hidden",
    minHeight: 520,
    display: "flex",
    flexDirection: "column",
  },

  messages: {
    flex: 1,
    padding: 22,
    overflowY: "auto",
    display: "flex",
    flexDirection: "column",
    gap: 14,
  },

  message: {
    maxWidth: "78%",
    padding: "14px 16px",
    borderRadius: 18,
    lineHeight: 1.6,
    fontSize: 15,
  },

  botMessage: {
    alignSelf: "flex-start",
    background: "rgba(255,255,255,0.07)",
    color: "white",
  },

  userMessage: {
    alignSelf: "flex-end",
    background: "#22c55e",
    color: "#052e16",
    fontWeight: "800",
  },

  inputRow: {
    display: "flex",
    gap: 10,
    padding: 14,
    borderTop: "1px solid rgba(255,255,255,0.08)",
  },

  input: {
    flex: 1,
    padding: "14px 16px",
    borderRadius: 15,
    border: "1px solid rgba(255,255,255,0.12)",
    background: "#10251b",
    color: "white",
    outline: "none",
  },

  sendBtn: {
    width: 48,
    height: 48,
    borderRadius: 15,
    border: "none",
    background: "#22c55e",
    color: "#052e16",
    fontWeight: "900",
    fontSize: 20,
    cursor: "pointer",
  },

  quickPanel: {
    background: "#10251b",
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: 24,
    padding: 24,
    height: "fit-content",
  },

  cardTitle: {
    margin: "0 0 18px",
    fontSize: 24,
    fontWeight: "900",
  },

  quickBtn: {
    width: "100%",
    padding: "15px 16px",
    borderRadius: 16,
    border: "1px solid rgba(255,255,255,0.08)",
    background: "rgba(255,255,255,0.05)",
    color: "white",
    fontWeight: "800",
    textAlign: "left",
    cursor: "pointer",
    marginBottom: 12,
  },

  infoPanel: {
    background: "#10251b",
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: 24,
    padding: 28,
  },

  infoText: {
    color: "#d1d5db",
    lineHeight: 1.8,
    fontSize: 16,
  },
};

export default Assistant;