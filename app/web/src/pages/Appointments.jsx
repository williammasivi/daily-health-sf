import React, { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import { FiArrowLeft, FiCalendar, FiCheckCircle, FiClock, FiPlus, FiRefreshCw, FiTrash2, FiUser, FiXCircle } from "react-icons/fi";
import mainConfig from "../config/main.config";

const emptyForm = { patientId: "", scheduledAt: "", reason: "" };
const statusLabels = {
  PLANIFIE: "Planifié",
  CONFIRME: "Confirmé",
  ANNULE: "Annulé",
  TERMINE: "Terminé",
};

function localDateTimeValue(date) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}

function formatDate(value) {
  return new Intl.DateTimeFormat("fr-FR", {
    weekday: "long", day: "2-digit", month: "long", year: "numeric",
  }).format(new Date(value));
}

function formatTime(value) {
  return new Intl.DateTimeFormat("fr-FR", {
    hour: "2-digit", minute: "2-digit",
  }).format(new Date(value));
}

export default function Appointments() {
  const [patients, setPatients] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const api = useCallback(() => axios.create({
    baseURL: mainConfig.BACKEND_URL.replace(/\/$/, ""),
    headers: { Authorization: `Bearer ${localStorage.getItem("token") || ""}` },
  }), []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [patientResponse, appointmentResponse] = await Promise.all([
        api().get("/api/patients"),
        api().get("/api/appointments"),
      ]);
      const nextPatients = patientResponse.data.patients || [];
      setPatients(nextPatients);
      setAppointments(appointmentResponse.data.appointments || []);
      setForm(current => ({
        ...current,
        patientId: current.patientId || nextPatients[0]?.patientId || "",
      }));
    } catch (err) {
      setError(err.response?.data?.message || "Impossible de charger les rendez-vous. Vérifiez votre connexion.");
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => { loadData(); }, [loadData]);

  const change = (event) => setForm(current => ({ ...current, [event.target.name]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await api().post("/api/appointments", {
        patientId: form.patientId,
        scheduledAt: new Date(form.scheduledAt).toISOString(),
        reason: form.reason,
      });
      setForm(current => ({ ...emptyForm, patientId: current.patientId }));
      setNotice("Le rendez-vous a été enregistré.");
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || "L'enregistrement a échoué. Réessayez.");
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (appointmentId, status) => {
    setError("");
    setNotice("");
    try {
      const response = await api().patch(`/api/appointments/${appointmentId}/status`, { status });
      setAppointments(current => current.map(item => item.appointmentId === appointmentId ? response.data.appointment : item));
      setNotice("Le statut du rendez-vous a été mis à jour.");
    } catch (err) {
      setError(err.response?.data?.message || "La mise à jour a échoué.");
    }
  };

  const remove = async (appointmentId) => {
    if (!window.confirm("Supprimer définitivement ce rendez-vous ?")) return;
    setError("");
    setNotice("");
    try {
      await api().delete(`/api/appointments/${appointmentId}`);
      setAppointments(current => current.filter(item => item.appointmentId !== appointmentId));
      setNotice("Le rendez-vous a été supprimé.");
    } catch (err) {
      setError(err.response?.data?.message || "La suppression a échoué.");
    }
  };

  const grouped = useMemo(() => {
    const today = new Date();
    const key = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    return {
      today: appointments.filter(item => {
        const date = new Date(item.scheduledAt);
        return date.getFullYear() === today.getFullYear() && date.getMonth() === today.getMonth() && date.getDate() === today.getDate();
      }),
      upcoming: appointments.filter(item => {
        const date = new Date(item.scheduledAt);
        return date > today && !(date.getFullYear() === today.getFullYear() && date.getMonth() === today.getMonth() && date.getDate() === today.getDate());
      }),
      key,
    };
  }, [appointments]);

  const renderAppointment = (appointment) => (
    <article key={appointment.appointmentId} className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-bold text-slate-800">{appointment.patient?.fullName || "Patient"}</h3>
          <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${appointment.status === "ANNULE" ? "bg-red-50 text-red-700" : appointment.status === "CONFIRME" ? "bg-emerald-50 text-emerald-700" : appointment.status === "TERMINE" ? "bg-slate-100 text-slate-700" : "bg-blue-50 text-blue-700"}`}>{statusLabels[appointment.status] || appointment.status}</span>
        </div>
        <p className="mt-2 flex items-center gap-2 text-sm font-semibold text-slate-700"><FiCalendar /> {formatDate(appointment.scheduledAt)}</p>
        <p className="mt-1 flex items-center gap-2 text-sm text-slate-600"><FiClock /> {formatTime(appointment.scheduledAt)}{appointment.patient?.phone ? ` · ${appointment.patient.phone}` : ""}</p>
        {appointment.reason && <p className="mt-2 text-sm text-slate-500">Motif : {appointment.reason}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <select aria-label={`Statut de ${appointment.patient?.fullName || "ce rendez-vous"}`} value={appointment.status} onChange={event => updateStatus(appointment.appointmentId, event.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700">
          {Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <button type="button" onClick={() => remove(appointment.appointmentId)} className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50"><FiTrash2 /> Supprimer</button>
      </div>
    </article>
  );

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 sm:px-8">
      <div className="mx-auto max-w-5xl">
        <Link to="/" className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-blue-700 hover:text-blue-900"><FiArrowLeft /> Retour au tableau de bord</Link>
        <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
          <div><p className="text-xs font-bold uppercase tracking-widest text-blue-600">Organisation des consultations</p><h1 className="mt-2 text-3xl font-extrabold text-slate-800">Rendez-vous</h1><p className="mt-2 text-base text-slate-600">Planifiez et retrouvez les consultations de vos patients.</p></div>
          <button type="button" onClick={loadData} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm"><FiRefreshCw /> Actualiser</button>
        </div>
        {error && <div role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</div>}
        {notice && <div role="status" className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{notice}</div>}

        <section className="mb-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-5 flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-xl bg-blue-50 text-xl text-blue-700"><FiPlus /></span><div><h2 className="text-xl font-bold text-slate-800">Nouveau rendez-vous</h2><p className="text-sm text-slate-500">Choisissez un patient déjà enregistré.</p></div></div>
          {patients.length === 0 && !loading ? <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">Vous devez d’abord enregistrer un patient dans la rubrique Patients avant de planifier un rendez-vous. <Link to="/patients" className="font-bold underline">Ouvrir les patients</Link>.</div> : (
            <form onSubmit={submit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="text-sm font-semibold text-slate-700 sm:col-span-2">Patient *
                <select required name="patientId" value={form.patientId} onChange={change} className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100">
                  {patients.map(patient => <option key={patient.patientId} value={patient.patientId}>{patient.fullName}</option>)}
                </select>
              </label>
              <label className="text-sm font-semibold text-slate-700">Date et heure *
                <input required type="datetime-local" name="scheduledAt" min={localDateTimeValue(new Date())} value={form.scheduledAt} onChange={change} className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 text-base font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
              </label>
              <label className="text-sm font-semibold text-slate-700">Motif (facultatif)
                <input name="reason" value={form.reason} onChange={change} maxLength={160} placeholder="Ex. : consultation générale" className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 text-base font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
              </label>
              <div className="sm:col-span-2"><button disabled={saving || loading || patients.length === 0} type="submit" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-blue-700 px-6 py-3 text-base font-bold text-white shadow-sm hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60">{saving ? "Enregistrement..." : <><FiPlus /> Enregistrer le rendez-vous</>}</button></div>
            </form>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2"><div><h2 className="text-xl font-bold text-slate-800">Agenda des rendez-vous</h2><p className="mt-1 text-sm text-slate-500">Les rendez-vous sont classés par date et heure.</p></div><span className="rounded-full bg-blue-50 px-3 py-1 text-sm font-bold text-blue-700">{appointments.length}</span></div>
          {loading ? <p className="py-8 text-center text-slate-500">Chargement des rendez-vous...</p> : appointments.length === 0 ? <div className="py-10 text-center"><FiCalendar className="mx-auto text-4xl text-slate-300" /><p className="mt-3 font-semibold text-slate-700">Aucun rendez-vous enregistré</p><p className="mt-1 text-sm text-slate-500">Les rendez-vous créés apparaîtront ici.</p></div> : (
            <div className="space-y-6">
              {grouped.today.length > 0 && <div><h3 className="mb-3 flex items-center gap-2 font-bold text-slate-800"><FiClock /> Aujourd’hui ({grouped.today.length})</h3><div className="space-y-3">{grouped.today.map(renderAppointment)}</div></div>}
              {grouped.upcoming.length > 0 && <div><h3 className="mb-3 flex items-center gap-2 font-bold text-slate-800"><FiCalendar /> À venir ({grouped.upcoming.length})</h3><div className="space-y-3">{grouped.upcoming.map(renderAppointment)}</div></div>}
              {appointments.some(item => new Date(item.scheduledAt) < new Date() && item.status !== "TERMINE" && item.status !== "ANNULE") && <div><h3 className="mb-3 font-bold text-slate-800">Passés</h3><div className="space-y-3">{appointments.filter(item => new Date(item.scheduledAt) < new Date() && item.status !== "TERMINE" && item.status !== "ANNULE").map(renderAppointment)}</div></div>}
            </div>
          )}
        </section>
        <p className="mt-5 text-xs leading-5 text-slate-500">Les rendez-vous sont privés et visibles uniquement depuis le compte qui les a créés. Évitez d’inscrire des diagnostics ou des détails médicaux sensibles dans le champ motif.</p>
      </div>
    </main>
  );
}
