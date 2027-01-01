import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

function resolveKey(keyHex = process.env.AI_ENCRYPTION_KEY) {
  if (typeof keyHex !== "string" || !/^[a-f0-9]{64}$/i.test(keyHex)) {
    throw new Error("AI_ENCRYPTION_KEY doit contenir 64 caractères hexadécimaux.");
  }
  return Buffer.from(keyHex, "hex");
}

export function encryptAIMessage(plaintext, keyHex = process.env.AI_ENCRYPTION_KEY) {
  if (typeof plaintext !== "string") throw new TypeError("Le message doit être une chaîne.");
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", resolveKey(keyHex), iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  return {
    ciphertext: ciphertext.toString("base64"),
    iv: iv.toString("hex"),
    authTag: cipher.getAuthTag().toString("hex"),
  };
}

export function decryptAIMessage(payload, keyHex = process.env.AI_ENCRYPTION_KEY) {
  if (!payload || typeof payload.ciphertext !== "string" ||
      typeof payload.iv !== "string" || typeof payload.authTag !== "string") {
    throw new TypeError("Le message chiffré est invalide.");
  }
  const decipher = createDecipheriv("aes-256-gcm", resolveKey(keyHex), Buffer.from(payload.iv, "hex"));
  decipher.setAuthTag(Buffer.from(payload.authTag, "hex"));
  return Buffer.concat([
    decipher.update(Buffer.from(payload.ciphertext, "base64")),
    decipher.final(),
  ]).toString("utf8");
}
