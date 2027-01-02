import client from "../client.js";

const MAX_PER_SECTION = 12;
const modules = [
  { title: "Vue d’ensemble", subtitle: "Accueil et indicateurs de votre espace", href: "/" },
  { title: "Patients", subtitle: "Fiches et informations administratives des patients", href: "/patients" },
  { title: "Rendez-vous", subtitle: "Planning et consultations programmées", href: "/appointments" },
  { title: "Dossiers médicaux", subtitle: "Comptes rendus et informations cliniques", href: "/medical-records" },
  { title: "Établissements de santé", subtitle: "Hôpitaux, centres de santé et pharmacies", href: "/pharmacylocator" },
  { title: "Rappels médicaments", subtitle: "Horaires et rappels personnels", href: "/medicationreminder" },
  { title: "Daily Health AI", subtitle: "Assistant d’orientation santé", href: "/daily-health-ai" },
  { title: "Professionnels de santé", subtitle: "Annuaire des professionnels", href: "/consultation" },
  { title: "Paramètres", subtitle: "Compte et préférences", href: "/settings" },
  { title: "Contacts", subtitle: "Informations et contacts", href: "/contacts" },
];

export default class SearchController {
  static async search(req, res) {
    const query = typeof req.query.q === "string" ? req.query.q.trim().slice(0, 100) : "";
    if (query.length < 2) return res.status(200).json({ results: [], total: 0 });

    try {
      const contains = { contains: query, mode: "insensitive" };
      const ownerId = req.auth.userId;
      const [
        patients, appointments, records, facilities, doctors, reminders,
      ] = await Promise.all([
        client.patient.findMany({
          where: { ownerId, OR: [{ fullName: contains }, { phone: contains }, { address: contains }] },
          select: { patientId: true, fullName: true, phone: true },
          orderBy: { fullName: "asc" }, take: MAX_PER_SECTION,
        }),
        client.appointment.findMany({
          where: { ownerId, OR: [{ title: contains }, { notes: contains }, { patient: { is: { fullName: contains } } }] },
          select: { appointmentId: true, title: true, startsAt: true, status: true, patient: { select: { fullName: true } } },
          orderBy: { startsAt: "desc" }, take: MAX_PER_SECTION,
        }),
        client.medicalRecord.findMany({
          where: { ownerId, OR: [
            { title: contains }, { recordType: contains }, { content: contains },
            { diagnosis: contains }, { treatment: contains },
            { patient: { is: { fullName: contains } } },
          ] },
          select: { recordId: true, title: true, recordType: true, recordedAt: true, patient: { select: { fullName: true } } },
          orderBy: { recordedAt: "desc" }, take: MAX_PER_SECTION,
        }),
        client.healthFacility.findMany({
          where: { OR: [
            { verification: "VERIFIED", OR: [{ name: contains }, { city: contains }, { province: contains }, { address: contains }, { country: contains }] },
            { createdBy: ownerId, verification: { in: ["PENDING", "REJECTED"] }, OR: [{ name: contains }, { city: contains }, { address: contains }] },
          ] },
          select: { facilityId: true, name: true, city: true, type: true, verification: true },
          orderBy: { name: "asc" }, take: MAX_PER_SECTION,
        }),
        client.doctor.findMany({
          where: { OR: [{ doctorName: contains }, { doctorDescription: contains }] },
          select: { doctorId: true, doctorName: true, doctorDescription: true },
          orderBy: { doctorName: "asc" }, take: MAX_PER_SECTION,
        }),
        client.horaire.findMany({
          where: { ownerId, OR: [{ horaireTitle: contains }, { heures: contains }] },
          select: { horaireId: true, horaireTitle: true, heures: true },
          orderBy: { heures: "asc" }, take: MAX_PER_SECTION,
        }),
      ]);

      const moduleResults = modules
        .filter((item) => (item.title + " " + item.subtitle).toLocaleLowerCase("fr").includes(query.toLocaleLowerCase("fr")))
        .map((item) => ({ id: item.href, type: "module", title: item.title, subtitle: item.subtitle, href: item.href }));

      const results = [
        ...moduleResults,
        ...patients.map((item) => ({ id: item.patientId, type: "patient", title: item.fullName, subtitle: item.phone ? "Patient · " + item.phone : "Patient", href: "/patients" })),
        ...appointments.map((item) => ({ id: item.appointmentId, type: "appointment", title: item.title, subtitle: [item.patient?.fullName, new Date(item.startsAt).toLocaleString("fr-FR"), item.status].filter(Boolean).join(" · "), href: "/appointments" })),
        ...records.map((item) => ({ id: item.recordId, type: "medical-record", title: item.title, subtitle: ["Dossier médical", item.recordType, item.patient?.fullName].filter(Boolean).join(" · "), href: "/medical-records" })),
        ...facilities.map((item) => ({ id: item.facilityId, type: "facility", title: item.name, subtitle: [item.city, item.type, item.verification === "VERIFIED" ? "Vérifié" : "Votre proposition · en attente de validation"].filter(Boolean).join(" · "), href: "/pharmacylocator" })),
        ...doctors.map((item) => ({ id: item.doctorId, type: "doctor", title: item.doctorName, subtitle: item.doctorDescription || "Professionnel de santé", href: "/consultation" })),
        ...reminders.map((item) => ({ id: item.horaireId, type: "reminder", title: item.horaireTitle, subtitle: "Rappel médicament · " + item.heures, href: "/medicationreminder" })),
      ].slice(0, 50);

      return res.status(200).json({ results, total: results.length });
    } catch (error) {
      console.error("Workspace global search failed:", error);
      return res.status(503).json({ message: "La recherche est momentanément indisponible." });
    }
  }
}
