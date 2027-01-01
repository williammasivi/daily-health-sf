import { useEffect, useState } from "react";
import axios from "axios";
import tada from "../assets/sounds/Stand Still _ Step Up_ High Water (Official Soundtrack)(MP3_160K).mp3";
import { FaPlusCircle } from "react-icons/fa";
import DisplayHoraire from "../components/ui/DisplayHoraire";
import mainConfig from "../config/main.config";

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

  const loadHoraire = async () => {
    const config = getAuthConfig();
    if (!config) {
      setError("Votre session a expiré. Reconnectez-vous.");
      setLoading(false);
      return;
    }
    try {
      const response = await api.get("/api/horaires", config);
      setReminders((response.data.horaires || []).map((item) => ({ ...item, triggered: false })));
    } catch (err) {
      setError(err.response?.data?.message || "Impossible de charger vos rappels.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHoraire();
  }, []);

  useEffect(() => {
    const intervalId = setInterval(() => {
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
    return () => clearInterval(intervalId);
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
    if (!horaireTitle.trim() || !heures) {
      setError("Saisissez le nom du médicament et l'heure du rappel.");
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        const response = await api.put(`/api/horaires/${encodeURIComponent(editingId)}`, {
          horaireTitle: horaireTitle.trim(), heures,
        }, config);
        setReminders((previous) => previous.map((item) =>
          item.horaireId === editingId ? { ...response.data.horaire, triggered: false } : item
        ));
        setMessage("Rappel modifié.");
      } else {
        const response = await api.post("/api/horaires", {
          horaireTitle: horaireTitle.trim(), heures,
        }, config);
        setReminders((previous) => [...previous, { ...response.data.horaire, triggered: false }]);
        setMessage("Rappel enregistré.");
      }
      resetForm();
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
    <div className="p-8 rounded-lg shadow-lg text-black max-w-lg mx-auto mt-4 border border-gray-200">
      <audio className="hidden" id="alertSound" src={tada} preload="auto"></audio>
      <h2 className="text-3xl font-bold mb-6">Rappels de médicaments</h2>
      {error && <p role="alert" className="mb-4 rounded bg-red-50 p-3 text-red-700">{error}</p>}
      {message && <p role="status" className="mb-4 rounded bg-green-50 p-3 text-green-700">{message}</p>}
      <form onSubmit={addOrUpdateReminder}>
        <label htmlFor="medication" className="block text-sm font-medium">Nom du médicament</label>
        <input
          type="text" id="medication" maxLength={120} minLength={2} required
          value={horaireTitle} onChange={(event) => setHoraireTitle(event.target.value)}
          className="mt-1 mb-4 p-3 w-full bg-white border border-gray-200 rounded"
        />
        <label htmlFor="time" className="block text-sm font-medium">Heure du rappel</label>
        <input
          type="time" id="time" required value={heures}
          onChange={(event) => setHeures(event.target.value)}
          className="mt-1 mb-6 p-3 w-full border border-gray-200 rounded"
        />
        <div className="flex gap-3 flex-wrap">
          <button type="submit" disabled={saving} className="bg-blue-600 hover:bg-blue-700 text-white py-3 px-5 rounded flex items-center disabled:opacity-50">
            <FaPlusCircle className="mr-2" /> {saving ? "Enregistrement…" : editingId ? "Enregistrer les modifications" : "Ajouter un rappel"}
          </button>
          {editingId && <button type="button" onClick={resetForm} className="border border-gray-300 py-3 px-5 rounded">Annuler</button>}
        </div>
      </form>
      <ul className="mt-8 space-y-4">
        {loading ? (
          <li className="text-sm text-gray-500">Chargement des rappels…</li>
        ) : reminders.length === 0 ? (
          <li className="text-sm text-gray-500">Aucun rappel enregistré.</li>
        ) : reminders.map((reminder) => (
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
      <p className="mt-5 text-xs text-gray-500">
        Les alertes sonores fonctionnent lorsque cette page est ouverte. Elles ne remplacent pas une prescription ni une alarme système du téléphone.
      </p>
    </div>
  );
};

export default MedicationReminder;
