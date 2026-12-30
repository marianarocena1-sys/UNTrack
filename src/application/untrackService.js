/**
 * Capa de Aplicación — Servicio Principal de UNTrack (Casos de Uso + Store Reactivo)
 *
 * Orquesta las reglas puras del Dominio y los adaptadores de Infraestructura
 * mediante Inyección de Dependencias. No accede directamente al DOM.
 */

import {
  COURSE_STATUS,
  applyStatusTransition,
  buildCourseIndex,
  buildUnlockCountMap,
  findAffectedDependents,
  getCourseStatus
} from "../domain/courseRules.js";
import {
  calculateCareerSummary,
  evaluateAchievements,
  getCoursesByStatus,
  getMilestoneThresholds,
  getRecommendedNextCourses,
  percent
} from "../domain/analytics.js";
import {
  createDefaultState,
  sanitizeCourseDetail,
  sanitizeState
} from "../domain/stateSchema.js";

export function createUNTrackService({ storage, curriculumRegistry, initialCurriculumId }) {
  const listeners = new Set();
  const initialRaw = storage.load();
  const activeCurriculumId = initialRaw?.curriculumId || initialCurriculumId;
  let curriculum = curriculumRegistry.get(activeCurriculumId);
  let courseById = buildCourseIndex(curriculum.courses);
  let unlockCountById = buildUnlockCountMap(curriculum.courses);
  let state = initialRaw ? sanitizeState(initialRaw, curriculum) : createDefaultState(curriculum.id);

  function notify(eventMeta = {}) {
    for (const listener of listeners) {
      listener(getSnapshot(), eventMeta);
    }
  }

  function persist() {
    return storage.save(state);
  }

  function getRuleOptions() {
    return { allowRegularizedPrereqs: Boolean(state.settings.allowRegularizedPrereqs) };
  }

  function getSnapshot() {
    const options = getRuleOptions();
    return {
      state,
      curriculum,
      curricula: curriculumRegistry.list(),
      courseById,
      unlockCountById,
      ruleOptions: options,
      summary: calculateCareerSummary(curriculum, state.statuses, state.details, options),
      achievements: evaluateAchievements(curriculum, state.statuses),
      recommended: getRecommendedNextCourses(curriculum.courses, state.statuses, options, 4)
    };
  }

  return {
    getSnapshot,

    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },

    getCourse(courseId) {
      return courseById.get(courseId) || null;
    },

    getCourseDetail(courseId) {
      return state.details[courseId] || { grade: "", term: "", note: "" };
    },

    previewAffectedDependents(courseId, nextStatus) {
      return findAffectedDependents(courseId, nextStatus, curriculum.courses, state.statuses, getRuleOptions());
    },

    updateCourse(courseId, nextStatus, detailPatch = null) {
      const course = courseById.get(courseId);
      if (!course) return { ok: false, reason: "INVALID_COURSE" };

      const prevStatus = getCourseStatus(state.statuses, courseId);
      const prevApproved = getCoursesByStatus(curriculum.courses, state.statuses, COURSE_STATUS.APPROVED).length;

      const transition = applyStatusTransition(
        courseId,
        nextStatus,
        curriculum.courses,
        state.statuses,
        getRuleOptions()
      );
      if (!transition.ok) return transition;

      const nextDetails = { ...state.details };
      if (detailPatch !== null) {
        const clean = sanitizeCourseDetail(detailPatch);
        if (clean.grade || clean.term || clean.note) {
          nextDetails[courseId] = clean;
        } else {
          delete nextDetails[courseId];
        }
      }

      state = {
        ...state,
        statuses: transition.nextStatuses,
        details: nextDetails
      };
      const saveResult = persist();

      const nextApproved = getCoursesByStatus(curriculum.courses, state.statuses, COURSE_STATUS.APPROVED).length;
      const newlyApproved = nextStatus === COURSE_STATUS.APPROVED && prevStatus !== COURSE_STATUS.APPROVED;
      const milestones = getMilestoneThresholds(curriculum.courses.length);
      const hitMilestone = newlyApproved && milestones.includes(nextApproved) && nextApproved !== prevApproved;

      notify({ type: "COURSE_UPDATED", courseId, newlyApproved, hitMilestone });

      return {
        ok: true,
        course,
        newlyApproved,
        hitMilestone,
        completedPercent: percent(nextApproved, curriculum.courses.length),
        invalidatedIds: transition.invalidatedIds,
        storageError: !saveResult.ok
      };
    },

    updateProfile({ name, startYear }) {
      state = {
        ...state,
        profile: {
          name: String(name || "").trim().slice(0, 50),
          startYear: String(startYear || new Date().getFullYear())
        }
      };
      const saveResult = persist();
      notify({ type: "PROFILE_UPDATED" });
      return { ok: true, storageError: !saveResult.ok };
    },

    updateSetting(key, value) {
      if (!(key in state.settings)) return { ok: false };
      state = {
        ...state,
        settings: {
          ...state.settings,
          [key]: key === "fontSize"
            ? (["small", "medium", "large"].includes(value) ? value : "medium")
            : Boolean(value)
        }
      };
      const saveResult = persist();
      notify({ type: "SETTING_UPDATED", key });
      return { ok: true, storageError: !saveResult.ok };
    },

    dismissWelcome() {
      state = { ...state, dismissedWelcome: true };
      persist();
      notify({ type: "WELCOME_DISMISSED" });
    },

    shouldShowOnboarding() {
      return !state.onboardingComplete && !storage.getSessionFlag("untrack-onboarding-seen");
    },

    completeOnboarding() {
      state = { ...state, onboardingComplete: true };
      persist();
      storage.setSessionFlag("untrack-onboarding-seen", true);
      notify({ type: "ONBOARDING_COMPLETED" });
    },

    replaceState(nextRawState) {
      const targetCurriculum = curriculumRegistry.get(nextRawState?.curriculumId || curriculum.id);
      curriculum = targetCurriculum;
      courseById = buildCourseIndex(curriculum.courses);
      unlockCountById = buildUnlockCountMap(curriculum.courses);
      state = sanitizeState(nextRawState, curriculum);
      const saveResult = persist();
      notify({ type: "STATE_REPLACED" });
      return { ok: true, storageError: !saveResult.ok };
    },

    resetAll() {
      storage.clear();
      state = {
        ...createDefaultState(curriculum.id),
        onboardingComplete: true
      };
      persist();
      notify({ type: "STATE_RESET" });
    }
  };
}
