"""Arabic renderings of the fixed messages the backend produces (scanner status, coverage notes, fix results).
Sentence-level regex templates; anything unrecognised is returned unchanged rather than machine-translated."""
from __future__ import annotations

import re

_T: list[tuple[str, str]] = [
    (r"Semgrep is not installed on this server\.", "‏Semgrep غير مثبت على هذا الخادم."),
    (r"Semgrep exceeded the (\d+)s scan limit\.", r"تجاوز Semgrep حد الفحص البالغ \1 ثانية."),
    (r"Semgrep returned unreadable output\.", "أعاد Semgrep مخرجات غير قابلة للقراءة."),
    (r"Semgrep exited with code (-?\d+)\.", r"انتهى Semgrep برمز \1."),
    (r"(\d+) file\(s\) could not be fully parsed\.", r"تعذّر تحليل \1 ملف بالكامل."),
    (r"Gitleaks binary not installed on this host; using detect-secrets fallback engine\.",
     "‏Gitleaks غير مثبت على هذا الخادم؛ يُستخدم محرك detect-secrets البديل."),
    (r"Gitleaks (\w+) \((.*)\); detect-secrets fallback used\.", r"‏Gitleaks: \1 (\2)؛ استُخدم detect-secrets بديلًا."),
    (r"No secret scanner \(Gitleaks or detect-secrets\) is installed\.", "لا يوجد محرك فحص أسرار مثبت (Gitleaks أو detect-secrets)."),
    (r"(\S+) exceeded the (\d+)s limit\.", r"تجاوز \1 الحد البالغ \2 ثانية."),
    (r"No supported lockfile with resolved versions was found\.", "لم يُعثر على ملف قفل مدعوم بإصدارات محددة."),
    (r"No package\.json found\.", "لم يُعثر على package.json."),
    (r"OSV lookups are disabled by configuration \(OSV_ENABLED=false\)\.", "استعلامات OSV معطلة في الإعدادات (OSV_ENABLED=false)."),
    (r"The OSV vulnerability database could not be reached \((\w+)\)\. Dependency risk was NOT assessed\.",
     r"تعذّر الوصول إلى قاعدة ثغرات OSV (\1). لم تُقيَّم مخاطر المكتبات."),
    (r"No \.sql files found\.", "لا توجد ملفات ‎.sql‎."),
    (r"(\S+): no lockfile, so (\d+) declared dependencies have no exact resolved versions and were not assessed\.",
     r"\1: لا يوجد ملف قفل، لذا لم تُقيَّم \2 مكتبة معلنة لعدم وجود إصدارات دقيقة."),
    (r"pnpm-lock\.yaml found but pnpm lockfiles are not supported yet; not assessed\.", "وُجد pnpm-lock.yaml لكنه غير مدعوم بعد؛ لم يُقيَّم."),
    (r"Could not parse the lockfile next to (\S+)\.", r"تعذّر تحليل ملف القفل بجوار \1."),
    (r"(\d+) file\(s\) are in formats MANA'A does not analyse \(not assessed\)\.", r"\1 ملف بصيغ لا تحللها مناعة (لم تُقيَّم)."),
    (r"(\d+) file\(s\) have no code rules \(documentation or other text\); they were checked by the secret scanners only\.",
     r"\1 ملف بلا قواعد للكود (توثيق أو نصوص أخرى)؛ وقد فحصتها محركات فحص الأسرار فقط."),
    (r"(\d+) file\(s\) were skipped because of size limits or parse errors\.", r"تم تخطي \1 ملف بسبب حدود الحجم أو أخطاء التحليل."),
    (r"Static analysis did not complete; code weaknesses were NOT assessed\.", "لم يكتمل التحليل الثابت؛ لم تُقيَّم نقاط ضعف الكود."),
    (r"Secret detection did not complete; exposed credentials were NOT assessed\.", "لم يكتمل كشف الأسرار؛ لم تُقيَّم الاعتمادات المكشوفة."),
    (r"The original rule still reports this issue after the change\.", "ما زالت القاعدة الأصلية ترصد هذه المشكلة بعد التعديل."),
    (r"The original rule no longer reports this issue in the working copy\.", "لم تعد القاعدة الأصلية ترصد هذه المشكلة في نسخة العمل."),
    (r"A specific defensive functional test passed\.", "نجح اختبار وظيفي دفاعي محدد."),
    (r"However, the defensive functional test failed\.", "لكن الاختبار الوظيفي الدفاعي فشل."),
    (r"Note: (\d+) new finding\(s\) appeared in this file after the change. Review required\.",
     r"ملاحظة: ظهرت \1 نتيجة جديدة في هذا الملف بعد التعديل، وتلزم مراجعتها."),
    (r"Rescan could not complete \((\w+)\); the fix is applied but unverified\.", r"تعذّر إكمال إعادة الفحص (\1)؛ طُبّق الإصلاح لكنه غير مُتحقق منه."),
    (r"Dependency findings are excluded from this comparison because MANA'A does not modify lockfiles\.",
     "تُستثنى نتائج المكتبات من هذه المقارنة لأن مناعة لا تعدّل ملفات القفل."),
    (r"The original rule no longer reports this finding in the working copy\.", "لم تعد القاعدة الأصلية ترصد هذه النتيجة في نسخة العمل."),
    (r"Upgrade (\S+) from (\S+) to a fixed version(?: \((.*)\))? and regenerate the lockfile\. MANA'A does not run package installs\.",
     r"حدّث \1 من \2 إلى إصدار مُصلح \3 وأعد إنشاء ملف القفل. لا تشغّل مناعة أوامر تثبيت الحزم."),
    (r"Static classification of file paths and import statements; no code was executed\.", "تصنيف بالتحليل الثابت لمسارات الملفات وعبارات الاستيراد؛ لم يُشغَّل أي كود."),
]
_C = [(re.compile(r"^\s*" + p + r"\s*"), a) for p, a in _T]


def ar(text: str | None) -> str | None:
    if not text:
        return text
    out, rest = [], text
    while rest:
        for rx, rep in _C:
            m = rx.match(rest)
            if m:
                out.append(m.expand(rep).replace("  ", " ").strip())
                rest = rest[m.end():]
                break
        else:
            out.append(rest.strip())
            break
    return " ".join(out)
