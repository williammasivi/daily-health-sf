import { useEffect, useRef, useState } from "react";

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

export default function GoogleSignInButton({ onCredential, disabled = false }) {
  const buttonRef = useRef(null);
  const [scriptReady, setScriptReady] = useState(Boolean(window.google?.accounts?.id));
  const [error, setError] = useState("");
  const [nonce] = useState(() => {
    const bytes = new Uint8Array(24);
    window.crypto.getRandomValues(bytes);
    return Array.from(bytes, (value) => value.toString(16).padStart(2, "0")).join("");
  });

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return undefined;
    if (window.google?.accounts?.id) {
      setScriptReady(true);
      return undefined;
    }

    let script = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
    const handleLoad = () => setScriptReady(true);
    if (!script) {
      script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.defer = true;
      script.onload = handleLoad;
      script.onerror = () => setError("Impossible de charger le service Google. Vérifiez votre connexion.");
      document.head.appendChild(script);
    } else {
      script.addEventListener("load", handleLoad);
    }

    return () => script?.removeEventListener("load", handleLoad);
  }, []);

  useEffect(() => {
    if (!scriptReady || !GOOGLE_CLIENT_ID || !buttonRef.current || !window.google?.accounts?.id) return;

    window.google.accounts.id.initialize({
      client_id: GOOGLE_CLIENT_ID,
      nonce,
      callback: (response) => {
        if (!response?.credential) {
          setError("Google n'a pas pu confirmer votre identité. Réessayez.");
          return;
        }
        setError("");
        onCredential(response.credential, nonce);
      },
    });
    buttonRef.current.innerHTML = "";
    window.google.accounts.id.renderButton(buttonRef.current, {
      type: "standard",
      theme: "outline",
      size: "large",
      text: "continue_with",
      shape: "rectangular",
      logo_alignment: "left",
      width: Math.min(buttonRef.current.clientWidth || 320, 380),
      locale: "fr",
    });
  }, [scriptReady, nonce, onCredential]);

  if (!GOOGLE_CLIENT_ID) {
    return (
      <div className="google-signin-unconfigured" role="status">
        <span className="google-g-mark" aria-hidden="true">G</span>
        <span>Connexion avec Google — configuration requise</span>
      </div>
    );
  }

  return (
    <div className={`google-signin-wrap ${disabled ? "is-disabled" : ""}`}>
      <div ref={buttonRef} className="google-signin-slot" />
      {error && <p className="auth-error" role="alert">{error}</p>}
      {!scriptReady && <span className="google-signin-loading">Chargement de Google…</span>}
    </div>
  );
}
