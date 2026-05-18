import { useEffect, useState } from "react";
import "./App.css";

function App() {
  const images = [
    "https://images.unsplash.com/photo-1472214103451-9374bd1c798e?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1497435334941-8c899ee9e8e9?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1508514177221-188b1cf16e9d?auto=format&fit=crop&w=1200&q=80",
  ];

  const [currentImage, setCurrentImage] = useState(0);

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
          <button onClick={() => goToSection("footer")}>Contact</button>
          <button className="login-btn" onClick={() => goToSection("auth")}>
            Connexion
          </button>
          <button className="signup-btn" onClick={() => goToSection("auth")}>
            S’inscrire
          </button>
        </div>
      </nav>

      <section id="accueil" className="hero">
        <div className="hero-left">
          <span className="badge">🌱 Low Carbon Web & Mobile App</span>

          <h1>Analysez et réduisez votre empreinte carbone</h1>

          <p>
            CarbonZERO vous aide à calculer, suivre et réduire vos émissions
            de CO₂ liées à l’électricité, au transport et au carburant grâce
            à une plateforme simple, moderne et intelligente.
          </p>

          <button className="main-btn" onClick={() => goToSection("auth")}>
            Commencer maintenant
          </button>
        </div>

        <div className="hero-right">
          <button className="arrow left" onClick={prevImage}>‹</button>

          <img src={images[currentImage]} alt="CarbonZero slider" />

          <button className="arrow right" onClick={nextImage}>›</button>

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
        <h2>Pourquoi CarbonZERO ?</h2>
        <p>
          CarbonZERO permet aux particuliers et aux entreprises de mieux
          comprendre leur impact environnemental. L’application transforme les
          données de consommation en résultats clairs afin d’encourager des
          décisions plus responsables.
        </p>
      </section>

      <section id="fonctionnalites" className="features">
        <div className="card" onClick={() => goToSection("auth")}>
          <h3>📊 Dashboard</h3>
          <p>Visualisez vos émissions et vos statistiques en temps réel.</p>
        </div>

        <div className="card" onClick={() => goToSection("auth")}>
          <h3>🧮 Calcul CO₂</h3>
          <p>Calculez automatiquement votre empreinte carbone.</p>
        </div>

        <div className="card" onClick={() => goToSection("auth")}>
          <h3>🌍 Historique</h3>
          <p>Suivez l’évolution de vos émissions dans le temps.</p>
        </div>

        <div className="card" onClick={() => goToSection("auth")}>
          <h3>📄 Rapports</h3>
          <p>Générez des rapports clairs pour analyser vos résultats.</p>
        </div>

        <div className="card" onClick={() => goToSection("auth")}>
          <h3>🌱 Recommandations</h3>
          <p>Recevez des conseils pour réduire votre impact carbone.</p>
        </div>

        <div className="card" onClick={() => goToSection("auth")}>
          <h3>⚙️ Administration</h3>
          <p>Gérez les utilisateurs, les calculs et les statistiques globales.</p>
        </div>
      </section>

      <section id="auth" className="auth-section">
        <h2>Commencer avec CarbonZERO</h2>
        <p>Créez un compte ou connectez-vous pour accéder au dashboard.</p>

        <div className="auth-buttons">
          <button onClick={() => alert("Page inscription à créer ensuite")}>
            Créer un compte
          </button>
          <button onClick={() => alert("Page connexion à créer ensuite")}>
            Se connecter
          </button>
        </div>
      </section>

      <footer id="footer">
        <p>© 2026 CarbonZERO — Low Carbon Assessment Platform</p>
      </footer>
    </div>
  );
}

export default App;