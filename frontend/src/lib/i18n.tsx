import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type Lang = "en" | "ar";

const en = {
  "brand": "MANA'A",
  "brand.alt": "مناعة",
  "tagline": "Build with AI. Launch with Confidence.",
  "nav.home": "Home", "nav.start": "New scan", "nav.dashboard": "Overview", "nav.findings": "Findings",
  "nav.map": "Architecture map", "nav.assistant": "MANA'A Intelligence", "nav.remediation": "Fix & verify",
  "nav.report": "Security passport", "nav.methodology": "Methodology", "nav.privacy": "Privacy",
  "nav.skip": "Skip to content", "nav.menu": "Menu", "nav.lang": "العربية", "nav.scan": "Current scan",
  "landing.h1": "Find the security gaps in AI-built code before your users do.",
  "landing.lead": "MANA'A scans JavaScript, TypeScript, React, Node.js and Supabase projects with proven open-source engines, explains every finding in plain English or Arabic, and helps you apply and verify safe fixes.",
  "landing.cta.scan": "Start security scan", "landing.cta.demo": "Try interactive demo",
  "landing.demoNote": "The demo scans a fictional shop with synthetic data. No sign-up.",
  "landing.how": "How it works",
  "landing.step1.t": "Scan with real engines", "landing.step1.d": "Semgrep for code patterns, a secret scanner for exposed credentials, and the OSV database for vulnerable dependencies. Every finding points to a file and line.",
  "landing.step2.t": "Understand the risk", "landing.step2.d": "Plain-language and technical explanations grounded in MITRE CWE and OWASP, with an assistant that only talks about findings that exist.",
  "landing.step3.t": "Fix, rescan, verify", "landing.step3.d": "Review a diff, approve it, and MANA'A rescans an isolated copy. Results are labelled honestly: suggested, no longer detected, or verified by a specific test.",
  "landing.scope": "What MANA'A checks today",
  "landing.scope.lead": "Only rules that are implemented and tested are listed. Everything else is reported as not assessed.",
  "landing.scope.langs": "Languages: JavaScript, TypeScript, React (JSX/TSX), Node.js, Next.js source files, and Supabase SQL migrations. Dependencies: npm package-lock.json and yarn.lock.",
  "landing.honest": "MANA'A is an evidence-based assistant, not a certification. A clean scan does not prove an application is secure.",
  "landing.hero.caption": "From the demo project: a real finding and its reviewed fix.",
  "start.h": "Start a scan", "start.demo.h": "Controlled demo", "start.demo.lead": "Scan a fictional e-commerce app built with deliberately insecure patterns. The real pipeline runs; nothing is pre-recorded.",
  "start.demo.run": "Scan this project", "start.files": "files",
  "start.upload.h": "Your project", "start.upload.lead": "Upload a .zip of your source code. Code is never executed, and files are deleted after {m} minutes.",
  "start.upload.disabled": "Project uploads are turned off on this public deployment. Use the controlled demo, or run MANA'A yourself with PUBLIC_UPLOADS_ENABLED=true.",
  "start.upload.choose": "Choose a .zip file", "start.upload.run": "Upload and scan", "start.upload.limits": "Up to {mb} MB, {n} files. node_modules and build folders are skipped.",
  "progress.h": "Scanning {name}", "progress.preparing": "Preparing an isolated workspace", "progress.static": "Static analysis (Semgrep)",
  "progress.secrets": "Secret detection", "progress.dependencies": "Dependency advisories (OSV)", "progress.normalizing": "Normalising and de-duplicating evidence",
  "progress.mapping": "Mapping architecture", "progress.done": "Done", "progress.failed": "The scan failed", "progress.open": "Open results",
  "dash.h": "Security overview", "dash.files": "Files analysed", "dash.findings": "Findings", "dash.fixable": "Have a reviewed fix",
  "dash.verified": "Functional tests passed", "dash.bySeverity": "Findings by severity", "dash.engines": "Scanner status", "dash.coverage": "Coverage",
  "dash.limits": "What this scan could not assess", "dash.timestamp": "Scanned", "dash.duration": "Duration", "dash.deps": "Dependencies",
  "dash.deps.resolved": "{r} of {t} with exact versions", "dash.remediation": "Remediation progress", "dash.noScore": "MANA'A shows counts and coverage instead of a single score, because a score would imply a level of assurance static analysis cannot give.",
  "dash.top": "Start here", "dash.delete": "Delete scan data", "dash.deleted": "Scan data deleted.", "dash.deleteConfirm": "Delete this scan and its files now?",
  "cov.complete": "complete", "cov.incomplete": "incomplete", "cov.none": "no manifests", "cov.unavailable": "database unreachable",
  "find.h": "Findings", "find.search": "Search by file, rule or ID", "find.all": "All", "find.empty": "No findings match these filters.",
  "find.none": "The scanners that ran reported no findings. Check coverage before concluding anything.",
  "find.col.sev": "Severity", "find.col.finding": "Finding", "find.col.location": "Location", "find.col.evidence": "Evidence", "find.col.fix": "Fix",
  "detail.back": "All findings", "detail.evidence": "Evidence", "detail.simple": "Plain language", "detail.technical": "Technical",
  "detail.impact": "Possible impact", "detail.fix": "How to fix", "detail.limits": "Detection limits", "detail.ask": "Ask the assistant",
  "detail.remediate": "Review fix", "detail.engine": "Detected by", "detail.corroborated": "Also detected by", "detail.ruleBased": "Explanation from MANA'A's curated knowledge base (rule-based, not generative AI).",
  "detail.advisories": "Advisories", "detail.fixedIn": "Fixed in", "detail.refs": "References",
  "map.h": "Architecture map", "map.lead": "Built only from files and import statements in the project. Solid lines are confirmed imports; dashed lines are inferred and show their reason.",
  "map.select": "Select a component to see its evidence and findings.", "map.confirmed": "Confirmed import", "map.inferred": "Inferred link", "map.dependency": "Uses declared package",
  "map.findings": "Findings in this component", "map.none": "No findings in this component.", "map.why": "Why it is classified this way",
  "ai.h": "MANA'A Intelligence", "ai.lead": "Ask about this scan's findings, priorities or fixes. Answers can only reference findings that exist.",
  "ai.placeholder": "Ask a question, e.g. “What should I fix first?”", "ai.send": "Ask", "ai.consent": "Share sanitised code snippets (a few lines around referenced findings, secrets removed) with the AI provider for this question",
  "ai.mode.ai": "Generated by {model}", "ai.mode.rule": "Rule-based answer — not generative AI", "ai.unavailable": "Generative AI is not configured here. You still get evidence-based answers from the knowledge base.",
  "ai.audience.simple": "Explain simply", "ai.audience.technical": "Technical detail", "ai.suggest1": "What should I fix first?", "ai.suggest2": "Explain F-001",
  "ai.suggest3": "Why is a clean scan not proof of security?", "ai.refs": "Referenced findings", "ai.limits": "Limits", "ai.shared": "Snippets shared for", "ai.thinking": "Working on an answer",
  "rem.h": "Fix & verify", "rem.lead": "Pick a finding, review the change, approve it. MANA'A edits an isolated working copy — never your original files — then rescans it.",
  "rem.choose": "Choose a finding to review its fix.", "rem.reviewed": "Reviewed fix template", "rem.manual": "Manual fix required", "rem.ai": "Ask AI for a proposal",
  "rem.aiConsent": "I agree to send this finding's sanitised snippet (secrets removed) to the AI provider.", "rem.approve": "Approve and apply to a copy", "rem.applying": "Applying and rescanning",
  "rem.test": "Defensive test", "rem.noTest": "No specific defensive test exists for this rule; the strongest possible claim is “no longer detected”.", "rem.patch": "Download patch",
  "rem.before": "Before", "rem.after": "After (working copy)", "rem.compare": "Before and after", "rem.done": "Nothing left to apply here.", "rem.result": "Result",
  "rem.newIssues": "New findings appeared in this file after the change. Review them.",
  "rs.none": "Open", "rs.fix_suggested": "Fix suggested", "rs.fix_applied": "Fix applied", "rs.still_detected": "Still detected",
  "rs.not_detected_after_fix": "No longer detected", "rs.functional_test_passed": "Functional test passed", "rs.functional_test_failed": "Functional test failed",
  "rs.manual_verification_required": "Manual fix and verification",
  "es.scanner_reported": "Scanner-reported", "es.corroborated": "Corroborated by 2 engines", "es.potential_weakness": "Potential weakness",
  "es.manual_review_required": "Manual review required", "es.independently_verified": "Independently verified", "es.not_assessed": "Not assessed",
  "esd.scanner_reported": "A high-confidence rule matched. Not yet proven to be exploitable.",
  "esd.corroborated": "Two independent engines flagged the same line. Agreement is stronger evidence, but still not proof.",
  "esd.potential_weakness": "The pattern often signals a problem, but context decides. Review it.",
  "esd.manual_review_required": "Depends on intent (for example a deliberately public table). A person must decide.",
  "esd.independently_verified": "A reviewed functional test ran against the demo code and demonstrated the weakness. Demo only — uploaded code is never run.",
  "esd.not_assessed": "Could not be checked, so nothing is claimed either way.",
  "rsd.none": "Open.", "rsd.fix_suggested": "A reviewed fix template is available. Nothing has changed yet.",
  "rsd.fix_applied": "Applied to an isolated working copy; the rescan has not confirmed anything yet.",
  "rsd.not_detected_after_fix": "After the fix, the original rule no longer reports it. Static evidence only.",
  "rsd.functional_test_passed": "A specific defensive test exercised the fixed code and passed (demo only).",
  "rsd.still_detected": "The rule still reports the issue after the change.",
  "rsd.functional_test_failed": "The defensive test failed after the change.",
  "rsd.manual_verification_required": "No reviewed template exists. Follow the guidance and verify by hand.",
  "legend.h": "What do these labels mean?", "legend.evidence": "How sure are we the issue exists?", "legend.fix": "How far has a fix been verified?",
  "dash.summary": "We found {n} possible issues in {files} files. {crit} are critical. {fix} have a reviewed fix that MANA'A can apply to a copy of your code and re-check.",
  "dash.summary0": "The scanners that ran found no issues in {files} files. That does not prove the project is secure — check what was not assessed below.",
  "dash.next": "Next step: open {id}", "dash.indep": "Independently verified",
  "rem.followup": "Still to do by hand", "progress.verifying": "Running reviewed defensive tests (demo only)",
  "sev.critical": "Critical", "sev.high": "High", "sev.medium": "Medium", "sev.low": "Low", "sev.info": "Info",
  "st.completed": "Completed", "st.unavailable": "Unavailable", "st.failed": "Failed", "st.timeout": "Timed out", "st.skipped": "Skipped", "st.partial": "Partial",
  "rep.h": "Security passport", "rep.print": "Print or save as PDF", "rep.project": "Project", "rep.scanId": "Scan ID", "rep.fp": "Source fingerprint (SHA-256)",
  "rep.when": "Scan timestamp", "rep.engines": "Engines and versions", "rep.ruleset": "Ruleset", "rep.summary": "Findings summary", "rep.remediation": "Remediation and verification",
  "rep.coverage": "Coverage and limitations", "rep.list": "Findings", "rep.refs": "References", "rep.disclaimer": "Disclaimer", "rep.generated": "Generated",
  "meth.h": "Methodology and limitations", "priv.h": "Privacy and data handling",
  "common.loading": "Loading", "common.retry": "Try again", "common.error": "Something went wrong", "common.notFound": "This scan is no longer available. Scans are deleted after the retention period or when the session ends.",
  "common.newScan": "Start a new scan", "common.line": "line", "common.demo": "Controlled demo", "common.copy": "Copy", "common.close": "Close",
  "eng.semgrep": "Static analysis", "eng.gitleaks": "Secret detection", "eng.detect-secrets": "Secret detection", "eng.gitleaks+detect-secrets": "Secret detection", "eng.osv": "Dependency intelligence", "eng.manaa-sql": "Database access rules (SQL)",
  "footer": "MANA'A is a hackathon MVP for NAMKKEN AI Hackathon 2026. It is not a certification authority.",
};

