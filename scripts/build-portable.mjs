#!/usr/bin/env node
/**
 * Compila la arquitectura en capas (`src/`) en un único archivo autocontenido
 * `UNTrack-portable.html` apto para abrir offline (`file://`) o enviar por WhatsApp.
 * Cero dependencias externas: usa solo Node.js estándar.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

const MODULE_ORDER = [
  "src/data/curricula/unpaz-comercio-electronico-191-2022.js",
  "src/data/curricula/index.js",
  "src/domain/courseRules.js",
  "src/domain/analytics.js",
  "src/domain/stateSchema.js",
  "src/infrastructure/storageAdapter.js",
  "src/infrastructure/shareCodec.js",
  "src/infrastructure/browserIO.js",
  "src/application/untrackService.js",
  "src/presentation/icons.js",
  "src/presentation/helpers.js",
  "src/presentation/views/homeView.js",
  "src/presentation/views/planView.js",
  "src/presentation/views/correlationsView.js",
  "src/presentation/views/profileView.js",
  "src/presentation/components/dialogs.js",
  "src/presentation/controller.js",
  "src/main.js"
];

function stripModuleSyntax(source) {
  return source
    .replace(/^import[\s\S]*?from\s+["'][^"']+["'];?\s*$/gm, "")
    .replace(/^export\s+(?=(?:async\s+)?(?:function|const|let|var|class)\b)/gm, "");
}

const html = fs.readFileSync(path.join(rootDir, "index.html"), "utf8");
const css = fs.readFileSync(path.join(rootDir, "styles.css"), "utf8");

const combinedJs = MODULE_ORDER.map((relPath) => {
  let content = fs.readFileSync(path.join(rootDir, relPath), "utf8");
  if (relPath.endsWith("unpaz-comercio-electronico-191-2022.js")) {
    content = content
      .replace('./plan-de-estudio-unpaz-res-191-2022.pdf', 'https://www.unpaz.edu.ar/grado')
      .replace('./difusion-comercio-electronico-unpaz.pdf', 'https://www.unpaz.edu.ar/grado');
  }
  return `// --- ${relPath} ---\n${stripModuleSyntax(content).trim()}`;
}).join("\n\n");

const wrappedJs = `(() => {\n"use strict";\n\n${combinedJs}\n})();`;

const portableHtml = html
  .replace(/^\s*<link rel="manifest" href="\.\/manifest\.json">\r?\n/m, "")
  .replace(
    '<link rel="stylesheet" href="./styles.css">',
    `<style>\n${css}\n    </style>`
  )
  .replace(/^\s*<script type="module" src="\.\/src\/main\.js"><\/script>\r?\n/m, "")
  .replace(
    "  </body>",
    `  <script>\n${wrappedJs}\n  </script>\n  </body>`
  );

const outPath = path.join(rootDir, "UNTrack-portable.html");
fs.writeFileSync(outPath, portableHtml, "utf8");
console.log(`Generado ${outPath} (${portableHtml.length} bytes) desde ${MODULE_ORDER.length} módulos.`);
