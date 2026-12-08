"""Build the MANA'A submission PDFs (HTML -> PDF with Playwright Chromium)."""
import asyncio, re, html, pathlib, markdown
from playwright.async_api import async_playwright

ROOT = pathlib.Path("/home/claude/subm")
REPO = pathlib.Path("/home/claude/hackathoon-team")
BUILD = ROOT / "build"; BUILD.mkdir(exist_ok=True)
PDF = ROOT / "pdf"; PDF.mkdir(exist_ok=True)
LOGO = (REPO / "frontend/public/favicon.svg").as_uri()
MERMAID = (ROOT / "node_modules/mermaid/dist/mermaid.min.js").as_uri()

CSS = """
@page{size:A4;margin:16mm 15mm 16mm 15mm}
*{box-sizing:border-box}
body{font-family:Inter,'IBM Plex Sans Arabic',sans-serif;font-size:10pt;line-height:1.55;color:#1E293B;margin:0}
.hdr{background:#070A12;color:#F8FAFC;border-radius:10px;padding:16px 20px;margin-bottom:16px;position:relative;overflow:hidden}
.hdr:after{content:"";position:absolute;inset:0;background:radial-gradient(ellipse 60% 90% at 85% 10%,rgba(139,92,246,.35),transparent 70%),radial-gradient(ellipse 40% 70% at 100% 100%,rgba(34,211,238,.18),transparent 70%)}
.hdr .row{display:flex;align-items:center;gap:12px;position:relative;z-index:1}
.hdr img{width:34px;height:34px}.hdr .bn{font-weight:800;letter-spacing:.04em;font-size:13pt}
.hdr .bn span{font-family:'IBM Plex Sans Arabic';font-weight:600;letter-spacing:0;color:#DDD6FE}
.hdr .ev{margin-left:auto;font-size:8.5pt;color:#A78BFA}
.hdr .dt{position:relative;z-index:1;margin-top:10px;font-size:17pt;font-weight:700;letter-spacing:-.01em}
.hdr .pv{position:relative;z-index:1;margin-top:6px;font-size:8.3pt;color:#CBD5E1}
.hdr .pv b{color:#67E8F9;font-weight:600}
h1{font-size:16pt;color:#0F172A;margin:14px 0 6px;letter-spacing:-.01em}
h2{font-size:13pt;color:#6D28D9;margin:16px 0 6px;border-bottom:1px solid #E9E3FF;padding-bottom:3px}
h3{font-size:10.5pt;color:#0F172A;margin:10px 0 3px}
p{margin:4px 0 7px} ul{margin:3px 0 8px 0;padding-left:18px} li{margin:2px 0}
a{color:#0E7490;text-decoration:none}
code{font-family:'JetBrains Mono',monospace;font-size:8.6pt;background:#F1F5F9;border-radius:3px;padding:0 3px;font-variant-ligatures:none}
pre{background:#0B1020;color:#E2E8F0;border-radius:8px;padding:10px 12px;font-size:8pt;overflow:hidden;white-space:pre-wrap}
pre code{background:none;color:inherit}
pre.mermaid{background:#fff;color:#000;text-align:center;border:1px solid #E2E8F0}
table{border-collapse:collapse;width:100%;margin:6px 0 10px;font-size:8.8pt}
th{background:#F5F3FF;color:#4C1D95;text-align:left;font-weight:600}
th,td{border:1px solid #E2E8F0;padding:4px 6px;vertical-align:top}
img{max-width:100%}
blockquote{border-left:3px solid #8B5CF6;margin:6px 0;padding:2px 10px;color:#334155;background:#FAF8FF}
.ar{font-family:'IBM Plex Sans Arabic';direction:rtl;text-align:right}
.rtl{direction:rtl;text-align:right;font-family:'IBM Plex Sans Arabic'}
.rtl ul{padding-right:18px;padding-left:0}
hr{border:none;border-top:1px solid #E2E8F0;margin:16px 0}
.pb{page-break-after:always}
.lead{font-size:10.5pt;color:#334155}
.note{font-size:8.5pt;color:#64748B}
.map td:first-child{white-space:nowrap;font-weight:600;color:#4C1D95}
.two{display:grid;grid-template-columns:1fr 1fr;gap:18px}
.tagline{margin-top:14px;font-size:13pt;font-weight:700;color:#6D28D9}
.sw{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:8px 0}
.sw.small{grid-template-columns:repeat(5,1fr)}
.sw div{border-radius:8px;padding:12px;color:#F8FAFC;min-height:78px;display:flex;flex-direction:column;gap:2px}
.sw b{font-size:10pt}.sw span{font-family:'JetBrains Mono';font-size:8.5pt}.sw i{font-style:normal;font-size:8pt;opacity:.85}
.bar{display:flex;height:34px;border-radius:8px;overflow:hidden;font-size:7.8pt;color:#F8FAFC}
.bar span{display:flex;align-items:center;justify-content:center;white-space:nowrap;overflow:hidden}
.type{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}.type>div{border:1px solid #E2E8F0;border-radius:8px;padding:10px}
.s1{font-size:18pt;margin:0 0 4px;color:#0F172A}
.logos{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:8px 0 12px}
.logos div{border-radius:10px;height:150px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px}
.logos img{width:84px;height:84px}.logos span{font-size:8pt;color:#CBD5E1}
.lock{display:flex;align-items:center;gap:8px;background:#070A12;color:#F8FAFC;border-radius:8px;padding:10px 14px;font-size:15pt;width:max-content}
.lock img{width:34px}.lock b{letter-spacing:.05em}.bar1{display:inline-block;width:2px;height:22px;background:linear-gradient(#A78BFA,#22D3EE)}
.lock .ar{color:#DDD6FE}
.full{width:100%;border-radius:8px;margin:6px 0}
.ui{display:grid;grid-template-columns:1fr 1fr;gap:10px}.ui figure,.screens figure{margin:0}.ui img,.screens img{width:100%;border-radius:6px;border:1px solid #CBD5E1}
figcaption{font-size:8.3pt;color:#475569;margin-top:3px}
.screens{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.posts{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:6px 0 10px}.posts img{width:100%;border-radius:6px}
.ok{color:#047857}.bad{color:#B91C1C}
.shot{page-break-inside:avoid;margin:0 0 10px}.shot img{border:1px solid #CBD5E1;border-radius:6px;width:100%}
.status-done{color:#047857;font-weight:600}.status-part{color:#B45309;font-weight:600}.status-gap{color:#B91C1C;font-weight:600}
"""


