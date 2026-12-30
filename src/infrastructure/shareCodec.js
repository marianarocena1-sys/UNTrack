/**
 * Capa de Infraestructura — Serialización, Enlaces de Sincronización y Mensajes Compartibles
 * Compatible tanto con navegadores modernos como con Node.js (pruebas unitarias).
 */

import { COURSE_STATUS } from "../domain/courseRules.js";
import { calculateCareerSummary, getCoursesByStatus, getRecommendedNextCourses } from "../domain/analytics.js";
import { SCHEMA_VERSION, sanitizeState } from "../domain/stateSchema.js";

function toBase64Url(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(b64url) {
  let b64 = String(b64url).replace(/-/g, "+").replace(/_/g, "/");
  while (b64.length % 4) b64 += "=";
  const binary = atob(b64);
  const bytes = Uint8Array.from(binary, (ch) => ch.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function encodeProgressToHash(state) {
  const compact = {
    v: SCHEMA_VERSION,
    c: state.curriculumId,
    s: state.statuses,
    d: state.details,
    p: state.profile
  };
  return toBase64Url(JSON.stringify(compact));
}

export function decodeProgressFromHash(hashStr, curriculum, currentSettings = {}) {
  const match = String(hashStr || "").match(/#u=([A-Za-z0-9\-_]+)/);
  if (!match) return null;
  try {
    const parsed = JSON.parse(fromBase64Url(match[1]));
    return sanitizeState({
      curriculumId: parsed.c || parsed.curriculumId || curriculum.id,
      statuses: parsed.s || parsed.statuses || {},
      details: parsed.d || parsed.details || {},
      profile: parsed.p || parsed.profile || {},
      settings: currentSettings,
      dismissedWelcome: true,
      onboardingComplete: true
    }, curriculum);
  } catch {
    return null;
  }
}

export function createBackupEnvelope(state, curriculum) {
  return {
    app: "UNTrack",
    version: SCHEMA_VERSION,
    curriculumId: curriculum.id,
    exportedAt: new Date().toISOString(),
    data: state
  };
}

export function parseBackupEnvelope(jsonText, curriculum) {
  const parsed = JSON.parse(String(jsonText || "{}"));
  const raw = parsed && typeof parsed === "object" && parsed.data ? parsed.data : parsed;
  return sanitizeState(raw, curriculum);
}

export function formatWhatsAppSummary(curriculum, state) {
  const options = { allowRegularizedPrereqs: state.settings.allowRegularizedPrereqs };
  const summary = calculateCareerSummary(curriculum, state.statuses, state.details, options);
  const inProg = getCoursesByStatus(curriculum.courses, state.statuses, COURSE_STATUS.IN_PROGRESS);
  const next = getRecommendedNextCourses(curriculum.courses, state.statuses, options, 3)
    .map((c) => `${c.id} ${c.name}`)
    .join(", ");

  return [
    `🎓 *Mi avance en ${curriculum.degreeShort} (${curriculum.institution}) — UNTrack*`,
    `✅ Aprobadas: ${summary.approved}/${summary.total} (${summary.percentage}%)`,
    `⏱️ En curso: ${inProg.length}${inProg.length ? ` (${inProg.map((c) => c.name).join(", ")})` : ""}`,
    summary.regularized ? `📌 Finales pendientes: ${summary.regularized}` : null,
    summary.gpa ? `⭐ Promedio: ${summary.gpa.formatted} (${summary.gpa.count} ${summary.gpa.count === 1 ? "nota" : "notas"})` : null,
    next ? `🚀 Próximas recomendadas: ${next}` : null
  ].filter(Boolean).join("\n");
}

export function formatInviteMessage(curriculum, appUrl) {
  const linkLine = appUrl && appUrl.startsWith("http")
    ? appUrl
    : "[pegá acá el link o adjuntá el archivo UNTrack-portable.html]";

  return [
    `👋 ¡Hola grupo! Les comparto *UNTrack*, una app gratuita hecha para nuestra carrera (*${curriculum.degree} — ${curriculum.institution}*, ${curriculum.resolution}).`,
    "",
    "¿Qué podés hacer?",
    "✅ Marcar materias aprobadas, en curso y regularizadas (finales pendientes)",
    "🔗 Ver el mapa interactivo de correlatividades por cuatrimestre",
    "⭐ Cargar tus notas y calcular tu promedio",
    "🔒 No pide cuenta ni contraseña: todo se guarda en tu celular o compu",
    "",
    `📲 Abrila acá: ${linkLine}`
  ].join("\n");
}
