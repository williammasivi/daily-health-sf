import { useEffect, useState } from "react";
import axios from "axios";
import mainConfig from "../config/main.config";

const api = axios.create({ baseURL: mainConfig.BACKEND_URL.replace(/\/$/, "") });
const auth = () => {
  const token = localStorage.getItem("token");
  return token ? { headers: { Authorization: "Bearer " + token } } : null;
};

function decodeKey(value) {
  const padded = value + "=".repeat((4 - (value.length % 4)) % 4);
  const raw = window.atob(padded.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (char) => char.charCodeAt(0));
}

export default function MedicationPushNotifications() {
  const [supported, setSupported] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const available = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
    setSupported(available);
    if (!available) return;
    const config = auth();
    if (!config) return;
    api.get("/api/push-subscriptions/status", config)
      .then((response) => setEnabled(Boolean(response.data.enabled)))
      .catch(() => {});
  }, []);

  const enable = async () => {
    setBusy(true); setError(""); setMessage("");
    try {
      const config = auth();
      if (!config) throw new Error("Votre session a expiré. Reconnectez-vous.");
      const permission = await Notification.requestPermission();
      if (permission !== "granted") throw new Error("Autorisez les notifications dans les paramètres de Chrome pour recevoir vos rappels.");
      const keyResponse = await api.get("/api/push/public-key");
      const registration = await navigator.serviceWorker.register("/service-worker.js", { scope: "/" });
      await navigator.serviceWorker.ready;
      let subscription = await registration.pushManager.getSubscription();
      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: decodeKey(keyResponse.data.publicKey),
        });
      }
      await api.post("/api/push-subscriptions", subscription.toJSON(), config);
      setEnabled(true);
      setMessage("Notifications activées sur cet appareil. La réception dépend de la connexion Internet et des réglages Android.");
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Activation des notifications impossible.");
    } finally {
      setBusy(false);
    }
  };

  const disable = async () => {
    setBusy(true); setError(""); setMessage("");
    try {
      const config = auth();
      if (!config) throw new Error("Votre session a expiré. Reconnectez-vous.");
      const registration = await navigator.serviceWorker.getRegistration("/");
      const subscription = await registration?.pushManager.getSubscription();
      if (subscription) {
        await api.delete("/api/push-subscriptions", { ...config, data: { endpoint: subscription.endpoint } });
        await subscription.unsubscribe();
      }
      setEnabled(false);
      setMessage("Notifications désactivées sur cet appareil.");
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Désactivation impossible.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mb-6 rounded-xl border border-blue-100 bg-blue-50 p-4" aria-labelledby="push-notifications-title">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 id="push-notifications-title" className="font-semibold text-blue-950">Notifications sur votre téléphone</h2>
          <p className="mt-1 text-sm text-blue-900">Recevez une alerte même lorsque Daily Health est fermé.</p>
        </div>
        {supported && (
          <button type="button" disabled={busy} onClick={enabled ? disable : enable}
            className="shrink-0 rounded-lg bg-blue-700 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50">
            {busy ? "Patientez…" : enabled ? "Désactiver" : "Activer les notifications"}
          </button>
        )}
      </div>
      {!supported && <p className="mt-3 text-sm text-amber-800">Les notifications Push ne sont pas prises en charge par ce navigateur. Ouvrez Daily Health dans Chrome sur Android.</p>}
      {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
      {message && <p role="status" className="mt-3 text-sm text-green-800">{message}</p>}
      {enabled && <p className="mt-2 text-xs text-blue-800">Cet appareil est enregistré pour recevoir les rappels.</p>}
    </section>
  );
}
