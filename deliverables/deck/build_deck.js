// Builds deliverables/deck/MANAA-NAMKKEN-2026.pptx — 16 slides, structured (theme + layouts + sections).
// Data on slides 4 and 15 comes from verified sources and eval/results/results.json.
const pptxgen = require("pptxgenjs");
const fs = require("fs");
const path = require("path");
const { applyTheme } = require(process.env.PPTX_SKILL + "/scripts/apply_theme.js");

const R = JSON.parse(fs.readFileSync(path.join(__dirname, "../../eval/results/results.json"), "utf8"));
const IMG = (n) => path.join(__dirname, "img", n);
const SIZES = {
  "01-landing-desktop-en.png": [1184, 820], "04-dashboard-desktop-en.png": [1184, 1120], "06-finding-detail-desktop-en.png": [1184, 900],
  "07-architecture-map-desktop-en.png": [1184, 640], "08-assistant-desktop-en.png": [1184, 820], "10-remediation-verified-desktop-en.png": [1184, 680],
  "09-remediation-proposal-desktop-en.png": [1184, 680], "14-dashboard-desktop-ar.png": [1185, 1120], "11-passport-desktop-en.png": [1184, 1100],
  "19-dashboard-mobile-en.png": [780, 1700], "logo.png": [512, 512],
};

const THEME = {
  name: "MANAA", headFontFace: "Arial", bodyFontFace: "Arial",
  colors: { dk1: "080F1C", lt1: "F1F5F9", dk2: "111E30", lt2: "94A3B8", accent1: "31D9AD", accent2: "0EA5A5",
            accent3: "EF6666", accent4: "F6AA61", accent5: "E4C265", accent6: "72A9EB", hlink: "0EA5A5", folHlink: "72A9EB" },
};
const HEX = THEME.colors;

