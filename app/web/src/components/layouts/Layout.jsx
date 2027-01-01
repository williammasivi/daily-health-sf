import React from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { FiActivity, FiBell, FiCalendar, FiHome, FiMapPin, FiSettings, FiUsers, FiClipboard, FiChevronRight } from "react-icons/fi";

const links = [
  { to: "/patients", label: "Patients", icon: FiUsers },
  { to: "/appointments", label: "Rendez-vous", icon: FiCalendar },
  { to: "/medical-records", label: "Dossiers médicaux", icon: FiClipboard },
  { to: "/consultation", label: "Consultations", icon: FiCalendar },
  { to: "/pharmacylocator", label: "Établissements", icon: FiMapPin },
  { to: "/medicationreminder", label: "Rappels médicaments", icon: FiBell },
  { to: "/settings", label: "Paramètres", icon: FiSettings },
];

const pageTitles = {
  "/": "Vue d’ensemble",
  "/patients": "Patients",
  "/appointments": "Rendez-vous",
  "/medical-records": "Dossiers médicaux",
  "/consultation": "Consultations",
  "/pharmacylocator": "Établissements",
  "/medicationreminder": "Rappels médicaments",
  "/settings": "Paramètres",
  "/contacts": "Contacts",
  "/test": "Tests",
};

export default function Layout() {
  const { pathname } = useLocation();
  const pageTitle = pageTitles[pathname] || "Espace de travail";

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white shadow-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-4 py-3 sm:flex-nowrap sm:gap-4 sm:px-8">
          <Link to="/" className="inline-flex shrink-0 items-center gap-2 font-extrabold text-slate-800" aria-label="Retour à l’accueil de l’espace de travail">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-blue-50 text-lg text-blue-700"><FiActivity /></span>
            <span className="hidden sm:inline">Daily Health</span>
          </Link>
          <div className="order-3 flex min-w-0 basis-full items-center gap-2 text-sm sm:order-none sm:basis-auto">
            <Link to="/" className="shrink-0 font-semibold text-slate-500 hover:text-blue-700">Espace de travail</Link>
            <FiChevronRight className="shrink-0 text-slate-400" aria-hidden="true" />
            {pathname === "/" ? (
              <Link to="/" aria-current="page" className="truncate font-extrabold text-slate-900">Vue d’ensemble</Link>
            ) : (
              <span aria-current="page" className="truncate font-extrabold text-slate-900">{pageTitle}</span>
            )}
          </div>
          <nav aria-label="Navigation des services" className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto">
            <NavLink to="/" end className={({ isActive }) => `inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${isActive ? "bg-blue-50 text-blue-700" : "text-slate-600 hover:bg-slate-100"}`}>
              <FiHome /> <span className="hidden sm:inline">Vue d’ensemble</span>
            </NavLink>
            {links.map(({ to, label, icon: Icon }) => (
              <NavLink key={to} to={to} className={({ isActive }) => `inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${isActive ? "bg-blue-50 text-blue-700" : "text-slate-600 hover:bg-slate-100"}`}>
                <Icon /> <span>{label}</span>
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
      <Outlet />
    </>
  );
}
