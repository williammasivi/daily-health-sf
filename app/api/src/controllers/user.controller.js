import userSchema from "../models/user.model.js";
import { encryptPassword } from "../models/user.model.js";
import mainConfig from "../config/config.js";
import jwt from "jsonwebtoken";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function publicUser(user) {
  return {
    userId: user.userId,
    userName: user.userName,
    userEmail: user.userEmail,
    role: user.role,
    created: user.created,
  };
}

export default class UserController {
  static async create(req, res) {
    const userName = String(req.body?.userName || "").trim();
    const userEmail = String(req.body?.userEmail || "").trim().toLowerCase();
    const userPassword = req.body?.userPassword;

    if (userName.length < 2 || userName.length > 80) {
      return res.status(400).json({ message: "Votre nom doit contenir entre 2 et 80 caractères." });
    }
    if (!emailPattern.test(userEmail) || userEmail.length > 254) {
      return res.status(400).json({ message: "Saisissez une adresse e-mail valide." });
    }
    if (typeof userPassword !== "string" || userPassword.length < 8 || userPassword.length > 72) {
      return res.status(400).json({ message: "Choisissez un mot de passe d'au moins 8 caractères." });
    }
    if (!mainConfig.jwtSecret || mainConfig.jwtSecret.length < 32) {
      return res.status(503).json({ message: "La création de compte n'est pas encore configurée." });
    }

    try {
      const existingUser = await userSchema.findUnique({ where: { userEmail } });
      if (existingUser) {
        return res.status(409).json({ message: "Un compte existe déjà avec cette adresse e-mail." });
      }

      const hashedPassword = await encryptPassword(userPassword);
      const user = await userSchema.create({
        data: { userName, userEmail, userPassword: hashedPassword },
      });
      const accessToken = jwt.sign(
        { userId: user.userId },
        mainConfig.jwtSecret,
        { expiresIn: mainConfig.tokenExpiresIn }
      );

      return res.status(201).json({
        message: "Votre compte Daily Health a été créé.",
        data: { accessToken, ...publicUser(user) },
      });
    } catch (error) {
      if (error.code === "P2002") {
        return res.status(409).json({ message: "Un compte existe déjà avec cette adresse e-mail." });
      }
      return res.status(500).json({ message: "La création du compte a échoué. Réessayez." });
    }
  }

  static async list(_, res) {
    try {
      const users = await userSchema.findMany({
        select: { userId: true, userName: true, userEmail: true, created: true, role: true },
      });
      return res.status(200).json({ users });
    } catch {
      return res.status(500).json({ message: "Impossible de récupérer les comptes." });
    }
  }

  static async read(req, res) {
    try {
      const user = await userSchema.findUnique({ where: { userId: req.params.userId } });
      if (!user) return res.status(404).json({ message: "Compte introuvable." });
      return res.status(200).json({ user: publicUser(user) });
    } catch {
      return res.status(500).json({ message: "Impossible de récupérer ce compte." });
    }
  }

  static async update(req, res) {
    let profile;
    try {
      profile = await userSchema.findUnique({ where: { userId: req.params.userId } });
      if (!profile) return res.status(404).json({ message: "Compte introuvable." });
    } catch {
      return res.status(500).json({ message: "Impossible de récupérer ce compte." });
    }
    const data = {};
    if (typeof req.body?.userName === "string") {
      const name = req.body.userName.trim();
      if (name.length < 2 || name.length > 80) {
        return res.status(400).json({ message: "Nom invalide." });
      }
      data.userName = name;
    }
    if (typeof req.body?.userEmail === "string") {
      const email = req.body.userEmail.trim().toLowerCase();
      if (!emailPattern.test(email)) return res.status(400).json({ message: "Adresse e-mail invalide." });
      data.userEmail = email;
    }
    if (typeof req.body?.userPassword === "string" && req.body.userPassword.length) {
      if (req.body.userPassword.length < 8 || req.body.userPassword.length > 72) {
        return res.status(400).json({ message: "Le mot de passe doit contenir au moins 8 caractères." });
      }
      data.userPassword = await encryptPassword(req.body.userPassword);
    }
    if (!Object.keys(data).length) return res.status(400).json({ message: "Aucune modification fournie." });

    try {
      const updated = await userSchema.update({ where: { userId: profile.userId }, data });
      return res.status(200).json({ user: publicUser(updated) });
    } catch (error) {
      if (error.code === "P2002") return res.status(409).json({ message: "Cette adresse e-mail est déjà utilisée." });
      return res.status(500).json({ message: "La mise à jour a échoué." });
    }
  }

  static async remove(req, res) {
    try {
      const profile = await userSchema.findUnique({ where: { userId: req.params.userId } });
      if (!profile) return res.status(404).json({ message: "Compte introuvable." });
      await userSchema.delete({ where: { userId: profile.userId } });
      return res.status(204).send();
    } catch {
      return res.status(500).json({ message: "La suppression du compte a échoué." });
    }
  }
}
