import test from "node:test";
import assert from "node:assert/strict";

import { UNPAZ_COMERCIO_ELECTRONICO } from "../src/data/curricula/unpaz-comercio-electronico-191-2022.js";
import { DEFAULT_CURRICULUM_ID, createCurriculumRegistry } from "../src/data/curricula/index.js";
import {
  COURSE_STATUS,
  applyStatusTransition,
  areRequirementsMet,
  buildCourseIndex,
  buildUnlockCountMap,
  findAffectedDependents,
  getAncestors,
  getDescendants
} from "../src/domain/courseRules.js";
import {
  calculateCareerSummary,
  calculateGPA,
  evaluateAchievements,
  getRecommendedNextCourses
} from "../src/domain/analytics.js";
import { sanitizeState } from "../src/domain/stateSchema.js";
import { createMemoryStorageAdapter } from "../src/infrastructure/storageAdapter.js";
import {
  createBackupEnvelope,
  decodeProgressFromHash,
  encodeProgressToHash,
  formatWhatsAppSummary,
  parseBackupEnvelope
} from "../src/infrastructure/shareCodec.js";
import { createUNTrackService } from "../src/application/untrackService.js";

test("Data layer: plan oficial UNPAZ tiene 23 materias y todas las correlativas avanzan de cuatrimestre", () => {
  const { courses } = UNPAZ_COMERCIO_ELECTRONICO;
  assert.equal(courses.length, 23);

  const byId = buildCourseIndex(courses);
  for (const course of courses) {
    for (const reqId of course.requirements) {
      const req = byId.get(reqId);
      assert.ok(req, `Correlativa inexistente ${reqId} en materia ${course.id}`);
      assert.ok(
        req.term < course.term,
        `La correlativa ${req.id} (T${req.term}) debe estar en un cuatrimestre anterior a ${course.id} (T${course.term})`
      );
    }
  }
});

test("Domain layer: bloquea materias con correlativas pendientes y permite aprobar al completarlas", () => {
  const { courses } = UNPAZ_COMERCIO_ELECTRONICO;
  const byId = buildCourseIndex(courses);

  // 10 Investigación de Mercado requiere 03 y 07
  assert.equal(areRequirementsMet(byId.get("10"), {}), false);
  const blocked = applyStatusTransition("10", COURSE_STATUS.IN_PROGRESS, courses, {});
  assert.equal(blocked.ok, false);
  assert.equal(blocked.reason, "MISSING_PREREQUISITES");

  const withPrereqs = { "03": COURSE_STATUS.APPROVED, "07": COURSE_STATUS.APPROVED };
  assert.equal(areRequirementsMet(byId.get("10"), withPrereqs), true);
  const ok = applyStatusTransition("10", COURSE_STATUS.APPROVED, courses, withPrereqs);
  assert.equal(ok.ok, true);
  assert.equal(ok.nextStatuses["10"], COURSE_STATUS.APPROVED);
});

test("Domain layer: modo orientativo con regularizadas habilita cursada solo cuando está activado", () => {
  const { courses } = UNPAZ_COMERCIO_ELECTRONICO;
  const byId = buildCourseIndex(courses);
  const statuses = { "05": COURSE_STATUS.REGULARIZED };

  assert.equal(areRequirementsMet(byId.get("08"), statuses, { allowRegularizedPrereqs: false }), false);
  assert.equal(areRequirementsMet(byId.get("08"), statuses, { allowRegularizedPrereqs: true }), true);
});

test("Domain layer: invalidación en cascada al revertir una materia aprobada", () => {
  const { courses } = UNPAZ_COMERCIO_ELECTRONICO;
  const statuses = {
    "03": COURSE_STATUS.APPROVED,
    "07": COURSE_STATUS.APPROVED,
    "10": COURSE_STATUS.APPROVED,
    "16": COURSE_STATUS.APPROVED,
    "19": COURSE_STATUS.IN_PROGRESS
  };

  const affected = findAffectedDependents("03", COURSE_STATUS.IN_PROGRESS, courses, statuses);
  assert.deepEqual(affected.sort(), ["10", "16", "19"]);

  const res = applyStatusTransition("03", COURSE_STATUS.IN_PROGRESS, courses, statuses);
  assert.equal(res.ok, true);
  assert.equal(res.nextStatuses["10"], COURSE_STATUS.AVAILABLE);
  assert.equal(res.nextStatuses["16"], COURSE_STATUS.AVAILABLE);
  assert.equal(res.nextStatuses["19"], COURSE_STATUS.AVAILABLE);
});

