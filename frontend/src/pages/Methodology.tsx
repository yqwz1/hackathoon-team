import { Download, FileText } from "lucide-react";
import { Fragment } from "react";
import { Loading, PageHead } from "../components/ui";
import { useAsync } from "../components/useAsync";
import { get } from "../lib/api";
import { useI18n } from "../lib/i18n";

interface Run {
  id: string; dataset: "original" | "heldout"; label: { en: string; ar: string }; note: { en: string; ar: string }; evaluated_at: string;
  ruleset: string; semgrep: string; fixture_files: number; labelled_positives: number; tp: number; fp: number; fn: number;
  precision: number | null; recall: number | null; f1: number | null;
  false_positives: { file: string; line: number; rule: string }[]; false_negatives: { file: string; line: number; rule: string }[];
  secrets: { tp: number; fp: number; fn: number; recall: number | null } | null;
  remediation: { attempted: number; not_detected_after_fix: number; still_detected: number; introduced_new_findings: number };
}
interface Evidence { protocol: { en: string; ar: string }; limitations: { en: string[]; ar: string[] }; headline: string; runs: Run[] }

function Evaluation() {
  const { t, lang } = useI18n();
  const { data, error, loading } = useAsync(() => get<Evidence>("/api/evaluation"), []);
  if (loading && !data) return <Loading />;
  if (error || !data) return <p className="text-muted">{t("ev.unavailable")}</p>;
  const head = data.runs.find((r) => r.id === data.headline)!;
  const pct = (x: number | null) => x === null ? "—" : `${x.toFixed(1)}%`;
  const date = (s: string) => new Date(s).toLocaleDateString(lang === "ar" ? "ar-SA" : "en-GB", { dateStyle: "medium" });
  const orig = data.runs.find((r) => r.id === "original-2026.12.0");
  return (
    <section aria-labelledby="ev-h" className="flex flex-col gap-6" data-testid="evaluation">
      <div><h2 id="ev-h" className="h-sec">{t("ev.h")}</h2><p className="mt-2 leading-7 text-muted">{t("ev.lead")}</p></div>
      <div className="panel-accent p-6">
        <h3 className="font-semibold">{t("ev.headline")}</h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-3" aria-hidden>
          {([["ev.precision", head.precision, "#8B5CF6"], ["ev.recall", head.recall, "#A78BFA"], ["ev.f1", head.f1, "#22D3EE"]] as const).map(([k, v, c]) => (
            <div key={k}>
              <div className="flex items-baseline justify-between text-sm"><span className="text-muted">{t(k)}</span><span className="font-mono text-lg tabular-nums" style={{ color: c }}>{pct(v)}</span></div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-navy"><div className="h-full rounded-full" style={{ width: `${v ?? 0}%`, background: c }} /></div>
            </div>))}
        </div>
        <dl className="mt-3 grid grid-cols-3 gap-4 sm:grid-cols-6">
          {([["ev.precision", pct(head.precision)], ["ev.recall", pct(head.recall)], ["ev.f1", pct(head.f1)],
            ["ev.tp", `${head.tp}/${head.labelled_positives}`], ["ev.fp", head.fp], ["ev.fn", head.fn]] as const).map(([k, v]) => (
            <div key={k}><dt className="meta">{t(k)}</dt><dd className="text-xl font-semibold tabular-nums" data-testid={`ev-${k.split(".")[1]}`}>{v}</dd></div>))}
        </dl>
        <p className="mt-3 text-sm text-muted">{head.note[lang]} {t("ev.files")}: {head.fixture_files} · {t("ev.ruleset")}: <span dir="ltr">{head.ruleset}</span> · Semgrep <span dir="ltr">{head.semgrep}</span> · {t("ev.date")}: {date(head.evaluated_at)}</p>
      </div>
      <div className="panel overflow-x-auto">
        <table className="w-full min-w-[860px] text-sm">
          <caption className="sr-only">{t("ev.h")}</caption>
          <thead className="bg-[#0D1324] text-muted"><tr>
            {(["ev.run", "ev.ruleset", "ev.files", "ev.positives", "ev.tp", "ev.fp", "ev.fn", "ev.precision", "ev.recall", "ev.f1", "ev.date"] as const).map((k) =>
              <th key={k} scope="col" className="px-3 py-2 text-start font-medium">{t(k)}</th>)}
          </tr></thead>
          <tbody>{data.runs.map((r) => (
            <tr key={r.id} className={`border-t border-line align-top ${r.id === data.headline ? "bg-violet/[0.07]" : ""}`}>
              <th scope="row" className="px-3 py-2 text-start font-normal"><div>{r.label[lang]}</div><div className="text-xs text-muted">{t(`ev.set.${r.dataset}`)}</div></th>
              <td className="px-3 py-2 font-mono text-xs" dir="ltr">{r.ruleset}</td>
              <td className="px-3 py-2 tabular-nums">{r.fixture_files}</td><td className="px-3 py-2 tabular-nums">{r.labelled_positives}</td>
              <td className="px-3 py-2 tabular-nums">{r.tp}</td><td className="px-3 py-2 tabular-nums">{r.fp}</td><td className="px-3 py-2 tabular-nums">{r.fn}</td>
              <td className="px-3 py-2 tabular-nums">{pct(r.precision)}</td><td className="px-3 py-2 tabular-nums">{pct(r.recall)}</td><td className="px-3 py-2 tabular-nums">{pct(r.f1)}</td>
              <td className="whitespace-nowrap px-3 py-2">{date(r.evaluated_at)}</td>
            </tr>))}</tbody>
        </table>
      </div>
      <details className="panel p-5 text-sm">
        <summary className="cursor-pointer font-medium">{t("ev.errors")}</summary>
        <div className="mt-3 flex flex-col gap-4">{data.runs.map((r) => (r.false_positives.length + r.false_negatives.length > 0) && (
          <div key={r.id}><h4 className="font-semibold">{r.label[lang]}</h4>
            <ul className="mt-1 space-y-0.5 font-mono text-xs" dir="ltr">
              {r.false_positives.map((x, i) => <li key={`p${i}`}>FP {x.file}:{x.line} · {x.rule}</li>)}
              {r.false_negatives.map((x, i) => <li key={`n${i}`}>FN {x.file}:{x.line} · {x.rule}</li>)}
            </ul></div>))}</div>
      </details>
      <dl className="grid gap-4 text-sm sm:grid-cols-2">
        <div><dt className="font-semibold">{t("ev.protocol")}</dt><dd className="mt-1 text-muted">{data.protocol[lang]}</dd></div>
        <div><dt className="font-semibold">{t("ev.versions")}</dt><dd className="mt-1 text-muted" dir="ltr">Semgrep {head.semgrep} · manaa-rules {head.ruleset} (baseline 2026.12.0)</dd></div>
        {orig?.secrets && <div><dt className="font-semibold">{t("ev.secrets")}</dt><dd className="mt-1 text-muted">{t("ev.tp")} {orig.secrets.tp} · {t("ev.fp")} {orig.secrets.fp} · {t("ev.fn")} {orig.secrets.fn} · {t("ev.recall")} {pct(orig.secrets.recall)} (detect-secrets 1.5.0)</dd></div>}
        <div><dt className="font-semibold">{t("ev.remediation")}</dt><dd className="mt-1 text-muted">
          {data.runs.filter((r) => r.id === "original-set-revised-rules" || r.id === data.headline).map((r) => (
            <Fragment key={r.id}>{r.label[lang]}: {t("ev.remediationLine", { ok: r.remediation.not_detected_after_fix, n: r.remediation.attempted, neu: r.remediation.introduced_new_findings })}<br /></Fragment>))}
        </dd></div>
      </dl>
      <div><h3 className="font-semibold">{t("ev.limits")}</h3>
        <ul className="mt-1 list-disc space-y-1 ps-5 text-sm text-muted">{data.limitations[lang].map((x, i) => <li key={i}>{x}</li>)}</ul></div>
      <div className="flex flex-wrap gap-3">
        <a className="btn-quiet" href="/api/evaluation/evaluation.json" download><Download size={16} aria-hidden />{t("ev.download")}</a>
        <a className="btn-quiet" href="/api/evaluation/summary.md" target="_blank" rel="noopener"><FileText size={16} aria-hidden />{t("ev.summary")}</a>
      </div>
    </section>
  );
}

