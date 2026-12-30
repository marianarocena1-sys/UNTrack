/**
 * Capa de Dominio — Métricas Académicas, Recomendaciones y Logros
 * 100% funciones puras sin dependencias externas.
 */

import {
  COURSE_STATUS,
  areRequirementsMet,
  buildUnlockCountMap,
  getCourseStatus
} from "./courseRules.js";

export function percent(count, total) {
  if (!total) return 0;
  return Math.round((count / total) * 100);
}

export function getCoursesByStatus(courses, statuses, targetStatus) {
  return courses.filter((course) => getCourseStatus(statuses, course.id) === targetStatus);
}

export function calculateGPA(courses, statuses, details) {
  const grades = getCoursesByStatus(courses, statuses, COURSE_STATUS.APPROVED)
    .map((course) => Number(details[course.id]?.grade))
    .filter((value) => Number.isFinite(value) && value >= 1 && value <= 10);

  if (!grades.length) return null;
  const sum = grades.reduce((acc, value) => acc + value, 0);
  const raw = sum / grades.length;
  return {
    raw,
    formatted: raw.toFixed(2).replace(".", ","),
    count: grades.length
  };
}

export function calculateYearStats(courses, statuses, year) {
  const scoped = courses.filter((course) => course.year === year);
  const approved = scoped.filter((c) => getCourseStatus(statuses, c.id) === COURSE_STATUS.APPROVED).length;
  const inProgress = scoped.filter((c) => getCourseStatus(statuses, c.id) === COURSE_STATUS.IN_PROGRESS).length;
  const regularized = scoped.filter((c) => getCourseStatus(statuses, c.id) === COURSE_STATUS.REGULARIZED).length;
  return {
    year,
    courses: scoped,
    approved,
    inProgress,
    regularized,
    percentage: percent(approved, scoped.length)
  };
}

export function calculateCareerSummary(curriculum, statuses, details, options = {}) {
  const { courses, officialHours, years } = curriculum;
  const total = courses.length;
  const approvedList = getCoursesByStatus(courses, statuses, COURSE_STATUS.APPROVED);
  const inProgressList = getCoursesByStatus(courses, statuses, COURSE_STATUS.IN_PROGRESS);
  const regularizedList = getCoursesByStatus(courses, statuses, COURSE_STATUS.REGULARIZED);
  const blockedList = courses.filter(
    (c) => getCourseStatus(statuses, c.id) === COURSE_STATUS.AVAILABLE && !areRequirementsMet(c, statuses, options)
  );

  return {
    total,
    approved: approvedList.length,
    inProgress: inProgressList.length,
    regularized: regularizedList.length,
    blocked: blockedList.length,
    percentage: percent(approvedList.length, total),
    estimatedHours: Math.round((approvedList.length / Math.max(1, total)) * officialHours),
    officialHours,
    weeklyHours: inProgressList.reduce((acc, c) => acc + (c.hours || 4), 0),
    gpa: calculateGPA(courses, statuses, details),
    byYear: years.map((year) => calculateYearStats(courses, statuses, year))
  };
}

export function getRecommendedNextCourses(courses, statuses, options = {}, limit = 4) {
  const unlockMap = buildUnlockCountMap(courses);
  return courses
    .filter((course) => getCourseStatus(statuses, course.id) === COURSE_STATUS.AVAILABLE && areRequirementsMet(course, statuses, options))
    .sort((a, b) => {
      const impactDiff = unlockMap.get(b.id) - unlockMap.get(a.id);
      if (impactDiff !== 0) return impactDiff;
      if (a.term !== b.term) return a.term - b.term;
      return Number(a.id) - Number(b.id);
    })
    .slice(0, limit);
}

export function matchesStatusFilter(course, filter, statuses, options = {}) {
  const status = getCourseStatus(statuses, course.id);
  const unlocked = areRequirementsMet(course, statuses, options);
  switch (filter) {
    case "todas": return true;
    case "aprobadas": return status === COURSE_STATUS.APPROVED;
    case "regularizadas": return status === COURSE_STATUS.REGULARIZED;
    case "en-curso": return status === COURSE_STATUS.IN_PROGRESS;
    case "disponibles": return status === COURSE_STATUS.AVAILABLE && unlocked;
    case "bloqueadas": return status === COURSE_STATUS.AVAILABLE && !unlocked;
    default: return true;
  }
}

export function matchesSearchQuery(course, query) {
  const q = String(query || "").trim().toLowerCase();
  if (!q) return true;
  return (
    course.id.toLowerCase().includes(q) ||
    course.name.toLowerCase().includes(q) ||
    String(course.area || "").toLowerCase().includes(q)
  );
}

export function evaluateAchievements(curriculum, statuses) {
  const { courses } = curriculum;
  const total = courses.length;
  const approved = getCoursesByStatus(courses, statuses, COURSE_STATUS.APPROVED);
  const count = approved.length;
  const y1 = calculateYearStats(courses, statuses, 1);
  const y2 = calculateYearStats(courses, statuses, 2);

  return [
    { id: "first-step", title: "Primer paso", description: "Aprobaste tu primera materia.", unlocked: count >= 1 },
    { id: "quarter", title: "Cuarto del camino", description: "Alcanzaste el 25% de la carrera.", unlocked: count >= Math.ceil(total * 0.25) },
    { id: "year-1", title: "Primer año completo", description: `Aprobaste las ${y1.courses.length} materias de 1.º año.`, unlocked: y1.courses.length > 0 && y1.approved === y1.courses.length },
    { id: "halfway", title: "Mitad del camino", description: "Alcanzaste el 50% de la carrera.", unlocked: count >= Math.ceil(total * 0.5) },
    { id: "correlatives", title: "Experto/a en correlativas", description: "Aprobaste una materia con 2+ correlativas.", unlocked: approved.some((c) => c.requirements.length >= 2) },
    { id: "year-2", title: "Segundo año completo", description: `Aprobaste las ${y2.courses.length} materias de 2.º año.`, unlocked: y2.courses.length > 0 && y2.approved === y2.courses.length },
    { id: "three-quarters", title: "Tres cuartos", description: "Superaste el 75% del plan.", unlocked: count >= Math.ceil(total * 0.75) },
    { id: "graduate", title: "Egresado/a", description: `Completaste las ${total} materias del plan.`, unlocked: count === total && total > 0 }
  ];
}

export function getMilestoneThresholds(totalCourses) {
  return [
    Math.ceil(totalCourses * 0.25),
    Math.ceil(totalCourses * 0.5),
    Math.ceil(totalCourses * 0.75),
    totalCourses
  ];
}
