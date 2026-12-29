const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { DatabaseSync } = require("node:sqlite");
const { timingSafeEqual, randomBytes } = require("node:crypto");
const match = require("./match");
const files = new Map([
  ["/", "text/html"],
  ["/index.html", "text/html"],
  ["/app.js", "text/javascript"],
  ["/match.js", "text/javascript"],
  ["/style.css", "text/css"],
]);
function validate(data) {
  if (
    !data ||
    typeof data.demo !== "boolean" ||
    !Array.isArray(data.pool) ||
    data.pool.length > 100
  )
    return false;
  const names = new Set();
  const valid = (v, n) =>
    typeof v === "string" &&
    v.length > 0 &&
    v.length <= n &&
    v.trim() === v &&
    !/[\x00-\x1f\x7f]/.test(v);
  return data.pool.every((s) => {
    if (
      !s ||
      !valid(s.alias, 14) ||
      !valid(s.teach, 18) ||
      !valid(s.learn, 18) ||
      match.skill(s.teach) === match.skill(s.learn) ||
      (s.wait !== undefined &&
        (!Number.isInteger(s.wait) || s.wait < 0 || s.wait > 999)) ||
      (s.hours !== undefined &&
        (!Array.isArray(s.hours) ||
          !s.hours.length ||
          new Set(s.hours).size !== s.hours.length ||
          !s.hours.every((h) => Number.isInteger(h) && h >= 8 && h <= 19)))
    )
      return false;
    const name = s.alias.toLowerCase();
    if (names.has(name)) return false;
    names.add(name);
    return (
      Array.isArray(s.days) &&
      s.days.length > 0 &&
      s.days.length === new Set(s.days).size &&
      s.days.every((d) => Number.isInteger(d) && d >= 0 && d < 5)
    );
  });
}
function createServer(file, key) {
  if (!/^[A-Za-z0-9_-]{32,128}$/.test(key || ""))
    throw Error("Set RELAY_KEY to 32–128 random URL-safe characters");
  const db = new DatabaseSync(file);
  db.exec(
    "PRAGMA journal_mode=WAL; PRAGMA busy_timeout=3000; CREATE TABLE IF NOT EXISTS club(id INTEGER PRIMARY KEY, revision INTEGER, data TEXT); INSERT OR IGNORE INTO club VALUES(1,0,NULL)",
  );
  const read = db.prepare("SELECT revision,data FROM club WHERE id=1");
  const update = db.prepare(
    "UPDATE club SET revision=revision+1,data=? WHERE id=1 AND revision=?",
  );
  const auth = Buffer.from("Bearer " + key);
  const server = http.createServer(async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'",
    );
    res.setHeader("X-Content-Type-Options", "nosniff");
    const send = (code, data) => {
      res.writeHead(code, { "Content-Type": "application/json" });
      res.end(JSON.stringify(data));
    };
    try {
      const url = req.url.split("?")[0];
      if (req.method === "GET" && files.has(url)) {
        const body = fs.readFileSync(
          path.join(__dirname, url === "/" ? "index.html" : url),
        );
        res.writeHead(200, {
          "Content-Type": files.get(url) + "; charset=utf-8",
        });
        return res.end(body);
      }
      if (url !== "/api/club") return send(404, {});
      const token = Buffer.from(req.headers.authorization || "");
      if (token.length !== auth.length || !timingSafeEqual(token, auth))
        return send(401, {});
      if (req.method === "PUT") {
        if (req.headers["content-type"] !== "application/json")
          return send(415, {});
        let bytes = 0,
          parts = [];
        for await (const chunk of req) {
          bytes += chunk.length;
          if (bytes > 65536) return send(413, {});
          parts.push(chunk);
        }
        let input;
        try {
          input = JSON.parse(Buffer.concat(parts).toString());
        } catch {
          return send(400, {});
        }
        if (!Number.isSafeInteger(input?.revision) || !validate(input?.state))
          return send(422, {});
        const { pool, demo } = input.state;
        const clean = pool.map(
          ({ alias, teach, learn, days, hours, wait }) => ({
            alias,
            teach,
            learn,
            days: [...days].sort(),
            hours,
            wait,
          }),
        );
        if (
          !update.run(JSON.stringify({ pool: clean, demo }), input.revision)
            .changes
        )
          return send(409, {});
      } else if (req.method !== "GET") return send(405, {});
      const { revision, data } = read.get();
      const state = JSON.parse(data);
      send(200, {
        revision,
        state,
        plans: state ? [match(state.pool, 2), match(state.pool)] : null,
      });
    } catch {
      if (!res.headersSent) send(500, {});
    }
  });
  server.on("close", () => db.close());
  return server;
}
module.exports = createServer;
if (require.main === module) {
  const dir = process.env.DATA_DIR || path.join(__dirname, "data");
  fs.mkdirSync(dir, { recursive: true });
  const host = process.env.HOST || "127.0.0.1";
  if (!process.env.RELAY_KEY && host !== "127.0.0.1")
    throw Error("RELAY_KEY required for public hosting");
  const key = process.env.RELAY_KEY || randomBytes(32).toString("hex");
  const port = Number(process.env.PORT || 3000);
  createServer(path.join(dir, "club.sqlite"), key).listen(port, host, () => {
    console.log("Relay ready on http://" + host + ":" + port);
    if (!process.env.RELAY_KEY)
      console.log("Local organizer key for this run:", key);
  });
}