(async () => {
  const pres = new pptxgen();
  pres.layout = "LAYOUT_WIDE"; // 13.33 x 7.5
  pres.title = "MANA'A — NAMKKEN AI Hackathon 2026";
  pres.author = "MANA'A team";
  pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
  const C = pres.SchemeColor;
  const NAVY = C.text1, SURF = C.text2, INK = C.background1, MUTED = C.background2;
  const EM = C.accent1, TEAL = C.accent2, CRIT = C.accent3, HIGH = C.accent4, MED = C.accent5, LOW = C.accent6;

  pres.defineSlideMaster({
    title: "MANAA_COVER", background: { color: NAVY },
    objects: [{ placeholder: { options: { name: "title", type: "title", x: 0.8, y: 2.6, w: 9.5, h: 1.3, fontSize: 54, bold: true, color: INK, valign: "top", align: "left", margin: 0 }, text: "" } }],
  });
  pres.defineSlideMaster({
    title: "MANAA_CONTENT", background: { color: NAVY },
    objects: [
      { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 0.4, w: 12.1, h: 0.85, fontSize: 36, bold: true, color: INK, valign: "top", align: "left", margin: 0 }, text: "" } },
      { text: { text: "MANA'A · مناعة   |   NAMKKEN AI Hackathon 2026", options: { x: 0.6, y: 7.0, w: 7, h: 0.3, fontSize: 10, color: MUTED, margin: 0 } } },
    ],
    slideNumber: { x: 12.2, y: 7.0, w: 0.5, h: 0.3, fontSize: 10, color: MUTED, align: "right" },
  });

  const img = (s, name, x, y, maxW, maxH, extra = {}) => {
    const [pw, ph] = SIZES[name];
    let w = maxW, h = (maxW * ph) / pw;
    if (h > maxH) { h = maxH; w = (maxH * pw) / ph; }
    s.addImage({ path: IMG(name), x, y, w, h, altText: extra.alt || name, objectName: extra.name || name });
    return { w, h };
  };
  const txt = (s, text, o) => s.addText(text, { isTextBox: true, margin: 0, color: INK, fontSize: 16, valign: "top", ...o });
  const panel = (s, x, y, w, h, name) => s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.08, fill: { color: SURF }, line: { color: "1E2E45", width: 1 }, objectName: name });
  const content = (title, section) => { const s = pres.addSlide({ masterName: "MANAA_CONTENT", sectionTitle: section }); s.addText(title, { placeholder: "title" }); return s; };
  const pct = (x) => `${(x * 100).toFixed(1)}%`;

  // 1 — Cover
  pres.addSection({ title: "Opening" });
  let s = pres.addSlide({ masterName: "MANAA_COVER", sectionTitle: "Opening" });
  img(s, "logo.png", 0.8, 1.2, 1.25, 1.25, { alt: "MANA'A shield logo" });
  s.addText("MANA'A  مناعة", { placeholder: "title" });
  txt(s, "Build with AI. Launch with Confidence.", { x: 0.8, y: 4.05, w: 8.5, h: 0.5, fontSize: 24, color: EM });
  txt(s, "ابنِ بالذكاء، وأطلق بثقة.", { x: 0.8, y: 4.6, w: 8.5, h: 0.5, fontSize: 22, color: INK, rtlMode: false });
  txt(s, "AI-powered code security platform · NAMKKEN AI Hackathon 2026", { x: 0.8, y: 5.6, w: 8.5, h: 0.4, fontSize: 14, color: MUTED });
  img(s, "01-landing-desktop-en.png", 8.2, 1.3, 4.6, 4.9, { alt: "MANA'A landing page screenshot" });
  s.addNotes("Introduce MANA'A: an evidence-based security assistant for people who build apps with AI.");

  // 2 — Context
  pres.addSection({ title: "Problem" });
  s = content("AI made building fast; security review lagged", "Problem");
  const ctx = [
    ["Anyone can ship", "AI coding tools and app builders turn an idea into a deployed web app in hours — often by people with no security training."],
    ["Confidence outruns care", "Stanford's CCS 2023 user study: people using an AI assistant often wrote less secure code and were more likely to believe it was secure."],
    ["Reports assume experts", "Classic scanner output is long, English-only and jargon-heavy. Builders don't know what matters first or how to fix it safely."],
  ];
  ctx.forEach(([h, b], i) => {
    const x = 0.6 + i * 4.1;
    panel(s, x, 1.7, 3.8, 4.6, `ctx-${i}`);
    s.addShape(pres.shapes.OVAL, { x: x + 0.35, y: 2.05, w: 0.6, h: 0.6, fill: { color: i === 1 ? HIGH : TEAL }, objectName: `ctx-dot-${i}` });
    txt(s, String(i + 1), { x: x + 0.35, y: 2.05, w: 0.6, h: 0.6, fontSize: 18, bold: true, color: NAVY, align: "center", valign: "middle" });
    txt(s, h, { x: x + 0.35, y: 2.95, w: 3.1, h: 0.8, fontSize: 20, bold: true });
    txt(s, b, { x: x + 0.35, y: 3.85, w: 3.1, h: 2.4, fontSize: 16, color: MUTED });
  });

  // 3 — Problem
  s = content("Builders can't see, grasp or safely fix gaps", "Problem");
  const prob = [["See", "SQL built from strings, committed secrets, open Supabase policies and vulnerable packages look like working code."],
                ["Understand", "Findings arrive without plain-language impact, priority or Arabic explanations."],
                ["Fix safely", "Automated changes can break the app — and nobody says how well a fix was actually verified."]];
  prob.forEach(([h, b], i) => {
    const y = 1.75 + i * 1.65;
    txt(s, h, { x: 0.6, y, w: 2.6, h: 1.2, fontSize: 30, bold: true, color: [CRIT, HIGH, MED][i] });
    txt(s, b, { x: 3.3, y: y + 0.08, w: 5.2, h: 1.3, fontSize: 17 });
  });
  img(s, "06-finding-detail-desktop-en.png", 8.9, 1.7, 3.9, 4.9, { alt: "Finding detail screenshot" });

  // 4 — Evidence
  s = content("The evidence: the risk is measurable and real", "Problem");
  const ev = [["45%", "of AI coding tasks produced vulnerable code across 100+ LLMs", "Veracode GenAI Code Security Report, Jul 2025", CRIT],
              ["38%", "still vulnerable in the Oct 2026 update — improving, but the weakest models remain at 44–50%", "Veracode, 29 Oct 2026", HIGH],
              ["CVE-2025-48757", "Insufficient Supabase Row Level Security in AI-generated Lovable apps allowed unauthenticated reads and writes", "NIST NVD", MED]];
  ev.forEach(([big, lbl, src, col], i) => {
    const x = 0.6 + i * 4.1;
    txt(s, big, { x, y: 1.9, w: 3.8, h: 1.2, fontSize: i === 2 ? 30 : 66, bold: true, color: col, valign: "bottom" });
    txt(s, lbl, { x, y: 3.3, w: 3.7, h: 1.6, fontSize: 17 });
    txt(s, src, { x, y: 5.0, w: 3.7, h: 0.4, fontSize: 11, color: MUTED });
  });
  txt(s, "Stanford (Perry et al., ACM CCS 2023): AI-assisted participants were more likely to believe insecure code was secure.", { x: 0.6, y: 5.9, w: 12, h: 0.5, fontSize: 14, color: MUTED, italic: true });
  s.addNotes("Sources: veracode.com press releases (30 Jul 2025, 29 Oct 2026); nvd.nist.gov/vuln/detail/CVE-2025-48757; arxiv.org/abs/2211.03622.");

  // 5 — Target users
  s = content("Who we built it for", "Problem");
  panel(s, 0.6, 1.7, 7.4, 4.8, "persona-sara");
  txt(s, "Sara, 22 — student founder", { x: 1.0, y: 2.0, w: 6.6, h: 0.5, fontSize: 24, bold: true });
  txt(s, [
    { text: "Ships a React + Supabase + Express marketplace built mostly with AI tools", options: { bullet: true, breakLine: true } },
    { text: "Comfortable deploying; no security training", options: { bullet: true, breakLine: true } },
    { text: "Prefers explanations in Arabic", options: { bullet: true, breakLine: true } },
    { text: "Needs: what matters first, why, and a fix she can trust", options: { bullet: true } },
  ], { x: 1.0, y: 2.7, w: 6.6, h: 3.4, fontSize: 17, paraSpaceAfter: 10 });
  panel(s, 8.3, 1.7, 4.4, 4.8, "persona-omar");
  txt(s, "Omar, 29 — startup developer", { x: 8.65, y: 2.0, w: 3.8, h: 0.9, fontSize: 20, bold: true });
  txt(s, "Wants a fast pre-release check, technical detail with CWE references, a patch to review, and a printable summary for customers.", { x: 8.65, y: 3.0, w: 3.75, h: 3.0, fontSize: 16, color: MUTED });
  txt(s, "Personas are proposed design targets, not interview results.", { x: 0.6, y: 6.6, w: 8, h: 0.3, fontSize: 11, color: MUTED });

  // 6 — Solution
  pres.addSection({ title: "Solution" });
  s = content("Find it, understand it, fix it — with evidence", "Solution");
  const sol = [["Real security scanning", "Semgrep CE + 14 tested MANA'A rules, Gitleaks / detect-secrets, OSV for exact dependency versions.", EM],
               ["Explainable intelligence", "CWE/OWASP knowledge base in English and Arabic, plus a Claude assistant that can only cite findings that exist.", TEAL],
               ["Safe fix and verify", "Review a diff, approve, apply to an isolated copy, rescan, run a defensive test, export a patch.", LOW]];
  sol.forEach(([h, b, col], i) => {
    const x = 0.6 + i * 4.1;
    panel(s, x, 1.7, 3.8, 3.3, `sol-${i}`);
    s.addShape(pres.shapes.OVAL, { x: x + 0.35, y: 2.0, w: 0.5, h: 0.5, fill: { color: col }, objectName: `sol-dot-${i}` });
    txt(s, h, { x: x + 0.35, y: 2.65, w: 3.1, h: 0.75, fontSize: 18, bold: true });
    txt(s, b, { x: x + 0.35, y: 3.5, w: 3.1, h: 1.45, fontSize: 15, color: MUTED });
  });
  txt(s, "Evidence-based assistant, not a certificate. Absence of findings is never presented as proof of security.", { x: 0.6, y: 5.5, w: 12, h: 0.5, fontSize: 17, color: MED });

  // 7 — Value proposition
  s = content("Honest verification is the value", "Solution");
  const lad = [["Suggested", MUTED], ["Applied to working copy", LOW], ["No longer detected", TEAL], ["Verified by a specific test", EM]];
  lad.forEach(([t, col], i) => {
    const y = 5.4 - i * 1.0, x = 0.6 + i * 0.55;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w: 4.6, h: 0.75, rectRadius: 0.08, fill: { color: SURF }, line: { color: col, width: 2 }, objectName: `ladder-${i}` });
    txt(s, t, { x: x + 0.3, y, w: 4.1, h: 0.75, fontSize: 18, bold: i === 3, color: col === MUTED ? INK : col, valign: "middle" });
  });
  txt(s, "…and “Verification failed” when a test says so.", { x: 0.6, y: 6.35, w: 6.5, h: 0.4, fontSize: 14, color: CRIT });
  txt(s, [
    { text: "For AI-assisted builders who need to launch safely, MANA'A turns scanner evidence into plain-language priorities and fixes they can verify.", options: { breakLine: true } },
    { text: " ", options: { breakLine: true } },
    { text: "Every claim is tied to an engine, a rule, a file and a line — and to the strength of evidence behind it.", options: { color: MUTED } },
  ], { x: 7.9, y: 1.9, w: 4.8, h: 4.0, fontSize: 19 });

  // 8 — Differentiation
  s = content("How MANA'A differs", "Solution");
  const H = (t) => ({ text: t, options: { bold: true, color: INK, fill: { color: SURF } } });
  const rows = [
    [H(""), H("GitHub Copilot Autofix"), H("Snyk Code"), H("Semgrep Assistant"), H("MANA'A")],
    ["Primary audience", "Developers on GitHub with CodeQL", "Professional dev teams", "AppSec teams on the platform", "AI-assisted builders, first-time users"],
    ["Arabic UI + RTL", "—", "—", "—", "Yes, full product"],
    ["Verification level shown", "Fix suggestion", "Fix suggestion", "Triage + fix suggestion", "No longer detected vs. verified by test"],
    ["Supabase RLS rules", "Not a focus", "Not a focus", "Custom rules possible", "Built-in, tested"],
    ["Breadth of languages", "Broad", "Broad", "Broad (30+)", "Narrow by design (JS/TS + SQL)"],
  ].map((r, ri) => ri === 0 ? r : r.map((c, ci) => ({ text: c, options: { color: ci === 4 ? EM : (ci === 0 ? INK : MUTED), bold: ci === 0 || ci === 4 } })));
  s.addTable(rows, { x: 0.6, y: 1.6, w: 12.1, colW: [2.4, 2.4, 2.2, 2.5, 2.6], fontSize: 14, fontFace: "Arial", color: INK,
                     border: { type: "solid", pt: 0.75, color: "1E2E45" }, fill: { color: NAVY }, valign: "middle", rowH: 0.75, margin: 0.08 });
  txt(s, "Competitor facts from public product docs (Dec 2026); see docs/02_COMPETITOR_ANALYSIS.md. Competitors are stronger in breadth, data-flow depth and integrations.", { x: 0.6, y: 6.35, w: 12, h: 0.5, fontSize: 11, color: MUTED });

  // 9 — MVP features
  pres.addSection({ title: "Product" });
  s = content("Three MVP features, all working", "Product");
  txt(s, [
    { text: "Real scanning", options: { bold: true, color: EM, breakLine: true } },
    { text: "File, line, CWE, OWASP, evidence level, redacted evidence; scanner status and coverage always visible", options: { breakLine: true } },
    { text: " ", options: { breakLine: true, fontSize: 8 } },
    { text: "Explainable intelligence", options: { bold: true, color: TEAL, breakLine: true } },
    { text: "Plain and technical modes, EN/AR; assistant with consent-gated snippets and rule-based fallback", options: { breakLine: true } },
    { text: " ", options: { breakLine: true, fontSize: 8 } },
    { text: "Fix and verify", options: { bold: true, color: LOW, breakLine: true } },
    { text: "Diff → approve → isolated copy → rescan → defensive test → patch and Security Passport" },
  ], { x: 0.6, y: 1.7, w: 5.0, h: 4.9, fontSize: 16 });
  img(s, "04-dashboard-desktop-en.png", 6.0, 1.6, 6.7, 5.2, { alt: "Security overview dashboard screenshot" });

  // 10 — User journey
  s = content("A first-time user can finish without instructions", "Product");
  const steps = ["Try demo", "Real scan", "Overview", "Finding detail", "Fix & verify", "Passport"];
  steps.forEach((t, i) => {
    const x = 0.6 + i * 2.05;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 2.3, w: 1.75, h: 1.1, rectRadius: 0.08, fill: { color: SURF }, line: { color: i === 4 ? EM : "1E2E45", width: 1.5 }, objectName: `step-${i}` });
    txt(s, t, { x: x + 0.05, y: 2.3, w: 1.65, h: 1.1, fontSize: 15, bold: true, align: "center", valign: "middle" });
    txt(s, String(i + 1), { x, y: 1.85, w: 1.75, h: 0.35, fontSize: 13, color: EM, align: "center" });
    if (i < steps.length - 1) s.addShape(pres.shapes.LINE, { x: x + 1.78, y: 2.85, w: 0.24, h: 0, line: { color: TEAL, width: 1.5, endArrowType: "triangle" }, objectName: `arrow-${i}` });
  });
  txt(s, [
    { text: "Verified by automation: ", options: { bold: true } },
    { text: "the Playwright journey drives this exact path in English and Arabic, desktop and mobile, and checks for console errors and layout overflow — 36 of 36 checks passed." },
  ], { x: 0.6, y: 4.1, w: 12.1, h: 0.9, fontSize: 17 });
  txt(s, "Nothing changes without explicit approval. Proposals are bound to the file's SHA-256, so stale fixes are refused.", { x: 0.6, y: 5.2, w: 12.1, h: 0.6, fontSize: 16, color: MUTED });

  // 11 — Screenshots
  s = content("The application", "Product");
  const shots = [["07-architecture-map-desktop-en.png", "Evidence-based architecture map"], ["10-remediation-verified-desktop-en.png", "Fix verified by a defensive test"],
                 ["14-dashboard-desktop-ar.png", "Full Arabic RTL interface"], ["11-passport-desktop-en.png", "Printable Security Passport"]];
  shots.forEach(([f, cap], i) => {
    const x = 0.6 + (i % 2) * 6.15, y = 1.5 + Math.floor(i / 2) * 2.75;
    const d = img(s, f, x, y, 5.9, 2.2, { alt: cap });
    txt(s, cap, { x, y: y + d.h + 0.05, w: 5.9, h: 0.3, fontSize: 12, color: MUTED });
  });

  // 12 — AI assistant
  s = content("MANA'A Intelligence: AI with guardrails", "Product");
  img(s, "08-assistant-desktop-en.png", 0.6, 1.6, 6.6, 5.0, { alt: "Assistant screenshot" });
  txt(s, [
    { text: "Claude via the official SDK (model configurable)", options: { bullet: true, breakLine: true } },
    { text: "Repository content treated as untrusted data", options: { bullet: true, breakLine: true } },
    { text: "Metadata only by default; snippets need per-request consent; secrets never sent", options: { bullet: true, breakLine: true } },
    { text: "Schema-validated output; any nonexistent finding ID → response rejected", options: { bullet: true, breakLine: true } },
    { text: "No API key? Rule-based answers, clearly labelled “not generative AI”", options: { bullet: true } },
  ], { x: 7.6, y: 1.8, w: 5.1, h: 4.6, fontSize: 16, paraSpaceAfter: 12 });

  // 13 — Visual identity
  s = content("Visual identity", "Product");
  img(s, "logo.png", 0.6, 1.7, 1.6, 1.6, { alt: "MANA'A logo" });
  txt(s, "Shield + code brackets: protection around code", { x: 2.5, y: 2.1, w: 4.0, h: 0.9, fontSize: 16, color: MUTED });
  const sw = [["080F1C", "Deep navy"], ["111E30", "Surface"], ["31D9AD", "Emerald"], ["0EA5A5", "Teal"], ["F1F5F9", "Text"], ["EF6666", "Critical"], ["F6AA61", "High"], ["E4C265", "Medium"], ["72A9EB", "Low"]];
  sw.forEach(([hx, n], i) => {
    const x = 0.6 + i * 1.35;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 3.8, w: 1.15, h: 1.0, rectRadius: 0.06, fill: { color: hx }, line: { color: "334155", width: 0.75 }, objectName: `swatch-${n}` });
    txt(s, n, { x, y: 4.9, w: 1.2, h: 0.3, fontSize: 12 });
    txt(s, `#${hx}`, { x, y: 5.2, w: 1.2, h: 0.3, fontSize: 10, color: MUTED });
  });
  txt(s, "IBM Plex Sans Arabic for both scripts · IBM Plex Mono only for real code · the “evidence line” motif: real code with a severity bar", { x: 0.6, y: 5.9, w: 12.1, h: 0.5, fontSize: 15 });

  // 14 — Architecture & tools
  pres.addSection({ title: "Evidence" });
  s = content("Architecture and tools", "Evidence");
  const box = (t, sub, x, y, w, col) => {
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h: 0.95, rectRadius: 0.08, fill: { color: SURF }, line: { color: col, width: 1.5 }, objectName: `arch-${t}` });
    txt(s, [{ text: t, options: { bold: true, breakLine: true } }, { text: sub, options: { fontSize: 12, color: MUTED } }], { x: x + 0.15, y: y + 0.1, w: w - 0.3, h: 0.8, fontSize: 15 });
  };
  box("React UI", "TS · Vite · Tailwind · React Flow · EN/AR", 0.6, 1.7, 3.6, TEAL);
  box("FastAPI service", "sessions · limits · CSP · Pydantic", 4.85, 1.7, 3.6, EM);
  box("Anthropic Claude", "optional · validated · consent", 9.1, 1.7, 3.6, LOW);
  box("Semgrep CE", "14 MANA'A rules, pinned", 0.6, 3.4, 2.8, EM);
  box("Gitleaks / detect-secrets", "redacted output", 3.6, 3.4, 3.0, EM);
  box("OSV.dev", "exact lockfile versions", 6.8, 3.4, 2.6, EM);
  box("Remediation", "isolated copy · rescan · tests", 9.6, 3.4, 3.1, EM);
  [[4.2, 2.17, 0.65], [8.45, 2.17, 0.65]].forEach(([x, y, w], i) => s.addShape(pres.shapes.LINE, { x, y, w, h: 0, line: { color: TEAL, width: 1.5, endArrowType: "triangle" }, objectName: `a-h-${i}` }));
  s.addShape(pres.shapes.LINE, { x: 6.65, y: 2.65, w: 0, h: 0.75, line: { color: TEAL, width: 1.5, endArrowType: "triangle" }, objectName: "a-v" });
  txt(s, "Docker image (single service) · GitHub Actions: rule tests, pytest, benchmark, front-end build, Playwright E2E, Docker smoke test", { x: 0.6, y: 4.85, w: 12.1, h: 0.5, fontSize: 15, color: MUTED });
  txt(s, "Never executes uploaded code · argument-list subprocesses · ZIP traversal/bomb/symlink defences · uploads off by default", { x: 0.6, y: 5.45, w: 12.1, h: 0.5, fontSize: 15 });

  // 15 — Results & limitations
  s = content("Measured results and limitations", "Evidence");
  const c = R.code_rules, sec = R.secrets;
  s.addChart(pres.charts.BAR, [
    { name: "Code rules", labels: ["Precision", "Recall", "F1"], values: [c.precision * 100, c.recall * 100, c.f1 * 100] },
    { name: "Secrets", labels: ["Precision", "Recall", "F1"], values: [sec.precision * 100, sec.recall * 100, sec.f1 * 100] },
  ], { x: 0.6, y: 1.5, w: 6.2, h: 4.3, barDir: "col", chartColors: [HEX.accent1, HEX.accent6], showValue: true, dataLabelPosition: "outEnd",
       dataLabelFormatCode: "0.0", dataLabelColor: HEX.lt1, dataLabelFontSize: 12, dataLabelFontFace: "+mn-lt",
       valAxisMaxVal: 110, valAxisMinVal: 0, valAxisHidden: true, valGridLine: { style: "none" }, catGridLine: { style: "none" },
       catAxisLabelColor: HEX.lt2, catAxisLabelFontSize: 13, catAxisLabelFontFace: "+mn-lt", catAxisLineShow: false,
       showLegend: true, legendPos: "b", legendColor: HEX.lt1, legendFontSize: 12, legendFontFace: "+mn-lt",
       showTitle: true, title: "Evaluation benchmark (%)", titleColor: HEX.lt1, titleFontSize: 14, titleFontFace: "+mn-lt" });
  txt(s, [
    { text: `${c.tp}/${c.tp + c.fn} labelled code positives found, ${c.fp} false positives; ${R.remediation.not_detected_after_fix}/${R.remediation.attempted} template fixes no longer detected after rescan`, options: { bullet: true, breakLine: true } },
    { text: `Demo scan: median ${(R.latency_ms.demo_full_pipeline_median / 1000).toFixed(1)} s (Semgrep + secrets)`, options: { bullet: true, breakLine: true } },
    { text: `${R.dataset.fixture_files} synthetic files, written by the rule authors — not a real-world accuracy claim`, options: { bullet: true, breakLine: true, color: MED } },
    { text: `Misses: helper-built SQL, spawn with shell:true, insertAdjacentHTML, string setTimeout, tables without RLS`, options: { bullet: true, breakLine: true } },
    { text: "OSV unreachable in our build sandbox → reported “not assessed”; live AI not exercised (no key)", options: { bullet: true } },
  ], { x: 7.2, y: 1.6, w: 5.5, h: 5.0, fontSize: 15, paraSpaceAfter: 8 });
  s.addNotes(`Source: eval/results/results.json generated ${R.generated_at} by python3 eval/run_eval.py.`);

  // 16 — Team & close
  pres.addSection({ title: "Close" });
  s = pres.addSlide({ masterName: "MANAA_COVER", sectionTitle: "Close" });
  img(s, "logo.png", 0.8, 1.0, 1.1, 1.1, { alt: "MANA'A logo" });
  s.addText("Build with AI. Launch with Confidence.", { placeholder: "title" });
  txt(s, "ابنِ بالذكاء، وأطلق بثقة.", { x: 0.8, y: 4.8, w: 8.5, h: 0.5, fontSize: 24, color: EM });
  txt(s, [
    { text: "Team: ", options: { bold: true } }, { text: "[Team member names — to be added by the team]", options: { color: MED, breakLine: true } },
    { text: "Live app: ", options: { bold: true } }, { text: "[Verified URL — not yet deployed]", options: { color: MED, breakLine: true } },
    { text: "Code: ", options: { bold: true } }, { text: "github.com/yqwz1/hackathoon-team" },
  ], { x: 0.8, y: 5.55, w: 11.5, h: 1.3, fontSize: 17, paraSpaceAfter: 6 });

  const out = path.join(__dirname, "MANAA-NAMKKEN-2026.pptx");
  await pres.writeFile({ fileName: out });
  await applyTheme(out, THEME);
  console.log("wrote", out);
})();
