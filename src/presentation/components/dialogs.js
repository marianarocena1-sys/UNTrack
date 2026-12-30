/**
 * Capa de Presentación — Componentes de Diálogos / Modales
 */

import {
  COURSE_STATUS,
  areRequirementsMet,
  getCourseStatus,
  getDirectDependents,
  getMissingRequirements,
  getStatusLabel,
  isCourseLocked
} from "../../domain/courseRules.js";
import { ICONS } from "../icons.js";
import {
  escapeHtml,
  formatPrerequisitesText,
  getStatusIcon,
  getStatusTagClass
} from "../helpers.js";

export function openCourseDetailDialog(dialogEl, snapshot, courseId) {
  const { state, curriculum, courseById, ruleOptions } = snapshot;
  const course = courseById.get(courseId);
  if (!course) return;

  const status = getCourseStatus(state.statuses, course.id);
  const details = state.details[course.id] || { grade: "", term: "", note: "" };
  const locked = isCourseLocked(course, state.statuses, ruleOptions);
  const blockers = getMissingRequirements(course, state.statuses, ruleOptions);
  const dependents = getDirectDependents(course.id, curriculum.courses);
  const activeDependents = dependents.filter((d) => getCourseStatus(state.statuses, d.id) !== COURSE_STATUS.AVAILABLE);
  const termMeta = curriculum.terms.find((t) => t.term === course.term);

  const statusChoices = [
    [COURSE_STATUS.AVAILABLE, "Por cursar", ICONS.book],
    [COURSE_STATUS.IN_PROGRESS, "En curso", ICONS.clock],
    [COURSE_STATUS.REGULARIZED, "Regularizada (final)", ICONS.bookmark],
    [COURSE_STATUS.APPROVED, "Aprobada", ICONS.check]
  ];

  dialogEl.innerHTML = `<div class="dialog-content">
    <div class="dialog-header">
      <div>
        <p class="eyebrow">Materia ${course.id} · ${escapeHtml(termMeta?.short || "")} · ${escapeHtml(course.area)}</p>
        <h2 id="dialog-title">${escapeHtml(course.name)}</h2>
        <p>Régimen cuatrimestral · ${course.hours} horas semanales</p>
      </div>
      <button class="dialog-close" type="button" data-action="close-dialog" aria-label="Cerrar">×</button>
    </div>

    <form id="course-detail-form" class="dialog-body" data-course-id="${course.id}">
      <div class="dialog-status">
        <span class="tag ${getStatusTagClass(course, state.statuses, ruleOptions)}">${getStatusIcon(course, state.statuses, ruleOptions)} ${getStatusLabel(course, state.statuses, ruleOptions)}</span>
        <p>${course.requirements.length ? `Correlativas: ${escapeHtml(formatPrerequisitesText(course, courseById))}.` : "Sin correlatividades previas."}</p>
      </div>

      ${locked ? `<div class="chain-box">
        <h3>Para habilitar esta materia, primero completá:</h3>
        <div class="chip-list">
          ${blockers.map((id) => `<button class="course-chip" type="button" data-course="${id}">${id} · ${escapeHtml(courseById.get(id)?.name || id)}</button>`).join("")}
        </div>
      </div>` : ""}

      <div class="field">
        <label>Estado de cursada</label>
        <input type="hidden" name="status" id="dialog-status-input" value="${status}">
        <div class="status-pills" role="radiogroup" aria-label="Elegir estado de la materia">
          ${statusChoices.map(([val, label, icon]) => `
            <button type="button" class="status-option ${status === val ? "is-selected" : ""}" data-pick-status="${val}" ${locked && val !== COURSE_STATUS.AVAILABLE ? "disabled" : ""}>
              ${icon} <span>${label}</span>
            </button>`).join("")}
        </div>
      </div>

      <div class="form-row">
        <div class="field">
          <label for="dialog-grade">Nota (opcional, 1 a 10)</label>
          <input id="dialog-grade" name="grade" type="number" min="1" max="10" step="0.5" value="${escapeHtml(details.grade)}" placeholder="Ej. 8">
        </div>
        <div class="field">
          <label for="dialog-term">Cuatrimestre cursado (opcional)</label>
          <input id="dialog-term" name="term" maxlength="30" value="${escapeHtml(details.term)}" placeholder="Ej. 2026 · 1.º C">
        </div>
      </div>

      <div class="field">
        <label for="dialog-note">Apuntes personales (docente, comisión, horario)</label>
        <textarea id="dialog-note" name="note" maxlength="400" placeholder="Ej. Martes 18 a 22 hs · Aula virtual / Docente...">${escapeHtml(details.note)}</textarea>
      </div>

      ${dependents.length ? `<div class="chain-box">
        <h3>Materias que dependen de esta (${dependents.length}):</h3>
        <div class="chip-list">
          ${dependents.map((d) => `<button class="course-chip ${getCourseStatus(state.statuses, d.id) === COURSE_STATUS.APPROVED ? "is-approved" : ""}" type="button" data-course="${d.id}">${d.id} · ${escapeHtml(d.name)}</button>`).join("")}
        </div>
        ${activeDependents.length ? `<p class="data-note" style="margin-top:8px">Si pasás esta materia a un estado que ya no cumple la correlatividad, sus materias dependientes volverán a "Por cursar".</p>` : ""}
      </div>` : ""}

      <div class="dialog-actions">
        <button class="button button-outline" type="button" data-action="close-dialog">Cancelar</button>
        <button class="button button-primary" type="submit">Guardar cambios</button>
      </div>
    </form>
  </div>`;

  if (!dialogEl.open) dialogEl.showModal();
}

