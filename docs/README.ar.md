<div dir="rtl">

# Prompt Patch

تحسين صياغة الـ Prompt بنقرة واحدة على مواقع الدردشة بالذكاء الاصطناعي (إعدادات محلية؛ مفاتيح API من طرفك).

العودة إلى README الرئيسي: [`README.md`](../README.md)

## ما هو

Prompt Patch إضافة لمتصفح Chrome (Manifest V3). تقوم بحقن زر عائم ولوحة إعدادات قرب مربع الإدخال في مواقع الدردشة المدعومة. عند الضغط على “Optimize”، تُرسل مسودّة الـ prompt إلى المزوّد الذي قمت بإعداده (DeepSeek / متوافق مع OpenAI / Gemini / Anthropic / … أو Custom) ثم تكتب الـ prompt المُحسَّن مرة أخرى في مربع الإدخال مع خيار التراجع (Undo).

> الإضافة لا توفّر نموذجاً بحد ذاتها؛ تحتاج إلى إعداد مفتاح API (أو نقطة نهاية خاصة بك).

## المواقع المدعومة

محددة في `manifest.json` ضمن `content_scripts.matches`:

- `chatgpt.com`
- `perplexity.ai`
- `gemini.google.com`
- `chat.qwen.ai` / `qianwen.com`
- `chat.deepseek.com`

## المعمارية

- `content.js`: العثور على مربع الإدخال، حقن الواجهة، قراءة/كتابة النص، وإرسال الرسائل إلى الخلفية.
- `background.js`: بناء system prompt، استدعاء واجهة المزود، تحليل الاستجابة، وحفظ الإعدادات/السجل في `chrome.storage.local`.
- `locales.js` + `i18n/*.json`: ترجمة واجهة المستخدم (ودعم RTL).

## التثبيت (Load unpacked)

1. افتح `chrome://extensions/` (أو `edge://extensions/`)
2. فعّل وضع المطور
3. اختر “Load unpacked”
4. حدّد مجلد المشروع الجذر (يحتوي `manifest.json`)

## مزوّد مخصص (اختياري)

اختر `custom`:

- `Endpoint URL`: نقطة النهاية الخاصة بك
- `Headers JSON` / `Body JSON`: قوالب JSON مع متغيرات مثل `{{apiKey}}` و`{{systemPrompt}}` و`{{userText}}` و`{{messages}}`
- `Response Path`: مسار لاستخراج النص من JSON (مثل `choices.0.message.content`)

> ملاحظة: لا يمكن طلب صلاحيات النطاقات أثناء التشغيل إلا للنطاقات المُعلنة داخل `manifest.json` ضمن `optional_host_permissions`. إذا لم يكن نطاقك موجوداً، أضف قاعدة مثل `https://example.com/*` ثم أعد تحميل الإضافة.

## الخصوصية

- يتم حفظ الإعدادات (بما فيها مفتاح API) محلياً في `chrome.storage.local`.
- يتم إرسال نصك إلى المزوّد الذي اخترته عند التحسين.
- الإضافة لا تشغّل خادماً خاصاً بها.

</div>