test("Domain layer: grafo de ancestros, descendientes, recomendaciones y GPA", () => {
  const { courses } = UNPAZ_COMERCIO_ELECTRONICO;
  const byId = buildCourseIndex(courses);

  const ancestors21 = getAncestors("21", byId);
  assert.deepEqual([...ancestors21].sort(), ["03", "04", "07", "10", "16", "17"]);

  const desc03 = getDescendants("03", courses);
  assert.equal(desc03.size, 7);

  const unlockMap = buildUnlockCountMap(courses);
  assert.equal(unlockMap.get("03"), 7);
  assert.equal(unlockMap.get("07"), 6);

  const recommended = getRecommendedNextCourses(courses, {}, {}, 2);
  assert.deepEqual(recommended.map((c) => c.id), ["03", "07"]);

  const gpa = calculateGPA(
    courses,
    { "01": COURSE_STATUS.APPROVED, "02": COURSE_STATUS.APPROVED, "03": COURSE_STATUS.IN_PROGRESS },
    { "01": { grade: "8" }, "02": { grade: "10" }, "03": { grade: "4" } }
  );
  assert.equal(gpa.formatted, "9,00");
  assert.equal(gpa.count, 2);
});

test("Domain layer: sanitización descarta IDs inválidos y notas fuera de rango", () => {
  const clean = sanitizeState(
    {
      statuses: { "01": "aprobada", "99": "aprobada", "02": "estado-invalido" },
      details: { "01": { grade: "9.5", note: "OK" }, "02": { grade: "99" } },
      settings: { fontSize: "gigante", darkMode: 1 }
    },
    UNPAZ_COMERCIO_ELECTRONICO
  );

  assert.deepEqual(clean.statuses, { "01": "aprobada" });
  assert.equal(clean.details["01"].grade, "9.5");
  assert.equal(clean.details["02"], undefined);
  assert.equal(clean.settings.fontSize, "medium");
  assert.equal(clean.settings.darkMode, true);
});

test("Infrastructure layer: round-trip de enlace #u=..., respaldo JSON y resumen WhatsApp", () => {
  const state = sanitizeState(
    {
      statuses: { "01": "aprobada", "03": "aprobada", "05": "en-curso" },
      details: { "01": { grade: "9", term: "2025 1C", note: "Cátedra A" } },
      profile: { name: "Sofía", startYear: "2025" }
    },
    UNPAZ_COMERCIO_ELECTRONICO
  );

  const hash = encodeProgressToHash(state);
  const decoded = decodeProgressFromHash(`#u=${hash}`, UNPAZ_COMERCIO_ELECTRONICO);
  assert.equal(decoded.statuses["01"], "aprobada");
  assert.equal(decoded.details["01"].grade, "9");
  assert.equal(decoded.profile.name, "Sofía");

  const envelope = createBackupEnvelope(state, UNPAZ_COMERCIO_ELECTRONICO);
  const parsed = parseBackupEnvelope(JSON.stringify(envelope), UNPAZ_COMERCIO_ELECTRONICO);
  assert.deepEqual(parsed.statuses, state.statuses);

  const wa = formatWhatsAppSummary(UNPAZ_COMERCIO_ELECTRONICO, state);
  assert.match(wa, /2\/23/);
  assert.match(wa, /9,00/);
});

test("Application layer: inyección de dependencias con MemoryStorage y escalabilidad multi-carrera", () => {
  const customCurriculum = {
    ...UNPAZ_COMERCIO_ELECTRONICO,
    id: "otra-carrera-demo",
    degree: "Tecnicatura Demo",
    degreeShort: "Demo",
    years: [1],
    terms: [
      { term: 1, year: 1, label: "1.er cuatrimestre", short: "Año 1 · 1.º C" },
      { term: 2, year: 1, label: "2.º cuatrimestre", short: "Año 1 · 2.º C" }
    ],
    courses: [
      { id: "A1", name: "Intro", year: 1, term: 1, area: "Base", hours: 4, requirements: [] },
      { id: "A2", name: "Avanzada", year: 1, term: 2, area: "Base", hours: 4, requirements: ["A1"] }
    ]
  };

  const registry = createCurriculumRegistry([customCurriculum]);
  assert.equal(registry.list().length, 2);

  const storage = createMemoryStorageAdapter();
  const service = createUNTrackService({
    storage,
    curriculumRegistry: registry,
    initialCurriculumId: "otra-carrera-demo"
  });

  const events = [];
  service.subscribe((snap, meta) => events.push({ pct: snap.summary.percentage, type: meta.type }));

  const res1 = service.updateCourse("A1", COURSE_STATUS.APPROVED, { grade: "10", term: "2026 1C", note: "" });
  assert.equal(res1.ok, true);
  assert.equal(res1.newlyApproved, true);
  assert.equal(res1.completedPercent, 50);

  const snap = service.getSnapshot();
  assert.equal(snap.summary.approved, 1);
  assert.equal(snap.summary.gpa.formatted, "10,00");
  assert.equal(events.length, 1);
  assert.equal(storage.load().statuses.A1, COURSE_STATUS.APPROVED);

  const achievements = evaluateAchievements(customCurriculum, snap.state.statuses);
  assert.equal(achievements.find((a) => a.id === "first-step").unlocked, true);

  // Confirmar que el plan por defecto sigue intacto
  assert.equal(registry.get(DEFAULT_CURRICULUM_ID).courses.length, 23);
  const defaultSummary = calculateCareerSummary(UNPAZ_COMERCIO_ELECTRONICO, {}, {});
  assert.equal(defaultSummary.total, 23);
});
