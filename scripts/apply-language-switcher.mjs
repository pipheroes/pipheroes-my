import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const ignored = new Set([".git", ".github", "node_modules", "assets", "scripts"]);
const htmlFiles = [];

function walk(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (ignored.has(entry.name)) continue;
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) walk(fullPath);
    else if (entry.isFile() && entry.name.toLowerCase().endsWith(".html")) {
      htmlFiles.push(fullPath);
    }
  }
}

walk(root);
let updated = 0;

for (const file of htmlFiles) {
  const original = fs.readFileSync(file, "utf8");
  const relativeRoot = path.relative(path.dirname(file), root).split(path.sep).join("/");
  const prefix = relativeRoot ? relativeRoot + "/" : "";
  const scriptPath = prefix + "assets/js/language-switcher.js";
  const themePath = prefix + "assets/css/light-theme.css";
  let html = original;

  if (!html.includes("language-switcher.js")) {
    html = html.replace(/<\\/body\\s*>/i, '<script src="' + scriptPath + '" defer></script>\\n</body>');
  }

  if (!html.includes("light-theme.css")) {
    html = html.replace(/<\\/head\\s*>/i, '<link rel="stylesheet" href="' + themePath + '">\\n</head>');
  }

  if (html !== original) {
    fs.writeFileSync(file, html);
    updated += 1;
  }
}

console.log("Updated shared assets on " + updated + " HTML pages.");
