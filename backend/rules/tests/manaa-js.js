const db = require("./db");
const cp = require("child_process");
const fs = require("fs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const cors = require("cors");

function sqli(req) {
  // ruleid: manaa.sql-injection.string-built-query
  db.query(`SELECT * FROM users WHERE id = ${req.params.id}`);
  // ruleid: manaa.sql-injection.string-built-query
  db.query("SELECT * FROM users WHERE name = '" + req.query.name + "'");
  const q = "DELETE FROM carts WHERE id = " + req.body.id;
  // ruleid: manaa.sql-injection.string-built-query
  db.execute(q);
  // ok: manaa.sql-injection.string-built-query
  db.query("SELECT * FROM users WHERE id = $1", [req.params.id]);
  // ok: manaa.sql-injection.string-built-query
  db.query("SELECT 1");
}

function cmd(req) {
  // ruleid: manaa.command-injection.child-process-exec
  cp.exec("convert " + req.query.file, () => {});
  // ok: manaa.command-injection.child-process-exec
  cp.exec("ls -la", () => {});
  // ok: manaa.command-injection.child-process-exec
  cp.execFile("convert", [req.query.file]);
}

function dom(el, input) {
  // ruleid: manaa.xss.dom-inner-html-assignment
  el.innerHTML = input;
  // ok: manaa.xss.dom-inner-html-assignment
  el.innerHTML = "<b>static</b>";
  // ok: manaa.xss.dom-inner-html-assignment
  el.textContent = input;
}

function code(s) {
  // ruleid: manaa.code-injection.eval-dynamic
  eval(s);
  // ruleid: manaa.code-injection.eval-dynamic
  const f = new Function("a", s);
  // ok: manaa.code-injection.eval-dynamic
  eval("1 + 1");
}

function tokens(user) {
  // ruleid: manaa.secrets.hardcoded-jwt-secret
  jwt.sign({ id: user.id }, "dev-secret-change-me", { expiresIn: "1h" });
  // ruleid: manaa.secrets.hardcoded-jwt-secret
  jwt.verify(user.token, "dev-secret-change-me");
  // ok: manaa.secrets.hardcoded-jwt-secret
  jwt.sign({ id: user.id }, process.env.JWT_SECRET);
  // ruleid: manaa.auth.jwt-decode-without-verify
  const claims = jwt.decode(user.token);
}

function hashing(x) {
  // ruleid: manaa.crypto.weak-hash-algorithm
  crypto.createHash("md5").update(x).digest("hex");
  // ruleid: manaa.crypto.weak-hash-algorithm
  crypto.createHash('sha1').update(x).digest("hex");
  // ok: manaa.crypto.weak-hash-algorithm
  crypto.createHash("sha256").update(x).digest("hex");
}

function corsSetup(app, res) {
  // ruleid: manaa.cors.wildcard-origin
  app.use(cors({ origin: "*", credentials: true }));
  // ok: manaa.cors.wildcard-origin
  app.use(cors({ origin: ["https://shop.example"] }));
  // ruleid: manaa.cors.wildcard-origin
  res.setHeader("Access-Control-Allow-Origin", "*");
}

function files(req, res) {
  // ruleid: manaa.path-traversal.fs-request-input
  fs.readFileSync("./uploads/" + req.params.name);
  const p = "./invoices/" + req.query.file;
  // ruleid: manaa.path-traversal.fs-request-input
  fs.createReadStream(p);
  // ok: manaa.path-traversal.fs-request-input
  fs.readFileSync("./config.json");
}

function redirects(req, res) {
  // ruleid: manaa.open-redirect.request-input
  res.redirect(req.query.next);
  // ok: manaa.open-redirect.request-input
  res.redirect("/dashboard");
}

function supa() {
  // ruleid: manaa.supabase.service-role-in-client
  const k = process.env.NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY;
  // ok: manaa.supabase.service-role-in-client
  const a = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  // ok: manaa.supabase.service-role-in-client
  const s = process.env.SUPABASE_SERVICE_ROLE_KEY;
}

function corsObject() {
  const opts = {
    // ruleid: manaa.cors.wildcard-origin
    origin: "*",
    credentials: true,
  };
  // ok: manaa.cors.wildcard-origin
  const pub = { origin: "*" };
}

function multiConcat(a, b) {
  const text = "UPDATE accounts SET plan = '" + a + "' WHERE owner = '" + b + "'";
  // ruleid: manaa.sql-injection.string-built-query
  return db.query(text);
}

function inlineMulti(a, b) {
  // ruleid: manaa.sql-injection.string-built-query
  return db.query("SELECT * FROM t WHERE a = '" + a + "' AND b = " + b);
}

function builder(table, id) {
  // ruleid: manaa.sql-injection.string-built-query
  return `DELETE FROM ${table} WHERE id = ${id}`;
}

function builderConcat(col) {
  // ruleid: manaa.sql-injection.string-built-query
  return "SELECT " + col + " FROM profiles";
}

function notSql(name) {
  // ok: manaa.sql-injection.string-built-query
  return `Hello ${name}, welcome back`;
}

function staticSql() {
  // ok: manaa.sql-injection.string-built-query
  return "SELECT id FROM t";
}

function spawnShell(dir) {
  // ruleid: manaa.command-injection.child-process-exec
  cp.spawn("du -sh " + dir, { shell: true });
  // ruleid: manaa.command-injection.child-process-exec
  cp.spawn(`ls ${dir}`, [], { cwd: "/", shell: true });
  // ok: manaa.command-injection.child-process-exec
  cp.spawn("du", ["-sh", dir]);
  // ok: manaa.command-injection.child-process-exec
  cp.spawn("ls -la", { shell: true });
}

function adjacent(el, v) {
  // ruleid: manaa.xss.dom-inner-html-assignment
  el.insertAdjacentHTML("beforeend", v);
  // ok: manaa.xss.dom-inner-html-assignment
  el.insertAdjacentHTML("beforeend", "<hr>");
  // ok: manaa.xss.dom-inner-html-assignment
  el.insertAdjacentText("beforeend", v);
}

function timers(x, fn) {
  // ruleid: manaa.code-injection.eval-dynamic
  setTimeout("tick(" + x + ")", 10);
  // ruleid: manaa.code-injection.eval-dynamic
  setInterval(`poll('${x}')`, 10);
  // ok: manaa.code-injection.eval-dynamic
  setTimeout(fn, 10);
  // ok: manaa.code-injection.eval-dynamic
  setTimeout(() => fn(x), 10);
}

function redirectVar(req, res) {
  const back = req.body.returnUrl;
  // ruleid: manaa.open-redirect.request-input
  res.redirect(back);
}
