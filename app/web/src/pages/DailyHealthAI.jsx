import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { FiActivity, FiArrowLeft, FiMapPin, FiSend, FiShield, FiAlertTriangle, FiUser, FiHeart } from "react-icons/fi";

const urgentPatterns = [
  /douleur.{0,25}(poitrine|thorax)|poitrine.{0,25}(douleur|serre)/,
  /respir(e|ation).{0,20}(pas|difficile|mal)|etouff|manque d'air|essoufflement severe/,
  /perte de connaissance|inconscient|ne repond plus|evanoui/,
  /saignement abondant|perd beaucoup de sang|hemorrag/,
  /paralys|visage.{0,20}(tombe|deforme)|difficulte.{0,15}parler|trouble soudain de la parole/,
  /convulsion|crise epileptique/,
  /grossesse.{0,30}(saignement|douleur intense)|enceinte.{0,30}(saigne|douleur intense)/,
];

function makeGuidance(raw) {
  const text = raw.toLocaleLowerCase("fr").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  if (urgentPatterns.some((pattern) => pattern.test(text))) {
    return {
      urgent: true,
      text: "Les signes que tu décris peuvent correspondre à une urgence. N'attends pas une réponse en ligne : rends-toi immédiatement au service d'urgence ou à l'hôpital le plus proche, ou demande à quelqu'un de t'y accompagner. Ne conduis pas toi-même si tu te sens mal. Cet assistant ne peut pas évaluer une urgence à distance.",
    };
  }
  if (/fievre|temperature|chaud|frisson/.test(text)) {
    return {
      urgent: false,
      text: "La fièvre peut avoir plusieurs causes. Mesure la température si possible, bois régulièrement et surveille l'évolution. Consulte rapidement un professionnel si la fièvre est élevée, persiste, s'aggrave, ou concerne un nourrisson. Va aux urgences en cas de difficulté respiratoire, confusion, convulsion, raideur importante de la nuque ou grande faiblesse.",
    };
  }
  if (/tete|mal de tete|migraine|cephalee/.test(text)) {
    return {
      urgent: false,
      text: "Un mal de tête peut avoir différentes causes. Repose-toi dans un endroit calme et hydrate-toi. Demande une aide médicale urgente s'il apparaît brutalement et très intensément, ou s'il s'accompagne de faiblesse d'un côté, trouble de la parole, confusion, fièvre avec raideur de la nuque ou perte de connaissance.",
    };
  }
  if (/ventre|estomac|diarrhee|vomissement|nausee|abdominal/.test(text)) {
    return {
      urgent: false,
      text: "Les douleurs abdominales, vomissements et diarrhées ont plusieurs causes possibles. Bois par petites quantités fréquentes pour éviter la déshydratation. Consulte un professionnel si les symptômes persistent, s'aggravent, s'il y a du sang, une douleur intense ou des signes de déshydratation. Une douleur très forte ou un malaise important nécessite une évaluation urgente.",
    };
  }
  if (/medicament|dose|traitement|antibiotique|pilule/.test(text)) {
    return {
      urgent: false,
      text: "Pour un médicament, vérifie toujours l'ordonnance et la notice et demande conseil à un médecin ou pharmacien. Ne commence pas, n'arrête pas et ne modifie pas une dose sur la base de ce chat. Si tu as pris une dose excessive ou si tu as une réaction grave (difficulté à respirer, gonflement du visage, malaise), cherche immédiatement une aide médicale.",
    };
  }
  if (/grossesse|enceinte|accouchement/.test(text)) {
    return {
      urgent: false,
      text: "Pour une question liée à la grossesse, un suivi auprès d'une sage-femme ou d'un professionnel de santé est important. En cas de saignement, douleur intense, forte céphalée, convulsions, fièvre ou diminution des mouvements du bébé, rends-toi sans attendre dans une maternité ou un service d'urgence.",
    };
  }
  if (/enfant|bebe|nourrisson/.test(text)) {
    return {
      urgent: false,
      text: "Chez un enfant, l'âge et l'état général comptent beaucoup. Un nourrisson de moins de 3 mois avec de la fièvre doit être évalué rapidement. Consulte sans tarder si l'enfant respire difficilement, boit très peu, est anormalement somnolent, convulse ou présente des signes de déshydratation.",
    };
  }
  return {
    urgent: false,
    text: "Je peux t'aider à trouver la bonne orientation, mais je ne peux pas poser de diagnostic. Décris le problème, depuis quand il a commencé, l'âge de la personne concernée et les signes observés. Pour toute douleur intense, difficulté à respirer, perte de connaissance, saignement abondant ou aggravation rapide, cherche immédiatement une aide médicale.",
  };
}

const starterQuestions = [
  "J'ai de la fièvre",
  "J'ai mal au ventre",
  "Je veux comprendre un médicament",
  "Je cherche un établissement de santé",
];

