// Builds deliverables/deck/MANAA-NAMKKEN-2026.pptx — 16 slides, structured (theme + layouts + sections).
// Data on slides 4 and 15 comes from verified sources and eval/results/results.json.
const pptxgen = require("pptxgenjs");
const fs = require("fs");
const path = require("path");
const { applyTheme } = require(process.env.PPTX_SKILL + "/scripts/apply_theme.js");

const RES = (d) => JSON.parse(fs.readFileSync(path.join(__dirname, "../../eval/results", d, "results.json"), "utf8"));
const R0 = RES("original-2026.12.0"), HB = RES("heldout-original-rules"), HR = RES("heldout-revised-rules");
const IMG = (n) => path.join(__dirname, "img", n);
const pngSize = (n) => { const b = fs.readFileSync(IMG(n)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
const APP_URL = process.env.APP_URL || "";
const SIZES = {
  "01-landing-desktop-en.png": [1184, 820], "04-dashboard-desktop-en.png": [1184, 820], "06-finding-detail-desktop-en.png": [1184, 900],
  "07-architecture-map-desktop-en.png": [1184, 640], "08-assistant-desktop-en.png": [1184, 820], "10-remediation-verified-desktop-en.png": [1184, 680],
  "09-remediation-proposal-desktop-en.png": [1184, 680], "14-dashboard-desktop-ar.png": [1185, 1120], "11-passport-desktop-en.png": [1184, 1100],
  "19-dashboard-mobile-en.png": [780, 1700], "logo.png": [512, 512], "qr.png": [600, 600],
};

const THEME = {
  name: "MANAA", headFontFace: "Inter", bodyFontFace: "Inter",
  // AI × Cybersecurity palette: Cyber Black, Dark Navy, Lavender / AI Violet accents, Cyber Cyan secondary.
  colors: { dk1: "070A12", lt1: "F8FAFC", dk2: "111827", lt2: "9AA6BD", accent1: "A78BFA", accent2: "22D3EE",
            accent3: "EF6666", accent4: "F6AA61", accent5: "E4C265", accent6: "72A9EB", hlink: "22D3EE", folHlink: "A78BFA" },
};
const HEX = THEME.colors;

(async () => {
  const pres = new pptxgen();
  pres.layout = "LAYOUT_WIDE"; // 13.33 x 7.5
  pres.title = "MANA'A: NAMKKEN AI Hackathon 2026";
  pres.author = "MANA'A team";
  pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
  const C = pres.SchemeColor;
  const NAVY = C.text1, SURF = C.text2, INK = C.background1, MUTED = C.background2;
  const EM = C.accent1, TEAL = C.accent2, CRIT = C.accent3, HIGH = C.accent4, MED = C.accent5, LOW = C.accent6;

  pres.defineSlideMaster({
    title: "MANAA_COVER", background: { path: IMG("backdrop.png") },
    objects: [{ placeholder: { options: { name: "title", type: "title", x: 0.8, y: 2.6, w: 9.5, h: 1.3, fontSize: 54, bold: true, color: INK, valign: "top", align: "left", margin: 0 }, text: "" } }],
  });
  pres.defineSlideMaster({
    title: "MANAA_CONTENT", background: { path: IMG("backdrop.png") },
    objects: [
      { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 0.4, w: 12.1, h: 0.85, fontSize: 36, bold: true, color: INK, valign: "top", align: "left", margin: 0 }, text: "" } },
      { text: { text: "MANA'A · مناعة   |   NAMKKEN AI Hackathon 2026", options: { x: 0.6, y: 7.0, w: 7, h: 0.3, fontSize: 10, color: MUTED, margin: 0, fontFace: "IBM Plex Sans Arabic" } } },
    ],
    slideNumber: { x: 12.2, y: 7.0, w: 0.5, h: 0.3, fontSize: 10, color: MUTED, align: "right" },
  });

  const img = (s, name, x, y, maxW, maxH, extra = {}) => {
    const [pw, ph] = SIZES[name] || pngSize(name);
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
  s.addText([{ text: "MANA'A  " }, { text: "مناعة", options: { fontFace: "IBM Plex Sans Arabic" } }], { placeholder: "title" });
  txt(s, "Build with AI. Launch with Confidence.", { x: 0.8, y: 4.05, w: 8.5, h: 0.5, fontSize: 24, color: EM });
  txt(s, "ابنِ بالذكاء، وأطلق بثقة.", { x: 0.8, y: 4.6, w: 8.5, h: 0.5, fontSize: 22, color: INK, rtlMode: true, align: "left", fontFace: "IBM Plex Sans Arabic" });
  txt(s, "AI-powered code security platform · NAMKKEN AI Hackathon 2026", { x: 0.8, y: 5.6, w: 8.5, h: 0.4, fontSize: 14, color: MUTED });
  img(s, "c4-landing-en.png", 7.3, 1.35, 5.5, 4.9, { alt: "MANA'A landing page in production: shield and neural network centerpiece" });
  s.addNotes("Introduce MANA'A: an evidence-based security assistant for people who build apps with AI.");

  // 2 — Context
  pres.addSection({ title: "Problem" });
  s = content("AI made building fast; security review lagged", "Problem");
  const ctx = [
    ["Anyone can ship", "AI coding tools and app builders turn an idea into a deployed web app in hours, often in the hands of people with no security training."],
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
                ["Fix safely", "Automated changes can break the app, and nobody says how well a fix was actually verified."]];
  prob.forEach(([h, b], i) => {
    const y = 1.75 + i * 1.65;
    txt(s, h, { x: 0.6, y, w: 2.6, h: 1.2, fontSize: 30, bold: true, color: [CRIT, HIGH, MED][i] });
    txt(s, b, { x: 3.3, y: y + 0.08, w: 5.2, h: 1.3, fontSize: 17 });
  });
  img(s, "c2-select-policy-en.png", 8.9, 1.7, 3.9, 4.9, { alt: "Evidence-specific finding explanation" });

  // 4 — Evidence
  s = content("The evidence: the risk is measurable and real", "Problem");
  const ev = [["45%", "of AI coding tasks produced vulnerable code across 100+ LLMs", "Veracode GenAI Code Security Report, Jul 2025", CRIT],
              ["38%", "still vulnerable in the Oct 2026 update. Improving, but the weakest models remain at 44% to 50%", "Veracode, 29 Oct 2026", HIGH],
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
  txt(s, "Sara, 22, student founder", { x: 1.0, y: 2.0, w: 6.6, h: 0.5, fontSize: 24, bold: true });
  txt(s, [
    { text: "Ships a React + Supabase + Express marketplace built mostly with AI tools", options: { bullet: true, breakLine: true } },
    { text: "Comfortable deploying; no security training", options: { bullet: true, breakLine: true } },
    { text: "Prefers explanations in Arabic", options: { bullet: true, breakLine: true } },
    { text: "Needs: what matters first, why, and a fix she can trust", options: { bullet: true } },
  ], { x: 1.0, y: 2.7, w: 6.6, h: 3.4, fontSize: 17, paraSpaceAfter: 10 });
  panel(s, 8.3, 1.7, 4.4, 4.8, "persona-omar");
  txt(s, "Omar, 29, startup developer", { x: 8.65, y: 2.0, w: 3.8, h: 0.9, fontSize: 20, bold: true });
  txt(s, "Wants a fast pre-release check, technical detail with CWE references, a patch to review, and a printable summary for customers.", { x: 8.65, y: 3.0, w: 3.75, h: 3.0, fontSize: 16, color: MUTED });
  txt(s, "Personas are proposed design targets, not interview results.", { x: 0.6, y: 6.6, w: 8, h: 0.3, fontSize: 11, color: MUTED });

  // 6 — Solution
  pres.addSection({ title: "Solution" });
  s = content("Find it, understand it, fix it, with evidence", "Solution");
  const sol = [["Real security scanning", "Semgrep CE with 14 tested MANA'A rules, an SQL access-control check, Gitleaks secrets and OSV dependency advisories.", EM],
               ["Explainable intelligence", "CWE/OWASP knowledge base in English and Arabic, plus a live Gemini assistant that can only cite findings that exist.", TEAL],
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
  const lad = [["Fix suggested", MUTED], ["Fix applied to a copy", LOW], ["No longer detected", TEAL], ["Functional test passed", EM]];
  lad.forEach(([t, col], i) => {
    const y = 5.4 - i * 1.0, x = 0.6 + i * 0.55;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w: 4.6, h: 0.75, rectRadius: 0.08, fill: { color: SURF }, line: { color: col, width: 2 }, objectName: `ladder-${i}` });
    txt(s, t, { x: x + 0.3, y, w: 4.1, h: 0.75, fontSize: 18, bold: i === 3, color: col === MUTED ? INK : col, valign: "middle" });
  });
  txt(s, "…or “Still detected” / “Functional test failed” when that is what happened.", { x: 0.6, y: 6.35, w: 6.5, h: 0.4, fontSize: 14, color: CRIT });
  txt(s, [
    { text: "For AI-assisted builders who need to launch safely, MANA'A turns scanner evidence into plain-language priorities and fixes they can verify.", options: { breakLine: true } },
    { text: " ", options: { breakLine: true } },
    { text: "Two engines agreeing is “corroborated”, never “verified”. Only a reviewed functional test can mark a weakness independently verified, and only on the internal demo, because uploaded code is never run.", options: { color: MUTED, breakLine: true } },
    { text: " ", options: { breakLine: true } },
    { text: "Where context decides, such as a catalogue that is public on purpose, a person records the decision and the reason. It is labelled a human decision and never hides the evidence.", options: { color: EM } },
  ], { x: 7.9, y: 1.6, w: 4.8, h: 5.0, fontSize: 16 });

  // 8 — Differentiation
  s = content("Where MANA'A fits", "Solution");
  const H = (t) => ({ text: t, options: { bold: true, color: INK, fill: { color: SURF } } });
  const rows = [
    [H("Product"), H("Verified public offering (Dec 2026)"), H("MANA'A's different focus")],
    ["GitHub Copilot Autofix", "LLM fix suggestions for CodeQL alerts; free on public repositories, private repos need GitHub Code Security", "No repository or CodeQL setup: try a guided demo instantly"],
    ["Snyk Code", "Developer SAST with DeepCode AI fixes; free plan and paid tiers", "Plain-language, bilingual explanations for non-specialists"],
    ["Semgrep Assistant", "AI triage and remediation for Semgrep findings, on the Semgrep AppSec Platform", "Uses Semgrep CE as one engine; adds honest fix-verification levels"],
  ].map((r, ri) => ri === 0 ? r : r.map((c, ci) => ({ text: c, options: { color: ci === 2 ? EM : (ci === 0 ? INK : MUTED), bold: ci === 0 } })));
  s.addTable(rows, { x: 0.6, y: 1.6, w: 12.1, colW: [2.6, 5.2, 4.3], fontSize: 14, fontFace: "Inter", color: INK,
                     border: { type: "solid", pt: 0.75, color: "1E2E45" }, fill: { color: NAVY }, valign: "middle", rowH: 0.95, margin: 0.1 });
  txt(s, "Sources: GitHub Docs, snyk.io, semgrep.dev (see docs/02_COMPETITOR_ANALYSIS.md). We make no claims about competitors' language support. They are far broader and deeper than this MVP.", { x: 0.6, y: 5.9, w: 12, h: 0.6, fontSize: 12, color: MUTED });

  // 9 — MVP features
  pres.addSection({ title: "Product" });
  s = content("Three MVP features, all working", "Product");
  txt(s, [
    { text: "Real scanning", options: { bold: true, color: EM, breakLine: true } },
    { text: "File, line, CWE, OWASP, evidence level, redacted secrets; scanner status and what was not assessed", options: { breakLine: true } },
    { text: " ", options: { breakLine: true, fontSize: 8 } },
    { text: "Explainable intelligence", options: { bold: true, color: TEAL, breakLine: true } },
    { text: "Evidence-specific detected / why / impact / fix / verify / limits, EN/AR; live Gemini assistant that rejects unknown finding IDs", options: { breakLine: true } },
    { text: " ", options: { breakLine: true, fontSize: 8 } },
    { text: "Fix, verify and review", options: { bold: true, color: LOW, breakLine: true } },
    { text: "Diff → approve → isolated copy → static re-check → functional test (demo) → human review decision → Security Passport" },
  ], { x: 0.6, y: 1.7, w: 5.0, h: 4.9, fontSize: 16 });
  img(s, "c4-dashboard-en.png", 6.0, 1.6, 6.7, 5.2, { alt: "Security overview dashboard screenshot" });

  // 10 — User journey
  s = content("A first-time user can finish without instructions", "Product");
  const steps = ["Try demo", "Real scan", "Overview", "Finding detail", "Review & fix", "Passport"];
  steps.forEach((t, i) => {
    const x = 0.6 + i * 2.05;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 2.3, w: 1.75, h: 1.1, rectRadius: 0.08, fill: { color: SURF }, line: { color: i === 4 ? EM : "1E2E45", width: 1.5 }, objectName: `step-${i}` });
    txt(s, t, { x: x + 0.05, y: 2.3, w: 1.65, h: 1.1, fontSize: 15, bold: true, align: "center", valign: "middle" });
    txt(s, String(i + 1), { x, y: 1.85, w: 1.75, h: 0.35, fontSize: 13, color: EM, align: "center" });
    if (i < steps.length - 1) s.addShape(pres.shapes.LINE, { x: x + 1.78, y: 2.85, w: 0.24, h: 0, line: { color: TEAL, width: 1.5, endArrowType: "triangle" }, objectName: `arrow-${i}` });
  });
  txt(s, [
    { text: "Verified by automation: ", options: { bold: true } },
    { text: process.env.TEST_LINE || "[test results filled from CI]" },
  ], { x: 0.6, y: 4.0, w: 12.1, h: 1.1, fontSize: 16 });
  txt(s, [
    { text: "Public demo, stated plainly: ", options: { bold: true, color: INK } },
    { text: "two bundled projects; external uploads disabled for security; live Gemini assistant on demo data only, with consent and usage limits." },
  ], { x: 0.6, y: 5.25, w: 12.1, h: 0.7, fontSize: 15, color: MUTED });
  txt(s, "When a scan finishes the results open on their own; if the network stalls, MANA'A shows the last real status and a way to continue.", { x: 0.6, y: 6.0, w: 12.1, h: 0.6, fontSize: 14, color: MUTED });

  // 11 — Screenshots
  s = content("The application", "Product");
  const shots = [["k2-review-en.png", "Human review: decision + reason, labelled human"], ["c4-verified-en.png", "Fix pipeline: functional test passed, follow-up still listed"],
                 ["k2-select-policy-ar.png", "Full Arabic RTL, same technical meaning"], ["c4-passport-en.png", "Security Passport: automated assessment report"]];
  shots.forEach(([f, cap], i) => {
    const x = 0.6 + (i % 2) * 6.15, y = 1.5 + Math.floor(i / 2) * 2.75;
    const d = img(s, f, x, y, 5.9, 2.2, { alt: cap });
    txt(s, cap, { x, y: y + d.h + 0.05, w: 5.9, h: 0.3, fontSize: 12, color: MUTED });
  });

  // 12 — AI assistant
  s = content("Live generative AI, kept honest", "Product");
  const dEn = img(s, "c3-ai-live-en.png", 0.6, 1.45, 6.2, 2.45, { alt: "Production screenshot: live Gemini answer in English about F-017, with evidence, risks and unknowns" });
  txt(s, process.env.AI_CAP_EN || "English: real production Gemini answer (7 Dec, captured before the visual redesign)", { x: 0.6, y: 1.5 + dEn.h + 0.03, w: 6.1, h: 0.28, fontSize: 11, color: MUTED });
  const dAr = img(s, "c3-ai-live-ar.png", 0.6, 4.3, 6.2, 2.4, { alt: "Production screenshot: live Gemini answer in Arabic about F-001" });
  txt(s, process.env.AI_CAP_AR || "Arabic: real production Gemini answer (7 Dec, captured before the visual redesign)", { x: 0.6, y: 4.3 + dAr.h + 0.03, w: 6.1, h: 0.28, fontSize: 11, color: MUTED });
  txt(s, [{ text: "Google Gemini, " }, { text: "gemini-3.1-flash-lite", options: { fontFace: "JetBrains Mono", fontSize: 15 } }, { text: ", free tier" }], { x: 7.1, y: 1.5, w: 5.6, h: 0.45, fontSize: 17, bold: true, color: EM });
  txt(s, [
    { text: "Grounded in this scan's findings and the CWE/OWASP knowledge base", options: { bullet: true, breakLine: true } },
    { text: "Separates evidence, risks and what cannot be known", options: { bullet: true, breakLine: true } },
    { text: "Explains and prioritises; detection stays with the scanners", options: { bullet: true } },
  ], { x: 7.1, y: 2.0, w: 5.6, h: 1.5, fontSize: 14, paraSpaceAfter: 5 });
  txt(s, "Guardrails", { x: 7.1, y: 3.55, w: 5.6, h: 0.4, fontSize: 17, bold: true, color: TEAL });
  txt(s, [
    { text: "Unknown IDs (F-999) or invented sources: answer rejected", options: { bullet: true, breakLine: true } },
    { text: "Consent first; demo data only; secrets and keys never sent", options: { bullet: true, breakLine: true } },
    { text: "Prompt injection refused; severity and reviews never changed", options: { bullet: true, breakLine: true } },
    { text: "200/day, 8/min, 25 per session; fallback labelled “not generative AI”", options: { bullet: true } },
  ], { x: 7.1, y: 4.0, w: 5.6, h: 2.0, fontSize: 14, paraSpaceAfter: 5 });
  txt(s, process.env.AI_LINE || "12/12 live Gemini integration tests pass in CI; 22 mocked tests reported separately.", { x: 7.1, y: 6.15, w: 5.6, h: 0.6, fontSize: 12, color: MED });
  s.addNotes("Both screenshots are genuine answers from the public deployment (Google Gemini, free tier), captured 7 Dec 2026 on synthetic demo data. The model explains scanner evidence; it does not test or verify vulnerabilities.");

  // 13 — Visual identity
  s = content("Visual identity", "Product");
  img(s, "logo.png", 0.6, 1.7, 1.6, 1.6, { alt: "MANA'A logo" });
  txt(s, "A security shield with a small neural network inside that narrows to one cyan output node: protection, artificial intelligence and a trusted outcome.", { x: 2.5, y: 1.85, w: 5.2, h: 1.3, fontSize: 15, color: MUTED });
  img(s, "c4-landing-en.png", 8.2, 1.5, 4.5, 2.2, { alt: "Redesigned MANA'A landing page in production" });
  const sw = [["070A12", "Cyber Black"], ["111827", "Dark Navy"], ["8B5CF6", "AI Violet"], ["A78BFA", "Lavender"], ["22D3EE", "Cyber Cyan"], ["F8FAFC", "Text"], ["34D399", "Verified"], ["EF6666", "Critical"], ["F6AA61", "High"]];
  sw.forEach(([hx, n], i) => {
    const x = 0.6 + i * 1.35;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 3.8, w: 1.15, h: 1.0, rectRadius: 0.06, fill: { color: hx }, line: { color: "2C3656", width: 0.75 }, objectName: `swatch-${n}` });
    txt(s, n, { x, y: 4.9, w: 1.2, h: 0.3, fontSize: 12 });
    txt(s, `#${hx}`, { x, y: 5.2, w: 1.2, h: 0.3, fontSize: 10, color: MUTED });
  });
  txt(s, "Inter for English, IBM Plex Sans Arabic for Arabic and JetBrains Mono for code. Violet leads, cyan supports, green appears only for verified results, and severity colours keep their meaning. Motifs: circuit traces, neural nodes and editor-style code panels.", { x: 0.6, y: 5.75, w: 12.1, h: 0.8, fontSize: 14 });

  // 14 — Architecture & tools
  pres.addSection({ title: "Evidence" });
  s = content("A hybrid engine without a custom model", "Evidence");
  const layers = [
    ["Static analysis", "Semgrep CE + 14 tested rules; SQL access-control check", EM],
    ["Secret detection", "Gitleaks (verified live in CI); values always redacted", EM],
    ["Dependency intelligence", "OSV.dev advisories for exact lockfile versions (verified live in CI)", EM],
    ["Security knowledge base", "Curated CWE / OWASP explanations in Arabic and English", TEAL],
    ["Pretrained LLM (Gemini)", "gemini-3.1-flash-lite on the free tier. It explains and prioritises, and never adds findings", LOW],
    ["Evidence-based remediation", "Isolated copy, rescan, functional tests, honest status", MED],
  ];
  layers.forEach(([h, b, col], i) => {
    const x = 0.6 + (i % 3) * 4.1, y = 1.6 + Math.floor(i / 3) * 1.95;
    panel(s, x, y, 3.8, 1.7, `layer-${i}`);
    s.addShape(pres.shapes.OVAL, { x: x + 0.3, y: y + 0.3, w: 0.35, h: 0.35, fill: { color: col }, objectName: `layer-dot-${i}` });
    txt(s, h, { x: x + 0.8, y: y + 0.27, w: 2.85, h: 0.5, fontSize: 15, bold: true });
    txt(s, b, { x: x + 0.3, y: y + 0.95, w: 3.3, h: 0.7, fontSize: 12.5, color: MUTED });
  });
  txt(s, "Detection is deterministic and auditable; the pretrained model only works on top of that evidence. No model is trained: there is no labelled data to justify it, and it would reduce auditability.", { x: 0.6, y: 5.65, w: 12.1, h: 0.7, fontSize: 15 });
  txt(s, "React · FastAPI · Docker (built and run in CI) · GitHub Actions", { x: 0.6, y: 6.4, w: 12.1, h: 0.35, fontSize: 12, color: MUTED });

  // 15 — Results & limitations
  s = content("Measured results and limitations", "Evidence");
  const hu = (n, d) => Math.round((n * 1000) / d) / 10;   // exact half-up to one decimal from integer counts
  const pc = (r) => { const { tp, fp, fn } = r.code_rules; return [hu(tp, tp + fp), hu(tp, tp + fn), hu(2 * tp, 2 * tp + fp + fn)]; };
  s.addChart(pres.charts.BAR, [
    { name: `Original rules ${HB.environment.ruleset}`, labels: ["Precision", "Recall", "F1"], values: pc(HB) },
    { name: `Revised rules ${HR.environment.ruleset}`, labels: ["Precision", "Recall", "F1"], values: pc(HR) },
  ], { x: 0.6, y: 1.5, w: 6.2, h: 4.4, barDir: "col", chartColors: [HEX.lt2, HEX.accent1], showValue: true, dataLabelPosition: "outEnd",
       dataLabelFormatCode: "0.0", dataLabelColor: HEX.lt1, dataLabelFontSize: 12, dataLabelFontFace: "+mn-lt",
       valAxisMaxVal: 110, valAxisMinVal: 0, valAxisHidden: true, valGridLine: { style: "none" }, catGridLine: { style: "none" },
       catAxisLabelColor: HEX.lt2, catAxisLabelFontSize: 13, catAxisLabelFontFace: "+mn-lt", catAxisLineShow: false,
       showLegend: true, legendPos: "b", legendColor: HEX.lt1, legendFontSize: 12, legendFontFace: "+mn-lt",
       showTitle: true, title: `Held-out set: ${HR.dataset.expected_code_positives} labelled cases, ${HR.dataset.fixture_files} files (%)`, titleColor: HEX.lt1, titleFontSize: 14, titleFontFace: "+mn-lt" });
  const c = HR.code_rules;
  txt(s, [
    { text: `Held-out set, committed before the rule changes: ${c.tp}/${c.tp + c.fn} found, ${c.fp} false positive`, options: { bullet: true, breakLine: true } },
    { text: `Original benchmark preserved: ${R0.code_rules.tp}/${R0.code_rules.tp + R0.code_rules.fn} found, 0 false positives (reproduced exactly)`, options: { bullet: true, breakLine: true } },
    { text: `Template fixes: ${HR.remediation.not_detected_after_fix}/${HR.remediation.attempted} cleared on rescan; demo scan ≈ ${(HR.latency_ms.demo_full_pipeline_median / 1000).toFixed(1)} s`, options: { bullet: true, breakLine: true } },
    { text: "Still missed: aliasing, wrapper functions, document.write", options: { bullet: true, breakLine: true } },
    { text: "Live in CI: Gitleaks 8.21.2, OSV API, and the container passing the full journey and the UAT suite", options: { bullet: true, breakLine: true } },
    { text: "Small synthetic sets written by the rule author, not real-world accuracy", options: { bullet: true, color: MED } },
  ], { x: 7.2, y: 1.5, w: 5.5, h: 5.2, fontSize: 14, paraSpaceAfter: 6 });
  s.addNotes(`Sources: eval/results/SUMMARY.md; heldout-revised-rules generated ${HR.generated_at}.`);

  // 16 — Team & close
  pres.addSection({ title: "Close" });
  s = pres.addSlide({ masterName: "MANAA_CONTENT", sectionTitle: "Close" });
  s.addText([{ text: "Meet the Team  " }, { text: "فريق العمل", options: { fontFace: "IBM Plex Sans Arabic", color: EM } }], { placeholder: "title" });
  const TEAM = [["Aseel Sami Melebari", "أصيل سامي مليباري"], ["Whaib Walaa Mohammed", "وهيب ولاء محمد"], ["Ahmed Ashraf Bakhsh", "أحمد أشرف بخش"]];
  TEAM.forEach(([en, ar], i) => {
    const x = 0.6 + i * 3.05;
    panel(s, x, 1.55, 2.85, 2.05, `member-${i + 1}`);
    s.addShape(pres.shapes.RECTANGLE, { x, y: 1.55, w: 2.85, h: 0.05, fill: { color: i === 1 ? TEAL : EM }, line: { type: "none" }, objectName: `member-accent-${i + 1}` });
    txt(s, en, { x: x + 0.25, y: 1.85, w: 2.4, h: 0.75, fontSize: 15, bold: true, valign: "top" });
    s.addShape(pres.shapes.LINE, { x: x + 0.25, y: 2.72, w: 2.35, h: 0, line: { color: "2C3656", width: 0.75 }, objectName: `member-rule-${i + 1}` });
    txt(s, ar, { x: x + 0.25, y: 2.85, w: 2.35, h: 0.5, fontSize: 15, color: MUTED, fontFace: "IBM Plex Sans Arabic", align: "right", rtlMode: true });
  });
  img(s, "logo.png", 0.6, 4.05, 0.85, 0.85, { alt: "MANA'A logo" });
  txt(s, "Build with AI. Launch with Confidence.", { x: 1.65, y: 4.05, w: 7.2, h: 0.5, fontSize: 24, bold: true });
  txt(s, "ابنِ بالذكاء، وأطلق بثقة.", { x: 1.65, y: 4.55, w: 7.2, h: 0.45, fontSize: 20, color: EM, rtlMode: true, align: "left", fontFace: "IBM Plex Sans Arabic" });
  txt(s, [
    { text: "Live app: ", options: { bold: true } }, { text: APP_URL, options: { color: TEAL, hyperlink: { url: APP_URL }, breakLine: true } },
    { text: "Code: ", options: { bold: true } }, { text: "github.com/yqwz1/hackathoon-team" },
  ], { x: 0.6, y: 5.45, w: 8.6, h: 0.9, fontSize: 16, paraSpaceAfter: 6 });
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 10.05, y: 1.55, w: 2.65, h: 2.65, rectRadius: 0.06, fill: { color: "FFFFFF" }, line: { color: "A78BFA", width: 1.5 }, objectName: "qr-frame" });
  s.addImage({ path: IMG("qr.png"), x: 10.2, y: 1.7, w: 2.35, h: 2.35, altText: `QR code linking to ${APP_URL}`, objectName: "qr" });
  txt(s, "Scan to try the live demo", { x: 10.05, y: 4.3, w: 2.65, h: 0.35, fontSize: 12, color: MUTED, align: "center" });
  s.addNotes("Team members are listed in the order provided by the team. No roles are stated.");

  const out = path.join(__dirname, "MANAA-NAMKKEN-2026.pptx");
  await pres.writeFile({ fileName: out });
  await applyTheme(out, THEME);
  console.log("wrote", out);
})();
