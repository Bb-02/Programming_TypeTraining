// Use the same load order as the offline application for VM-based tests.
const fs = require("node:fs");
const path = require("node:path");

const page = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const scripts = Array.from(page.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g), match => match[1]);
const reading = scripts.filter(file => file.startsWith("src/content/reading/"));
const catalog = scripts.filter(file => file.startsWith("src/content/") &&
  !reading.includes(file) && !file.endsWith("/chapter-catalog.js"));
const practice = scripts.filter(file => catalog.includes(file) || reading.includes(file) || file.startsWith("src/practice/"));

module.exports = { reading, catalog, practice };
