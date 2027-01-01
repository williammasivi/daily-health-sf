import { useEffect, useState } from "react";
import axios from "axios";
import tada from "../assets/sounds/Stand Still _ Step Up_ High Water (Official Soundtrack)(MP3_160K).mp3";
import { FaPlusCircle } from "react-icons/fa";
import DisplayHoraire from "../components/ui/DisplayHoraire";
import mainConfig from "../config/main.config";

const MedicationReminder = () => {
  const [reminders, setReminders] = useState([]);
  const [horaireTitle, setHoraireTitle] = useState("");
  const [heures, setHeures] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const api = axios.create({
    baseURL: mainConfig.BACKEND_URL.replace(/\/$/, ""),
  });

  const authConfig = () => {
    const token = localStorage.getItem("token");
    return token ? { headers: { Authorization: `Bearer ${token}` } } : null;
  };

  useEffect(() => {
    let active = true;
    async function loadHoraire() {
      const config = authConfig();
      if (!config) {
        if (active) {
          setError("Votre session a expiré. Reconnectez-vous.");
          setLoading(false);
        }
        return;
      }
      try {
        const response = await api.get("/api/horaires", config);
        if (active) setReminders(response.data.horaires.map((item) => ({ ...item, triggered: false })));
      } catch (err) {
        if (active) setError(err.response?.data?.message || "Impossible de charger vos rappels.");
      } finally {
        if (active) setLoading(false);
      }
    }
    loadHoraire();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const intervalId = setInterval(() => {
      const currentTime = new Date().toTimeString().slice(0, 5);
      setReminders((previous) => {
        let changed = false;
        const next = previous.map((reminder) => {
          if (reminder.heures === currentTime && !reminder.triggered) {
            changed = true;
            const sound = document.getElementById("alertSound");
            if (sound) sound.play().catch(() => {});
            return { ...reminder, triggered: true };
          }
          return reminder;
        });
        return changed ? next : previous;
      });
    }, 1000);
    return () => clearInterval(intervalId);
  }, []);

  const addReminder = async () => {
    setError("");
    setMessage("");
    const config = authConfig();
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
      const response = await api.post("/api/horaires", {
        horaireTitle: horaireTitle.trim(),
        heures,
      }, config);
      setReminders((previous) => [...previous, { ...response.data.horaire, triggered: false }]);
      setHoraireTitle("");
      setHeures("");
      setMessage("Rappel enregistré.");
    } catch (err) {
      setError(err.response?.data?.message || "L'enregistrement du rappel a échoué.");
    } finally {
      setSaving(false);
    }
  };

  const deleteHoraire = async (id) => {
    setError("");
    setMessage("");
    const config = authConfig();
    if (!config) {
      setError("Votre session a expiré. Reconnectez-vous.");
      return;
    }
    try {
      await api.delete(`/api/horaires/${encodeURIComponent(id)}`, config);
      setReminders((previous) => previous.filter((reminder) => reminder.horaireId !== id));
      setMessage("Rappel supprimé.");
    } catch (err) {
      setError(err.response?.data?.message || "La suppression du rappel a échoué.");
    }
  };

  return (
    <div className="p-8 rounded-lg shadow-lg text-black max-w-lg mx-auto mt-4 border border-gray-200">
      <audio className="hidden" id="alertSound" src={tada} preload="auto"></audio>
      <h2 className="text-3xl font-bold mb-6">Rappels de médicaments</h2>
      {error && <p role="alert" className="mb-4 rounded bg-red-50 p-3 text-red-700">{error}</p>}
      {message && <p role="status" className="mb-4 rounded bg-green-50 p-3 text-green-700">{message}</p>}
      <label htmlFor="medication" className="block text-sm font-medium">Nom du médicament</label>
      <input
        type="text"
        id="medication"
        maxLength={120}
        value={horaireTitle}
        onChange={(event) => setHoraireTitle(event.target.value)}
        className="mt-1 mb-4 p-3 w-full bg-white border border-gray-200 rounded"
      />
      <label htmlFor="time" className="block text-sm font-medium">Heure du rappel</label>
      <input
        type="time"
        id="time"
        value={heures}
        onChange={(event) => setHeures(event.target.value)}
        className="mt-1 mb-6 p-3 w-full border border-gray-200 rounded"
      />
      <button
        type="button"
        onClick={addReminder}
        disabled={saving}
        className="bg-blue-600 hover:bg-blue-700 text-white py-3 px-5 rounded flex items-center disabled:opacity-50"
      >
        <FaPlusCircle className="mr-2" /> {saving ? "Enregistrement…" : "Ajouter un rappel"}
      </button>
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
            handleDelete={() => deleteHoraire(reminder.horaireId)}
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
