import client from "../client.js";

const allowedStatuses = new Set(["PLANIFIE", "CONFIRME", "TERMINE", "ANNULE"]);

function validateAppointment(body = {}) {
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const startsAt = typeof body.startsAt === "string" ? new Date(body.startsAt) : new Date("");
  const durationMinutes = Number(body.durationMinutes ?? 30);
  const status = typeof body.status === "string" ? body.status : "PLANIFIE";
  const notes = typeof body.notes === "string" ? body.notes.trim() : "";
  const patientId = typeof body.patientId === "string" && body.patientId.trim() ? body.patientId.trim() : null;

  if (title.length < 2 || title.length > 140) return { error: "Le motif doit contenir entre 2 et 140 caractères." };
  if (Number.isNaN(startsAt.getTime())) return { error: "La date et l'heure du rendez-vous sont invalides." };
  if (!Number.isInteger(durationMinutes) || durationMinutes < 5 || durationMinutes > 480) return { error: "La durée doit être comprise entre 5 et 480 minutes." };
  if (!allowedStatuses.has(status)) return { error: "Le statut du rendez-vous est invalide." };
  if (notes.length > 1000) return { error: "Les notes ne peuvent pas dépasser 1000 caractères." };
  return { data: { title, startsAt, durationMinutes, status, notes: notes || null, patientId } };
}

async function ensurePatientBelongsToUser(patientId, ownerId) {
  if (!patientId) return true;
  const patient = await client.patient.findFirst({ where: { patientId, ownerId }, select: { patientId: true } });
  return Boolean(patient);
}

export default class AppointmentController {
  static async list(req, res) {
    try {
      const where = { ownerId: req.auth.userId };
      if (req.query.from || req.query.to) {
        where.startsAt = {};
        if (req.query.from) {
          const from = new Date(req.query.from);
          if (Number.isNaN(from.getTime())) return res.status(400).json({ message: "Date de début invalide." });
          where.startsAt.gte = from;
        }
        if (req.query.to) {
          const to = new Date(req.query.to);
          if (Number.isNaN(to.getTime())) return res.status(400).json({ message: "Date de fin invalide." });
          where.startsAt.lt = to;
        }
      }
      const appointments = await client.appointment.findMany({
        where,
        include: { patient: { select: { patientId: true, fullName: true, phone: true } } },
        orderBy: { startsAt: "asc" },
      });
      return res.status(200).json({ appointments });
    } catch (error) {
      console.error("Appointment list failed:", error);
      return res.status(503).json({ message: "Impossible de charger les rendez-vous pour le moment." });
    }
  }

  static async create(req, res) {
    const parsed = validateAppointment(req.body);
    if (parsed.error) return res.status(400).json({ message: parsed.error });
    try {
      if (!(await ensurePatientBelongsToUser(parsed.data.patientId, req.auth.userId))) {
        return res.status(400).json({ message: "Le patient sélectionné n'appartient pas à votre compte." });
      }
      const appointment = await client.appointment.create({
        data: { ...parsed.data, ownerId: req.auth.userId },
        include: { patient: { select: { patientId: true, fullName: true, phone: true } } },
      });
      await client.notification.create({ data: { ownerId: req.auth.userId, title: "Rendez-vous enregistré", body: appointment.title + " · " + new Date(appointment.startsAt).toLocaleString("fr-FR"), type: "appointment", href: "/appointments" } }).catch((error) => console.error("Appointment notification creation failed:", error));
      return res.status(201).json({ message: "Rendez-vous enregistré.", appointment });
    } catch (error) {
      console.error("Appointment creation failed:", error);
      return res.status(503).json({ message: "L'enregistrement du rendez-vous a échoué." });
    }
  }

  static async update(req, res) {
    const parsed = validateAppointment(req.body);
    if (parsed.error) return res.status(400).json({ message: parsed.error });
    try {
      if (!(await ensurePatientBelongsToUser(parsed.data.patientId, req.auth.userId))) {
        return res.status(400).json({ message: "Le patient sélectionné n'appartient pas à votre compte." });
      }
      const result = await client.appointment.updateMany({
        where: { appointmentId: req.params.appointmentId, ownerId: req.auth.userId },
        data: parsed.data,
      });
      if (!result.count) return res.status(404).json({ message: "Rendez-vous introuvable." });
      const appointment = await client.appointment.findFirst({
        where: { appointmentId: req.params.appointmentId, ownerId: req.auth.userId },
        include: { patient: { select: { patientId: true, fullName: true, phone: true } } },
      });
      return res.status(200).json({ message: "Rendez-vous modifié.", appointment });
    } catch (error) {
      console.error("Appointment update failed:", error);
      return res.status(503).json({ message: "La modification du rendez-vous a échoué." });
    }
  }

  static async remove(req, res) {
    try {
      const result = await client.appointment.deleteMany({
        where: { appointmentId: req.params.appointmentId, ownerId: req.auth.userId },
      });
      if (!result.count) return res.status(404).json({ message: "Rendez-vous introuvable." });
      return res.status(204).send();
    } catch (error) {
      console.error("Appointment deletion failed:", error);
      return res.status(503).json({ message: "La suppression du rendez-vous a échoué." });
    }
  }
}
