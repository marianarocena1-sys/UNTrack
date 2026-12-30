/**
 * Capa de Presentación — Controlador UI
 * Conecta eventos del DOM con los casos de uso de `untrackService` y coordina el renderizado.
 */

import {
  createBackupEnvelope,
  decodeProgressFromHash,
  encodeProgressToHash,
  formatInviteMessage,
  formatWhatsAppSummary,
  parseBackupEnvelope
} from "../infrastructure/shareCodec.js";
import { copyToClipboard, downloadJsonFile, readTextFile } from "../infrastructure/browserIO.js";
import { showToast, triggerCelebration } from "./helpers.js";
import { renderHomeView } from "./views/homeView.js";
import { renderPlanView } from "./views/planView.js";
import {
  drawCorrelationsGraph,
  renderCorrelationsView,
  updateCorrelationsHighlights
} from "./views/correlationsView.js";
import { renderProfileView } from "./views/profileView.js";
import {
  openAccessibilityReportDialog,
  openContactDialog,
  openCourseDetailDialog,
  openQuickAddDialog,
  renderOnboardingDialog
} from "./components/dialogs.js";

export function createUIController({ service, root }) {
  const pageContent = root.querySelector("#page-content");
  const subjectDialog = root.querySelector("#subject-dialog");
  const toastRegion = root.querySelector("#toast-region");
  const celebrationLayer = root.querySelector("#celebration-layer");

  const uiState = {
    activePage: "inicio",
    selectedYear: 0,
    activeFilter: "todas",
    searchQuery: "",
    selectedGraphCourse: null,
    graphScale: 1,
    graphOnlyLinked: false,
    onboardingStep: 0,
    lastApprovedId: null,
    pendingSharedState: null
  };

  function updateGlobalChrome(snapshot) {
    const { state, summary } = snapshot;
    document.body.classList.toggle("is-dark", Boolean(state.settings.darkMode));
    document.body.classList.toggle("is-high-contrast", Boolean(state.settings.highContrast));
    document.body.classList.toggle("reduce-motion", Boolean(state.settings.reduceMotion));
    document.documentElement.style.setProperty(
      "--font-scale",
      state.settings.fontSize === "large" ? "1.12" : state.settings.fontSize === "small" ? "0.92" : "1"
    );

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute("content", state.settings.darkMode ? "#0b1220" : "#0f3a66");

    document.querySelectorAll("[data-page]").forEach((btn) => {
      const active = btn.dataset.page === uiState.activePage;
      btn.classList.toggle("is-active", active);
      if (btn.matches(".nav-item, .mobile-nav-item")) {
        btn.setAttribute("aria-current", active ? "page" : "false");
      }
    });

    const avatarButton = document.querySelector(".avatar-button");
    const profileName = state.profile.name.trim();
    if (avatarButton) {
      avatarButton.textContent = (profileName[0] || "E").toUpperCase();
      avatarButton.setAttribute("aria-label", profileName ? `Abrir perfil de ${profileName}` : "Abrir perfil");
    }

    const topProgress = document.querySelector("#topbar-progress");
    if (topProgress) topProgress.textContent = `${summary.percentage}% · ${summary.approved}/${summary.total}`;

    const miniPct = document.querySelector("#rail-progress-pct");
    const miniBar = document.querySelector("#rail-progress-bar");
    const miniCaption = document.querySelector("#rail-progress-caption");
    if (miniPct) miniPct.textContent = `${summary.percentage}%`;
    if (miniBar) miniBar.style.width = `${summary.percentage}%`;
    if (miniCaption) miniCaption.textContent = `${summary.approved} de ${summary.total} aprobadas`;
  }

  function render({ preserveFocus = false } = {}) {
    const snapshot = service.getSnapshot();
    updateGlobalChrome(snapshot);

    const viewRenderers = {
      inicio: () => renderHomeView(snapshot, uiState),
      plan: () => renderPlanView(snapshot, uiState),
      correlativas: () => renderCorrelationsView(snapshot, uiState),
      perfil: () => renderProfileView(snapshot)
    };

    pageContent.innerHTML = (viewRenderers[uiState.activePage] || viewRenderers.inicio)();

    if (!preserveFocus) {
      pageContent.focus({ preventScroll: true });
    }

    if (uiState.lastApprovedId) {
      const card = pageContent.querySelector(`[data-course="${uiState.lastApprovedId}"]`);
      if (card) card.classList.add("pulse-approved");
      uiState.lastApprovedId = null;
    }

    if (uiState.activePage === "correlativas") {
      requestAnimationFrame(() => drawCorrelationsGraph(service.getSnapshot(), uiState));
    }
  }

  function handleCourseUpdate(courseId, nextStatus, detailPatch) {
    const course = service.getCourse(courseId);
    if (!course) return;

    const affected = service.previewAffectedDependents(courseId, nextStatus);
    if (affected.length) {
      const confirmed = window.confirm(
        `Hay ${affected.length} ${affected.length === 1 ? "materia" : "materias"} con avance registrado que dependen de "${course.name}". Si cambiás su estado, volverán a "Por cursar". ¿Continuar?`
      );
      if (!confirmed) return;
    }

    const result = service.updateCourse(courseId, nextStatus, detailPatch);
    if (!result.ok) {
      if (result.reason === "MISSING_PREREQUISITES") {
        showToast(toastRegion, `Primero completá las correlativas de ${course.name}.`);
      }
      return;
    }

    if (subjectDialog.open) subjectDialog.close();
    if (result.newlyApproved) uiState.lastApprovedId = courseId;

    render();

    if (result.storageError) {
      showToast(toastRegion, "No se pudieron guardar los cambios. Revisá el espacio disponible del navegador.");
    } else if (result.newlyApproved) {
      showToast(
        toastRegion,
        result.hitMilestone
          ? `¡Hito desbloqueado! Alcanzaste el ${result.completedPercent}% de tu carrera.`
          : `${course.name}: ¡marcada como aprobada!`
      );
      if (result.hitMilestone && !service.getSnapshot().state.settings.reduceMotion) {
        triggerCelebration(celebrationLayer);
      }
    } else {
      showToast(toastRegion, `Se actualizó "${course.name}".`);
    }
  }

  async function handleCopy(text, successMsg) {
    const ok = await copyToClipboard(text);
    showToast(toastRegion, ok ? successMsg : "No se pudo copiar automáticamente.");
  }

  function bindEvents() {
    document.addEventListener("click", (event) => {
      const target = event.target.closest("button, a");
      if (!target) return;

      if (target.dataset.page) {
        const pageChanged = uiState.activePage !== target.dataset.page;
        uiState.activePage = target.dataset.page;
        render();
        if (pageChanged) requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: "instant" }));
        return;
      }

      if (target.dataset.selectYear !== undefined) {
        uiState.selectedYear = Number(target.dataset.selectYear);
        const pageChanged = uiState.activePage !== "plan";
        uiState.activePage = "plan";
        render();
        if (pageChanged) requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: "instant" }));
        return;
      }

      if (target.dataset.filter) {
        uiState.activeFilter = target.dataset.filter;
        render({ preserveFocus: true });
        return;
      }

      if (target.dataset.pickStatus) {
        const input = subjectDialog.querySelector("#dialog-status-input");
        if (input) input.value = target.dataset.pickStatus;
        subjectDialog.querySelectorAll("[data-pick-status]").forEach((btn) => {
          btn.classList.toggle("is-selected", btn === target);
        });
        return;
      }

      if (target.dataset.course && !target.dataset.action) {
        openCourseDetailDialog(subjectDialog, service.getSnapshot(), target.dataset.course);
        return;
      }

      if (target.dataset.graphCourse) {
        uiState.selectedGraphCourse = uiState.selectedGraphCourse === target.dataset.graphCourse
          ? null
          : target.dataset.graphCourse;
        updateCorrelationsHighlights(service.getSnapshot(), uiState.selectedGraphCourse);
        return;
      }

      if (target.dataset.zoom !== undefined) {
        uiState.graphScale = target.dataset.zoom === "0"
          ? 1
          : Math.max(0.6, Math.min(1.35, Math.round((uiState.graphScale + Number(target.dataset.zoom) * 0.1) * 10) / 10));
        drawCorrelationsGraph(service.getSnapshot(), uiState);
        return;
      }

      if (target.dataset.fontSize) {
        service.updateSetting("fontSize", target.dataset.fontSize);
        render({ preserveFocus: true });
        return;
      }

      const snapshot = service.getSnapshot();
      switch (target.dataset.action) {
        case "open-add":
          openQuickAddDialog(subjectDialog, snapshot);
          break;
        case "close-dialog":
          subjectDialog.close();
          break;
        case "dismiss-welcome":
          service.dismissWelcome();
          render({ preserveFocus: true });
          break;
        case "apply-shared":
          if (uiState.pendingSharedState) {
            service.replaceState(uiState.pendingSharedState);
            uiState.pendingSharedState = null;
            history.replaceState(null, "", window.location.pathname + window.location.search);
            render();
            showToast(toastRegion, "¡Progreso del enlace cargado en este dispositivo!");
          }
          break;
        case "dismiss-shared":
          uiState.pendingSharedState = null;
          history.replaceState(null, "", window.location.pathname + window.location.search);
          render({ preserveFocus: true });
          break;
        case "clear-search":
          uiState.searchQuery = "";
          render({ preserveFocus: true });
          document.querySelector("#plan-search")?.focus();
          break;
        case "clear-filters":
          uiState.searchQuery = "";
          uiState.activeFilter = "todas";
          uiState.selectedYear = 0;
          render({ preserveFocus: true });
          break;
        case "clear-graph-selection":
          uiState.selectedGraphCourse = null;
          updateCorrelationsHighlights(snapshot, null);
          break;
        case "show-relation-list":
          document.querySelector("#relation-list")?.scrollIntoView({ behavior: "smooth", block: "start" });
          break;
        case "copy-whatsapp-summary":
          handleCopy(formatWhatsAppSummary(snapshot.curriculum, snapshot.state), "Resumen copiado. ¡Pegalo en WhatsApp!");
          break;
        case "copy-invite": {
          const url = window.location.protocol.startsWith("http")
            ? `${window.location.origin}${window.location.pathname}`
            : "";
          handleCopy(formatInviteMessage(snapshot.curriculum, url), "Mensaje de invitación copiado para tus compañeros.");
          break;
        }
        case "copy-sync-link": {
          const hash = encodeProgressToHash(snapshot.state);
          const link = `${window.location.href.split("#")[0]}#u=${hash}`;
          handleCopy(link, "Enlace con tu progreso copiado. Abrilo en tu otro dispositivo para sincronizar.");
          break;
        }
        case "export-json": {
          const envelope = createBackupEnvelope(snapshot.state, snapshot.curriculum);
          downloadJsonFile(`untrack-respaldo-${new Date().toISOString().slice(0, 10)}.json`, envelope);
          showToast(toastRegion, "Respaldo descargado en formato JSON.");
          break;
        }
        case "trigger-import":
          document.querySelector("#import-file-input")?.click();
          break;
        case "print-summary":
          window.print();
          break;
        case "replay-onboarding":
          uiState.onboardingStep = 0;
          renderOnboardingDialog(subjectDialog, snapshot.curriculum, 0);
          break;
        case "open-contact":
          openContactDialog(subjectDialog, snapshot);
          break;
        case "report-accessibility":
          openAccessibilityReportDialog(subjectDialog);
          break;
        case "reset-progress":
          if (window.confirm("Se borrarán todas las materias, notas, perfil y preferencias guardadas en este navegador. ¿Querés continuar?")) {
            service.resetAll();
            uiState.selectedYear = 0;
            uiState.activeFilter = "todas";
            uiState.searchQuery = "";
            uiState.selectedGraphCourse = null;
            render();
            showToast(toastRegion, "Se borraron todos tus datos locales.");
          }
          break;
        case "skip-onboarding":
          service.completeOnboarding();
          if (subjectDialog.open) subjectDialog.close();
          break;
        case "next-onboarding":
          if (uiState.onboardingStep < 2) {
            uiState.onboardingStep += 1;
            renderOnboardingDialog(subjectDialog, snapshot.curriculum, uiState.onboardingStep);
          } else {
            service.completeOnboarding();
            if (subjectDialog.open) subjectDialog.close();
          }
          break;
        default:
          break;
      }
    });

    document.addEventListener("input", (event) => {
      if (event.target.id === "plan-search") {
        uiState.searchQuery = event.target.value;
        const pos = event.target.selectionStart;
        render({ preserveFocus: true });
        const input = document.querySelector("#plan-search");
        if (input) {
          input.focus();
          input.setSelectionRange(pos, pos);
        }
      }
    });

    document.addEventListener("change", async (event) => {
      const target = event.target;
      if (target.id === "import-file-input") {
        const file = target.files?.[0];
        target.value = "";
        if (!file) return;
        try {
          const text = await readTextFile(file);
          const parsed = parseBackupEnvelope(text, service.getSnapshot().curriculum);
          service.replaceState(parsed);
          render();
          showToast(toastRegion, "¡Respaldo importado con éxito!");
        } catch {
          showToast(toastRegion, "El archivo seleccionado no es un respaldo válido de UNTrack.");
        }
        return;
      }

      if (target.dataset.action === "toggle-linked-only") {
        uiState.graphOnlyLinked = target.checked;
        render({ preserveFocus: true });
        return;
      }

      if (target.matches("[data-setting]")) {
        const key = target.dataset.setting;
        service.updateSetting(key, target.type === "checkbox" ? target.checked : target.value);
        render({ preserveFocus: true });
      }
    });

    document.addEventListener("submit", (event) => {
      const snapshot = service.getSnapshot();

      if (event.target.id === "course-detail-form") {
        event.preventDefault();
        const formData = new FormData(event.target);
        handleCourseUpdate(event.target.dataset.courseId, String(formData.get("status")), {
          grade: String(formData.get("grade") || ""),
          term: String(formData.get("term") || ""),
          note: String(formData.get("note") || "")
        });
        return;
      }

      if (event.target.id === "quick-add-form") {
        event.preventDefault();
        const formData = new FormData(event.target);
        const courseId = String(formData.get("courseId"));
        const prev = service.getCourseDetail(courseId);
        handleCourseUpdate(courseId, String(formData.get("status")), {
          ...prev,
          grade: String(formData.get("grade") || prev.grade || "")
        });
        return;
      }

      if (event.target.id === "profile-form") {
        event.preventDefault();
        const formData = new FormData(event.target);
        service.updateProfile({
          name: String(formData.get("name") || ""),
          startYear: String(formData.get("startYear") || new Date().getFullYear())
        });
        render({ preserveFocus: true });
        showToast(toastRegion, "Tu perfil se guardó en este dispositivo.");
        return;
      }

      if (event.target.id === "accessibility-form") {
        event.preventDefault();
        const msg = subjectDialog.querySelector("#report-message").value.trim();
        if (!msg) return;
        subjectDialog.close();
        window.location.href = `mailto:${snapshot.curriculum.contactEmail}?subject=${encodeURIComponent("Reporte de accesibilidad UNTrack")}&body=${encodeURIComponent(msg)}`;
        return;
      }

      if (event.target.id === "contact-form") {
        event.preventDefault();
        const formData = new FormData(event.target);
        const body = [
          `Nombre: ${String(formData.get("name") || "").trim()}`,
          `Correo: ${String(formData.get("email") || "").trim()}`,
          "",
          String(formData.get("message") || "").trim()
        ].join("\n");
        subjectDialog.close();
        window.location.href = `mailto:${snapshot.curriculum.contactEmail}?subject=${encodeURIComponent(`Consulta ${snapshot.curriculum.degreeShort} ${snapshot.curriculum.institution}`)}&body=${encodeURIComponent(body)}`;
      }
    });

    subjectDialog.addEventListener("click", (event) => {
      if (event.target === subjectDialog) subjectDialog.close();
    });

    window.addEventListener("resize", () => {
      if (uiState.activePage === "correlativas") {
        drawCorrelationsGraph(service.getSnapshot(), uiState);
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "/" && !event.ctrlKey && !event.metaKey && !subjectDialog.open) {
        const active = document.activeElement;
        if (active && ["INPUT", "TEXTAREA", "SELECT"].includes(active.tagName)) return;
        if (uiState.activePage === "plan") {
          event.preventDefault();
          document.querySelector("#plan-search")?.focus();
        }
      }
    });
  }

  return {
    start() {
      const snapshot = service.getSnapshot();
      uiState.pendingSharedState = decodeProgressFromHash(
        window.location.hash,
        snapshot.curriculum,
        snapshot.state.settings
      );
      bindEvents();
      render();
      if (!uiState.pendingSharedState && service.shouldShowOnboarding()) {
        uiState.onboardingStep = 0;
        renderOnboardingDialog(subjectDialog, snapshot.curriculum, 0);
      }
    }
  };
}
