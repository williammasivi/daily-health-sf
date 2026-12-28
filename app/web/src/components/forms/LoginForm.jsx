import { useCallback, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { FiActivity, FiMail, FiArrowRight, FiShield, FiCheckCircle } from "react-icons/fi";
import mainConfig from "../../config/main.config";
import GoogleSignInButton from "./GoogleSignInButton";

export default function LoginForm() {
  const navigate = useNavigate();
  const [userEmail, setUserEmail] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState("email");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  const saveSession = (data) => {
    const { accessToken, userId, userName, userEmail: email } = data;
    localStorage.setItem("token", accessToken);
    localStorage.setItem("id", userId);
    localStorage.setItem("userName", userName);
    localStorage.setItem("userEmail", email);
    navigate("/", { replace: true });
  };

  const onGoogleCredential = useCallback(async (credential, nonce) => {
    setError(""); setLoading(true);
    try {
      const baseUrl = mainConfig.BACKEND_URL.replace(/\/$/, "");
      const response = await axios.post(`${baseUrl}/auth/google`, { credential, nonce });
      saveSession(response.data.data);
    } catch (err) {
      setError(err.response?.data?.message || "Connexion avec Google impossible. Réessayez.");
    } finally { setLoading(false); }
  }, [navigate]);

  const requestCode = async (event) => {
    event.preventDefault(); setError(""); setNotice("");
    setLoading(true);
    try {
      const baseUrl = mainConfig.BACKEND_URL.replace(/\/$/, "");
      const response = await axios.post(`${baseUrl}/auth/email/request-code`, { userEmail: userEmail.trim().toLowerCase() });
      setStep("code");
      setNotice(response.data.message || "Vérifiez votre boîte e-mail pour retrouver le code.");
    } catch (err) {
      setError(err.response?.data?.message || "Impossible d'envoyer le code. Réessayez.");
    } finally { setLoading(false); }
  };

  const verifyCode = async (event) => {
    event.preventDefault(); setError(""); setLoading(true);
    try {
      const baseUrl = mainConfig.BACKEND_URL.replace(/\/$/, "");
      const response = await axios.post(`${baseUrl}/auth/email/verify-code`, {
        userEmail: userEmail.trim().toLowerCase(), code: code.trim()
      });
      saveSession(response.data.data);
    } catch (err) {
      setError(err.response?.data?.message || "Code incorrect ou expiré.");
    } finally { setLoading(false); }
  };

  return (
    <main className="auth-screen">
      <section className="auth-card">
        <div className="auth-brand-panel">
          <div className="auth-brand"><span className="auth-brand-icon"><FiActivity /></span><span>daily health<small>HEALTHCARE ECOSYSTEM</small></span></div>
          <div className="auth-brand-message">
            <span className="auth-kicker">VOTRE SANTÉ, AU CENTRE</span>
            <h1>La santé connectée, plus simplement.</h1>
            <p>Un accès simple et sécurisé à votre espace santé, sans mot de passe à retenir.</p>
          </div>
          <div className="auth-trust"><FiShield /><span>Vos informations personnelles restent protégées.</span></div>
          <div className="auth-brand-decoration" />
        </div>
        <div className="auth-form-panel">
          <div className="auth-mobile-brand"><FiActivity /> daily health</div>
          <div className="auth-form-heading">
            <span className="auth-kicker">{step === "email" ? "CONNEXION SÉCURISÉE" : "VÉRIFICATION DE L'E-MAIL"}</span>
            <h2>{step === "email" ? "Bienvenue" : "Vérifiez votre boîte e-mail"}</h2>
            <p>{step === "email" ? "Saisissez votre adresse e-mail. Nous vous enverrons un code de connexion." : `Un code à 6 chiffres a été demandé pour ${userEmail}.`}</p>
          </div>
          {step === "email" ? (
            <form className="auth-form" onSubmit={requestCode}>
              <label htmlFor="login-email">Adresse e-mail</label>
              <div className="auth-input-wrap"><FiMail /><input id="login-email" type="email" autoComplete="email" placeholder="vous@exemple.com" value={userEmail} onChange={e => setUserEmail(e.target.value)} maxLength={254} required /></div>
              {error && <div className="auth-error" role="alert">{error}</div>}
              <button className="auth-submit" type="submit" disabled={loading}>{loading ? "Envoi du code…" : "Recevoir mon code"} {!loading && <FiArrowRight />}</button>
            </form>
          ) : (
            <form className="auth-form" onSubmit={verifyCode}>
              <label htmlFor="login-code">Code de vérification</label>
              <div className="auth-input-wrap"><FiCheckCircle /><input id="login-code" type="text" inputMode="numeric" autoComplete="one-time-code" placeholder="123456" value={code} onChange={e => setCode(e.target.value.replace(/\D/g, "").slice(0,6))} minLength={6} maxLength={6} pattern="[0-9]{6}" required /></div>
              {notice && <div className="auth-success" role="status">{notice}</div>}
              {error && <div className="auth-error" role="alert">{error}</div>}
              <button className="auth-submit" type="submit" disabled={loading || code.length !== 6}>{loading ? "Vérification…" : "Vérifier et continuer"} {!loading && <FiArrowRight />}</button>
              <button className="auth-back" type="button" onClick={() => { setStep("email"); setCode(""); setError(""); setNotice(""); }}>Modifier l'adresse e-mail</button>
            </form>
          )}
          <div className="auth-divider"><span>OU</span></div>
          <GoogleSignInButton onCredential={onGoogleCredential} disabled={loading} />
          <p className="auth-switch">Première visite ? Votre compte sera créé automatiquement après vérification de votre e-mail.</p>
          <p className="auth-legal">Ne partagez jamais votre code de connexion avec quelqu'un.</p>
        </div>
      </section>
    </main>
  );
}