type Key = keyof typeof en;

const ar: Record<Key, string> = {
  "brand": "مناعة", "brand.alt": "MANA'A", "tagline": "ابنِ بالذكاء، وأطلق بثقة.",
  "nav.home": "الرئيسية", "nav.start": "فحص جديد", "nav.dashboard": "نظرة عامة", "nav.findings": "النتائج", "nav.map": "خريطة البنية",
  "nav.assistant": "ذكاء مناعة", "nav.remediation": "الإصلاح والتحقق", "nav.report": "جواز الأمان", "nav.methodology": "المنهجية", "nav.privacy": "الخصوصية",
  "nav.skip": "تخطَّ إلى المحتوى", "nav.menu": "القائمة", "nav.lang": "English", "nav.scan": "الفحص الحالي",
  "landing.h1": "اكتشف ثغرات الأمان في الشيفرة المبنية بالذكاء الاصطناعي قبل أن يكتشفها مستخدموك.",
  "landing.lead": "تفحص مناعة مشاريع JavaScript و TypeScript و React و Node.js و Supabase بمحركات مفتوحة المصدر موثوقة، وتشرح كل نتيجة بلغة واضحة بالعربية أو الإنجليزية، وتساعدك على تطبيق إصلاحات آمنة والتحقق منها.",
  "landing.cta.scan": "ابدأ الفحص الأمني", "landing.cta.demo": "جرّب العرض التفاعلي",
  "landing.demoNote": "يفحص العرض متجرًا خياليًا ببيانات اصطناعية. بلا تسجيل.",
  "landing.how": "كيف تعمل",
  "landing.step1.t": "فحص بمحركات حقيقية", "landing.step1.d": "‏Semgrep لأنماط الشيفرة، وماسح أسرار للاعتمادات المكشوفة، وقاعدة OSV للمكتبات المعرضة للثغرات. كل نتيجة تشير إلى ملف وسطر.",
  "landing.step2.t": "افهم الخطر", "landing.step2.d": "شروح مبسطة وتقنية مستندة إلى MITRE CWE و OWASP، مع مساعد لا يتحدث إلا عن نتائج موجودة فعلًا.",
  "landing.step3.t": "أصلح، أعد الفحص، تحقق", "landing.step3.d": "راجع التعديل ووافق عليه، وتعيد مناعة فحص نسخة معزولة. النتائج موصوفة بصدق: مقترح، لم يعد مرصودًا، أو مُتحقق منه باختبار محدد.",
  "landing.scope": "ما تفحصه مناعة اليوم", "landing.scope.lead": "نعرض فقط القواعد المنفذة والمختبرة. كل ما عداها يُذكر على أنه لم يُقيَّم.",
  "landing.scope.langs": "اللغات: ملفات JavaScript و TypeScript و React (JSX/TSX) و Node.js و Next.js، وملفات ترحيل SQL في Supabase. المكتبات: package-lock.json و yarn.lock.",
  "landing.honest": "مناعة مساعد قائم على الأدلة وليست شهادة. الفحص النظيف لا يثبت أن التطبيق آمن.",
  "landing.hero.caption": "من مشروع العرض: نتيجة حقيقية وإصلاحها المُراجَع.",
  "start.h": "ابدأ فحصًا", "start.demo.h": "عرض مُتحكَّم به", "start.demo.lead": "افحص متجرًا إلكترونيًا خياليًا مبنيًا بأنماط غير آمنة عمدًا. يعمل خط الفحص الحقيقي؛ لا شيء مسجّل مسبقًا.",
  "start.demo.run": "افحص هذا المشروع", "start.files": "ملفات",
  "start.upload.h": "مشروعك", "start.upload.lead": "ارفع ملف ‎.zip‎ لشيفرتك المصدرية. لا تُنفَّذ الشيفرة أبدًا، وتُحذف الملفات بعد {m} دقيقة.",
  "start.upload.disabled": "رفع المشاريع معطّل في هذا النشر العام. استخدم العرض المُتحكَّم به، أو شغّل مناعة بنفسك مع PUBLIC_UPLOADS_ENABLED=true.",
  "start.upload.choose": "اختر ملف ‎.zip‎", "start.upload.run": "ارفع وافحص", "start.upload.limits": "حتى {mb} ميغابايت و {n} ملف. يتم تخطي node_modules ومجلدات البناء.",
  "progress.h": "جارٍ فحص {name}", "progress.preparing": "تجهيز مساحة عمل معزولة", "progress.static": "التحليل الساكن (Semgrep)", "progress.secrets": "كشف الأسرار",
  "progress.dependencies": "تنبيهات المكتبات (OSV)", "progress.normalizing": "توحيد الأدلة وإزالة التكرار", "progress.mapping": "رسم البنية", "progress.done": "اكتمل",
  "progress.failed": "فشل الفحص", "progress.open": "افتح النتائج",
  "dash.h": "نظرة أمنية عامة", "dash.files": "ملفات محللة", "dash.findings": "النتائج", "dash.fixable": "لها إصلاح مُراجَع", "dash.verified": "نجحت الاختبارات الوظيفية",
  "dash.bySeverity": "النتائج حسب الخطورة", "dash.engines": "حالة الماسحات", "dash.coverage": "التغطية", "dash.limits": "ما لم يستطع هذا الفحص تقييمه",
  "dash.timestamp": "وقت الفحص", "dash.duration": "المدة", "dash.deps": "المكتبات", "dash.deps.resolved": "{r} من {t} بإصدارات دقيقة", "dash.remediation": "تقدم الإصلاح",
  "dash.noScore": "تعرض مناعة الأعداد والتغطية بدلًا من درجة واحدة، لأن الدرجة توحي بمستوى ضمان لا يستطيع التحليل الساكن تقديمه.",
  "dash.top": "ابدأ من هنا", "dash.delete": "احذف بيانات الفحص", "dash.deleted": "حُذفت بيانات الفحص.", "dash.deleteConfirm": "هل تريد حذف هذا الفحص وملفاته الآن؟",
  "cov.complete": "كاملة", "cov.incomplete": "غير كاملة", "cov.none": "لا توجد ملفات تعريف", "cov.unavailable": "تعذّر الوصول لقاعدة البيانات",
  "find.h": "النتائج", "find.search": "ابحث بالملف أو القاعدة أو المعرّف", "find.all": "الكل", "find.empty": "لا توجد نتائج تطابق هذه المرشحات.",
  "find.none": "لم تُبلغ الماسحات التي عملت عن أي نتائج. راجع التغطية قبل الاستنتاج.",
  "find.col.sev": "الخطورة", "find.col.finding": "النتيجة", "find.col.location": "الموقع", "find.col.evidence": "الدليل", "find.col.fix": "الإصلاح",
  "detail.back": "كل النتائج", "detail.evidence": "الدليل", "detail.simple": "بلغة مبسطة", "detail.technical": "تقنيًا", "detail.impact": "الأثر المحتمل",
  "detail.fix": "طريقة الإصلاح", "detail.limits": "حدود الكشف", "detail.ask": "اسأل المساعد", "detail.remediate": "راجع الإصلاح", "detail.engine": "اكتُشف بواسطة",
  "detail.corroborated": "اكتُشف أيضًا بواسطة", "detail.ruleBased": "شرح من قاعدة معرفة مناعة (قائم على القواعد، وليس ذكاءً اصطناعيًا توليديًا).",
  "detail.advisories": "التنبيهات", "detail.fixedIn": "أُصلح في", "detail.refs": "المراجع",
  "map.h": "خريطة البنية", "map.lead": "مبنية فقط من ملفات المشروع وعبارات الاستيراد. الخطوط المتصلة استيرادات مؤكدة؛ والمتقطعة مستنتجة مع ذكر السبب.",
  "map.select": "اختر مكوّنًا لعرض أدلته ونتائجه.", "map.confirmed": "استيراد مؤكد", "map.inferred": "ارتباط مستنتج", "map.dependency": "يستخدم مكتبة معلنة",
  "map.findings": "النتائج في هذا المكوّن", "map.none": "لا توجد نتائج في هذا المكوّن.", "map.why": "سبب هذا التصنيف",
  "ai.h": "ذكاء مناعة", "ai.lead": "اسأل عن نتائج هذا الفحص أو أولوياتها أو إصلاحها. لا يمكن للإجابات الإشارة إلا إلى نتائج موجودة.",
  "ai.placeholder": "اكتب سؤالك، مثل «بماذا أبدأ الإصلاح؟»", "ai.send": "اسأل",
  "ai.consent": "مشاركة مقتطفات شيفرة منقّاة (بضعة أسطر حول النتائج المذكورة، دون أسرار) مع مزوّد الذكاء الاصطناعي لهذا السؤال",
  "ai.mode.ai": "مُولّد بواسطة {model}", "ai.mode.rule": "إجابة قائمة على القواعد — ليست ذكاءً اصطناعيًا توليديًا",
  "ai.unavailable": "الذكاء الاصطناعي التوليدي غير مُعدّ هنا. ستحصل مع ذلك على إجابات قائمة على الأدلة من قاعدة المعرفة.",
  "ai.audience.simple": "اشرح ببساطة", "ai.audience.technical": "تفاصيل تقنية", "ai.suggest1": "بماذا أبدأ الإصلاح؟", "ai.suggest2": "اشرح F-001",
  "ai.suggest3": "لماذا لا يثبت الفحص النظيف أن التطبيق آمن؟", "ai.refs": "النتائج المشار إليها", "ai.limits": "الحدود", "ai.shared": "مقتطفات مشاركة لـ", "ai.thinking": "جارٍ إعداد الإجابة",
  "rem.h": "الإصلاح والتحقق", "rem.lead": "اختر نتيجة، وراجع التعديل، ووافق عليه. تعدّل مناعة نسخة عمل معزولة — وليس ملفاتك الأصلية — ثم تعيد فحصها.",
  "rem.choose": "اختر نتيجة لمراجعة إصلاحها.", "rem.reviewed": "قالب إصلاح مُراجَع", "rem.manual": "يتطلب إصلاحًا يدويًا", "rem.ai": "اطلب اقتراحًا من الذكاء الاصطناعي",
  "rem.aiConsent": "أوافق على إرسال مقتطف منقّى لهذه النتيجة (دون أسرار) إلى مزوّد الذكاء الاصطناعي.", "rem.approve": "وافق وطبّق على نسخة العمل",
  "rem.applying": "جارٍ التطبيق وإعادة الفحص", "rem.test": "اختبار دفاعي", "rem.noTest": "لا يوجد اختبار دفاعي محدد لهذه القاعدة؛ أقصى ما يمكن قوله «لم يعد مرصودًا».",
  "rem.patch": "نزّل ملف التعديلات", "rem.before": "قبل", "rem.after": "بعد (نسخة العمل)", "rem.compare": "قبل وبعد", "rem.done": "لا يوجد ما يُطبّق هنا.", "rem.result": "النتيجة",
  "rem.newIssues": "ظهرت نتائج جديدة في هذا الملف بعد التعديل. راجعها.",
  "rs.none": "مفتوحة", "rs.fix_suggested": "إصلاح مقترح", "rs.fix_applied": "طُبّق الإصلاح", "rs.still_detected": "ما زالت مرصودة",
  "rs.not_detected_after_fix": "لم تعد مرصودة", "rs.functional_test_passed": "نجح الاختبار الوظيفي", "rs.functional_test_failed": "فشل الاختبار الوظيفي",
  "rs.manual_verification_required": "إصلاح وتحقق يدوي",
  "es.scanner_reported": "أبلغ عنها الماسح", "es.corroborated": "مُعزَّزة من محركين", "es.potential_weakness": "ضعف محتمل",
  "es.manual_review_required": "تتطلب مراجعة يدوية", "es.independently_verified": "مُتحقق منها بشكل مستقل", "es.not_assessed": "لم تُقيَّم",
  "esd.scanner_reported": "تطابقت قاعدة عالية الثقة. لم يثبت بعد أنها قابلة للاستغلال.",
  "esd.corroborated": "رصد محركان مستقلان السطر نفسه. الاتفاق دليل أقوى لكنه ليس إثباتًا.",
  "esd.potential_weakness": "هذا النمط يشير غالبًا إلى مشكلة، لكن السياق هو الحكم. راجعه.",
  "esd.manual_review_required": "يعتمد على القصد (مثل جدول عام عن عمد). يجب أن يقرر شخص ما.",
  "esd.independently_verified": "شُغّل اختبار وظيفي مُراجَع على شيفرة العرض وأظهر الضعف. للعرض فقط — لا تُشغَّل الشيفرة المرفوعة أبدًا.",
  "esd.not_assessed": "تعذّر الفحص، لذا لا يُدّعى شيء في أي اتجاه.",
  "rsd.none": "مفتوحة.", "rsd.fix_suggested": "يتوفر قالب إصلاح مُراجَع. لم يتغير شيء بعد.",
  "rsd.fix_applied": "طُبّق على نسخة عمل معزولة؛ ولم تؤكد إعادة الفحص شيئًا بعد.",
  "rsd.not_detected_after_fix": "بعد الإصلاح لم تعد القاعدة الأصلية ترصدها. دليل ساكن فقط.",
  "rsd.functional_test_passed": "شغّل اختبار دفاعي محدد الشيفرة بعد الإصلاح ونجح (للعرض فقط).",
  "rsd.still_detected": "ما زالت القاعدة ترصد المشكلة بعد التعديل.",
  "rsd.functional_test_failed": "فشل الاختبار الدفاعي بعد التعديل.",
  "rsd.manual_verification_required": "لا يوجد قالب مُراجَع. اتبع الإرشادات وتحقق يدويًا.",
  "legend.h": "ماذا تعني هذه التسميات؟", "legend.evidence": "ما مدى تأكدنا من وجود المشكلة؟", "legend.fix": "إلى أي حد تم التحقق من الإصلاح؟",
  "dash.summary": "وجدنا {n} مشكلة محتملة في {files} ملفًا. منها {crit} حرجة. ولـ {fix} منها إصلاح مُراجَع يمكن لمناعة تطبيقه على نسخة من شيفرتك وإعادة فحصه.",
  "dash.summary0": "لم تجد الماسحات التي عملت أي مشكلات في {files} ملفًا. هذا لا يثبت أن المشروع آمن — راجع ما لم يُقيَّم أدناه.",
  "dash.next": "الخطوة التالية: افتح {id}", "dash.indep": "مُتحقق منها بشكل مستقل",
  "rem.followup": "ما يزال مطلوبًا يدويًا", "progress.verifying": "تشغيل اختبارات دفاعية مُراجَعة (للعرض فقط)",
  "sev.critical": "حرجة", "sev.high": "مرتفعة", "sev.medium": "متوسطة", "sev.low": "منخفضة", "sev.info": "معلومة",
  "st.completed": "اكتمل", "st.unavailable": "غير متاح", "st.failed": "فشل", "st.timeout": "تجاوز المهلة", "st.skipped": "تم التخطي", "st.partial": "جزئي",
  "rep.h": "جواز الأمان", "rep.print": "اطبع أو احفظ PDF", "rep.project": "المشروع", "rep.scanId": "معرّف الفحص", "rep.fp": "بصمة المصدر (SHA-256)",
  "rep.when": "وقت الفحص", "rep.engines": "المحركات وإصداراتها", "rep.ruleset": "مجموعة القواعد", "rep.summary": "ملخص النتائج", "rep.remediation": "الإصلاح والتحقق",
  "rep.coverage": "التغطية والقيود", "rep.list": "النتائج", "rep.refs": "المراجع", "rep.disclaimer": "إخلاء مسؤولية", "rep.generated": "أُنشئ في",
  "meth.h": "المنهجية والقيود", "priv.h": "الخصوصية والتعامل مع البيانات",
  "common.loading": "جارٍ التحميل", "common.retry": "أعد المحاولة", "common.error": "حدث خطأ",
  "common.notFound": "هذا الفحص لم يعد متاحًا. تُحذف الفحوص بعد مدة الاحتفاظ أو عند انتهاء الجلسة.", "common.newScan": "ابدأ فحصًا جديدًا",
  "common.line": "سطر", "common.demo": "عرض مُتحكَّم به", "common.copy": "نسخ", "common.close": "إغلاق",
  "eng.semgrep": "التحليل الساكن", "eng.gitleaks": "كشف الأسرار", "eng.detect-secrets": "كشف الأسرار", "eng.gitleaks+detect-secrets": "كشف الأسرار", "eng.osv": "استخبارات المكتبات", "eng.manaa-sql": "قواعد الوصول لقاعدة البيانات (SQL)",
  "footer": "مناعة نموذج أولي لهاكاثون نمكّن للذكاء الاصطناعي 2026. وليست جهة إصدار شهادات.",
};

