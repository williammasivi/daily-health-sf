import React, { useEffect, useState } from 'react';
import axios from 'axios';
import mainConfig from '../config/main.config';
import { Link, useNavigate } from 'react-router-dom';
import { FiActivity, FiGrid, FiUsers, FiCalendar, FiFileText, FiMapPin, FiMessageCircle, FiSettings, FiSearch, FiBell, FiPlus, FiArrowUpRight, FiHeart, FiChevronRight, FiMenu, FiX, FiShield, FiClipboard, FiLogOut } from 'react-icons/fi';

const nav = [
  { label: 'Vue d’ensemble', icon: FiGrid, href: '/' },
  { label: 'Patients', icon: FiUsers, href: '/patients' },
  { label: 'Rendez-vous', icon: FiCalendar, href: '/appointments' },
  { label: 'Dossiers médicaux', icon: FiFileText, href: '/records' },
  { label: 'Établissements', icon: FiMapPin, href: '/pharmacylocator' },
  { label: 'Daily Health AI', icon: FiMessageCircle, href: '/ai' },
];

const modules = [
  { title: 'Gestion des patients', desc: 'Admissions, profils et suivi des patients', icon: FiUsers, tone: 'blue', tag: 'Socle HIS' },
  { title: 'Rendez-vous', desc: 'Planification et agenda des consultations', icon: FiCalendar, tone: 'teal', tag: 'Organisation' },
  { title: 'Dossiers médicaux', desc: 'Historique et documents de santé', icon: FiFileText, tone: 'violet', tag: 'Données' },
  { title: 'Établissements de santé', desc: 'Structures, services et localisation', icon: FiMapPin, tone: 'amber', tag: 'Réseau' },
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
    navigate('/login', { replace: true });
  };
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState('Vue d’ensemble');
  const [showNotice, setShowNotice] = useState(true);
  const [patientCount, setPatientCount] = useState(null);
  const [appointmentTodayCount, setAppointmentTodayCount] = useState(null);
  const [dataError, setDataError] = useState(false);

  useEffect(() => {
    let active = true;
    const loadCounts = async () => {
      const token = localStorage.getItem('token');
      if (!token) {
        if (active) setDataError(true);
        return;
      }
      const headers = { Authorization: `Bearer ${token}` };
      const baseURL = mainConfig.BACKEND_URL.replace(/\\/$/, '');
      try {
        const [patientResponse, appointmentResponse] = await Promise.all([
          axios.get(`${baseURL}/api/patients`, { headers }),
          axios.get(`${baseURL}/api/appointments`, { headers }),
        ]);
        const now = new Date();
        const todayCount = (appointmentResponse.data.appointments || []).filter(item => {
          const date = new Date(item.scheduledAt);
          return date.getFullYear() === now.getFullYear() &&
            date.getMonth() === now.getMonth() &&
            date.getDate() === now.getDate() &&
            item.status !== 'ANNULE';
        }).length;
        if (active) {
          setPatientCount((patientResponse.data.patients || []).length);
          setAppointmentTodayCount(todayCount);
          setDataError(false);
        }
      } catch {
        if (active) setDataError(true);
      }
    };
    loadCounts();
    return () => { active = false; };
  }, []);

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
          <div className="dh-welcome-row"><div><div className="dh-eyebrow"><span className="dh-live-dot" /> PLATEFORME DE SANTÉ INTÉGRÉE</div><h1>Bonjour, bienvenue sur <span>Daily Health.</span></h1><p>Un espace central pour organiser les soins, les équipes et le parcours patient.</p></div><button className="dh-primary" onClick={() => navigate('/appointments')}><FiPlus /> Nouveau rendez-vous</button></div>
          {showNotice && <section className="dh-notice"><div className="dh-notice-icon"><FiShield /></div><div><strong>Environnement de démonstration</strong><p>Les chiffres et profils affichés ci-dessous proviennent désormais des données de votre compte pour les patients et les rendez-vous. Les fonctions médicales ne sont pas encore connectées à un système hospitalier.</p></div><button onClick={() => setShowNotice(false)} aria-label="Fermer"><FiX /></button></section>}
          <section className="dh-stats">
            <article className="dh-stat" role="link" tabIndex={0} onClick={() => navigate('/patients')} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); navigate('/patients'); } }} style={{ cursor: 'pointer' }} aria-label="Voir les patients enregistrés"><div className="dh-stat-head"><span>Patients enregistrés</span><button type="button" className="dh-stat-icon blue" onClick={event => { event.stopPropagation(); navigate('/patients'); }} aria-label="Ouvrir la liste des patients"><FiUsers /></button></div><strong>{patientCount === null ? '—' : patientCount}</strong><small><span className="dh-muted">{dataError ? 'Impossible de charger les données' : patientCount === null ? 'Chargement des données...' : 'Cliquer pour consulter la liste'}</span></small></article>
            <article className="dh-stat" role="link" tabIndex={0} onClick={() => navigate('/appointments')} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); navigate('/appointments'); } }} style={{ cursor: 'pointer' }} aria-label="Voir les rendez-vous du jour"><div className="dh-stat-head"><span>Rendez-vous aujourd’hui</span><button type="button" className="dh-stat-icon teal" onClick={event => { event.stopPropagation(); navigate('/appointments'); }} aria-label="Ouvrir les rendez-vous"><FiCalendar /></button></div><strong>{appointmentTodayCount === null ? '—' : appointmentTodayCount}</strong><small><span className="dh-muted">{dataError ? 'Impossible de charger les données' : appointmentTodayCount === null ? 'Chargement des données...' : 'Cliquer pour consulter l’agenda'}</span></small></article>
            <article className="dh-stat"><div className="dh-stat-head"><span>Dossiers médicaux</span><span className="dh-stat-icon violet"><FiClipboard /></span></div><strong>—</strong><small><span className="dh-muted">Module en préparation</span></small></article>
            <article className="dh-stat"><div className="dh-stat-head"><span>Établissements vérifiés</span><span className="dh-stat-icon amber"><FiMapPin /></span></div><strong>—</strong><small><span className="dh-muted">Registre à constituer</span></small></article>
          </section>
          <div className="dh-section-heading"><div><div className="dh-eyebrow">VOTRE ÉCOSYSTÈME</div><h2>Les outils de Daily Health</h2><p>Une base modulaire qui évoluera avec les besoins des structures de santé.</p></div><span className="dh-module-count">{filtered.length} modules</span></div>
          <section className="dh-modules">{filtered.map(m => <article className="dh-module" key={m.title}><div className={`dh-module-icon ${m.tone}`}><m.icon /></div><div className="dh-module-tag">{m.tag}</div><h3>{m.title}</h3><p>{m.desc}</p><div className="dh-module-foot"><span>{m.title === 'Rendez-vous' ? <Link to="/appointments" className="font-semibold text-blue-700">Ouvrir l’agenda</Link> : 'En conception'}</span><FiArrowUpRight /></div></article>)}</section>
          {filtered.length === 0 && <div className="dh-empty">Aucun module ne correspond à « {query} ».</div>}
          <section className="dh-bottom-grid"><article className="dh-panel dh-ai-panel"><div className="dh-ai-symbol"><FiActivity /></div><div><div className="dh-eyebrow">INTELLIGENCE CENTRALE</div><h2>Daily Health AI</h2><p>Un assistant conçu pour aider à comprendre l’information de santé et soutenir les équipes, sans remplacer le jugement des professionnels.</p><span className="dh-status"><i /> Architecture en préparation</span></div><span className="dh-ai-orbit" /></article><article className="dh-panel dh-roadmap"><div className="dh-eyebrow">PROCHAINES ÉTAPES</div><h3>Construire sur des bases fiables</h3><div className="dh-roadmap-item"><span>01</span><div><strong>Fondations & sécurité</strong><small>Architecture, accès et protection des données</small></div><FiChevronRight /></div><div className="dh-roadmap-item"><span>02</span><div><strong>Gestion hospitalière (HIS)</strong><small>Patients, admissions, consultations et dossiers</small></div><FiChevronRight /></div><div className="dh-roadmap-item"><span>03</span><div><strong>Applications mobiles</strong><small>Android et iOS, avec fonctions hors ligne adaptées</small></div><FiChevronRight /></div></article></section>
          <footer className="dh-footer"><span>© 2026 Daily Health · Conçu pour améliorer l’accès aux soins.</span><span><FiHeart /> La technologie au service de la santé.</span></footer>
        </div>
      </main>
    </div>
  );
}
