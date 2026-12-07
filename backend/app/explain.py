"""Evidence-specific explanations for every finding (English and Arabic carry the same technical meaning).

Each explanation answers, from the evidence MANA'A actually has:
  detected      — what was found
  why           — which rule/engine matched and on what
  evidence      — the concrete facts (file, line, parsed policy, package/version, …)
  impact        — only what the evidence supports; conditional wording where the code does not show the condition
  remediation   — steps specific to this kind of evidence
  verification  — how to check the fix
  limitations   — what the analysis could not see
  context_required — True when business context / human judgement decides whether this is a problem

No impact is stated that the source code does not support. Where the decisive fact is outside the code (is the data
public on purpose? is the key real? was it deployed?) the text says so explicitly.
"""
from __future__ import annotations

from .knowledge import cwe_link, entry, title_for
from .models import Finding


def T(en: str, ar: str) -> dict:
    return {"en": en, "ar": ar}


def _loc(f: Finding) -> str:
    return f"{f.file}:{f.line}" if f.line else f.file


def _client_side(path: str) -> bool:
    p = "/" + path.lower()
    return any(k in p for k in ("/client/", "/components/", "/pages/", "/public/", "/frontend/", "/browser/")) or \
        p.endswith((".jsx", ".tsx"))


def _env_file(path: str) -> bool:
    return path.rsplit("/", 1)[-1].startswith(".env")