const dicts: Record<Lang, Record<Key, string>> = { en, ar };

interface Ctx { lang: Lang; dir: "ltr" | "rtl"; setLang: (l: Lang) => void; t: (k: Key, vars?: Record<string, string | number>) => string; }
const I18nCtx = createContext<Ctx | null>(null);

function initialLang(): Lang {
  try {
    const s = localStorage.getItem("manaa.lang");
    if (s === "ar" || s === "en") return s;
  } catch { /* ignore */ }
  return navigator.language?.startsWith("ar") ? "ar" : "en";
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang);
  const dir = lang === "ar" ? "rtl" : "ltr";
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
    try { localStorage.setItem("manaa.lang", lang); } catch { /* ignore */ }
  }, [lang, dir]);
  const value = useMemo<Ctx>(() => ({
    lang, dir, setLang: setLangState,
    t: (k, vars) => {
      let s = dicts[lang][k] ?? en[k] ?? k;
      if (vars) for (const [a, b] of Object.entries(vars)) s = s.replace(`{${a}}`, String(b));
      return s;
    },
  }), [lang, dir]);
  return <I18nCtx.Provider value={value}>{children}</I18nCtx.Provider>;
}

export function useI18n() {
  const c = useContext(I18nCtx);
  if (!c) throw new Error("I18nProvider missing");
  return c;
}
export type { Key as I18nKey };
