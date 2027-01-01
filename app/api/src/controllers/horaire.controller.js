import HoraireModel from "../models/horaire.model.js";
import { validateHoraire } from "../utils/validateHoraire.js";

export default class HoraireController {
  static async create(req, res) {
    const parsed = validateHoraire(req.body);
    if (parsed.error) return res.status(400).json({ message: parsed.error });
    try {
      const horaire = await HoraireModel.create({
        data: { ...parsed.data, ownerId: req.auth.userId },
      });
      return res.status(201).json({ message: "Rappel enregistré.", horaire });
    } catch (error) {
      console.error("Medication reminder creation failed:", error);
      return res.status(503).json({ message: "Impossible d'enregistrer ce rappel pour le moment." });
    }
  }

  static async list(req, res) {
    try {
      const horaires = await HoraireModel.findMany({
        where: { ownerId: req.auth.userId },
        orderBy: { heures: "asc" },
      });
      return res.status(200).json({ horaires });
    } catch (error) {
      console.error("Medication reminder list failed:", error);
      return res.status(503).json({ message: "Impossible de charger vos rappels pour le moment." });
    }
  }

  static async update(req, res) {
    const parsed = validateHoraire(req.body);
    if (parsed.error) return res.status(400).json({ message: parsed.error });
    try {
      const result = await HoraireModel.updateMany({
        where: { horaireId: req.params.id, ownerId: req.auth.userId },
        data: parsed.data,
      });
      if (!result.count) return res.status(404).json({ message: "Rappel introuvable." });
      const horaire = await HoraireModel.findFirst({
        where: { horaireId: req.params.id, ownerId: req.auth.userId },
      });
      return res.status(200).json({ message: "Rappel modifié.", horaire });
    } catch (error) {
      console.error("Medication reminder update failed:", error);
      return res.status(503).json({ message: "Impossible de modifier ce rappel pour le moment." });
    }
  }

  static async remove(req, res) {
    try {
      const result = await HoraireModel.deleteMany({
        where: { horaireId: req.params.id, ownerId: req.auth.userId },
      });
      if (!result.count) return res.status(404).json({ message: "Rappel introuvable." });
      return res.status(204).send();
    } catch (error) {
      console.error("Medication reminder deletion failed:", error);
      return res.status(503).json({ message: "Impossible de supprimer ce rappel pour le moment." });
    }
  }
}