export default function DailyHealthAI() {
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: "Bonjour. Je suis l'assistant d'orientation de Daily Health. Dis-moi ce qui t'inquiète et je t'aiderai à identifier la prochaine étape. Je ne remplace pas un professionnel de santé.",
    },
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const canSend = useMemo(() => input.trim().length > 0 && !busy, [input, busy]);

  const sendMessage = (value = input) => {
    const question = value.trim();
    if (!question || busy) return;
    setMessages((current) => [...current, { role: "user", text: question }]);
    setInput("");
    setBusy(true);
    window.setTimeout(() => {
      const guidance = makeGuidance(question);
      setMessages((current) => [...current, { role: "assistant", text: guidance.text, urgent: guidance.urgent }]);
      setBusy(false);
    }, 250);
  };

  return (
    <main style={{ minHeight: "100vh", background: "#f4f7fb", padding: "clamp(12px, 3vw, 28px)", color: "#172b4d" }}>
      <div style={{ maxWidth: 900, margin: "0 auto" }}>
        <Link to="/" style={{ display: "inline-flex", alignItems: "center", gap: 8, color: "#315b91", textDecoration: "none", marginBottom: 18, fontWeight: 600 }}><FiArrowLeft /> Retour au tableau de bord</Link>
        <section style={{ background: "#fff", border: "1px solid #e2eaf3", borderRadius: 18, overflow: "hidden", boxShadow: "0 8px 30px rgba(26,54,93,.06)" }}>
          <header style={{ padding: "22px 24px", background: "linear-gradient(120deg,#0f766e,#176b87)", color: "#fff", display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ width: 48, height: 48, borderRadius: 14, background: "rgba(255,255,255,.16)", display: "grid", placeItems: "center", fontSize: 24 }}><FiActivity /></div>
            <div><div style={{ fontSize: 12, letterSpacing: 1.2, opacity: .85, fontWeight: 700 }}>DAILY HEALTH</div><h1 style={{ margin: "3px 0 0", fontSize: "clamp(22px,4vw,30px)" }}>Assistant d'orientation santé</h1><div style={{ marginTop: 4, fontSize: 13, opacity: .9 }}>Version gratuite · réponses guidées</div></div>
          </header>
          <div style={{ margin: 16, padding: 13, borderRadius: 12, background: "#fff8e8", border: "1px solid #f3dfae", display: "flex", gap: 10, color: "#795313", fontSize: 13, lineHeight: 1.5 }}>
            <FiShield style={{ flexShrink: 0, marginTop: 2 }} /><span>Cet outil fournit des informations générales et une orientation initiale. Il ne pose pas de diagnostic, ne prescrit pas de traitement et ne remplace pas une consultation. Les messages ne sont pas enregistrés sur un serveur.</span>
          </div>
          <div aria-live="polite" style={{ padding: "8px 18px 18px", minHeight: 300, maxHeight: "55vh", overflowY: "auto", display: "flex", flexDirection: "column", gap: 12 }}>
            {messages.map((message, index) => (
              <div key={index} style={{ alignSelf: message.role === "user" ? "flex-end" : "flex-start", maxWidth: "min(92%,680px)", display: "flex", gap: 9, alignItems: "flex-start", flexDirection: message.role === "user" ? "row-reverse" : "row" }}>
                <span style={{ width: 32, height: 32, borderRadius: "50%", background: message.role === "user" ? "#dceafe" : message.urgent ? "#fee2e2" : "#d9f3ee", display: "grid", placeItems: "center", flexShrink: 0, color: message.urgent ? "#b42318" : "#176b70" }}>{message.role === "user" ? <FiUser /> : message.urgent ? <FiAlertTriangle /> : <FiHeart />}</span>
                <div style={{ padding: "12px 14px", borderRadius: 14, background: message.role === "user" ? "#eaf2ff" : message.urgent ? "#fff0ef" : "#f1f6f8", border: message.urgent ? "1px solid #f2b8b5" : "1px solid #e4ebf1", lineHeight: 1.6, whiteSpace: "pre-wrap", fontSize: 15 }}>{message.text}</div>
              </div>
            ))}
            {busy && <div style={{ color: "#64748b", fontSize: 13, paddingLeft: 42 }}>Préparation de l'orientation…</div>}
          </div>
          <div style={{ padding: "0 18px 14px", display: "flex", flexWrap: "wrap", gap: 8 }}>
            {starterQuestions.map((question) => <button key={question} type="button" onClick={() => sendMessage(question)} style={{ border: "1px solid #cbd9e8", background: "#fff", color: "#315b91", borderRadius: 20, padding: "8px 12px", fontSize: 13, cursor: "pointer" }}>{question}</button>)}
          </div>
          <form onSubmit={(event) => { event.preventDefault(); sendMessage(); }} style={{ borderTop: "1px solid #e7edf3", padding: 16, display: "flex", gap: 10 }}>
            <input value={input} onChange={(event) => setInput(event.target.value)} aria-label="Décris ton problème de santé" placeholder="Écris ton message ici…" style={{ flex: 1, minWidth: 0, border: "1px solid #cbd5e1", borderRadius: 12, padding: "13px 14px", fontSize: 16, outlineColor: "#0f766e" }} />
            <button type="submit" disabled={!canSend} aria-label="Envoyer le message" style={{ border: 0, borderRadius: 12, background: canSend ? "#0f766e" : "#9fb9b6", color: "#fff", minWidth: 48, padding: 12, display: "grid", placeItems: "center", cursor: canSend ? "pointer" : "not-allowed" }}><FiSend size={19} /></button>
          </form>
        </section>
        <Link to="/pharmacylocator" style={{ marginTop: 16, display: "flex", alignItems: "center", justifyContent: "center", gap: 9, padding: 14, background: "#e4f4f1", border: "1px solid #c8e6df", borderRadius: 13, color: "#176b70", textDecoration: "none", fontWeight: 700 }}><FiMapPin /> Rechercher un établissement de santé</Link>
      </div>
    </main>
  );
}
