import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import { FaUserCircle } from "react-icons/fa";
import { FiArrowLeft, FiMail, FiPhone, FiSearch, FiUsers } from "react-icons/fi";
import mainConfig from "../config/main.config";

export default function Consultation() {
  const [doctors, setDoctors] = useState([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    axios.get(`${mainConfig.BACKEND_URL.replace(/\/$/, "")}/api/doctors`, { timeout: 15000 })
      .then((response) => {
        if (!active) return;
        const records = response.data?.doctors;
        if (!Array.isArray(records)) throw new Error("Réponse de l'annuaire invalide.");
        setDoctors(records);
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || "Impossible de charger l'annuaire. Réessayez plus tard.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const filteredDoctors = useMemo(() => {
    const term = query.trim().toLocaleLowerCase("fr");
    if (!term) return doctors;
    return doctors.filter((doctor) =>
      [doctor.doctorName, doctor.doctorDescription, doctor.doctorEmail, doctor.doctorPhoneNumber]
        .filter(Boolean).some((value) => value.toLocaleLowerCase("fr").includes(term))
    );
  }, [doctors, query]);

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 sm:px-8">
      <div className="mx-auto max-w-5xl">
        <Link to="/" className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-blue-700"><FiArrowLeft /> Retour au tableau de bord</Link>
        <div className="mb-6">
          <p className="text-xs font-bold uppercase tracking-widest text-blue-600">Annuaire professionnel</p>
          <h1 className="mt-2 text-3xl font-extrabold text-slate-800">Professionnels de santé</h1>
          <p className="mt-2 text-base text-slate-600">Consultez les professionnels réellement enregistrés dans l'annuaire Daily Health.</p>
        </div>
        <label className="mb-5 flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
          <FiSearch className="text-slate-400" />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Rechercher par nom ou spécialité" className="w-full border-0 bg-transparent text-base outline-none focus:ring-0" />
        </label>
        {error && <div role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</div>}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-5 flex items-center justify-between">
            <div><h2 className="text-xl font-bold text-slate-800">Annuaire</h2><p className="mt-1 text-sm text-slate-500">{doctors.length} professionnel(s) enregistré(s)</p></div>
            <FiUsers className="text-2xl text-blue-600" />
          </div>
          {loading ? <p className="py-10 text-center text-slate-500">Chargement de l'annuaire…</p>
            : filteredDoctors.length === 0 ? <div className="py-10 text-center"><FaUserCircle className="mx-auto text-4xl text-slate-300" /><p className="mt-3 font-semibold text-slate-700">{doctors.length ? "Aucun résultat pour cette recherche" : "Aucun professionnel enregistré"}</p><p className="mt-1 text-sm text-slate-500">{doctors.length ? "Essayez un autre nom ou une autre spécialité." : "Aucun médecin fictif n'est affiché. L'annuaire apparaîtra lorsque des professionnels réels y seront inscrits."}</p></div>
            : <div className="grid grid-cols-1 gap-4 md:grid-cols-2">{filteredDoctors.map((doctor) => <article key={doctor.doctorId} className="rounded-xl border border-slate-200 p-5"><div className="flex items-center gap-3"><FaUserCircle className="text-4xl text-slate-400" /><div><h3 className="font-bold text-slate-800">{doctor.doctorName}</h3><p className="text-sm text-slate-600">{doctor.doctorDescription || "Professionnel de santé"}</p></div></div><div className="mt-4 flex flex-wrap gap-3">{doctor.doctorPhoneNumber && <a href={`tel:${doctor.doctorPhoneNumber}`} className="inline-flex items-center gap-2 rounded-lg bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-700"><FiPhone /> Appeler</a>}{doctor.doctorEmail && <a href={`mailto:${doctor.doctorEmail}`} className="inline-flex items-center gap-2 rounded-lg bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-700"><FiMail /> E-mail</a>}</div></article>)}</div>}
        </section>
        <p className="mt-4 text-xs leading-5 text-slate-500">La présence dans cet annuaire ne confirme pas la disponibilité d'un professionnel. Contactez-le directement pour vérifier les horaires et les possibilités de consultation.</p>
      </div>
    </main>
  );
}
