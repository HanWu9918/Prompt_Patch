<div align="center">
  <h1>Prompt Patch</h1>
  <p>
    تحسين المطالبات بنقرة واحدة على مواقع الدردشة بالذكاء الاصطناعي.
  </p>
  <p>
    <a href="https://youtu.be/EfhiYl2j7LU">▶ عرض على YouTube</a>
  </p>
  <p>
    <a href="https://chromewebstore.google.com/detail/dfggjoimpbaindcocnacfdbkfhepfklh?utm_source=item-share-cb">Chrome Web Store</a>
  </p>

  <p>
    <a href="../README.md">English</a>
    <span> · </span>
    <a href="README.zh-Hans.md">简体中文</a>
    <span> · </span>
    <a href="README.zh-Hant.md">繁體中文</a>
    <span> · </span>
    <a href="README.es.md">Español</a>
    <span> · </span>
    <a href="README.fr.md">Français</a>
    <span> · </span>
    <a href="README.de.md">Deutsch</a>
    <span> · </span>
    <a href="README.pt.md">Português</a>
    <span> · </span>
    <a href="README.ru.md">Русский</a>
    <span> · </span>
    <a href="README.ja.md">日本語</a>
    <span> · </span>
    العربية
  </p>
</div>

<br />


## جدول المحتويات

