/**
 * Capa de Datos — Catálogo de Plan de Estudios
 * Tecnicatura Universitaria en Comercio Electrónico (UNPAZ)
 * Fuente oficial: Resolución 191/2022 + Folleto de Difusión UNPAZ
 *
 * Para agregar otra carrera o institución, duplicá este archivo con un nuevo `id`
 * y registralo en `src/data/curricula/index.js`.
 */

export const UNPAZ_COMERCIO_ELECTRONICO = Object.freeze({
  id: "unpaz-ce-191-2022",
  institution: "UNPAZ",
  institutionFull: "Universidad Nacional de José C. Paz",
  institutionUrl: "https://www.unpaz.edu.ar/grado",
  department: "Departamento de Economía",
  contactEmail: "departamentodeeconomia@unpaz.edu.ar",
  degree: "Tecnicatura Universitaria en Comercio Electrónico",
  degreeShort: "Comercio Electrónico",
  degreeTitle: "Técnico/a Universitario/a en Comercio Electrónico (Pre-grado)",
  resolution: "Resolución 191/2022",
  durationLabel: "2 años y medio (5 cuatrimestres)",
  modality: "Presencial con contenido virtual",
  officialHours: 1600,
  pdfPlanUrl: "./plan-de-estudio-unpaz-res-191-2022.pdf",
  pdfBrochureUrl: "./difusion-comercio-electronico-unpaz.pdf",
  scope:
    "El/la Técnico/a Universitario/a en Comercio Electrónico puede colaborar o desarrollar el sector de venta en línea de una empresa, organización o emprendimiento propio o de terceros, desarrollar estrategias web, campañas de marketing y asistir en planes de negocio para nuevos canales digitales.",
  graduateProfile:
    "Crear tiendas en línea, delinear métricas para el trabajo e inversiones digitales, desarrollar planes comerciales, contenidos web y mejoras de usabilidad, optimizar motores de búsqueda, armar promociones y potenciar capacidades emprendedoras en organizaciones privadas o sociales.",
  years: [1, 2, 3],
  terms: [
    { term: 1, year: 1, label: "1.er cuatrimestre", short: "Año 1 · 1.º C" },
    { term: 2, year: 1, label: "2.º cuatrimestre", short: "Año 1 · 2.º C" },
    { term: 3, year: 2, label: "1.er cuatrimestre", short: "Año 2 · 1.º C" },
    { term: 4, year: 2, label: "2.º cuatrimestre", short: "Año 2 · 2.º C" },
    { term: 5, year: 3, label: "5.º cuatrimestre · Cierre de carrera", short: "Año 3 · 5.º C" }
  ],
  courses: [
    // Año 1 — 1.er cuatrimestre (5 materias)
    { id: "01", name: "Tecnología y Sociedad", year: 1, term: 1, area: "Sociedad y Tecnología", hours: 4, requirements: [] },
    { id: "02", name: "Inglés I", year: 1, term: 1, area: "Idiomas", hours: 4, requirements: [] },
    { id: "03", name: "Principios de Economía", year: 1, term: 1, area: "Negocios y Gestión", hours: 4, requirements: [] },
    { id: "04", name: "Comunicación Institucional", year: 1, term: 1, area: "Comunicación y Marketing", hours: 4, requirements: [] },
    { id: "05", name: "Internet: Infraestructura y Redes", year: 1, term: 1, area: "Tecnología y Web", hours: 4, requirements: [] },

    // Año 1 — 2.º cuatrimestre (4 materias)
    { id: "06", name: "Semántica de las Interfaces", year: 1, term: 2, area: "Tecnología y Web", hours: 4, requirements: [] },
    { id: "07", name: "Introducción al Comercio Electrónico", year: 1, term: 2, area: "Negocios y Gestión", hours: 4, requirements: [] },
    { id: "08", name: "Usabilidad, Seguridad y Estándares Web", year: 1, term: 2, area: "Tecnología y Web", hours: 4, requirements: ["05"] },
    { id: "09", name: "Inglés II", year: 1, term: 2, area: "Idiomas", hours: 4, requirements: ["02"] },

    // Año 2 — 1.er cuatrimestre (5 materias)
    { id: "10", name: "Investigación de Mercado", year: 2, term: 3, area: "Negocios y Gestión", hours: 4, requirements: ["03", "07"] },
    { id: "11", name: "Marco Legal de Negocios Electrónicos", year: 2, term: 3, area: "Negocios y Gestión", hours: 4, requirements: ["07"] },
    { id: "12", name: "Gestión del Conocimiento", year: 2, term: 3, area: "Sociedad y Tecnología", hours: 4, requirements: ["01"] },
    { id: "13", name: "Desarrollo Web", year: 2, term: 3, area: "Tecnología y Web", hours: 4, requirements: ["06", "08"] },
    { id: "14", name: "Formulación, Incubación y Evaluación de Proyectos", year: 2, term: 3, area: "Negocios y Gestión", hours: 4, requirements: ["03"] },

    // Año 2 — 2.º cuatrimestre (4 materias)
    { id: "15", name: "Métricas del Mundo Digital", year: 2, term: 4, area: "Negocios y Gestión", hours: 4, requirements: [] },
    { id: "16", name: "Desarrollo de Productos y Servicios", year: 2, term: 4, area: "Negocios y Gestión", hours: 4, requirements: ["10"] },
    { id: "17", name: "Taller de Comunicación", year: 2, term: 4, area: "Comunicación y Marketing", hours: 4, requirements: ["04"] },
    { id: "18", name: "Desarrollo para Dispositivos Múltiples", year: 2, term: 4, area: "Tecnología y Web", hours: 4, requirements: ["13"] },

    // Año 3 — 5.º cuatrimestre / Cierre de carrera (5 materias)
    { id: "19", name: "Calidad y Servicio al Cliente", year: 3, term: 5, area: "Comunicación y Marketing", hours: 4, requirements: ["16"] },
    { id: "20", name: "Marketing Digital", year: 3, term: 5, area: "Comunicación y Marketing", hours: 4, requirements: ["17"] },
    { id: "21", name: "Taller de Práctica Integradora Digital", year: 3, term: 5, area: "Práctica Integradora", hours: 4, requirements: ["16", "17"] },
    { id: "22", name: "Competencias Emprendedoras", year: 3, term: 5, area: "Negocios y Gestión", hours: 4, requirements: ["14"] },
    { id: "23", name: "Gestión de Proyectos", year: 3, term: 5, area: "Negocios y Gestión", hours: 4, requirements: ["07", "14"] }
  ]
});
