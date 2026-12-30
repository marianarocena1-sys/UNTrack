/**
 * Capa de Presentación — Vista de Correlatividades (Grafo DAG en 5 cuatrimestres + Lista accesible)
 */

import {
  COURSE_STATUS,
  getAncestors,
  getCourseStatus,
  getDescendants,
  getDirectDependents,
  getStatusLabel
} from "../../domain/courseRules.js";
import { ICONS } from "../icons.js";
import { escapeHtml, getStatusClass, getStatusIcon, getStatusTagClass } from "../helpers.js";

export function renderGraphSelectionMarkup(snapshot, selectedGraphCourse) {
  const { state, curriculum, courseById, unlockCountById, ruleOptions } = snapshot;

  if (!selectedGraphCourse || !courseById.has(selectedGraphCourse)) {
    return `<strong>Explorá el mapa de correlatividades</strong>
      <p class="subheading" style="margin-top:4px">Tocá cualquier nodo del diagrama para ver toda su cadena de materias previas y todas las materias que habilita hacia adelante.</p>`;
  }

  const course = courseById.get(selectedGraphCourse);
  const termMeta = curriculum.terms.find((t) => t.term === course.term);
  const directReqs = course.requirements.map((id) => courseById.get(id)).filter(Boolean);
  const directUnlocks = getDirectDependents(course.id, curriculum.courses);
  const totalDownstream = unlockCountById.get(course.id) || 0;

  return `
    <div class="selection-card-head">
      <div>
        <span class="eyebrow">Materia ${course.id} · ${escapeHtml(termMeta?.short || "")}</span>
        <h2 style="margin:0">${escapeHtml(course.name)} <span class="tag ${getStatusTagClass(course, state.statuses, ruleOptions)}" style="vertical-align:middle;margin-left:6px">${getStatusLabel(course, state.statuses, ruleOptions)}</span></h2>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="button button-sm button-primary" type="button" data-course="${course.id}">Editar estado y nota</button>
        <button class="button button-sm button-outline" type="button" data-action="clear-graph-selection">Quitar selección</button>
      </div>
    </div>
    <div class="selection-chains">
      <div class="chain-box">
        <h3>Requisitos previos directos (${directReqs.length})</h3>
        ${directReqs.length
          ? `<div class="chip-list">${directReqs.map((r) => `<button class="course-chip ${getCourseStatus(state.statuses, r.id) === COURSE_STATUS.APPROVED ? "is-approved" : ""}" type="button" data-graph-course="${r.id}">${r.id} · ${escapeHtml(r.name)}</button>`).join("")}</div>`
          : `<p class="subheading">No requiere materias previas.</p>`}
      </div>
      <div class="chain-box">
        <h3>Habilita directamente (${directUnlocks.length}) · Cadena total (${totalDownstream})</h3>
        ${directUnlocks.length
          ? `<div class="chip-list">${directUnlocks.map((u) => `<button class="course-chip ${getCourseStatus(state.statuses, u.id) === COURSE_STATUS.APPROVED ? "is-approved" : ""}" type="button" data-graph-course="${u.id}">${u.id} · ${escapeHtml(u.name)}</button>`).join("")}</div>`
          : `<p class="subheading">Es materia terminal (no bloquea otras materias).</p>`}
      </div>
    </div>`;
}