def page(title, body, prov, kind="doc"):
    return f"""<!DOCTYPE html><html><head><meta charset="utf-8"><title>{html.escape(title)}</title>
<style>{CSS}</style><script src="{MERMAID}"></script></head><body>
<div class="hdr"><div class="row"><img src="{LOGO}"><div class="bn">MANA'A <span>| مناعة</span></div>
<div class="ev">NAMKKEN AI Hackathon 2026</div></div><div class="dt">{html.escape(title)}</div><div class="pv">{prov}</div></div>
{body}
<script>window.__ok=false;(async()=>{{try{{if(document.querySelector('.mermaid')){{mermaid.initialize({{startOnLoad:false,theme:'neutral',fontFamily:'Inter'}});await mermaid.run({{querySelector:'.mermaid'}})}}}}catch(e){{console.log(e)}}await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode().catch(()=>{{}})));window.__ok=true}})()</script>
</body></html>"""


def md(text):
    text = re.sub(r"```mermaid\n(.*?)```", lambda m: f'<pre class="mermaid">{html.escape(m.group(1))}</pre>', text, flags=re.S)
    out = markdown.markdown(text, extensions=["tables", "fenced_code", "sane_lists"])
    # Arabic sections: wrap from the first Arabic H1 to the end in an RTL block
    i = out.find('<h1>ملخص')
    if i >= 0:
        out = out[:i] + '<div class="rtl">' + out[i:] + "</div>"
    return out


def gitprov(path):
    import subprocess
    first = subprocess.run(["git", "-C", str(REPO), "log", "--diff-filter=A", "--format=%ad %h", "--date=format:%d %b %Y", "--", path], capture_output=True, text=True).stdout.strip().splitlines()[-1]
    last = subprocess.run(["git", "-C", str(REPO), "log", "-1", "--format=%ad %h", "--date=format:%d %b %Y", "--", path], capture_output=True, text=True).stdout.strip()
    return f"<b>Original project document</b> · first committed {first.split(' ',3)[0]} {first.split(' ',3)[1]} {first.split(' ',3)[2]} (commit {first.split()[-1]}), last updated {last.rsplit(' ',1)[0]} (commit {last.split()[-1]}) · source <code style='background:none;color:#CBD5E1'>{path}</code>"


NEW = "<b>Prepared 8 Dec 2026 for the final submission</b> from existing project evidence (not a historical artifact)"

JOBS = []  # (html_name, pdf_path, html, landscape)


