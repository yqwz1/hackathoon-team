// Builds deliverables/deck/MANAA-NAMKKEN-2026.pptx: 16 slides in the order of NAMKKEN's Day 5 guide
// (opening, idea, product, identity, why it works, close), in MANA'A's own identity.
// Data on slides 2 and 14 comes from verified sources and eval/results/results.json.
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

  const TEAM = [["Aseel Sami Melebari", "أصيل سامي مليباري"], ["Wahib Walaa Mohammed", "وهيب ولاء محمد"], ["Ahmed Ashraf Bakhsh", "أحمد أشرف بخش"]];
  const AR = { fontFace: "IBM Plex Sans Arabic", rtlMode: true };
  const MONO = { fontFace: "JetBrains Mono" };
  const cap = (s, t, x, y, w) => txt(s, t, { x, y, w, h: 0.3, fontSize: 11, color: MUTED });

  // ───────────── OPENING
  // 1 · Cover: app name, one line on what it does, the names (Day 5 guide, slide 1)
  pres.addSection({ title: "Opening" });
  let s = pres.addSlide({ masterName: "MANAA_COVER", sectionTitle: "Opening" });
  img(s, "logo.png", 0.8, 0.75, 1.15, 1.15, { alt: "MANA'A shield logo" });
  s.addText([{ text: "MANA'A  " }, { text: "مناعة", options: { fontFace: "IBM Plex Sans Arabic" } }], { placeholder: "title" });
  txt(s, "Finds security gaps in AI-built code, explains them in Arabic or English, and helps you fix them safely.", { x: 0.8, y: 3.95, w: 6.2, h: 0.95, fontSize: 18 });
  txt(s, "Build with AI. Launch with Confidence.", { x: 0.8, y: 4.95, w: 6.2, h: 0.45, fontSize: 20, bold: true, color: EM });
  TEAM.forEach(([en, ar], i) => {
    const x = 0.8 + i * 2.25;
    s.addShape(pres.shapes.LINE, { x, y: 5.75, w: 2.05, h: 0, line: { color: i === 1 ? "22D3EE" : "A78BFA", width: 1.5 }, objectName: `cover-member-rule-${i + 1}` });
    txt(s, en, { x, y: 5.85, w: 2.2, h: 0.4, fontSize: 11.5, bold: true });
    txt(s, ar, { x, y: 6.25, w: 2.05, h: 0.35, fontSize: 12, color: MUTED, align: "right", ...AR });
  });
  img(s, "c4-landing-en.png", 7.3, 1.2, 5.5, 4.9, { alt: "MANA'A landing page in production" });
  txt(s, "NAMKKEN AI Hackathon 2026", { x: 7.3, y: 6.35, w: 5.5, h: 0.3, fontSize: 12, color: MUTED, align: "right" });
  s.addNotes("Introduce MANA'A and the team. Team members are listed in the order provided by the team; no roles are stated.");

  // ───────────── IDEA
  // 2 · Problem
  pres.addSection({ title: "Idea" });
  s = content("AI sped up building, not security review", "Idea");
  txt(s, "Builders who are not security specialists cannot see the gaps, do not understand the reports, and fear that a fix will break the app.", { x: 0.6, y: 1.35, w: 12.1, h: 0.6, fontSize: 16, color: MUTED });
  const ev = [["45%", "of AI coding tasks produced vulnerable code across 100+ models", "Veracode, Jul 2025", CRIT],
              ["38%", "still vulnerable in the Oct 2026 update", "Veracode, 29 Oct 2026", HIGH],
              ["CVE-2025-48757", "Open Supabase access rules in AI-generated apps exposed data", "NIST NVD", MED]];
  ev.forEach(([big, lbl, src, col], i) => {
    const x = 0.6 + i * 4.1;
    panel(s, x, 2.25, 3.8, 3.5, `evidence-${i}`);
    txt(s, big, { x: x + 0.3, y: 2.5, w: 3.3, h: 1.2, fontSize: i === 2 ? 26 : 60, bold: true, color: col, valign: "bottom" });
    txt(s, lbl, { x: x + 0.3, y: 3.85, w: 3.25, h: 1.2, fontSize: 16 });
    txt(s, src, { x: x + 0.3, y: 5.2, w: 3.25, h: 0.35, fontSize: 11, color: MUTED });
  });
  txt(s, "Stanford, ACM CCS 2023: people using an AI assistant wrote less secure code and felt more confident that it was secure.", { x: 0.6, y: 6.05, w: 12.1, h: 0.5, fontSize: 14, color: MUTED, italic: true });
  s.addNotes("Sources: veracode.com press releases (30 Jul 2025, 29 Oct 2026); nvd.nist.gov/vuln/detail/CVE-2025-48757; arxiv.org/abs/2211.03622.");

  // 3 · Solution
  s = content("Scan, understand and fix with evidence", "Idea");
  txt(s, "One flow from a real scan to a verified fix, in Arabic or English.", { x: 0.6, y: 1.35, w: 12.1, h: 0.5, fontSize: 16, color: MUTED });
  const sol = [["Scan", "Real engines: Semgrep CE with 14 tested MANA'A rules, an SQL access check, Gitleaks and OSV.", EM],
               ["Understand", "Plain explanations grounded in CWE and OWASP, plus a live Gemini assistant that only cites findings that exist.", TEAL],
               ["Fix and verify", "Review a diff, approve, apply to an isolated copy, rescan and run a defensive test.", LOW]];
  sol.forEach(([h, b, col], i) => {
    const x = 0.6 + i * 4.1;
    panel(s, x, 2.1, 3.8, 3.4, `sol-${i}`);
    s.addShape(pres.shapes.OVAL, { x: x + 0.35, y: 2.45, w: 0.5, h: 0.5, fill: { color: col }, objectName: `sol-dot-${i}` });
    txt(s, h, { x: x + 0.35, y: 3.1, w: 3.1, h: 0.6, fontSize: 22, bold: true });
    txt(s, b, { x: x + 0.35, y: 3.75, w: 3.1, h: 1.65, fontSize: 15, color: MUTED });
  });
  txt(s, "An evidence-based assistant, not a certificate. A clean scan is never presented as proof of security.", { x: 0.6, y: 5.85, w: 12.1, h: 0.5, fontSize: 16, color: MED });

  // 4 · Target audience
  s = content("Who it is for", "Idea");
  txt(s, "Builders who ship with AI tools and have no security specialist on the team.", { x: 0.6, y: 1.35, w: 12.1, h: 0.5, fontSize: 16, color: MUTED });
  panel(s, 0.6, 2.05, 7.4, 4.4, "persona-sara");
  txt(s, "Sara, 22, student founder in Riyadh", { x: 1.0, y: 2.3, w: 6.6, h: 0.5, fontSize: 22, bold: true });
  txt(s, [
    { text: "Ships a React and Supabase app built mostly with AI tools", options: { bullet: true, breakLine: true } },
    { text: "No security training; prefers explanations in Arabic", options: { bullet: true, breakLine: true } },
    { text: "Needs to know what matters first and a fix she can trust", options: { bullet: true } },
  ], { x: 1.0, y: 3.0, w: 6.6, h: 3.0, fontSize: 17, paraSpaceAfter: 10 });
  panel(s, 8.3, 2.05, 4.4, 4.4, "persona-omar");
  txt(s, "Omar, 29, startup developer", { x: 8.65, y: 2.3, w: 3.8, h: 0.9, fontSize: 20, bold: true });
  txt(s, "Wants a fast check before release, CWE detail, a patch to review and a printable summary.", { x: 8.65, y: 3.3, w: 3.75, h: 2.5, fontSize: 16, color: MUTED });
  txt(s, "Personas are proposed design targets, not interview results.", { x: 0.6, y: 6.6, w: 8, h: 0.3, fontSize: 11, color: MUTED });

  // 5 · Value proposition (from → to)
  s = content("From ignored reports to verified fixes", "Idea");
  panel(s, 0.6, 1.6, 5.6, 4.6, "from-panel");
  txt(s, "From", { x: 0.95, y: 1.85, w: 5, h: 0.5, fontSize: 18, bold: true, color: CRIT });
  txt(s, [
    { text: "Long English reports full of jargon", options: { bullet: true, breakLine: true } },
    { text: "No idea which issue matters first", options: { bullet: true, breakLine: true } },
    { text: "Fixes that might break the app, with no proof they worked", options: { bullet: true } },
  ], { x: 0.95, y: 2.5, w: 5, h: 3.4, fontSize: 17, color: MUTED, paraSpaceAfter: 10 });
  s.addShape(pres.shapes.RIGHT_ARROW, { x: 6.35, y: 3.55, w: 0.6, h: 0.6, fill: { color: "8B5CF6" }, line: { type: "none" }, objectName: "from-to-arrow" });
  panel(s, 7.1, 1.6, 5.6, 4.6, "to-panel");
  txt(s, "To", { x: 7.45, y: 1.85, w: 5, h: 0.5, fontSize: 18, bold: true, color: TEAL });
  txt(s, [
    { text: "A short list with file, line and evidence", options: { bullet: true, breakLine: true } },
    { text: "Explanations in Arabic or English", options: { bullet: true, breakLine: true } },
    { text: "Fixes with an honest verification level: suggested, applied, no longer detected, functional test passed", options: { bullet: true } },
  ], { x: 7.45, y: 2.5, w: 5, h: 3.4, fontSize: 17, paraSpaceAfter: 10 });
  txt(s, "Two engines agreeing is “corroborated”, never “verified”. Context decisions are recorded by a person and labelled as human.", { x: 0.6, y: 6.35, w: 12.1, h: 0.45, fontSize: 13, color: MUTED });

  // ───────────── PRODUCT
  // 6 · First version and features
  pres.addSection({ title: "Product" });
  s = content("The first version", "Product");
  txt(s, "Three features, all working on the live site.", { x: 0.6, y: 1.35, w: 5.2, h: 0.5, fontSize: 16, color: MUTED });
  txt(s, [
    { text: "Real security scanning", options: { bold: true, color: EM, breakLine: true } },
    { text: "File, line, CWE, OWASP, evidence level, redacted secrets, scanner status", options: { breakLine: true } },
    { text: " ", options: { breakLine: true, fontSize: 8 } },
    { text: "Explainable AI security intelligence", options: { bold: true, color: TEAL, breakLine: true } },
    { text: "Knowledge base in English and Arabic and a constrained live assistant", options: { breakLine: true } },
    { text: " ", options: { breakLine: true, fontSize: 8 } },
    { text: "Safe remediation and verification", options: { bold: true, color: LOW, breakLine: true } },
    { text: "Diff, approval, isolated copy, rescan, defensive test, human review, Security Passport" },
  ], { x: 0.6, y: 2.0, w: 5.2, h: 4.6, fontSize: 16 });
  img(s, "d8-dashboard.png", 6.1, 1.5, 6.6, 4.9, { alt: "Security overview on the live site, 8 Dec 2026" });
  cap(s, "Live site, 8 Dec 2026: 27 possible issues in 15 files of the demo project", 6.1, 5.3 , 6.6);

  // 7 · Screens
  s = content("App screens", "Product");
  const shots = [["d8-detail.png", "Finding detail with the evidence line"], ["d8-diff.png", "Reviewed fix shown as a diff before approval"],
                 ["d8-verified.png", "Rescan and defensive test passed"], ["d8-passport.png", "Security Passport with honest limits"]];
  shots.forEach(([f, c], i) => {
    const x = 0.6 + (i % 2) * 6.15, y = 1.45 + Math.floor(i / 2) * 2.75;
    const d = img(s, f, x, y, 5.9, 2.25, { alt: c });
    cap(s, c, x, y + d.h + 0.04, 5.9);
  });
  txt(s, "All twelve screens work in English and Arabic, right to left, on desktop and mobile.", { x: 0.6, y: 6.65, w: 12.1, h: 0.3, fontSize: 12, color: MUTED });

  // 8 · AI assistant: name, task, example
  s = content("MANA'A Intelligence", "Product");
  img(s, "d8-gemini.png", 0.6, 1.4, 6.3, 5.15, { alt: "Live Gemini answer on the production site, 8 Dec 2026: what to fix first and why" });
  txt(s, "Its task", { x: 7.25, y: 1.45, w: 5.4, h: 0.4, fontSize: 17, bold: true, color: EM });
  txt(s, "Explains the scan's real findings in plain Arabic or English, ranks what to fix first, and states what the evidence cannot show.", { x: 7.25, y: 1.9, w: 5.4, h: 1.1, fontSize: 15 });
  txt(s, "Example", { x: 7.25, y: 3.05, w: 5.4, h: 0.4, fontSize: 17, bold: true, color: TEAL });
  txt(s, "“What should I fix first, and why?” The answer ranks F-001, F-002 and F-003 first and cites CWE and OWASP sources.", { x: 7.25, y: 3.5, w: 5.4, h: 1.0, fontSize: 15 });
  txt(s, [{ text: "Google Gemini " }, { text: "gemini-3.1-flash-lite", options: MONO }, { text: " on the free tier. Answers must match a schema and cite real finding IDs; consent first; secrets never sent. It explains evidence and does not verify vulnerabilities." }], { x: 7.25, y: 4.6, w: 5.4, h: 1.25, fontSize: 13, color: MUTED });
  txt(s, "Live answer captured on the production site, 8 Dec 2026. On 7 Dec Google returned temporary overload errors (HTTP 503) for some calls; the app then answers from its knowledge base, labelled as not generative AI.", { x: 7.25, y: 5.9, w: 5.4, h: 0.85, fontSize: 11, color: MED });

  // 9 · Demo video
  s = content("Live demo", "Product");
  const poster = "data:image/png;base64," + fs.readFileSync(IMG("d8-demo-poster.png")).toString("base64");
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 2.17, y: 1.35, w: 9.0, h: 5.16, rectRadius: 0.06, fill: { color: "0B1020" }, line: { color: "A78BFA", width: 1.5 }, objectName: "demo-frame" });
  s.addMedia({ type: "video", path: IMG("d8-app-demo-720.mp4"), cover: poster, x: 2.25, y: 1.41, w: 8.84, h: 4.97, objectName: "app-demo-video" });
  txt(s, "Recording of the live site, 8 Dec 2026: scan, findings, live Gemini answer, fix and verify, Security Passport. Waits are shortened.", { x: 0.6, y: 6.6, w: 12.1, h: 0.3, fontSize: 12, color: MUTED, align: "center" });
  s.addNotes("The video is a recording of the real production site on 8 Dec 2026 (14 s, waits shortened, as the Day 5 guide asks for 10 to 15 s). File: MANAA-App-Demo.mp4 in the Day 4 folder.");

  // ───────────── IDENTITY
  // 10 · Inspiration board
  pres.addSection({ title: "Identity" });
  s = content("Inspiration board", "Identity");
  img(s, "d8-moodboard.png", 0.6, 1.4, 8.5, 5.3, { alt: "MANA'A inspiration board assembled from its own visuals" });
  txt(s, "Calm intelligence at night", { x: 9.45, y: 1.5, w: 3.3, h: 0.9, fontSize: 20, bold: true, color: EM });
  txt(s, "Dark, quiet surfaces where light appears only where something matters: violet for intelligence, cyan for insight, one red line for a real risk.", { x: 9.45, y: 2.45, w: 3.3, h: 2.2, fontSize: 15 });
  txt(s, "Two words: calm, precise.", { x: 9.45, y: 4.75, w: 3.3, h: 0.4, fontSize: 15, bold: true, color: TEAL });
  txt(s, "Built only from MANA'A's own material: product visuals, the logo and frames from the launch film. No stock photos.", { x: 9.45, y: 5.35, w: 3.3, h: 1.2, fontSize: 12, color: MUTED });

  // 11 · Logo, colours, fonts
  s = content("Logo, colours and fonts", "Identity");
  img(s, "logo.png", 0.6, 1.5, 1.6, 1.6, { alt: "MANA'A logo" });
  txt(s, "A shield with a small neural network inside that narrows to one cyan output node: protection, artificial intelligence and one trusted outcome.", { x: 2.5, y: 1.6, w: 5.0, h: 1.4, fontSize: 15, color: MUTED });
  const sw = [["070A12", "Cyber Black"], ["111827", "Dark Navy"], ["8B5CF6", "AI Violet"], ["A78BFA", "Lavender"], ["22D3EE", "Cyber Cyan"], ["F8FAFC", "Text"], ["34D399", "Verified"]];
  sw.forEach(([hx, n], i) => {
    const x = 0.6 + i * 1.75;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 3.45, w: 1.5, h: 1.0, rectRadius: 0.06, fill: { color: hx }, line: { color: "2C3656", width: 0.75 }, objectName: `swatch-${n}` });
    txt(s, n, { x, y: 4.52, w: 1.6, h: 0.3, fontSize: 12 });
    txt(s, `#${hx}`, { x, y: 4.8, w: 1.6, h: 0.3, fontSize: 10, color: MUTED, ...MONO });
  });
  txt(s, "Inter", { x: 7.9, y: 1.5, w: 4.8, h: 0.5, fontSize: 24, bold: true });
  txt(s, "English interface and documents", { x: 7.9, y: 2.0, w: 4.8, h: 0.3, fontSize: 12, color: MUTED });
  txt(s, "IBM Plex Sans Arabic", { x: 7.9, y: 2.4, w: 4.8, h: 0.5, fontSize: 22, bold: true, fontFace: "IBM Plex Sans Arabic" });
  txt(s, "اكتشف الثغرات الأمنية في الكود", { x: 7.9, y: 2.9, w: 4.8, h: 0.4, fontSize: 15, color: MUTED, align: "right", ...AR });
  txt(s, "JetBrains Mono", { x: 7.9, y: 5.35, w: 4.8, h: 0.45, fontSize: 20, ...MONO });
  txt(s, "src/client/lib/supabase.js:7 · F-001", { x: 7.9, y: 5.8, w: 4.8, h: 0.3, fontSize: 12, color: MUTED, ...MONO });
  txt(s, "Violet leads, cyan supports, green appears only for verified results, and severity colours always come with a text label.", { x: 0.6, y: 5.45, w: 6.9, h: 0.9, fontSize: 14 });

  // 12 · Identity in the real world
  s = content("The identity in use", "Identity");
  ["d8-post1.png", "d8-post2.png", "d8-post3.png"].forEach((f, i) => img(s, f, 0.6 + i * 2.75, 1.45, 2.5, 3.2, { alt: `Social post ${i + 1}` }));
  cap(s, "Three 4:5 social posts in Arabic", 0.6, 4.65, 8);
  img(s, "c4-landing-en.png", 8.95, 1.45, 3.8, 3.2, { alt: "Landing page on the live site" });
  cap(s, "Landing page on the live site", 8.95, 4.65, 3.8);
  txt(s, [
    { text: "Also in use: ", options: { bold: true, color: INK } },
    { text: "the printable Security Passport, this deck, the 30 second launch film and the browser icon, all with the same logo, colours and fonts." },
  ], { x: 0.6, y: 5.3, w: 12.1, h: 0.8, fontSize: 15, color: MUTED });

  // ───────────── WHY IT WORKS
  // 13 · Competitive advantage (general comparison, no competitor names, per the Day 5 guide)
  pres.addSection({ title: "Why it works" });
  s = content("Honest, bilingual evidence sets MANA'A apart", "Why it works");
  const HD = (t) => ({ text: t, options: { bold: true, color: INK, fill: { color: SURF } } });
  const rows = [
    [HD(""), HD("Typical security tools"), HD("MANA'A")],
    ["Who it speaks to", "Security specialists, mostly in English", "Builders without security training, in Arabic or English"],
    ["Getting started", "Set up a repository and a pipeline first", "Try a guided demo in the browser, no sign-up"],
    ["AI", "Often a separate add-on", "Grounded in this scan's evidence; cannot invent findings"],
    ["After a fix", "“Fixed” or a new score", "Suggested, applied, no longer detected or functional test passed, stated honestly"],
  ].map((r, ri) => ri === 0 ? r : r.map((c, ci) => ({ text: c, options: { color: ci === 2 ? EM : (ci === 0 ? INK : MUTED), bold: ci === 0 } })));
  s.addTable(rows, { x: 0.6, y: 1.5, w: 12.1, colW: [2.4, 4.4, 5.3], fontSize: 14, fontFace: "Inter", color: INK,
                     border: { type: "solid", pt: 0.75, color: "1E2E45" }, fill: { color: NAVY }, valign: "middle", rowH: 0.8, margin: 0.1 });
  txt(s, "A hybrid engine: deterministic scanners find, a pretrained model explains. No custom model is trained, so every finding stays traceable to a rule and a line.", { x: 0.6, y: 5.85, w: 12.1, h: 0.7, fontSize: 14 });

  // 14 · Success and risks
  s = content("It works, within honest limits", "Why it works");
  const hu = (n, d) => Math.round((n * 1000) / d) / 10;
  const pc = (r) => { const { tp, fp, fn } = r.code_rules; return [hu(tp, tp + fp), hu(tp, tp + fn), hu(2 * tp, 2 * tp + fp + fn)]; };
  s.addChart(pres.charts.BAR, [
    { name: `Original rules ${HB.environment.ruleset}`, labels: ["Precision", "Recall", "F1"], values: pc(HB) },
    { name: `Revised rules ${HR.environment.ruleset}`, labels: ["Precision", "Recall", "F1"], values: pc(HR) },
  ], { x: 0.6, y: 1.45, w: 5.6, h: 4.3, barDir: "col", chartColors: [HEX.lt2, HEX.accent1], showValue: true, dataLabelPosition: "outEnd",
       dataLabelFormatCode: "0.0", dataLabelColor: HEX.lt1, dataLabelFontSize: 12, dataLabelFontFace: "+mn-lt",
       valAxisMaxVal: 110, valAxisMinVal: 0, valAxisHidden: true, valGridLine: { style: "none" }, catGridLine: { style: "none" },
       catAxisLabelColor: HEX.lt2, catAxisLabelFontSize: 13, catAxisLabelFontFace: "+mn-lt", catAxisLineShow: false,
       showLegend: true, legendPos: "b", legendColor: HEX.lt1, legendFontSize: 12, legendFontFace: "+mn-lt",
       showTitle: true, title: `Held-out set: ${HR.dataset.expected_code_positives} labelled cases (%)`, titleColor: HEX.lt1, titleFontSize: 14, titleFontFace: "+mn-lt" });
  txt(s, "It works", { x: 6.6, y: 1.45, w: 6.1, h: 0.4, fontSize: 17, bold: true, color: EM });
  txt(s, [
    { text: `Template fixes cleared on rescan: ${HR.remediation.not_detected_after_fix}/${HR.remediation.attempted} held-out, 12/12 original`, options: { bullet: true, breakLine: true } },
    { text: "Deployed image: 56/56 browser journey checks and 33/33 acceptance checks at 512 MB", options: { bullet: true, breakLine: true } },
    { text: "16 user-acceptance improvements implemented and accepted", options: { bullet: true } },
  ], { x: 6.6, y: 1.9, w: 6.1, h: 1.9, fontSize: 14, paraSpaceAfter: 6 });
  txt(s, "What could break it", { x: 6.6, y: 3.95, w: 6.1, h: 0.4, fontSize: 17, bold: true, color: HIGH });
  txt(s, [
    { text: "False confidence from a clean scan: the product never says “secure”", options: { bullet: true, breakLine: true } },
    { text: "Still missed: aliasing, wrapper functions, document.write", options: { bullet: true, breakLine: true } },
    { text: "Free-tier AI can be busy: live Gemini tests 12/12 on 7 Dec morning, 7/12 later that day (HTTP 503); labelled fallback", options: { bullet: true } },
  ], { x: 6.6, y: 4.4, w: 6.1, h: 2.0, fontSize: 13.5, paraSpaceAfter: 6 });
  txt(s, "Evaluation sets are small, synthetic and written by the rule author; not a real-world accuracy claim.", { x: 0.6, y: 6.5, w: 12.1, h: 0.35, fontSize: 11, color: MED });
  s.addNotes(`Sources: eval/results/SUMMARY.md; heldout-revised-rules generated ${HR.generated_at}; docs/11_TEST_REPORT.md; docs/17_UAT_REPORT.md.`);

  // ───────────── CLOSE
  // 15 · Tools used, by hackathon stage
  pres.addSection({ title: "Close" });
  s = content("Tools we used", "Close");
  const tools = [
    ["Stage 1 · Idea", "Claude", "Research, problem statement, persona, competitor check"],
    ["Stage 2 · MVP", "Claude, Claude Code", "One-page PRD; first MVP screens built in React and Tailwind"],
    ["Stage 3 · Identity", "Claude, Claude Code", "Logo in SVG, colours, fonts (Inter, IBM Plex Sans Arabic, JetBrains Mono), redesign of all screens"],
    ["Stage 4 · Build", "Claude Code, GitHub Actions, Docker, SnapDeploy, Google Gemini API", "Vibe Coding of the full app, CI tests, free hosting, the in-app assistant"],
    ["Stage 5 · Pitch", "Claude, PptxGenJS, Playwright, FFmpeg, Kokoro TTS", "This deck, the app demo, the launch film with an open-licence voice"],
  ].map((r) => r.map((c, ci) => ({ text: c, options: { color: ci === 0 ? EM : (ci === 1 ? INK : MUTED), bold: ci < 2 } })));
  s.addTable([[HD("Hackathon task"), HD("Tools"), HD("What we did")], ...tools], { x: 0.6, y: 1.45, w: 12.1, colW: [2.2, 4.0, 5.9], fontSize: 13, fontFace: "Inter", color: INK,
                     border: { type: "solid", pt: 0.75, color: "1E2E45" }, fill: { color: NAVY }, valign: "middle", rowH: 0.78, margin: 0.1 });
  txt(s, "Engines inside the product: Semgrep CE, Gitleaks, detect-secrets, OSV.dev. Stages follow the five daily tasks; the repository history (5 to 8 Dec 2026) records when each step was built.", { x: 0.6, y: 6.25, w: 12.1, h: 0.5, fontSize: 12, color: MUTED });

  // 16 · Try the app
  s = content("Try MANA'A", "Close");
  img(s, "logo.png", 0.6, 1.55, 1.0, 1.0, { alt: "MANA'A logo" });
  txt(s, [{ text: "MANA'A  " }, { text: "مناعة", options: { fontFace: "IBM Plex Sans Arabic", color: EM } }], { x: 1.8, y: 1.6, w: 7, h: 0.9, fontSize: 36, bold: true, valign: "middle" });
  txt(s, "Build with AI. Launch with Confidence.", { x: 0.6, y: 2.85, w: 8.6, h: 0.5, fontSize: 22, bold: true });
  txt(s, "ابنِ بالذكاء الاصطناعي، وأطلق بثقة.", { x: 0.6, y: 3.4, w: 8.6, h: 0.5, fontSize: 20, color: EM, align: "left", ...AR });
  txt(s, [
    { text: "Live app  ", options: { bold: true } }, { text: APP_URL, options: { color: TEAL, hyperlink: { url: APP_URL }, breakLine: true } },
    { text: "Code  ", options: { bold: true } }, { text: "github.com/yqwz1/hackathoon-team", options: { color: TEAL, hyperlink: { url: "https://github.com/yqwz1/hackathoon-team" } } },
  ], { x: 0.6, y: 4.25, w: 8.8, h: 0.9, fontSize: 16, paraSpaceAfter: 6 });
  txt(s, "Open the link, choose the demo project and follow the scan to a verified fix. Free hosting may take about a minute to wake up.", { x: 0.6, y: 5.25, w: 8.6, h: 0.6, fontSize: 13, color: MUTED });
  TEAM.forEach(([en, ar], i) => {
    const x = 0.6 + i * 2.95;
    txt(s, en, { x, y: 6.05, w: 2.85, h: 0.35, fontSize: 13, bold: true });
    txt(s, ar, { x, y: 6.4, w: 2.75, h: 0.35, fontSize: 12, color: MUTED, align: "left", ...AR });
  });
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 9.85, y: 1.55, w: 2.85, h: 2.85, rectRadius: 0.06, fill: { color: "FFFFFF" }, line: { color: "A78BFA", width: 1.5 }, objectName: "qr-frame" });
  s.addImage({ path: IMG("qr.png"), x: 10.0, y: 1.7, w: 2.55, h: 2.55, altText: `QR code linking to ${APP_URL}`, objectName: "qr" });
  txt(s, "Scan to open the live app", { x: 9.85, y: 4.5, w: 2.85, h: 0.35, fontSize: 12, color: MUTED, align: "center" });
  s.addNotes("Close: name and link (Day 5 guide, slide 16). Team members in the order provided by the team; no roles are stated.");

  const out = path.join(__dirname, "MANAA-NAMKKEN-2026.pptx");
  await pres.writeFile({ fileName: out });
  await applyTheme(out, THEME);
  console.log("wrote", out);
})();