# ---------------------------------------------------------------------------------------------- RLS policies
def _policy(f: Finding) -> dict:
    d = f.details
    t, cmd, roles = d["table"], d["command"], ", ".join(d["roles"])
    who_en = {"anyone": "anyone, including visitors using the public anon key", "authenticated": "any signed-in user",
              "roles": f"the roles {roles}"}[d["audience"]]
    who_ar = {"anyone": "أي شخص، بما في ذلك الزوار الذين يستخدمون مفتاح anon العام", "authenticated": "أي مستخدم مسجّل الدخول",
              "roles": f"الأدوار {roles}"}[d["audience"]]
    ev = [T(f"Policy “{d['policy']}” on table {t}", f"السياسة «{d['policy']}» على الجدول {t}"),
          T(f"Command: {cmd}" + (" (no FOR clause, so PostgreSQL applies it to ALL commands)" if cmd == "ALL" else ""),
            f"الأمر: {cmd}" + (" (لا توجد عبارة FOR، لذا تطبقها PostgreSQL على جميع الأوامر)" if cmd == "ALL" else "")),
          T(f"Roles: {roles}" + (" (PUBLIC = every role, including anon and authenticated)" if "public" in d["roles"] else ""),
            f"الأدوار: {roles}" + (" (PUBLIC = جميع الأدوار، بما فيها anon وauthenticated)" if "public" in d["roles"] else "")),
          T(f"Condition: USING ({d['using'] or '—'})" + (f", WITH CHECK ({d['with_check']})" if d["with_check"] else ""),
            f"الشرط: USING ({d['using'] or '—'})" + (f"، WITH CHECK ({d['with_check']})" if d["with_check"] else ""))]
    if d["access"] == "read":
        return {
            "detected": T(f"A SELECT-only policy lets {who_en} read every row of the {t} table.",
                          f"سياسة قراءة فقط من نوع SELECT تسمح لـ{who_ar} بقراءة جميع صفوف الجدول {t}."),
            "why": T("The policy condition is always true (USING (true)), so no row is filtered out for these roles.",
                     "شرط السياسة صحيح دائمًا، وهو USING (true)؛ لذا لا يُستبعد أي صف لهذه الأدوار."),
            "evidence": ev,
            "impact": T(f"Read access only: this policy does not grant INSERT, UPDATE or DELETE on {t}. If {t} is meant to be public "
                        "(for example a product catalogue), this is intended behaviour. If any column holds private or sensitive "
                        "data, that data is readable by everyone the policy covers.",
                        f"صلاحية قراءة فقط: هذه السياسة لا تمنح INSERT أو UPDATE أو DELETE على {t}. إذا كان {t} عامًا عن قصد "
                        "(مثل كتالوج المنتجات) فهذا سلوك مقصود. أما إذا احتوى أي عمود على بيانات خاصة أو حساسة فستكون قابلة "
                        "للقراءة لكل من تشملهم السياسة."),
            "remediation": [
                T(f"Decide whether {t} is intended to be publicly readable. If yes, record that decision (review status “Intended behaviour”). Do not remove legitimate public catalogue access.",
                  f"حدّد ما إذا كان يُقصد أن يكون {t} قابلًا للقراءة علنًا. إن كان كذلك فسجّل هذا القرار (حالة المراجعة «سلوك مقصود»)، ولا تُزل الوصول العام المشروع إلى الكتالوج."),
                T(f"List the columns of {t} and confirm none are private (costs, supplier data, personal data, internal flags).",
                  f"راجع أعمدة {t} وتأكد من عدم وجود أعمدة خاصة (التكاليف، بيانات الموردين، البيانات الشخصية، الحقول الداخلية)."),
                T("If some rows or columns must stay private: restrict the policy (e.g. USING (is_published)), move private columns to a separate table, or expose a view with only public columns.",
                  "إذا وجب إبقاء بعض الصفوف أو الأعمدة خاصة: قيّد السياسة، مثل: USING (is_published)، أو انقل الأعمدة الخاصة إلى جدول منفصل، أو اعرض عرضًا (view) بالأعمدة العامة فقط."),
                T("If only signed-in users should read it, change the policy to TO authenticated.",
                  "إذا كان يجب أن يقرأه المستخدمون المسجّلون فقط، فغيّر السياسة إلى TO authenticated."),
            ],
            "verification": [
                T(f"With the anon key, query {t} through the Supabase API and confirm only data you intend to be public is returned.",
                  f"استعلم عن {t} عبر واجهة Supabase باستخدام مفتاح anon وتأكد أن البيانات المُعادة هي فقط ما تقصد جعله عامًا."),
                T(f"With the anon key, attempt an UPDATE on {t}; it should be refused unless another policy allows it.",
                  f"جرّب تنفيذ UPDATE على {t} بمفتاح anon؛ يجب أن يُرفض ما لم تسمح به سياسة أخرى."),
            ],
            "limitations": [
                T("Whether the data is meant to be public is a business decision MANA'A cannot make.",
                  "كون البيانات عامة عن قصد قرار يخص العمل ولا تستطيع مناعة اتخاذه."),
                T("Only the SQL files in the project were read; the live database (other policies, grants, column contents) was not inspected.",
                  "قُرئت ملفات SQL في المشروع فقط؛ ولم تُفحص قاعدة البيانات الحية (السياسات الأخرى والصلاحيات ومحتوى الأعمدة)."),
            ],
            "context_required": True,
            "context_question": T(f"Is every column of {t} intended to be readable by {who_en}?",
                                  f"هل يُقصد أن تكون جميع أعمدة {t} قابلة للقراءة لـ{who_ar}؟"),
        }
    ops = {"INSERT": T("insert new rows", "إدراج صفوف جديدة"), "UPDATE": T("modify every existing row", "تعديل جميع الصفوف الموجودة"),
           "DELETE": T("delete every row", "حذف جميع الصفوف"), "ALL": T("read, insert, modify and delete rows", "قراءة الصفوف وإدراجها وتعديلها وحذفها")}[cmd]
    return {
        "detected": T(f"{'An' if cmd[:1] in 'AEIOU' else 'A'} {cmd} policy lets {who_en} {ops['en']} in the {t} table.",
                      f"سياسة {cmd} تسمح لـ{who_ar} بـ{ops['ar']} في الجدول {t}."),
        "why": T("The policy condition is always true, so it does not limit which rows these roles may change.",
                 "شرط السياسة صحيح دائمًا، لذا لا يقيّد الصفوف التي يمكن لهذه الأدوار تغييرها."),
        "evidence": ev,
        "impact": T(f"Through the Supabase API, {who_en} can {ops['en']} in {t}" +
                    (", for example rewriting or vandalising other users' content." if cmd in ("UPDATE", "ALL", "DELETE") else ".") +
                    " Table privileges granted elsewhere could still restrict this; none were found in the scanned SQL.",
                    f"عبر واجهة Supabase يستطيع {who_ar} {ops['ar']} في {t}" +
                    ("، مثل إعادة كتابة محتوى المستخدمين الآخرين أو تخريبه." if cmd in ("UPDATE", "ALL", "DELETE") else ".") +
                    " قد تقيّد صلاحيات الجدول الممنوحة في مكان آخر ذلك؛ ولم يُعثر على أي منها في ملفات SQL المفحوصة."),
        "remediation": [
            T("Replace the always-true condition with an ownership check, e.g. USING (auth.uid() = author_id) and the same expression in WITH CHECK.",
              "استبدل الشرط الصحيح دائمًا بفحص ملكية، مثل: USING (auth.uid() = author_id) والتعبير نفسه في WITH CHECK."),
            T("Limit the policy to the roles that need it (TO authenticated rather than PUBLIC).",
              "اقصر السياسة على الأدوار التي تحتاجها: استخدم TO authenticated بدلًا من PUBLIC."),
            T(f"If writes to {t} should only come from your server, remove this policy and perform writes server-side.",
              f"إذا كان يجب أن تأتي عمليات الكتابة على {t} من خادمك فقط، فاحذف هذه السياسة ونفّذ الكتابة على الخادم."),
        ],
        "verification": [
            T(f"With the anon key, attempt the {cmd} on {t}; it must be refused.", f"جرّب تنفيذ {cmd} على {t} بمفتاح anon؛ يجب أن يُرفض."),
            T("As a signed-in user, confirm you can change only your own rows.", "كمستخدم مسجّل، تأكد أنك تستطيع تغيير صفوفك فقط."),
        ],
        "limitations": [
            T("Only the SQL files in the project were read; the live database was not inspected.",
              "قُرئت ملفات SQL في المشروع فقط؛ ولم تُفحص قاعدة البيانات الحية."),
        ],
        "context_required": d["audience"] != "anyone",
        "context_question": None if d["audience"] == "anyone" else T("Should these roles really be able to change every row?",
                                                                       "هل يجب فعلًا أن تتمكن هذه الأدوار من تغيير كل الصفوف؟"),
    }


