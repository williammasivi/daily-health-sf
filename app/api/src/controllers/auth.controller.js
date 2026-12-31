import userSchema from "../models/user.model.js";
import client from "../client.js";
import jwt from "jsonwebtoken";
import mainConfig from "../config/config.js";
import { authenticate, encryptPassword } from "../models/user.model.js";
import { randomBytes, randomInt, createHmac, createVerify } from "node:crypto";

let googleKeysCache = { keys: null, expiresAt: 0 };

async function verifyGoogleCredential(credential, expectedNonce) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) throw new Error("GOOGLE_CLIENT_ID_MISSING");
  if (typeof credential !== "string" || typeof expectedNonce !== "string" || !expectedNonce) {
    throw new Error("GOOGLE_CREDENTIAL_INVALID");
  }

  const parts = credential.split(".");
  if (parts.length !== 3) throw new Error("GOOGLE_TOKEN_INVALID");
  const decode = (value) => JSON.parse(Buffer.from(value, "base64url").toString("utf8"));
  const header = decode(parts[0]);
  const claims = decode(parts[1]);
  if (header.alg !== "RS256" || !header.kid) throw new Error("GOOGLE_TOKEN_INVALID");

  if (!googleKeysCache.keys || googleKeysCache.expiresAt <= Date.now()) {
    const response = await fetch("https://www.googleapis.com/oauth2/v3/certs");
    if (!response.ok) throw new Error("GOOGLE_KEYS_UNAVAILABLE");
    const body = await response.json();
    const cacheControl = response.headers.get("cache-control") || "";
    const maxAge = Number(cacheControl.match(/max-age=(\d+)/)?.[1] || 3600);
    googleKeysCache = { keys: body.keys || [], expiresAt: Date.now() + maxAge * 1000 };
  }

  const key = googleKeysCache.keys.find((item) => item.kid === header.kid && item.x5c?.[0]);
  if (!key) throw new Error("GOOGLE_SIGNING_KEY_NOT_FOUND");
  const certificate = `-----BEGIN CERTIFICATE-----
${key.x5c[0]}
-----END CERTIFICATE-----`;
  const verifier = createVerify("RSA-SHA256");
  verifier.update(`${parts[0]}.${parts[1]}`);
  verifier.end();
  if (!verifier.verify(certificate, Buffer.from(parts[2], "base64url"))) {
    throw new Error("GOOGLE_SIGNATURE_INVALID");
  }

  const now = Math.floor(Date.now() / 1000);
  const audience = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
  if (!["accounts.google.com", "https://accounts.google.com"].includes(claims.iss) ||
      !audience.includes(clientId) ||
      (claims.azp && claims.azp !== clientId) ||
      !claims.sub || !claims.email || claims.email_verified !== true ||
      !claims.exp || claims.exp <= now || !claims.iat || claims.iat > now + 60 ||
      claims.nonce !== expectedNonce) {
    throw new Error("GOOGLE_CLAIMS_INVALID");
  }
  return claims;
}

function createToken(userId) {
  if (!mainConfig.jwtSecret || mainConfig.jwtSecret.length < 32) {
    throw new Error("JWT_SECRET doit être configuré avec au moins 32 caractères.");
  }
  return jwt.sign({ userId }, mainConfig.jwtSecret, { expiresIn: mainConfig.tokenExpiresIn });
}

function publicUser(user) {
  return {
    userId: user.userId,
    userName: user.userName,
    userEmail: user.userEmail,
    role: user.role,
  };
}

export default class AuthController {
  static async signin(req, res) {
    const userEmail = String(req.body?.userEmail || "").trim().toLowerCase();
    const userPassword = req.body?.userPassword;

    if (!userEmail || typeof userPassword !== "string" || !userPassword) {
      return res.status(400).json({ message: "Saisissez votre adresse e-mail et votre mot de passe." });
    }

    try {
      const user = await userSchema.findUnique({ where: { userEmail } });
      if (!user || !(await authenticate(userPassword, user.userPassword))) {
        return res.status(401).json({ message: "Adresse e-mail ou mot de passe incorrect." });
      }

      const accessToken = createToken(user.userId);
      return res.status(200).json({
        message: "Connexion réussie.",
        data: { accessToken, ...publicUser(user) },
      });
    } catch (error) {
      if (error.message?.startsWith("JWT_SECRET")) {
        return res.status(503).json({ message: "Le service de connexion n'est pas encore configuré." });
      }
      return res.status(500).json({ message: "Impossible de vous connecter pour le moment." });
    }
  }


