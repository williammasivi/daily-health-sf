import client from "../client.js";

const MAX_RESULTS = 8;

export default class SearchController {
  static async search(req, res) {
    const query = typeof req.query.q === "string" ? req.query.q.trim().slice(0, 100) : "";
    if (query.length < 2) return res.status(200).json({ results: [] });

    try {
      const contains = { contains: query, mode: "insensitive" };
      const ownerId = req.auth.userId;
      const [patients, appointments, records, facilities] = await Promise.all([
        client.patient.findMany({
          where: { ownerId, fullName: contains },
          select: { patientId: true, fullName: true },
          orderBy: { fullName: "asc" },
          take: MAX_RESULTS,
        }),
        client.appointment.findMany({
          where: { ownerId, OR: [{ title: contains }, { patient: { is: { fullName: contains } } }] },
          select: { appointmentId: true, title: true, startsAt: true, status: true },
          orderBy: { startsAt: "desc" },
          take: MAX_RESULTS,
        }),
        client.medicalRecord.findMany({
          where: { ownerId, OR: [{ title: contains }, { recordType: contains }] },
          select: { recordId: true, title: true, recordType: true, recordedAt: true },
          orderBy: { recordedAt: "desc" },
          take: MAX_RESULTS,
        }),
        client.healthFacility.findMany({
          where: { createdBy: ownerId, name: contains },
          select: { facilityId: true, name: true, city: true, verification: true },
          orderBy: { name: "asc" },
          take: MAX_RESULTS,
        }),
      ]);

      const results = [
        ...patients.map((item) => ({ id: item.patientId, type: "patient", title: item.fullName, subtitle: "Patient", href: "/patients" })),
        ...appointments.map((item) => ({ id: item.appointmentId, type: "appointment", title: item.title, subtitle: new Date(item.startsAt).toLocaleString("fr-FR"), href: "/appointments" })),
        ...records.map((item) => ({ id: item.recordId, type: "medical-record", title: item.title, subtitle: "Dossier médical · " + item.recordType, href: "/medical-records" })),
        ...facilities.map((item) => ({ id: item.facilityId, type: "facility", title: item.name, subtitle: item.city + " · " + item.verification, href: "/pharmacylocator" })),
      ].slice(0, 20);

      return res.status(200).json({ results });
    } catch (error) {
      console.error("Workspace search failed:", error);
      return res.status(503).json({ message: "La recherche est momentanément indisponible." });
    }
  }
}
