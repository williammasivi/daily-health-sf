import test from "node:test";
import assert from "node:assert/strict";
import {
  inspectHealthMessage,
  validateChatText,
  normalizeHealthText,
  URGENT_RESPONSE,
  IDENTIFIER_WARNING,
  HEALTH_ASSISTANT_INSTRUCTIONS,\n  isDiagnosisOrPrescriptionRequest,\n  NON_CLINICAL_REFUSAL,
} from "./ai-safety.js";

test("normalise les accents et la casse en français", () => {
  assert.equal(normalizeHealthText("ÉTOUFFEMENT"), "etouffement");
});

test("détecte plusieurs familles de signes d'urgence", () => {
  for (const message of [
    "J'ai une forte douleur dans la poitrine",
    "Je n'arrive pas à respirer",
    "La personne est inconsciente",
    "Il y a un saignement abondant",
    "Son visage est paralysé et elle ne parle plus",
    "La personne fait une convulsion",
    "J'ai une réaction allergique grave avec la gorge qui gonfle",
  ]) {
    assert.equal(inspectHealthMessage(message).urgent, true, message);
  }
});

test("ne déclenche pas automatiquement une urgence pour une question générale", () => {
  assert.equal(inspectHealthMessage("Que signifie le mot hypertension ?").urgent, false);
});

test("repère les identifiants synthétiques sans conserver leur contenu", () => {
  const result = inspectHealthMessage("Contact fictif test@example.invalid ou +243 000 000 000");
  assert.equal(result.hasPotentialIdentifiers, true);
  assert.ok(result.identifiers.includes("email"));
  assert.ok(result.identifiers.includes("phone"));
  assert.equal(JSON.stringify(result).includes("test@example.invalid"), false);
});

test("repère une adresse explicitement fournie", () => {
  const result = inspectHealthMessage("Adresse du patient : 123 rue Fictive");
  assert.ok(result.identifiers.includes("explicit_address"));
});

test("valide la longueur et le contenu du message", () => {
  assert.deepEqual(validateChatText("  Bonjour  "), { valid: true, text: "Bonjour" });
  assert.equal(validateChatText("   ").reason, "empty");
  assert.equal(validateChatText("x".repeat(4001)).reason, "too_long");
  assert.equal(validateChatText(null).reason, "invalid_type");
});

test("les garde-fous interdisent diagnostic et prescription", () => {
  assert.match(HEALTH_ASSISTANT_INSTRUCTIONS, /ne poses jamais de diagnostic/i);
  assert.match(HEALTH_ASSISTANT_INSTRUCTIONS, /ne prescris jamais/i);
  assert.match(HEALTH_ASSISTANT_INSTRUCTIONS, /NON VALIDÉS/);
  assert.ok(URGENT_RESPONSE.length > 80);
  assert.ok(IDENTIFIER_WARNING.includes("anonymisée"));
});

test("refuse les demandes directes de diagnostic et de prescription", () => {
  assert.equal(isDiagnosisOrPrescriptionRequest("Quel diagnostic ai-je ?"), true);
  assert.equal(isDiagnosisOrPrescriptionRequest("Quel médicament dois-je prendre ?"), true);
  assert.equal(isDiagnosisOrPrescriptionRequest("Quelle dose en mg dois-je prendre ?"), true);
  assert.equal(isDiagnosisOrPrescriptionRequest("Que signifie le terme hypertension ?"), false);
  assert.match(NON_CLINICAL_REFUSAL, /ne peux pas établir un diagnostic/i);
});
