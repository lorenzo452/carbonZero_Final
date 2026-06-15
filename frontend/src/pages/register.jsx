import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import "./Auth.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";

const STEPS = ["Identité", "Sécurité", "Validation"];

export default function Register() {
  const navigate = useNavigate();

  const [step, setStep] = useState(0);

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    password: "",
    confirm: "",
  });

  const [errors, setErrors] = useState({});
  const [showPass, setShowPass] = useState(false);
  const [showConf, setShowConf] = useState(false);
  const [loading, setLoading] = useState(false);
  const [shake, setShake] = useState(false);
  const [success, setSuccess] = useState(false);

  const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  const strength = (() => {
    const p = form.password;

    if (!p) return 0;

    let score = 0;

    if (p.length >= 8) score++;
    if (/[A-Z]/.test(p)) score++;
    if (/[0-9]/.test(p)) score++;
    if (/[^A-Za-z0-9]/.test(p)) score++;

    return score;
  })();

  const strengthInfo = [
    { label: "", color: "transparent" },
    { label: "Faible", color: "#ef4444" },
    { label: "Moyen", color: "#f59e0b" },
    { label: "Bon", color: "#22c55e" },
    { label: "Excellent", color: "#38bdf8" },
  ][strength];

  const triggerShake = () => {
    setShake(true);
    setTimeout(() => setShake(false), 600);
  };

  const validateStep = (stepNumber) => {
    const e = {};

    if (stepNumber === 0) {
      if (!form.fullName.trim()) {
        e.fullName = "Le nom complet est requis.";
      } else if (form.fullName.trim().length < 3) {
        e.fullName = "Le nom doit contenir au moins 3 caractères.";
      }

      if (!form.email.trim()) {
        e.email = "L’adresse email est requise.";
      } else if (!emailRe.test(form.email.trim())) {
        e.email = "Adresse email invalide.";
      }
    }

    if (stepNumber === 1) {
      const password = form.password;
      const confirm = form.confirm;

      if (!password) {
        e.password = "Le mot de passe est requis.";
      } else if (password.length < 6) {
        e.password = "Le mot de passe doit contenir au moins 6 caractères.";
      }

      if (!confirm) {
        e.confirm = "Veuillez confirmer le mot de passe.";
      } else if (confirm !== password) {
        e.confirm = "Les mots de passe ne correspondent pas.";
      }
    }

    return e;
  };

  const nextStep = () => {
    const stepErrors = validateStep(step);

    if (Object.keys(stepErrors).length > 0) {
      setErrors(stepErrors);
      triggerShake();
      return;
    }

    setErrors({});

    if (step < 2) {
      setStep((value) => value + 1);
    }
  };

  const previousStep = () => {
    if (step > 0) {
      setStep((value) => value - 1);
    } else {
      navigate("/");
    }
  };

  const updateField = (key, value) => {
    setForm((current) => ({
      ...current,
      [key]: value,
    }));

    setErrors((current) => ({
      ...current,
      [key]: "",
      global: "",
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const identityErrors = validateStep(0);
    const securityErrors = validateStep(1);

    const finalErrors = {
      ...identityErrors,
      ...securityErrors,
    };

    if (Object.keys(finalErrors).length > 0) {
      setErrors(finalErrors);
      triggerShake();
      return;
    }

    setLoading(true);
    setErrors({});

    try {
      const res = await fetch(`${API_URL}/api/auth/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          fullName: form.fullName.trim(),
          email: form.email.trim().toLowerCase(),
          password: form.password,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setErrors({
          global: data.message || "Impossible de créer le compte.",
        });

        triggerShake();
        return;
      }

      if (data.token) {
        localStorage.setItem("token", data.token);
      }

      if (data.user) {
        localStorage.setItem("user", JSON.stringify(data.user));
      }

      setSuccess(true);

      setTimeout(() => {
        navigate("/dashboard");
      }, 1800);
    } catch (error) {
      setErrors({
        global:
          "Impossible de contacter le serveur. Vérifiez que le backend est lancé.",
      });

      triggerShake();
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div style={s.root} className="auth-root">
        <div style={s.bgGlow1} />
        <div style={s.bgGlow2} />
        <div style={s.bgGrid} />

        <div style={{ ...s.successCard, animation: "fadeUp 0.5s ease both" }}>
          <div style={s.successIcon}>🌱</div>

          <h1 style={s.successTitle}>Compte CarbonZero créé</h1>

          <p style={s.successText}>
            Bienvenue, <strong>{form.fullName}</strong>. Votre espace de suivi
            carbone est prêt.
          </p>

          <div style={s.progressLine}>
            <div style={s.progressFillSuccess} />
          </div>

          <p style={s.successSmall}>Redirection vers votre Dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div style={s.root} className="auth-root">
      <div style={s.bgGlow1} />
      <div style={s.bgGlow2} />
      <div style={s.bgGrid} />

      <button
        style={s.backBtn}
        className="auth-back-btn"
        onClick={previousStep}
      >
        <span>←</span>
        <span>{step > 0 ? "Étape précédente" : "Accueil"}</span>
      </button>

      <section style={s.layout} className="auth-layout">
        <div style={s.leftPanel} className="auth-left-panel">
          <div style={s.brandBox}>
            <div style={s.logoMarkLarge}>C</div>

            <div>
              <h2 style={s.brandName}>
                Carbon<span style={{ color: "#22c55e" }}>ZERO</span>
              </h2>
              <p style={s.brandSub}>Low carbon assessment platform</p>
            </div>
          </div>

          <h1 style={s.heroTitle}>Créez votre espace de suivi carbone.</h1>

          <p style={s.heroText}>
            CarbonZero vous permet de suivre vos émissions, d’analyser vos
            consommations, de gérer les délestages, d’estimer l’usage du groupe
            électrogène et de recevoir des recommandations adaptées.
          </p>

          <div style={s.featureList} className="auth-feature-list">
            <Feature icon="🧮" text="Calcul CO₂ personnalisé" />
            <Feature icon="📊" text="Dashboard environnemental" />
            <Feature icon="🔔" text="Signalement délestage" />
            <Feature icon="🌱" text="Recommandations carbone" />
          </div>
        </div>

        <div
          style={{
            ...s.card,
            animation: shake
              ? "shake 0.5s ease"
              : "fadeUp 0.6s ease both",
          }}
          className="auth-card"
        >
          <div style={s.logoRowMobile} className="auth-logo-mobile">
            <div style={s.logoMark}>C</div>

            <span style={s.logoText}>
              Carbon<span style={{ color: "#22c55e" }}>ZERO</span>
            </span>
          </div>

          <span style={s.badge}>Création de compte</span>

          <h1 style={s.title} className="auth-title">
            Créer un compte
          </h1>

          <p style={s.subtitle} className="auth-subtitle">
            Rejoignez CarbonZero et commencez votre suivi environnemental.
          </p>

          <div style={s.steps} className="auth-steps">
            {STEPS.map((label, index) => (
              <div key={label} style={s.stepWrap}>
                <div style={s.stepBlock}>
                  <div
                    style={{
                      ...s.stepCircle,
                      ...(index < step
                        ? s.stepDone
                        : index === step
                        ? s.stepActive
                        : {}),
                    }}
                  >
                    {index < step ? "✓" : index + 1}
                  </div>

                  <span
                    style={{
                      ...s.stepLabel,
                      color: index === step ? "#22c55e" : "#6b7280",
                    }}
                  >
                    {label}
                  </span>
                </div>

                {index < STEPS.length - 1 && (
                  <div
                    style={{
                      ...s.stepLine,
                      background:
                        index < step
                          ? "#22c55e"
                          : "rgba(255,255,255,0.08)",
                    }}
                    className="auth-step-line"
                  />
                )}
              </div>
            ))}
          </div>

          {errors.global && (
            <div style={s.alertError}>
              <span>⚠️</span>
              <span>{errors.global}</span>
            </div>
          )}

          {step === 0 && (
            <div style={s.formStep}>
              <div style={s.field}>
                <label style={s.label}>Nom complet</label>

                <div style={{ position: "relative" }}>
                  <span style={s.inputIcon}>👤</span>

                  <input
                    style={{
                      ...s.input,
                      ...(errors.fullName ? s.inputError : {}),
                    }}
                    className="auth-input"
                    type="text"
                    placeholder="Ex : Lorenzo Eboa"
                    value={form.fullName}
                    onChange={(e) => updateField("fullName", e.target.value)}
                  />
                </div>

                {errors.fullName && (
                  <span style={s.errMsg}>{errors.fullName}</span>
                )}
              </div>

              <div style={s.field}>
                <label style={s.label}>Adresse email</label>

                <div style={{ position: "relative" }}>
                  <span style={s.inputIcon}>✉️</span>

                  <input
                    style={{
                      ...s.input,
                      ...(errors.email ? s.inputError : {}),
                    }}
                    className="auth-input"
                    type="email"
                    placeholder="vous@exemple.com"
                    value={form.email}
                    onChange={(e) => updateField("email", e.target.value)}
                  />
                </div>

                {errors.email && <span style={s.errMsg}>{errors.email}</span>}
              </div>

              <button
                type="button"
                style={s.submitBtn}
                className="auth-submit"
                onClick={nextStep}
              >
                Continuer →
              </button>
            </div>
          )}

          {step === 1 && (
            <div style={s.formStep}>
              <div style={s.field}>
                <label style={s.label}>Mot de passe</label>

                <input
                  style={{
                    ...s.input,
                    paddingLeft: 18,
                    ...(errors.password ? s.inputError : {}),
                  }}
                  className="auth-input"
                  type={showPass ? "text" : "password"}
                  placeholder="Entrez votre mot de passe"
                  value={form.password}
                  autoComplete="new-password"
                  onChange={(e) => updateField("password", e.target.value)}
                />

                <button
                  type="button"
                  style={s.smallBtn}
                  onClick={() => setShowPass((value) => !value)}
                >
                  {showPass ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                </button>

                {form.password && (
                  <div style={s.strengthBox}>
                    <div style={s.strengthBars}>
                      {[1, 2, 3, 4].map((item) => (
                        <div
                          key={item}
                          style={{
                            ...s.strengthBar,
                            background:
                              item <= strength
                                ? strengthInfo.color
                                : "rgba(255,255,255,0.08)",
                          }}
                        />
                      ))}
                    </div>

                    <span
                      style={{
                        ...s.strengthLabel,
                        color: strengthInfo.color,
                      }}
                    >
                      {strengthInfo.label}
                    </span>
                  </div>
                )}

                {errors.password && (
                  <span style={s.errMsg}>{errors.password}</span>
                )}
              </div>

              <div style={s.field}>
                <label style={s.label}>Confirmer le mot de passe</label>

                <input
                  style={{
                    ...s.input,
                    paddingLeft: 18,
                    ...(errors.confirm ? s.inputError : {}),
                  }}
                  className="auth-input"
                  type={showConf ? "text" : "password"}
                  placeholder="Confirmez votre mot de passe"
                  value={form.confirm}
                  autoComplete="new-password"
                  onChange={(e) => updateField("confirm", e.target.value)}
                />

                <button
                  type="button"
                  style={s.smallBtn}
                  onClick={() => setShowConf((value) => !value)}
                >
                  {showConf ? "Masquer la confirmation" : "Afficher la confirmation"}
                </button>

                {form.confirm && (
                  <span
                    style={{
                      fontSize: 12,
                      color:
                        form.confirm === form.password ? "#22c55e" : "#ef4444",
                      fontWeight: "800",
                    }}
                  >
                    {form.confirm === form.password
                      ? "Les mots de passe correspondent ✅"
                      : "Les mots de passe ne correspondent pas ❌"}
                  </span>
                )}

                {errors.confirm && (
                  <span style={s.errMsg}>{errors.confirm}</span>
                )}
              </div>

              <button
                type="button"
                style={s.submitBtn}
                className="auth-submit"
                onClick={nextStep}
              >
                Continuer →
              </button>
            </div>
          )}

          {step === 2 && (
            <div style={s.formStep}>
              <div style={s.summaryBox}>
                <SummaryRow label="👤 Nom" value={form.fullName} />
                <SummaryRow label="📧 Email" value={form.email} />
                <SummaryRow
                  label="🔒 Mot de passe"
                  value={"•".repeat(form.password.length)}
                />
                <SummaryRow
                  label="💪 Sécurité"
                  value={strengthInfo.label || "Non défini"}
                  color={strengthInfo.color}
                  noBorder
                />
              </div>

              <div style={s.noticeBox}>
                <strong>Compte utilisateur</strong>
                <p>
                  Votre compte sera créé avec le rôle utilisateur. L’accès à
                  l’administration est réservé aux comptes administrateurs.
                </p>
              </div>

              <button
                type="button"
                style={s.submitBtn}
                className="auth-submit"
                disabled={loading}
                onClick={handleSubmit}
              >
                {loading && <span style={s.spinner} />}
                {loading ? "Création du compte..." : "Créer mon compte"}
              </button>
            </div>
          )}

          <p style={s.switchText}>
            Déjà un compte ?{" "}
            <Link to="/login" style={s.switchLink}>
              Se connecter
            </Link>
          </p>
        </div>
      </section>
    </div>
  );
}

function Feature({ icon, text }) {
  return (
    <div style={s.featureItem}>
      <span>{icon}</span>
      <p>{text}</p>
    </div>
  );
}

function SummaryRow({ label, value, color = "white", noBorder = false }) {
  return (
    <div
      style={{
        ...s.summaryRow,
        ...(noBorder ? { borderBottom: "none" } : {}),
      }}
    >
      <span style={s.summaryLabel}>{label}</span>
      <span style={{ ...s.summaryValue, color }}>{value}</span>
    </div>
  );
}

const s = {
  root: {
    minHeight: "100vh",
    background: "#060f0a",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "32px 20px",
    position: "relative",
    overflow: "hidden",
    fontFamily: "Arial, sans-serif",
    color: "white",
  },

  bgGlow1: {
    position: "absolute",
    top: "-150px",
    right: "-120px",
    width: 460,
    height: 460,
    borderRadius: "50%",
    background:
      "radial-gradient(circle, rgba(34,197,94,0.20) 0%, transparent 70%)",
    pointerEvents: "none",
  },

  bgGlow2: {
    position: "absolute",
    bottom: "-120px",
    left: "-100px",
    width: 360,
    height: 360,
    borderRadius: "50%",
    background:
      "radial-gradient(circle, rgba(56,189,248,0.10) 0%, transparent 70%)",
    pointerEvents: "none",
  },

  bgGrid: {
    position: "absolute",
    inset: 0,
    backgroundImage:
      "linear-gradient(rgba(34,197,94,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(34,197,94,0.04) 1px, transparent 1px)",
    backgroundSize: "42px 42px",
    pointerEvents: "none",
  },

  backBtn: {
    position: "absolute",
    top: 24,
    left: 24,
    display: "flex",
    alignItems: "center",
    gap: 8,
    background: "rgba(255,255,255,0.05)",
    border: "1px solid rgba(255,255,255,0.1)",
    borderRadius: 14,
    padding: "10px 16px",
    color: "#d1d5db",
    fontSize: 13,
    fontWeight: "800",
    cursor: "pointer",
    backdropFilter: "blur(8px)",
    zIndex: 3,
  },

  layout: {
    width: "100%",
    maxWidth: 1080,
    display: "grid",
    gridTemplateColumns: "1fr 440px",
    gap: 36,
    alignItems: "center",
    position: "relative",
    zIndex: 2,
  },

  leftPanel: {
    padding: "20px",
  },

  brandBox: {
    display: "flex",
    alignItems: "center",
    gap: 14,
    marginBottom: 28,
  },

  logoMarkLarge: {
    width: 52,
    height: 52,
    borderRadius: 16,
    background: "#22c55e",
    color: "#052e16",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontWeight: "900",
    fontSize: 25,
  },

  brandName: {
    margin: 0,
    fontSize: 25,
    fontWeight: "900",
  },

  brandSub: {
    margin: "4px 0 0",
    color: "#9ca3af",
    fontSize: 13,
  },

  heroTitle: {
    fontSize: 48,
    lineHeight: 1.08,
    margin: "0 0 18px",
    fontWeight: "900",
    letterSpacing: "-1px",
  },

  heroText: {
    color: "#9ca3af",
    lineHeight: 1.8,
    fontSize: 15,
    maxWidth: 620,
    margin: 0,
  },

  featureList: {
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    gap: 14,
    marginTop: 28,
  },

  featureItem: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    padding: 14,
    borderRadius: 16,
    background: "rgba(255,255,255,0.05)",
    border: "1px solid rgba(255,255,255,0.08)",
  },

  card: {
    width: "100%",
    background: "rgba(10,31,21,0.90)",
    border: "1px solid rgba(34,197,94,0.18)",
    borderRadius: 28,
    padding: "34px 32px",
    backdropFilter: "blur(20px)",
    boxShadow:
      "0 32px 80px rgba(0,0,0,0.5), 0 0 0 1px rgba(34,197,94,0.08)",
    boxSizing: "border-box",
  },

  logoRowMobile: {
    display: "none",
    alignItems: "center",
    gap: 10,
    marginBottom: 20,
  },

  logoMark: {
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
  },

  logoText: {
    fontSize: 18,
    fontWeight: "900",
    color: "white",
  },

  badge: {
    display: "inline-flex",
    padding: "6px 12px",
    borderRadius: 999,
    background: "rgba(34,197,94,0.12)",
    color: "#22c55e",
    fontSize: 12,
    fontWeight: "900",
    marginBottom: 16,
  },

  title: {
    fontSize: 28,
    fontWeight: "900",
    color: "white",
    margin: "0 0 8px",
  },

  subtitle: {
    fontSize: 14,
    color: "#9ca3af",
    margin: "0 0 22px",
    lineHeight: 1.6,
  },

  steps: {
    display: "flex",
    justifyContent: "center",
    alignItems: "flex-start",
    marginBottom: 24,
  },

  stepWrap: {
    display: "flex",
    alignItems: "center",
  },

  stepBlock: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 5,
  },

  stepCircle: {
    width: 32,
    height: 32,
    borderRadius: "50%",
    background: "rgba(255,255,255,0.06)",
    border: "2px solid rgba(255,255,255,0.10)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    color: "#6b7280",
    fontSize: 12,
    fontWeight: "900",
  },

  stepActive: {
    background: "rgba(34,197,94,0.16)",
    border: "2px solid #22c55e",
    color: "#22c55e",
  },

  stepDone: {
    background: "#22c55e",
    border: "2px solid #22c55e",
    color: "#052e16",
  },

  stepLabel: {
    fontSize: 10,
    fontWeight: "800",
    whiteSpace: "nowrap",
  },

  stepLine: {
    width: 60,
    height: 2,
    marginBottom: 22,
  },

  alertError: {
    background: "rgba(239,68,68,0.10)",
    border: "1px solid rgba(239,68,68,0.25)",
    borderRadius: 12,
    padding: "12px 14px",
    color: "#fca5a5",
    fontSize: 13,
    marginBottom: 16,
    display: "flex",
    alignItems: "center",
    gap: 8,
  },

  formStep: {
    display: "flex",
    flexDirection: "column",
    gap: 17,
  },

  field: {
    display: "flex",
    flexDirection: "column",
    gap: 7,
  },

  label: {
    fontSize: 13,
    fontWeight: "800",
    color: "#d1d5db",
  },

  inputIcon: {
    position: "absolute",
    left: 14,
    top: "50%",
    transform: "translateY(-50%)",
    pointerEvents: "none",
    fontSize: 14,
  },

  input: {
    width: "100%",
    padding: "13px 14px 13px 44px",
    background: "rgba(255,255,255,0.05)",
    border: "1px solid rgba(255,255,255,0.10)",
    borderRadius: 14,
    color: "white",
    fontSize: 14,
    outline: "none",
    boxSizing: "border-box",
  },

  inputError: {
    borderColor: "rgba(239,68,68,0.55)",
    boxShadow: "0 0 0 3px rgba(239,68,68,0.08)",
  },

  smallBtn: {
    width: "fit-content",
    padding: "7px 12px",
    borderRadius: 10,
    border: "1px solid rgba(255,255,255,0.10)",
    background: "rgba(255,255,255,0.05)",
    color: "#22c55e",
    fontSize: 12,
    fontWeight: "800",
    cursor: "pointer",
  },

  errMsg: {
    fontSize: 12,
    color: "#f87171",
  },

  strengthBox: {
    marginTop: 4,
  },

  strengthBars: {
    display: "flex",
    gap: 4,
    marginBottom: 5,
  },

  strengthBar: {
    flex: 1,
    height: 4,
    borderRadius: 3,
  },

  strengthLabel: {
    fontSize: 12,
    fontWeight: "800",
  },

  summaryBox: {
    background: "rgba(255,255,255,0.04)",
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: 16,
    overflow: "hidden",
  },

  summaryRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
    padding: "13px 16px",
    borderBottom: "1px solid rgba(255,255,255,0.06)",
  },

  summaryLabel: {
    fontSize: 13,
    color: "#9ca3af",
  },

  summaryValue: {
    fontSize: 13,
    fontWeight: "800",
    textAlign: "right",
  },

  noticeBox: {
    padding: 14,
    borderRadius: 16,
    background: "rgba(255,255,255,0.05)",
    border: "1px solid rgba(255,255,255,0.07)",
    color: "#9ca3af",
    fontSize: 12,
    lineHeight: 1.6,
  },

  submitBtn: {
    width: "100%",
    padding: "14px",
    background: "linear-gradient(135deg,#16a34a,#22c55e)",
    border: "none",
    borderRadius: 15,
    color: "#052e16",
    fontWeight: "900",
    fontSize: 15,
    cursor: "pointer",
    marginTop: 4,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    boxShadow: "0 10px 28px rgba(34,197,94,0.25)",
  },

  spinner: {
    width: 16,
    height: 16,
    borderRadius: "50%",
    border: "2px solid rgba(5,46,22,0.25)",
    borderTopColor: "#052e16",
    animation: "spin 0.7s linear infinite",
    display: "inline-block",
  },

  switchText: {
    textAlign: "center",
    fontSize: 13,
    color: "#9ca3af",
    marginTop: 24,
  },

  switchLink: {
    color: "#22c55e",
    fontWeight: "900",
    textDecoration: "none",
  },

  successCard: {
    width: "100%",
    maxWidth: 430,
    background: "rgba(10,31,21,0.90)",
    border: "1px solid rgba(34,197,94,0.18)",
    borderRadius: 28,
    padding: "38px 32px",
    backdropFilter: "blur(20px)",
    boxShadow: "0 32px 80px rgba(0,0,0,0.5)",
    position: "relative",
    zIndex: 2,
    textAlign: "center",
  },

  successIcon: {
    fontSize: 56,
    marginBottom: 16,
    animation: "pulse 1.5s ease infinite",
  },

  successTitle: {
    margin: "0 0 10px",
    fontSize: 25,
    fontWeight: "900",
  },

  successText: {
    color: "#9ca3af",
    lineHeight: 1.7,
    fontSize: 14,
  },

  progressLine: {
    marginTop: 24,
    height: 5,
    background: "rgba(255,255,255,0.07)",
    borderRadius: 999,
    overflow: "hidden",
  },

  progressFillSuccess: {
    height: "100%",
    width: "100%",
    background: "#22c55e",
    borderRadius: 999,
    animation: "fill 1.8s linear both",
  },

  successSmall: {
    color: "#6b7280",
    fontSize: 12,
    marginTop: 14,
  },
};