export function renderCorrelationsView(snapshot, uiState) {
  const { state, curriculum, summary, courseById, unlockCountById, ruleOptions } = snapshot;
  const { selectedGraphCourse, graphScale, graphOnlyLinked } = uiState;

  const columns = curriculum.terms.map((termMeta) => {
    let courses = curriculum.courses.filter((c) => c.term === termMeta.term);
    if (graphOnlyLinked) {
      courses = courses.filter((c) => c.requirements.length > 0 || (unlockCountById.get(c.id) || 0) > 0);
    }
    return `<div class="graph-column" data-term="${termMeta.term}">
      <h3 class="graph-column-heading">${escapeHtml(termMeta.short)}</h3>
      ${courses.map((course) => `<button id="graph-node-${course.id}" class="graph-node ${getStatusClass(course, state.statuses, ruleOptions)}" type="button" data-graph-course="${course.id}" aria-label="Materia ${course.id}: ${escapeHtml(course.name)}, ${getStatusLabel(course, state.statuses, ruleOptions)}">
        <span class="graph-node-code tabular">${course.id}</span>
        <span class="graph-node-name">${escapeHtml(course.name)}</span>
        <span class="graph-node-icon" aria-hidden="true">${getStatusIcon(course, state.statuses, ruleOptions)}</span>
      </button>`).join("")}
    </div>`;
  }).join("");

  return `<section aria-labelledby="correlations-title">
    <div class="page-heading">
      <div>
        <p class="eyebrow">Mapa de dependencias</p>
        <h1 id="correlations-title">Correlatividades</h1>
        <p class="subheading">Ordenadas por los ${curriculum.terms.length} cuatrimestres oficiales: todas las flechas avanzan de izquierda a derecha.</p>
      </div>
      <button class="button button-sm button-outline" type="button" data-action="show-relation-list">Ver lista accesible ↓</button>
    </div>

    <div class="dependency-summary">
      <div class="metric-card card"><span class="metric-icon green">${ICONS.check}</span><div><strong class="metric-value tabular">${summary.approved}</strong><span class="metric-label">Aprobadas</span></div></div>
      <div class="metric-card card"><span class="metric-icon blue">${ICONS.clock}</span><div><strong class="metric-value tabular">${summary.inProgress}</strong><span class="metric-label">En curso</span></div></div>
      <div class="metric-card card"><span class="metric-icon amber">${ICONS.bookmark}</span><div><strong class="metric-value tabular">${summary.regularized}</strong><span class="metric-label">Regularizadas</span></div></div>
      <div class="metric-card card"><span class="metric-icon">${ICONS.lock}</span><div><strong class="metric-value tabular">${summary.blocked}</strong><span class="metric-label">Bloqueadas</span></div></div>
    </div>

    <div class="card graph-card">
      <div class="graph-toolbar">
        <p>Tocá una materia para resaltar su <strong>cadena previa</strong> (ámbar) y todo lo que <strong>destraba</strong> (azul).</p>
        <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">
          <label style="display:inline-flex;align-items:center;gap:6px;font-size:0.8rem;color:var(--muted);cursor:pointer">
            <input type="checkbox" data-action="toggle-linked-only" ${graphOnlyLinked ? "checked" : ""}>
            Solo con correlativas
          </label>
          <div class="zoom-controls" role="group" aria-label="Controles de zoom del mapa">
            <button type="button" data-zoom="-1" aria-label="Alejar">−</button>
            <span id="zoom-label" class="tabular">${Math.round(graphScale * 100)}%</span>
            <button type="button" data-zoom="1" aria-label="Acercar">+</button>
            <button type="button" data-zoom="0" aria-label="Restablecer zoom">100%</button>
          </div>
        </div>
      </div>

      <div class="graph-viewport" id="graph-viewport" tabindex="0" role="region" aria-label="Diagrama de correlatividades por cuatrimestre. Desplazate horizontalmente si es necesario.">
        <div class="graph-scale-wrap" id="graph-scale-wrap">
          <div class="graph-stage" id="graph-stage">
            <svg class="graph-lines" id="graph-lines" viewBox="0 0 1160 560" aria-hidden="true">
              <defs>
                <marker id="arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#9fb0c6"></path></marker>
                <marker id="arrow-req" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#d97706"></path></marker>
                <marker id="arrow-unlock" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#0277a8"></path></marker>
              </defs>
            </svg>
            ${columns}
          </div>
        </div>
      </div>

      <div class="legend" aria-label="Leyenda del mapa">
        <span><i class="legend-approved"></i>Aprobada</span>
        <span><i class="legend-course"></i>En curso</span>
        <span><i class="legend-regular"></i>Regularizada</span>
        <span><i></i>Disponible / Bloqueada</span>
        <span><i class="legend-req"></i>Cadena previa</span>
        <span><i class="legend-unlock"></i>Materias que destraba</span>
      </div>
    </div>

    <div class="selection-card card" id="graph-selection" aria-live="polite">${renderGraphSelectionMarkup(snapshot, selectedGraphCourse)}</div>

    <div class="section-heading" id="relation-list">
      <div>
        <h2>Listado textual de correlatividades</h2>
        <p class="subheading">Alternativa accesible para lectores de pantalla y consulta rápida en el celular.</p>
      </div>
    </div>

    <div class="subject-list">
      ${curriculum.courses.filter((c) => c.requirements.length).map((course) => `
        <button class="subject-card ${getStatusClass(course, state.statuses, ruleOptions)}" type="button" data-course="${course.id}">
          <span class="subject-code tabular">${course.id}</span>
          <span class="subject-copy">
            <strong>${escapeHtml(course.name)}</strong>
            <span class="subject-meta">
              <span>${course.requirements.map((id) => `Requiere ${id} · ${courseById.get(id)?.name || id}`).map(escapeHtml).join(" + ")}</span>
            </span>
          </span>
          <span class="subject-state">${getStatusIcon(course, state.statuses, ruleOptions)} ${getStatusLabel(course, state.statuses, ruleOptions)}</span>
        </button>`).join("")}
    </div>

    <p class="data-note">Correlatividades basadas en la ${escapeHtml(curriculum.resolution)} (${escapeHtml(curriculum.institution)}). Confirmá siempre el régimen vigente de correlatividades para cursar y rendir final en SIU Guaraní.</p>
  </section>`;
}

