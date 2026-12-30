/**
 * Capa de Dominio — Reglas Académicas y Grafo de Correlatividades
 * 100% funciones puras sin dependencias del DOM ni del navegador.
 */

export const COURSE_STATUS = Object.freeze({
  AVAILABLE: "disponible",
  IN_PROGRESS: "en-curso",
  REGULARIZED: "regularizada",
  APPROVED: "aprobada"
});

export const VALID_STATUSES = Object.freeze(Object.values(COURSE_STATUS));

export function buildCourseIndex(courses) {
  return new Map(courses.map((course) => [course.id, course]));
}

export function getCourseStatus(statuses, courseId) {
  return statuses[courseId] || COURSE_STATUS.AVAILABLE;
}

export function isRequirementSatisfied(statuses, reqId, { allowRegularizedPrereqs = false } = {}) {
  const st = getCourseStatus(statuses, reqId);
  if (st === COURSE_STATUS.APPROVED) return true;
  if (allowRegularizedPrereqs && st === COURSE_STATUS.REGULARIZED) return true;
  return false;
}

export function areRequirementsMet(course, statuses, options = {}) {
  return course.requirements.every((reqId) => isRequirementSatisfied(statuses, reqId, options));
}

export function isCourseLocked(course, statuses, options = {}) {
  return getCourseStatus(statuses, course.id) === COURSE_STATUS.AVAILABLE &&
    !areRequirementsMet(course, statuses, options);
}

export function getMissingRequirements(course, statuses, options = {}) {
  return course.requirements.filter((reqId) => !isRequirementSatisfied(statuses, reqId, options));
}

export function getStatusLabel(course, statuses, options = {}) {
  const status = getCourseStatus(statuses, course.id);
  if (status === COURSE_STATUS.APPROVED) return "Aprobada";
  if (status === COURSE_STATUS.REGULARIZED) return "Regularizada";
  if (status === COURSE_STATUS.IN_PROGRESS) return "En curso";
  return areRequirementsMet(course, statuses, options) ? "Disponible" : "Bloqueada";
}

export function getAncestors(courseId, courseById, visited = new Set()) {
  const course = courseById.get(courseId);
  if (!course) return visited;
  for (const reqId of course.requirements) {
    if (!visited.has(reqId)) {
      visited.add(reqId);
      getAncestors(reqId, courseById, visited);
    }
  }
  return visited;
}

export function getDescendants(courseId, courses, visited = new Set()) {
  for (const candidate of courses) {
    if (candidate.requirements.includes(courseId) && !visited.has(candidate.id)) {
      visited.add(candidate.id);
      getDescendants(candidate.id, courses, visited);
    }
  }
  return visited;
}

export function buildUnlockCountMap(courses) {
  return new Map(courses.map((course) => [course.id, getDescendants(course.id, courses).size]));
}

export function getDirectDependents(courseId, courses) {
  return courses.filter((candidate) => candidate.requirements.includes(courseId));
}

/**
 * Calcula qué materias dependientes perderían sus correlativas si `courseId`
 * pasa a `nextStatus`. No muta el objeto original.
 */
export function findAffectedDependents(courseId, nextStatus, courses, statuses, options = {}) {
  const prevSatisfies = isRequirementSatisfied(statuses, courseId, options);
  const simulated = { ...statuses, [courseId]: nextStatus };
  const nextSatisfies = isRequirementSatisfied(simulated, courseId, options);

  if (!prevSatisfies || nextSatisfies) return [];

  const affected = [];
  const queue = [courseId];
  const visited = new Set(queue);

  while (queue.length) {
    const reqId = queue.shift();
    for (const dependent of getDirectDependents(reqId, courses)) {
      if (getCourseStatus(simulated, dependent.id) !== COURSE_STATUS.AVAILABLE &&
          !areRequirementsMet(dependent, simulated, options)) {
        simulated[dependent.id] = COURSE_STATUS.AVAILABLE;
        affected.push(dependent.id);
        if (!visited.has(dependent.id)) {
          visited.add(dependent.id);
          queue.push(dependent.id);
        }
      }
    }
  }

  return affected;
}

/**
 * Aplica una transición de estado validando correlatividades y limpiando dependientes en cascada.
 * Retorna `{ ok, reason?, nextStatuses, invalidatedIds }`.
 */
export function applyStatusTransition(courseId, nextStatus, courses, statuses, options = {}) {
  const courseById = buildCourseIndex(courses);
  const course = courseById.get(courseId);
  if (!course || !VALID_STATUSES.includes(nextStatus)) {
    return { ok: false, reason: "INVALID_COURSE_OR_STATUS", nextStatuses: statuses, invalidatedIds: [] };
  }

  if (nextStatus !== COURSE_STATUS.AVAILABLE && !areRequirementsMet(course, statuses, options)) {
    return { ok: false, reason: "MISSING_PREREQUISITES", nextStatuses: statuses, invalidatedIds: [] };
  }

  const invalidatedIds = findAffectedDependents(courseId, nextStatus, courses, statuses, options);
  const nextStatuses = { ...statuses, [courseId]: nextStatus };
  for (const depId of invalidatedIds) {
    nextStatuses[depId] = COURSE_STATUS.AVAILABLE;
  }

  return { ok: true, nextStatuses, invalidatedIds };
}
