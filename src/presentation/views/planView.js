/**
 * Capa de Presentación — Vista de Plan de Estudios (Roadmap)
 */

import { COURSE_STATUS, getCourseStatus, getStatusLabel, isCourseLocked } from "../../domain/courseRules.js";
import { matchesSearchQuery, matchesStatusFilter, percent } from "../../domain/analytics.js";
import { ICONS } from "../icons.js";
import { escapeHtml, formatPrerequisitesText, getStatusClass, getStatusIcon } from "../helpers.js";

export function renderSubjectCard(course, snapshot) {
  const { state, courseById, unlockCountById, ruleOptions } = snapshot;
  const status = getCourseStatus(state.statuses, course.id);
  const locked = isCourseLocked(course, state.statuses, ruleOptions);
  const details = state.details[course.id] || { grade: "", term: "", note: "" };
  const unlocks = unlockCountById.get(course.id) || 0;
  const label = getStatusLabel(course, state.statuses, ruleOptions);

  return `<button class="subject-card ${getStatusClass(course, state.statuses, ruleOptions)}" type="button" data-course="${course.id}" aria-label="Materia ${course.id}: ${escapeHtml(course.name)}. Estado: ${label}.${locked ? ` Requiere: ${formatPrerequisitesText(course, courseById)}.` : ""} Abrir detalle.">
    <span class="subject-code tabular" aria-hidden="true">${course.id}</span>
    <span class="subject-copy">
      <span class="subject-copy-title">
        <strong>${escapeHtml(course.name)}</strong>
        ${details.note ? `<span class="tag" title="Tiene notas personales">${ICONS.note} Apuntes</span>` : ""}
      </span>
      <span class="subject-meta">
        <span>${course.hours} h/sem</span>
        <span>${escapeHtml(course.area)}</span>
        ${details.term ? `<span>${escapeHtml(details.term)}</span>` : ""}
        ${course.requirements.length ? `<span>Req: ${course.requirements.join(", ")}</span>` : "<span>Sin correlativas</span>"}
        ${unlocks > 0 ? `<span>Destraba ${unlocks}</span>` : ""}
      </span>
    </span>
    <span class="subject-right">
      ${status === COURSE_STATUS.APPROVED && details.grade ? `<span class="grade-pill tabular">Nota ${escapeHtml(details.grade)}</span>` : ""}
      <span class="subject-state">${getStatusIcon(course, state.statuses, ruleOptions)} ${label}</span>
    </span>
  </button>`;
}

