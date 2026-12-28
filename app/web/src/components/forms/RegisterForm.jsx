import { useCallback, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { FiActivity, FiUser, FiMail, FiLock, FiArrowRight, FiEye, FiEyeOff, FiShield } from "react-icons/fi";
import mainConfig from "../../config/main.config";
import GoogleSignInButton from "./GoogleSignInButton";

export default function RegisterForm() {
  const navigate = useNavigate();
  const [userName, setUserName] = useState("");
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
      const { accessToken, userId, userName: name, userEmail: email } = response.data.data;
      localStorage.setItem("token", accessToken);
      localStorage.setItem("id", userId);
      localStorage.setItem("userName", name);
      localStorage.setItem("userEmail", email);
      navigate("/", { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || "Création du compte avec Google impossible. Réessayez.");
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  const onSubmit = async (event) => {
    event.preventDefault();
    setError("");
    if (userName.trim().length < 2) {
      setError("Veuillez saisir votre nom.");
      return;
    }
    if (userPassword.length < 8) {
      setError("Votre mot de passe doit contenir au moins 8 caractères.");
      return;
    }

    setLoading(true);
    try {
      const baseUrl = mainConfig.BACKEND_URL.replace(/\/$/, "");
      const response = await axios.post(`${baseUrl}/api/users`, {
        userName: userName.trim(),
        userEmail: userEmail.trim().toLowerCase(),
        userPassword,
      });
      const { accessToken, userId, userName: name, userEmail: email } = response.data.data;
      localStorage.setItem("token", accessToken);
      localStorage.setItem("id", userId);
      localStorage.setItem("userName", name);
      localStorage.setItem("userEmail", email);
      navigate("/", { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || "La création du compte est impossible pour le moment.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-screen">
      <section className="auth-card auth-card-register">
        <div className="auth-brand-panel">
          <div className="auth-brand"><span className="auth-brand-icon"><FiActivity /></span><span>daily health<small>HEALTHCARE ECOSYSTEM</small></span></div>
          <div className="auth-brand-message">
            <span className="auth-kicker">BIENVENUE DANS L'ÉCOSYSTÈME</span>
            <h1>Votre espace santé commence ici.</h1>
            <p>Créez votre compte en quelques instants avec votre nom, votre e-mail et un mot de passe.</p>
          </div>
          <div className="auth-trust"><FiShield /><span>Un compte personnel pour vos futurs services de santé.</span></div>
          <div className="auth-brand-decoration" />
        </div>
        <div className="auth-form-panel">
          <div className="auth-mobile-brand"><FiActivity /> daily health</div>
          <div className="auth-form-heading"><span className="auth-kicker">INSCRIPTION GRATUITE</span><h2>Créer un compte</h2><p>Quelques informations suffisent pour commencer.</p></div>
          <form className="auth-form" onSubmit={onSubmit}>
            <label htmlFor="register-name">Nom complet</label>
            <div className="auth-input-wrap"><FiUser /><input id="register-name" type="text" autoComplete="name" placeholder="Votre nom" value={userName} onChange={e => setUserName(e.target.value)} maxLength={80} required /></div>
            <label htmlFor="register-email">Adresse e-mail</label>
            <div className="auth-input-wrap"><FiMail /><input id="register-email" type="email" autoComplete="email" placeholder="vous@exemple.com" value={userEmail} onChange={e => setUserEmail(e.target.value)} maxLength={254} required /></div>
            <label htmlFor="register-password">Mot de passe</label>
            <div className="auth-input-wrap"><FiLock /><input id="register-password" type={showPassword ? "text" : "password"} autoComplete="new-password" placeholder="8 caractères minimum" value={userPassword} onChange={e => setUserPassword(e.target.value)} minLength={8} required /><button className="auth-eye" type="button" onClick={() => setShowPassword(v => !v)} aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}>{showPassword ? <FiEyeOff /> : <FiEye />}</button></div>
            {error && <div className="auth-error" role="alert">{error}</div>}
            <button className="auth-submit" type="submit" disabled={loading}>{loading ? "Création du compte…" : "Créer mon compte"} {!loading && <FiArrowRight />}</button>
          </form>
          <div className="auth-divider"><span>OU</span></div>
          <GoogleSignInButton onCredential={onGoogleCredential} disabled={loading} />
          <p className="auth-switch">Vous avez déjà un compte ? <Link to="/login">Se connecter</Link></p>
          <p className="auth-legal">Vos données de compte sont utilisées pour créer votre espace personnel.</p>
        </div>
      </section>
    </main>
  );
}