# ---------------------------------------------------------------------------------------------- per-rule profiles
def _profile(f: Finding) -> dict:
    r, loc, ev = f.rule_id, _loc(f), f.evidence
    code = [T(f"Location: {loc}", f"الموقع: {loc}")] + ([T(f"Matched code: {ev}", f"الكود المطابق: {ev}")] if ev else [])

    if f.details.get("kind") == "rls_policy":
        return _policy(f)

    if r == "manaa.supabase.service-role-in-client":
        public_prefix = any(p in ev for p in ("NEXT_PUBLIC_", "VITE_", "REACT_APP_", "PUBLIC_"))
        return {
            "detected": T("Client-side code passes a Supabase service-role key to createClient.",
                          "كود يعمل في المتصفح ويمرّر مفتاح service-role الخاص بـ Supabase إلى createClient."),
            "why": T("The file is in a browser-side folder and the rule matched a service-role key reference" +
                     (" in a variable whose prefix makes build tools embed it in the JavaScript sent to browsers." if public_prefix else "."),
                     "الملف في مجلد يعمل في المتصفح وطابقت القاعدة إشارة إلى مفتاح service-role" +
                     (" في متغير تجعل بادئته أدوات البناء تُضمّنه في JavaScript المرسل إلى المتصفحات." if public_prefix else ".")),
            "evidence": code,
            "impact": T("If this variable holds a real service-role key, every visitor can extract it from the browser bundle. "
                        "The service-role key bypasses Row Level Security, so its holder can read and modify every table.",
                        "إذا كان هذا المتغير يحمل مفتاح service-role حقيقيًا فيستطيع كل زائر استخراجه من حزمة المتصفح. "
                        "ويتجاوز مفتاح service-role أمان مستوى الصفوف، لذا يستطيع حامله قراءة كل الجداول وتعديلها."),
            "remediation": [
                T("Remove the service-role key from all client-side code; the browser client must use the anon key only.",
                  "أزل مفتاح service-role من كود المتصفح بالكامل؛ يجب أن يستخدم عميل المتصفح مفتاح anon فقط."),
                T("Move privileged operations to server-side code (API route, edge function) that reads the key from a server-only variable without a public prefix.",
                  "انقل العمليات ذات الصلاحيات إلى كود الخادم (مسار API أو دالة طرفية) تقرأ المفتاح من متغير خاص بالخادم دون بادئة عامة."),
                T("If this build was ever deployed, rotate the service-role key in the Supabase dashboard. Removing it from code is not enough.",
                  "إذا نُشر هذا الإصدار في أي وقت فدوّر مفتاح service-role من لوحة Supabase، فحذفه من الكود لا يكفي."),
                T("Review RLS policies and database logs for actions taken with the exposed key.",
                  "راجع سياسات RLS وسجلات قاعدة البيانات بحثًا عن عمليات نُفذت بالمفتاح المكشوف."),
            ],
            "verification": [
                T("Rebuild the front-end and search the generated JavaScript for the key name and value; neither may appear.",
                  "أعد بناء الواجهة وابحث في ملفات JavaScript الناتجة عن اسم المفتاح وقيمته؛ يجب ألا يظهر أي منهما."),
                T("Confirm requests made with the old service-role key are rejected after rotation.",
                  "تأكد من رفض الطلبات التي تستخدم مفتاح service-role القديم بعد التدوير."),
            ],
            "limitations": [
                T("MANA'A cannot see the variable's value, whether this build was deployed, or whether the key was rotated.",
                  "لا تستطيع مناعة رؤية قيمة المتغير، ولا معرفة ما إذا نُشر هذا الإصدار أو دُوّر المفتاح."),
            ],
            "context_required": False,
        }

    if r in ("manaa.supabase.rls-disabled", "manaa.supabase.rls-not-enabled"):
        disabled = r.endswith("disabled")
        return {
            "detected": T("A migration explicitly disables Row Level Security on a table." if disabled else
                          "A table is created but Row Level Security is never enabled for it in the project's SQL files.",
                          "ملف ترحيل يعطّل أمان مستوى الصفوف صراحةً على جدول." if disabled else
                          "أُنشئ جدول ولم يُفعَّل له أمان مستوى الصفوف في أي من ملفات SQL في المشروع."),
            "why": T("Supabase exposes tables in the public schema through its API; without RLS, row-level access rules are not applied.",
                     "تعرض Supabase جداول المخطط public عبر واجهتها البرمجية؛ وبدون RLS لا تُطبَّق قواعد الوصول على مستوى الصفوف."),
            "evidence": code,
            "impact": T("Unless table privileges for the anon/authenticated roles were revoked (none were found in the scanned SQL), "
                        "holders of the public anon key can read and change rows in this table through the API.",
                        "ما لم تُسحب صلاحيات الجدول من الدورين anon وauthenticated (ولم يُعثر على ذلك في ملفات SQL المفحوصة)، "
                        "يستطيع حاملو مفتاح anon العام قراءة صفوف هذا الجدول وتغييرها عبر الواجهة البرمجية."),
            "remediation": [
                T("Enable RLS on the table (ALTER TABLE … ENABLE ROW LEVEL SECURITY).", "فعّل RLS على الجدول باستخدام: ALTER TABLE … ENABLE ROW LEVEL SECURITY"),
                T("Add least-privilege policies per command, e.g. SELECT/UPDATE only where auth.uid() matches the row owner.",
                  "أضف سياسات بأقل الصلاحيات لكل أمر، مثل السماح بـ SELECT/UPDATE فقط عندما يطابق auth.uid() مالك الصف."),
                T("If the table is only used by your server, also revoke the anon/authenticated privileges on it.",
                  "إذا كان الجدول يُستخدم من خادمك فقط، فاسحب أيضًا صلاحيات anon/authenticated عليه."),
            ],
            "verification": [
                T("With the anon key, query the table through the API; expect no rows (or only rows your policies allow).",
                  "استعلم عن الجدول عبر الواجهة بمفتاح anon؛ يجب ألا تُعاد صفوف (أو فقط ما تسمح به سياساتك)."),
                T("Rescan: the rule should no longer report the table.", "أعد الفحص: يجب ألا تُبلغ القاعدة عن الجدول بعد ذلك."),
            ],
            "limitations": [T("The live database configuration was not inspected; RLS may have been changed outside these migrations.",
                              "لم تُفحص إعدادات قاعدة البيانات الحية؛ وقد يكون RLS قد تغيّر خارج ملفات الترحيل هذه.")],
            "context_required": False,
        }

    if f.engine == "osv":
        adv = ", ".join(f.advisory_ids[:3]) or "—"
        fixed = ", ".join(f.fixed_versions[:3])
        return {
            "detected": T(f"{f.package} {f.version} matches a published advisory: {f.title}.",
                          f"الحزمة {f.package} بالإصدار {f.version} تطابق تنبيهًا أمنيًا منشورًا: {f.title}."),
            "why": T(f"The exact version resolved in {f.file} falls within the affected range recorded in the OSV database.",
                     f"الإصدار الدقيق المحدد في {f.file} يقع ضمن النطاق المتأثر المسجّل في قاعدة بيانات OSV."),
            "evidence": [T(f"Package: {f.package} {f.version} (from {f.file})", f"الحزمة: {f.package} {f.version} (من {f.file})"),
                         T(f"Advisory: {adv}", f"التنبيه: {adv}")] +
                        ([T(f"Fixed in: {fixed}", f"مُصلح في: {fixed}")] if fixed else []),
            "impact": T("As described in the advisory. MANA'A did not check whether your code calls the affected function, so the "
                        "real exposure may be lower.",
                        "كما هو موصوف في التنبيه. لم تتحقق مناعة مما إذا كان الكود الخاص بك يستدعي الدالة المتأثرة، لذا قد يكون التعرض الفعلي أقل."),
            "remediation": [
                T(f"Upgrade {f.package} to a fixed version" + (f" ({fixed})" if fixed else " listed in the advisory") + " and regenerate the lockfile.",
                  f"حدّث {f.package} إلى إصدار مُصلح" + (f" ({fixed})" if fixed else " مذكور في التنبيه") + " وأعد إنشاء ملف القفل."),
                T("If you cannot upgrade yet, read the advisory to see whether your usage is affected and apply its workaround.",
                  "إذا تعذّر التحديث حاليًا فاقرأ التنبيه لمعرفة ما إذا كان استخدامك متأثرًا وطبّق الحل المؤقت المقترح فيه."),
            ],
            "verification": [
                T("Rescan: OSV should report no advisory for the new version.", "أعد الفحص: يجب ألا يُبلغ OSV عن تنبيه للإصدار الجديد."),
                T("Run your test suite after the upgrade.", "شغّل اختباراتك بعد التحديث."),
            ],
            "limitations": [T("Reachability is not analysed, and advisory data changes over time.",
                              "لا تُحلَّل إمكانية الوصول إلى الدالة المتأثرة، كما أن بيانات التنبيهات تتغير مع الوقت.")],
            "context_required": False,
        }

    if f.category == "exposed-secret" or (f.is_secret and f.engine in ("gitleaks", "detect-secrets")):
        where = "env" if _env_file(f.file) else "client" if _client_side(f.file) else "code"
        kind = f.title
        kind_ar = secret_kind(f)
        entropy = "entropy" in f.rule_id
        return {
            "detected": T(f"A value that looks like a credential ({kind}) is stored in {f.file}.",
                          f"قيمة تشبه بيانات اعتماد ({kind_ar}) مخزّنة في {f.file}."),
            "why": T(("detect-secrets flagged a high-randomness string; this is a statistical signal, not a known provider format."
                      if entropy else f"The secret scanner matched the pattern for {kind}.") +
                     (f" Confirmed by: {', '.join(f.corroborated_by)}." if f.corroborated_by else ""),
                     ("رصد detect-secrets نصًا عالي العشوائية؛ وهذه إشارة إحصائية وليست صيغة معروفة لمزوّد خدمة."
                      if entropy else f"طابق محرك فحص الأسرار نمط {kind_ar}.") +
                     (f" وأكده أيضًا: {', '.join(f.corroborated_by)}." if f.corroborated_by else "")),
            "evidence": [T(f"Location: {loc} (value redacted; MANA'A never shows or sends it)",
                           f"الموقع: {loc} (القيمة محجوبة، ولا تعرضها مناعة ولا ترسلها أبدًا)"),
                         T(f"Line (redacted): {ev}", f"السطر (محجوب): {ev}")],
            "impact": {"env": T("Environment files are often kept out of version control. If this file is committed, shared or "
                                "deployed with the code and the value is real, anyone with access to it can use the credential.",
                                "غالبًا ما تُستبعد ملفات البيئة من نظام إدارة الإصدارات. إذا رُفع هذا الملف أو شورك أو نُشر مع الكود "
                                "وكانت القيمة حقيقية، فيستطيع أي شخص يصل إليه استخدام بيانات الاعتماد."),
                       "client": T("This file is browser-side code; if the value is real, every visitor can read it from the "
                                   "JavaScript bundle and use it.",
                                   "هذا الملف يعمل في المتصفح؛ إذا كانت القيمة حقيقية فيستطيع كل زائر قراءتها من حزمة JavaScript واستخدامها."),
                       "code": T("If the value is real, anyone who can read the source code or its history can use the credential "
                                 "with the service it belongs to.",
                                 "إذا كانت القيمة حقيقية فيستطيع أي شخص يقرأ الكود المصدري أو سجل تغييراته استخدام بيانات الاعتماد "
                                 "مع الخدمة التي تخصها.")}[where],
            "remediation": [
                T("If the value is real, revoke or rotate it at the provider first.", "إذا كانت القيمة حقيقية فألغها أو دوّرها لدى المزوّد أولًا."),
                T("Load it from server-side environment configuration or a secret manager instead of storing it in files.",
                  "حمّلها من إعدادات البيئة على الخادم أو من مدير أسرار بدلًا من تخزينها في الملفات."),
                T("Remove it from version history (e.g. git filter-repo) if it was ever committed.",
                  "احذفها من سجل الإصدارات (مثل git filter-repo) إذا رُفعت في أي وقت."),
            ] + ([T("Add .env to .gitignore and commit only a .env.example with placeholders.",
                    "أضف .env إلى ‎.gitignore وارفع فقط ملف ‎.env.example بقيم افتراضية.")] if where == "env" else []),
            "verification": [
                T("Rescan: the secret scanners should no longer report this location.", "أعد الفحص: يجب ألا تُبلغ محركات فحص الأسرار عن هذا الموقع."),
                T("Confirm the old credential no longer works at the provider.", "تأكد أن بيانات الاعتماد القديمة لم تعد تعمل لدى المزوّد."),
            ],
            "limitations": [T("Scanners cannot tell whether the value is real or a placeholder, or whether it was rotated.",
                              "لا تستطيع محركات الفحص معرفة ما إذا كانت القيمة حقيقية أم افتراضية، ولا ما إذا دُوّرت.")],
            "context_required": entropy,
            "context_question": T("Is this a real credential or a test/placeholder value?", "هل هذه بيانات اعتماد حقيقية أم قيمة تجريبية/افتراضية؟") if entropy else None,
        }

    # Code rules: one profile per rule with evidence-specific wording.
    P = {
        "manaa.sql-injection.string-built-query": dict(
            detected=T("An SQL query string is built by joining text with variables and then executed.",
                       "يُبنى نص استعلام SQL بدمج نصوص مع متغيرات ثم يُنفَّذ."),
            why=T("The rule matched string concatenation or template interpolation flowing into a raw query call.",
                  "طابقت القاعدة دمج نصوص أو استيفاء قالب يصل إلى استدعاء استعلام خام."),
            impact=T("If any interpolated value comes from a request, an attacker can change the query's meaning, for example "
                     "reading rows the endpoint should not return. Whether the value is user-controlled was not traced.",
                     "إذا جاءت أي قيمة مدمجة من الطلب فيستطيع المهاجم تغيير معنى الاستعلام، مثل قراءة صفوف لا يُفترض أن تعيدها "
                     "نقطة النهاية. ولم يُتتبَّع ما إذا كانت القيمة يتحكم بها المستخدم."),
            remediation=[T("Use a parameterised query: put placeholders ($1, ?) in the SQL and pass the values separately.",
                           "استخدم استعلامًا بمعاملات: ضع عناصر نائبة ($1 أو ?) في SQL ومرّر القيم بشكل منفصل."),
                         T("Validate the input's type and length before it reaches the database.", "تحقق من نوع المدخلات وطولها قبل وصولها إلى قاعدة البيانات.")],
            verification=[T("Call the endpoint with a value containing a quote (') and confirm it is treated as plain data.",
                            "استدعِ نقطة النهاية بقيمة تحتوي على علامة اقتباس (') وتأكد أنها تُعامل كبيانات عادية."),
                          T("Rescan: the rule should no longer report this line.", "أعد الفحص: يجب ألا تُبلغ القاعدة عن هذا السطر.")],
            limitations=[T("Data flow is analysed within this file only.", "يُحلَّل تدفق البيانات داخل هذا الملف فقط.")]),
        "manaa.command-injection.child-process-exec": dict(
            detected=T("A shell command is built from a non-constant value and run with child_process.", "يُبنى أمر shell من قيمة غير ثابتة ويُشغَّل عبر child_process."),
            why=T("exec-style APIs start a shell, so characters such as ; | $() in the value can start other commands.",
                  "تشغّل واجهات exec الأوامر عبر shell، لذا يمكن لرموز مثل ; و | و $() في القيمة تشغيل أوامر أخرى."),
            impact=T("If the value is influenced by a user (for example an uploaded file name), they may run commands on the server "
                     "with the application's permissions.",
                     "إذا كان المستخدم يؤثر في القيمة (مثل اسم ملف مرفوع) فقد يشغّل أوامر على الخادم بصلاحيات التطبيق."),
            remediation=[T("Use execFile/spawn with an argument array and no shell.", "استخدم execFile أو spawn مع مصفوفة معاملات ودون shell."),
                         T("Validate the value against an allowlist (e.g. a safe file-name pattern).", "تحقق من القيمة مقابل قائمة مسموح بها (مثل نمط آمن لأسماء الملفات).")],
            verification=[T("Test with a value containing ; or | and confirm no extra command runs.", "اختبر بقيمة تحتوي على ; أو | وتأكد من عدم تشغيل أي أمر إضافي."),
                          T("Rescan: the rule should no longer report this line.", "أعد الفحص: يجب ألا تُبلغ القاعدة عن هذا السطر.")],
            limitations=[T("Whether the value is user-controlled was not traced across files.", "لم يُتتبَّع عبر الملفات ما إذا كانت القيمة يتحكم بها المستخدم.")]),
        "manaa.xss.react-dangerously-set-inner-html": dict(
            detected=T("A React component renders a non-constant value as raw HTML with dangerouslySetInnerHTML.",
                       "مكوّن React يعرض قيمة غير ثابتة كـ HTML خام عبر dangerouslySetInnerHTML."),
            why=T("dangerouslySetInnerHTML bypasses React's automatic escaping.", "تتجاوز dangerouslySetInnerHTML الترميز التلقائي في React."),
            impact=T("If the value contains user-written content (such as a review body), a script in it can run in other visitors' "
                     "browsers and act as them.",
                     "إذا احتوت القيمة على محتوى يكتبه المستخدمون (مثل نص مراجعة) فقد يعمل سكربت داخلها في متصفحات الزوار الآخرين ويتصرف باسمهم."),
            remediation=[T("Render the value as text ({value}) instead of HTML.", "اعرض القيمة كنص ({value}) بدلًا من HTML."),
                         T("If formatted HTML is required, sanitise it with a vetted library such as DOMPurify before rendering.",
                           "إذا كان HTML المنسق ضروريًا فنقّه بمكتبة موثوقة مثل DOMPurify قبل العرض.")],
            verification=[T("Render content containing <img src=x onerror=alert(1)> and confirm no script runs.",
                            "اعرض محتوى يحتوي على <img src=x onerror=alert(1)> وتأكد من عدم تشغيل أي سكربت."),
                          T("Rescan: the rule should no longer report this line.", "أعد الفحص: يجب ألا تُبلغ القاعدة عن هذا السطر.")],
            limitations=[T("Sanitisation performed elsewhere is not visible to the rule.", "التنقية التي تتم في مكان آخر غير مرئية للقاعدة.")]),
        "manaa.xss.dom-inner-html-assignment": dict(
            detected=T("A non-constant value is assigned to innerHTML.", "تُسند قيمة غير ثابتة إلى innerHTML."),
            why=T("innerHTML parses the value as HTML, including any script-carrying markup.", "تحلل innerHTML القيمة كـ HTML، بما في ذلك أي وسوم تحمل سكربتات."),
            impact=T("If the value can contain user-supplied text, a script in it can run in the visitor's browser.",
                     "إذا أمكن أن تحتوي القيمة على نص يقدمه المستخدم فقد يعمل سكربت داخلها في متصفح الزائر."),
            remediation=[T("Use textContent for plain text (MANA'A offers a reviewed template for this).", "استخدم textContent للنص العادي (توفر مناعة قالبًا مُراجعًا لذلك)."),
                         T("If HTML is required, sanitise it with DOMPurify first.", "إذا كان HTML ضروريًا فنقّه أولًا بمكتبة DOMPurify.")],
            verification=[T("Pass a value containing HTML tags and confirm it appears as literal text.", "مرّر قيمة تحتوي على وسوم HTML وتأكد أنها تظهر كنص حرفي."),
                          T("Rescan: the rule should no longer report this line.", "أعد الفحص: يجب ألا تُبلغ القاعدة عن هذا السطر.")],
            limitations=[T("The rule cannot tell whether the value was sanitised earlier.", "لا تستطيع القاعدة معرفة ما إذا نُقّيت القيمة مسبقًا.")]),
        "manaa.code-injection.eval-dynamic": dict(
            detected=T("A non-constant string is evaluated as code (eval / new Function / string timer).", "يُنفَّذ نص غير ثابت ككود (eval أو new Function أو مؤقت نصي)."),
            why=T("These APIs compile and run arbitrary text at runtime.", "تقوم هذه الواجهات بترجمة نص عشوائي وتشغيله وقت التنفيذ."),
            impact=T("If the text can be influenced by a user, they can run their own code in this context.", "إذا أمكن للمستخدم التأثير في النص فيستطيع تشغيل الكود الخاص به في هذا السياق."),
            remediation=[T("Remove eval; use JSON.parse for data or a lookup table of allowed operations.", "أزل eval؛ استخدم JSON.parse للبيانات أو جدولًا للعمليات المسموح بها.")],
            verification=[T("Rescan: the rule should no longer report this line.", "أعد الفحص: يجب ألا تُبلغ القاعدة عن هذا السطر.")],
            limitations=[T("Constant strings are excluded, but other safe uses may still be reported.", "تُستثنى النصوص الثابتة، لكن قد يُبلَّغ عن استخدامات آمنة أخرى.")]),
        "manaa.secrets.hardcoded-jwt-secret": dict(
            detected=T("A JWT is signed or verified with a key written directly in the code.", "يُوقَّع رمز JWT أو يُتحقق منه بمفتاح مكتوب مباشرة في الكود."),
            why=T("The rule matched a string literal used as the secret argument of jwt.sign/jwt.verify.", "طابقت القاعدة نصًا ثابتًا مستخدمًا كمعامل المفتاح في jwt.sign أو jwt.verify."),
            impact=T("Anyone who can read the source can create valid tokens for any user ID and be accepted as that user.",
                     "يستطيع أي شخص يقرأ الكود إنشاء رموز صالحة لأي معرّف مستخدم وقبوله بصفته ذلك المستخدم."),
            remediation=[T("Read the key from a server-side environment variable (process.env.JWT_SECRET). MANA'A offers a reviewed template.",
                           "اقرأ المفتاح من متغير بيئة على الخادم، مثل process.env.JWT_SECRET. وتوفر مناعة قالبًا مُراجعًا لذلك."),
                         T("Generate a new random key; the exposed one must be treated as public, and existing sessions should be invalidated.",
                           "أنشئ مفتاحًا عشوائيًا جديدًا؛ إذ يجب اعتبار المفتاح المكشوف عامًا، وإبطال الجلسات الحالية.")],
            verification=[T("Confirm the server refuses to start without JWT_SECRET and that tokens signed with the old key are rejected.",
                            "تأكد أن الخادم يرفض البدء دون JWT_SECRET وأن الرموز الموقعة بالمفتاح القديم تُرفض."),
                          T("Rescan: the rule should no longer report this line.", "أعد الفحص: يجب ألا تُبلغ القاعدة عن هذا السطر.")],
            limitations=[T("Key rotation and session invalidation cannot be verified by a scanner.", "لا يستطيع محرك الفحص التحقق من تدوير المفتاح وإبطال الجلسات.")]),
        "manaa.crypto.weak-hash-algorithm": dict(
            detected=T("Data is hashed with MD5 or SHA-1.", "تُجزَّأ البيانات باستخدام MD5 أو SHA-1."),
            why=T("Both algorithms have practical collision attacks and are fast to brute-force.", "لكلتا الخوارزميتين هجمات تصادم عملية ويسهل كسرهما بالقوة."),
            impact=T("Depends on what is hashed: for integrity checks, collisions can be forged; for passwords, hashes can be cracked "
                     "quickly. The code does not show which use applies.",
                     "يعتمد على ما يُجزَّأ: في فحوص السلامة يمكن تزوير التصادمات، وفي كلمات المرور يمكن كسر المجزّأ بسرعة. "
                     "ولا يُظهر الكود أي استخدام ينطبق."),
            remediation=[T("For integrity or identifiers, use SHA-256 (MANA'A offers a reviewed template).", "للسلامة أو المعرّفات استخدم SHA-256 (توفر مناعة قالبًا مُراجعًا)."),
                         T("For passwords, use bcrypt, scrypt or Argon2 instead. SHA-256 is not a password hash.", "لكلمات المرور استخدم bcrypt أو scrypt أو Argon2، لأن SHA-256 ليست خوارزمية لتجزئة كلمات المرور.")],
            verification=[T("Run the module and confirm it produces a 64-character SHA-256 digest (the demo has a reviewed test for this).",
                            "شغّل الوحدة وتأكد أنها تنتج بصمة SHA-256 من 64 حرفًا (للعرض التجريبي اختبار مُراجع لذلك)."),
                          T("If stored hashes exist, plan their migration.", "إذا وُجدت بصمات مخزّنة فخطط لترحيلها.")],
            limitations=[T("Non-security uses such as cache keys are also reported.", "يُبلَّغ أيضًا عن الاستخدامات غير الأمنية مثل مفاتيح التخزين المؤقت.")]),
        "manaa.cors.wildcard-origin": dict(
            detected=T("The CORS configuration allows any origin (*).", "تسمح إعدادات CORS لأي مصدر (*)."),
            why=T("The rule matched origin: '*' (or Access-Control-Allow-Origin: *).", "طابقت القاعدة origin: '*' (أو Access-Control-Allow-Origin: *)."),
            impact=T("Any website can read this API's responses from a visitor's browser. Browsers do not send cookies with a wildcard "
                     "origin, so the main risk is to data that does not require login or relies on network location.",
                     "يستطيع أي موقع قراءة ردود هذه الواجهة من متصفح الزائر. لا ترسل المتصفحات ملفات تعريف الارتباط مع المصدر العام (*)، "
                     "لذا يتعلق الخطر الأساسي بالبيانات التي لا تتطلب تسجيل الدخول أو تعتمد على موقع الشبكة."),
            remediation=[T("Restrict origins to an explicit allowlist read from configuration (MANA'A offers a reviewed template).",
                           "اقصر المصادر على قائمة صريحة تُقرأ من الإعدادات (توفر مناعة قالبًا مُراجعًا).")],
            verification=[T("Send a request with Origin: https://example.org and confirm the response does not allow it.",
                            "أرسل طلبًا مع Origin: https://example.org وتأكد أن الرد لا يسمح به.")],
            limitations=[T("A fully public, unauthenticated API may legitimately allow '*'.", "قد تسمح واجهة عامة بالكامل ولا تتطلب مصادقة بـ '*' بشكل مشروع.")],
            context_required=True,
            context_question=T("Is this API meant to be callable from any website?", "هل يُقصد أن تكون هذه الواجهة قابلة للاستدعاء من أي موقع؟")),
        "manaa.path-traversal.fs-request-input": dict(
            detected=T("A file path is built from request data and passed to a file-system call.", "يُبنى مسار ملف من بيانات الطلب ويُمرَّر إلى استدعاء نظام الملفات."),
            why=T("No normalisation or base-directory check was found between the request value and the file call.",
                  "لم يُعثر على تطبيع أو تحقق من المجلد الأساسي بين قيمة الطلب واستدعاء الملف."),
            impact=T("A crafted value such as ../../ could make the server read files outside the intended folder.",
                     "قد تجعل قيمة مصممة مثل ../../ الخادم يقرأ ملفات خارج المجلد المقصود."),
            remediation=[T("Resolve the path and verify it stays inside the intended base directory, or map IDs to files on the server.",
                           "حوّل المسار إلى مسار مطلق وتحقق من أنه داخل المجلد المقصود، أو اربط المعرّفات بالملفات على الخادم.")],
            verification=[T("Request a name containing ../ and confirm it is refused.", "اطلب اسمًا يحتوي على ../ وتأكد من رفضه.")],
            limitations=[T("Validation in other functions is not visible to the rule.", "التحقق في دوال أخرى غير مرئي للقاعدة.")]),
        "manaa.open-redirect.request-input": dict(
            detected=T("The redirect target is taken from request data.", "تُؤخذ وجهة إعادة التوجيه من بيانات الطلب."),
            why=T("res.redirect receives a request value without an allowlist check.", "تستقبل res.redirect قيمة من الطلب دون تحقق من قائمة مسموح بها."),
            impact=T("Links on your domain can send users to any external site, which makes phishing links look trustworthy.",
                     "يمكن لروابط على نطاقك إرسال المستخدمين إلى أي موقع خارجي، مما يجعل روابط التصيد تبدو موثوقة."),
            remediation=[T("Redirect only to relative paths or to an allowlist of known destinations.", "أعد التوجيه فقط إلى مسارات نسبية أو إلى قائمة وجهات معروفة.")],
            verification=[T("Request ?next=https://example.org and confirm you stay on your site.", "اطلب ‎?next=https://example.org وتأكد من بقائك في موقعك.")],
            limitations=[T("Validation done elsewhere is not detected.", "لا يُكتشف التحقق الذي يتم في مكان آخر.")]),
        "manaa.auth.jwt-decode-without-verify": dict(
            detected=T("A JWT is decoded without verifying its signature.", "يُفك ترميز JWT دون التحقق من توقيعه."),
            why=T("jwt.decode() reads the claims but does not check the signature.", "تقرأ jwt.decode() المطالبات لكنها لا تتحقق من التوقيع."),
            impact=T("If the decoded claims are used for access decisions, anyone can forge them. If they are only displayed, this is harmless.",
                     "إذا استُخدمت المطالبات المفكوكة في قرارات الوصول فيمكن لأي شخص تزويرها. أما إذا عُرضت فقط فلا ضرر."),
            remediation=[T("Use jwt.verify() with a server-side key and an explicit algorithms list.", "استخدم jwt.verify() مع مفتاح على الخادم وقائمة خوارزميات محددة.")],
            verification=[T("Send a token with a modified payload and confirm it is rejected.", "أرسل رمزًا بحمولة معدّلة وتأكد من رفضه.")],
            limitations=[T("Low-confidence rule: whether the claims drive authorisation was not traced.", "قاعدة منخفضة الثقة: لم يُتتبَّع ما إذا كانت المطالبات تحدد الصلاحيات.")],
            context_required=True,
            context_question=T("Are the decoded claims used to decide what the user may do?", "هل تُستخدم المطالبات المفكوكة لتحديد ما يُسمح للمستخدم بفعله؟")),
    }
    p = P.get(r)
    if p is None:  # unknown rule: fall back to the curated category entry, clearly generic
        kb = entry(f.category)
        p = dict(detected=T(f.message or f.title, f.message or f.title), why=T(f"Rule {f.rule_id} matched.", f"طابقت القاعدة {f.rule_id}."),
                 impact=kb["impact"], remediation=[kb["fix"]], verification=[T("Rescan after the change.", "أعد الفحص بعد التغيير.")],
                 limitations=[kb["limits"]])
    return {"evidence": code, "context_required": False, "context_question": None, **p}


