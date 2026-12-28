import { useCallback, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { FiActivity, FiMail, FiLock, FiArrowRight, FiEye, FiEyeOff, FiShield } from "react-icons/fi";
import mainConfig from "../../config/main.config";
import GoogleSignInButton from "./GoogleSignInButton";

export default function LoginForm() {
  const navigate = useNavigate();
  const [userEmail, setUserEmail] = useState("");
  const [userPassword, setUserPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const onGoogleCredential = useCallback(async (credential, nonce) => {
    setError("");
    setLoading(true);
    try {
      const baseUrl = mainConfig.BACKEND_URL.replace(/\/$/, "");
      const response = await axios.post(`${baseUrl}/auth/google`, { credential, nonce });
      const { accessToken, userId, userName, userEmail: email } = response.data.data;
      localStorage.setItem("token", accessToken);
      localStorage.setItem("id", userId);
      localStorage.setItem("userName", userName);
      localStorage.setItem("userEmail", email);
      navigate("/", { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || "Connexion avec Google impossible. Réessayez.");
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  const onSubmit = async (event) => {
    event.preventDefault();
    setError("");
    if (!userEmail.trim() || !userPassword) {
      setError("Saisissez votre adresse e-mail et votre mot de passe.");
      return;
    }

    setLoading(true);
    try {
      const baseUrl = mainConfig.BACKEND_URL.replace(/\/$/, "");
      const response = await axios.post(`${baseUrl}/auth/signin`, {
        userEmail: userEmail.trim().toLowerCase(),
        userPassword,
      });
      const { accessToken, userId, userName, userEmail: email } = response.data.data;
      localStorage.setItem("token", accessToken);
      localStorage.setItem("id", userId);
      localStorage.setItem("userName", userName);
      localStorage.setItem("userEmail", email);
      navigate("/", { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || "Connexion impossible. Vérifiez votre connexion internet.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-screen">
      <section className="auth-card">
        <div className="auth-brand-panel">
          <div className="auth-brand"><span className="auth-brand-icon"><FiActivity /></span><span>daily health<small>HEALTHCARE ECOSYSTEM</small></span></div>
          <div className="auth-brand-message">
            <span className="auth-kicker">VOTRE SANTÉ, AU CENTRE</span>
            <h1>La santé connectée, plus simplement.</h1>
            <p>Retrouvez vos services de santé dans un espace clair, sécurisé et facile à utiliser.</p>
          </div>
          <div className="auth-trust"><FiShield /><span>Vos informations personnelles sont protégées.</span></div>
          <div className="auth-brand-decoration" />
        </div>
        <div className="auth-form-panel">
          <div className="auth-mobile-brand"><FiActivity /> daily health</div>
          <div className="auth-form-heading"><span className="auth-kicker">BON RETOUR</span><h2>Connexion</h2><p>Connectez-vous avec votre adresse e-mail.</p></div>
          <form className="auth-form" onSubmit={onSubmit}>
            <label htmlFor="login-email">Adresse e-mail</label>
            <div className="auth-input-wrap"><FiMail /><input id="login-email" type="email" autoComplete="email" placeholder="vous@exemple.com" value={userEmail} onChange={e => setUserEmail(e.target.value)} required /></div>
            <label htmlFor="login-password">Mot de passe</label>
            <div className="auth-input-wrap"><FiLock /><input id="login-password" type={showPassword ? "text" : "password"} autoComplete="current-password" placeholder="Votre mot de passe" value={userPassword} onChange={e => setUserPassword(e.target.value)} required /><button className="auth-eye" type="button" onClick={() => setShowPassword(v => !v)} aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}>{showPassword ? <FiEyeOff /> : <FiEye />}</button></div>
            {error && <div className="auth-error" role="alert">{error}</div>}
            <button className="auth-submit" type="submit" disabled={loading}>{loading ? "Connexion…" : "Se connecter"} {!loading && <FiArrowRight />}</button>
          </form>
          <div className="auth-divider"><span>OU</span></div>
          <GoogleSignInButton onCredential={onGoogleCredential} disabled={loading} />
          <p className="auth-switch">Vous n'avez pas encore de compte ? <Link to="/register">Créer un compte</Link></p>
          <p className="auth-legal">En continuant, vous acceptez les conditions d'utilisation de Daily Health.</p>
        </div>
      </section>
    </main>
  );
}
