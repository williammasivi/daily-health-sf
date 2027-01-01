import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  FiActivity, FiAlertTriangle, FiArrowLeft, FiCheckCircle, FiClock,
  FiLock, FiPlus, FiRefreshCw, FiSend, FiShield, FiTrash2,
  FiUser, FiUsers, FiWifiOff,
} from "react-icons/fi";
import mainConfig from "../config/main.config";

const API = mainConfig.BACKEND_URL.replace(/\/$/, "");
const STARTERS = [
  "Explique-moi simplement un terme médical.",
  "Comment comprendre un résultat d'examen ?",
  "Quelles mesures générales de prévention connaître ?",
];

function authHeaders() {
  const token = localStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function readJson(response) {
  try { return await response.json(); } catch { return {}; }
}

function formatDate(value) {
  if (!value) return "";
  return new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

export default function DailyHealthAI() {
  const [facilities, setFacilities] = useState([]);
  const [facilityId, setFacilityId] = useState("");
  const [conversations, setConversations] = useState([]);
  const [conversationId, setConversationId] = useState("");
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [mode, setMode] = useState("general");
  const [anonymizedConfirmed, setAnonymizedConfirmed] = useState(false);
  const [consent, setConsent] = useState(false);
  const [consentBusy, setConsentBusy] = useState(false);
  const [loadingPage, setLoadingPage] = useState(true);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [busy, setBusy] = useState(false);
  const [online, setOnline] = useState(typeof navigator === "undefined" ? true : navigator.onLine);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("DOCTOR");
  const [inviteBusy, setInviteBusy] = useState(false);
  const [inviteNotice, setInviteNotice] = useState("");
  const messageEndRef = useRef(null);
  const abortRef = useRef(null);

  const activeFacility = useMemo(
    () => facilities.find((facility) => facility.facilityId === facilityId) || null,
    [facilities, facilityId],
  );
  const canInvite = ["OWNER", "ADMIN"].includes(activeFacility?.role);
  const canUseTeamDraft = Boolean(facilityId && activeFacility && activeFacility.role !== "VIEWER");

  useEffect(() => {
    const updateOnline = () => setOnline(navigator.onLine);
    window.addEventListener("online", updateOnline);
    window.addEventListener("offline", updateOnline);
    return () => {
      window.removeEventListener("online", updateOnline);
      window.removeEventListener("offline", updateOnline);
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    let active = true;
    async function loadInitial() {
      setLoadingPage(true);
      setError("");
      try {
        const [facilityResponse, consentResponse] = await Promise.all([
          fetch(`${API}/api/ai/facilities`, { headers: authHeaders() }),
          fetch(`${API}/api/ai/consent`, { headers: authHeaders() }),
        ]);
        if (facilityResponse.status === 401 || consentResponse.status === 401) {
          throw new Error("Votre session a expiré. Reconnectez-vous.");
        }
        if (!facilityResponse.ok || !consentResponse.ok) {
          throw new Error("Impossible de charger les paramètres de l'assistant.");
        }
        const [facilityData, consentData] = await Promise.all([readJson(facilityResponse), readJson(consentResponse)]);
        if (!active) return;
        setFacilities(facilityData.facilities || []);
        setConsent(Boolean(consentData.accepted));
      } catch (requestError) {
        if (!active) return;
        setError(requestError.message || "Service temporairement indisponible.");
        if (!navigator.onLine) setOnline(false);
      } finally {
        if (active) setLoadingPage(false);
      }
    }
    loadInitial();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (loadingPage) return undefined;
    let active = true;
    async function loadConversationList() {
      setLoadingHistory(true);
      setError("");
      setConversationId("");
      setMessages([]);
      try {
        const query = facilityId ? `?facilityId=${encodeURIComponent(facilityId)}` : "";
        const response = await fetch(`${API}/api/ai/conversations${query}`, { headers: authHeaders() });
        const data = await readJson(response);
        if (!response.ok) throw new Error(data.message || "Impossible de charger l'historique.");
        if (active) setConversations(data.conversations || []);
      } catch (requestError) {
        if (active) setError(requestError.message || "Historique indisponible.");
      } finally {
        if (active) setLoadingHistory(false);
      }
    }
    loadConversationList();
    return () => { active = false; };
  }, [facilityId, loadingPage]);

  useEffect(() => {
    messageEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, busy]);

  async function refreshConversations() {
    const query = facilityId ? `?facilityId=${encodeURIComponent(facilityId)}` : "";
    const response = await fetch(`${API}/api/ai/conversations${query}`, { headers: authHeaders() });
    const data = await readJson(response);
    if (response.ok) setConversations(data.conversations || []);
  }

  async function openConversation(id) {
    setError("");
    setNotice("");
    setLoadingHistory(true);
    try {
      const response = await fetch(`${API}/api/ai/conversations/${encodeURIComponent(id)}/messages`, { headers: authHeaders() });
      const data = await readJson(response);
      if (!response.ok) throw new Error(data.message || "Impossible d'ouvrir cette conversation.");
      setConversationId(id);
      setMessages((data.messages || []).map((message) => ({ ...message, localId: message.id })));
    } catch (requestError) {
      setError(requestError.message || "Conversation indisponible.");
    } finally {
      setLoadingHistory(false);
    }
  }

  function startNewConversation() {
    abortRef.current?.abort();
    setConversationId("");
    setMessages([]);
    setInput("");
    setError("");
    setNotice("");
  }

  async function saveConsent(accepted) {
    if (!accepted) abortRef.current?.abort();
    setConsentBusy(true);
    setError("");
    try {
      const response = await fetch(`${API}/api/ai/consent`, {
        method: "POST",
        headers: { ...authHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify({ accepted }),
      });
      const data = await readJson(response);
      if (!response.ok) throw new Error(data.message || "Impossible d'enregistrer votre choix.");
      setConsent(accepted);
      setNotice(accepted
        ? "Consentement enregistré. N'envoyez que des messages anonymisés."
        : "Consentement retiré. Les demandes non urgentes ne seront plus envoyées au fournisseur IA.");
    } catch (requestError) {
      setError(requestError.message || "Votre choix n'a pas pu être enregistré.");
    } finally {
      setConsentBusy(false);
    }
  }

  async function inviteMember(event) {
    event.preventDefault();
    if (!facilityId || !inviteEmail.trim()) return;
    setInviteBusy(true);
    setInviteNotice("");
    setError("");
    try {
      const response = await fetch(`${API}/api/ai/facilities/${encodeURIComponent(facilityId)}/members`, {
        method: "POST",
        headers: { ...authHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify({ userEmail: inviteEmail.trim(), role: inviteRole }),
      });
      const data = await readJson(response);
      if (!response.ok) throw new Error(data.message || "Impossible d'ajouter ce membre.");
      setInviteNotice(data.message || "Membre ajouté.");
      setInviteEmail("");
    } catch (requestError) {
      setInviteNotice(requestError.message || "Invitation impossible.");
    } finally {
      setInviteBusy(false);
    }
  }

  async function sendText(value = input, messageMode = mode) {
    const text = value.trim();
    if (!text || busy || !online) return;
    setError("");
    setNotice("");
    setInput("");
    const confirmedForThisMessage = anonymizedConfirmed;
    setAnonymizedConfirmed(false);
    setBusy(true);

    let activeConversationId = conversationId;
    const userLocalId = `user-${Date.now()}`;
    setMessages((current) => [...current, { localId: userLocalId, role: "user", text }]);

    try {
      if (!activeConversationId) {
        const createResponse = await fetch(`${API}/api/ai/conversations`, {
          method: "POST",
          headers: { ...authHeaders(), "Content-Type": "application/json" },
          body: JSON.stringify({ facilityId: facilityId || null }),
        });
        const created = await readJson(createResponse);
        if (!createResponse.ok) throw new Error(created.message || "Impossible de créer la conversation.");
        activeConversationId = created.conversation.conversationId;
        setConversationId(activeConversationId);
      }

      const abortController = new AbortController();
      abortRef.current = abortController;
      const response = await fetch(`${API}/api/ai/conversations/${encodeURIComponent(activeConversationId)}/messages`, {
        method: "POST",
        headers: { ...authHeaders(), "Content-Type": "application/json", Accept: "text/event-stream" },
        body: JSON.stringify({ text, confirmAnonymized: confirmedForThisMessage, mode: messageMode }),
        signal: abortController.signal,
      });

      if (!response.ok) {
        const data = await readJson(response);
        setInput(text);
        throw new Error(data.message || "La réponse de l'assistant est indisponible.");
      }

      const assistantLocalId = `assistant-${Date.now()}`;
      setMessages((current) => [...current, { localId: assistantLocalId, role: "assistant", text: "" }]);
      if (!response.body) throw new Error("Le navigateur ne peut pas lire la réponse en continu.");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      while (true) {
        const { value: chunk, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(chunk, { stream: true });
        const frames = buffer.split("\n\n");
        buffer = frames.pop() || "";
        for (const frame of frames) {
          const dataLine = frame.split("\n").find((line) => line.startsWith("data:"));
          if (!dataLine) continue;
          try {
            const event = JSON.parse(dataLine.slice(5).trim());
            if (event.text) {
              setMessages((current) => current.map((message) =>
                message.localId === assistantLocalId ? { ...message, text: message.text + event.text } : message
              ));
            }
            if (event.error) setError(event.error);
          } catch {
            // Ignore malformed or incomplete server-sent events.
          }
        }
      }
      await refreshConversations();
    } catch (requestError) {
      if (requestError.name !== "AbortError") {
        setInput((current) => current || text);
        setError(requestError.message || "Connexion au service impossible.");
        if (!navigator.onLine) setOnline(false);
      }
    } finally {
      setBusy(false);
      abortRef.current = null;
    }
  }

  async function deleteConversation(id) {
    if (!window.confirm("Supprimer définitivement cette conversation ?")) return;
    try {
      const response = await fetch(`${API}/api/ai/conversations/${encodeURIComponent(id)}`, {
        method: "DELETE",
        headers: authHeaders(),
      });
      if (!response.ok) {
        const data = await readJson(response);
        throw new Error(data.message || "Suppression impossible.");
      }
      if (conversationId === id) startNewConversation();
      await refreshConversations();
    } catch (requestError) {
      setError(requestError.message || "Suppression impossible.");
    }
  }

  return (
    <main className="min-h-[calc(100vh-64px)] bg-slate-50 px-3 py-5 text-slate-800 sm:px-6 sm:py-8">
      <div className="mx-auto max-w-7xl">
        <Link to="/" className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-teal-700">
          <FiArrowLeft /> Retour au tableau de bord
        </Link>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <header className="flex flex-wrap items-center justify-between gap-4 bg-gradient-to-r from-teal-800 to-cyan-800 px-5 py-5 text-white sm:px-7">
            <div className="flex items-center gap-3">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white/15 text-2xl"><FiActivity /></span>
              <div>
                <div className="text-xs font-bold tracking-[.18em] text-teal-100">INTELLIGENCE CENTRALE</div>
                <h1 className="text-xl font-bold sm:text-2xl">Daily Health AI</h1>
                <p className="mt-1 text-sm text-teal-50">Information et soutien aux équipes de santé</p>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-full bg-white/10 px-3 py-2 text-xs font-semibold">
              {online ? <FiCheckCircle /> : <FiWifiOff />}
              {online ? "Connexion disponible" : "Hors connexion"}
            </div>
          </header>

          <div className="grid min-h-[650px] lg:grid-cols-[290px_minmax(0,1fr)]">
            <aside className="border-b border-slate-200 bg-slate-50/80 p-4 lg:border-b-0 lg:border-r">
              <button type="button" onClick={startNewConversation} className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-3 text-sm font-semibold text-white hover:bg-teal-800">
                <FiPlus /> Nouvelle conversation
              </button>

              <label className="mt-5 block text-xs font-bold uppercase tracking-wide text-slate-500" htmlFor="ai-facility">Espace de travail</label>
              <select id="ai-facility" value={facilityId || "personal"} onChange={(event) => { const nextId = event.target.value === "personal" ? "" : event.target.value; setFacilityId(nextId); if (!nextId || facilities.find((item) => item.facilityId === nextId)?.role === "VIEWER") setMode("general"); }}
                className="mt-2 w-full rounded-xl border-slate-300 bg-white text-sm focus:border-teal-600 focus:ring-teal-600">
                <option value="personal">Espace personnel privé</option>
                {facilities.map((facility) => <option key={facility.facilityId} value={facility.facilityId}>{facility.name} · {facility.role}</option>)}
              </select>
              <p className="mt-2 text-xs leading-5 text-slate-500">Chaque historique est privé à votre compte et limité à l'établissement sélectionné.</p>

              {canInvite && (
                <form onSubmit={inviteMember} className="mt-5 rounded-xl border border-slate-200 bg-white p-3">
                  <div className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-700"><FiUsers /> Ajouter un membre</div>
                  <input type="email" value={inviteEmail} onChange={(event) => setInviteEmail(event.target.value)} placeholder="E-mail du compte Daily Health" required
                    className="w-full rounded-lg border-slate-300 text-sm focus:border-teal-600 focus:ring-teal-600" />
                  <select value={inviteRole} onChange={(event) => setInviteRole(event.target.value)} className="mt-2 w-full rounded-lg border-slate-300 text-sm">
                    {activeFacility?.role === "OWNER" && <option value="ADMIN">Administrateur</option>}
                    <option value="DOCTOR">Médecin</option>
                    <option value="STAFF">Personnel</option>
                    <option value="VIEWER">Lecture seule</option>
                  </select>
                  <button type="submit" disabled={inviteBusy} className="mt-2 w-full rounded-lg bg-slate-800 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">
                    {inviteBusy ? "Ajout…" : "Ajouter à l'établissement"}
                  </button>
                  {inviteNotice && <p className="mt-2 text-xs text-slate-600" role="status">{inviteNotice}</p>}
                </form>
              )}

              <div className="mt-6 flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase tracking-wide text-slate-500">Historique privé</h2>
                {loadingHistory && <FiRefreshCw className="animate-spin text-slate-400" />}
              </div>
              <div className="mt-2 space-y-2">
                {conversations.length === 0 && !loadingHistory && <p className="rounded-lg bg-white p-3 text-xs leading-5 text-slate-500">Aucune conversation dans cet espace.</p>}
                {conversations.map((conversation) => (
                  <div key={conversation.conversationId} className={`flex items-center gap-1 rounded-xl border p-2 ${conversationId === conversation.conversationId ? "border-teal-300 bg-teal-50" : "border-slate-200 bg-white"}`}>
                    <button type="button" onClick={() => openConversation(conversation.conversationId)} className="min-w-0 flex-1 text-left">
                      <span className="block truncate text-sm font-semibold text-slate-700">{conversation.title}</span>
                      <span className="mt-1 flex items-center gap-1 text-[11px] text-slate-400"><FiClock /> {formatDate(conversation.updatedAt)}</span>
                    </button>
                    <button type="button" onClick={() => deleteConversation(conversation.conversationId)} aria-label="Supprimer la conversation" className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"><FiTrash2 /></button>
                  </div>
                ))}
              </div>
            </aside>

            <div className="flex min-w-0 flex-col">
              <div className="border-b border-slate-200 px-4 py-3 sm:px-6">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-700"><FiShield className="text-teal-700" /> Assistant d'information — pas un outil de diagnostic</div>
                <p className="mt-1 text-xs leading-5 text-slate-500">Ne saisissez aucun nom, numéro, adresse, date de naissance ou identifiant de patient.</p>
              </div>

              <div className="border-b border-amber-200 bg-amber-50 px-4 py-3 sm:px-6">
                <div className="flex items-start gap-2 text-amber-900">
                  <FiLock className="mt-0.5 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">Confidentialité et consentement IA</p>
                    <p className="mt-1 text-xs leading-5">Les messages non urgents sont transmis à Cloudflare Workers AI uniquement après votre accord. Les messages sont chiffrés dans l'historique. Le détecteur d'identifiants est une protection supplémentaire, pas une garantie absolue : anonymisez toujours les textes.</p>
                    {consent ? (
                      <div className="mt-2 flex flex-wrap items-center gap-3">
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800"><FiCheckCircle /> Consentement actif</span>
                        <button type="button" disabled={consentBusy} onClick={() => saveConsent(false)} className="text-xs font-semibold underline disabled:opacity-50">Retirer mon consentement</button>
                      </div>
                    ) : (
                      <div className="mt-2 flex flex-wrap items-center gap-3">
                        <span className="text-xs text-amber-800">Sans accord, les questions non urgentes ne seront pas envoyées au modèle.</span>
                        <button type="button" disabled={consentBusy} onClick={() => saveConsent(true)} className="rounded-lg bg-amber-800 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">
                          {consentBusy ? "Enregistrement…" : "J'accepte le traitement de textes anonymisés"}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex-1 space-y-4 overflow-y-auto px-4 py-5 sm:px-6" style={{ minHeight: 340, maxHeight: "58vh" }} aria-live="polite">
                {loadingPage ? (
                  <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500"><FiRefreshCw className="animate-spin" /> Chargement de votre espace sécurisé…</div>
                ) : messages.length === 0 ? (
                  <div className="mx-auto max-w-xl py-8 text-center">
                    <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-teal-50 text-2xl text-teal-800"><FiActivity /></span>
                    <h2 className="mt-4 text-lg font-bold text-slate-800">Comment puis-je vous aider ?</h2>
                    <p className="mt-2 text-sm leading-6 text-slate-500">Posez une question générale, demandez une explication ou préparez un brouillon qui devra être validé par un professionnel.</p>
                    <div className="mt-5 grid gap-2 sm:grid-cols-2">
                      {STARTERS.map((starter) => (
                        <button key={starter} type="button" disabled={busy || !online || !consent || !anonymizedConfirmed} onClick={() => sendText(starter)}
                          className="rounded-xl border border-slate-200 bg-white p-3 text-left text-sm text-slate-700 hover:border-teal-300 hover:bg-teal-50 disabled:opacity-50">{starter}</button>
                      ))}
                    </div>
                  </div>
                ) : (
                  messages.map((message) => (
                    <div key={message.localId || message.id} className={`flex gap-3 ${message.role === "user" ? "justify-end" : "justify-start"}`}>
                      {message.role !== "user" && <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-teal-100 text-teal-800"><FiActivity /></span>}
                      <div className={`max-w-[88%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-6 sm:max-w-[78%] ${message.role === "user" ? "bg-blue-700 text-white" : "border border-slate-200 bg-slate-50 text-slate-800"}`}>
                        {message.text || (busy ? " " : "La réponse n'a pas pu être affichée.")}
                        {message.role === "assistant" && message.text?.toLowerCase().includes("non valid") && <div className="mt-3 border-t border-amber-200 pt-2 text-xs font-bold text-amber-800">BROUILLON — VALIDATION PROFESSIONNELLE OBLIGATOIRE</div>}
                      </div>
                      {message.role === "user" && <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-blue-100 text-blue-800"><FiUser /></span>}
                    </div>
                  ))
                )}
                {busy && <div className="flex items-center gap-2 text-xs text-slate-500"><FiRefreshCw className="animate-spin" /> Daily Health AI rédige une réponse…</div>}
                <div ref={messageEndRef} />
              </div>

              {error && <div role="alert" className="mx-4 mb-3 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-3 text-sm text-red-800 sm:mx-6"><FiAlertTriangle className="mt-0.5 shrink-0" /><span>{error}</span></div>}
              {notice && <div role="status" className="mx-4 mb-3 rounded-xl bg-emerald-50 px-3 py-2 text-xs text-emerald-800 sm:mx-6">{notice}</div>}
              {!online && <div className="mx-4 mb-3 rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 text-xs text-slate-600 sm:mx-6">Connexion interrompue. Vos conversations déjà chargées restent visibles. Reconnectez-vous pour envoyer un message.</div>}

              <form onSubmit={(event) => { event.preventDefault(); sendText(); }} className="border-t border-slate-200 bg-white p-3 sm:p-5">
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <button type="button" onClick={() => setMode("general")}
                    className={`rounded-lg px-3 py-2 text-xs font-semibold ${mode === "general" ? "bg-teal-700 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>
                    Information santé
                  </button>
                  <button type="button" disabled={!canUseTeamDraft} onClick={() => setMode("team_draft")}
                    title={!facilityId ? "Sélectionnez d'abord un établissement" : "Préparer un brouillon à valider"}
                    className={`rounded-lg px-3 py-2 text-xs font-semibold ${mode === "team_draft" ? "bg-amber-700 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"} disabled:cursor-not-allowed disabled:opacity-40`}>
                    Brouillon d'équipe
                  </button>
                  {mode === "team_draft" && <span className="text-[11px] font-semibold text-amber-800">Brouillon non validé — validation professionnelle obligatoire</span>}
                </div>
                <div className="flex items-end gap-2">
                <div className="min-w-0 flex-1">
                  <textarea value={input} onChange={(event) => setInput(event.target.value)} rows={2} maxLength={4000}
                    onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); sendText(); } }}
                    placeholder="Écrivez une question générale et anonymisée…" aria-label="Votre message"
                    className="max-h-36 min-h-[52px] w-full resize-y rounded-xl border-slate-300 text-sm focus:border-teal-600 focus:ring-teal-600" />
                  <label className="mt-2 flex cursor-pointer items-start gap-2 text-[11px] leading-4 text-slate-500">
                    <input type="checkbox" checked={anonymizedConfirmed} onChange={(event) => setAnonymizedConfirmed(event.target.checked)}
                      className="mt-0.5 rounded border-slate-300 text-teal-700 focus:ring-teal-600" />
                    <span>Je confirme que ce message ne contient aucun nom, adresse, téléphone, date de naissance ni numéro de dossier identifiable.</span>
                  </label>
                </div>
                <button type="submit" disabled={!input.trim() || busy || !online || (mode === "team_draft" && !canUseTeamDraft)} aria-label="Envoyer le message"
                  className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-teal-700 text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:bg-slate-300"><FiSend size={18} /></button>
                </div>
              </form>
              <p className="px-4 pb-4 text-center text-[11px] leading-5 text-slate-400 sm:px-6">En cas de douleur thoracique, difficulté respiratoire, perte de connaissance, saignement important ou aggravation rapide, contactez immédiatement les secours ou rendez-vous dans un centre de santé.</p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
