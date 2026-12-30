/**
 * Capa de Presentación — Vista de Inicio (Home)
 */

import { ICONS } from "../icons.js";
import { escapeHtml } from "../helpers.js";

export function renderHomeView(snapshot, uiState) {
  const { state, curriculum, summary, recommended, unlockCountById } = snapshot;
  const name = state.profile.name.trim();
  const circumference = 326.7;
  const offset = circumference - (summary.percentage / 100) * circumference;

  const yearCards = summary.byYear.map((stats) => {
    const termsInYear = curriculum.terms.filter((t) => t.year === stats.year);
    const termLabel = termsInYear.length === 1 ? termsInYear[0].label.split("·")[0].trim() : `${termsInYear.length} cuatrimestres`;
    return `<button class="year-card card" type="button" data-select-year="${stats.year}" aria-label="Ver Año ${stats.year}: ${stats.approved} de ${stats.courses.length} materias aprobadas">
      <div class="year-topline">
        <div><h3>Año ${stats.year}</h3><small class="subheading">${escapeHtml(termLabel)}</small></div>
        <span class="year-count tabular">${stats.approved}/${stats.courses.length}</span>
      </div>
      <div class="year-progress-label"><span>Progreso del año</span><span class="tabular">${stats.percentage}%</span></div>
      <div class="bar-track" role="progressbar" aria-label="Progreso del Año ${stats.year}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${stats.percentage}">
        <div class="bar-fill" style="width:${stats.percentage}%"></div>
      </div>
      <div class="year-footer">
        <span>${stats.inProgress} en curso${stats.regularized ? ` · ${stats.regularized} reg.` : ""}</span>
        <span class="year-cta">Ver materias →</span>
      </div>
    </button>`;
  }).join("");

  const nextCardsHtml = recommended.length
    ? `<div class="next-grid">${recommended.map((course) => {
        const unlocks = unlockCountById.get(course.id) || 0;
        const termMeta = curriculum.terms.find((t) => t.term === course.term);
        return `<button class="next-card card" type="button" data-course="${course.id}" aria-label="${escapeHtml(course.name)}, Disponible. Abrir detalle.">
          <span class="subject-code tabular" aria-hidden="true">${course.id}</span>
          <span class="next-copy">
            <strong>${escapeHtml(course.name)}</strong>
            <small>Año ${course.year} · ${escapeHtml(termMeta?.label || "")} · ${course.hours} h/sem</small>
            <span class="next-badges">
              ${unlocks > 0 ? `<span class="tag tag-impact">${ICONS.sparkle} Destraba ${unlocks} ${unlocks === 1 ? "materia" : "materias"}</span>` : `<span class="tag">Sin bloqueos posteriores</span>`}
              <span class="tag">${escapeHtml(course.area)}</span>
            </span>
          </span>
          <span class="year-cta" aria-hidden="true">${ICONS.arrowRight}</span>
        </button>`;
      }).join("")}</div>`
    : `<div class="empty-state">${summary.approved === summary.total
        ? `¡Felicitaciones! Completaste las ${summary.total} materias del plan de ${escapeHtml(curriculum.degreeShort)}.`
        : "No quedan materias disponibles sin iniciar. Actualizá tus materias en curso o regularizadas para destrabar las siguientes."}</div>`;

  const sharedBanner = uiState.pendingSharedState
    ? `<div class="shared-banner" role="region" aria-label="Progreso compartido detectado">
        <div>
          <strong>Se detectó un enlace con progreso guardado</strong>
          <p>Incluye ${Object.values(uiState.pendingSharedState.statuses).filter((s) => s === "aprobada").length} materias aprobadas. ¿Querés cargarlo en este dispositivo?</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="button button-sm button-primary" type="button" data-action="apply-shared">Cargar progreso</button>
          <button class="button button-sm button-outline" type="button" data-action="dismiss-shared">Ignorar</button>
        </div>
      </div>`
    : "";

  return `<section aria-labelledby="home-title">
    ${sharedBanner}
    ${!state.dismissedWelcome ? `<div class="welcome-card">
      <div>
        <strong>Bienvenido/a a UNTrack · ${escapeHtml(curriculum.degreeShort)} ${escapeHtml(curriculum.institution)}</strong>
        <p>Registrá tus materias aprobadas, en curso o regularizadas, calculá tu promedio y visualizá qué correlativas destraban más rápido tu carrera.</p>
      </div>
      <button class="icon-button" type="button" data-action="dismiss-welcome" aria-label="Cerrar bienvenida">×</button>
    </div>` : ""}

    <div class="hero-card">
      <div class="hero-copy">
        <p class="hero-kicker">${escapeHtml(curriculum.institution)} · ${escapeHtml(curriculum.degreeShort)}</p>
        <h1 id="home-title">${name ? `¡Hola, ${escapeHtml(name)}!` : "Tu carrera, clara y a tu ritmo."}</h1>
        <p>Plan oficial de ${summary.total} materias (${escapeHtml(curriculum.resolution)}). Seguí tu avance cuatrimestre a cuatrimestre y planificá tu próxima inscripción.</p>
        <div class="hero-actions">
          <button class="button button-light" type="button" data-action="open-add">${ICONS.plus} Registrar materia</button>
          <button class="button button-ghost" type="button" data-page="plan">Ver plan de estudios ${ICONS.arrowRight}</button>
        </div>
      </div>
      <div class="progress-wrap">
        <svg class="progress-ring" viewBox="0 0 120 120" role="img" aria-label="Carrera completada: ${summary.percentage} por ciento">
          <circle class="progress-track" cx="60" cy="60" r="52"></circle>
          <circle class="progress-value" cx="60" cy="60" r="52" style="stroke-dashoffset:${offset}"></circle>
          <g class="ring-text">
            <text class="progress-number tabular" x="60" y="57">${summary.percentage}%</text>
            <text class="progress-copy" x="60" y="73">COMPLETADO</text>
          </g>
        </svg>
        <span class="ring-caption tabular">${summary.approved} de ${summary.total} aprobadas</span>
        <span class="ring-subcaption tabular">~${summary.estimatedHours} / ${summary.officialHours} horas</span>
      </div>
    </div>

    <div class="metric-grid" aria-label="Resumen de cursada">
      <div class="metric-card card">
        <span class="metric-icon green">${ICONS.check}</span>
        <div>
          <strong class="metric-value tabular">${summary.approved}<span>/${summary.total}</span></strong>
          <span class="metric-label">Materias aprobadas</span>
        </div>
      </div>
      <div class="metric-card card">
        <span class="metric-icon blue">${ICONS.clock}</span>
        <div>
          <strong class="metric-value tabular">${summary.inProgress}</strong>
          <span class="metric-label">En curso · ${summary.weeklyHours} h/sem</span>
        </div>
      </div>
      <div class="metric-card card">
        <span class="metric-icon amber">${ICONS.bookmark}</span>
        <div>
          <strong class="metric-value tabular">${summary.regularized}</strong>
          <span class="metric-label">Finales pendientes</span>
        </div>
      </div>
      <div class="metric-card card">
        <span class="metric-icon">${ICONS.award}</span>
        <div>
          <strong class="metric-value tabular">${summary.gpa ? summary.gpa.formatted : "—"}</strong>
          <span class="metric-label">${summary.gpa ? `Promedio (${summary.gpa.count} ${summary.gpa.count === 1 ? "nota" : "notas"})` : "Promedio (cargá notas)"}</span>
        </div>
      </div>
    </div>

    <div class="section-heading">
      <div>
        <h2>Tu avance por año</h2>
        <p class="subheading">Podés cursar materias de cualquier año mientras cumplas sus correlatividades.</p>
      </div>
      <button class="text-link" type="button" data-page="plan">Ver las ${summary.total} materias ${ICONS.arrowRight}</button>
    </div>
    <div class="year-grid">${yearCards}</div>

    <div class="section-heading">
      <div>
        <h2>Recomendadas para tu próximo cuatrimestre</h2>
        <p class="subheading">Priorizadas según cuántas materias posteriores destraban en el plan.</p>
      </div>
      <button class="text-link" type="button" data-page="correlativas">Explorar mapa completo ${ICONS.arrowRight}</button>
    </div>
    ${nextCardsHtml}

    <details class="career-info-card card">
      <summary>
        <span>Sobre la ${escapeHtml(curriculum.degree)} (${escapeHtml(curriculum.institution)})</span>
        ${ICONS.chevron}
      </summary>
      <div class="career-info-grid">
        <div>
          <h3>Alcance del título</h3>
          <p>${escapeHtml(curriculum.scope)}</p>
        </div>
        <div>
          <h3>Perfil del egresado</h3>
          <p>${escapeHtml(curriculum.graduateProfile)}</p>
        </div>
      </div>
      <div class="career-facts">
        <span class="tag">Título: ${escapeHtml(curriculum.degreeTitle)}</span>
        <span class="tag">Duración: ${escapeHtml(curriculum.durationLabel)}</span>
        <span class="tag">Carga total: ${curriculum.officialHours} hs</span>
        <span class="tag">Modalidad: ${escapeHtml(curriculum.modality)}</span>
      </div>
    </details>

    <p class="data-note">Tu progreso se guarda localmente en este navegador (sin cuenta ni envío de datos a servidores). Podés exportar tu respaldo o generar un enlace de sincronización desde <strong>Perfil y compartir</strong>. UNTrack no reemplaza la información oficial de SIU Guaraní ni las confirmaciones de la ${escapeHtml(curriculum.institution)}.</p>
  </section>`;
}
