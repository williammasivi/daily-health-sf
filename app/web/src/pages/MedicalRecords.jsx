import React, { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import { FiArrowLeft, FiClipboard, FiEdit2, FiPlus, FiRefreshCw, FiSearch, FiTrash2, FiX } from "react-icons/fi";
import mainConfig from "../config/main.config";

const types = [
  { value: "CONSULTATION", label: "Consultation" },
  { value: "EXAMEN", label: "Examen" },
  { value: "LABORATOIRE", label: "Résultat de laboratoire" },
  { value: "ORDONNANCE", label: "Ordonnance" },
  { value: "HOSPITALISATION", label: "Hospitalisation" },
  { value: "SUIVI", label: "Suivi médical" },
  { value: "AUTRE", label: "Autre" },
];
const emptyForm = { patientId: "", recordType: "CONSULTATION", title: "", recordedAt: "", content: "", diagnosis: "", treatment: "" };

function localDateTime(value) {
  const d = new Date(value);
  const pad = n => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
function nowInput() {
  const d = new Date();
  const pad = n => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
function dateLabel(value) {
  return new Date(value).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" });
}

export default function MedicalRecords() {
  const [patients, setPatients] = useState([]);
  const [records, setRecords] = useState([]);
  const [form, setForm] = useState({ ...emptyForm, recordedAt: nowInput() });
  const [editingId, setEditingId] = useState(null);
  const [filterPatient, setFilterPatient] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const api = useCallback(() => axios.create({
    baseURL: mainConfig.BACKEND_URL.endsWith("/") ? mainConfig.BACKEND_URL.slice(0, -1) : mainConfig.BACKEND_URL,
    headers: { Authorization: `Bearer ${localStorage.getItem("token") || ""}` },
    timeout: 15000,
  }), []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [patientResponse, recordResponse] = await Promise.all([
        api().get("/api/patients"),
        api().get("/api/medical-records"),
      ]);
      setPatients(Array.isArray(patientResponse.data?.patients) ? patientResponse.data.patients : []);
      setRecords(Array.isArray(recordResponse.data?.records) ? recordResponse.data.records : []);
    } catch (err) {
      setError(err.response?.data?.message || "Impossible de charger les dossiers médicaux. Vérifiez votre connexion.");
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => { loadData(); }, [loadData]);

  const resetForm = () => {
    setForm({ ...emptyForm, recordedAt: nowInput() });
    setEditingId(null);
  };
  const change = event => setForm(current => ({ ...current, [event.target.name]: event.target.value }));

  const submit = async event => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const payload = { ...form, recordedAt: new Date(form.recordedAt).toISOString() };
      if (editingId) {
        await api().put(`/api/medical-records/${editingId}`, payload);
        setNotice("Le dossier médical a été modifié.");
      } else {
        await api().post("/api/medical-records", payload);
        setNotice("Le dossier médical a été enregistré.");
      }
      resetForm();
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || "L'enregistrement du dossier a échoué.");
    } finally {
      setSaving(false);
    }
  };

  const edit = record => {
    setEditingId(record.recordId);
    setForm({
      patientId: record.patientId,
      recordType: record.recordType,
      title: record.title,
      recordedAt: localDateTime(record.recordedAt),
      content: record.content,
      diagnosis: record.diagnosis || "",
      treatment: record.treatment || "",
    });
    setError("");
    setNotice("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const remove = async id => {
    if (!window.confirm("Supprimer définitivement ce dossier médical ?")) return;
    setError("");
    setNotice("");
    try {
      await api().delete(`/api/medical-records/${id}`);
      setRecords(current => current.filter(record => record.recordId !== id));
      if (editingId === id) resetForm();
      setNotice("Le dossier médical a été supprimé.");
    } catch (err) {
      setError(err.response?.data?.message || "La suppression a échoué.");
    }
  };

  const visibleRecords = useMemo(() => records.filter(record => {
    const matchesPatient = !filterPatient || record.patientId === filterPatient;
    const haystack = [record.title, record.content, record.diagnosis, record.treatment, record.patient?.fullName, record.recordType].filter(Boolean).join(" ").toLowerCase();
    return matchesPatient && haystack.includes(search.toLowerCase());
  }), [records, filterPatient, search]);

  const typeLabel = value => types.find(type => type.value === value)?.label || value;

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 sm:px-8">
      <div className="mx-auto max-w-5xl">
        <Link to="/" className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-blue-700 hover:text-blue-900"><FiArrowLeft /> Retour au tableau de bord</Link>
        <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
          <div><p className="text-xs font-bold uppercase tracking-widest text-blue-600">Suivi clinique</p><h1 className="mt-2 text-3xl font-extrabold text-slate-800">Dossiers médicaux</h1><p className="mt-2 text-base text-slate-600">Consultez et gérez les informations médicales de vos patients.</p></div>
          <button type="button" onClick={loadData} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm"><FiRefreshCw /> Actualiser</button>
        </div>

        {error && <div role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</div>}
        {notice && <div role="status" className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{notice}</div>}

        <section className="mb-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-5 flex items-center justify-between gap-3"><div className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-xl bg-violet-50 text-xl text-violet-700"><FiClipboard /></span><div><h2 className="text-xl font-bold text-slate-800">{editingId ? "Modifier le dossier" : "Nouveau dossier médical"}</h2><p className="text-sm text-slate-500">Associez chaque note à un patient enregistré.</p></div></div>{editingId && <button type="button" onClick={resetForm} className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100"><FiX /> Annuler</button>}</div>
          {patients.length === 0 && !loading && <p className="mb-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">Enregistrez d'abord un patient dans le module Patients pour pouvoir créer son dossier médical.</p>}
          <form onSubmit={submit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="text-sm font-semibold text-slate-700">Patient *<select required name="patientId" value={form.patientId} onChange={change} className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"><option value="">Sélectionner un patient</option>{patients.map(patient => <option key={patient.patientId} value={patient.patientId}>{patient.fullName}</option>)}</select></label>
            <label className="text-sm font-semibold text-slate-700">Type de document *<select required name="recordType" value={form.recordType} onChange={change} className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100">{types.map(type => <option key={type.value} value={type.value}>{type.label}</option>)}</select></label>
            <label className="text-sm font-semibold text-slate-700 sm:col-span-2">Titre *<input required minLength={2} maxLength={160} name="title" value={form.title} onChange={change} placeholder="Ex. Consultation de médecine générale" className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 text-base font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" /></label>
            <label className="text-sm font-semibold text-slate-700">Date et heure *<input required type="datetime-local" name="recordedAt" value={form.recordedAt} onChange={change} className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 text-base font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" /></label>
            <div className="hidden sm:block" />
            <label className="text-sm font-semibold text-slate-700 sm:col-span-2">Compte rendu / Observations *<textarea required minLength={2} maxLength={20000} rows="4" name="content" value={form.content} onChange={change} placeholder="Saisissez les observations cliniques pertinentes..." className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 text-base font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" /></label>
            <label className="text-sm font-semibold text-slate-700">Diagnostic (facultatif)<textarea maxLength={2000} rows="3" name="diagnosis" value={form.diagnosis} onChange={change} placeholder="Diagnostic consigné par le professionnel..." className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 text-base font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" /></label>
            <label className="text-sm font-semibold text-slate-700">Traitement / Conduite à tenir (facultatif)<textarea maxLength={2000} rows="3" name="treatment" value={form.treatment} onChange={change} placeholder="Traitement prescrit ou conduite à tenir..." className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 text-base font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" /></label>
            <div className="sm:col-span-2"><button disabled={saving || patients.length === 0} type="submit" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-blue-700 px-6 py-3 text-base font-bold text-white shadow-sm hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60">{saving ? "Enregistrement..." : <><FiPlus /> {editingId ? "Enregistrer les modifications" : "Enregistrer le dossier"}</>}</button></div>
          </form>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="text-xl font-bold text-slate-800">Dossiers enregistrés</h2><p className="mt-1 text-sm text-slate-500">{records.length} dossier(s) dans votre compte</p></div><div className="flex flex-col gap-2 sm:flex-row"><label className="relative"><FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Rechercher..." className="w-full rounded-xl border border-slate-300 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-blue-500 sm:w-52" /></label><select value={filterPatient} onChange={e => setFilterPatient(e.target.value)} className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500"><option value="">Tous les patients</option>{patients.map(patient => <option key={patient.patientId} value={patient.patientId}>{patient.fullName}</option>)}</select></div></div>
          {loading ? <p className="py-8 text-center text-slate-500">Chargement des dossiers...</p> : visibleRecords.length === 0 ? <div className="py-10 text-center"><FiClipboard className="mx-auto text-4xl text-slate-300" /><p className="mt-3 font-semibold text-slate-700">Aucun dossier médical trouvé</p><p className="mt-1 text-sm text-slate-500">Les dossiers enregistrés apparaîtront ici.</p></div> : <div className="divide-y divide-slate-100">{visibleRecords.map(record => <article key={record.recordId} className="py-5"><div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h3 className="font-bold text-slate-800">{record.title}</h3><span className="rounded-full bg-violet-50 px-2.5 py-1 text-xs font-semibold text-violet-700">{typeLabel(record.recordType)}</span></div><p className="mt-1 text-sm text-slate-500">{record.patient?.fullName || "Patient"} · {dateLabel(record.recordedAt)}</p><p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-700">{record.content}</p>{record.diagnosis && <p className="mt-2 text-sm"><strong className="text-slate-700">Diagnostic : </strong><span className="whitespace-pre-wrap text-slate-600">{record.diagnosis}</span></p>}{record.treatment && <p className="mt-2 text-sm"><strong className="text-slate-700">Traitement : </strong><span className="whitespace-pre-wrap text-slate-600">{record.treatment}</span></p>}</div><div className="flex shrink-0 gap-2"><button type="button" onClick={() => edit(record)} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"><FiEdit2 /> Modifier</button><button type="button" onClick={() => remove(record.recordId)} className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50"><FiTrash2 /> Supprimer</button></div></div></article>)}</div>}
        </section>
        <p className="mt-5 text-xs leading-5 text-slate-500">Accès limité aux dossiers créés par votre compte. Ce module est une première version de gestion des notes cliniques ; avant tout usage hospitalier réel, il faudra compléter les contrôles d'accès par rôle, le journal d'audit, le chiffrement des données médicales et les procédures de sauvegarde.</p>
      </div>
    </main>
  );
}