- [جدول المحتويات](#جدول-المحتويات)
- [:star2: حول المشروع](#star2-حول-المشروع)
  - [:globe_with_meridians: المواقع المدعومة](#globe_with_meridians-المواقع-المدعومة)
  - [:dart: الميزات الرئيسية](#dart-الميزات-الرئيسية)
  - [:space_invader: المكدس التقني](#space_invader-المكدس-التقني)
  - [:gear: البنية الأساسية وتدفق البيانات](#gear-البنية-الأساسية-وتدفق-البيانات)
  - [:file_folder: هيكل المشروع](#file_folder-هيكل-المشروع)
- [:toolbox: البدء](#toolbox-البدء)
  - [:bangbang: المتطلبات](#bangbang-المتطلبات)
  - [:shopping_cart: التثبيت (Chrome Web Store)](#shopping_cart-التثبيت-chrome-web-store)
  - [:gear: التثبيت (Load unpacked)](#gear-التثبيت-load-unpacked)
  - [:eyes: الاستخدام لأول مرة](#eyes-الاستخدام-لأول-مرة)
- [:hammer_and_wrench: التطوير وتصحيح الأخطاء](#hammer_and_wrench-التطوير-وتصحيح-الأخطاء)
  - [:test_tube: سكربت تقييم A/B](#test_tube-سكربت-تقييم-ab)
- [:lock: الأمان والخصوصية](#lock-الأمان-والخصوصية)
- [:compass: خارطة الطريق](#compass-خارطة-الطريق)
- [:wave: المساهمة](#wave-المساهمة)
- [:warning: الترخيص](#warning-الترخيص)

<!-- About the Project -->
## :star2: حول المشروع

Prompt Patch هو **ملحق Chrome (Manifest V3)**. يقوم بحقن زر عائم ولوحة إعدادات قرب حقل الإدخال على مواقع الدردشة بالذكاء الاصطناعي المدعومة. عند النقر على “Optimize”، يرسل المطالبة التي تقوم بتحريرها إلى واجهة API للنموذج التي قمت بإعدادها (DeepSeek / OpenAI-compatible / Gemini / Anthropic / … أو Custom)، ثم يكتب “المطالبة المُحسّنة” مرة أخرى في حقل الإدخال ويدعم Undo بنقرة واحدة لاستعادة النص الأصلي.

> الملحق نفسه لا يوفر نموذجًا. يجب أن تُحضِر مفتاح API الخاص بك (أو endpoint مخصصًا) وتقوم بإعداده في اللوحة.

### :globe_with_meridians: المواقع المدعومة

محددة بواسطة [`manifest.json`](../manifest.json) `content_scripts.matches`:

- `chatgpt.com`
- `perplexity.ai`
- `gemini.google.com`
- `chat.qwen.ai` / `qianwen.com`
- `chat.deepseek.com`

### :dart: الميزات الرئيسية

- **Optimize بنقرة واحدة**: قراءة الإدخال → استدعاء النموذج → الكتابة مرة أخرى في الإدخال
- **Undo**: استعادة النص الأصلي بعد التحسين (راجع `STATE.originalText` في [`content.js`](../content.js))
- **عدة providers**: DeepSeek / OpenAI / OpenRouter / Aliyun Bailian / Zhipu / Kimi / Doubao / Groq / Together / Gemini / Anthropic / Custom
- **قوالب النمط**: Formal/Casual/Concise/Technical/Creative/Research/Coding (راجع [`style_config.json`](../style_config.json)، يؤثر على system prompt + temperature/top_p)
- **سياسة اللغة**: اختيار لغة الإخراج (بما في ذلك `auto`) + التعامل مع اللغات المختلطة (راجع `buildLanguageInstruction` في [`background.js`](../background.js))

### :space_invader: المكدس التقني

- **Chrome Extension (MV3)**: [`background.js`](../background.js) (service worker) + [`content.js`](../content.js) (content script)
- **Vanilla JS + CSS**: بدون أدوات بناء؛ تحميل مباشر عبر Load unpacked
- **Chrome APIs**:
  - `chrome.runtime.sendMessage/onMessage` (content ↔ background)
  - `chrome.storage.local` (تخزين محلي للإعدادات/السجل)
  - `chrome.permissions` (صلاحيات المضيف وقت التشغيل)

### :gear: البنية الأساسية وتدفق البيانات

على مستوى عالٍ، يتكون Prompt Patch من جزأين:

- **جانب الصفحة** ([`content.js`](../content.js)): يكتشف حقل إدخال الدردشة النشط، ويحقن الزر العائم ولوحة الإعدادات، ويقرأ/يكتب نص المطالبة، ويدعم Undo بنقرة واحدة.
- **جانب الخلفية** ([`background.js`](../background.js)): يستقبل `OPTIMIZE_PROMPT`، ويبني system prompt (النمط + سياسة اللغة)، ويستدعي واجهة API للـ provider المحدد، ويعيد المطالبة المُحسّنة إلى الصفحة.

### :file_folder: هيكل المشروع

- [`manifest.json`](../manifest.json): إعدادات MV3، المواقع المحقونة، السكربتات والموارد
- [`content.js`](../content.js): اكتشاف الإدخال، حقن الواجهة، قراءة/كتابة الإعدادات، طلبات التحسين، الكتابة للواجهة، Undo
- [`background.js`](../background.js): معالجة الرسائل، config/profiles، system prompt، استدعاءات providers، جلب النماذج، السجل
- [`locales.js`](../locales.js): اختيار لغة الواجهة، تحميل [`i18n/`](../i18n) (`i18n/*.json`)، يوفر `t()` ودعم RTL
- [`i18n/`](../i18n): ترجمات الواجهة (`i18n/*.json`)
- [`style_config.json`](../style_config.json): قوالب النمط (systemFocus/guidelines/temperature/top_p)
- [`styles.css`](../styles.css): أنماط الزر العائم واللوحة
- [`ab_eval.js`](../ab_eval.js) / [`ab_cases.json`](../ab_cases.json): سكربت تقييم A/B (للتطوير فقط؛ لا يؤثر على الملحق)

<!-- Getting Started -->
## :toolbox: البدء

### :bangbang: المتطلبات

- Chrome / Edge / متصفحات Chromium أخرى تدعم Manifest V3
- مفتاح API صالح للـ provider (أو endpoint مخصص)

### :shopping_cart: التثبيت (Chrome Web Store)

1. افتح صفحة Chrome Web Store:  
   https://chromewebstore.google.com/detail/dfggjoimpbaindcocnacfdbkfhepfklh?utm_source=item-share-cb
2. انقر على “Add to Chrome”
3. بدلاً من ذلك، ابحث عن “Prompt Patch” في Chrome Web Store وقم بالتثبيت

### :gear: التثبيت (Load unpacked)

1. قم باستنساخ هذا المستودع أو تنزيله إلى جهازك  
2. افتح صفحة إدارة الإضافات:
   - Chrome: `chrome://extensions/`
   - Edge: `edge://extensions/`
3. فعّل “Developer mode”
4. انقر على “Load unpacked”
5. اختر مجلد جذر المستودع (المجلد الذي يحتوي على [`manifest.json`](../manifest.json))

### :eyes: الاستخدام لأول مرة

1. افتح موقعًا مدعومًا (مثلاً `https://chatgpt.com/`)
2. انقر على الزر العائم ✨ قرب حقل الإدخال لفتح لوحة الإعدادات
3. اختر provider، وأدخل مفتاح API والطراز (يمكنك النقر على “Refresh models”)
4. اختر لغة الإخراج (`auto` / English / Chinese، إلخ) والنمط (Formal/Concise/...)
5. اكتب مطالبة في حقل الإدخال ثم انقر “Optimize”
6. ستُكتب المطالبة المُحسّنة في الحقل؛ انقر Undo في شريط الحالة للاستعادة

<!-- Development -->
## :hammer_and_wrench: التطوير وتصحيح الأخطاء

- سجلات [`content.js`](../content.js): افتح DevTools على الموقع الهدف (كونسول الصفحة)
- سجلات [`background.js`](../background.js): انتقل إلى Service Worker الخاص بالإضافة في صفحة الإضافات وانقر “Inspect”

### :test_tube: سكربت تقييم A/B

يتضمن هذا المشروع [`ab_eval.js`](../ab_eval.js) (Node.js) لمقارنة استراتيجيات system prompt المختلفة (للتطوير فقط):

```bash
# مثال: يتطلب Node.js على جهازك ومفتاح API لـ DeepSeek
export DEEPSEEK_API_KEY="..."
node ab_eval.js
```

متغيرات بيئة اختيارية:
- `DEEPSEEK_MODEL` (الافتراضي: `deepseek-chat`)
- `AB_CASES` (الافتراضي: `./ab_cases.json`)

<!-- Privacy -->
## :lock: الأمان والخصوصية

- يتم تخزين الإعدادات (API keys / provider / model، إلخ) في `chrome.storage.local` (على المتصفح المحلي فقط).
- عند التحسين، يرسل الملحق نص الإدخال + system prompt إلى provider الخارجي الذي اخترته.
- لا يشغّل الملحق خادمًا خاصًا به ولا يرفع البيانات بشكل استباقي، لكن providers يعالجون طلبك وفق سياساتهم.

<!-- Roadmap -->
## :compass: خارطة الطريق

* [x] إضافة `icons` وتحسين أصول الإصدار (لقطات شاشة/رابط سياسة الخصوصية)
* [x] النشر على Chrome Web Store
* [ ] توسيع دعم المواقع (مزيد من مواقع الدردشة + اكتشاف إدخال أكثر متانة)
* [ ] تحكمات أدق في الإخراج (تفضيلات الطول/البنية/استراتيجية الحفاظ على الأصل)
* [ ] النشر على Microsoft Edge Add-ons
* [ ] استكشاف دعم Firefox وSafari

<!-- Contributing -->
## :wave: المساهمة

المشكلات وطلبات الدمج مرحب بها:

- دعم مواقع جديدة (تحديث [`manifest.json`](../manifest.json) + `SITE_SELECTORS`)
- providers/نماذج جديدة (تحسين `PROVIDERS`/`callProvider` في [`background.js`](../background.js))
- تحسينات i18n ([`i18n/`](../i18n) `i18n/*.json`)

<!-- License -->
## :warning: الترخيص

MIT License. راجع [`LICENSE`](../LICENSE).
