import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import "./Auth.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";

export default function Login() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const [errors, setErrors] = useState({});
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [shake, setShake] = useState(false);

  const validate = () => {
    const e = {};
    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!form.email.trim()) {
      e.email = "L’adresse email est requise.";
    } else if (!emailRe.test(form.email)) {
      e.email = "Adresse email invalide.";
    }

    if (!form.password) {
      e.password = "Le mot de passe est requis.";
    } else if (form.password.length < 6) {
      e.password = "Minimum 6 caractères.";
    }

    return e;
  };

  const triggerShake = () => {
    setShake(true);
    setTimeout(() => setShake(false), 600);
  };

  const updateField = (field, value) => {
    setForm({
      ...form,
      [field]: value,
    });

    setErrors({
      ...errors,
      [field]: "",
      global: "",
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const errs = validate();

    if (Object.keys(errs).length) {
      setErrors(errs);
      triggerShake();
      return;
    }

    setErrors({});
    setLoading(true);

    try {
      const res = await fetch(`${API_URL}/api/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: form.email.trim().toLowerCase(),
          password: form.password,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setErrors({
          global: data.message || "Email ou mot de passe incorrect.",
        });
        triggerShake();
        return;
      }

      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));

      if (data.user?.role === "admin") {
        navigate("/administration");
      } else {
        navigate("/dashboard");
      }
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

  return (
    <div style={s.root} className="auth-root">
      <div style={s.bgGlow1} />
      <div style={s.bgGlow2} />
      <div style={s.bgGrid} />

      <button
        style={s.backBtn}
        className="auth-back-btn"
        onClick={() => navigate("/")}
      >
        <span>←</span>
        <span>Accueil</span>
      </button>

      <section style={s.layout} className="auth-layout">
        <div style={s.leftPanel} className="auth-left-panel">
          <div style={s.brandBox}>
            <div style={s.logoMark}>C</div>

            <div>
              <h2 style={s.brandName}>
                Carbon<span style={{ color: "#22c55e" }}>ZERO</span>
              </h2>
              <p style={s.brandSub}>Low carbon assessment platform</p>
            </div>
          </div>

          <h1 style={s.heroTitle}>
            Suivez, analysez et réduisez vos émissions carbone.
          </h1>

          <p style={s.heroText}>
            Connectez-vous pour accéder à votre Dashboard, vos calculs CO₂,
            vos rapports, vos recommandations, vos alertes délestage et votre
            espace de suivi CarbonZero.
          </p>

          <div style={s.featureList} className="auth-feature-list">
            <Feature icon="📊" text="Dashboard carbone personnalisé" />
            <Feature icon="⚙️" text="Module groupe électrogène intégré" />
            <Feature icon="🔔" text="Alertes locales de délestage" />
            <Feature icon="🌱" text="Recommandations environnementales" />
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
            <div style={s.logoMarkSmall}>C</div>
            <span style={s.logoText}>
              Carbon<span style={{ color: "#22c55e" }}>ZERO</span>
            </span>
          </div>

          <span style={s.badge}>Connexion sécurisée</span>

          <h1 style={s.title} className="auth-title">
            Bon retour 👋
          </h1>

          <p style={s.subtitle} className="auth-subtitle">
            Connectez-vous pour continuer votre suivi environnemental.
          </p>

          {errors.global && (
            <div style={s.alertError}>
              <span>⚠️</span>
              <span>{errors.global}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate style={s.form}>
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

            <div style={s.field}>
              <label style={s.label}>Mot de passe</label>

              <div style={{ position: "relative" }}>
                <span style={s.inputIcon}>🔒</span>

                <input
                  style={{
                    ...s.input,
                    ...(errors.password ? s.inputError : {}),
                    paddingRight: 48,
                  }}
                  className="auth-input"
                  type={showPass ? "text" : "password"}
                  placeholder="••••••••"
                  value={form.password}
                  onChange={(e) => updateField("password", e.target.value)}
                />

                <button
                  type="button"
                  style={s.eyeBtn}
                  onClick={() => setShowPass((value) => !value)}
                  aria-label="Afficher ou masquer le mot de passe"
                >
                  {showPass ? "🙈" : "👁️"}
                </button>
              </div>

              {errors.password && (
                <span style={s.errMsg}>{errors.password}</span>
              )}
            </div>

            <div style={s.formMeta}>
              <label style={s.remember}>
                <input type="checkbox" />
                <span>Se souvenir de moi</span>
              </label>

              <Link to="/forgot-password" style={s.forgotLink}>
                Mot de passe oublié ?
              </Link>
            </div>

            <button
              type="submit"
              style={s.submitBtn}
              className="auth-submit"
              disabled={loading}
            >
              {loading && <span style={s.spinner} />}
              {loading ? "Connexion..." : "Se connecter"}
            </button>
          </form>

          <div style={s.demoInfo}>
            <strong>Information</strong>
            <p>
              L’accès administrateur est réservé aux comptes ayant le rôle{" "}
              <b>admin</b>. Les autres utilisateurs sont redirigés vers le
              Dashboard.
            </p>
          </div>

          <p style={s.switchText}>
            Pas encore de compte ?{" "}
            <Link to="/register" style={s.switchLink}>
              Créer un compte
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
    left: "-130px",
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
    right: "-100px",
    width: 380,
    height: 380,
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
    gridTemplateColumns: "1fr 430px",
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

  logoMark: {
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
    padding: "36px 32px",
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

  logoMarkSmall: {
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
    marginBottom: 18,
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
    margin: "0 0 26px",
    lineHeight: 1.6,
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

  form: {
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

  eyeBtn: {
    position: "absolute",
    right: 12,
    top: "50%",
    transform: "translateY(-50%)",
    background: "none",
    border: "none",
    color: "#9ca3af",
    cursor: "pointer",
    padding: 4,
    display: "flex",
    alignItems: "center",
    fontSize: 15,
  },

  errMsg: {
    fontSize: 12,
    color: "#f87171",
  },

  formMeta: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    flexWrap: "wrap",
  },

  remember: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    color: "#9ca3af",
    fontSize: 12,
  },

  forgotLink: {
    fontSize: 12,
    color: "#22c55e",
    textDecoration: "none",
    fontWeight: "800",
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

  demoInfo: {
    marginTop: 18,
    padding: 14,
    borderRadius: 16,
    background: "rgba(255,255,255,0.05)",
    border: "1px solid rgba(255,255,255,0.07)",
    color: "#9ca3af",
    fontSize: 12,
    lineHeight: 1.6,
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
};