export function openQuickAddDialog(dialogEl, snapshot) {
  const { state, curriculum, summary, ruleOptions } = snapshot;
  const available = curriculum.courses.filter(
    (c) => getCourseStatus(state.statuses, c.id) !== COURSE_STATUS.APPROVED && areRequirementsMet(c, state.statuses, ruleOptions)
  );

  dialogEl.innerHTML = `<div class="dialog-content">
    <div class="dialog-header">
      <div>
        <p class="eyebrow">Registro rápido</p>
        <h2 id="dialog-title">Actualizar una materia</h2>
        <p>Elegí una materia habilitada por tus correlatividades.</p>
      </div>
      <button class="dialog-close" type="button" data-action="close-dialog" aria-label="Cerrar">×</button>
    </div>
    ${available.length ? `
      <form id="quick-add-form" class="dialog-body">
        <div class="field">
          <label for="add-course">Materia habilitada</label>
          <select id="add-course" name="courseId">
            ${available.map((c) => `<option value="${c.id}">${c.id} · ${escapeHtml(c.name)} (${getStatusLabel(c, state.statuses, ruleOptions)})</option>`).join("")}
          </select>
        </div>
        <div class="form-row">
          <div class="field">
            <label for="add-status">Nuevo estado</label>
            <select id="add-status" name="status">
              <option value="${COURSE_STATUS.APPROVED}">Aprobada</option>
              <option value="${COURSE_STATUS.IN_PROGRESS}">En curso</option>
              <option value="${COURSE_STATUS.REGULARIZED}">Regularizada (final pendiente)</option>
            </select>
          </div>
          <div class="field">
            <label for="add-grade">Nota (opcional)</label>
            <input id="add-grade" name="grade" type="number" min="1" max="10" step="0.5" placeholder="Ej. 9">
          </div>
        </div>
        <div class="dialog-actions">
          <button class="button button-outline" type="button" data-action="close-dialog">Cancelar</button>
          <button class="button button-primary" type="submit">Guardar</button>
        </div>
      </form>` : `
      <div class="empty-state">${summary.approved === summary.total
        ? `¡Ya completaste las ${summary.total} materias de la carrera!`
        : "No hay materias habilitadas para iniciar ahora. Aprobá las correlativas pendientes."}</div>
      <div class="dialog-actions"><button class="button button-outline" type="button" data-action="close-dialog">Cerrar</button></div>`}
  </div>`;

  if (!dialogEl.open) dialogEl.showModal();
  dialogEl.querySelector("#add-course")?.focus();
}

