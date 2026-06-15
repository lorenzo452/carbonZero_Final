import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

/* ───────────── CONFIG API ───────────── */

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";

/* ───────────── DATA ───────────── */

const TIPS_DB = {
  electricity: [
    {
      id: "e1",
      title: "Remplacer les ampoules par des LED",
      impact: "high",
      saving: 18,
      effort: "easy",
      icon: "💡",
      tag: "Électricité",
      detail:
        "Les ampoules LED consomment beaucoup moins d’énergie que les ampoules classiques. Cette action est simple, peu coûteuse et adaptée aux foyers, bureaux et salles de classe.",
    },
    {
      id: "e2",
      title: "Éteindre les appareils en veille",
      impact: "medium",
      saving: 9,
      effort: "easy",
      icon: "🔌",
      tag: "Électricité",
      detail:
        "Les chargeurs, téléviseurs, ordinateurs et box laissés en veille consomment de l’énergie inutilement. Utilisez une multiprise avec interrupteur pour tout couper facilement.",
    },
    {
      id: "e3",
      title: "Optimiser la climatisation",
      impact: "medium",
      saving: 12,
      effort: "easy",
      icon: "❄️",
      tag: "Électricité",
      detail:
        "Régler la climatisation autour de 25–26°C permet de réduire la consommation électrique. Il est aussi conseillé de fermer les portes et fenêtres quand la climatisation fonctionne.",
    },
    {
      id: "e4",
      title: "Étudier une solution solaire",
      impact: "high",
      saving: 32,
      effort: "hard",
      icon: "☀️",
      tag: "Électricité",
      detail:
        "Dans le contexte camerounais, l’énergie solaire peut réduire la dépendance au réseau et limiter l’usage du groupe électrogène pendant les délestages.",
    },
  ],

  transport: [
    {
      id: "t1",
      title: "Regrouper les déplacements",
      impact: "medium",
      saving: 10,
      effort: "easy",
      icon: "🗺️",
      tag: "Transport",
      detail:
        "Planifier ses trajets permet d’éviter les allers-retours inutiles. C’est une action simple pour réduire les kilomètres parcourus et les émissions associées.",
    },
    {
      id: "t2",
      title: "Utiliser le transport collectif quand possible",
      impact: "high",
      saving: 28,
      effort: "medium",
      icon: "🚌",
      tag: "Transport",
      detail:
        "Le transport collectif permet de répartir les émissions entre plusieurs passagers. C’est une option intéressante pour les trajets réguliers.",
    },
    {
      id: "t3",
      title: "Marcher pour les petits trajets",
      impact: "medium",
      saving: 11,
      effort: "easy",
      icon: "🚶",
      tag: "Transport",
      detail:
        "Pour les trajets courts, la marche ou le vélo réduit les émissions et améliore aussi la santé. C’est une action directe et facile à appliquer.",
    },
    {
      id: "t4",
      title: "Favoriser le covoiturage",
      impact: "high",
      saving: 24,
      effort: "medium",
      icon: "🚗",
      tag: "Transport",
      detail:
        "Partager un trajet avec d’autres personnes réduit les émissions par passager et diminue aussi les dépenses de carburant.",
    },
  ],

  fuel: [
    {
      id: "f1",
      title: "Adopter l’éco-conduite",
      impact: "medium",
      saving: 14,
      effort: "easy",
      icon: "⛽",
      tag: "Carburant",
      detail:
        "Accélérer progressivement, éviter les freinages brusques et anticiper la circulation permet de réduire la consommation de carburant.",
    },
    {
      id: "f2",
      title: "Vérifier la pression des pneus",
      impact: "low",
      saving: 5,
      effort: "easy",
      icon: "🔧",
      tag: "Carburant",
      detail:
        "Des pneus mal gonflés augmentent la consommation. Une vérification régulière améliore la sécurité et réduit les dépenses.",
    },
    {
      id: "f3",
      title: "Faire l’entretien du moteur",
      impact: "medium",
      saving: 10,
      effort: "medium",
      icon: "🛠️",
      tag: "Carburant",
      detail:
        "Un moteur mal entretenu consomme plus. Le remplacement du filtre à air, la vidange et les contrôles réguliers permettent de limiter les émissions.",
    },
    {
      id: "f4",
      title: "Réduire le moteur au ralenti",
      impact: "low",
      saving: 4,
      effort: "easy",
      icon: "🚦",
      tag: "Carburant",
      detail:
        "Laisser tourner le moteur inutilement consomme du carburant. Couper le moteur lors des longs arrêts permet de réduire les émissions.",
    },
  ],

  generator: [
    {
      id: "ge1",
      title: "Limiter l’usage du groupe électrogène",
      impact: "high",
      saving: 30,
      effort: "medium",
      icon: "⚙️",
      tag: "Groupe électrogène",
      detail:
        "Pendant les délestages, utilisez le groupe uniquement pour les équipements essentiels. Cela réduit le carburant consommé, le bruit et les émissions de CO₂.",
    },
    {
      id: "ge2",
      title: "Éviter de démarrer le groupe pour une courte coupure",
      impact: "medium",
      saving: 12,
      effort: "easy",
      icon: "🔋",
      tag: "Groupe électrogène",
      detail:
        "Si une coupure vient de commencer, attendez quelques minutes avant de démarrer le groupe. Certaines coupures sont courtes et ne nécessitent pas d’utilisation immédiate.",
    },
  ],

  general: [
    {
      id: "g1",
      title: "Fixer un objectif mensuel de réduction",
      impact: "high",
      saving: 0,
      effort: "medium",
      icon: "🎯",
      tag: "Objectif",
      detail:
        "Un objectif clair comme réduire ses émissions de 10% par mois permet de suivre les progrès dans l’historique CarbonZero.",
    },
    {
      id: "g2",
      title: "Suivre régulièrement son empreinte carbone",
      impact: "medium",
      saving: 0,
      effort: "easy",
      icon: "📊",
      tag: "Général",
      detail:
        "Refaire un calcul chaque mois permet de voir si les efforts produisent réellement une baisse des émissions.",
    },
    {
      id: "g3",
      title: "Sensibiliser son entourage",
      impact: "medium",
      saving: 0,
      effort: "easy",
      icon: "🌱",
      tag: "Général",
      detail:
        "Partager les résultats avec la famille, les collègues ou les camarades peut encourager de meilleures habitudes collectives.",
    },
  ],
};

