/**
 * Capa de Infraestructura — Adaptadores de Persistencia (StoragePort)
 *
 * Contrato StoragePort:
 *   - load(): object | null
 *   - save(state): { ok: boolean, error?: Error }
 *   - clear(): void
 *   - getSessionFlag(key): boolean
 *   - setSessionFlag(key, value): void
 *
 * Para migrar en el futuro a Firestore, IndexedDB o API REST,
 * creá un nuevo adaptador con esta misma interfaz e inyectalo en `src/main.js`.
 */

export function createLocalStorageAdapter({
  storageKey = "untrack-v2",
  legacyKeys = ["untrack-v1"]
} = {}) {
  return {
    load() {
      try {
        let raw = window.localStorage.getItem(storageKey);
        if (!raw) {
          for (const legacyKey of legacyKeys) {
            raw = window.localStorage.getItem(legacyKey);
            if (raw) break;
          }
        }
        return raw ? JSON.parse(raw) : null;
      } catch (error) {
        console.error("UNTrack StorageAdapter: error al leer localStorage.", error);
        return null;
      }
    },

    save(state) {
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(state));
        return { ok: true };
      } catch (error) {
        console.error("UNTrack StorageAdapter: error al guardar en localStorage.", error);
        return { ok: false, error };
      }
    },

    clear() {
      try {
        window.localStorage.removeItem(storageKey);
        for (const legacyKey of legacyKeys) {
          window.localStorage.removeItem(legacyKey);
        }
      } catch (error) {
        console.error("UNTrack StorageAdapter: error al limpiar localStorage.", error);
      }
    },

    getSessionFlag(key) {
      try {
        return Boolean(window.sessionStorage.getItem(key));
      } catch {
        return false;
      }
    },

    setSessionFlag(key, value) {
      try {
        window.sessionStorage.setItem(key, value ? "true" : "");
      } catch {
        // Ignorar en navegadores con sessionStorage restringido
      }
    }
  };
}

/**
 * Adaptador en memoria para pruebas unitarias (Node.js) o modo efímero.
 */
export function createMemoryStorageAdapter(initialData = null) {
  let store = initialData ? structuredClone(initialData) : null;
  const session = new Map();

  return {
    load() {
      return store ? structuredClone(store) : null;
    },
    save(state) {
      store = structuredClone(state);
      return { ok: true };
    },
    clear() {
      store = null;
    },
    getSessionFlag(key) {
      return Boolean(session.get(key));
    },
    setSessionFlag(key, value) {
      session.set(key, Boolean(value));
    }
  };
}
