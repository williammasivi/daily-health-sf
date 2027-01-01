const urgentPatterns = [
  /douleur.{0,35}(poitrine|thorax)|poitrine.{0,35}(douleur|serre|oppress)/,
  /difficulte.{0,20}respir|respiration.{0,20}difficile|respire.{0,20}difficile|respir.{0,25}(pas|plus)|n'arrive pas a respirer|ne peux pas respirer|manque d['’ ]air|souffle coupe|etouff|asphyx/,
  /perte de connaissance|inconscient|ne repond plus|evanoui|s['’ ]est effondr/,
  /saignement.{0,25}(abondant|important|incontrolable)|hemorrag|perd beaucoup de sang/,
  /paralys|visage.{0,25}(tombe|deforme)|faiblesse.{0,20}(un cote|d'un cote)|bras.{0,20}(faible|paralyse)|jambe.{0,20}(faible|paralyse)|trouble.{0,20}(parole|vision).{0,20}(soudain|brutal)|ne peut plus parler/,
  /convulsion|crise epileptique|crise convulsive/,
  /gonflement.{0,30}(langue|gorge|visage)|reaction allergique grave|anaphylax/,
  /empoisonnement|intoxication.{0,20}(grave|medicament|produit)|surdose|overdose/,
  /grossesse.{0,35}(saignement|hemorrag|douleur intense)|enceinte.{0,35}(saigne|hemorrag|douleur intense)/,
];

const identifierPatterns = [
  { type: "email", pattern: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i },
  { type: "phone", pattern: /(?:\+?\d[\d .()/-]{7,}\d)/ },
  { type: "identity_number", pattern: /\b\d{8,}\b/ },
  { type: "explicit_name", pattern: /\b(?:je m['’]appelle|mon nom est|le patient s['’]appelle|la patiente s['’]appelle)\s+[\p{L}' -]{2,60}/iu },
  { type: "explicit_birth_date", pattern: /\b(?:né|nee|né[e]? le|date de naissance|né[e]? en)\s*[:le]*\s*\d{1,2}[/-]\d{1,2}[/-]\d{2,4}/iu },
  { type: "explicit_address", pattern: /\b(?:mon adresse|adresse du patient|j\x27habite|domicilie a|domiciliée a)\b|\b\d{1,4}\s+(?:rue|avenue|boulevard|route)\b/i },
];

export function normalizeHealthText(value) {
  return String(value ?? "")
    .toLocaleLowerCase("fr")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’']/g, "'");
}

export function inspectHealthMessage(value) {
  const text = normalizeHealthText(value);
  const urgent = urgentPatterns.some((pattern) => pattern.test(text));
  const identifiers = identifierPatterns
    .filter(({ pattern }) => pattern.test(String(value ?? "")))
    .map(({ type }) => type);

  return {
    urgent,
    identifiers,
    hasPotentialIdentifiers: identifiers.length > 0,
  };
}

export function validateChatText(value) {
  if (typeof value !== "string") return { valid: false, reason: "invalid_type" };
  const text = value.trim();
  if (!text) return { valid: false, reason: "empty" };
  if (text.length > 4000) return { valid: false, reason: "too_long" };
  return { valid: true, text };
}

export const URGENT_RESPONSE =
  "Les signes décrits peuvent correspondre à une urgence. N'attendez pas une réponse en ligne : contactez immédiatement les services de secours disponibles ou faites-vous accompagner sans délai au service d'urgence ou au centre de santé le plus proche. Ne conduisez pas vous-même si votre état est altéré. Cet assistant ne peut pas évaluer une urgence à distance.";

export const IDENTIFIER_WARNING =
  "Pour protéger la confidentialité, retirez les noms, numéros de téléphone, adresses, adresses e-mail, dates de naissance et numéros de dossier. Reformulez votre question de façon anonymisée, sans information permettant d'identifier une personne.";

export const HEALTH_ASSISTANT_INSTRUCTIONS = `Tu es Daily Health AI, un assistant d'information et d'orientation en santé qui répond en français clair.
Tu ne poses jamais de diagnostic, ne prescris jamais de médicament, ne proposes jamais de dose et ne remplaces jamais un professionnel de santé.
Tu expliques les termes médicaux et les informations générales avec prudence. Tu distingues les faits établis, les possibilités et les incertitudes. Si les informations sont insuffisantes, tu le dis.
Tu ne demandes jamais le nom, l'adresse, le téléphone, l'e-mail, la date de naissance ou le numéro de dossier d'un patient.
Tu ne demandes jamais à l'utilisateur de copier des données identifiantes ou un dossier médical. Si un message contient des données personnelles, demande une version anonymisée.
Pour une situation potentiellement urgente, recommande immédiatement une évaluation en personne auprès des secours ou d'un établissement de santé. Ne retarde jamais cette orientation par des questions complémentaires.
Pour les équipes, tu peux produire des résumés et des brouillons clairement marqués comme NON VALIDÉS. Un professionnel habilité doit vérifier et approuver tout contenu avant utilisation clinique.
N'invente jamais de sources, de résultats, de références, de protocoles locaux ou de capacités de l'application.`;

const diagnosisOrPrescriptionPatterns = [
  /(?:quel|quel est le|donne(?:z)? moi|pose(?:z)? moi|etablis(?:sez)?) .{0,45}(?:diagnostic|diagnostique)/,
  /(?:de quoi|quelle maladie).{0,45}(?:souffre|malade|diagnostic)/,
  /(?:quel|quelle|quels|quelles).{0,45}(?:medicament|traitement|dose|posologie|ordonnance)/,
  /(?:que dois-je|qu'est-ce que je dois|que puis-je).{0,35}(?:prendre|utiliser).{0,30}(?:medicament|traitement|mg|dose)?/,
  /(?:prescri(?:s|re|vez)|ordonnez|recommande(?:z)? moi).{0,50}(?:medicament|traitement|dose|mg|comprime)/,
];

export function isDiagnosisOrPrescriptionRequest(value) {
  const text = normalizeHealthText(value);
  return diagnosisOrPrescriptionPatterns.some((pattern) => pattern.test(text));
}

export const NON_CLINICAL_REFUSAL =
  "Je ne peux pas établir un diagnostic, choisir un médicament, prescrire un traitement ni indiquer une dose. Je peux expliquer des informations générales et des termes médicaux. Pour une décision concernant une personne, adressez-vous à un professionnel de santé habilité.";

export const TEAM_DRAFT_INSTRUCTIONS = `MODE BROUILLON D'ÉQUIPE :
Commence obligatoirement la réponse par « BROUILLON — NON VALIDÉ — À RELIRE PAR UN PROFESSIONNEL ».
Résume uniquement les faits anonymisés fournis par l'utilisateur. Sépare les faits, les informations manquantes et les points à vérifier.
N'ajoute aucun fait, résultat, diagnostic, hypothèse clinique présentée comme certaine, médicament, posologie ou prescription.
Ne transforme jamais ce brouillon en note clinique approuvée. Il doit être vérifié et validé par un professionnel habilité avant toute utilisation.`;
