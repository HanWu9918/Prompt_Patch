<div dir="rtl">

# Prompt Patch

تحسين صياغة الـ Prompt بنقرة واحدة على مواقع الدردشة بالذكاء الاصطناعي (إعدادات محلية؛ مفاتيح API من طرفك).

العرض التوضيحي: `https://youtu.be/EfhiYl2j7LU`

العودة إلى README الرئيسي: [`README.md`](../README.md)

## ما هو

Prompt Patch إضافة لمتصفح Chrome (Manifest V3). تقوم بحقن زر عائم ولوحة إعدادات قرب مربع الإدخال في مواقع الدردشة المدعومة. عند الضغط على “Optimize”، تُرسل مسودّة الـ prompt إلى المزوّد الذي قمت بإعداده (DeepSeek / متوافق مع OpenAI / Gemini / Anthropic / … أو Custom) ثم تكتب الـ prompt المُحسَّن مرة أخرى في مربع الإدخال مع خيار التراجع (Undo).

> الإضافة لا توفّر نموذجاً بحد ذاتها؛ تحتاج إلى إعداد مفتاح API (أو نقطة نهاية خاصة بك).

## المواقع المدعومة

محددة في [`manifest.json`](../manifest.json) ضمن `content_scripts.matches`:

- `chatgpt.com`
- `perplexity.ai`
- `gemini.google.com`
- `chat.qwen.ai` / `qianwen.com`
- `chat.deepseek.com`

## المعمارية

- [`content.js`](../content.js): العثور على مربع الإدخال، حقن الواجهة، قراءة/كتابة النص، وإرسال الرسائل إلى الخلفية.
- [`background.js`](../background.js): بناء system prompt، استدعاء واجهة المزود، تحليل الاستجابة، وحفظ الإعدادات/السجل في `chrome.storage.local`.
- [`locales.js`](../locales.js) + [`i18n/`](../i18n) (`i18n/*.json`): ترجمة واجهة المستخدم (ودعم RTL).

## الميزات الرئيسية

- **تحسين بنقرة واحدة**: قراءة الإدخال → استدعاء النموذج → الكتابة مرة أخرى
- **التراجع (Undo)**: استعادة النص الأصلي بعد التحسين (انظر `STATE.originalText` في [`content.js`](../content.js))
- **عدة مزودين**: DeepSeek / OpenAI / OpenRouter / Aliyun Bailian / Zhipu / Kimi / Doubao / Groq / Together / Gemini / Anthropic / Custom
- **تحديث قائمة النماذج**: بعض المزودين يدعمون `/models` (انظر `FETCH_MODELS` في [`background.js`](../background.js))
- **قوالب الأسلوب**: Formal/Casual/Concise/Technical/Creative/Research/Coding (انظر [`style_config.json`](../style_config.json)، تؤثر على system prompt + temperature/top_p)
- **سياسة اللغة**: اختيار لغة الإخراج (بما في ذلك `auto`) + التعامل مع النص متعدد اللغات (انظر `buildLanguageInstruction` في [`background.js`](../background.js))
- **“محاكاة أسلوب الكتابة”**: تلخيص المسودات الأخيرة (قوائم/عناوين/نبرة) كتعليمات إضافية (انظر `summarizeUserVoice` / `buildVoiceInstruction` في [`background.js`](../background.js))
- **تعدد لغات الواجهة (i18n)**: نصوص من [`i18n/`](../i18n) (`i18n/*.json`) مع دعم RTL (انظر [`locales.js`](../locales.js))
- **صلاحيات النطاق عند الحاجة**: `optional_host_permissions` + `chrome.permissions.request()` أثناء التشغيل (انظر `ensureHostAccessForUrl` في [`background.js`](../background.js))

## التثبيت (Load unpacked)

1. افتح `chrome://extensions/` (أو `edge://extensions/`)
2. فعّل وضع المطور
3. اختر “Load unpacked”
4. حدّد مجلد المشروع الجذر (يحتوي [`manifest.json`](../manifest.json))

## الاستخدام لأول مرة

1. افتح موقعاً مدعوماً (مثل `https://chatgpt.com/`)
2. اضغط زر ✨ العائم قرب مربع الإدخال لفتح لوحة الإعدادات
3. اختر مزوداً وأدخل مفتاح API والطراز/الموديل (يمكنك الضغط “Refresh models”)
4. اختر لغة الإخراج (`auto` / English / Chinese, etc.) والأسلوب (Formal/Concise/...)
5. اكتب الـ prompt واضغط “Optimize”
6. استخدم Undo في شريط الحالة لاستعادة النص الأصلي

## مزوّد مخصص (اختياري)

اختر `custom`:

- `Endpoint URL`: نقطة النهاية الخاصة بك
- `Headers JSON` / `Body JSON`: قوالب JSON مع متغيرات مثل `{{apiKey}}` و`{{systemPrompt}}` و`{{userText}}` و`{{messages}}`
- `Response Path`: مسار لاستخراج النص من JSON (مثل `choices.0.message.content`)

> ملاحظة: لا يمكن طلب صلاحيات النطاقات أثناء التشغيل إلا للنطاقات المُعلنة داخل [`manifest.json`](../manifest.json) ضمن `optional_host_permissions`. إذا لم يكن نطاقك موجوداً، أضف قاعدة مثل `https://example.com/*` ثم أعد تحميل الإضافة.

## الخصوصية

- يتم حفظ الإعدادات (بما فيها مفتاح API) محلياً في `chrome.storage.local`.
- عند التحسين، يتم إرسال نص الإدخال + system prompt إلى مزود الطرف الثالث الذي اخترته.
- الإضافة لا تشغّل خادماً خاصاً بها.

## الترخيص

MIT License. راجع [`LICENSE`](../LICENSE).

</div>
