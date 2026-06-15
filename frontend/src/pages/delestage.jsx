import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

const CITY_DISTRICTS = {
  Douala: ["Akwa", "Bonamoussadi", "Makepe", "Bepanda", "Deido", "Bonaberi", "Logbessou", "Japoma", "Ndokoti"],
  Yaoundé: ["Melen", "Bastos", "Biyem-Assi", "Essos", "Emana", "Mokolo", "Mvog-Mbi", "Odza"],
  Bafoussam: ["Djeleng", "Kamkop", "Tamja", "Banengo"],
  Garoua: ["Plateau", "Poumpoumré", "Boulai", "Laindé"],
  Maroua: ["Domayo", "Pitoaré", "Doualaré", "Kongola"],
};

function readJSON(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value ?? fallback;
  } catch {
    return fallback;
  }
}

function Delestage() {
  const navigate = useNavigate();
  const profile = readJSON("carbonProfile", null);

  const [form, setForm] = useState({
    city: profile?.city || "Douala",
    district: "",
    status: "Coupure en cours",
    startTime: "",
    endTime: "",
    intensity: "Moyenne",
    comment: "",
  });

  const [reports, setReports] = useState(() => readJSON("outageReports", []));
  const [message, setMessage] = useState("");

  const currentDistricts = CITY_DISTRICTS[form.city] || [];

  const stats = useMemo(() => {
    const ongoing = reports.filter((item) => item.status === "Coupure en cours").length;
    const restored = reports.filter((item) => item.status === "Courant revenu").length;

    const areas = reports.reduce((acc, item) => {
      const key = `${item.city} - ${item.district}`;
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {});

    const topArea = Object.entries(areas).sort((a, b) => b[1] - a[1])[0]?.[0] || "Aucune zone";

    return {
      total: reports.length,
      ongoing,
      restored,
      topArea,
    };
  }, [reports]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    if (name === "city") {
      setForm({
        ...form,
        city: value,
        district: "",
      });
      return;
    }

    setForm({
      ...form,
      [name]: value,
    });
  };

  const addReport = (e) => {
    e.preventDefault();

    if (!form.city || !form.district || !form.startTime) {
      setMessage("Veuillez renseigner la ville, le quartier et l’heure de début.");
      return;
    }

    if (form.status === "Courant revenu" && !form.endTime) {
      setMessage("Veuillez indiquer l’heure de retour du courant.");
      return;
    }

    const id = Date.now();

    const newReport = {
      id,
      ...form,
      createdAt: new Date().toISOString(),
    };

    const updatedReports = [newReport, ...reports];
    setReports(updatedReports);
    localStorage.setItem("outageReports", JSON.stringify(updatedReports));

    const oldNotifications = readJSON("carbonNotifications", []);

    const newNotification = {
      id,
      type: "delestage",
      title: "Nouvelle alerte délestage",
      message: `${form.city} - ${form.district} : ${form.status} depuis ${form.startTime}`,
      city: form.city,
      district: form.district,
      status: form.status,
      read: false,
      createdAt: new Date().toISOString(),
    };

    localStorage.setItem(
      "carbonNotifications",
      JSON.stringify([newNotification, ...oldNotifications])
    );

    setMessage("Signalement enregistré et notification créée ✅");

    setForm({
      city: form.city,
      district: "",
      status: "Coupure en cours",
      startTime: "",
      endTime: "",
      intensity: "Moyenne",
      comment: "",
    });

    setTimeout(() => setMessage(""), 2500);
  };

  const deleteReport = (id) => {
    const updatedReports = reports.filter((item) => item.id !== id);
    setReports(updatedReports);
    localStorage.setItem("outageReports", JSON.stringify(updatedReports));
  };

  const clearReports = () => {
    const confirmClear = window.confirm("Voulez-vous vraiment supprimer tous les signalements ?");
    if (!confirmClear) return;

    setReports([]);
    localStorage.removeItem("outageReports");
  };

  const formatDate = (dateValue) => {
    if (!dateValue) return "Date inconnue";

    try {
      return new Date(dateValue).toLocaleDateString("fr-FR", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return "Date inconnue";
    }
  };

  const getDurationText = (item) => {
    if (item.status === "Coupure en cours") return `Depuis ${item.startTime}`;
    if (item.endTime) return `${item.startTime} → ${item.endTime}`;
    return `Début : ${item.startTime}`;
  };

  return (
    <div style={styles.page}>
      <header style={styles.header}>
        <div>
          <span style={styles.eyebrow}>Alerte communautaire</span>
          <h1 style={styles.title}>Délestage intelligent</h1>
          <p style={styles.subtitle}>
            Signalez les coupures d’électricité par ville et quartier afin d’aider les utilisateurs à mieux gérer l’usage du groupe électrogène.
          </p>
        </div>

        <div style={styles.headerActions}>
          <button style={styles.btnGhost} onClick={() => navigate("/dashboard")}>
            ← Dashboard
          </button>

          <button style={styles.btnPrimary} onClick={() => navigate("/new-calculation")}>
            Calculer CO₂
          </button>
        </div>
      </header>

      {message && <div style={styles.message}>{message}</div>}

      <section style={styles.hero}>
        <div>
          <h2 style={styles.heroTitle}>Module adapté au contexte camerounais</h2>
          <p style={styles.heroText}>
            Les délestages peuvent pousser les ménages et entreprises à utiliser des groupes électrogènes. Cette page aide à suivre les coupures et à réduire l’usage inutile du carburant.
          </p>
        </div>

        <div style={styles.heroBadge}>
          <span>Statut actuel</span>
          <strong>{stats.ongoing > 0 ? `${stats.ongoing} coupure(s)` : "Stable"}</strong>
        </div>
      </section>

      <section style={styles.statsGrid}>
        <StatCard label="Signalements" value={stats.total} sub="enregistrés" accent="#22c55e" />
        <StatCard label="Coupures en cours" value={stats.ongoing} sub="à surveiller" accent="#ef4444" />
        <StatCard label="Courant revenu" value={stats.restored} sub="clôturés" accent="#38bdf8" />
        <StatCard label="Zone fréquente" value={stats.topArea} sub="la plus signalée" accent="#f59e0b" />
      </section>

      <div style={styles.layout}>
        <form style={styles.card} onSubmit={addReport}>
          <h2 style={styles.cardTitle}>Signaler une coupure</h2>

          <div style={styles.formGrid}>
            <Field label="Ville">
              <select style={styles.input} name="city" value={form.city} onChange={handleChange}>
                {Object.keys(CITY_DISTRICTS).map((city) => (
                  <option key={city}>{city}</option>
                ))}
              </select>
            </Field>

            <Field label="Quartier">
              <select style={styles.input} name="district" value={form.district} onChange={handleChange}>
                <option value="">Choisir un quartier</option>
                {currentDistricts.map((district) => (
                  <option key={district} value={district}>
                    {district}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Statut">
              <select style={styles.input} name="status" value={form.status} onChange={handleChange}>
                <option>Coupure en cours</option>
                <option>Courant revenu</option>
              </select>
            </Field>

            <Field label="Intensité">
              <select style={styles.input} name="intensity" value={form.intensity} onChange={handleChange}>
                <option>Faible</option>
                <option>Moyenne</option>
                <option>Forte</option>
              </select>
            </Field>

            <Field label="Heure de début">
              <input style={styles.input} type="time" name="startTime" value={form.startTime} onChange={handleChange} />
            </Field>

            <Field label="Heure de retour">
              <input
                style={styles.input}
                type="time"
                name="endTime"
                value={form.endTime}
                onChange={handleChange}
                disabled={form.status !== "Courant revenu"}
              />
            </Field>

            <div style={{ gridColumn: "1 / -1" }}>
              <label style={styles.label}>Commentaire</label>
              <textarea
                style={styles.textarea}
                name="comment"
                value={form.comment}
                onChange={handleChange}
                placeholder="Ex : coupure fréquente depuis ce matin..."
              />
            </div>
          </div>

          <div style={styles.actions}>
            <button type="submit" style={styles.btnPrimary}>
              Enregistrer le signalement
            </button>

            <button type="button" style={styles.btnGhost} onClick={clearReports}>
              Effacer les signalements
            </button>
          </div>
        </form>

        <aside style={styles.card}>
          <h2 style={styles.cardTitle}>Conseil CarbonZero</h2>

          <Tip title="⚙️ Groupe électrogène">
            Avant de démarrer un groupe électrogène, attendez quelques minutes pour vérifier si la coupure est courte.
          </Tip>

          <Tip title="🔋 Réduction CO₂">
            Moins le groupe fonctionne, moins vous consommez de carburant et moins vous émettez de CO₂.
          </Tip>

          <Tip title="🔔 Notifications">
            Chaque signalement crée une notification locale visible dans le Dashboard.
          </Tip>

          <button style={styles.fullBtn} onClick={() => navigate("/new-calculation")}>
            Calculer l’impact du groupe
          </button>
        </aside>
      </div>

      <section style={styles.card}>
        <div style={styles.listHeader}>
          <h2 style={styles.cardTitle}>Signalements récents</h2>
          <span style={styles.listCount}>{reports.length} élément(s)</span>
        </div>

        {reports.length === 0 ? (
          <div style={styles.emptyState}>
            <div style={styles.emptyIcon}>🔔</div>
            <h3>Aucun signalement pour le moment</h3>
            <p>Ajoutez un premier signalement pour alimenter la liste des coupures.</p>
          </div>
        ) : (
          <div style={styles.reportsGrid}>
            {reports.map((item) => (
              <article key={item.id} style={styles.reportCard}>
                <div style={styles.reportTop}>
                  <div>
                    <h3 style={styles.reportTitle}>{item.city} - {item.district}</h3>
                    <p style={styles.reportDate}>{formatDate(item.createdAt)}</p>
                  </div>

                  <span
                    style={{
                      ...styles.statusBadge,
                      ...(item.status === "Coupure en cours" ? styles.statusRed : styles.statusGreen),
                    }}
                  >
                    {item.status}
                  </span>
                </div>

                <div style={styles.reportInfo}>
                  <InfoLine label="Durée" value={getDurationText(item)} />
                  <InfoLine label="Intensité" value={item.intensity} />
                  <InfoLine label="Ville" value={item.city} />
                  <InfoLine label="Quartier" value={item.district} />
                </div>

                {item.comment && (
                  <div style={styles.commentBox}>
                    <strong>Commentaire</strong>
                    <p>{item.comment}</p>
                  </div>
                )}

                <button style={styles.deleteBtn} onClick={() => deleteReport(item.id)}>
                  Supprimer
                </button>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <label style={styles.label}>{label}</label>
      {children}
    </div>
  );
}

function Tip({ title, children }) {
  return (
    <div style={styles.tipBox}>
      <h3>{title}</h3>
      <p>{children}</p>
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

function InfoLine({ label, value }) {
  return (
    <div style={styles.infoLine}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

const styles = {
  page: { minHeight: "100vh", padding: 34, background: "#07130f", color: "white", fontFamily: "Arial, sans-serif" },
  header: { display: "flex", justifyContent: "space-between", gap: 18, flexWrap: "wrap", marginBottom: 18 },
  eyebrow: { color: "#22c55e", textTransform: "uppercase", letterSpacing: "1.5px", fontWeight: "800", fontSize: 12 },
  title: { margin: "6px 0", fontSize: 34, fontWeight: "800" },
  subtitle: { color: "#9ca3af", maxWidth: 720, lineHeight: 1.7 },
  headerActions: { display: "flex", gap: 10, height: "fit-content", flexWrap: "wrap" },
  message: { padding: 14, borderRadius: 16, background: "rgba(34,197,94,0.14)", color: "#22c55e", fontWeight: "800", marginBottom: 16 },
  hero: { background: "linear-gradient(135deg, rgba(34,197,94,0.18), rgba(6,78,59,0.55))", border: "1px solid rgba(34,197,94,0.25)", borderRadius: 24, padding: 24, display: "flex", justifyContent: "space-between", gap: 18, flexWrap: "wrap", marginBottom: 18 },
  heroTitle: { margin: "0 0 8px", fontSize: 24 },
  heroText: { color: "#d1d5db", lineHeight: 1.7, maxWidth: 760, margin: 0 },
  heroBadge: { padding: "14px 18px", borderRadius: 18, background: "#dcfce7", color: "#14532d", display: "flex", flexDirection: "column", gap: 5, height: "fit-content", fontWeight: "800" },
  statsGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 14, marginBottom: 18 },
  statCard: { background: "#10251b", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 18, padding: 18 },
  statLabel: { display: "block", color: "#9ca3af", fontSize: 12, marginBottom: 8 },
  statValue: { display: "block", fontSize: 22, fontWeight: "800" },
  statSub: { display: "block", color: "#6b7280", marginTop: 6, fontSize: 12 },
  layout: { display: "grid", gridTemplateColumns: "1.25fr 0.75fr", gap: 18, marginBottom: 18 },
  card: { background: "#10251b", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 24, padding: 24, marginBottom: 18 },
  cardTitle: { margin: "0 0 18px", fontSize: 21 },
  formGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 },
  label: { display: "block", color: "#d1d5db", fontSize: 13, marginBottom: 7, fontWeight: "700" },
  input: { width: "100%", padding: "13px 14px", borderRadius: 14, border: "1px solid rgba(255,255,255,0.12)", background: "#07130f", color: "white", outline: "none", boxSizing: "border-box" },
  textarea: { width: "100%", minHeight: 95, padding: "13px 14px", borderRadius: 14, border: "1px solid rgba(255,255,255,0.12)", background: "#07130f", color: "white", outline: "none", boxSizing: "border-box", resize: "vertical" },
  actions: { display: "flex", gap: 10, marginTop: 20, flexWrap: "wrap" },
  btnPrimary: { padding: "12px 18px", borderRadius: 14, border: "none", background: "#22c55e", color: "#052e16", fontWeight: "800", cursor: "pointer" },
  btnGhost: { padding: "12px 16px", borderRadius: 14, border: "1px solid rgba(255,255,255,0.12)", background: "#10251b", color: "white", fontWeight: "700", cursor: "pointer" },
  tipBox: { padding: 16, borderRadius: 18, background: "rgba(255,255,255,0.05)", marginBottom: 12, lineHeight: 1.6, color: "#d1d5db" },
  fullBtn: { width: "100%", marginTop: 10, padding: 13, borderRadius: 14, border: "none", background: "#22c55e", color: "#052e16", fontWeight: "800", cursor: "pointer" },
  listHeader: { display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", flexWrap: "wrap" },
  listCount: { color: "#22c55e", fontWeight: "800" },
  emptyState: { textAlign: "center", padding: 35, color: "#9ca3af" },
  emptyIcon: { fontSize: 38, marginBottom: 10 },
  reportsGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))", gap: 16 },
  reportCard: { padding: 18, borderRadius: 20, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" },
  reportTop: { display: "flex", justifyContent: "space-between", gap: 12, alignItems: "flex-start", marginBottom: 14 },
  reportTitle: { margin: 0, fontSize: 18 },
  reportDate: { margin: "5px 0 0", color: "#6b7280", fontSize: 12 },
  statusBadge: { padding: "5px 10px", borderRadius: 999, fontSize: 12, fontWeight: "800", whiteSpace: "nowrap" },
  statusRed: { background: "#fee2e2", color: "#7f1d1d" },
  statusGreen: { background: "#dcfce7", color: "#14532d" },
  reportInfo: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 },
  infoLine: { padding: 12, borderRadius: 14, background: "rgba(255,255,255,0.05)", display: "flex", flexDirection: "column", gap: 5, color: "#9ca3af" },
  commentBox: { marginTop: 14, padding: 14, borderRadius: 14, background: "rgba(255,255,255,0.05)", color: "#d1d5db", lineHeight: 1.6 },
  deleteBtn: { marginTop: 14, padding: "10px 13px", borderRadius: 12, border: "1px solid rgba(239,68,68,0.45)", background: "rgba(239,68,68,0.12)", color: "#fca5a5", fontWeight: "800", cursor: "pointer" },
};

export default Delestage;