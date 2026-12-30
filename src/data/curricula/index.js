/**
 * Capa de Datos — Registro de Planes de Estudio (Multi-carrera / Multi-universidad)
 * Permite escalar UNTrack a nuevas tecnicaturas o licenciaturas sin modificar el dominio ni la UI.
 */

import { UNPAZ_COMERCIO_ELECTRONICO } from "./unpaz-comercio-electronico-191-2022.js";

const REGISTRY = new Map([
  [UNPAZ_COMERCIO_ELECTRONICO.id, UNPAZ_COMERCIO_ELECTRONICO]
]);

export const DEFAULT_CURRICULUM_ID = UNPAZ_COMERCIO_ELECTRONICO.id;

export function createCurriculumRegistry(extraCurricula = []) {
  const map = new Map(REGISTRY);
  for (const curriculum of extraCurricula) {
    if (curriculum?.id) map.set(curriculum.id, curriculum);
  }
  return {
    list() {
      return Array.from(map.values());
    },
    get(id) {
      return map.get(id) || map.get(DEFAULT_CURRICULUM_ID);
    },
    register(curriculum) {
      if (!curriculum?.id || !Array.isArray(curriculum.courses)) {
        throw new Error("Plan de estudios inválido: requiere id y lista de materias.");
      }
      map.set(curriculum.id, curriculum);
    }
  };
}
