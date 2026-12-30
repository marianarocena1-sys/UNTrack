# Arquitectura en Capas — UNTrack

UNTrack está organizado bajo una **Arquitectura en Capas con Inversión de Dependencias** (sin frameworks ni dependencias externas), diseñada para que el proyecto sea **fácil de mantener, probar automáticamente y escalar** a nuevas carreras, universidades o almacenamiento en la nube.

---

## Diagrama de Capas y Dirección de Dependencias

```mermaid
flowchart TD
    Root["Composition Root<br/>src/main.js"]
    Pres["Capa de Presentación (UI)<br/>src/presentation/"]
    App["Capa de Aplicación (Casos de Uso)<br/>src/application/untrackService.js"]
    Dom["Capa de Dominio (Reglas Puras)<br/>src/domain/"]
    Infra["Capa de Infraestructura (Adaptadores)<br/>src/infrastructure/"]
    Data["Capa de Datos (Catálogos de Planes)<br/>src/data/curricula/"]

    Root --> Pres
    Root --> App
    Root --> Infra
    Root --> Data

    Pres --> App
    Pres --> Dom
    Pres --> Infra
    App --> Dom
    Infra --> Dom
```

**Regla de oro de dependencias:**
- La **Capa de Dominio (`src/domain/`)** es 100% JavaScript puro: **no importa nada del DOM, `localStorage`, ni de la UI**. Por eso puede probarse directamente en Node.js y reutilizarse en una futura app móvil o backend.
- La **Capa de Aplicación (`src/application/`)** recibe sus dependencias (`storage`, `curriculumRegistry`) por **inyección de dependencias** desde `src/main.js`.

---

## Estructura de Carpetas

```text
APP_UNTrack/
├── index.html                           # Punto de entrada web (carga src/main.js vía ES Modules)
├── styles.css                           # Sistema de diseño, temas claro/oscuro/alto contraste e impresión
├── manifest.json                        # Manifiesto PWA para instalar en pantalla de inicio
├── UNTrack-portable.html                # Versión autocontenida (1 solo archivo offline para WhatsApp)
├── package.json                         # Scripts de prueba y compilación portable (0 dependencias)
├── scripts/
│   └── build-portable.mjs               # Compila src/ -> UNTrack-portable.html
├── tests/
│   └── untrack.test.mjs                 # Pruebas unitarias automatizadas (Node.js)
└── src/
    ├── main.js                          # Composition Root (ensambla las capas)
    ├── data/
    │   └── curricula/
    │       ├── index.js                 # Registro extensible de carreras (CurriculumRegistry)
    │       └── unpaz-comercio-electronico-191-2022.js
    ├── domain/
    │   ├── courseRules.js               # Correlatividades, grafo de ancestros/descendientes, cascada
    │   ├── analytics.js                 # Progreso, promedio (GPA), recomendaciones por impacto y logros
    │   └── stateSchema.js               # Esquema de estado, valores por defecto y sanitización
    ├── infrastructure/
    │   ├── storageAdapter.js            # StoragePort: LocalStorageAdapter y MemoryStorageAdapter
    │   ├── shareCodec.js                # Enlace #u=..., respaldo JSON y formato para WhatsApp
    │   └── browserIO.js                 # Portapapeles y lectura/descarga de archivos
    ├── application/
    │   └── untrackService.js            # Store reactivo y casos de uso (updateCourse, resetAll, etc.)
    └── presentation/
        ├── icons.js                     # Íconos SVG inline
        ├── helpers.js                   # Helpers visuales, escapeHtml, toasts y confeti
        ├── controller.js                # Enlace de eventos DOM <-> untrackService
        ├── components/
        │   └── dialogs.js               # Modales de materia, registro rápido, contacto y onboarding
        └── views/
            ├── homeView.js              # Pantalla Inicio
            ├── planView.js              # Pantalla Plan de estudios
            ├── correlationsView.js      # Mapa DAG en 5 columnas + lista accesible
            └── profileView.js           # Perfil, accesibilidad, logros y compartir
```

---

## Cómo modificar y escalar UNTrack

### 1. Actualizar una materia o correlatividad del plan actual
Editá únicamente `src/data/curricula/unpaz-comercio-electronico-191-2022.js`. El mapa de correlatividades, los filtros, el cálculo de impacto y el porcentaje se actualizan solos.

### 2. Escalar a otra carrera o universidad
1. Duplicá `src/data/curricula/unpaz-comercio-electronico-191-2022.js` con los datos de la nueva carrera (por ejemplo, `unpaz-gestion-gubernamental.js`).
2. Registrala en `src/data/curricula/index.js` dentro de `REGISTRY`.
3. Toda la lógica de dominio, métricas, logros y vistas se adapta automáticamente al nuevo plan (incluso si tiene otra cantidad de materias, años o cuatrimestres).

### 3. Migrar persistencia de `localStorage` a la nube (Firebase / API REST / SQLite)
1. Creá un nuevo adaptador en `src/infrastructure/` (por ejemplo `firestoreStorageAdapter.js`) respetando el contrato `StoragePort` (`load`, `save`, `clear`, `getSessionFlag`, `setSessionFlag`).
2. Reemplazá `createLocalStorageAdapter` por el nuevo adaptador en `src/main.js`.
3. **Ningún archivo de `src/domain/`, `src/application/` ni `src/presentation/` necesita cambiarse.**

---

## Comandos de verificación y empaquetado

```bash
# Ejecutar pruebas unitarias de Data, Dominio, Infraestructura y Aplicación
npm test

# Regenerar UNTrack-portable.html a partir de las capas en src/
npm run build:portable
```
