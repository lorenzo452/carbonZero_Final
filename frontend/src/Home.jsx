import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./App.css";

function Home() {
  const navigate = useNavigate();

  const images = [
    "https://images.unsplash.com/photo-1472214103451-9374bd1c798e?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1497435334941-8c899ee9e8e9?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1508514177221-188b1cf16e9d?auto=format&fit=crop&w=1200&q=80",
  ];

  const [currentImage, setCurrentImage] = useState(0);
  const [user, setUser] = useState(null);

  useEffect(() => {
    const savedUser = localStorage.getItem("user");

    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }
  }, []);

  const goToSection = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  const nextImage = () => {
    setCurrentImage((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  };

  const prevImage = () => {
    setCurrentImage((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  };

  useEffect(() => {
    const interval = setInterval(nextImage, 4000);
    return () => clearInterval(interval);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setUser(null);
    navigate("/");
  };

  return (
    <div className="app">
      <nav className="navbar">
        <h2 className="logo">
          Carbon<span>ZERO</span>
        </h2>

        <div className="nav-links">
          <button onClick={() => goToSection("accueil")}>Accueil</button>
          <button onClick={() => goToSection("presentation")}>Présentation</button>
          <button onClick={() => goToSection("fonctionnalites")}>Fonctionnalités</button>
          <button onClick={() => goToSection("processus")}>Processus</button>
          <button onClick={() => goToSection("contact")}>Contact</button>

          {user ? (
            <>
              <Link to="/dashboard">
                <button className="signup-btn">Dashboard</button>
              </Link>

              <button className="login-btn" onClick={handleLogout}>
                Déconnexion
              </button>
            </>
          ) : (
            <>
              <Link to="/login">
                <button className="login-btn">Connexion</button>
              </Link>

              <Link to="/register">
                <button className="signup-btn">S’inscrire</button>
              </Link>
            </>
          )}
        </div>
      </nav>

      <section id="accueil" className="hero">
        <div className="hero-left">
          <span className="badge">🌱 Low Carbon Web & Mobile App</span>

          <h1>Analysez et réduisez votre empreinte carbone</h1>

          <p>
            CarbonZERO est une plateforme web et mobile intelligente permettant
            de calculer, suivre et réduire les émissions de CO₂ liées à
            l’électricité, au transport et au carburant.
          </p>

          {user && (
            <p className="welcome-text">
              Bienvenue, <strong>{user.fullName}</strong> 👋
            </p>
          )}

          <div className="hero-actions">
            {user ? (
              <Link to="/dashboard">
                <button className="main-btn">Accéder au Dashboard</button>
              </Link>
            ) : (
              <Link to="/register">
                <button className="main-btn">Commencer maintenant</button>
              </Link>
            )}

            <button
              className="secondary-btn"
              onClick={() => goToSection("fonctionnalites")}
            >
              Voir les fonctionnalités
            </button>
          </div>
        </div>

        <div className="hero-right">
          <button className="arrow left" onClick={prevImage}>
            ‹
          </button>

          <img src={images[currentImage]} alt="CarbonZero slider" />

          <button className="arrow right" onClick={nextImage}>
            ›
          </button>

          <div className="dots">
            {images.map((_, index) => (
              <button
                key={index}
                className={currentImage === index ? "dot active" : "dot"}
                onClick={() => setCurrentImage(index)}
              ></button>
            ))}
          </div>
        </div>
      </section>

      <section id="presentation" className="presentation">
        <span className="section-label">Notre mission</span>

        <h2>Pourquoi CarbonZERO ?</h2>

        <p>
          CarbonZERO aide les particuliers, les entreprises et les organisations
          à mieux comprendre leur impact environnemental. L’application
          transforme les données de consommation en indicateurs clairs afin
          d’encourager des décisions plus responsables.
        </p>
      </section>

      <section id="fonctionnalites" className="features">
        <div className="section-header">
          <span className="section-label">Fonctionnalités</span>

          <h2>Une plateforme complète pour le suivi carbone</h2>
        </div>

        <div className="features-grid">
          <div className="card">
            <span className="icon">📊</span>
            <h3>Dashboard intelligent</h3>
            <p>Visualisez vos émissions et vos statistiques en temps réel.</p>
          </div>

          <div className="card">
            <span className="icon">🧮</span>
            <h3>Calcul CO₂</h3>
            <p>Calculez automatiquement votre empreinte carbone.</p>
          </div>

          <div className="card">
            <span className="icon">🌍</span>
            <h3>Historique</h3>
            <p>Suivez l’évolution de vos émissions dans le temps.</p>
          </div>

          <div className="card">
            <span className="icon">📄</span>
            <h3>Rapports</h3>
            <p>Générez des rapports clairs pour analyser vos résultats.</p>
          </div>

          <div className="card">
            <span className="icon">🌱</span>
            <h3>Recommandations</h3>
            <p>Recevez des conseils pour réduire votre impact carbone.</p>
          </div>

          <div className="card">
            <span className="icon">⚙️</span>
            <h3>Administration</h3>
            <p>Gérez les utilisateurs, les calculs et les statistiques globales.</p>
          </div>
        </div>
      </section>

      <section id="processus" className="process-section">
        <span className="section-label">Processus</span>

        <h2>Comment fonctionne CarbonZERO ?</h2>

        <div className="steps">
          <div className="step">
            <span>01</span>
            <h3>Créer un compte</h3>
            <p>Accédez à votre espace personnel sécurisé.</p>
          </div>

          <div className="step">
            <span>02</span>
            <h3>Saisir les données</h3>
            <p>Entrez les informations liées à vos consommations.</p>
          </div>

          <div className="step">
            <span>03</span>
            <h3>Analyser les résultats</h3>
            <p>Consultez vos émissions et vos statistiques.</p>
          </div>

          <div className="step">
            <span>04</span>
            <h3>Réduire l’impact</h3>
            <p>Appliquez des recommandations écologiques adaptées.</p>
          </div>
        </div>
      </section>

      <section className="stats-section">
        <div className="stat-box">
          <h3>CO₂</h3>
          <p>Suivi des émissions</p>
        </div>

        <div className="stat-box">
          <h3>24/7</h3>
          <p>Accès web et mobile</p>
        </div>

        <div className="stat-box">
          <h3>100%</h3>
          <p>Dashboard responsive</p>
        </div>
      </section>

      <section className="auth-section">
        <h2>Prêt à commencer ?</h2>

        <p>
          Créez votre compte CarbonZERO et commencez à suivre votre empreinte
          carbone dès aujourd’hui.
        </p>

        <div className="auth-buttons">
          {user ? (
            <Link to="/dashboard">
              <button>Accéder au Dashboard</button>
            </Link>
          ) : (
            <>
              <Link to="/register">
                <button>Créer un compte</button>
              </Link>

              <Link to="/login">
                <button className="outline-auth">Se connecter</button>
              </Link>
            </>
          )}
        </div>
      </section>

      <footer id="contact">
        <div>
          <h3>CarbonZERO</h3>
          <p>Low Carbon Assessment Platform</p>
        </div>

        <p>© 2026 CarbonZERO — Tous droits réservés.</p>
      </footer>
    </div>
  );
}

export default Home;