export function openContactDialog(dialogEl, snapshot) {
  const { state, curriculum } = snapshot;
  dialogEl.innerHTML = `<div class="dialog-content">
    <div class="dialog-header">
      <div>
        <p class="eyebrow">${escapeHtml(curriculum.department)} · ${escapeHtml(curriculum.institution)}</p>
        <h2 id="dialog-title">Contactar a la Universidad</h2>
        <p>Se abrirá tu app de correo con el mensaje listo para enviar a ${escapeHtml(curriculum.contactEmail)}.</p>
      </div>
      <button class="dialog-close" type="button" data-action="close-dialog" aria-label="Cerrar">×</button>
    </div>
    <form id="contact-form" class="dialog-body">
      <div class="field"><label for="contact-name">Nombre</label><input id="contact-name" name="name" maxlength="80" autocomplete="name" value="${escapeHtml(state.profile.name)}"></div>
      <div class="field"><label for="contact-email">Tu correo</label><input id="contact-email" name="email" type="email" maxlength="120" autocomplete="email" required></div>
      <div class="field"><label for="contact-message">Consulta</label><textarea id="contact-message" name="message" maxlength="2000" required></textarea></div>
      <div class="dialog-actions"><button class="button button-outline" type="button" data-action="close-dialog">Cancelar</button><button class="button button-primary" type="submit">Preparar correo</button></div>
    </form>
  </div>`;
  dialogEl.showModal();
  dialogEl.querySelector("#contact-email")?.focus();
}

export function openAccessibilityReportDialog(dialogEl) {
  dialogEl.innerHTML = `<div class="dialog-content">
    <div class="dialog-header">
      <div><p class="eyebrow">Accesibilidad</p><h2 id="dialog-title">Reportar un problema</h2><p>Se preparará un correo para el equipo.</p></div>
      <button class="dialog-close" type="button" data-action="close-dialog" aria-label="Cerrar">×</button>
    </div>
    <form id="accessibility-form" class="dialog-body">
      <div class="field"><label for="report-message">¿Qué problema encontraste?</label><textarea id="report-message" required maxlength="2000" placeholder="Contanos qué estabas intentando hacer y qué ocurrió."></textarea></div>
      <div class="dialog-actions"><button class="button button-outline" type="button" data-action="close-dialog">Cancelar</button><button class="button button-primary" type="submit">Preparar correo</button></div>
    </form>
  </div>`;
  dialogEl.showModal();
  dialogEl.querySelector("#report-message")?.focus();
}

export function renderOnboardingDialog(dialogEl, curriculum, step) {
  const slides = [
    {
      icon: ICONS.plan,
      title: `Organizá tu carrera en ${curriculum.terms.length} cuatrimestres`,
      text: "Cargá tus materias aprobadas, en curso o regularizadas, anotá tus notas y seguí tu promedio real."
    },
    {
      icon: ICONS.graph,
      title: "Visualizá tus correlatividades sin enredos",
      text: "Tocá cualquier materia en el mapa para ver qué te falta aprobar y cuántas materias nuevas te destraba."
    },
    {
      icon: ICONS.share,
      title: "Sin cuenta y lista para compartir",
      text: "Todo se guarda en tu navegador. Podés respaldar tus datos en un clic o llevarlos a tu celular con un enlace."
    }
  ];
  const slide = slides[step] || slides[0];

  dialogEl.innerHTML = `<div class="dialog-content onboarding">
    <span class="onboarding-art" aria-hidden="true">${slide.icon}</span>
    <p class="eyebrow">UNTrack · ${escapeHtml(curriculum.degreeShort)} ${escapeHtml(curriculum.institution)}</p>
    <h2 id="dialog-title">${slide.title}</h2>
    <p>${slide.text}</p>
    <div class="onboarding-dots" aria-label="Paso ${step + 1} de ${slides.length}">
      ${slides.map((_, idx) => `<span class="${idx === step ? "is-active" : ""}"></span>`).join("")}
    </div>
    <div class="dialog-actions" style="width:100%;justify-content:space-between">
      <button class="button button-outline" type="button" data-action="skip-onboarding">Saltar</button>
      <button class="button button-primary" type="button" data-action="next-onboarding">${step === slides.length - 1 ? "Comenzar" : "Siguiente →"}</button>
    </div>
  </div>`;

  if (!dialogEl.open) dialogEl.showModal();
  dialogEl.querySelector('[data-action="next-onboarding"]')?.focus();
}
