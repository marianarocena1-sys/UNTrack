# UNTrack — Comercio Electrónico (UNPAZ)

Aplicación web gratuita, accesible y organizada en **arquitectura en capas** para planificar el recorrido académico de la **Tecnicatura Universitaria en Comercio Electrónico** de la **Universidad Nacional de José C. Paz (UNPAZ)** (**Resolución 191/2022** · 23 materias · 1600 horas · 5 cuatrimestres / 2 años y medio).

## Arquitectura en capas (modificable y escalable)

El código fuente vive en `src/` separado en 5 capas desacopladas (ver detalle completo y diagrama en [ARQUITECTURA.md](./ARQUITECTURA.md)):

- `src/data/curricula/` — Catálogo de planes de estudio (permite sumar nuevas carreras o universidades sin tocar la lógica ni la interfaz).
- `src/domain/` — Reglas académicas puras (correlatividades, cascadas, promedio, impacto y logros), 100% independientes del navegador.
- `src/infrastructure/` — Adaptadores de persistencia (`StoragePort`), enlace `#u=...`, respaldos JSON y portapapeles.
- `src/application/` — Servicio de aplicación y casos de uso con inyección de dependencias (`untrackService.js`).
- `src/presentation/` — Vistas, modales, íconos SVG y controlador de eventos UI.
- `src/main.js` — Raíz de composición (*Composition Root*).

## Cómo usarla y compartirla con tus compañeros

### Opción 1 — Un solo archivo por WhatsApp o Drive (offline)
Compartí **`UNTrack-portable.html`**. Funciona con doble clic desde cualquier navegador (celular o PC), sin servidor ni internet.

### Opción 2 — Publicarla gratis con un enlace web (recomendado)
Subí la carpeta del proyecto (`index.html`, `styles.css`, `manifest.json`, `src/` y los PDFs oficiales) a [app.netlify.com/drop](https://app.netlify.com/drop) o **GitHub Pages**.

### Opción 3 — Desarrollo, pruebas y compilación portable
No requiere `npm install` (cero dependencias externas, solo Node.js 18+):

```bash
# Correr pruebas unitarias de Data, Dominio, Infraestructura y Aplicación
npm test

# Recompilar UNTrack-portable.html desde src/
npm run build:portable

# Probar localmente con servidor HTTP
python3 -m http.server 8080
```

## Aviso académico y privacidad

- Todos los datos se guardan **exclusivamente en el navegador del usuario** (`localStorage`). No crea cuentas ni envía información a servidores externos.
- UNTrack es una herramienta personal de planificación y **no reemplaza al SIU Guaraní** ni la confirmación oficial de correlatividades u oferta académica de la UNPAZ.