  static async signinWithGoogle(req, res) {
    try {
      const claims = await verifyGoogleCredential(req.body?.credential, req.body?.nonce);
      const userEmail = String(claims.email).trim().toLowerCase();
      let user = await userSchema.findUnique({ where: { userEmail } });

      if (!user) {
        const randomPassword = randomBytes(48).toString("base64url");
        const userPassword = await encryptPassword(randomPassword);
        user = await userSchema.create({
          data: {
            userName: String(claims.name || claims.given_name || userEmail.split("@")[0]).slice(0, 80),
            userEmail,
            userPassword,
            userAvatarURL: typeof claims.picture === "string" ? claims.picture : null,
          },
        });
      } else if (!user.userAvatarURL && typeof claims.picture === "string") {
        user = await userSchema.update({
          where: { userId: user.userId },
          data: { userAvatarURL: claims.picture },
        });
      }

      const accessToken = createToken(user.userId);
      return res.status(200).json({
        message: "Connexion Google réussie.",
        data: { accessToken, ...publicUser(user) },
      });
    } catch (error) {
      if (error.message === "GOOGLE_CLIENT_ID_MISSING") {
        return res.status(503).json({ message: "La connexion Google n'est pas encore configurée." });
      }
      if (error.message?.startsWith("JWT_SECRET")) {
        return res.status(503).json({ message: "Le service de connexion n'est pas encore configuré." });
      }
      if (error.message?.startsWith("GOOGLE_") && error.message !== "GOOGLE_KEYS_UNAVAILABLE") {
        return res.status(401).json({ message: "La vérification du compte Google a échoué. Réessayez." });
      }
      return res.status(503).json({ message: "Le service Google est momentanément indisponible." });
    }
  }


