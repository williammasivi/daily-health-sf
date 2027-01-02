import React, { useEffect, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import { FiArrowLeft, FiUser } from "react-icons/fi";
import mainConfig from "../config/main.config";

export default function Profile() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const userId = localStorage.getItem("id");
    const token = localStorage.getItem("token");
    if (!userId || !token) {
      setError("Session utilisateur introuvable. Reconnectez-vous.");
      setLoading(false);
      return () => { active = false; };
    }
    const baseUrl = mainConfig.BACKEND_URL.replace(/\/$/, "");
    axios.get(`${baseUrl}/api/users/${encodeURIComponent(userId)}`, {
      headers: { Authorization: `Bearer ${token}` }, timeout: 15000,
    }).then(response => {
      if (active) setProfile(response.data?.user || null);
    }).catch(err => {
      if (active) setError(err.response?.data?.message || "Impossible de charger votre profil.");
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-8">
    <div className="mx-auto max-w-2xl">
      <Link to="/" className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-blue-700"><FiArrowLeft /> Retour à l’espace de travail</Link>
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-6 flex items-center gap-3"><span className="grid h-12 w-12 place-items-center rounded-full bg-blue-50 text-xl text-blue-700"><FiUser /></span><div><p className="text-xs font-bold uppercase tracking-wider text-blue-600">Compte personnel</p><h1 className="text-2xl font-extrabold text-slate-800">Mon profil</h1></div></div>
        {loading ? <p role="status" className="py-6 text-slate-500">Chargement du profil…</p> : error ? <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</p> : !profile ? <p className="py-6 text-slate-500">Aucune information de profil disponible.</p> : <dl className="divide-y divide-slate-100">
          <div className="py-4"><dt className="text-sm text-slate-500">Nom</dt><dd className="mt-1 font-semibold text-slate-800">{profile.userName}</dd></div>
          <div className="py-4"><dt className="text-sm text-slate-500">Adresse e-mail</dt><dd className="mt-1 font-semibold text-slate-800">{profile.userEmail}</dd></div>
          <div className="py-4"><dt className="text-sm text-slate-500">Rôle</dt><dd className="mt-1 font-semibold text-slate-800">{profile.role}</dd></div>
          <div className="py-4"><dt className="text-sm text-slate-500">Compte créé le</dt><dd className="mt-1 font-semibold text-slate-800">{profile.created ? new Date(profile.created).toLocaleDateString("fr-FR") : "Non renseigné"}</dd></div>
        </dl>}
        <Link to="/settings" className="mt-6 inline-flex rounded-xl bg-blue-700 px-5 py-3 text-sm font-bold text-white">Ouvrir les paramètres</Link>
      </section>
    </div>
  </main>;
}