def add(name, pdf_rel, title, body, prov, landscape=False, compact=False):
    doc = page(title, body, prov)
    if compact:
        doc = doc.replace("</style>", "body{font-size:8.6pt;line-height:1.42}h2{font-size:11pt;margin:9px 0 4px}.hdr{padding:12px 16px;margin-bottom:10px}.hdr .dt{font-size:14pt}p{margin:3px 0 5px}</style>", 1)
    JOBS.append((name, PDF / pdf_rel, doc, landscape))


def docs():
    D = lambda p: (REPO / p).read_text()
    add("d1_idea", "01/MANAA-Day1-Idea-Summary.pdf", "Day 1 · Idea summary · ملخص الفكرة",
        md((ROOT / "content/day1_idea_summary.md").read_text()), NEW)
    add("d1_problem", "01/MANAA-Problem-Statement.pdf", "Problem statement", md(D("docs/01_PROBLEM_STATEMENT.md")), gitprov("docs/01_PROBLEM_STATEMENT.md"))
    add("d1_persona", "01/MANAA-User-Persona.pdf", "Target audience and persona", md(D("docs/05_USER_PERSONA.md")), gitprov("docs/05_USER_PERSONA.md"))
    add("d1_comp", "01/MANAA-Competitor-Analysis.pdf", "Competitor analysis", md(D("docs/02_COMPETITOR_ANALYSIS.md")), gitprov("docs/02_COMPETITOR_ANALYSIS.md"))
    add("d2_prd", "02/MANAA-PRD-One-Page.pdf", "Day 2 · One-page PRD", md(D("docs/04_PRD.md")), gitprov("docs/04_PRD.md"), compact=True)
    add("d2_mvp", "02/MANAA-MVP-Brief-and-User-Flow.pdf", "Day 2 · MVP brief and user flow",
        md(D("docs/03_MVP_BRIEF.md") + "\n\n" + D("docs/06_USER_FLOW.md")), gitprov("docs/03_MVP_BRIEF.md") + " · user flow from <code style='background:none;color:#CBD5E1'>docs/06_USER_FLOW.md</code>")
    # first MVP screens
    shots = sorted((ROOT / "assets/first_mvp").glob("*.png"))
    labels = {"01": "Landing", "02": "Start a scan", "02b": "Start (uploads enabled locally)", "03": "Scan progress", "04": "Security overview", "05": "Findings", "06": "Finding detail", "07": "Architecture map", "08": "MANA'A Intelligence", "09": "Fix proposal (diff)", "10": "Fix verified", "11": "Security passport", "12": "Methodology", "13": "Privacy", "14": "Overview (Arabic)", "15": "Findings (Arabic)", "16": "Fix and verify (Arabic)", "17": "Landing (Arabic)", "18": "Landing (mobile)", "19": "Overview (mobile)", "20": "Findings (mobile)", "21": "Overview (mobile, Arabic)"}
    body = ("<p class='lead'>These are the first screens of the MANA'A MVP exactly as they were built and captured on 5 Dec 2026, before the final visual redesign. "
            "MANA'A did not use separate Figma mockups: the MVP screens were designed directly in code from the one-page PRD and user flow, and these automated browser captures are the earliest record of them. "
            "They are kept unchanged as the genuine early-stage design (the first teal identity was later replaced by the violet and cyan identity in Day 3).</p>"
            "<p class='note'>Source: Playwright end-to-end run, files committed in commit 0a9d0ed on 5 Dec 2026 at 20:34 (Riyadh time), folder <code>deliverables/screenshots/</code> at that commit.</p>")
    for s in shots:
        k = s.stem.split("-")[0]
        body += f"<div class='shot'><img src='{s.as_uri()}'><figcaption>{k} · {labels.get(k, s.stem)} · <code>{s.name}</code></figcaption></div>"
    add("d2_screens", "02/MANAA-Initial-MVP-Screens-5-Dec-2026.pdf", "Day 2 · Initial MVP screen designs",
        body, "<b>Original early-stage artifact</b> · screenshots of the first working MVP, captured 5 Dec 2026 (commit 0a9d0ed); compiled into this PDF on 8 Dec 2026")
    add("d3_brand", "03/MANAA-Brand-Identity-Guide.pdf", "Day 3 · Brand identity guide · دليل الهوية",
        (ROOT / "content/brand_guide.html").read_text(),
        "<b>Identity shipped 6 to 7 Dec 2026</b> (commit 53a3f12, <code style='background:none;color:#CBD5E1'>docs/07_BRAND_GUIDELINES.md</code>) · this guide, the inspiration board and the social posts were <b>prepared 8 Dec 2026</b> for the final submission")
    add("d4_dev", "04/MANAA-Product-Development.pdf", "Day 4 · Product development: Vibe Coding and AI agent",
        md((ROOT / "content/product_dev.md").read_text()), NEW + " · test figures from CI runs recorded in <code style='background:none;color:#CBD5E1'>docs/11_TEST_REPORT.md</code>")
    for src, out, t in [("docs/08_TECHNICAL_ARCHITECTURE.md", "04/MANAA-Technical-Architecture.pdf", "Technical architecture"),
                        ("docs/09_AI_METHODOLOGY.md", "04/MANAA-AI-and-Engine-Methodology.pdf", "AI and engine methodology"),
                        ("docs/11_TEST_REPORT.md", "04/MANAA-Test-Report.pdf", "Test report"),
                        ("docs/10_THREAT_MODEL.md", "07/MANAA-Threat-Model.pdf", "Threat model"),
                        ("docs/12_BENCHMARK_RESULTS.md", "07/MANAA-Benchmark-Results.pdf", "Benchmark results"),
                        ("docs/13_DEPLOYMENT_GUIDE.md", "07/MANAA-Deployment-Guide.pdf", "Deployment guide"),
                        ("docs/14_DEMO_SCRIPT.md", "07/MANAA-Demo-Script.pdf", "Demo script"),
                        ("docs/17_UAT_REPORT.md", "07/MANAA-UAT-Report.pdf", "User-acceptance test report"),
                        ("docs/18_FINAL_AUDIT_REPORT.md", "07/MANAA-Final-Audit-Report.pdf", "Final audit report"),
                        ("docs/19_GEMINI_INTEGRATION_REPORT.md", "07/MANAA-Gemini-Integration-Report.pdf", "Gemini integration report"),
                        ("docs/20_AI_ACTIVATION_AUDIT.md", "07/MANAA-AI-Activation-Audit.pdf", "AI activation audit"),
                        ]:
        add(pathlib.Path(out).stem, out, t, md(D(src)), gitprov(src))
    add("index", "00/MANAA-Submission-Index-and-Compliance-Matrix.pdf", "Submission index and requirements compliance matrix",
        md((ROOT / "content/index.md").read_text()), NEW)
    add("checklist", "00/MANAA-Final-Submission-Checklist.pdf", "Final submission checklist", md((ROOT / "content/checklist.md").read_text()), NEW)
    add("form_mapping", "00/MANAA-Submission-Form-Mapping.pdf", "دليل تعبئة نموذج التسليم النهائي", '<div class="rtl">' + md((ROOT / "content/form_mapping.md").read_text()) + '</div>', NEW)
    film = REPO / "deliverables/cinematic"
    add("film_docs", "07/MANAA-Launch-Film-Production-Notes.pdf", "Launch film: plan, script, audio licensing, QA",
        md("\n\n".join((film / f"docs/{n}").read_text() for n in ["01_PRODUCTION_PLAN.md", "02_VO_SCRIPT.md", "03_AUDIO_LICENSING.md", "04_QA_REPORT.md"])),
        "<b>Production documents of the launch film</b>, written 7 Dec 2026 (commit 46d5e9d)")


async def render():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--allow-file-access-from-files"])
        pg = await b.new_page()
        for name, out, doc, land in JOBS:
            hp = BUILD / f"{name}.html"; hp.write_text(doc)
            out.parent.mkdir(parents=True, exist_ok=True)
            await pg.goto(hp.as_uri()); await pg.wait_for_function("window.__ok===true", timeout=60000)
            await pg.pdf(path=str(out), format="A4", landscape=land, print_background=True, display_header_footer=True,
                         header_template="<span></span>",
                         footer_template="<div style='font-size:7px;color:#94A3B8;width:100%;padding:0 15mm;display:flex;font-family:Inter'><span>MANA'A | مناعة · NAMKKEN AI Hackathon 2026</span><span style='margin-left:auto'><span class='pageNumber'></span> / <span class='totalPages'></span></span></div>",
                         margin={"top": "14mm", "bottom": "16mm", "left": "15mm", "right": "15mm"})
            print("ok", out.relative_to(PDF))
        await b.close()

if __name__ == "__main__":
    import sys
    docs()
    if len(sys.argv) > 1:
        JOBS[:] = [j for j in JOBS if any(k in j[0] for k in sys.argv[1:])]
    asyncio.run(render())
