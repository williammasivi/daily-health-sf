export function validateHoraire(body = {}) {
  const horaireTitle = typeof body.horaireTitle === "string" ? body.horaireTitle.trim() : "";
  const heures = typeof body.heures === "string" ? body.heures.trim() : "";

  if (horaireTitle.length < 2 || horaireTitle.length > 120) {
    return { error: "Le nom du médicament doit contenir entre 2 et 120 caractères." };
  }
  if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(heures)) {
    return { error: "Saisissez une heure valide au format HH:MM." };
  }
  return { data: { horaireTitle, heures } };
}
