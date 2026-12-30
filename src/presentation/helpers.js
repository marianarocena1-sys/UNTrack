/**
 * Capa de Presentación — Helpers visuales, mapeo de estados a clases y notificaciones
 */

import { COURSE_STATUS, areRequirementsMet, getCourseStatus } from "../domain/courseRules.js";
import { ICONS } from "./icons.js";

export function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[ch]);
}

export function getStatusIcon(course, statuses, options) {
  const status = getCourseStatus(statuses, course.id);
  if (status === COURSE_STATUS.APPROVED) return ICONS.check;
  if (status === COURSE_STATUS.REGULARIZED) return ICONS.bookmark;
  if (status === COURSE_STATUS.IN_PROGRESS) return ICONS.clock;
  return areRequirementsMet(course, statuses, options) ? ICONS.book : ICONS.lock;
}

export function getStatusClass(course, statuses, options) {
  const status = getCourseStatus(statuses, course.id);
  if (status === COURSE_STATUS.APPROVED) return "is-approved";
  if (status === COURSE_STATUS.REGULARIZED) return "is-regular";
  if (status === COURSE_STATUS.IN_PROGRESS) return "is-in-progress";
  return areRequirementsMet(course, statuses, options) ? "" : "is-locked";
}

export function getStatusTagClass(course, statuses, options) {
  const status = getCourseStatus(statuses, course.id);
  if (status === COURSE_STATUS.APPROVED) return "tag-success";
  if (status === COURSE_STATUS.REGULARIZED) return "tag-regular";
  if (status === COURSE_STATUS.IN_PROGRESS) return "tag-course";
  return areRequirementsMet(course, statuses, options) ? "" : "tag-blocked";
}

export function formatPrerequisitesText(course, courseById) {
  if (!course.requirements.length) return "Sin correlatividades";
  return course.requirements
    .map((id) => `${courseById.get(id)?.name || id} (${id})`)
    .join(" · ");
}

export function showToast(toastRegion, message) {
  if (!toastRegion) return;
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.setAttribute("role", "status");
  toast.textContent = message;
  toastRegion.append(toast);
  window.setTimeout(() => toast.remove(), 4200);
}

export function triggerCelebration(layer) {
  if (!layer) return;
  const colors = ["#0f3a66", "#0277a8", "#0d6e48", "#f59e0b", "#38bdf8"];
  for (let i = 0; i < 36; i += 1) {
    const piece = document.createElement("span");
    piece.className = "confetti";
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.backgroundColor = colors[i % colors.length];
    piece.style.animationDelay = `${Math.random() * 0.45}s`;
    piece.style.transform = `rotate(${Math.random() * 180}deg)`;
    layer.append(piece);
    window.setTimeout(() => piece.remove(), 2200);
  }
}
