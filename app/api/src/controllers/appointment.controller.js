import client from "../client.js";

const allowedStatuses = new Set(["PLANIFIE", "CONFIRME", "ANNULE", "TERMINE"]);

function parseAppointment(body = {}) {
  const patientId = typeof body.patientId === "string" ? body.patientId.trim() : "";
  const reason = typeof body.reason === "string" ? body.reason.trim() : "";
  const scheduledAt = typeof body.scheduledAt === "string" ? new Date(body.scheduledAt) : new Date("invalid");

  if (!patientId) return { error: "Sélectionnez un patient." };
  if (Number.isNaN(scheduledAt.getTime())) return { error: "Choisissez une date et une heure valides." };
  if (scheduledAt.getTime() < Date.now() - 60_000) return { error: "La date du rendez-vous doit être dans le futur." };
  if (reason.length > 160) return { error: "Le motif ne peut pas dépasser 160 caractères." };

  return { data: { patientId, scheduledAt, reason: reason || null } };
}

export default class AppointmentController {
  static async list(req, res) {
    try {
      const appointments = await client.appointment.findMany({
        where: { ownerId: req.auth.userId },
        include: { patient: { select: { patientId: true, fullName: true, phone: true } } },
        orderBy: { scheduledAt: "asc" },
      });
      return res.status(200).json({ appointments });
    } catch (error) {
      console.error("Appointment list failed:", error);
      return res.status(503).json({ message: "Impossible de charger les rendez-vous pour le moment." });
    }
  }

  static async create(req, res) {
    const parsed = parseAppointment(req.body);
    if (parsed.error) return res.status(400).json({ message: parsed.error });

    try {
      const patient = await client.patient.findFirst({
        where: { patientId: parsed.data.patientId, ownerId: req.auth.userId },
        select: { patientId: true },
      });
      if (!patient) return res.status(404).json({ message: "Patient introuvable dans votre liste." });

      const appointment = await client.appointment.create({
        data: { ...parsed.data, ownerId: req.auth.userId },
        include: { patient: { select: { patientId: true, fullName: true, phone: true } } },
      });
      return res.status(201).json({ message: "Rendez-vous enregistré.", appointment });
    } catch (error) {
      console.error("Appointment creation failed:", error);
      return res.status(503).json({ message: "L'enregistrement du rendez-vous a échoué. Réessayez." });
    }
  }

  static async updateStatus(req, res) {
    const status = typeof req.body?.status === "string" ? req.body.status : "";
    if (!allowedStatuses.has(status)) {
      return res.status(400).json({ message: "Choisissez un statut valide." });
    }
    try {
      const result = await client.appointment.updateMany({
        where: { appointmentId: req.params.appointmentId, ownerId: req.auth.userId },
        data: { status },
      });
      if (!result.count) return res.status(404).json({ message: "Rendez-vous introuvable." });
      const appointment = await client.appointment.findFirst({
        where: { appointmentId: req.params.appointmentId, ownerId: req.auth.userId },
        include: { patient: { select: { patientId: true, fullName: true, phone: true } } },
      });
      return res.status(200).json({ message: "Statut du rendez-vous mis à jour.", appointment });
    } catch (error) {
      console.error("Appointment status update failed:", error);
      return res.status(503).json({ message: "La mise à jour a échoué. Réessayez." });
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
      return res.status(503).json({ message: "La suppression a échoué. Réessayez." });
    }
  }
}
