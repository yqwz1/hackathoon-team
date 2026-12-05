import { PageHead } from "../components/ui";
import { useI18n } from "../lib/i18n";

const C = {
  en: [
    ["A hybrid engine", "MANA'A combines deterministic engines with a pretrained language model. Detection is deterministic: Semgrep Community Edition with a pinned, tested MANA'A ruleset; Gitleaks for secrets (detect-secrets when Gitleaks is not installed); and the OSV vulnerability database for exact dependency versions from lockfiles. The language model only explains, prioritises and proposes changes for findings that the engines already produced. No custom model is trained."],
    ["Evidence levels", "Tool-reported: a high-confidence rule matched. Potential weakness: a pattern that needs human review. Confirmed: two independent engines agree on the same line. Not assessed: something could not be checked. Fixed and rechecked: a change was applied and the original rule no longer reports it. None of these means an exploit was demonstrated."],
    ["Verification levels", "Suggested → Applied to working copy → No longer detected by the original rule → Verified by a specific defensive test. Defensive tests exist only for the controlled demo, because MANA'A never executes uploaded code. If a test fails, the status says so."],
    ["Why no single security score", "A score suggests assurance that static analysis cannot provide. MANA'A shows counts, evidence and coverage, and says what it did not assess."],
    ["Known limitations", "Static rules do not follow data across files and cannot tell whether a value is actually attacker-controlled. Secret scanners cannot tell real credentials from placeholders. OSV results depend on the database being reachable and on exact lockfile versions; reachability of vulnerable functions is not analysed. Language models can be wrong: their output is schema-validated and rejected if it mentions findings that do not exist, but explanations should still be reviewed. Supported scope: JavaScript, TypeScript, React, Node.js, Next.js sources and Supabase SQL migrations."],
    ["Knowledge sources", "MITRE CWE, OWASP Top 10 (2021) and the OSV.dev advisory database. The evaluation benchmark and its exact numbers are in docs/BENCHMARK_RESULTS.md in the repository."],
  ],
  ar: [
    ["محرك هجين", "تجمع مناعة بين محركات حتمية ونموذج لغوي مُدرَّب مسبقًا. الكشف حتمي: ‏Semgrep بنسخته المجتمعية مع مجموعة قواعد مناعة المثبتة والمختبرة؛ و Gitleaks للأسرار (أو detect-secrets عند عدم توفره)؛ وقاعدة OSV للإصدارات الدقيقة من ملفات القفل. النموذج اللغوي يشرح ويرتب ويقترح تعديلات لنتائج أنتجتها المحركات فقط. لا يتم تدريب نموذج مخصص."],
    ["مستويات الدليل", "أبلغت عنها أداة: تطابقت قاعدة عالية الثقة. ضعف محتمل: نمط يحتاج مراجعة بشرية. مؤكدة: اتفق محركان مستقلان على السطر نفسه. لم تُقيَّم: تعذّر الفحص. أُصلحت وأُعيد فحصها: طُبّق تعديل ولم تعد القاعدة الأصلية ترصدها. لا يعني أي منها أن الاستغلال قد ثبت."],
    ["مستويات التحقق", "مقترح ← طُبّق على نسخة العمل ← لم تعد القاعدة الأصلية ترصده ← مُتحقق باختبار دفاعي محدد. الاختبارات الدفاعية موجودة للعرض المُتحكَّم به فقط، لأن مناعة لا تنفذ الشيفرة المرفوعة أبدًا. إذا فشل الاختبار تُظهر الحالة ذلك."],
    ["لماذا لا توجد درجة أمان واحدة", "الدرجة توحي بضمان لا يستطيع التحليل الساكن تقديمه. تعرض مناعة الأعداد والأدلة والتغطية، وتذكر ما لم تقيّمه."],
    ["قيود معروفة", "القواعد الساكنة لا تتتبع البيانات عبر الملفات ولا تعرف إن كانت القيمة يتحكم بها مهاجم فعلًا. ماسحات الأسرار لا تميز الاعتماد الحقيقي من القيمة الافتراضية. نتائج OSV تعتمد على إمكانية الوصول للقاعدة ودقة الإصدارات؛ ولا يُحلل استخدام الدوال المتأثرة. النماذج اللغوية قد تخطئ: مخرجاتها تُتحقق وفق مخطط وتُرفض إذا ذكرت نتائج غير موجودة، لكن يجب مراجعة الشروح. النطاق: JavaScript و TypeScript و React و Node.js و Next.js وملفات ترحيل SQL في Supabase."],
    ["مصادر المعرفة", "‏MITRE CWE و OWASP Top 10 (2021) وقاعدة تنبيهات OSV.dev. معيار التقييم وأرقامه الدقيقة في docs/BENCHMARK_RESULTS.md في المستودع."],
  ],
};

export default function Methodology() {
  const { t, lang } = useI18n();
  return (
    <div className="max-w-3xl">
      <PageHead title={t("meth.h")} />
      <div className="flex flex-col gap-8">{C[lang].map(([h, p]) => (<section key={h}><h2 className="h-sec">{h}</h2><p className="mt-2 leading-7 text-muted">{p}</p></section>))}</div>
    </div>
  );
}
