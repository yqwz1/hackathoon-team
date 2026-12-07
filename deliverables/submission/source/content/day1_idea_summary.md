# Idea summary

**MANA'A | مناعة**, an AI-powered code security platform. Tagline: *Build with AI. Launch with Confidence.*

## The problem
AI coding tools let people ship working apps in hours, but working is not the same as safe. Builders who are not security specialists cannot easily see insecure patterns (SQL built from strings, secrets in source code, open Supabase access rules, vulnerable dependencies), and classic security reports are written for experts, so the findings rarely get fixed.

Evidence: Veracode found vulnerable output in 45% of AI coding tasks (July 2025) and 38% in its October 2026 update; a Stanford study (ACM CCS 2023) found that people using an AI assistant wrote less secure code while feeling more confident; CVE-2025-48757 exposed data in AI-generated Supabase apps. Sources are listed in the problem statement in this folder.

## The people
Students, indie founders and small-startup developers in the Arabic-speaking world who build JavaScript/TypeScript web apps (React, Next.js, Node.js, Supabase) with AI tools and have no security specialist on the team. Primary persona: Sara, 22, a student founder in Riyadh who prefers explanations in Arabic. The persona is a design proposal, not based on interviews.

## The solution
Scan the project with real engines, explain every finding in plain Arabic or English with its evidence, and fix it safely: the builder reviews a diff, approves it, and MANA'A rescans and tests the change on an isolated copy, then says honestly how far the fix was verified.

## From → To (value)
**From** a long English report full of jargon that nobody acts on, **to** a short, prioritised list with file, line and evidence, an explanation in the builder's language, and fixes whose verification level is stated.

## The first version
Three features only: (1) real scanning (Semgrep CE with MANA'A rules, Gitleaks and detect-secrets, OSV dependency lookups); (2) explainable AI security intelligence (knowledge base grounded in CWE and OWASP, plus a constrained AI assistant); (3) safe remediation and verification (diff, approval, isolated copy, rescan, defensive test, Security Passport). Scope: JavaScript and TypeScript projects only.

## It succeeded if
A first-time user goes from project to understood, fixed and re-verified findings without instructions; code-rule precision and recall are at least 90% on a held-out evaluation set; every applied fix is rescanned and its verification level shown; no secret value is ever exposed in the interface, API, patches or AI context.

## What could break it
False confidence (users treating a clean scan as a guarantee), false positives that erode trust, an AI explanation that invents details, an automated fix that breaks the app, and free-tier AI or hosting limits during the demo. Each risk has a control in the product: non-certification wording, evidence levels, schema-validated AI answers tied to real finding IDs, approval before any change, and a labelled rule-based fallback when the AI provider is unavailable.

---

# ملخص الفكرة

**مناعة | MANA'A** منصة لأمن الكود مدعومة بالذكاء الاصطناعي. الشعار: *ابنِ بالذكاء الاصطناعي، وأطلق بثقة.*

## المشكلة
أدوات البرمجة بالذكاء الاصطناعي تُمكّن أي شخص من إطلاق تطبيق يعمل خلال ساعات، لكن التطبيق الذي يعمل ليس بالضرورة آمنًا. المطوّر غير المتخصص في الأمن لا يرى بسهولة الأنماط الخطرة، مثل بناء استعلامات SQL من النصوص، أو وضع المفاتيح السرية داخل الكود، أو ترك قواعد الوصول في Supabase مفتوحة، أو استخدام مكتبات فيها ثغرات معروفة. وتقارير الأمن التقليدية مكتوبة للخبراء، فلا تُعالَج نتائجها غالبًا.

## الناس
الطلاب ورواد الأعمال المستقلون ومطوّرو الشركات الناشئة الصغيرة في العالم العربي، ممن يبنون تطبيقات ويب بلغة JavaScript أو TypeScript بأدوات الذكاء الاصطناعي، دون وجود متخصص أمني في الفريق.

## الحل
فحص المشروع بمحركات فحص حقيقية، وشرح كل نتيجة بالعربية أو الإنجليزية مع دليلها من الكود، ثم إصلاحها بأمان: يراجع المطوّر التعديل ويوافق عليه، وتعيد مناعة الفحص والاختبار على نسخة معزولة، وتوضح بصدق إلى أي حدٍّ تم التحقق من الإصلاح.

## من ← إلى
**من** تقرير إنجليزي طويل مليء بالمصطلحات لا يعمل به أحد، **إلى** قائمة قصيرة مرتبة حسب الأولوية فيها الملف والسطر والدليل، وشرح بلغة المطوّر، وإصلاحات يُذكر مستوى التحقق منها بوضوح.

## أول نسخة
ثلاث مزايا فقط: الفحص الأمني الحقيقي، والشرح الذكي المبني على الأدلة، والإصلاح الآمن مع التحقق.

## نجحت إذا
أكمل مستخدم جديد الرحلة من رفع المشروع إلى فهم النتائج وإصلاحها وإعادة التحقق منها دون تعليمات، وبلغت دقة القواعد واستدعاؤها 90% على الأقل في مجموعة تقييم مستقلة، ولم تظهر أي قيمة سرية في الواجهة أو في سياق الذكاء الاصطناعي.

## ممكن يخربها
الثقة الزائدة بفحص نظيف، والنتائج الخاطئة، وشرح يخترع تفاصيل غير موجودة، وإصلاح يكسر التطبيق، وحدود الخطط المجانية للذكاء الاصطناعي والاستضافة. ولكل خطر ضابط داخل المنتج.
