import React, { useEffect, useState } from 'react';
import axios from "axios";
import mainConfig from "../config/main.config";
import { Link, useNavigate } from 'react-router-dom';
import { FiActivity, FiGrid, FiUsers, FiCalendar, FiMapPin, FiSettings, FiSearch, FiBell, FiPlus, FiArrowUpRight, FiHeart, FiClock, FiChevronRight, FiMenu, FiX, FiShield, FiTrendingUp, FiClipboard, FiLogOut } from 'react-icons/fi';

const nav = [
  { label: 'Vue d’ensemble', icon: FiGrid, href: '/' },
  { label: 'Patients', icon: FiUsers, href: '/patients' },
  { label: 'Dossiers médicaux', icon: FiClipboard, href: '/medical-records' },
  { label: 'Consultations', icon: FiCalendar, href: '/consultation' },
  { label: 'Daily Health AI', icon: FiActivity, href: '/daily-health-ai' },
  { label: 'Orientation santé', icon: FiHeart, href: '/daily-health-orientation' },
  { label: 'Établissements', icon: FiMapPin, href: '/pharmacylocator' },
  { label: 'Rappels médicaments', icon: FiBell, href: '/medicationreminder' },
  { label: 'Paramètres', icon: FiSettings, href: '/settings' },
];

const modules = [
  { title: 'Assistant Daily Health AI', desc: 'Conversation sécurisée pour obtenir des informations générales et préparer des brouillons à valider.', icon: FiActivity, tone: 'teal', tag: 'Assistant sécurisé', href: '/daily-health-ai' },
  { title: 'Orientation santé', desc: 'Décrire des symptômes pour recevoir une orientation initiale et trouver un établissement de santé.', icon: FiHeart, tone: 'teal', tag: 'Orientation guidée', href: '/daily-health-orientation' },
  { title: 'Gestion des patients', desc: 'Enregistrer et consulter les fiches administratives de vos patients.', icon: FiUsers, tone: 'blue', tag: 'Disponible', href: '/patients' },
  { title: 'Rendez-vous', desc: 'Créer, consulter et organiser les rendez-vous des patients.', icon: FiCalendar, tone: 'teal', tag: 'Disponible', href: '/appointments' },
  { title: 'Dossiers médicaux', desc: 'Consulter et gérer les comptes rendus et informations cliniques des patients.', icon: FiClipboard, tone: 'violet', tag: 'Disponible', href: '/medical-records' },
  { title: 'Annuaire des professionnels', desc: 'Consulter les professionnels dont les profils sont enregistrés.', icon: FiUsers, tone: 'blue', tag: 'Annuaire', href: '/consultation' },
  { title: 'Établissements de santé', desc: 'Rechercher les hôpitaux, centres de santé et pharmacies.', icon: FiMapPin, tone: 'amber', tag: 'Annuaire', href: '/pharmacylocator' },
  { title: 'Rappels médicaments', desc: 'Créer et gérer vos rappels personnels.', icon: FiBell, tone: 'violet', tag: 'Disponible', href: '/medicationreminder' },
];

