import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import tada from "../assets/sounds/Stand Still _ Step Up_ High Water (Official Soundtrack)(MP3_160K).mp3";
import { FaPlusCircle } from "react-icons/fa";
import DisplayHoraire from "../components/ui/DisplayHoraire";
import mainConfig from "../config/main.config";
import MedicationPushNotifications from "../components/MedicationPushNotifications";

const api = axios.create({ baseURL: mainConfig.BACKEND_URL.replace(/\/$/, "") });
const getAuthConfig = () => {
  const token = localStorage.getItem("token");
  return token ? { headers: { Authorization: `Bearer ${token}` } } : null;
};

const MedicationReminder = () => {
  const [reminders, setReminders] = useState([]);
  const [horaireTitle, setHoraireTitle] = useState("");
  const [heures, setHeures] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadHoraire = useCallback(async (signal) => {
    const config = getAuthConfig();
    if (!config) {
      setError("Votre session a expiré. Reconnectez-vous.");
      setLoading(false);
      return;
    }
    try {
      const response = await api.get("/api/horaires", { ...config, signal });
      setReminders((response.data.horaires || []).map((item) => ({ ...item, triggered: false })));
      setError("");
    } catch (err) {
      if (err.code !== "ERR_CANCELED") {
        setError(err.response?.data?.message || "Impossible de charger vos rappels.");
      }
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadHoraire(controller.signal);
    return () => controller.abort();
  }, [loadHoraire]);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      const currentTime = new Date().toTimeString().slice(0, 5);
      setReminders((previous) => {
        let changed = false;
        const next = previous.map((reminder) => {
          if (reminder.heures === currentTime && !reminder.triggered) {
            changed = true;
            document.getElementById("alertSound")?.play().catch(() => {});
            return { ...reminder, triggered: true };
          }
          return reminder;
        });
        return changed ? next : previous;
      });
    }, 1000);
    return () => window.clearInterval(intervalId);
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setHoraireTitle("");
    setHeures("");
  };

  const addOrUpdateReminder = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");
    const config = getAuthConfig();
    if (!config) {
      setError("Votre session a expiré. Reconnectez-vous.");
      return;
    }
    const title = horaireTitle.trim();
    if (title.length < 2 || title.length > 120 || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(heures)) {
      setError("Saisissez un nom de médicament (2 à 120 caractères) et une heure valide.");
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        const response = await api.put(`/api/horaires/${encodeURIComponent(editingId)}`, {
          horaireTitle: title, heures,
        }, config);
        setReminders((previous) => previous.map((item) =>
          item.horaireId === editingId ? { ...response.data.horaire, triggered: false } : item
        ));
        setMessage("Rappel modifié.");
      } else {
        const response = await api.post("/api/horaires", { horaireTitle: title, heures }, config);
        setReminders((previous) => [...previous, { ...response.data.horaire, triggered: false }]);
        setMessage("Rappel enregistré.");
      }
      resetForm();
      await loadHoraire();
    } catch (err) {
      setError(err.response?.data?.message || "L'enregistrement du rappel a échoué.");
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (reminder) => {
    setEditingId(reminder.horaireId);
    setHoraireTitle(reminder.horaireTitle);
    setHeures(reminder.heures);
    setError("");
    setMessage("");
    document.getElementById("medication")?.focus();
  };

  const deleteHoraire = async (id) => {
    setError("");
    setMessage("");
    const config = getAuthConfig();
    if (!config) {
      setError("Votre session a expiré. Reconnectez-vous.");
      return;
    }
    setDeletingId(id);
    try {
      await api.delete(`/api/horaires/${encodeURIComponent(id)}`, config);
      setReminders((previous) => previous.filter((reminder) => reminder.horaireId !== id));
      if (editingId === id) resetForm();
      setMessage("Rappel supprimé.");
    } catch (err) {
      setError(err.response?.data?.message || "La suppression du rappel a échoué.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <main className="mx-auto mt-4 w-full max-w-2xl rounded-2xl border border-gray-200 bg-white p-5 text-gray-900 shadow-sm sm:p-8">
      <audio className="hidden" id="alertSound" src={tada} preload="auto"></audio>
      <header className="mb-6">
        <p className="text-sm font-semibold uppercase tracking-wide text-blue-700">Organisation personnelle</p>
        <h1 className="mt-1 text-2xl font-bold sm:text-3xl">Rappels de médicaments</h1>
        <p className="mt-2 text-sm text-gray-600">Ajoutez et gérez vos horaires. Activez les notifications sur votre téléphone pour recevoir les alertes lorsque la page est fermée.</p>
      </header>
      <MedicationPushNotifications />
      {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {message && <p role="status" className="mb-4 rounded-lg bg-green-50 p-3 text-sm text-green-700">{message}</p>}
      <form onSubmit={addOrUpdateReminder} className="rounded-xl border border-gray-200 bg-gray-50 p-4">
        <label htmlFor="medication" className="block text-sm font-medium">Nom du médicament</label>
        <input
          type="text" id="medication" name="medication" maxLength={120} minLength={2} required
          value={horaireTitle} onChange={(event) => setHoraireTitle(event.target.value)}
          className="mt-1 mb-4 w-full rounded-lg border border-gray-300 bg-white p-3"
          autoComplete="off"
        />
        <label htmlFor="time" className="block text-sm font-medium">Heure du rappel</label>
        <input
          type="time" id="time" name="time" required value={heures}
          onChange={(event) => setHeures(event.target.value)}
          className="mt-1 mb-5 w-full rounded-lg border border-gray-300 bg-white p-3"
        />
        <div className="flex flex-wrap gap-3">
          <button type="submit" disabled={saving} className="inline-flex items-center rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white hover:bg-blue-800 disabled:opacity-50">
            <FaPlusCircle className="mr-2" /> {saving ? "Enregistrement…" : editingId ? "Enregistrer les modifications" : "Ajouter un rappel"}
          </button>
          {editingId && <button type="button" onClick={resetForm} className="rounded-lg border border-gray-300 px-5 py-3 font-semibold">Annuler</button>}
        </div>
      </form>
      <section className="mt-8" aria-labelledby="reminders-heading">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 id="reminders-heading" className="text-lg font-bold">Mes rappels enregistrés</h2>
          <span className="text-sm text-gray-500">{reminders.length} rappel(s)</span>
        </div>
        <ul className="space-y-3">
          {loading ? <li className="text-sm text-gray-500">Chargement des rappels…</li> :
            reminders.length === 0 ? <li className="rounded-lg bg-gray-50 p-4 text-sm text-gray-600">Aucun rappel enregistré.</li> :
              reminders.map((reminder) => (
                <DisplayHoraire
                  key={reminder.horaireId}
                  medication={reminder.horaireTitle}
                  time={reminder.heures}
                  handleEdit={() => startEdit(reminder)}
                  handleDelete={() => deleteHoraire(reminder.horaireId)}
                  deleting={deletingId === reminder.horaireId}
                />
              ))}
        </ul>
      </section>
      <p className="mt-6 text-xs text-gray-500">Important : ces rappels ne remplacent pas une prescription médicale. Les notifications Push nécessitent une connexion Internet, l'autorisation du navigateur et un service de distribution actif.</p>
    </main>
  );
};

export default MedicationReminder;
