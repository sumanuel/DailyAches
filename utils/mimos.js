// "Enviar mimos": a WhatsApp chat with a funny, kind message already written.
// Nothing is sent by the app or the server: WhatsApp opens on the phone and the
// person presses send themselves. Pure helpers.

export const MIMO_PHONE_MESSAGE =
  "Para enviarle mimos escribe el número con el código de país, por ejemplo +58 412 123 4567.";

// wa.me needs the full international number, digits only. A local number would
// open "number not found", so it is refused: returns null unless the number
// starts with + or 00.
export const toWhatsAppNumber = (phone) => {
  const text = String(phone || "").trim();
  if (!text.startsWith("+") && !text.startsWith("00")) return null;
  const digits = text.replace(/\D/g, "").replace(/^00/, "");
  return digits.length >= 8 && digits.length <= 15 ? digits : null;
};

export const MIMOS_WITH_PAIN = [
  "{name}, me enteré de tu {pain}. Va un abrazo con garantía de alivio emocional. 🫶",
  "Parte médico: {name} reporta {pain}. Receta: mimos cada 8 horas. 💊",
  "{name}, tu {pain} ya quedó anotado. Falta anotarte una siesta. 😴",
  "Dile a ese {pain} que se vaya, que {name} tiene cosas que hacer. 😤",
];

export const MIMOS_WITHOUT_PAIN = [
  "{name}, hoy no hay achaques anotados. Sospechoso… igual va tu abrazo. 🫶",
  "Revisión preventiva para {name}: dosis de mimos aprobada. 💖",
  "{name}, solo paso a ver cómo va ese cuerpo. ✨",
];

// `random` picks the phrase (0 to 1); `painName` is optional.
export const buildMimoMessage = (name, painName, random = Math.random) => {
  const options = painName ? MIMOS_WITH_PAIN : MIMOS_WITHOUT_PAIN;
  const index = Math.min(options.length - 1, Math.floor(random() * options.length));
  return options[index]
    .replace("{name}", String(name || "").trim())
    .replace("{pain}", String(painName || "").trim().toLowerCase());
};

export const buildWhatsAppUrl = (phone, message) => {
  const number = toWhatsAppNumber(phone);
  return number ? `https://wa.me/${number}?text=${encodeURIComponent(message)}` : null;
};

// Only for people who allowed it and have a phone.
export const canSendMimos = (person) =>
  Boolean(person?.whatsappEnabled && String(person?.phone || "").trim());
