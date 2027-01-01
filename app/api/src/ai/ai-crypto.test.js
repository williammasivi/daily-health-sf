import test from "node:test";
import assert from "node:assert/strict";
import { decryptAIMessage, encryptAIMessage } from "./ai-crypto.js";

const TEST_KEY = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

test("chiffre et déchiffre un message fictif", () => {
  const original = "Question fictive sans donnée personnelle.";
  const encrypted = encryptAIMessage(original, TEST_KEY);
  assert.notEqual(encrypted.ciphertext, original);
  assert.equal(decryptAIMessage(encrypted, TEST_KEY), original);
});

test("utilise un IV aléatoire pour deux messages identiques", () => {
  const first = encryptAIMessage("Même texte fictif", TEST_KEY);
  const second = encryptAIMessage("Même texte fictif", TEST_KEY);
  assert.notEqual(first.iv, second.iv);
  assert.notEqual(first.ciphertext, second.ciphertext);
});

test("refuse une clé absente ou mal formée", () => {
  assert.throws(() => encryptAIMessage("test", "not-a-key"), /AI_ENCRYPTION_KEY/);
});

test("détecte une altération du contenu chiffré", () => {
  const encrypted = encryptAIMessage("Texte fictif", TEST_KEY);
  const tampered = { ...encrypted, ciphertext: Buffer.from("autre texte").toString("base64") };
  assert.throws(() => decryptAIMessage(tampered, TEST_KEY));
});
