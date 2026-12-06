import { PageHead } from "../components/ui";
import { useI18n } from "../lib/i18n";

const C = {
  en: [
    ["No accounts", "Each browser tab gets a random anonymous session token. Scans are visible only to the session that created them; other sessions receive “not found”."],
    ["Your code is never executed", "Uploaded archives are unpacked with strict limits (size, file count, compression ratio, no symbolic links or path traversal). Build scripts and package installs are never run. Scanners run with a minimal environment and time limits."],
    ["Retention and deletion", "The uploaded .zip is deleted immediately after unpacking. Extracted files and results stay in server memory and temporary storage only for the configured retention period (60 minutes by default) and are then deleted. You can delete a scan at any time from its overview. Restarting the server deletes everything."],
    ["Secrets", "Detected secret values are never shown in full, never written to logs, and never sent to an AI provider. If a real credential was found, rotate it at its provider."],
    ["Generative AI (Google Gemini)", "Nothing is sent to an AI provider unless you accept the external-processing notice on the assistant page. The public deployment uses the Google Gemini API free tier, where Google may use submitted content to improve its products, so generative AI is limited to the two bundled synthetic demo projects. Uploaded projects never reach it. What is sent: your question (after removing anything that looks like an e-mail address, phone or ID number, credential or token, and limited to 600 characters), finding metadata (rule, file, line, severity, evidence status), MANA'A's curated explanation and CWE/OWASP references for the findings concerned, and up to three previous questions and answers from the same scan. Never sent: secret values or the lines containing them, session tokens, API keys, or other users' data. Sanitised code snippets from the synthetic demo are sent only if you also tick the snippet box for that question. The API key stays on the server. Do not type confidential or personal information."],
    ["AI usage limits", "To stay within the free tier, generative requests are capped per session, per minute and per day for the whole server, run with a bounded output size and a timeout, and fall back to the knowledge-based assistant when a limit is reached or the provider is unavailable. MANA'A never switches to another or paid model on its own."],
    ["Only fixed external services", "The server contacts only api.osv.dev (dependency advisories) and the configured AI provider (generativelanguage.googleapis.com for Gemini). It never fetches URLs supplied by users."],
  ],
  ar: [
    ["بلا حسابات", "تحصل كل نافذة متصفح على رمز جلسة مجهول وعشوائي. لا تظهر الفحوص إلا للجلسة التي أنشأتها؛ وتتلقى الجلسات الأخرى «غير موجود»."],
    ["لا يُشغَّل الكود الخاص بك أبدًا", "تُفك الملفات المرفوعة ضمن حدود صارمة (الحجم وعدد الملفات ونسبة الضغط، ودون روابط رمزية أو اجتياز للمسارات). لا تُشغَّل سكربتات البناء ولا يُثبَّت أي حزم. وتعمل محركات الفحص ببيئة محدودة وضمن مهلة زمنية."],
    ["الاحتفاظ والحذف", "يُحذف ملف ‎.zip‎ فور فكه. تبقى الملفات المستخرجة والنتائج في ذاكرة الخادم والتخزين المؤقت فقط لمدة الاحتفاظ المُعدة (60 دقيقة افتراضيًا) ثم تُحذف. يمكنك حذف أي فحص في أي وقت من صفحة النظرة العامة. إعادة تشغيل الخادم تحذف كل شيء."],
    ["الأسرار", "لا تُعرض قيم الأسرار المكتشفة كاملة أبدًا، ولا تُكتب في السجلات، ولا تُرسل لمزوّد ذكاء اصطناعي. إذا وُجد اعتماد حقيقي فقم بتدويره لدى مزوّده."],
    ["الذكاء الاصطناعي التوليدي (Google Gemini)", "لا يُرسل شيء إلى مزوّد ذكاء اصطناعي ما لم توافق على إشعار المعالجة الخارجية في صفحة المساعد. يستخدم النشر العام الفئة المجانية من Google Gemini API، وقد تستخدم Google المحتوى المرسل لتحسين منتجاتها، لذا يقتصر الذكاء الاصطناعي التوليدي على المشروعين التجريبيين الاصطناعيين المضمّنين، ولا تصل إليه المشاريع المرفوعة أبدًا. ما يُرسل: سؤالك (بعد إزالة ما يشبه البريد الإلكتروني أو رقم الهاتف أو الهوية أو بيانات الاعتماد أو الرموز، وبحد 600 حرف)، والبيانات الوصفية للنتائج (القاعدة والملف والسطر والخطورة وحالة الدليل)، وشرح مناعة المنتقى ومراجع CWE/OWASP للنتائج المعنية، وحتى ثلاثة أسئلة وإجابات سابقة من الفحص نفسه. لا يُرسل أبدًا: قيم الأسرار أو الأسطر التي تحتويها، ورموز الجلسات، ومفاتيح API، وبيانات المستخدمين الآخرين. ولا تُرسل مقتطفات الكود المنقّاة من المشروع التجريبي إلا إذا حددت أيضًا خانة المقتطفات لذلك السؤال. يبقى مفتاح API على الخادم. لا تكتب معلومات سرية أو شخصية."],
    ["حدود استخدام الذكاء الاصطناعي", "للبقاء ضمن الفئة المجانية، تُحدّ الطلبات التوليدية لكل جلسة ولكل دقيقة ولكل يوم على مستوى الخادم، وتعمل بحجم إخراج محدود ومهلة زمنية، وتعود إلى المساعد القائم على قاعدة المعرفة عند بلوغ أي حد أو تعذّر الوصول إلى المزوّد. ولا تنتقل مناعة من تلقاء نفسها إلى نموذج آخر أو مدفوع."],
    ["خدمات خارجية ثابتة فقط", "يتصل الخادم فقط بـ api.osv.dev (تنبيهات المكتبات) وبمزوّد الذكاء الاصطناعي المُعد. ولا يجلب أي روابط يقدمها المستخدمون."],
  ],
};

export default function Privacy() {
  const { t, lang } = useI18n();
  return (
    <div className="max-w-3xl">
      <PageHead title={t("priv.h")} />
      <div className="flex flex-col gap-8">{C[lang].map(([h, p]) => (<section key={h}><h2 className="h-sec">{h}</h2><p className="mt-2 leading-7 text-muted">{p}</p></section>))}</div>
    </div>
  );
}
