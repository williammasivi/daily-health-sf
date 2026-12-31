import React, { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import { FiArrowLeft, FiPlus, FiRefreshCw, FiTrash2, FiUsers } from "react-icons/fi";
import mainConfig from "../config/main.config";

const emptyForm = { fullName: "", dateOfBirth: "", sex: "", phone: "", address: "" };

export default function Patients() {
  const [patients, setPatients] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const api = useCallback(() => axios.create({
    baseURL: mainConfig.BACKEND_URL.replace(/\/$/, ""),
    headers: { Authorization: `Bearer ${localStorage.getItem("token") || ""}` },
  }), []);

  const loadPatients = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api().get("/api/patients");
      setPatients(response.data.patients || []);
    } catch (err) {
      setError(err.response?.data?.message || "Impossible de charger les patients. Vérifiez votre connexion.");
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => { loadPatients(); }, [loadPatients]);

  const change = (event) => setForm(current => ({ ...current, [event.target.name]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await api().post("/api/patients", form);
      setForm(emptyForm);
      setNotice("Le patient a été enregistré.");
      await loadPatients();
    } catch (err) {
      setError(err.response?.data?.message || "L'enregistrement a échoué. Réessayez.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (patientId) => {
    if (!window.confirm("Supprimer ce patient de votre liste ?")) return;
    setError("");
    setNotice("");
    try {
      await api().delete(`/api/patients/${patientId}`);
      setPatients(current => current.filter(patient => patient.patientId !== patientId));
      setNotice("Le patient a été supprimé.");
    } catch (err) {
      setError(err.response?.data?.message || "La suppression a échoué.");
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 sm:px-8">
      <div className="mx-auto max-w-5xl">
        <Link to="/" className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-blue-700 hover:text-blue-900"><FiArrowLeft /> Retour au tableau de bord</Link>
        <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
          <div><p className="text-xs font-bold uppercase tracking-widest text-blue-600">Gestion des patients</p><h1 className="mt-2 text-3xl font-extrabold text-slate-800">Patients</h1><p className="mt-2 text-base text-slate-600">Enregistrez et consultez les fiches administratives de vos patients.</p></div>
          <button type="button" onClick={loadPatients} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm"><FiRefreshCw /> Actualiser</button>
        </div>

        {error && <div role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</div>}
        {notice && <div role="status" className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{notice}</div>}

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-5 flex items-center justify-between"><div><h2 className="text-xl font-bold text-slate-800">Liste des patients enregistrés</h2><p className="mt-1 text-sm text-slate-500">Consultez ici les informations des patients de votre compte.</p></div><span className="rounded-full bg-blue-50 px-3 py-1 text-sm font-bold text-blue-700">{patients.length}</span></div>
          {loading ? <p className="py-8 text-center text-slate-500">Chargement des patients...</p> : patients.length === 0 ? <div className="py-10 text-center"><FiUsers className="mx-auto text-4xl text-slate-300" /><p className="mt-3 font-semibold text-slate-700">Aucun patient enregistré</p><p className="mt-1 text-sm text-slate-500">Ajoutez votre premier patient avec le formulaire ci-dessus.</p></div> : <div className="divide-y divide-slate-100">{patients.map(patient => <article key={patient.patientId} className="flex flex-wrap items-center justify-between gap-3 py-4"><div><h3 className="font-bold text-slate-800">{patient.fullName}</h3><p className="mt-1 text-sm text-slate-500">{[patient.dateOfBirth ? new Date(patient.dateOfBirth).toLocaleDateString("fr-FR") : null, patient.sex, patient.phone, patient.address].filter(Boolean).join(" · ") || "Aucune autre information"}</p></div><button type="button" onClick={() => remove(patient.patientId)} className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50"><FiTrash2 /> Supprimer</button></article>)}</div>}
        </section>

        <section className="mb-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-5 flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-xl bg-blue-50 text-xl text-blue-700"><FiPlus /></span><div><h2 className="text-xl font-bold text-slate-800">Ajouter un patient</h2><p className="text-sm text-slate-500">Les champs marqués * sont obligatoires.</p></div></div>
          <form onSubmit={submit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="text-sm font-semibold text-slate-700 sm:col-span-2">Nom complet *<input required minLength={2} maxLength={120} name="fullName" value={form.fullName} onChange={change} placeholder="Nom et prénom du patient" className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 text-base font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" /></label>
            <label className="text-sm font-semibold text-slate-700">Date de naissance<input type="date" name="dateOfBirth" value={form.dateOfBirth} onChange={change} max={new Date().toISOString().slice(0,10)} className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 text-base font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" /></label>
            <label className="text-sm font-semibold text-slate-700">Sexe<select name="sex" value={form.sex} onChange={change} className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"><option value="">Non précisé</option><option>Femme</option><option>Homme</option><option>Autre</option></select></label>
            <label className="text-sm font-semibold text-slate-700">Téléphone<input name="phone" value={form.phone} onChange={change} maxLength={30} placeholder="+243..." className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 text-base font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" /></label>
            <label className="text-sm font-semibold text-slate-700">Adresse / Ville<input name="address" value={form.address} onChange={change} maxLength={180} placeholder="Ville, quartier..." className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 text-base font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" /></label>
            <div className="sm:col-span-2"><button disabled={saving} type="submit" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-blue-700 px-6 py-3 text-base font-bold text-white shadow-sm hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60">{saving ? "Enregistrement..." : <><FiPlus /> Enregistrer le patient</>}</button></div>
          </form>
        </section>
        <p className="mt-5 text-xs leading-5 text-slate-500">Version initiale : ces fiches contiennent uniquement des informations administratives. N'y saisissez pas de diagnostic, de traitement ni d'autres informations médicales sensibles. Chaque compte ne voit que les fiches qu'il a créées.</p>
      </div>
    </main>
  );
}