const C = {
  en: [
    ["A hybrid engine", "MANA'A combines deterministic engines with a pretrained language model. Detection is deterministic and auditable: Semgrep Community Edition with a pinned, tested MANA'A ruleset, an SQL access-control (RLS) analyser, Gitleaks and detect-secrets for secrets, and the OSV database for exact dependency versions. On top of that evidence, MANA'A Intelligence uses Google Gemini (a Flash-Lite model on the free API tier) to explain, prioritise and answer follow-up questions. Before each request MANA'A retrieves the relevant findings and its own curated CWE/OWASP explanation for them and sends only those; the answer must cite real finding IDs and only the sources it was given, separates facts, risks and uncertainty, and is rejected if it invents findings, sources or advisories. The model never adds findings, changes severities or review decisions, or verifies vulnerabilities. No model is trained. Without a key, or when the provider is unavailable, a rule-based assistant answers and is labelled as such."],
    ["Evidence levels", "Scanner-reported: a high-confidence rule matched. Potential weakness: a pattern that needs human review. Corroborated: two independent engines flagged the same line. That is stronger evidence, but agreement is not proof. Manual review required: whether it is a problem depends on intent. Not assessed: something could not be checked. Independently verified: on the controlled demo only, a reviewed test demonstrated the weakness. None of these means an exploit was demonstrated."],
    ["Verification levels", "Suggested → Applied to an isolated working copy → Static re-check (the original rule still reports it, or no longer does) → Functional test (not run, passed, failed or not available). “No longer detected” is static evidence only and is never counted as a passed functional test. Defensive tests exist only for the controlled demo, because MANA'A never executes uploaded code."],
    ["Human review", "Some findings depend on business context, for example a product catalogue that is meant to be publicly readable. A reviewer can record a decision (confirmed issue, intended behaviour, false positive, accepted risk, or requires further investigation) with a required explanation. Decisions are timestamped, can be edited or reset, appear in the Security Passport, and are labelled as human decisions: they never change or hide the scanner evidence and are not automated verification."],
    ["Why no single security score", "A score suggests assurance that static analysis cannot provide. MANA'A shows counts, evidence and coverage, and says what it did not assess."],
    ["Known limitations", "Static rules do not follow data across files and cannot tell whether a value is actually attacker-controlled. Secret scanners cannot tell real credentials from placeholders. OSV results depend on the database being reachable and on exact lockfile versions; reachability of vulnerable functions is not analysed. Language models can be wrong: their output is schema-validated and rejected if it mentions findings that do not exist, but explanations should still be reviewed. Supported scope: JavaScript, TypeScript, React, Node.js, Next.js sources and Supabase SQL migrations."],
    ["Knowledge sources", "MITRE CWE, OWASP Top 10 (2021) and the OSV.dev advisory database. The evaluation results are below, with downloadable evidence."],
  ],
  ar: [
    ["محرك هجين", "تجمع مناعة بين محركات حتمية ونموذج لغوي مُدرَّب مسبقًا. الكشف حتمي وقابل للتدقيق: Semgrep بنسخته المجتمعية مع مجموعة قواعد مناعة المثبتة والمختبرة، ومحلل صلاحيات SQL ‏(RLS)، وGitleaks مع detect-secrets للأسرار، وقاعدة OSV للإصدارات الدقيقة للمكتبات. وفوق هذه الأدلة يستخدم ذكاء مناعة Google Gemini (نموذج Flash-Lite ضمن الفئة المجانية للواجهة البرمجية) للشرح وترتيب الأولويات والإجابة عن أسئلة المتابعة. قبل كل طلب تسترجع مناعة النتائج المعنية وشرحها المنتقى من CWE/OWASP وترسلها وحدها؛ ويجب أن تستشهد الإجابة بمعرّفات نتائج حقيقية وبالمصادر المقدمة فقط، وتفصل بين الحقائق والمخاطر وعدم اليقين، وتُرفض إذا اختلقت نتائج أو مصادر أو تنبيهات. لا يضيف النموذج نتائج، ولا يغيّر الخطورة أو قرارات المراجعة، ولا يتحقق من الثغرات. لا يتم تدريب أي نموذج. ومن دون مفتاح، أو عند تعذّر الوصول إلى المزوّد، يجيب مساعد قائم على القواعد ويوصف بذلك."],
    ["مستويات الدليل", "أبلغ عنها محرك الفحص: تطابقت قاعدة عالية الثقة. ضعف محتمل: نمط يحتاج إلى مراجعة بشرية. أكّدها محركان: رصد محركان مستقلان السطر نفسه، وهذا دليل أقوى لكن الاتفاق ليس إثباتًا. تتطلب مراجعة يدوية: يتوقف كونها مشكلة على الغرض من الكود. لم تُقيَّم: تعذّر الفحص. تم التحقق منها بشكل مستقل: في المشروع التجريبي فقط، أثبت اختبار مُراجَع وجود الضعف. ولا يعني أي من هذه المستويات أن استغلال الثغرة قد ثبت."],
    ["مستويات التحقق", "مقترح ← طُبّق على نسخة عمل معزولة ← إعادة فحص بالتحليل الثابت (ما زالت القاعدة الأصلية ترصدها أو لم تعد) ← اختبار وظيفي (لم يُشغّل، أو نجح، أو فشل، أو غير متاح). «لم تعد مرصودة» دليل من التحليل الثابت فقط، ولا يُحتسب أبدًا اختبارًا وظيفيًا ناجحًا. وتقتصر الاختبارات الدفاعية على المشروع التجريبي، لأن مناعة لا تشغّل الكود المرفوع أبدًا."],
    ["المراجعة البشرية", "تعتمد بعض النتائج على سياق العمل، مثل كتالوج منتجات يُقصد أن يكون متاحًا للقراءة للجميع. يستطيع المراجع تسجيل قرار (مشكلة مؤكدة، أو سلوك مقصود، أو إنذار كاذب، أو مخاطر مقبولة، أو يتطلب مزيدًا من التحقق) مع توضيح إلزامي. تُؤرَّخ القرارات، ويمكن تعديلها أو إعادتها، وتظهر في جواز الأمان، وتوصف بأنها قرارات بشرية؛ فهي لا تغيّر دليل محرك الفحص ولا تخفيه، وليست تحققًا آليًا."],
    ["لماذا لا توجد درجة أمان واحدة", "الدرجة توحي بضمان لا يستطيع التحليل الثابت تقديمه. تعرض مناعة الأعداد والأدلة والتغطية، وتذكر ما لم تقيّمه."],
    ["قيود معروفة", "قواعد التحليل الثابت لا تتتبع البيانات عبر الملفات، ولا تعرف إن كانت القيمة خاضعة فعلًا لتحكم مهاجم. ولا تميّز محركات فحص الأسرار بيانات الاعتماد الحقيقية من القيم الافتراضية. وتعتمد نتائج OSV على إمكانية الوصول إلى قاعدة البيانات ودقة الإصدارات، ولا يُحلَّل استخدام الدوال المتأثرة فعليًا. النماذج اللغوية قد تخطئ: مخرجاتها تُتحقق وفق مخطط وتُرفض إذا ذكرت نتائج غير موجودة، لكن يجب مراجعة الشروح. النطاق المدعوم: ملفات JavaScript وTypeScript وReact وNode.js وNext.js، وملفات ترحيل SQL في Supabase."],
    ["مصادر المعرفة", "‏MITRE CWE وOWASP Top 10 (2021) وقاعدة تنبيهات OSV.dev. نتائج التقييم أدناه، مع أدلة قابلة للتنزيل."],
  ],
};

export default function Methodology() {
  const { t, lang } = useI18n();
  return (
    <div className="flex max-w-5xl flex-col gap-12">
      <div className="max-w-3xl">
        <PageHead title={t("meth.h")} />
        <div className="flex flex-col gap-8">{C[lang].map(([h, p]) => (<section key={h}><h2 className="h-sec">{h}</h2><p className="mt-2 leading-7 text-muted">{p}</p></section>))}</div>
      </div>
      <Evaluation />
    </div>
  );
}
