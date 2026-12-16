// Copy for the public site (landing, about, footer). Kept apart from the app dictionary because it is long-form and
// structured. Every claim here describes what the product actually does today; numbers come from the API, not from here.
import type { Lang } from "../lib/i18n";

const en = {
  descriptor: "Interactive AI × Cybersecurity Technical Demo",
  nav: { product: "Product", how: "How it works", engines: "Engines", about: "About", open: "Open the demo" },
  heroChips: ["Controlled demo", "Synthetic projects", "External uploads off"],
  heroScroll: "Scroll to explore",

  does: {
    h: "Security review that keeps pace with AI-assisted development",
    lead: "AI assistants write working code in seconds. MANA'A reads that code the way a careful reviewer would: it runs proven scanners, points to the evidence (the exact line in your code, or the affected package in your lockfile), explains the risk in plain English or Arabic, and helps you apply a fix you can verify.",
    stats: {
      rules: "code rules, each tested against labelled examples",
      engines: "detection engines in the scanning pipeline",
      langs: "languages for every explanation",
      demos: "bundled demo projects to explore",
    },
  },

  caps: {
    h: "Core capabilities",
    lead: "Each part of the workflow is a working screen in the demo, not a slide.",
    items: [
      { k: "detect", t: "Detection by real engines", d: "Semgrep rules, Gitleaks secret scanning and the OSV.dev advisory database run on every scan. MANA'A never invents a finding." },
      { k: "evidence", t: "Evidence you can trace", d: "Every finding carries its file and CWE reference, with the exact line and matching code for code findings, or the package, version and advisory for dependency findings, plus a status that says how strongly it is supported." },
      { k: "ai", t: "MANA'A Intelligence", d: "An assistant grounded in the scan's own findings and a curated CWE and OWASP knowledge base. It explains and prioritises; it does not detect." },
      { k: "fix", t: "Fix and verify", d: "Review a reviewed fix as a diff, apply it to an isolated copy, rescan, and see an honest result: no longer detected, still detected, or verified by a test." },
      { k: "map", t: "Architecture map", d: "See where risk sits across routes, components and data stores, and follow a finding from the entry point to the code." },
      { k: "passport", t: "Security Passport", d: "A printable assessment report with scope, engines, findings and remediation status, and a clear statement of what it does not certify." },
    ],
  },

  how: {
    h: "How it works",
    lead: "Three stages, one loop. Detection stays with the scanners, explanation is grounded in evidence, and every fix is checked again.",
    autoplay: "Pause the walkthrough", resume: "Play the walkthrough",
    steps: [
      { t: "Scan with real engines", d: "Semgrep for dangerous code patterns, Gitleaks for exposed credentials, a SQL access check for Supabase migrations and OSV.dev for vulnerable npm packages. Code results point to a file and line; dependency results point to the package and version in the lockfile.",
        points: ["Project files classified and counted", "Engine versions recorded with the result", "Anything not assessed is reported as such"] },
      { t: "Understand the risk", d: "Plain-language and technical explanations grounded in MITRE CWE and OWASP. The assistant only discusses findings that exist in this scan, and says when the evidence is not enough.",
        points: ["Explanations for developers and non-specialists", "Severity, impact and context side by side", "Every answer labelled with how it was produced"] },
      { t: "Fix, rescan, verify", d: "Approve a fix as a diff. MANA'A applies it to an isolated copy, rescans, and reports exactly what changed. Uploaded code is never executed.",
        points: ["Diff review before anything is applied", "Rescan of an isolated copy", "Results labelled honestly, never inflated"] },
    ],
  },

  why: {
    h: "Why AI-generated code needs a security review",
    lead: "Generated code is fluent, fast and usually works. Those are the same qualities that let a security gap reach production unnoticed.",
    items: [
      { t: "It repeats familiar patterns", d: "Assistants learn from public code, and public code includes string-built SQL queries, weak hashing and secrets committed by mistake." },
      { t: "Working is not the same as safe", d: "A route can return the right data and still skip an authorisation check. Tests that prove the feature works rarely prove it is safe." },
      { t: "Volume outpaces review", d: "When a feature takes minutes to generate, line-by-line human review becomes the bottleneck, and it is the first step to be skipped." },
      { t: "Confidence hides gaps", d: "Generated code reads as finished. Missing input validation or an open redirect does not announce itself." },
    ],
  },

  preview: {
    h: "Inside the product",
    lead: "Real screens captured from the live demo, including a live Gemini answer, after a scan of the bundled demonstration project.",
    tabs: [
      { k: "overview", t: "Overview", d: "Scan summary, engine status and coverage, in plain language first." },
      { k: "findings", t: "Findings", d: "Filter by severity, evidence and fix status; search by file, rule or ID." },
      { k: "detail", t: "Finding detail", d: "The evidence, the impact, and a technical and plain-language explanation." },
      { k: "assistant", t: "MANA'A Intelligence", d: "Questions answered from the scan's own findings, with every answer's mode labelled." },
      { k: "fix", t: "Fix and verify", d: "Diff review, isolated rescan and an honest verification result." },
      { k: "passport", t: "Security Passport", d: "A printable assessment with scope, method and limitations stated." },
    ],
    open: "Open this screen in the demo",
  },

  engines: {
    h: "Built on engines security teams already trust",
    lead: "MANA'A orchestrates established open-source tools and public knowledge bases. Its own contribution is the rules, the evidence model, the explanations and the verification loop.",
    items: [
      { k: "semgrep", t: "Semgrep", d: "Static analysis with MANA'A rules written for AI-generated JavaScript, TypeScript, React and Node.js." },
      { k: "gitleaks", t: "Gitleaks", d: "Secret detection for API keys, tokens and credentials. Values are masked before display." },
      { k: "osv", t: "OSV.dev", d: "Open advisory database for known vulnerabilities in npm dependencies from lockfiles." },
      { k: "sql", t: "SQL access check", d: "MANA'A's check for Supabase migrations that leave tables without row-level security." },
      { k: "cwe", t: "MITRE CWE and OWASP", d: "Every finding is mapped to a weakness class and the OWASP Top 10 category it belongs to." },
      { k: "gemini", t: "Google Gemini", d: "Generative explanations when a model is active, grounded in findings and never used for detection." },
    ],
    evalH: "Measured, with the method published",
    evalLead: "Results on the held-out evaluation set, using strict matching of rule and line.",
    evalNote: "Small synthetic sets written by the rule author. These figures are not an estimate of real-world accuracy.",
    evalLink: "Read the methodology and download the evidence",
    precision: "Precision", recall: "Recall", f1: "F1 score",
    evalMeta: "{files} files, {pos} labelled issues, {rules} rules, ruleset {ruleset}",
  },

  notice: {
    h: "A controlled technical demonstration",
    lead: "MANA'A is presented here as a working proof of concept. It runs the real scanning engines, but only on projects that ship with the demo.",
    points: [
      "Two synthetic demonstration projects, a deliberately insecure shop and its corrected version",
      "Uploading external code is disabled on this deployment",
      "Uploaded code is never executed; fixes are applied to an isolated copy",
      "An evidence-based assistant, not a certification: a clean scan does not prove an application is secure",
    ],
  },

  about: {
    h: "About MANA'A",
    lead: "MANA'A is a technical portfolio project that explores one question: how can teams keep the speed of AI-assisted development without shipping its security gaps? It was built as a controlled technical demonstration, with every claim on screen traceable to a scanner result, a rule or a published method.",
    teamH: "The team",
    linkedin: "{name} on LinkedIn (opens in a new tab)",
    team: [
      { n: "Aseel Sami Melebari", i: "AM", li: "https://www.linkedin.com/in/aseel-melebari-292b36264/" },
      { n: "Wahib Walaa Mohammed", i: "WM", li: "https://www.linkedin.com/in/wahib-mohammed/" },
      { n: "Ahmed Ashraf Bakhsh", i: "AB", li: "https://www.linkedin.com/in/ahmed-bakhsh42/" },
    ],
  },

  cta: {
    h: "See it work on real code",
    lead: "Run a full scan of the demonstration project. It takes about a minute, needs no sign-up, and uses synthetic data only.",
    run: "Run the demo scan",
    browse: "Browse the demo projects",
  },

  footer: {
    product: "Explore", resources: "Resources", methodology: "Methodology", privacy: "Privacy", demo: "Demo projects",
    rights: "Interactive technical demonstration. Synthetic data only.",
  },
};