export function renderPlanView(snapshot, uiState) {
  const { state, curriculum, summary, ruleOptions } = snapshot;
  const { selectedYear, activeFilter, searchQuery } = uiState;

  const scopedByYear = selectedYear === 0
    ? curriculum.courses
    : curriculum.courses.filter((c) => c.year === selectedYear);

  const scopedBySearch = scopedByYear.filter((c) => matchesSearchQuery(c, searchQuery));

  const filterDefs = [
    ["todas", "Todas"],
    ["disponibles", "Disponibles"],
    ["en-curso", "En curso"],
    ["regularizadas", "Regularizadas"],
    ["aprobadas", "Aprobadas"],
    ["bloqueadas", "Bloqueadas"]
  ];

  const yearTabs = [
    { year: 0, label: `Todos · ${curriculum.courses.length}` },
    ...summary.byYear.map((y) => ({ year: y.year, label: `Año ${y.year} · ${y.courses.length}` }))
  ].map(({ year, label }) => `
    <button class="year-tab ${selectedYear === year ? "is-active" : ""}" type="button" data-select-year="${year}" aria-pressed="${selectedYear === year}">
      ${label}
    </button>`).join("");

  const filterChips = filterDefs.map(([id, label]) => {
    const count = scopedBySearch.filter((c) => matchesStatusFilter(c, id, state.statuses, ruleOptions)).length;
    return `<button class="filter-chip ${activeFilter === id ? "is-active" : ""}" type="button" data-filter="${id}" aria-pressed="${activeFilter === id}">
      ${label} <span class="filter-count tabular">${count}</span>
    </button>`;
  }).join("");

  const relevantTerms = selectedYear === 0
    ? curriculum.terms
    : curriculum.terms.filter((t) => t.year === selectedYear);

  const termSections = relevantTerms.map((termMeta) => {
    const termCourses = scopedBySearch
      .filter((c) => c.term === termMeta.term && matchesStatusFilter(c, activeFilter, state.statuses, ruleOptions));

    if (!termCourses.length && (searchQuery.trim() || activeFilter !== "todas")) return "";

    const heading = selectedYear === 0
      ? `Año ${termMeta.year} · ${termMeta.label}`
      : termMeta.label;

    return `<section class="term-section" aria-labelledby="term-heading-${termMeta.term}">
      <h2 id="term-heading-${termMeta.term}" class="term-title">
        ${escapeHtml(heading)} <small class="tabular">(${termCourses.length})</small>
      </h2>
      ${termCourses.length
        ? `<div class="subject-list">${termCourses.map((c) => renderSubjectCard(c, snapshot)).join("")}</div>`
        : `<div class="empty-state">No hay materias en esta categoría.</div>`}
    </section>`;
  }).join("");

  const hasAnyVisible = termSections.trim().length > 0;
  const scopeApproved = scopedByYear.filter((c) => getCourseStatus(state.statuses, c.id) === COURSE_STATUS.APPROVED).length;

  return `<section aria-labelledby="plan-title">
    <div class="page-heading">
      <div>
        <p class="eyebrow">Tu hoja de ruta</p>
        <h1 id="plan-title">Plan de estudios</h1>
        <p class="subheading">${curriculum.courses.length} materias · ${curriculum.officialHours} horas · ${curriculum.terms.length} cuatrimestres (${escapeHtml(curriculum.institution)} ${escapeHtml(curriculum.resolution)})</p>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <a class="button button-sm button-outline" href="${escapeHtml(curriculum.pdfPlanUrl)}" target="_blank" rel="noreferrer">Plan oficial (PDF) ${ICONS.external}</a>
        <a class="button button-sm button-outline" href="${escapeHtml(curriculum.pdfBrochureUrl)}" target="_blank" rel="noreferrer">Folleto carrera ${ICONS.external}</a>
      </div>
    </div>

    <div class="plan-controls">
      <div class="plan-top-controls">
        <div class="year-tabs" role="group" aria-label="Filtrar materias por año">${yearTabs}</div>
        <div class="search-wrap">
          ${ICONS.search}
          <input id="plan-search" class="search-input" type="search" value="${escapeHtml(searchQuery)}" placeholder="Buscar materia, código o área..." aria-label="Buscar materia por nombre, código o área">
          ${searchQuery ? `<button class="search-clear" type="button" data-action="clear-search" aria-label="Limpiar búsqueda">×</button>` : ""}
        </div>
      </div>
      <div class="filter-row" role="group" aria-label="Filtrar por estado">${filterChips}</div>
    </div>

    <div class="plan-note">
      ${ICONS.info}
      <span>La distribución en ${curriculum.terms.length} cuatrimestres sigue el diagrama oficial de difusión de la ${escapeHtml(curriculum.institution)}. Tocá cualquier materia (incluso las bloqueadas) para ver sus requisitos, cargar nota o agregar apuntes personales.</span>
    </div>

    <div class="section-heading" style="margin-top:8px">
      <div>
        <h2>${selectedYear === 0 ? "Plan completo" : `Año ${selectedYear}`}</h2>
        <p class="subheading tabular">${scopeApproved} de ${scopedByYear.length} materias aprobadas · ${percent(scopeApproved, scopedByYear.length)}% completado</p>
      </div>
    </div>

    ${hasAnyVisible ? termSections : `<div class="empty-state">No se encontraron materias con ese filtro o búsqueda. <button class="text-link" type="button" data-action="clear-filters">Restablecer filtros</button></div>`}

    <p class="calendar-note">Todas las asignaturas son cuatrimestrales con 4 horas semanales (${escapeHtml(curriculum.resolution)}). Verificá la oferta y fechas de inscripción en SIU Guaraní antes de cursar.</p>
  </section>`;
}
