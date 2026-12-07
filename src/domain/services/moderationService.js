const BLOCKED_TERMS = [
  "gore",
  "pornografia",
  "desnudo",
  "extremismo",
  "idiota",
  "estupido",
  "pendejo",
  "mierda",
];

function normalizeForCheck(rawText) {
  return String(rawText || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export const moderationService = {
  sanitizePlainText(rawText) {
    return String(rawText || "")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
      .trim();
  },

  validateText(rawText) {
    const raw = String(rawText || "").trim();
    if (!raw) {
      return { allowed: false, reason: "El texto no puede estar vacío." };
    }
    const normalized = normalizeForCheck(raw);
    const hit = BLOCKED_TERMS.find((word) => normalized.includes(word));
    if (hit) {
      return {
        allowed: false,
        reason: "Contenido bloqueado por moderación automática (lenguaje o tema inapropiado).",
      };
    }
    if (/https?:\/\//i.test(raw)) {
      return {
        allowed: false,
        reason: "Por seguridad, no se permiten enlaces externos en publicaciones o comentarios.",
      };
    }
    return { allowed: true, cleanText: this.sanitizePlainText(raw) };
  },

  async moderateImageWithCloudAI(_imageDataUrl) {
    return { safe: true, provider: "local-precheck" };
  },
};
