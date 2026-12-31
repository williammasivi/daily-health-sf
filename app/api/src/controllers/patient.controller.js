import client from "../client.js";

const allowedSex = new Set(["Femme", "Homme", "Autre", "Non précisé"]);

function cleanPatient(body = {}) {
  const fullName = typeof body.fullName === "string" ? body.fullName.trim() : "";
  const phone = typeof body.phone === "string" ? body.phone.trim() : "";
  const address = typeof body.address === "string" ? body.address.trim() : "";
  const sex = typeof body.sex === "string" ? body.sex.trim() : "";
  let dateOfBirth = null;

  if (typeof body.dateOfBirth === "string" && body.dateOfBirth.trim()) {
    dateOfBirth = new Date(body.dateOfBirth);
    if (Number.isNaN(dateOfBirth.getTime()) || dateOfBirth > new Date()) {
      return { error: "La date de naissance est invalide." };
    }
  }

  if (fullName.length < 2 || fullName.length > 120) {
    return { error: "Le nom complet doit contenir entre 2 et 120 caractères." };
  }
  if (phone.length > 30 || address.length > 180) {
    return { error: "Le téléphone ou l'adresse est trop long." };
  }
  if (sex && !allowedSex.has(sex)) {
    return { error: "Veuillez choisir une valeur valide pour le sexe." };
  }

  return {
    data: {
      fullName,
      dateOfBirth,
      sex: sex || null,
      phone: phone || null,
      address: address || null,
    },
  };
}

export default class PatientController {
  static async list(req, res) {
    try {
      const patients = await client.patient.findMany({
        where: { ownerId: req.auth.userId },
        orderBy: { createdAt: "desc" },
      });
      return res.status(200).json({ patients });
    } catch (error) {
      console.error("Patient list failed:", error);
      return res.status(503).json({ message: "Impossible de charger les patients pour le moment." });
    }
  }

  static async create(req, res) {
    const parsed = cleanPatient(req.body);
    if (parsed.error) return res.status(400).json({ message: parsed.error });

    try {
      const patient = await client.patient.create({
        data: { ...parsed.data, ownerId: req.auth.userId },
      });
      return res.status(201).json({ message: "Patient enregistré avec succès.", patient });
    } catch (error) {
      console.error("Patient creation failed:", error);
      return res.status(503).json({ message: "L'enregistrement a échoué. Réessayez." });
    }
  }

  static async update(req, res) {
    const parsed = cleanPatient(req.body);
    if (parsed.error) return res.status(400).json({ message: parsed.error });

    try {
      const result = await client.patient.updateMany({
        where: { patientId: req.params.patientId, ownerId: req.auth.userId },
        data: parsed.data,
      });
      if (!result.count) return res.status(404).json({ message: "Patient introuvable." });
      const patient = await client.patient.findFirst({
        where: { patientId: req.params.patientId, ownerId: req.auth.userId },
      });
      return res.status(200).json({ message: "Patient mis à jour.", patient });
    } catch (error) {
      console.error("Patient update failed:", error);
      return res.status(503).json({ message: "La modification a échoué. Réessayez." });
    }
  }

  static async remove(req, res) {
    try {
      const result = await client.patient.deleteMany({
        where: { patientId: req.params.patientId, ownerId: req.auth.userId },
      });
      if (!result.count) return res.status(404).json({ message: "Patient introuvable." });
      return res.status(204).send();
    } catch (error) {
      console.error("Patient deletion failed:", error);
      return res.status(503).json({ message: "La suppression a échoué. Réessayez." });
    }
  }
}
