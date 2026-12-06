"""Curated security knowledge base. Each entry references MITRE CWE and OWASP Top 10 (2021).
Used for the rule-based explanation fallback and to ground the AI assistant. Bilingual (en / ar)."""
from __future__ import annotations

CWE_URL = "https://cwe.mitre.org/data/definitions/{}.html"

RULE_TITLES: dict[str, dict[str, str]] = {
    "manaa.sql-injection.string-built-query": {"en": "SQL query built from string concatenation", "ar": "استعلام SQL مبني بدمج النصوص"},
    "manaa.command-injection.child-process-exec": {"en": "Shell command built from dynamic input", "ar": "أمر نظام مبني من مدخلات متغيرة"},
    "manaa.xss.react-dangerously-set-inner-html": {"en": "Unsanitised HTML rendered in React", "ar": "عرض HTML غير منقّى في React"},
    "manaa.xss.dom-inner-html-assignment": {"en": "Dynamic value assigned to innerHTML", "ar": "إسناد قيمة متغيرة إلى innerHTML"},
    "manaa.code-injection.eval-dynamic": {"en": "Dynamic code evaluation (eval / Function)", "ar": "تنفيذ كود ديناميكي (eval / Function)"},
    "manaa.secrets.hardcoded-jwt-secret": {"en": "Hardcoded JWT signing secret", "ar": "مفتاح توقيع JWT مكتوب داخل الكود"},
    "manaa.crypto.weak-hash-algorithm": {"en": "Weak hash algorithm (MD5 / SHA-1)", "ar": "خوارزمية تجزئة ضعيفة (MD5 / SHA-1)"},
    "manaa.cors.wildcard-origin": {"en": "CORS allows any origin", "ar": "سياسة CORS تسمح لأي مصدر"},
    "manaa.path-traversal.fs-request-input": {"en": "File path built from request data", "ar": "مسار ملف مبني من بيانات الطلب"},
    "manaa.open-redirect.request-input": {"en": "Redirect target taken from request data", "ar": "وجهة إعادة توجيه مأخوذة من بيانات الطلب"},
    "manaa.supabase.service-role-in-client": {"en": "Supabase service-role key exposed to the browser", "ar": "مفتاح service-role الخاص بـ Supabase مكشوف للمتصفح"},
    "manaa.supabase.rls-disabled": {"en": "Row Level Security disabled", "ar": "تعطيل أمان مستوى الصفوف (RLS)"},
    "manaa.supabase.rls-not-enabled": {"en": "Table created without Row Level Security", "ar": "جدول أُنشئ دون تفعيل أمان مستوى الصفوف"},
    "manaa.supabase.policy-using-true": {"en": "RLS policy allows every row", "ar": "سياسة RLS تسمح بجميع الصفوف"},
    "manaa.auth.jwt-decode-without-verify": {"en": "JWT decoded without signature verification", "ar": "فك ترميز JWT دون التحقق من التوقيع"},
}