export default function Home() {
  const navigate = useNavigate();
  const displayName = localStorage.getItem('userName') || 'Utilisateur';
  const initials = displayName.split(/\\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase();
  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('id');
    localStorage.removeItem('userName');
    localStorage.removeItem('userEmail');
    localStorage.removeItem('userRole');
    navigate('/login', { replace: true });
  };
  const [menuOpen, setMenuOpen] = useState(false);
  const [patientCount, setPatientCount] = useState(null);
  const [patientStatus, setPatientStatus] = useState('loading');
  const [appointmentCount, setAppointmentCount] = useState(null);
  const [appointmentStatus, setAppointmentStatus] = useState('loading');
  const [facilityCount, setFacilityCount] = useState(null);
  const [facilityStatus, setFacilityStatus] = useState('loading');

  useEffect(() => {
    let isMounted = true;
    const loadVerifiedFacilities = async () => {
      try {
        const baseUrl = mainConfig.BACKEND_URL.endsWith("/") ? mainConfig.BACKEND_URL.slice(0, -1) : mainConfig.BACKEND_URL;
        const response = await axios.get(`${baseUrl}/api/health-facilities/count`, { timeout: 15000 });
        if (!isMounted) return;
        const count = response.data?.count;
        if (!Number.isInteger(count) || count < 0) throw new Error('Réponse API invalide');
        setFacilityCount(count);
        setFacilityStatus('loaded');
      } catch (error) {
        if (!isMounted) return;
        setFacilityStatus('error');
      }
    };
    loadVerifiedFacilities();
    return () => { isMounted = false; };
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) { setPatientStatus('unauthenticated'); return; }
    let isMounted = true;
    const loadPatients = async () => {
      try {
        const baseUrl = mainConfig.BACKEND_URL.endsWith("/") ? mainConfig.BACKEND_URL.slice(0, -1) : mainConfig.BACKEND_URL;
        const response = await axios.get(`${baseUrl}/api/patients`, {
          headers: { Authorization: `Bearer ${token}` },
          timeout: 15000,
        });
        if (!isMounted) return;
        const patients = response.data?.patients;
        if (!Array.isArray(patients)) throw new Error('Réponse API invalide');
        setPatientCount(patients.length);
        setPatientStatus('loaded');
      } catch (error) {
        if (!isMounted) return;
        setPatientStatus(error.response?.status === 401 ? 'unauthenticated' : 'error');
      }
    };
    loadPatients();
    const loadAppointments = async () => {
      try {
        const now = new Date();
        const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
        const baseUrl = mainConfig.BACKEND_URL.endsWith("/") ? mainConfig.BACKEND_URL.slice(0, -1) : mainConfig.BACKEND_URL;
        const response = await axios.get(`${baseUrl}/api/appointments`, {
          params: { from: start.toISOString(), to: end.toISOString() },
          headers: { Authorization: `Bearer ${token}` },
          timeout: 15000,
        });
        if (!isMounted) return;
        const appointments = response.data?.appointments;
        if (!Array.isArray(appointments)) throw new Error('Réponse API invalide');
        setAppointmentCount(appointments.filter(item => item.status !== 'ANNULE').length);
        setAppointmentStatus('loaded');
      } catch (error) {
        if (!isMounted) return;
        setAppointmentStatus(error.response?.status === 401 ? 'unauthenticated' : 'error');
      }
    };
    loadAppointments();
    return () => { isMounted = false; };
  }, []);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState('Vue d’ensemble');
  const [showNotice, setShowNotice] = useState(true);
  const filtered = modules.filter(m => (m.title + ' ' + m.desc).toLowerCase().includes(query.toLowerCase()));

  return (
    <div className="dh-app">
      <aside className={`dh-sidebar ${menuOpen ? 'is-open' : ''}`}>
        <div className="dh-brand"><div className="dh-brand-mark"><FiActivity /></div><div><strong>daily health</strong><span>HEALTHCARE PLATFORM</span></div><button className="dh-close" onClick={() => setMenuOpen(false)} aria-label="Fermer le menu"><FiX /></button></div>
        <div className="dh-workspace"><span className="dh-workspace-dot" /> Espace personnel <span className="dh-chevron">⌄</span></div>
        <div className="dh-nav-label">ESPACE DE TRAVAIL</div>
        <nav className="dh-nav">{nav.map(item => <Link key={item.label} to={item.href} onClick={() => {setActive(item.label);setMenuOpen(false);}} className={active === item.label ? 'active' : ''}><item.icon /><span>{item.label}</span>{item.label === 'Daily Health AI' && <i className="dh-new">AI</i>}</Link>)}</nav>
        <div className="dh-sidebar-bottom"><div className="dh-help"><div className="dh-help-icon"><FiShield /></div><strong>La santé, avec confiance.</strong><p>Une plateforme conçue pour accompagner les professionnels et les patients.</p></div><Link to="/settings" className="dh-settings"><FiSettings /> Paramètres</Link><div className="dh-profile"><div className="dh-avatar">{initials}</div><div><strong>{displayName}</strong><span>Compte personnel</span></div><button className="dh-logout" onClick={logout} title="Se déconnecter" aria-label="Se déconnecter"><FiLogOut /></button></div></div>
      </aside>
      {menuOpen && <button className="dh-overlay" onClick={() => setMenuOpen(false)} aria-label="Fermer le menu" />}
      <main className="dh-main">
        <header className="dh-topbar"><button className="dh-menu" onClick={() => setMenuOpen(true)} aria-label="Ouvrir le menu"><FiMenu /></button><div className="dh-breadcrumb">Espace de travail <FiChevronRight /> <strong>Vue d’ensemble</strong></div><div className="dh-top-actions"><div className="dh-search"><FiSearch /><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Rechercher un module..." /></div><button className="dh-icon-btn" aria-label="Notifications"><FiBell /><i /></button><div className="dh-top-avatar">{initials}</div></div></header>
        <div className="dh-content">
          <div className="dh-welcome-row"><div><div className="dh-eyebrow"><span className="dh-live-dot" /> PLATEFORME DE SANTÉ INTÉGRÉE</div><h1>Bonjour, bienvenue sur <span>Daily Health.</span></h1><p>Un espace central pour organiser les soins, les équipes et le parcours patient.</p></div><button className="dh-primary" onClick={() => navigate('/patients')}><FiPlus /> Nouveau patient</button></div>
          {showNotice && <section className="dh-notice"><div className="dh-notice-icon"><FiShield /></div><div><strong>Environnement de démonstration</strong><p>Les chiffres et profils affichés ci-dessous sont fictifs. Aucun dossier patient réel n’est utilisé. Les fonctions médicales ne sont pas encore connectées à un système hospitalier.</p></div><button onClick={() => setShowNotice(false)} aria-label="Fermer"><FiX /></button></section>}
          <section className="dh-stats">
            <article className="dh-stat dh-stat-clickable" role="button" tabIndex={0} aria-label="Ouvrir les patients enregistrés" onClick={() => navigate("/patients")} onKeyDown={event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); navigate("/patients"); } }}><div className="dh-stat-head"><span>Patients enregistrés</span><span className="dh-stat-icon blue"><FiUsers /></span></div><strong>{patientStatus === 'loaded' ? patientCount : '—'}</strong><small><span className="dh-muted">{patientStatus === 'loading' ? 'Chargement des patients…' : patientStatus === 'loaded' ? 'Patients de votre compte' : patientStatus === 'unauthenticated' ? 'Reconnectez-vous pour consulter vos patients' : 'Impossible de charger les patients. Réessayez.'}</span></small></article>
            <article className="dh-stat dh-stat-clickable" role="button" tabIndex={0} aria-label="Ouvrir les rendez-vous" onClick={() => navigate("/appointments")} onKeyDown={event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); navigate("/appointments"); } }}><div className="dh-stat-head"><span>Rendez-vous aujourd’hui</span><span className="dh-stat-icon teal"><FiCalendar /></span></div><strong>{appointmentStatus === 'loaded' ? appointmentCount : '—'}</strong><small><span className="dh-muted">{appointmentStatus === 'loading' ? 'Chargement des rendez-vous…' : appointmentStatus === 'loaded' ? 'Rendez-vous non annulés' : appointmentStatus === 'unauthenticated' ? 'Reconnectez-vous pour consulter' : 'Données non disponibles'}</span></small></article>
            <article className="dh-stat dh-stat-clickable" role="button" tabIndex={0} aria-label="Ouvrir les dossiers médicaux" onClick={() => navigate("/medical-records")} onKeyDown={event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); navigate("/medical-records"); } }}><div className="dh-stat-head"><span>Dossiers médicaux</span><span className="dh-stat-icon violet"><FiClipboard /></span></div><strong>Ouvrir</strong><small><span className="dh-muted">Consulter les dossiers des patients</span></small></article>
            <article className="dh-stat dh-stat-clickable" role="button" tabIndex={0} aria-label="Ouvrir les établissements vérifiés" onClick={() => navigate("/pharmacylocator")} onKeyDown={event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); navigate("/pharmacylocator"); } }}><div className="dh-stat-head"><span>Établissements vérifiés</span><span className="dh-stat-icon amber"><FiMapPin /></span></div><strong>{facilityStatus === 'loaded' ? facilityCount : '—'}</strong><small><span className="dh-muted">{facilityStatus === 'loading' ? 'Chargement du registre…' : facilityStatus === 'loaded' ? 'Structures validées dans l’annuaire' : 'Compteur indisponible. Ouvrir l’annuaire.'}</span></small></article>
          </section>
          <div className="dh-section-heading"><div><div className="dh-eyebrow">VOTRE ÉCOSYSTÈME</div><h2>Les outils de Daily Health</h2><p>Une base modulaire qui évoluera avec les besoins des structures de santé.</p></div><span className="dh-module-count">{filtered.length} modules</span></div>
          <section className="dh-modules">{filtered.map(m => <Link to={m.href} className="dh-module block text-left no-underline" key={m.title}><div className={`dh-module-icon ${m.tone}`}><m.icon /></div><div className="dh-module-tag">{m.tag}</div><h3>{m.title}</h3><p>{m.desc}</p><div className="dh-module-foot"><span>Ouvrir le service</span><FiArrowUpRight /></div></Link>)}</section>
          {filtered.length === 0 && <div className="dh-empty">Aucun module ne correspond à « {query} ».</div>}
          <section className="dh-bottom-grid"><article className="dh-panel dh-ai-panel"><div className="dh-ai-symbol"><FiActivity /></div><div><div className="dh-eyebrow">INTELLIGENCE CENTRALE</div><h2>Daily Health AI</h2><p>Un assistant conçu pour aider à comprendre l’information de santé et soutenir les équipes, sans remplacer le jugement des professionnels.</p><Link to="/daily-health-ai" className="dh-status"><i /> Ouvrir l’assistant <FiArrowUpRight /></Link></div><span className="dh-ai-orbit" /></article><article className="dh-panel dh-roadmap"><div className="dh-eyebrow">PROCHAINES ÉTAPES</div><h3>Construire sur des bases fiables</h3><div className="dh-roadmap-item"><span>01</span><div><strong>Fondations & sécurité</strong><small>Architecture, accès et protection des données</small></div><FiChevronRight /></div><div className="dh-roadmap-item"><span>02</span><div><strong>Gestion hospitalière (HIS)</strong><small>Patients, admissions, consultations et dossiers</small></div><FiChevronRight /></div><div className="dh-roadmap-item"><span>03</span><div><strong>Applications mobiles</strong><small>Android et iOS, avec fonctions hors ligne adaptées</small></div><FiChevronRight /></div></article></section>
          <footer className="dh-footer"><span>© 2026 Daily Health · Conçu pour améliorer l’accès aux soins.</span><span><FiHeart /> La technologie au service de la santé.</span></footer>
        </div>
      </main>
    </div>
  );
}
