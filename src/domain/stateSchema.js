/**
 * Capa de Dominio — Esquema de Estado y Sanitización
 * Garantiza integridad de datos independientemente de la fuente (localStorage, JSON, URL, nube).
 */

import { VALID_STATUSES } from "./courseRules.js";

export const SCHEMA_VERSION = 2;

export function createDefaultState(curriculumId, currentYear = new Date().getFullYear()) {
  return {
    schemaVersion: SCHEMA_VERSION,
    curriculumId,
    statuses: {},
    details: {},
    profile: {
      name: "",
      startYear: String(currentYear)
    },
    settings: {
      darkMode: false,
      highContrast: false,
      fontSize: "medium",
      allowRegularizedPrereqs: false,
      reduceMotion: false
    },
    dismissedWelcome: false,
    onboardingComplete: false
  };
}

export function sanitizeCourseDetail(detail) {
  if (!detail || typeof detail !== "object") {
    return { grade: "", term: "", note: "" };
  }
  const hasGrade = detail.grade !== "" && detail.grade !== null && detail.grade !== undefined;
  const gradeNum = hasGrade ? Number(detail.grade) : null;
  const validGrade = gradeNum !== null && Number.isFinite(gradeNum) && gradeNum >= 1 && gradeNum <= 10;

  return {
    grade: validGrade ? String(Math.round(gradeNum * 10) / 10) : "",
    term: typeof detail.term === "string" ? detail.term.trim().slice(0, 30) : "",
    note: typeof detail.note === "string" ? detail.note.trim().slice(0, 400) : ""
  };
}

export function sanitizeState(raw, curriculum) {
  const base = createDefaultState(curriculum.id);
  if (!raw || typeof raw !== "object") return base;

  const validCourseIds = new Set(curriculum.courses.map((c) => c.id));

  const statuses = {};
  for (const [id, status] of Object.entries(raw.statuses || {})) {
    if (validCourseIds.has(id) && VALID_STATUSES.includes(status)) {
      statuses[id] = status;
    }
  }

  const details = {};
  for (const [id, detail] of Object.entries(raw.details || {})) {
    if (!validCourseIds.has(id)) continue;
    const clean = sanitizeCourseDetail(detail);
    if (clean.grade || clean.term || clean.note) {
      details[id] = clean;
    }
  }

  const fontSize = ["small", "medium", "large"].includes(raw.settings?.fontSize)
    ? raw.settings.fontSize
    : "medium";

  return {
    schemaVersion: SCHEMA_VERSION,
    curriculumId: typeof raw.curriculumId === "string" ? raw.curriculumId : curriculum.id,
    statuses,
    details,
    profile: {
      name: typeof raw.profile?.name === "string" ? raw.profile.name.trim().slice(0, 50) : "",
      startYear: String(raw.profile?.startYear || base.profile.startYear)
    },
    settings: {
      darkMode: Boolean(raw.settings?.darkMode),
      highContrast: Boolean(raw.settings?.highContrast),
      fontSize,
      allowRegularizedPrereqs: Boolean(raw.settings?.allowRegularizedPrereqs),
      reduceMotion: Boolean(raw.settings?.reduceMotion)
    },
    dismissedWelcome: Boolean(raw.dismissedWelcome),
    onboardingComplete: Boolean(raw.onboardingComplete)
  };
}