export function drawCorrelationsGraph(snapshot, uiState) {
  const { curriculum, courseById } = snapshot;
  const { graphScale } = uiState;

  const svg = document.querySelector("#graph-lines");
  const stage = document.querySelector("#graph-stage");
  const scaleWrap = document.querySelector("#graph-scale-wrap");
  if (!svg || !stage || !scaleWrap) return;

  svg.querySelectorAll(".graph-edge").forEach((e) => e.remove());

  const stageW = 1160;
  let maxBottom = 500;
  stage.querySelectorAll(".graph-column").forEach((col) => {
    maxBottom = Math.max(maxBottom, col.offsetTop + col.offsetHeight + 42);
  });

  stage.style.height = `${maxBottom}px`;
  svg.style.height = `${maxBottom}px`;
  svg.setAttribute("viewBox", `0 0 ${stageW} ${maxBottom}`);

  curriculum.courses.forEach((course) => {
    const to = document.querySelector(`#graph-node-${course.id}`);
    if (!to) return;
    const toCol = to.closest(".graph-column");

    course.requirements.forEach((reqId) => {
      const from = document.querySelector(`#graph-node-${reqId}`);
      if (!from) return;
      const fromCol = from.closest(".graph-column");
      const reqCourse = courseById.get(reqId);
      const termSpan = course.term - (reqCourse ? reqCourse.term : 0);

      const startX = fromCol.offsetLeft + from.offsetLeft + from.offsetWidth;
      const startY = fromCol.offsetTop + from.offsetTop + from.offsetHeight / 2;
      const endX = toCol.offsetLeft + to.offsetLeft;
      const endY = toCol.offsetTop + to.offsetTop + to.offsetHeight / 2;

      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      if (termSpan >= 3) {
        const laneY = maxBottom - 16;
        path.setAttribute(
          "d",
          `M ${startX} ${startY} C ${startX + 46} ${startY}, ${startX + 36} ${laneY}, ${startX + 95} ${laneY} L ${endX - 80} ${laneY} C ${endX - 30} ${laneY}, ${endX - 38} ${endY}, ${endX - 6} ${endY}`
        );
      } else {
        const dx = Math.max(38, (endX - startX) * 0.44);
        path.setAttribute("d", `M ${startX} ${startY} C ${startX + dx} ${startY}, ${endX - dx} ${endY}, ${endX - 6} ${endY}`);
      }
      path.classList.add("graph-edge");
      path.dataset.from = reqId;
      path.dataset.to = course.id;
      path.setAttribute("marker-end", "url(#arrow)");
      svg.append(path);
    });
  });

  stage.style.transform = `scale(${graphScale})`;
  scaleWrap.style.width = `${Math.round(stageW * graphScale)}px`;
  scaleWrap.style.height = `${Math.round(maxBottom * graphScale)}px`;

  const zoomLabel = document.querySelector("#zoom-label");
  if (zoomLabel) zoomLabel.textContent = `${Math.round(graphScale * 100)}%`;

  updateCorrelationsHighlights(snapshot, uiState.selectedGraphCourse);
}

export function updateCorrelationsHighlights(snapshot, selectedGraphCourse) {
  const { curriculum, courseById } = snapshot;
  const sel = selectedGraphCourse;
  const ancestors = sel ? getAncestors(sel, courseById) : new Set();
  const descendants = sel ? getDescendants(sel, curriculum.courses) : new Set();

  document.querySelectorAll(".graph-node").forEach((node) => {
    const id = node.dataset.graphCourse;
    node.classList.toggle("is-selected", id === sel);
    node.classList.toggle("is-req-node", Boolean(sel && ancestors.has(id)));
    node.classList.toggle("is-unlock-node", Boolean(sel && descendants.has(id)));
    node.classList.toggle("is-dimmed", Boolean(sel && id !== sel && !ancestors.has(id) && !descendants.has(id)));
  });

  document.querySelectorAll(".graph-edge").forEach((edge) => {
    const from = edge.dataset.from;
    const to = edge.dataset.to;
    const isReqEdge = Boolean(sel && (to === sel || ancestors.has(to)) && ancestors.has(from));
    const isUnlockEdge = Boolean(sel && (from === sel || descendants.has(from)) && descendants.has(to));

    edge.classList.toggle("is-req", isReqEdge);
    edge.classList.toggle("is-unlock", isUnlockEdge);
    edge.classList.toggle("is-dimmed", Boolean(sel && !isReqEdge && !isUnlockEdge));

    if (isReqEdge) edge.setAttribute("marker-end", "url(#arrow-req)");
    else if (isUnlockEdge) edge.setAttribute("marker-end", "url(#arrow-unlock)");
    else edge.setAttribute("marker-end", "url(#arrow)");
  });

  const panel = document.querySelector("#graph-selection");
  if (panel) panel.innerHTML = renderGraphSelectionMarkup(snapshot, sel);
}
