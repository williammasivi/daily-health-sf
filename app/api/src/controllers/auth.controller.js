import userSchema from "../models/user.model.js";
import jwt from "jsonwebtoken";
import mainConfig from "../config/config.js";
import { authenticate } from "../models/user.model.js";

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