const ALL_TIPS = [
  ...TIPS_DB.electricity,
  ...TIPS_DB.transport,
  ...TIPS_DB.fuel,
  ...TIPS_DB.generator,
  ...TIPS_DB.general,
];

const IMPACT_STYLES = {
  high: { bg: "#dcfce7", color: "#14532d", label: "Impact élevé" },
  medium: { bg: "#fef9c3", color: "#713f12", label: "Impact moyen" },
  low: {
    bg: "rgba(255,255,255,0.08)",
    color: "#9ca3af",
    label: "Impact faible",
  },
};

const EFFORT_STYLES = {
  easy: { color: "#22c55e", label: "Facile" },
  medium: { color: "#f59e0b", label: "Moyen" },
  hard: { color: "#ef4444", label: "Difficile" },
};

/* ───────────── HELPERS ───────────── */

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

function normalizeEmission(item, index) {
  return {
    id: item._id || item.id || index,
    userEmail: item.userEmail || "",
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

function getValue(item, key) {
  if (key === "electricity") {
    return Number(item.electricityCO2 || 0);
  }

  if (key === "transport") {
    return Number(item.transportCO2 || 0);
  }

  if (key === "fuel") {
    return Number(item.fuelCO2 || 0);
  }

  if (key === "generator") {
    return Number(item.generatorCO2 || 0);
  }

  return 0;
}

function analyzeEmissions(data) {
  if (!data.length) {
    return {
      dominant: "unknown",
      avgCO2: 0,
      profile: "unknown",
      totalCO2: 0,
      totalElec: 0,
      totalTransport: 0,
      totalFuel: 0,
      totalGenerator: 0,
    };
  }

  const totalCO2 = data.reduce(
    (sum, item) => sum + Number(item.totalCO2 || 0),
    0
  );

  const totalElec = data.reduce(
    (sum, item) => sum + getValue(item, "electricity"),
    0
  );

  const totalTransport = data.reduce(
    (sum, item) => sum + getValue(item, "transport"),
    0
  );

  const totalFuel = data.reduce(
    (sum, item) => sum + getValue(item, "fuel"),
    0
  );

  const totalGenerator = data.reduce(
    (sum, item) => sum + getValue(item, "generator"),
    0
  );

  const sources = [
    { key: "electricity", value: totalElec },
    { key: "transport", value: totalTransport },
    { key: "fuel", value: totalFuel },
    { key: "generator", value: totalGenerator },
  ];

  const dominant = sources.sort((a, b) => b.value - a.value)[0];
  const avgCO2 = totalCO2 / data.length;

  let profile = "unknown";

  if (avgCO2 > 0 && avgCO2 <= 50) profile = "eco";
  if (avgCO2 > 50 && avgCO2 <= 150) profile = "average";
  if (avgCO2 > 150) profile = "high";

  return {
    dominant: dominant?.value > 0 ? dominant.key : "unknown",
    avgCO2,
    profile,
    totalCO2,
    totalElec,
    totalTransport,
    totalFuel,
    totalGenerator,
  };
}

function getDominantLabel(key) {
  const labels = {
    electricity: "⚡ Électricité",
    transport: "🚗 Transport",
    fuel: "⛽ Carburant",
    generator: "⚙️ Groupe électrogène",
    unknown: "Non défini",
  };

  return labels[key] || "Non défini";
}

function buildLocalAIResponse(question, analysis, generatorResult, user) {
  const q = question.toLowerCase();

  if (!question.trim()) {
    return "Posez-moi une question sur vos émissions, votre poste dominant ou votre plan d’action.";
  }

  if (
    q.includes("carbonzero") ||
    q.includes("carbone zero") ||
    q.includes("c'est quoi") ||
    q.includes("c est quoi") ||
    q.includes("sert")
  ) {
    return (
      "CarbonZero est une application web qui aide à calculer, suivre et réduire les émissions de CO₂. " +
      "Elle transforme des données simples comme les kWh, les kilomètres, les litres de carburant ou l’usage du groupe électrogène en indicateurs carbone compréhensibles. " +
      "Elle sert à sensibiliser, analyser les postes les plus polluants et proposer des solutions adaptées."
    );
  }

  if (
    q.includes("cameroun") ||
    q.includes("douala") ||
    q.includes("yaounde") ||
    q.includes("afrique")
  ) {
    return (
      "CarbonZero peut aider le Cameroun parce que le pays connaît des enjeux liés à l’électricité, aux délestages, au transport urbain et à l’utilisation des groupes électrogènes. " +
      "L’application permet aux ménages, étudiants, entreprises et administrations de mieux comprendre leurs émissions, de suivre leurs progrès et de réduire leur dépendance au carburant."
    );
  }

  if (
    q.includes("calcul") ||
    q.includes("co2") ||
    q.includes("formule") ||
    q.includes("emission")
  ) {
    return (
      "Le calcul CO₂ se fait en multipliant une donnée d’activité par un facteur d’émission. " +
      "Dans CarbonZero, l’électricité dépend des kWh, le transport dépend des kilomètres, le carburant dépend des litres consommés et le groupe électrogène dépend des heures d’utilisation et du carburant. " +
      `Pour ${user?.role === "admin" ? "les données visibles par l’admin" : "votre compte"}, la moyenne actuelle est de ${analysis.avgCO2.toFixed(
        1
      )} kg CO₂ par calcul.`
    );
  }

  if (analysis.profile === "unknown") {
    return "Je n’ai pas encore assez de données. Faites d’abord un nouveau calcul carbone afin que je puisse analyser vos résultats et générer des recommandations personnalisées.";
  }

  if (q.includes("transport")) {
    return "Pour réduire les émissions liées au transport, commencez par regrouper vos déplacements, marcher pour les petits trajets, utiliser les transports collectifs quand c’est possible et limiter les trajets non essentiels.";
  }

  if (
    q.includes("électricité") ||
    q.includes("electricite") ||
    q.includes("courant")
  ) {
    return "Pour réduire l’électricité, vous pouvez éteindre les appareils en veille, utiliser des ampoules LED, limiter la climatisation et suivre vos consommations chaque mois dans CarbonZero.";
  }

  if (q.includes("carburant") || q.includes("essence") || q.includes("diesel")) {
    return "Pour réduire le carburant, adoptez une conduite souple, vérifiez la pression des pneus, entretenez le moteur et évitez de laisser le moteur tourner inutilement.";
  }

  if (
    q.includes("groupe") ||
    q.includes("délestage") ||
    q.includes("delestage")
  ) {
    if (generatorResult) {
      return `Votre dernier résultat de groupe électrogène indique environ ${
        generatorResult.co2 || 0
      } kg CO₂. Utilisez le groupe uniquement pour les besoins essentiels et évitez de le démarrer pour les coupures très courtes.`;
    }

    return "Pour les délestages, évitez de démarrer directement le groupe électrogène. Attendez quelques minutes, priorisez les équipements essentiels et envisagez une solution solaire ou batterie si possible.";
  }

  if (q.includes("plan") || q.includes("action")) {
    return "Plan d’action proposé : semaine 1, suivez vos consommations ; semaine 2, réduisez votre poste dominant ; semaine 3, appliquez deux recommandations ; semaine 4, refaites un calcul et comparez avec l’historique.";
  }

  if (
    q.includes("solution") ||
    q.includes("reduire") ||
    q.includes("réduire") ||
    q.includes("ameliorer") ||
    q.includes("améliorer")
  ) {
    return `Votre poste prioritaire est ${getDominantLabel(
      analysis.dominant
    )}. Commencez par appliquer les actions prioritaires affichées sur cette page, puis refaites un calcul pour voir si vos émissions baissent.`;
  }

  return `Votre moyenne actuelle est de ${analysis.avgCO2.toFixed(
    1
  )} kg CO₂ par calcul. Votre poste prioritaire est ${getDominantLabel(
    analysis.dominant
  )}. Commencez par appliquer les actions prioritaires affichées sur cette page.`;
}

/* ───────────── COMPONENT ───────────── */

function Recommendations() {
  const navigate = useNavigate();
  const user = readJSON("user", null);

  const generatorResult =
    readJSON(getUserStorageKey("lastGeneratorResult"), null) ||
    readJSON("lastGeneratorResult", null);

  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [backendError, setBackendError] = useState("");

  const [filter, setFilter] = useState("all");
  const [done, setDone] = useState(() => readJSON(getUserStorageKey("czDone"), []));
  const [expanded, setExpanded] = useState(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [input, setInput] = useState("");

  useEffect(() => {
    const fetchRecommendationsData = async () => {
      try {
        setLoading(true);
        setBackendError("");

        const response = await fetch(`${API_URL}/api/emissions?${getUserQuery()}`);

        if (!response.ok) {
          throw new Error("Impossible de charger les données MongoDB.");
        }

        const data = await response.json();

        const normalized = Array.isArray(data)
          ? data.map((item, index) => normalizeEmission(item, index))
          : [];

        setHistory(normalized);
      } catch (error) {
        console.error(error);

        const localHistory = readUserHistory().map((item, index) =>
          normalizeEmission(item, index)
        );

        setHistory(localHistory);
        setBackendError(
          "Le backend est indisponible. Les recommandations locales du compte sont affichées."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchRecommendationsData();
  }, []);

  const analysis = useMemo(() => analyzeEmissions(history), [history]);

  const [chatMsgs, setChatMsgs] = useState([
    {
      role: "ai",
      text: "Bonjour, je suis CarbonZero AI. Je peux analyser vos calculs et vous proposer des actions pour réduire vos émissions.",
    },
  ]);

  useEffect(() => {
    setChatMsgs([
      {
        role: "ai",
        text:
          analysis.profile === "unknown"
            ? "Bonjour, je suis CarbonZero AI. Faites d’abord un calcul carbone pour recevoir des conseils personnalisés."
            : `Bonjour, je suis CarbonZero AI. Votre poste prioritaire semble être ${getDominantLabel(
                analysis.dominant
              )}. Je peux vous aider à réduire vos émissions.`,
      },
    ]);
  }, [analysis.profile, analysis.dominant]);

  const categories = [
    { id: "all", label: "Toutes" },
    { id: "electricity", label: "Électricité" },
    { id: "transport", label: "Transport" },
    { id: "fuel", label: "Carburant" },
    { id: "generator", label: "Groupe électrogène" },
    { id: "general", label: "Général" },
  ];

  const tips = useMemo(() => {
    if (filter !== "all") {
      return ALL_TIPS.filter((tip) => {
        if (filter === "electricity") return tip.tag === "Électricité";
        if (filter === "transport") return tip.tag === "Transport";
        if (filter === "fuel") return tip.tag === "Carburant";
        if (filter === "generator") return tip.tag === "Groupe électrogène";
        if (filter === "general") {
          return tip.tag === "Général" || tip.tag === "Objectif";
        }
        return true;
      });
    }

    if (analysis.dominant && TIPS_DB[analysis.dominant]) {
      const priorityTips = TIPS_DB[analysis.dominant];

      const otherTips = ALL_TIPS.filter(
        (tip) => !priorityTips.find((priority) => priority.id === tip.id)
      );

      return [...priorityTips, ...otherTips];
    }

    return ALL_TIPS;
  }, [filter, analysis.dominant]);

  const totalSaving = done.reduce((sum, id) => {
    const tip = ALL_TIPS.find((item) => item.id === id);
    return sum + Number(tip?.saving || 0);
  }, 0);

  const progress = Math.round((done.length / ALL_TIPS.length) * 100);

  const profileMessage = {
    eco: {
      icon: "🌿",
      title: "Profil éco-responsable",
      text: "Vos émissions moyennes sont maîtrisées. L’objectif est maintenant de maintenir vos efforts et d’améliorer progressivement vos habitudes.",
      color: "#22c55e",
    },
    average: {
      icon: "⚡",
      title: "Profil moyen",
      text: "Votre empreinte est modérée. Quelques actions ciblées peuvent produire une amélioration visible dans votre historique.",
      color: "#f59e0b",
    },
    high: {
      icon: "🔴",
      title: "Profil à fort impact",
      text: "Vos émissions sont élevées. Il est conseillé de commencer par le poste dominant afin d’obtenir une réduction rapide.",
      color: "#ef4444",
    },
    unknown: {
      icon: "📊",
      title: "Profil non défini",
      text: "Faites un premier calcul carbone pour générer des recommandations personnalisées.",
      color: "#9ca3af",
    },
  }[analysis.profile];

  const toggleDone = (id) => {
    const next = done.includes(id)
      ? done.filter((item) => item !== id)
      : [...done, id];

    setDone(next);
    localStorage.setItem(getUserStorageKey("czDone"), JSON.stringify(next));
  };

  const sendMessage = () => {
    if (!input.trim()) return;

    const question = input.trim();
    const response = buildLocalAIResponse(
      question,
      analysis,
      generatorResult,
      user
    );

    setChatMsgs((previous) => [
      ...previous,
      { role: "user", text: question },
      { role: "ai", text: response },
    ]);

    setInput("");
  };

  const resetActions = () => {
    const confirmReset = window.confirm(
      "Voulez-vous réinitialiser les actions complétées ?"
    );

    if (confirmReset) {
      setDone([]);
      localStorage.removeItem(getUserStorageKey("czDone"));
    }
  };

  return (
    <div style={s.page}>
      {chatOpen && (
        <div style={s.chatPanel}>
          <div style={s.chatHeader}>
            <div style={s.chatTitleWrap}>
              <div style={s.aiDot}></div>
              <span style={s.chatTitle}>CarbonZero AI</span>
            </div>

            <button style={s.closeBtn} onClick={() => setChatOpen(false)}>
              ✕
            </button>
          </div>

          <div style={s.chatMessages}>
            {chatMsgs.map((message, index) => (
              <div
                key={index}
                style={{
                  display: "flex",
                  justifyContent:
                    message.role === "user" ? "flex-end" : "flex-start",
                  marginBottom: 10,
                }}
              >
                <div
                  style={{
                    ...s.chatBubble,
                    ...(message.role === "user" ? s.userBubble : s.aiBubble),
                  }}
                >
                  {message.text}
                </div>
              </div>
            ))}
          </div>

          <div style={s.chatInput}>
            <input
              style={s.chatInputField}
              placeholder="Ex : comment réduire mon transport ?"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => event.key === "Enter" && sendMessage()}
            />

            <button style={s.chatSend} onClick={sendMessage}>
              ↑
            </button>
          </div>
        </div>
      )}

      <header style={s.header}>
        <div>
          <span style={s.eyebrow}>Plan d’action personnalisé</span>

          <h1 style={s.h1}>Recommandations CarbonZero</h1>

          <p style={s.sub}>
            Actions prioritaires générées selon vos résultats carbone, votre
            poste dominant et le contexte énergétique local.
          </p>

          {user?.role === "admin" ? (
            <p style={s.adminInfo}>
              Mode administrateur : recommandations basées sur tous les calculs.
            </p>
          ) : (
            <p style={s.userInfo}>
              Mode utilisateur : recommandations basées sur vos calculs.
            </p>
          )}

          {loading && (
            <p style={s.infoText}>Chargement des recommandations MongoDB...</p>
          )}

          {backendError && <p style={s.warningText}>{backendError}</p>}
        </div>

        <div style={s.headerActions}>
          <button style={s.btnGhost} onClick={() => navigate("/dashboard")}>
            ← Dashboard
          </button>

          <button style={s.btnAI} onClick={() => setChatOpen((value) => !value)}>
            🤖 Assistant IA
          </button>
        </div>
      </header>

      <section
        style={{
          ...s.profileBanner,
          borderColor: `${profileMessage.color}55`,
        }}
      >
        <span style={s.profileIcon}>{profileMessage.icon}</span>

        <div style={{ flex: 1 }}>
          <h2 style={s.profileTitle}>
            Profil :{" "}
            <span style={{ color: profileMessage.color }}>
              {profileMessage.title}
            </span>
          </h2>

          <p style={s.profileText}>{profileMessage.text}</p>
        </div>

        <div style={s.profileScore}>
          <strong>{analysis.avgCO2.toFixed(1)} kg</strong>
          <span>moyenne CO₂</span>
        </div>
      </section>

      <section style={s.progressRow}>
        <div style={s.progressCard}>
          <div style={s.progressTop}>
            <span>Actions complétées</span>
            <strong>
              {done.length} / {ALL_TIPS.length}
            </strong>
          </div>

          <div style={s.progressTrack}>
            <div style={{ ...s.progressFill, width: `${progress}%` }} />
          </div>

          <small>{progress}% du plan d’action réalisé</small>
        </div>

        <div style={s.progressCard}>
          <span style={s.metricLabel}>Économies potentielles</span>
          <strong style={s.metricValue}>{totalSaving} kg</strong>
          <small>CO₂ / mois si les actions sont appliquées</small>
        </div>

        <div style={s.progressCard}>
          <span style={s.metricLabel}>Poste prioritaire</span>
          <strong style={s.prioritySource}>
            {getDominantLabel(analysis.dominant)}
          </strong>
          <small>source dominante détectée</small>
        </div>
      </section>

      <section style={s.tabGroup}>
        {categories.map((category) => (
          <button
            key={category.id}
            style={{
              ...s.tab,
              ...(filter === category.id ? s.tabActive : {}),
            }}
            onClick={() => setFilter(category.id)}
          >
            {category.label}
          </button>
        ))}
      </section>

      <section style={s.tipsGrid}>
        {tips.map((tip) => {
          const impact = IMPACT_STYLES[tip.impact];
          const effort = EFFORT_STYLES[tip.effort];
          const isDone = done.includes(tip.id);
          const isExpanded = expanded === tip.id;

          const isPriority =
            analysis.dominant !== "unknown" &&
            TIPS_DB[analysis.dominant]?.some((item) => item.id === tip.id);

          return (
            <article
              key={tip.id}
              style={{
                ...s.tipCard,
                opacity: isDone ? 0.62 : 1,
                borderColor: isDone
                  ? "rgba(34,197,94,0.35)"
                  : isPriority
                  ? "rgba(34,197,94,0.42)"
                  : "rgba(255,255,255,0.08)",
              }}
            >
              {isPriority && !isDone && (
                <div style={s.priorityBadge}>⭐ Prioritaire</div>
              )}

              <div style={s.tipHeader}>
                <div style={s.tipLeft}>
                  <div style={s.tipIcon}>{tip.icon}</div>

                  <div style={{ flex: 1 }}>
                    <h2
                      style={{
                        ...s.tipTitle,
                        textDecoration: isDone ? "line-through" : "none",
                        color: isDone ? "#6b7280" : "white",
                      }}
                    >
                      {tip.title}
                    </h2>

                    <div style={s.badgeRow}>
                      <span
                        style={{
                          ...s.badge,
                          background: impact.bg,
                          color: impact.color,
                        }}
                      >
                        {impact.label}
                      </span>

                      <span
                        style={{
                          ...s.badge,
                          background: "rgba(255,255,255,0.07)",
                          color: effort.color,
                        }}
                      >
                        {effort.label}
                      </span>

                      <span style={s.tagBadge}>{tip.tag}</span>
                    </div>
                  </div>
                </div>

                <div style={s.tipActions}>
                  <button
                    style={s.iconBtn}
                    onClick={() => setExpanded(isExpanded ? null : tip.id)}
                  >
                    {isExpanded ? "▲" : "▼"}
                  </button>

                  <button
                    style={{
                      ...s.iconBtn,
                      background: isDone
                        ? "rgba(34,197,94,0.18)"
                        : "rgba(255,255,255,0.06)",
                      color: isDone ? "#22c55e" : "#9ca3af",
                    }}
                    onClick={() => toggleDone(tip.id)}
                  >
                    {isDone ? "✓" : "○"}
                  </button>
                </div>
              </div>

              {tip.saving > 0 && (
                <div style={s.savingRow}>
                  <span>Économie estimée</span>
                  <strong>-{tip.saving} kg CO₂ / mois</strong>
                </div>
              )}

              {isExpanded && (
                <div style={s.tipDetail}>
                  <p>{tip.detail}</p>
                </div>
              )}
            </article>
          );
        })}
      </section>

      <footer style={s.footer}>
        <button style={s.footerLink} onClick={() => navigate("/dashboard")}>
          ← Dashboard
        </button>

        <button style={s.footerLink} onClick={() => navigate("/reports")}>
          Voir les rapports →
        </button>

        {done.length > 0 && (
          <button style={s.footerDanger} onClick={resetActions}>
            Réinitialiser actions
          </button>
        )}
      </footer>
    </div>
  );
}

/* ───────────── STYLES ───────────── */

const s = {
  page: {
    minHeight: "100vh",
    padding: "34px",
    background: "#07130f",
    color: "white",
    display: "flex",
    flexDirection: "column",
    gap: 18,
    fontFamily: "Arial, sans-serif",
    position: "relative",
  },

  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 18,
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

  h1: {
    fontSize: 34,
    margin: "0 0 8px",
    fontWeight: "800",
  },

  sub: {
    color: "#9ca3af",
    lineHeight: 1.7,
    maxWidth: 720,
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

  btnGhost: {
    padding: "12px 16px",
    borderRadius: 14,
    border: "1px solid rgba(255,255,255,0.12)",
    background: "#10251b",
    color: "white",
    fontWeight: "700",
    cursor: "pointer",
  },

  btnAI: {
    padding: "12px 18px",
    borderRadius: 14,
    border: "none",
    background: "linear-gradient(135deg,#16a34a,#22c55e)",
    color: "#052e16",
    fontWeight: "800",
    cursor: "pointer",
  },

  profileBanner: {
    background:
      "linear-gradient(135deg, rgba(34,197,94,0.14), rgba(6,78,59,0.45))",
    border: "1px solid",
    borderRadius: 24,
    padding: 22,
    display: "flex",
    alignItems: "center",
    gap: 16,
    flexWrap: "wrap",
  },

  profileIcon: {
    fontSize: 32,
  },

  profileTitle: {
    margin: "0 0 6px",
    fontSize: 18,
  },

  profileText: {
    margin: 0,
    color: "#d1d5db",
    lineHeight: 1.6,
  },

  profileScore: {
    minWidth: 130,
    padding: 16,
    borderRadius: 18,
    background: "rgba(255,255,255,0.06)",
    display: "flex",
    flexDirection: "column",
    textAlign: "right",
  },

  progressRow: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: 14,
  },

  progressCard: {
    background: "#10251b",
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: 18,
    padding: 18,
  },

  progressTop: {
    display: "flex",
    justifyContent: "space-between",
    marginBottom: 10,
    color: "#d1d5db",
  },

  progressTrack: {
    height: 8,
    borderRadius: 999,
    background: "rgba(255,255,255,0.08)",
    overflow: "hidden",
    marginBottom: 8,
  },

  progressFill: {
    height: "100%",
    background: "#22c55e",
    borderRadius: 999,
    transition: "width 0.5s ease",
  },

  metricLabel: {
    display: "block",
    color: "#9ca3af",
    marginBottom: 6,
  },

  metricValue: {
    display: "block",
    fontSize: 27,
    color: "#22c55e",
  },

  prioritySource: {
    display: "block",
    fontSize: 18,
    color: "white",
  },

  tabGroup: {
    display: "flex",
    gap: 6,
    background: "#10251b",
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: 16,
    padding: 6,
    flexWrap: "wrap",
  },

  tab: {
    padding: "9px 15px",
    borderRadius: 11,
    border: "none",
    background: "transparent",
    color: "#9ca3af",
    cursor: "pointer",
    fontWeight: "700",
  },

  tabActive: {
    background: "rgba(34,197,94,0.16)",
    color: "#22c55e",
  },

  tipsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
    gap: 16,
  },

  tipCard: {
    background: "#10251b",
    border: "1px solid",
    borderRadius: 22,
    padding: 20,
    display: "flex",
    flexDirection: "column",
    gap: 12,
    color: "white",
    position: "relative",
  },

  priorityBadge: {
    position: "absolute",
    top: 0,
    right: 18,
    background: "rgba(34,197,94,0.18)",
    color: "#22c55e",
    fontSize: 11,
    fontWeight: "800",
    padding: "4px 12px",
    borderRadius: "0 0 10px 10px",
  },

  tipHeader: {
    display: "flex",
    justifyContent: "space-between",
    gap: 12,
  },

  tipLeft: {
    display: "flex",
    gap: 13,
    alignItems: "flex-start",
    flex: 1,
  },

  tipIcon: {
    fontSize: 25,
    flexShrink: 0,
  },

  tipTitle: {
    fontSize: 16,
    margin: "0 0 8px",
  },

  badgeRow: {
    display: "flex",
    gap: 7,
    flexWrap: "wrap",
  },

  badge: {
    fontSize: 12,
    fontWeight: "700",
    padding: "4px 9px",
    borderRadius: 999,
  },

  tagBadge: {
    fontSize: 12,
    fontWeight: "700",
    padding: "4px 9px",
    borderRadius: 999,
    background: "rgba(255,255,255,0.07)",
    color: "#9ca3af",
  },

  tipActions: {
    display: "flex",
    gap: 7,
  },

  iconBtn: {
    width: 33,
    height: 33,
    borderRadius: 10,
    border: "1px solid rgba(255,255,255,0.1)",
    background: "rgba(255,255,255,0.06)",
    color: "#9ca3af",
    cursor: "pointer",
    fontWeight: "800",
  },

  savingRow: {
    display: "flex",
    justifyContent: "space-between",
    gap: 10,
    paddingTop: 10,
    borderTop: "1px solid rgba(255,255,255,0.07)",
    color: "#9ca3af",
  },

  tipDetail: {
    background: "rgba(255,255,255,0.05)",
    borderRadius: 15,
    padding: 14,
    color: "#d1d5db",
    lineHeight: 1.7,
  },

  footer: {
    display: "flex",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 10,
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

  footerDanger: {
    background: "transparent",
    border: "none",
    color: "#ef4444",
    fontSize: 14,
    fontWeight: "800",
    cursor: "pointer",
  },

  chatPanel: {
    position: "fixed",
    bottom: 24,
    right: 24,
    width: 380,
    height: 500,
    background: "#10251b",
    border: "1px solid rgba(34,197,94,0.35)",
    borderRadius: 22,
    display: "flex",
    flexDirection: "column",
    zIndex: 999,
    overflow: "hidden",
    boxShadow: "0 25px 70px rgba(0,0,0,0.5)",
  },

  chatHeader: {
    padding: "15px 17px",
    borderBottom: "1px solid rgba(255,255,255,0.08)",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },

  chatTitleWrap: {
    display: "flex",
    alignItems: "center",
    gap: 10,
  },

  aiDot: {
    width: 9,
    height: 9,
    borderRadius: "50%",
    background: "#22c55e",
    boxShadow: "0 0 8px #22c55e",
  },

  chatTitle: {
    fontWeight: "800",
  },

  closeBtn: {
    background: "transparent",
    border: "none",
    color: "#9ca3af",
    cursor: "pointer",
    fontSize: 18,
  },

  chatMessages: {
    flex: 1,
    overflowY: "auto",
    padding: "15px",
  },

  chatBubble: {
    maxWidth: "84%",
    padding: "11px 14px",
    fontSize: 13,
    lineHeight: 1.6,
  },

  userBubble: {
    borderRadius: "16px 16px 4px 16px",
    background: "#22c55e",
    color: "#052e16",
    fontWeight: "700",
  },

  aiBubble: {
    borderRadius: "16px 16px 16px 4px",
    background: "rgba(255,255,255,0.07)",
    color: "white",
  },

  chatInput: {
    display: "flex",
    gap: 9,
    padding: "12px 15px",
    borderTop: "1px solid rgba(255,255,255,0.08)",
  },

  chatInputField: {
    flex: 1,
    background: "rgba(255,255,255,0.06)",
    border: "1px solid rgba(255,255,255,0.1)",
    borderRadius: 12,
    padding: "10px 13px",
    color: "white",
    outline: "none",
  },

  chatSend: {
    width: 38,
    height: 38,
    borderRadius: 12,
    border: "none",
    background: "#22c55e",
    color: "#052e16",
    fontWeight: "800",
    cursor: "pointer",
  },
};

export default Recommendations;