type Site = typeof en;

const ar: Site = {
  descriptor: "عرض تقني تفاعلي يجمع الذكاء الاصطناعي والأمن السيبراني",
  nav: { product: "المنتج", how: "آلية العمل", engines: "محركات الفحص", about: "عن مناعة", open: "افتح العرض التجريبي" },
  heroChips: ["عرض تجريبي بنطاق محدد", "مشاريع اصطناعية", "رفع الملفات الخارجية متوقف"],
  heroScroll: "مرّر لاستكشاف المزيد",

  does: {
    h: "مراجعة أمنية تواكب سرعة التطوير بالذكاء الاصطناعي",
    lead: "تكتب أدوات الذكاء الاصطناعي كودًا يعمل في ثوانٍ، وتقرأ مناعة هذا الكود كما يقرؤه مراجع متأنٍّ: تشغّل محركات فحص موثوقة، وتحدد موضع الدليل بدقة، سواء أكان سطرًا في الكود أم مكتبة متأثرة في ملف القفل، وتشرح الخطر بلغة واضحة بالعربية أو الإنجليزية، وتساعدك على تطبيق إصلاح يمكنك التحقق منه.",
    stats: {
      rules: "قاعدة لفحص الكود، اختُبرت كلٌّ منها على أمثلة مُعلَّمة",
      engines: "محركات كشف في مسار الفحص",
      langs: "لغتان لكل شرح",
      demos: "مشروعان تجريبيان مضمّنان للاستكشاف",
    },
  },

  caps: {
    h: "القدرات الأساسية",
    lead: "كل مرحلة من مراحل العمل شاشة حقيقية في العرض التجريبي، لا مجرد شريحة.",
    items: [
      { k: "detect", t: "كشف بمحركات حقيقية", d: "تعمل قواعد Semgrep وفحص الأسرار عبر Gitleaks وقاعدة بيانات OSV.dev في كل فحص، ولا تختلق مناعة أي نتيجة." },
      { k: "evidence", t: "دليل يمكن تتبّعه", d: "لكل نتيجة ملفها ومرجعها في CWE، مع السطر والكود المطابق في نتائج الكود، أو اسم المكتبة وإصدارها والتنبيه الأمني الخاص بها في نتائج المكتبات، وحالة توضح مدى قوة الدليل الذي يدعمها." },
      { k: "ai", t: "ذكاء مناعة", d: "مساعد يستند إلى نتائج الفحص نفسه وإلى قاعدة معرفة منتقاة من CWE وOWASP. يشرح ويرتّب الأولويات، ولا يتولى الكشف." },
      { k: "fix", t: "الإصلاح والتحقق", d: "راجع الإصلاح المقترح على هيئة فروق، وطبّقه على نسخة معزولة، ثم أعد الفحص لترى النتيجة بدقة: لم تعد مكتشفة، أو ما زالت قائمة، أو تحقق منها اختبار." },
      { k: "map", t: "خريطة البنية", d: "اعرف أين يتركز الخطر بين المسارات والمكونات ومخازن البيانات، وتتبّع النتيجة من نقطة الدخول حتى الكود." },
      { k: "passport", t: "جواز الأمان", d: "تقرير تقييم قابل للطباعة يعرض النطاق والمحركات والنتائج وحالة الإصلاح، ويوضح صراحةً ما لا يشهد به." },
    ],
  },

  how: {
    h: "آلية العمل",
    lead: "ثلاث مراحل في حلقة واحدة: الكشف للمحركات، والشرح مستند إلى الدليل، وكل إصلاح يُفحص من جديد.",
    autoplay: "أوقف الجولة", resume: "شغّل الجولة",
    steps: [
      { t: "فحص بمحركات حقيقية", d: "يكشف Semgrep الأنماط الخطرة في الكود، ويكشف Gitleaks بيانات الاعتماد المكشوفة، ويراجع فحص SQL صلاحيات ملفات ترحيل Supabase، وتحدد قاعدة OSV.dev مكتبات npm ذات الثغرات المعروفة. وتشير نتائج الكود إلى ملف وسطر، بينما تشير نتائج المكتبات إلى اسم المكتبة وإصدارها في ملف القفل.",
        points: ["تصنيف ملفات المشروع وإحصاؤها", "تسجيل إصدارات المحركات مع النتيجة", "كل ما لم يُقيَّم يُذكر بوضوح"] },
      { t: "افهم الخطر", d: "شروح مبسطة وأخرى تقنية تستند إلى MITRE CWE وOWASP. لا يتحدث المساعد إلا عن نتائج موجودة في هذا الفحص، ويصرّح حين لا يكفي الدليل.",
        points: ["شروح للمطورين ولغير المتخصصين", "الخطورة والأثر والسياق في مكان واحد", "كل إجابة موسومة بطريقة إنتاجها"] },
      { t: "أصلح، أعد الفحص، تحقق", d: "وافق على الإصلاح بعد مراجعة الفروق، فتطبقه مناعة على نسخة معزولة، وتعيد الفحص، وتوضح ما تغيّر بالضبط. ولا يُشغَّل الكود المرفوع أبدًا.",
        points: ["مراجعة الفروق قبل تطبيق أي تعديل", "إعادة فحص نسخة معزولة", "نتائج موصوفة بدقة دون مبالغة"] },
    ],
  },

  why: {
    h: "لماذا يحتاج الكود المُولّد بالذكاء الاصطناعي إلى مراجعة أمنية؟",
    lead: "الكود المُولّد سلس وسريع ويعمل غالبًا، وهذه الصفات نفسها قد تُوصل ثغرة أمنية إلى بيئة الإنتاج دون أن يلاحظها أحد.",
    items: [
      { t: "يكرر أنماطًا مألوفة", d: "تتعلم أدوات الذكاء الاصطناعي من الكود المنشور، وفيه استعلامات SQL مبنية بدمج النصوص، وتجزئة ضعيفة، وأسرار نُشرت بالخطأ." },
      { t: "أن يعمل لا يعني أنه آمن", d: "قد يعيد المسار البيانات الصحيحة ويتجاوز مع ذلك التحقق من الصلاحيات، والاختبارات التي تثبت عمل الميزة نادرًا ما تثبت أمانها." },
      { t: "الكمّ يسبق المراجعة", d: "حين تُولَّد الميزة في دقائق، تصبح المراجعة البشرية سطرًا بسطر عنق الزجاجة، وهي أول خطوة يُستغنى عنها." },
      { t: "الثقة تخفي الثغرات", d: "يبدو الكود المُولّد مكتملًا، فغياب التحقق من المدخلات أو وجود إعادة توجيه مفتوحة لا يلفت الانتباه." },
    ],
  },

  preview: {
    h: "من داخل المنتج",
    lead: "شاشات حقيقية التُقطت من العرض التجريبي المباشر، ومنها إجابة حقيقية من Gemini، بعد فحص المشروع التجريبي المضمّن.",
    tabs: [
      { k: "overview", t: "نظرة عامة", d: "ملخص الفحص وحالة المحركات ونطاق التغطية، بلغة واضحة أولًا." },
      { k: "findings", t: "نتائج الفحص", d: "صفِّ النتائج حسب الخطورة والدليل وحالة الإصلاح، وابحث بالملف أو القاعدة أو المعرّف." },
      { k: "detail", t: "تفاصيل النتيجة", d: "الدليل والأثر، مع شرح تقني وآخر مبسّط." },
      { k: "assistant", t: "ذكاء مناعة", d: "إجابات مستندة إلى نتائج الفحص نفسه، مع توضيح طريقة إنتاج كل إجابة." },
      { k: "fix", t: "الإصلاح والتحقق", d: "مراجعة الفروق وإعادة فحص معزولة ونتيجة تحقق دقيقة." },
      { k: "passport", t: "جواز الأمان", d: "تقييم قابل للطباعة يذكر النطاق والمنهجية وحدود النتائج." },
    ],
    open: "افتح هذه الشاشة في العرض التجريبي",
  },

  engines: {
    h: "مبنية على محركات تثق بها فرق الأمن",
    lead: "تنسّق مناعة بين أدوات مفتوحة المصدر راسخة وقواعد معرفة عامة، وإسهامها الخاص هو القواعد ونموذج الأدلة والشروح وحلقة التحقق.",
    items: [
      { k: "semgrep", t: "Semgrep", d: "تحليل ثابت للكود بقواعد كتبتها مناعة للكود المُولّد بلغات JavaScript وTypeScript وReact وNode.js." },
      { k: "gitleaks", t: "Gitleaks", d: "كشف مفاتيح API والرموز وبيانات الاعتماد المكشوفة، مع إخفاء قيمها قبل العرض." },
      { k: "osv", t: "OSV.dev", d: "قاعدة بيانات مفتوحة للثغرات المعروفة في مكتبات npm انطلاقًا من ملفات القفل." },
      { k: "sql", t: "فحص صلاحيات SQL", d: "فحص من مناعة لملفات ترحيل Supabase التي تترك الجداول دون أمان على مستوى الصفوف." },
      { k: "cwe", t: "MITRE CWE وOWASP", d: "تُربط كل نتيجة بفئة الضعف التي تنتمي إليها وبتصنيفها في OWASP Top 10." },
      { k: "gemini", t: "Google Gemini", d: "شروح توليدية حين يكون النموذج مفعّلًا، تستند إلى النتائج ولا تُستخدم في الكشف أبدًا." },
    ],
    evalH: "نتائج مقيسة ومنهجية منشورة",
    evalLead: "النتائج على مجموعة التقييم المحجوزة، بمطابقة صارمة للقاعدة والسطر.",
    evalNote: "مجموعات صغيرة واصطناعية كتبها مؤلف القواعد، وهذه الأرقام ليست تقديرًا للدقة في المشاريع الحقيقية.",
    evalLink: "اقرأ المنهجية ونزّل الأدلة",
    precision: "الدقة", recall: "الاستدعاء", f1: "مقياس F1",
    evalMeta: "{files} ملفًا، و{pos} مشكلة مُعلَّمة، و{rules} قاعدة، ومجموعة القواعد {ruleset}",
  },

  notice: {
    h: "عرض تقني بنطاق محدد",
    lead: "تُقدَّم مناعة هنا نموذجًا أوليًا عاملًا يشغّل محركات الفحص الحقيقية، لكن على المشاريع المضمّنة في العرض التجريبي فقط.",
    points: [
      "مشروعان تجريبيان اصطناعيان: متجر بكود غير آمن عمدًا، ونسخته المصحّحة",
      "رفع الكود الخارجي متوقف في هذا النشر",
      "لا يُشغَّل الكود المرفوع أبدًا، وتُطبَّق الإصلاحات على نسخة معزولة",
      "مساعد قائم على الأدلة وليس شهادة، فالفحص النظيف لا يثبت أن التطبيق آمن",
    ],
  },

  about: {
    h: "عن مناعة",
    lead: "مناعة مشروع تقني يبحث في سؤال واحد: كيف تحافظ الفرق على سرعة التطوير بالذكاء الاصطناعي دون أن تُطلق ثغراته الأمنية؟ بُنيت عرضًا تقنيًا بنطاق محدد، بحيث يمكن تتبّع كل ما يظهر على الشاشة إلى نتيجة فحص أو قاعدة أو منهجية منشورة.",
    teamH: "الفريق",
    linkedin: "حساب {name} على LinkedIn (يفتح في علامة تبويب جديدة)",
    team: [
      { n: "أصيل سامي مليباري", i: "أ", li: "https://www.linkedin.com/in/aseel-melebari-292b36264/" },
      { n: "وهيب ولاء محمد", i: "و", li: "https://www.linkedin.com/in/wahib-mohammed/" },
      { n: "أحمد أشرف بخش", i: "أ", li: "https://www.linkedin.com/in/ahmed-bakhsh42/" },
    ],
  },

  cta: {
    h: "شاهدها تعمل على كود حقيقي",
    lead: "شغّل فحصًا كاملًا للمشروع التجريبي. يستغرق نحو دقيقة، ولا يتطلب تسجيلًا، ويستخدم بيانات اصطناعية فقط.",
    run: "شغّل الفحص التجريبي",
    browse: "تصفّح المشاريع التجريبية",
  },

  footer: {
    product: "استكشف", resources: "المصادر", methodology: "المنهجية", privacy: "الخصوصية", demo: "المشاريع التجريبية",
    rights: "عرض تقني تفاعلي. بيانات اصطناعية فقط.",
  },
};

export const SITE: Record<Lang, Site> = { en, ar };
export const TEAM_EN = en.about.team.map((m) => m.n);
