import React, { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import { FiArrowLeft, FiCalendar, FiClock, FiEdit2, FiPlus, FiRefreshCw, FiTrash2, FiX } from "react-icons/fi";
import mainConfig from "../config/main.config";

const blankForm = { title: "", patientId: "", startsAt: "", durationMinutes: "30", status: "PLANIFIE", notes: "" };
const statuses = [
  { value: "PLANIFIE", label: "Planifié" },
  { value: "CONFIRME", label: "Confirmé" },
  { value: "TERMINE", label: "Terminé" },
  { value: "ANNULE", label: "Annulé" },
];

function localDateTime(value) {
  const date = new Date(value);
  const pad = n => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
function todayInput() {
  const now = new Date();
  const pad = n => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T09:00`;
}
function dateLabel(value) {
  return new Date(value).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" });
}

export default function Appointments() {
  const [appointments, setAppointments] = useState([]);
  const [patients, setPatients] = useState([]);
  const [form, setForm] = useState({ ...blankForm, startsAt: todayInput() });
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showPast, setShowPast] = useState(false);

  const api = useCallback(() => axios.create({
    baseURL: mainConfig.BACKEND_URL.replace(/\/$/, ""),
    headers: { Authorization: `Bearer ${localStorage.getItem("token") || ""}` },
    timeout: 15000,
  }), []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [appointmentsResponse, patientsResponse] = await Promise.all([
        api().get("/api/appointments"),
        api().get("/api/patients"),
      ]);
      setAppointments(Array.isArray(appointmentsResponse.data?.appointments) ? appointmentsResponse.data.appointments : []);
      setPatients(Array.isArray(patientsResponse.data?.patients) ? patientsResponse.data.patients : []);
    } catch (err) {
      setError(err.response?.data?.message || "Impossible de charger les rendez-vous. Vérifiez votre connexion.");
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => { loadData(); }, [loadData]);

  const today = new Date();
  const todayAppointments = useMemo(() => appointments.filter(item => {
    const date = new Date(item.startsAt);
    return date.getFullYear() === today.getFullYear() && date.getMonth() === today.getMonth() && date.getDate() === today.getDate() && item.status !== "ANNULE";
  }), [appointments]);
  const visibleAppointments = useMemo(() => appointments.filter(item => showPast || new Date(item.startsAt) >= new Date(new Date().setHours(0,0,0,0))), [appointments, showPast]);

  const resetForm = () => {
    setForm({ ...blankForm, startsAt: todayInput() });
    setEditingId(null);
  };
  const startEdit = item => {
    setEditingId(item.appointmentId);
    setForm({
      title: item.title,
      patientId: item.patientId || "",
      startsAt: localDateTime(item.startsAt),
      durationMinutes: String(item.durationMinutes || 30),
      status: item.status,
      notes: item.notes || "",
    });
    setError("");
    setNotice("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const change = event => setForm(current => ({ ...current, [event.target.name]: event.target.value }));

  const submit = async event => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const payload = {
        ...form,
        startsAt: new Date(form.startsAt).toISOString(),
        durationMinutes: Number(form.durationMinutes),
        patientId: form.patientId || null,
      };
      if (editingId) {
        await api().put(`/api/appointments/${editingId}`, payload);
        setNotice("Le rendez-vous a été modifié.");
      } else {
        await api().post("/api/appointments", payload);
        setNotice("Le rendez-vous a été enregistré.");
      }
      resetForm();
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || "L'opération a échoué. Réessayez.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async id => {
    if (!window.confirm("Supprimer définitivement ce rendez-vous ?")) return;
    setError("");
    setNotice("");
    try {
      await api().delete(`/api/appointments/${id}`);
      setAppointments(current => current.filter(item => item.appointmentId !== id));
      setNotice("Le rendez-vous a été supprimé.");
      if (editingId === id) resetForm();
    } catch (err) {
      setError(err.response?.data?.message || "La suppression a échoué.");
    }
  };

  const statusLabel = value => statuses.find(item => item.value === value)?.label || value;

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 sm:px-8">
      <div className="mx-auto max-w-5xl">
        <Link to="/" className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-blue-700 hover:text-blue-900"><FiArrowLeft /> Retour au tableau de bord</Link>
        <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
          <div><p className="text-xs font-bold uppercase tracking-widest text-blue-600">Organisation des soins</p><h1 className="mt-2 text-3xl font-extrabold text-slate-800">Rendez-vous</h1><p className="mt-2 text-base text-slate-600">Planifiez et suivez les rendez-vous de vos patients.</p></div>
          <button type="button" onClick={loadData} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm"><FiRefreshCw /> Actualiser</button>
        </div>

        <section className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-sm font-semibold text-slate-500">Rendez-vous aujourd'hui</p><p className="mt-2 text-3xl font-extrabold text-slate-800">{todayAppointments.length}</p></div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-sm font-semibold text-slate-500">Total enregistré</p><p className="mt-2 text-3xl font-extrabold text-slate-800">{appointments.length}</p></div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-sm font-semibold text-slate-500">À venir</p><p className="mt-2 text-3xl font-extrabold text-slate-800">{appointments.filter(item => new Date(item.startsAt) >= new Date() && item.status !== "ANNULE").length}</p></div>
        </section>

        {error && <div role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</div>}
        {notice && <div role="status" className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{notice}</div>}

        <section className="mb-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-5 flex items-center justify-between gap-3"><div className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-xl bg-blue-50 text-xl text-blue-700"><FiCalendar /></span><div><h2 className="text-xl font-bold text-slate-800">{editingId ? "Modifier le rendez-vous" : "Nouveau rendez-vous"}</h2><p className="text-sm text-slate-500">Renseignez les informations du rendez-vous.</p></div></div>{editingId && <button type="button" onClick={resetForm} className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100"><FiX /> Annuler</button>}</div>
          <form onSubmit={submit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="text-sm font-semibold text-slate-700 sm:col-span-2">Motif du rendez-vous *<input required minLength={2} maxLength={140} name="title" value={form.title} onChange={change} placeholder="Ex. Consultation générale" className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 text-base font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" /></label>
            <label className="text-sm font-semibold text-slate-700">Patient (facultatif)<select name="patientId" value={form.patientId} onChange={change} className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"><option value="">Aucun patient associé</option>{patients.map(patient => <option key={patient.patientId} value={patient.patientId}>{patient.fullName}</option>)}</select></label>
            <label className="text-sm font-semibold text-slate-700">Date et heure *<input required type="datetime-local" name="startsAt" value={form.startsAt} onChange={change} className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 text-base font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" /></label>
            <label className="text-sm font-semibold text-slate-700">Durée (minutes)<input required type="number" min="5" max="480" step="5" name="durationMinutes" value={form.durationMinutes} onChange={change} className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 text-base font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" /></label>
            <label className="text-sm font-semibold text-slate-700">Statut<select name="status" value={form.status} onChange={change} className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100">{statuses.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
            <label className="text-sm font-semibold text-slate-700 sm:col-span-2">Notes (facultatif)<textarea name="notes" rows="3" maxLength="1000" value={form.notes} onChange={change} placeholder="Informations utiles pour le rendez-vous..." className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 text-base font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" /></label>
            <div className="sm:col-span-2"><button disabled={saving} type="submit" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-blue-700 px-6 py-3 text-base font-bold text-white shadow-sm hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60">{saving ? "Enregistrement..." : <><FiPlus /> {editingId ? "Enregistrer les modifications" : "Créer le rendez-vous"}</>}</button></div>
          </form>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-bold text-slate-800">Liste des rendez-vous</h2><p className="mt-1 text-sm text-slate-500">Vos rendez-vous, du plus proche au plus éloigné.</p></div><label className="inline-flex items-center gap-2 text-sm font-medium text-slate-600"><input type="checkbox" checked={showPast} onChange={e => setShowPast(e.target.checked)} /> Afficher les anciens</label></div>
          {loading ? <p className="py-8 text-center text-slate-500">Chargement des rendez-vous...</p> : visibleAppointments.length === 0 ? <div className="py-10 text-center"><FiCalendar className="mx-auto text-4xl text-slate-300" /><p className="mt-3 font-semibold text-slate-700">Aucun rendez-vous</p><p className="mt-1 text-sm text-slate-500">Créez votre premier rendez-vous avec le formulaire ci-dessus.</p></div> : <div className="divide-y divide-slate-100">{visibleAppointments.map(item => <article key={item.appointmentId} className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h3 className="font-bold text-slate-800">{item.title}</h3><span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">{statusLabel(item.status)}</span></div><p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-500"><span className="inline-flex items-center gap-1"><FiCalendar /> {dateLabel(item.startsAt)}</span><span className="inline-flex items-center gap-1"><FiClock /> {item.durationMinutes} min</span></p><p className="mt-1 text-sm text-slate-600">{item.patient?.fullName || "Aucun patient associé"}</p>{item.notes && <p className="mt-1 whitespace-pre-wrap text-sm text-slate-500">{item.notes}</p>}</div><div className="flex shrink-0 gap-2"><button type="button" onClick={() => startEdit(item)} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"><FiEdit2 /> Modifier</button><button type="button" onClick={() => remove(item.appointmentId)} className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50"><FiTrash2 /> Supprimer</button></div></article>)}</div>}
        </section>
        <p className="mt-5 text-xs leading-5 text-slate-500">Les rendez-vous sont privés à votre compte. Vérifiez les informations avant de confirmer un rendez-vous avec un patient.</p>
      </div>
    </main>
  );
}