  static async requestEmailCode(req, res) {
    const userEmail = String(req.body?.userEmail || "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(userEmail) || userEmail.length > 254) {
      return res.status(400).json({ message: "Saisissez une adresse e-mail valide." });
    }
    if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM || !mainConfig.jwtSecret || mainConfig.jwtSecret.length < 32) {
      return res.status(503).json({ message: "La connexion par e-mail n'est pas encore configurée." });
    }
    try {
      const previous = await client.emailLoginCode.findUnique({ where: { userEmail } });
      if (previous && Date.now() - previous.createdAt.getTime() < 60_000) {
        return res.status(429).json({ message: "Attendez une minute avant de demander un nouveau code." });
      }
      const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
      const codeHash = createHmac("sha256", mainConfig.jwtSecret).update(userEmail + ":" + code).digest("hex");
      await client.emailLoginCode.upsert({
        where: { userEmail },
        create: { userEmail, codeHash, expiresAt: new Date(Date.now() + 10 * 60_000), attempts: 0 },
        update: { codeHash, expiresAt: new Date(Date.now() + 10 * 60_000), attempts: 0, createdAt: new Date() },
      });
      const sent = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: process.env.EMAIL_FROM,
          to: [userEmail],
          subject: "Votre code de connexion Daily Health",
          html: `<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;color:#17324d"><h2>Connexion à Daily Health</h2><p>Voici votre code de vérification :</p><p style="font-size:32px;font-weight:700;letter-spacing:8px">${code}</p><p>Ce code expire dans 10 minutes. Ne le partagez avec personne.</p><p>Si vous n'avez pas demandé ce code, ignorez cet e-mail.</p></div>`,
        }),
      });
      if (!sent.ok) {
        await client.emailLoginCode.delete({ where: { userEmail } }).catch(() => {});
        return res.status(503).json({ message: "L'envoi du code a échoué. Réessayez plus tard." });
      }
      return res.status(202).json({ message: "Si cette adresse peut recevoir nos messages, un code vient d'être envoyé." });
    } catch {
      return res.status(503).json({ message: "Impossible d'envoyer le code pour le moment." });
    }
  }

  static async verifyEmailCode(req, res) {
    const userEmail = String(req.body?.userEmail || "").trim().toLowerCase();
    const code = String(req.body?.code || "").trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(userEmail) || !/^\d{6}$/.test(code)) {
      return res.status(400).json({ message: "Adresse e-mail ou code invalide." });
    }
    try {
      const record = await client.emailLoginCode.findUnique({ where: { userEmail } });
      if (!record || record.expiresAt <= new Date() || record.attempts >= 5) {
        return res.status(401).json({ message: "Code invalide ou expiré. Demandez un nouveau code." });
      }
      const expected = createHmac("sha256", mainConfig.jwtSecret || "").update(userEmail + ":" + code).digest("hex");
      const actual = Buffer.from(record.codeHash, "hex");
      const wanted = Buffer.from(expected, "hex");
      const { timingSafeEqual } = await import("node:crypto");
      if (actual.length !== wanted.length || !timingSafeEqual(actual, wanted)) {
        await client.emailLoginCode.update({ where: { userEmail }, data: { attempts: { increment: 1 } } });
        return res.status(401).json({ message: "Code incorrect. Vérifiez le code reçu." });
      }
      let user = await userSchema.findUnique({ where: { userEmail } });
      if (!user) {
        const randomPassword = randomBytes(48).toString("base64url");
        user = await userSchema.create({
          data: {
            userName: userEmail.split("@")[0].slice(0, 80) || "Utilisateur",
            userEmail,
            userPassword: await encryptPassword(randomPassword),
          },
        });
      }
      await client.emailLoginCode.delete({ where: { userEmail } });
      const accessToken = createToken(user.userId);
      return res.status(200).json({ message: "Connexion réussie.", data: { accessToken, ...publicUser(user) } });
    } catch {
      return res.status(503).json({ message: "La vérification est momentanément indisponible." });
    }
  }

  static async resetPasswordWithEmailCode(req, res) {
    const userEmail = String(req.body?.userEmail || "").trim().toLowerCase();
    const code = String(req.body?.code || "").trim();
    const newPassword = req.body?.newPassword;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(userEmail) || !/^\d{6}$/.test(code)) return res.status(400).json({ message: "Adresse e-mail ou code invalide." });
    if (typeof newPassword !== "string" || newPassword.length < 8 || newPassword.length > 72) return res.status(400).json({ message: "Le nouveau mot de passe doit contenir entre 8 et 72 caractères." });
    try {
      const user = await userSchema.findUnique({ where: { userEmail } });
      if (!user) return res.status(400).json({ message: "Compte introuvable pour cette adresse e-mail." });
      const record = await client.emailLoginCode.findUnique({ where: { userEmail } });
      if (!record || record.expiresAt <= new Date() || record.attempts >= 5) return res.status(401).json({ message: "Code invalide ou expiré. Demandez un nouveau code." });
      const expected = createHmac("sha256", mainConfig.jwtSecret || "").update(userEmail + ":" + code).digest("hex");
      const actual = Buffer.from(record.codeHash, "hex");
      const wanted = Buffer.from(expected, "hex");
      const { timingSafeEqual } = await import("node:crypto");
      if (actual.length !== wanted.length || !timingSafeEqual(actual, wanted)) {
        await client.emailLoginCode.update({ where: { userEmail }, data: { attempts: { increment: 1 } } });
        return res.status(401).json({ message: "Code incorrect. Vérifiez le code reçu." });
      }
      const hashedPassword = await encryptPassword(newPassword);
      await userSchema.update({ where: { userEmail }, data: { userPassword: hashedPassword } });
      await client.emailLoginCode.delete({ where: { userEmail } });
      return res.status(200).json({ message: "Mot de passe réinitialisé. Vous pouvez maintenant vous connecter." });
    } catch { return res.status(503).json({ message: "La réinitialisation est momentanément indisponible." }); }
  }
  static signout(_, res) {
    res.clearCookie("accesstoken");
    return res.status(200).json({ message: "Déconnexion réussie." });
  }

  static async validateToken(req, res) {
    const token = req.headers.authorization?.startsWith("Bearer ")
      ? req.headers.authorization.slice(7)
      : null;

    if (!token || !mainConfig.jwtSecret) {
      return res.status(401).json({ valid: false, message: "Session absente ou expirée." });
    }

    try {
      const decoded = jwt.verify(token, mainConfig.jwtSecret);
      const user = await userSchema.findUnique({ where: { userId: decoded.userId } });
      if (!user) return res.status(401).json({ valid: false, message: "Compte introuvable." });
      return res.status(200).json({ valid: true, user: publicUser(user) });
    } catch {
      return res.status(401).json({ valid: false, message: "Session expirée. Veuillez vous reconnecter." });
    }
  }

  static requireSignin(req, res, next) {
    const token = req.headers.authorization?.startsWith("Bearer ")
      ? req.headers.authorization.slice(7)
      : null;

    if (!token || !mainConfig.jwtSecret) {
      return res.status(401).json({ message: "Connectez-vous pour continuer." });
    }

    try {
      req.auth = jwt.verify(token, mainConfig.jwtSecret);
      return next();
    } catch {
      return res.status(401).json({ message: "Votre session a expiré. Reconnectez-vous." });
    }
  }

  static async hasAuthorization(req, res, next) {
    const requestedUserId = req.params.userId;
    if (!requestedUserId || requestedUserId !== req.auth?.userId) {
      return res.status(403).json({ message: "Vous n'êtes pas autorisé à accéder à ce compte." });
    }
    return next();
  }

  static async requireAdmin(req, res, next) {
    try {
      const user = await userSchema.findUnique({ where: { userId: req.auth?.userId } });
      if (!user || user.role !== "ADMIN") {
        return res.status(403).json({ message: "Accès réservé à l'administration." });
      }
      return next();
    } catch {
      return res.status(500).json({ message: "Vérification des autorisations impossible." });
    }
  }
}
