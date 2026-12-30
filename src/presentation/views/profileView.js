/**
 * Capa de Presentación — Vista de Perfil, Accesibilidad, Respaldo y Compartir
 */

import { ICONS } from "../icons.js";
import { escapeHtml } from "../helpers.js";

export function renderProfileView(snapshot) {
  const { state, curriculum, achievements } = snapshot;
  const unlocked = achievements.filter((b) => b.unlocked).length;
  const currentYear = new Date().getFullYear();

  return `<section aria-labelledby="profile-title">
    <div class="page-heading">
      <div>
        <p class="eyebrow">Tu espacio personal</p>
        <h1 id="profile-title">Mi perfil y respaldo</h1>
        <p class="subheading">Configurá accesibilidad, guardá copias de tu progreso o compartí UNTrack con tus compañeros.</p>
      </div>
    </div>

    <div class="profile-grid">
      <section class="profile-card card" aria-labelledby="student-title">
        <div class="profile-head">
          <span class="profile-avatar" aria-hidden="true">${escapeHtml((state.profile.name.trim()[0] || "E").toUpperCase())}</span>
          <div>
            <h2 id="student-title">${state.profile.name.trim() ? escapeHtml(state.profile.name.trim()) : `Estudiante ${escapeHtml(curriculum.institution)}`}</h2>
            <p>${escapeHtml(curriculum.degree)} · Ingreso ${escapeHtml(state.profile.startYear)}</p>
          </div>
        </div>
        <form id="profile-form" class="form-grid">
          <div class="field">
            <label for="student-name">Nombre o apodo (opcional)</label>
            <input id="student-name" name="name" maxlength="50" autocomplete="given-name" value="${escapeHtml(state.profile.name)}" placeholder="¿Cómo querés que te saludemos?">
          </div>
          <div class="field">
            <label for="start-year">Año de ingreso a la ${escapeHtml(curriculum.institution)}</label>
            <select id="start-year" name="startYear">
              ${Array.from({ length: 12 }, (_, idx) => currentYear - idx)
                .map((y) => `<option value="${y}" ${String(y) === String(state.profile.startYear) ? "selected" : ""}>${y}</option>`)
                .join("")}
            </select>
          </div>
          <button class="button button-primary" type="submit">Guardar perfil</button>
        </form>
      </section>

      <section class="profile-card card" aria-labelledby="settings-title">
        <h2 id="settings-title">Accesibilidad y preferencias</h2>
        <div class="setting-row">
          <span><strong>Modo oscuro</strong><small>Paleta descansada con alto contraste para estudiar de noche.</small></span>
          <input class="switch" type="checkbox" role="switch" data-setting="darkMode" aria-label="Activar modo oscuro" ${state.settings.darkMode ? "checked" : ""}>
        </div>
        <div class="setting-row">
          <span><strong>Alto contraste (WCAG AAA)</strong><small>Refuerza bordes, etiquetas y contraste de texto.</small></span>
          <input class="switch" type="checkbox" role="switch" data-setting="highContrast" aria-label="Activar alto contraste" ${state.settings.highContrast ? "checked" : ""}>
        </div>
        <div class="setting-row">
          <span><strong>Tamaño de fuente</strong><small>Ajustá toda la interfaz a tu comodidad visual.</small></span>
          <div class="segmented" role="group" aria-label="Tamaño de texto">
            ${[["small", "A−"], ["medium", "A"], ["large", "A+"]].map(([size, label]) => `
              <button type="button" class="${state.settings.fontSize === size ? "is-active" : ""}" data-font-size="${size}" aria-pressed="${state.settings.fontSize === size}">${label}</button>
            `).join("")}
          </div>
        </div>
        <div class="setting-row">
          <span><strong>Habilitar cursada con regularizadas</strong><small>Modo orientativo: permite simular cursadas con finales pendientes.</small></span>
          <input class="switch" type="checkbox" role="switch" data-setting="allowRegularizedPrereqs" aria-label="Habilitar cursada con materias regularizadas" ${state.settings.allowRegularizedPrereqs ? "checked" : ""}>
        </div>
        <div class="setting-row">
          <span><strong>Reducir animaciones</strong><small>Desactiva confeti y transiciones de movimiento.</small></span>
          <input class="switch" type="checkbox" role="switch" data-setting="reduceMotion" aria-label="Reducir animaciones" ${state.settings.reduceMotion ? "checked" : ""}>
        </div>
        <button class="button button-sm button-outline" style="margin-top:10px" type="button" data-action="report-accessibility">Reportar problema de accesibilidad</button>
      </section>

      <section class="profile-card profile-card-wide card" aria-labelledby="sync-title">
        <div class="section-heading" style="margin:0 0 6px">
          <div>
            <h2 id="sync-title">Respaldo, sincronización y compartir con compañeros</h2>
            <p class="subheading">No necesitás cuenta: llevá tu progreso del celular a la compu o pasale la app al grupo de cursada.</p>
          </div>
        </div>
        <div class="share-actions">
          <button class="button button-outline" type="button" data-action="copy-whatsapp-summary">${ICONS.share} Copiar mi avance para WhatsApp</button>
          <button class="button button-outline" type="button" data-action="copy-sync-link">${ICONS.link} Copiar enlace con mi progreso</button>
          <button class="button button-outline" type="button" data-action="export-json">${ICONS.download} Descargar respaldo (.json)</button>
          <button class="button button-outline" type="button" data-action="trigger-import">${ICONS.upload} Importar respaldo (.json)</button>
          <button class="button button-outline" type="button" data-action="print-summary">${ICONS.print} Imprimir / Guardar PDF</button>
          <button class="button button-accent" type="button" data-action="copy-invite">${ICONS.sparkle} Copiar mensaje para compañeros</button>
        </div>
        <input id="import-file-input" type="file" accept="application/json,.json" class="sr-only" aria-label="Importar archivo de respaldo JSON">
        <p class="data-note">Tus datos se guardan solo en tu dispositivo (cumpliendo buenas prácticas de privacidad y la Ley 25.326). Al usar "Copiar enlace con mi progreso", el estado viaja únicamente dentro del enlace que vos elegís compartir.</p>
      </section>

      <section class="profile-card card" aria-labelledby="achievements-title">
        <div class="section-heading" style="margin:0 0 12px">
          <div>
            <h2 id="achievements-title">Tus logros</h2>
            <p class="subheading tabular">${unlocked} de ${achievements.length} insignias desbloqueadas</p>
          </div>
        </div>
        <div class="badge-list">
          ${achievements.map((item) => `
            <div class="badge-item ${item.unlocked ? "is-unlocked" : ""}">
              <span class="badge-icon" aria-hidden="true">${item.unlocked ? ICONS.award : ICONS.lock}</span>
              <span>
                <strong>${escapeHtml(item.title)}</strong>
                <small>${escapeHtml(item.description)}</small>
              </span>
            </div>`).join("")}
        </div>
      </section>

      <section class="profile-card card" aria-labelledby="help-title">
        <h2 id="help-title">Ayuda, documentación y contacto</h2>
        <div class="help-list">
          <details>
            <summary>¿Cómo se calcula el progreso y el promedio?</summary>
            <p>El porcentaje cuenta únicamente materias marcadas como <strong>Aprobadas</strong> sobre el total de ${curriculum.courses.length} materias. El promedio se calcula con las notas que cargues en tus materias aprobadas.</p>
          </details>
          <details>
            <summary>¿Qué diferencia hay entre En curso y Regularizada?</summary>
            <p><strong>En curso</strong> indica las materias que estás cursando este cuatrimestre (y suma tus horas semanales). <strong>Regularizada</strong> sirve para llevar registro de materias ya cursadas con examen final pendiente.</p>
          </details>
          <details>
            <summary>¿Cómo paso mis datos a otro dispositivo?</summary>
            <p>Usá <strong>Copiar enlace con mi progreso</strong> (mandátelo por WhatsApp y abrilo desde tu celu o compu) o descargá un archivo <strong>.json</strong> y luego importalo.</p>
          </details>
          <details>
            <summary>¿UNTrack reemplaza al SIU Guaraní?</summary>
            <p>No. Es una herramienta de organización creada para estudiantes de ${escapeHtml(curriculum.degreeShort)}. Verificá inscripciones, mesas y correlatividades oficiales en SIU Guaraní y en la ${escapeHtml(curriculum.institution)}.</p>
          </details>
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:14px">
          <a class="button button-sm button-outline" href="${escapeHtml(curriculum.pdfPlanUrl)}" target="_blank" rel="noreferrer">Plan oficial ${escapeHtml(curriculum.resolution)} ${ICONS.external}</a>
          <button class="button button-sm button-outline" type="button" data-action="open-contact">Contactar ${escapeHtml(curriculum.department)}</button>
          <button class="button button-sm button-outline" type="button" data-action="replay-onboarding">Ver guía rápida</button>
        </div>

        <div style="margin-top:16px;padding-top:14px;border-top:1px solid var(--line)">
          <button class="button button-sm button-danger" type="button" data-action="reset-progress">Borrar todos mis datos locales</button>
        </div>
      </section>
    </div>
  </section>`;
}
