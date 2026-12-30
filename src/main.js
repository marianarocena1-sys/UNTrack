/**
 * Raíz de Composición (Composition Root) — UNTrack
 *
 * Ensambla todas las capas inyectando dependencias concretas:
 *   Data (Catálogos) + Infrastructure (Storage) -> Application (Service) -> Presentation (UI)
 *
 * Para cambiar de localStorage a Firebase/API REST en el futuro,
 * solo hace falta reemplazar `createLocalStorageAdapter` en este archivo.
 */

import { DEFAULT_CURRICULUM_ID, createCurriculumRegistry } from "./data/curricula/index.js";
import { createLocalStorageAdapter } from "./infrastructure/storageAdapter.js";
import { createUNTrackService } from "./application/untrackService.js";
import { createUIController } from "./presentation/controller.js";

const curriculumRegistry = createCurriculumRegistry();
const storage = createLocalStorageAdapter({
  storageKey: "untrack-v2",
  legacyKeys: ["untrack-v1"]
});

const service = createUNTrackService({
  storage,
  curriculumRegistry,
  initialCurriculumId: DEFAULT_CURRICULUM_ID
});

const ui = createUIController({
  service,
  root: document
});

window.__UNTRACK_BOOTED__ = true;
ui.start();

if ("serviceWorker" in navigator && window.location.protocol.startsWith("http")) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}
