import { PageHead } from "../components/ui";
import { useI18n } from "../lib/i18n";

const C = {
  en: [
    ["No accounts", "Each browser tab gets a random anonymous session token. Scans are visible only to the session that created them; other sessions receive “not found”."],
    ["Your code is never executed", "Uploaded archives are unpacked with strict limits (size, file count, compression ratio, no symbolic links or path traversal). Build scripts and package installs are never run. Scanners run with a minimal environment and time limits."],
    ["Retention and deletion", "The uploaded .zip is deleted immediately after unpacking. Extracted files and results stay in server memory and temporary storage only for the configured retention period (60 minutes by default) and are then deleted. You can delete a scan at any time from its overview. Restarting the server deletes everything."],
    ["Secrets", "Detected secret values are never shown in full, never written to logs, and never sent to an AI provider. If a real credential was found, rotate it at its provider."],
    ["AI provider", "By default only finding metadata (rule, file, line, severity) is sent to the AI provider when you ask a question. Sanitised code snippets are sent only when you tick the consent box for that request. API keys stay on the server."],
    ["Only fixed external services", "The server contacts only api.osv.dev (dependency advisories) and the configured AI provider. It never fetches URLs supplied by users."],
  ],
  ar: [
    ["بلا حسابات", "تحصل كل نافذة متصفح على رمز جلسة مجهول وعشوائي. لا تظهر الفحوص إلا للجلسة التي أنشأتها؛ وتتلقى الجلسات الأخرى «غير موجود»."],
    ["لا تُنفَّذ شيفرتك أبدًا", "تُفك الملفات المرفوعة بحدود صارمة (الحجم وعدد الملفات ونسبة الضغط، ودون روابط رمزية أو اجتياز مسارات). لا تُشغَّل سكربتات البناء أو تثبيت الحزم. تعمل الماسحات ببيئة دنيا وحدود زمنية."],
    ["الاحتفاظ والحذف", "يُحذف ملف ‎.zip‎ فور فكه. تبقى الملفات المستخرجة والنتائج في ذاكرة الخادم والتخزين المؤقت فقط لمدة الاحتفاظ المُعدة (60 دقيقة افتراضيًا) ثم تُحذف. يمكنك حذف أي فحص في أي وقت من صفحة النظرة العامة. إعادة تشغيل الخادم تحذف كل شيء."],
    ["الأسرار", "لا تُعرض قيم الأسرار المكتشفة كاملة أبدًا، ولا تُكتب في السجلات، ولا تُرسل لمزوّد ذكاء اصطناعي. إذا وُجد اعتماد حقيقي فقم بتدويره لدى مزوّده."],
    ["مزوّد الذكاء الاصطناعي", "افتراضيًا تُرسل بيانات النتائج الوصفية فقط (القاعدة والملف والسطر والخطورة) عند طرح سؤال. لا تُرسل مقتطفات الشيفرة المنقّاة إلا عند تحديد خانة الموافقة لذلك الطلب. تبقى مفاتيح API على الخادم."],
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
