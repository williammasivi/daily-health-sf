import client from "../client.js";

const recordTypes = new Set(["CONSULTATION", "EXAMEN", "LABORATOIRE", "ORDONNANCE", "HOSPITALISATION", "SUIVI", "AUTRE"]);

function validateRecord(body = {}) {
  const patientId = typeof body.patientId === "string" ? body.patientId.trim() : "";
  const recordType = typeof body.recordType === "string" ? body.recordType : "CONSULTATION";
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const content = typeof body.content === "string" ? body.content.trim() : "";
  const diagnosis = typeof body.diagnosis === "string" ? body.diagnosis.trim() : "";
  const treatment = typeof body.treatment === "string" ? body.treatment.trim() : "";
  const recordedAt = typeof body.recordedAt === "string" ? new Date(body.recordedAt) : new Date("");

  if (!patientId) return { error: "Sélectionnez un patient." };
  if (!recordTypes.has(recordType)) return { error: "Le type de dossier est invalide." };
  if (title.length < 2 || title.length > 160) return { error: "Le titre doit contenir entre 2 et 160 caractères." };
  if (content.length < 2 || content.length > 20000) return { error: "Le compte rendu doit contenir entre 2 et 20 000 caractères." };
  if (diagnosis.length > 2000 || treatment.length > 2000) return { error: "Le diagnostic ou le traitement dépasse la longueur autorisée." };
  if (Number.isNaN(recordedAt.getTime()) || recordedAt > new Date(Date.now() + 5 * 60_000)) return { error: "La date du dossier est invalide." };

  return { data: { patientId, recordType, title, content, diagnosis: diagnosis || null, treatment: treatment || null, recordedAt } };
}

async function patientBelongsToOwner(patientId, ownerId) {
  const patient = await client.patient.findFirst({
    where: { patientId, ownerId },
    select: { patientId: true },
  });
  return Boolean(patient);
}

const includePatient = { patient: { select: { patientId: true, fullName: true, dateOfBirth: true, sex: true } } };

export default class MedicalRecordController {
  static async list(req, res) {
    try {
      const where = { ownerId: req.auth.userId };
      if (req.query.patientId) where.patientId = String(req.query.patientId);
      const records = await client.medicalRecord.findMany({
        where,
        include: includePatient,
        orderBy: [{ recordedAt: "desc" }, { createdAt: "desc" }],
      });
      return res.status(200).json({ records });
    } catch (error) {
      console.error("Medical records list failed:", error);
      return res.status(503).json({ message: "Impossible de charger les dossiers médicaux pour le moment." });
    }
  }

  static async create(req, res) {
    const parsed = validateRecord(req.body);
    if (parsed.error) return res.status(400).json({ message: parsed.error });
    try {
      if (!(await patientBelongsToOwner(parsed.data.patientId, req.auth.userId))) {
        return res.status(404).json({ message: "Patient introuvable dans votre compte." });
      }
      const record = await client.medicalRecord.create({
        data: { ...parsed.data, ownerId: req.auth.userId },
        include: includePatient,
      });
      return res.status(201).json({ message: "Dossier médical enregistré.", record });
    } catch (error) {
      console.error("Medical record creation failed:", error);
      return res.status(503).json({ message: "L'enregistrement du dossier médical a échoué." });
    }
  }

  static async update(req, res) {
    const parsed = validateRecord(req.body);
    if (parsed.error) return res.status(400).json({ message: parsed.error });
    try {
      if (!(await patientBelongsToOwner(parsed.data.patientId, req.auth.userId))) {
        return res.status(404).json({ message: "Patient introuvable dans votre compte." });
      }
      const result = await client.medicalRecord.updateMany({
        where: { recordId: req.params.recordId, ownerId: req.auth.userId },
        data: parsed.data,
      });
      if (!result.count) return res.status(404).json({ message: "Dossier médical introuvable." });
      const record = await client.medicalRecord.findFirst({
        where: { recordId: req.params.recordId, ownerId: req.auth.userId },
        include: includePatient,
      });
      return res.status(200).json({ message: "Dossier médical modifié.", record });
    } catch (error) {
      console.error("Medical record update failed:", error);
      return res.status(503).json({ message: "La modification du dossier médical a échoué." });
    }
  }

  static async remove(req, res) {
    try {
      const result = await client.medicalRecord.deleteMany({
        where: { recordId: req.params.recordId, ownerId: req.auth.userId },
      });
      if (!result.count) return res.status(404).json({ message: "Dossier médical introuvable." });
      return res.status(204).send();
    } catch (error) {
      console.error("Medical record deletion failed:", error);
      return res.status(503).json({ message: "La suppression du dossier médical a échoué." });
    }
  }
}
