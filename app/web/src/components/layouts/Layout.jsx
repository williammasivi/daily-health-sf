import React from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { FiActivity, FiBell, FiCalendar, FiHome, FiMapPin, FiSettings, FiUsers, FiClipboard } from "react-icons/fi";

const links = [
  { to: "/patients", label: "Patients", icon: FiUsers },
  { to: "/appointments", label: "Rendez-vous", icon: FiCalendar },
  { to: "/medical-records", label: "Dossiers médicaux", icon: FiClipboard },
  { to: "/consultation", label: "Consultations", icon: FiCalendar },
  { to: "/pharmacylocator", label: "Établissements", icon: FiMapPin },
  { to: "/medicationreminder", label: "Rappels", icon: FiBell },
  { to: "/settings", label: "Paramètres", icon: FiSettings },
];

export default function Layout() {
  const { pathname } = useLocation();
  const isDashboard = pathname === "/";

  return (
    <>
      {!isDashboard && (
        <header className="sticky top-0 z-40 border-b border-slate-200 bg-white shadow-sm">
          <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3 sm:px-8">
            <Link to="/" className="inline-flex shrink-0 items-center gap-2 font-extrabold text-slate-800" aria-label="Retour au tableau de bord">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-blue-50 text-lg text-blue-700"><FiActivity /></span>
              <span className="hidden sm:inline">Daily Health</span>
            </Link>
            <nav aria-label="Navigation des services" className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto">
              <Link to="/" className="inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100"><FiHome /> <span className="hidden sm:inline">Accueil</span></Link>
              {links.map(({ to, label, icon: Icon }) => (
                <NavLink key={to} to={to} className={({ isActive }) => `inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${isActive ? "bg-blue-50 text-blue-700" : "text-slate-600 hover:bg-slate-100"}`}>
                  <Icon /> <span>{label}</span>
                </NavLink>
              ))}
            </nav>
          </div>
        </header>
      )}
      <Outlet />
    </>
  );
}
