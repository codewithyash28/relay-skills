// Publish only browser assets. The SQLite server runs separately via npm start.
const fs = require("node:fs");
const path = require("node:path");
const out = path.join(__dirname, "dist");
fs.mkdirSync(out, { recursive: true });
for (const name of ["app.js", "match.js", "style.css"]) {
  fs.copyFileSync(path.join(__dirname, name), path.join(out, name));
}
const html = fs.readFileSync(path.join(__dirname, "index.html"), "utf8")
  .replace('<button id="syncBtn"', '<button hidden id="syncBtn"')
  .replace("Local workspace", "Saved on this device")
  .replace("Changes stay local until you save to the club server.", "This demo stores your roster in this browser only.");
fs.writeFileSync(path.join(out, "index.html"), html);