KB: dict[str, dict] = {
    "sql-injection": {
        "cwe": "CWE-89", "cwe_name": "Improper Neutralization of Special Elements used in an SQL Command",
        "owasp": "A03:2021 Injection",
        "simple": {"en": "Your app glues user input directly into a database command. A visitor could type special characters that change what the database does, for example reading other customers' orders.",
                   "ar": "يدمج تطبيقك مدخلات المستخدم مباشرة في أمر قاعدة البيانات. قد يكتب الزائر رموزًا خاصة تغيّر ما تنفذه قاعدة البيانات، مثل قراءة طلبات عملاء آخرين."},
        "technical": {"en": "The query string is constructed via concatenation/interpolation and passed to a raw query API. If any interpolated value is attacker-influenced, the SQL grammar can be altered (CWE-89).",
                      "ar": "يُبنى نص الاستعلام بالدمج أو الاستيفاء ثم يُمرَّر إلى واجهة استعلام خام. إذا كانت أي قيمة مدمجة متأثرة بالمهاجم فيمكن تغيير بنية SQL (CWE-89)."},
        "impact": {"en": "Unauthorised reading or modification of database records, including personal data.",
                   "ar": "قراءة أو تعديل سجلات قاعدة البيانات دون تصريح، بما فيها البيانات الشخصية."},
        "fix": {"en": "Use parameterised queries (placeholders such as $1 or ?) and pass values separately, or use the query builder/ORM's safe API.",
                "ar": "استخدم الاستعلامات ذات المعاملات (مثل $1 أو ?) ومرّر القيم بشكل منفصل، أو استخدم الواجهة الآمنة في ORM."},
        "limits": {"en": "The rule cannot see whether the interpolated value is actually user-controlled or already validated.",
                   "ar": "لا تستطيع القاعدة معرفة ما إذا كانت القيمة المدمجة يتحكم بها المستخدم فعلًا أو تم التحقق منها مسبقًا."},
    },
    "command-injection": {
        "cwe": "CWE-78", "cwe_name": "Improper Neutralization of Special Elements used in an OS Command",
        "owasp": "A03:2021 Injection",
        "simple": {"en": "Your server runs a system command that includes changing text. If that text comes from a user, they might be able to make the server run other commands.",
                   "ar": "يشغّل الخادم أمر نظام يحتوي على نص متغير. إذا جاء هذا النص من المستخدم فقد يتمكن من جعل الخادم ينفذ أوامر أخرى."},
        "technical": {"en": "child_process.exec spawns a shell; non-constant arguments allow shell metacharacters (;, |, $()) to inject commands.",
                      "ar": "تقوم child_process.exec بتشغيل صدفة (shell)؛ والمعاملات غير الثابتة تسمح بحقن أوامر عبر رموز مثل ; و | و $()."},
        "impact": {"en": "Full server compromise in the worst case.", "ar": "اختراق كامل للخادم في أسوأ الحالات."},
        "fix": {"en": "Use execFile/spawn with an argument array (no shell), and validate inputs against an allowlist.",
                "ar": "استخدم execFile أو spawn مع مصفوفة معاملات (بدون shell)، وتحقق من المدخلات مقابل قائمة مسموح بها."},
        "limits": {"en": "Data-flow from user input is not tracked across files.", "ar": "لا يتم تتبع تدفق البيانات من مدخلات المستخدم عبر الملفات."},
    },
    "xss": {
        "cwe": "CWE-79", "cwe_name": "Improper Neutralization of Input During Web Page Generation (Cross-site Scripting)",
        "owasp": "A03:2021 Injection",
        "simple": {"en": "The page inserts content as raw HTML. If that content was written by a user, they could hide a script that runs in other visitors' browsers.",
                   "ar": "تُدرج الصفحة محتوى بصيغة HTML خام. إذا كتب هذا المحتوى مستخدم فقد يخفي فيه سكربت يعمل في متصفحات الزوار الآخرين."},
        "technical": {"en": "Non-constant data reaches an HTML sink (dangerouslySetInnerHTML / innerHTML) without sanitisation, bypassing React's default escaping.",
                      "ar": "تصل بيانات غير ثابتة إلى موضع HTML خام دون تنقية، متجاوزةً الترميز التلقائي في React."},
        "impact": {"en": "Session theft, account actions on behalf of users, defacement.", "ar": "سرقة الجلسات، وتنفيذ إجراءات باسم المستخدمين، وتشويه الصفحات."},
        "fix": {"en": "Render as text (textContent / JSX expressions). If HTML is required, sanitise with a vetted library such as DOMPurify.",
                "ar": "اعرض المحتوى كنص (textContent أو تعبيرات JSX). وإذا كان HTML ضروريًا فقم بتنقيته بمكتبة موثوقة مثل DOMPurify."},
        "limits": {"en": "The rule does not know whether the value was sanitised elsewhere.", "ar": "لا تعرف القاعدة ما إذا تمت تنقية القيمة في مكان آخر."},
    },
    "code-injection": {
        "cwe": "CWE-95", "cwe_name": "Improper Neutralization of Directives in Dynamically Evaluated Code ('Eval Injection')",
        "owasp": "A03:2021 Injection",
        "simple": {"en": "The app turns text into running code. If a user can influence that text, they can run their own code.",
                   "ar": "يحوّل التطبيق نصًا إلى كود قيد التنفيذ. إذا استطاع المستخدم التأثير في هذا النص فيمكنه تشغيل الكود الخاص به."},
        "technical": {"en": "eval()/new Function() compile arbitrary strings at runtime.", "ar": "تقوم eval() وnew Function() بترجمة نصوص عشوائية وقت التشغيل."},
        "impact": {"en": "Arbitrary code execution in the browser or server.", "ar": "تنفيذ كود عشوائي في المتصفح أو الخادم."},
        "fix": {"en": "Remove eval. Use JSON.parse for data, or a lookup table of allowed operations.", "ar": "أزل eval. استخدم JSON.parse للبيانات، أو جدول عمليات مسموح بها."},
        "limits": {"en": "Constant strings are excluded; other safe usages may still be flagged.", "ar": "تُستثنى النصوص الثابتة؛ وقد تُرصد استخدامات آمنة أخرى."},
    },
    "hardcoded-secret": {
        "cwe": "CWE-798", "cwe_name": "Use of Hard-coded Credentials", "owasp": "A07:2021 Identification and Authentication Failures",
        "simple": {"en": "A secret key is written inside the code. Anyone who sees the code can create valid login tokens.",
                   "ar": "مفتاح سري مكتوب داخل الكود. أي شخص يرى الكود يمكنه إنشاء رموز دخول صالحة."},
        "technical": {"en": "A string literal is used as the HMAC key for jwt.sign/verify; the key is recoverable from source or bundles.",
                      "ar": "يُستخدم نص ثابت كمفتاح HMAC في jwt.sign/verify؛ ويمكن استخراج المفتاح من الكود أو الحزم."},
        "impact": {"en": "Token forgery and account takeover.", "ar": "تزوير الرموز والاستيلاء على الحسابات."},
        "fix": {"en": "Read the key from a server-side environment variable (process.env.JWT_SECRET), and rotate the exposed value.",
                "ar": "اقرأ المفتاح من متغير بيئة على الخادم (process.env.JWT_SECRET)، وقم بتدوير القيمة المكشوفة."},
        "limits": {"en": "Rotation of the leaked key cannot be verified by a scanner.", "ar": "لا يمكن لمحرك الفحص التحقق من تدوير المفتاح المسرّب."},
    },
    "exposed-secret": {
        "cwe": "CWE-798", "cwe_name": "Use of Hard-coded Credentials", "owasp": "A07:2021 Identification and Authentication Failures",
        "simple": {"en": "Something that looks like a password or API key is stored in your project files. If it is real, treat it as leaked.",
                   "ar": "يوجد في ملفات مشروعك شيء يشبه كلمة مرور أو مفتاح API. إذا كان حقيقيًا فاعتبره مسرّبًا."},
        "technical": {"en": "A secret scanner matched a credential pattern or high-entropy value. MANA'A never displays or transmits the full value.",
                      "ar": "طابق محرك فحص الأسرار نمط اعتماد أو قيمة عالية العشوائية. لا تعرض مناعة القيمة كاملة ولا ترسلها أبدًا."},
        "impact": {"en": "Unauthorised use of the connected service, data access, or unexpected costs.", "ar": "استخدام غير مصرح للخدمة المرتبطة، أو الوصول للبيانات، أو تكاليف غير متوقعة."},
        "fix": {"en": "Revoke or rotate the credential at its provider, move it to server-side environment configuration, and remove it from version history.",
                "ar": "ألغِ الاعتماد أو دوّره لدى مزوّد الخدمة، وانقله إلى إعدادات البيئة على الخادم، واحذفه من سجل الإصدارات."},
        "limits": {"en": "Scanners cannot tell whether a value is real or a placeholder.", "ar": "لا تستطيع محركات الفحص التمييز بين القيمة الحقيقية والقيمة الافتراضية."},
    },
    "weak-crypto": {
        "cwe": "CWE-328", "cwe_name": "Use of Weak Hash", "owasp": "A02:2021 Cryptographic Failures",
        "simple": {"en": "The app uses an old fingerprinting method (MD5/SHA-1) that is no longer considered safe.",
                   "ar": "يستخدم التطبيق خوارزمية تجزئة قديمة (MD5/SHA-1) لم تعد تُعدّ آمنة."},
        "technical": {"en": "MD5 and SHA-1 have practical collision attacks; neither is suitable for passwords.", "ar": "توجد هجمات تصادم عملية على MD5 وSHA-1، ولا يصلح أي منهما لكلمات المرور."},
        "impact": {"en": "Forged integrity checks; fast cracking of hashed passwords.", "ar": "تزوير فحوص السلامة؛ وكسر سريع لكلمات المرور المجزأة."},
        "fix": {"en": "Use SHA-256 for integrity. For passwords use bcrypt, scrypt or Argon2. The automated template only switches to SHA-256 and flags password use for manual review.",
                "ar": "استخدم SHA-256 للسلامة. ولكلمات المرور استخدم bcrypt أو scrypt أو Argon2. ويغيّر القالب الآلي الخوارزمية إلى SHA-256 فقط، ويطلب مراجعة يدوية لحالات كلمات المرور."},
        "limits": {"en": "Non-security uses (e.g. cache keys) are also flagged.", "ar": "تُرصد أيضًا الاستخدامات غير الأمنية (مثل مفاتيح التخزين المؤقت)."},
    },
    "cors-misconfiguration": {
        "cwe": "CWE-942", "cwe_name": "Permissive Cross-domain Policy with Untrusted Domains", "owasp": "A05:2021 Security Misconfiguration",
        "simple": {"en": "Your API tells browsers that any website may read its responses.", "ar": "تخبر واجهتك البرمجية المتصفحات بأن أي موقع يمكنه قراءة ردودها."},
        "technical": {"en": "Access-Control-Allow-Origin: * (or cors origin '*') permits cross-origin reads by any site.", "ar": "يسمح Access-Control-Allow-Origin: * لأي موقع بقراءة الردود عبر المصادر."},
        "impact": {"en": "Other sites may read API data in users' browsers where credentials are not required.", "ar": "قد تقرأ مواقع أخرى بيانات الواجهة في متصفحات المستخدمين حيث لا تُطلب بيانات اعتماد."},
        "fix": {"en": "Restrict origins to an explicit allowlist from configuration (ALLOWED_ORIGINS).", "ar": "اقصر المصادر المسموح بها على قائمة صريحة في الإعدادات (ALLOWED_ORIGINS)."},
        "limits": {"en": "Public, unauthenticated APIs may legitimately allow '*'.", "ar": "قد تسمح الواجهات العامة غير المحمية بـ '*' بشكل مشروع."},
    },
    "path-traversal": {
        "cwe": "CWE-22", "cwe_name": "Improper Limitation of a Pathname to a Restricted Directory", "owasp": "A01:2021 Broken Access Control",
        "simple": {"en": "The server opens a file whose name comes from the visitor. A crafted name could open files it should not.",
                   "ar": "يفتح الخادم ملفًا يأتي اسمه من الزائر. قد يفتح اسم مصمم بعناية ملفات لا ينبغي فتحها."},
        "technical": {"en": "Request parameters flow into fs path arguments without normalisation and base-directory checks.", "ar": "تصل معاملات الطلب إلى مسارات نظام الملفات دون تطبيع أو تحقق من المجلد الأساسي."},
        "impact": {"en": "Disclosure of configuration files or other users' documents.", "ar": "كشف ملفات الإعدادات أو مستندات مستخدمين آخرين."},
        "fix": {"en": "Resolve the path, verify it stays inside the intended base directory, and prefer IDs mapped server-side to files.",
                "ar": "حوّل المسار إلى مسار مطلق وتحقق من أنه داخل المجلد المقصود، ويُفضَّل استخدام معرّفات تُربط بالملفات على الخادم."},
        "limits": {"en": "Validation performed in other functions is not visible to the rule.", "ar": "التحقق الذي يتم في دوال أخرى غير مرئي للقاعدة."},
    },
    "open-redirect": {
        "cwe": "CWE-601", "cwe_name": "URL Redirection to Untrusted Site ('Open Redirect')", "owasp": "A01:2021 Broken Access Control",
        "simple": {"en": "A link on your site can send users to any other website chosen in the URL, which makes phishing easier.",
                   "ar": "يمكن لرابط في موقعك أن يرسل المستخدمين إلى أي موقع يُحدد في الرابط، وهذا يسهّل هجمات التصيد."},
        "technical": {"en": "res.redirect receives a request-controlled URL without an allowlist.", "ar": "تستقبل res.redirect رابطًا يتحكم به الطلب دون قائمة مسموح بها."},
        "impact": {"en": "Credible phishing links using your domain.", "ar": "روابط تصيد موثوقة المظهر باستخدام نطاقك."},
        "fix": {"en": "Only redirect to relative paths or an allowlist of known destinations.", "ar": "أعد التوجيه فقط إلى مسارات نسبية أو قائمة وجهات معروفة."},
        "limits": {"en": "Validation elsewhere is not detected.", "ar": "لا يُكتشف التحقق الذي يتم في مكان آخر."},
    },
    "supabase-misconfiguration": {
        "cwe": "CWE-284", "cwe_name": "Improper Access Control", "owasp": "A01:2021 Broken Access Control",
        "simple": {"en": "Your database access rules are open or a powerful admin key is exposed to the browser. Anyone could read or change data.",
                   "ar": "قواعد الوصول إلى قاعدة بياناتك مفتوحة، أو أن مفتاحًا إداريًا بصلاحيات كاملة مكشوف للمتصفح. يمكن لأي شخص قراءة البيانات أو تغييرها."},
        "technical": {"en": "Supabase exposes tables via PostgREST; without RLS (or with USING (true)), the anon key grants table access. The service_role key bypasses RLS entirely.",
                      "ar": "تعرض Supabase الجداول عبر PostgREST؛ وبدون RLS (أو مع USING (true)) يمنح مفتاح anon الوصول للجداول. ويتجاوز مفتاح service_role سياسات RLS بالكامل."},
        "impact": {"en": "Mass data exposure or tampering.", "ar": "كشف البيانات أو العبث بها على نطاق واسع."},
        "fix": {"en": "Enable RLS on every exposed table, write least-privilege policies (e.g. auth.uid() = user_id), and keep service_role keys server-side only.",
                "ar": "فعّل RLS على كل جدول مكشوف، واكتب سياسات بأقل الصلاحيات (مثل auth.uid() = user_id)، واحتفظ بمفاتيح service_role على الخادم فقط."},
        "limits": {"en": "Only SQL migration files in the upload are analysed; the live database configuration is not inspected.",
                   "ar": "تُحلل ملفات SQL المرفوعة فقط؛ ولا يتم فحص إعدادات قاعدة البيانات الحية."},
    },
    "broken-authentication": {
        "cwe": "CWE-347", "cwe_name": "Improper Verification of Cryptographic Signature", "owasp": "A07:2021 Identification and Authentication Failures",
        "simple": {"en": "The app reads a login token without checking it is genuine, so anyone could make a fake one.",
                   "ar": "يقرأ التطبيق رمز الدخول دون التحقق من صحته، لذا يمكن لأي شخص صنع رمز مزيف."},
        "technical": {"en": "jwt.decode() parses claims without signature verification; if claims drive authorization, tokens can be forged.",
                      "ar": "تقرأ jwt.decode() المطالبات دون التحقق من التوقيع؛ وإذا اعتمدت الصلاحيات عليها فيمكن تزوير الرموز."},
        "impact": {"en": "Privilege escalation or impersonation.", "ar": "رفع الصلاحيات أو انتحال الهوية."},
        "fix": {"en": "Use jwt.verify() with a server-side secret and explicit algorithms.", "ar": "استخدم jwt.verify() مع مفتاح على الخادم وخوارزميات محددة."},
        "limits": {"en": "Low confidence: decode() is safe when output is not used for trust decisions.", "ar": "ثقة منخفضة: decode() آمنة إذا لم تُستخدم نتيجتها في قرارات الثقة."},
    },
    "vulnerable-dependency": {
        "cwe": "CWE-1395", "cwe_name": "Dependency on Vulnerable Third-Party Component", "owasp": "A06:2021 Vulnerable and Outdated Components",
        "simple": {"en": "A library your project uses has a publicly known security problem in this exact version.",
                   "ar": "مكتبة يستخدمها مشروعك فيها مشكلة أمنية معروفة علنًا في هذا الإصدار تحديدًا."},
        "technical": {"en": "The resolved version from the lockfile falls within an affected range in the OSV database.", "ar": "يقع الإصدار المحدد في ملف القفل ضمن نطاق متأثر في قاعدة بيانات OSV."},
        "impact": {"en": "Depends on the advisory; ranges from denial of service to code execution.", "ar": "يعتمد على التنبيه، ويتراوح بين تعطيل الخدمة وتنفيذ الكود عن بُعد."},
        "fix": {"en": "Upgrade to a fixed version listed in the advisory and regenerate the lockfile.", "ar": "حدّث إلى إصدار مُصلح مذكور في التنبيه وأعد إنشاء ملف القفل."},
        "limits": {"en": "Whether the vulnerable function is actually reachable is not analysed.", "ar": "لا يُحلل ما إذا كانت الدالة المتأثرة مستخدمة فعليًا."},
    },
}


def entry(category: str) -> dict:
    return KB.get(category, KB["exposed-secret"] if "secret" in category else KB["sql-injection"])


def title_for(rule_id: str, fallback: str, lang: str = "en") -> str:
    t = RULE_TITLES.get(rule_id)
    return t[lang] if t else fallback


def cwe_link(cwe: str | None) -> str | None:
    if not cwe or not cwe.upper().startswith("CWE-"):
        return None
    num = cwe.split("-", 1)[1]
    return CWE_URL.format(num) if num.isdigit() else None
