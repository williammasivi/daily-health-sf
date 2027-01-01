import { useCallback, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import {
  FiActivity, FiMail, FiLock, FiArrowRight, FiShield,
  FiCheckCircle, FiEye, FiEyeOff
} from "react-icons/fi";
import mainConfig from "../../config/main.config";
import GoogleSignInButton from "./GoogleSignInButton";

export default function LoginForm() {
  const navigate = useNavigate();
  const [userEmail, setUserEmail] = useState("");
  const [userPassword, setUserPassword] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [mode, setMode] = useState("password");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  const apiUrl = () => (mainConfig.AUTH_API_URL || mainConfig.BACKEND_URL).replace(/\/$/, "");

  const saveSession = (data) => {
    if (!data?.accessToken || !data?.userId) {
      throw new Error("La réponse du serveur est incomplète. Réessayez.");
    }
    localStorage.setItem("token", data.accessToken);
    localStorage.setItem("id", data.userId);
    localStorage.setItem("userName", data.userName || "");
    localStorage.setItem("userEmail", data.userEmail || userEmail.trim().toLowerCase());
    if (data.role) localStorage.setItem("userRole", data.role);
    navigate("/", { replace: true });
  };

  const onPasswordLogin = async (event) => {
    event.preventDefault();
    setError("");
    setNotice("");
    setLoading(true);
    try {
      const response = await axios.post(`${apiUrl()}/auth/signin`, {
        userEmail: userEmail.trim().toLowerCase(),
        userPassword,
      });
      saveSession(response.data.data);
    } catch (err) {
      setError(err.response?.data?.message || (err.response ? `Le serveur a répondu avec une erreur (${err.response.status}). Vérifiez le service de connexion.` : `Connexion impossible (${err.code || "erreur réseau"}). Vérifiez votre connexion puis réessayez.`));
    } finally {
      setLoading(false);
    }
  };

  const retryPasswordLogin = () => onPasswordLogin({ preventDefault() {} });

  const requestCode = async (event) => {
    event.preventDefault();
    setError("");
    setNotice("");
    setLoading(true);
    try {
      const response = await axios.post(`${apiUrl()}/auth/email/request-code`, {
        userEmail: userEmail.trim().toLowerCase(),
      });
      setMode(mode === "reset-request" ? "reset" : "code");
      setNotice(response.data.message || "Vérifiez votre boîte e-mail pour retrouver le code.");
    } catch (err) {
      setError(err.response?.data?.message || "Impossible d'envoyer le code. Réessayez.");
    } finally {
      setLoading(false);
    }
  };

  const resetPassword = async (event) => {
    event.preventDefault(); setError(""); setNotice(""); setLoading(true);
    try {
      const response = await axios.post(apiUrl() + "/auth/email/reset-password", { userEmail: userEmail.trim().toLowerCase(), code: code.trim(), newPassword });
      setNotice(response.data.message || "Mot de passe réinitialisé. Connectez-vous.");
      setMode("password"); setCode(""); setNewPassword(""); setUserPassword("");
    } catch (err) { setError(err.response?.data?.message || "Impossible de réinitialiser le mot de passe."); }
    finally { setLoading(false); }
  };
  const verifyCode = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await axios.post(`${apiUrl()}/auth/email/verify-code`, {
        userEmail: userEmail.trim().toLowerCase(),
        code: code.trim(),
      });
      saveSession(response.data.data);
    } catch (err) {
      setError(err.response?.data?.message || "Code incorrect ou expiré.");
    } finally {
      setLoading(false);
    }
  };

  const onGoogleCredential = useCallback(async (credential, nonce) => {
    setError("");
    setLoading(true);
    try {
      const response = await axios.post(`${apiUrl()}/auth/google`, { credential, nonce });
      saveSession(response.data.data);
    } catch (err) {
      setError(err.response?.data?.message || "Connexion avec Google impossible. Réessayez.");
    } finally {
      setLoading(false);
    }
  }, [navigate, userEmail]);

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError("");
    setNotice("");
    setCode("");
    setUserPassword("");
  };

  return (
    <main className="auth-screen">
      <section className="auth-card">
        <div className="auth-brand-panel">
          <div className="auth-brand">
            <span className="auth-brand-icon"><FiActivity /></span>
            <span>daily health<small>HEALTHCARE ECOSYSTEM</small></span>
          </div>
          <div className="auth-brand-message">
            <span className="auth-kicker">VOTRE SANTÉ, AU CENTRE</span>
            <h1>La santé connectée, plus simplement.</h1>
            <p>Retrouvez votre espace santé grâce à une connexion simple et sécurisée.</p>
          </div>
          <div className="auth-trust"><FiShield /><span>Vos informations personnelles restent protégées.</span></div>
          <div className="auth-brand-decoration" />
        </div>

        <div className="auth-form-panel">
          <div className="auth-mobile-brand"><FiActivity /> daily health</div>
          <div className="auth-form-heading">
            <span className="auth-kicker">
              {mode === "code" || mode === "reset" ? "VÉRIFICATION DE L'E-MAIL" : mode === "reset-request" ? "RÉINITIALISATION DU MOT DE PASSE" : "CONNEXION SÉCURISÉE"}
            </span>
            <h2>{mode === "code" ? "Vérifiez votre boîte e-mail" : mode === "reset-request" ? "Réinitialiser le mot de passe" : mode === "reset" ? "Choisissez un nouveau mot de passe" : "Bienvenue"}</h2>
            <p>
              {mode === "code"
                ? `Saisissez le code à 6 chiffres envoyé à ${userEmail}.`
                : "Connectez-vous avec votre adresse e-mail et votre mot de passe, ou choisissez une autre méthode."}
            </p>
          </div>

          {mode === "password" && (
            <form className="auth-form" onSubmit={onPasswordLogin}>
              <label htmlFor="login-email">Adresse e-mail</label>
              <div className="auth-input-wrap">
                <FiMail />
                <input id="login-email" type="email" autoComplete="email" placeholder="vous@exemple.com"
                  value={userEmail} onChange={(event) => setUserEmail(event.target.value)} maxLength={254} required />
              </div>
              <label htmlFor="login-password">Mot de passe</label>
              <div className="auth-input-wrap">
                <FiLock />
                <input id="login-password" type={showPassword ? "text" : "password"} autoComplete="current-password"
                  placeholder="Votre mot de passe" value={userPassword}
                  onChange={(event) => setUserPassword(event.target.value)} maxLength={72} required />
                <button className="auth-eye" type="button" onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}>
                  {showPassword ? <FiEyeOff /> : <FiEye />}
                </button>
              </div>
              {error && <div className="auth-error" role="alert">{error}</div>}
              {error && <button className="auth-back" type="button" onClick={retryPasswordLogin} disabled={loading}>Réessayer</button>}
              <button className="auth-submit" type="submit" disabled={loading}>
                {loading ? "Connexion…" : "Se connecter"} {!loading && <FiArrowRight />}
              </button>
              <button className="auth-back" type="button" onClick={() => switchMode("reset-request")}>Mot de passe oublié ?</button>
              <button className="auth-back" type="button" onClick={() => switchMode("email")}>
                Recevoir un code par e-mail
              </button>
            </form>
          )}

          {mode === "reset-request" && (
            <form className="auth-form" onSubmit={requestCode}>
              <label htmlFor="reset-email">Adresse e-mail du compte</label>
              <div className="auth-input-wrap"><FiMail /><input id="reset-email" type="email" autoComplete="email" value={userEmail} onChange={(event) => setUserEmail(event.target.value)} maxLength={254} required /></div>
              {error && <div className="auth-error" role="alert">{error}</div>}
              <button className="auth-submit" type="submit" disabled={loading}>{loading ? "Envoi du code…" : "Envoyer le code de récupération"} {!loading && <FiArrowRight />}</button>
              <button className="auth-back" type="button" onClick={() => switchMode("password")}>Retour à la connexion</button>
            </form>
          )}

          {mode === "reset" && (
            <form className="auth-form" onSubmit={resetPassword}>
              <label htmlFor="reset-code">Code reçu par e-mail</label>
              <div className="auth-input-wrap"><FiCheckCircle /><input id="reset-code" type="text" inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))} minLength={6} maxLength={6} pattern="[0-9]{6}" required /></div>
              <label htmlFor="new-password">Nouveau mot de passe (8 caractères minimum)</label>
              <div className="auth-input-wrap"><FiLock /><input id="new-password" type="password" autoComplete="new-password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} minLength={8} maxLength={72} required /></div>
              {notice && <div className="auth-success" role="status">{notice}</div>}
              {error && <div className="auth-error" role="alert">{error}</div>}
              <button className="auth-submit" type="submit" disabled={loading || code.length !== 6 || newPassword.length < 8}>{loading ? "Réinitialisation…" : "Enregistrer le nouveau mot de passe"} {!loading && <FiArrowRight />}</button>
              <button className="auth-back" type="button" onClick={() => switchMode("reset-request")}>Renvoyer un code</button>
            </form>
          )}
          {mode === "email" && (
            <form className="auth-form" onSubmit={requestCode}>
              <label htmlFor="code-email">Adresse e-mail</label>
              <div className="auth-input-wrap">
                <FiMail />
                <input id="code-email" type="email" autoComplete="email" placeholder="vous@exemple.com"
                  value={userEmail} onChange={(event) => setUserEmail(event.target.value)} maxLength={254} required />
              </div>
              {error && <div className="auth-error" role="alert">{error}</div>}
              <button className="auth-submit" type="submit" disabled={loading}>
                {loading ? "Envoi du code…" : "Recevoir mon code"} {!loading && <FiArrowRight />}
              </button>
              <button className="auth-back" type="button" onClick={() => switchMode("password")}>
                Revenir à la connexion par mot de passe
              </button>
            </form>
          )}

          {mode === "code" && (
            <form className="auth-form" onSubmit={verifyCode}>
              <label htmlFor="login-code">Code de vérification</label>
              <div className="auth-input-wrap">
                <FiCheckCircle />
                <input id="login-code" type="text" inputMode="numeric" autoComplete="one-time-code"
                  placeholder="123456" value={code}
                  onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                  minLength={6} maxLength={6} pattern="[0-9]{6}" required />
              </div>
              {notice && <div className="auth-success" role="status">{notice}</div>}
              {error && <div className="auth-error" role="alert">{error}</div>}
              <button className="auth-submit" type="submit" disabled={loading || code.length !== 6}>
                {loading ? "Vérification…" : "Vérifier et continuer"} {!loading && <FiArrowRight />}
              </button>
              <button className="auth-back" type="button" onClick={() => switchMode("email")}>
                Modifier l'adresse e-mail
              </button>
            </form>
          )}

          <div className="auth-divider"><span>OU</span></div>
          <GoogleSignInButton onCredential={onGoogleCredential} disabled={loading} />
          <p className="auth-switch">Première visite ? <Link to="/register">Créer un compte</Link></p>
          <p className="auth-legal">Ne partagez jamais votre mot de passe ou votre code de connexion.</p>
        </div>
      </section>
    </main>
  );
}