def secret_kind(f: Finding) -> str:
    """Short, stable identifier of the secret type (e.g. generic-api-key) — scanner descriptions can be long English prose."""
    kinds = [f.rule_id.split(".", 1)[-1]]
    return kinds[0] if len(f.title) > 40 else f.title


def arabic_title(f: Finding) -> str | None:
    """Arabic title for any finding. External scanner names (secret types, advisory text) stay as recognised technical
    names inside an Arabic sentence rather than being machine-translated."""
    if f.title_ar:
        return f.title_ar
    if f.engine in ("semgrep", "manaa-sql"):
        return title_for(f.rule_id, f.title, "ar")
    if f.engine == "osv":
        return f"ثغرة منشورة في الحزمة {f.package} {f.version}"
    if f.category == "exposed-secret":
        return f"قيمة تشبه بيانات اعتماد مكشوفة ({secret_kind(f)})"
    return None


def display_title(f: Finding, lang: str) -> str:
    if lang == "ar":
        return arabic_title(f) or f.title
    if f.title_ar:
        return f.title
    return title_for(f.rule_id, f.title, lang) if f.engine in ("semgrep", "manaa-sql") else f.title


def explain(f: Finding, lang: str, audience: str = "simple", status_text: str = "") -> dict:
    p = _profile(f)
    pick = lambda x: x[lang] if isinstance(x, dict) else x  # noqa: E731
    kb = entry(f.category)
    title = display_title(f, lang)
    remediation = [pick(x) for x in p["remediation"]]
    lead = pick(p["detected"]) if audience == "simple" else f"{pick(p['detected'])} {pick(p['why'])}"
    return {
        "finding_id": f.id, "title": title,
        "detected": pick(p["detected"]), "why": pick(p["why"]), "evidence": [pick(x) for x in p["evidence"]],
        "impact": pick(p["impact"]), "remediation": remediation, "verification": [pick(x) for x in p["verification"]],
        "limitations_list": [pick(x) for x in p["limitations"]],
        "context_required": bool(p.get("context_required")),
        "context_question": pick(p["context_question"]) if p.get("context_question") else None,
        # legacy single-string fields (assistant, older clients)
        "summary": lead, "fix": " ".join(remediation), "limitations": " ".join(pick(x) for x in p["limitations"]),
        "cwe": f.cwe or kb["cwe"], "cwe_name": kb["cwe_name"], "cwe_url": cwe_link(f.cwe or kb["cwe"]),
        "owasp": f.owasp or kb["owasp"], "evidence_status": status_text,
        "secret_notice": ({"en": "If this is a real credential, revoke or rotate it at the provider. Removing it from code is not enough.",
                           "ar": "إذا كانت هذه بيانات اعتماد حقيقية فألغها أو دوّرها لدى المزوّد، فحذفها من الكود لا يكفي."}[lang]
                          if f.is_secret else None),
    }
