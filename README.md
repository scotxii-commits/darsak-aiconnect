# درسك — Darsak 📚

[![CI](https://github.com/scotxii-commits/darsak-aiconnect/actions/workflows/ci.yml/badge.svg)](https://github.com/scotxii-commits/darsak-aiconnect/actions/workflows/ci.yml)

**Arabic RTL study-path finder built with [TensorPass AI Connect](https://github.com/tensorpass/aiconnect) (Web Components + MCP).**

درسك موقع تعلّم عربي صغير: كتالوج دروس قصيرة في بايثون والويب والبيانات والذكاء الاصطناعي، مع مساعد ذكاء اصطناعي يبحث في الكتالوج الحقيقي، ويبني خطة دراسة يومية حسب وقتك، ويختبرك بأسئلة — وكل ذلك يعمل **بحساب الذكاء الاصطناعي الخاص بالزائر** عبر AI Connect، دون أي مفتاح API في الخادم.

> هذا مشروع تعلّمي شخصي من محمد عبد السلام ([@scotxii-commits](https://github.com/scotxii-commits))، بُني للتدرّب على AI Connect وMCP وبناء واجهات عربية RTL. الكتالوج تجريبي (١٢ درسًا) وليس منصة تعليمية كاملة.

## ماذا يفعل؟

- **بحث عربي متسامح مع الإملاء**: يطابق «الإسلام» مع «الاسلام» و«مدرسة» مع «مدرسه» عبر تطبيع الهمزات والتشكيل والتاء المربوطة (`src/catalog.mjs`).
- **مساعد AI Connect**: عنصر `<aiconnect-chat>` من حزمة `@tensorpass/aiconnect-elements`، بواجهة عربية واقتراحات جاهزة وتسميات أدوات عربية.
- **ثلاث أدوات MCP حقيقية** على `/api/mcp` يستدعيها نموذج الزائر:
  - `search_lessons` — بحث بفلاتر الموضوع والمستوى والمدة القصوى.
  - `build_study_plan` — خطة يومية تحترم ميزانية الدقائق اليومية، الأسهل أولًا.
  - `quiz_me` — سؤال اختيار من متعدد دون كشف الإجابة الصحيحة.
- **بحث احتياطي بلا ذكاء اصطناعي**: `/api/search` يخدم نموذج البحث في الصفحة لمن لم يوصّل حسابه بعد.

## التشغيل محليًا

يتطلب Node.js 20 أو أحدث.

```bash
git clone https://github.com/scotxii-commits/darsak-aiconnect.git
cd darsak-aiconnect
npm install
npm start
```

ثم افتح <http://localhost:8080>. لتجربة المساعد، وصّل حسابك في ChatGPT أو Claude أو Gemini عبر إضافة AI Wallet أو تطبيق TensorPass، ثم اسأله مثلًا: «ابنِ لي خطة بايثون في ٥ أيام، ٤٥ دقيقة يوميًا».

لتغيير المنفذ: `PORT=3000 npm start`.

## الاختبارات

```bash
npm test
```

اختبارات `node:test` تغطي تطبيع العربية، والبحث وفلاتره، وبناء الخطط ضمن الميزانية اليومية، وإخفاء إجابة الاختبار. تعمل أيضًا في GitHub Actions عند كل دفع إلى `main`.

## البنية

| الملف | الدور |
|---|---|
| `index.html` | واجهة عربية RTL + عنصر `<aiconnect-chat>` + بحث احتياطي |
| `server.mjs` | خادم Node بلا إطار: الصفحة، `/api/search`، وخادم MCP على `/api/mcp` |
| `src/catalog.mjs` | منطق نقي قابل للاختبار: الكتالوج، التطبيع العربي، البحث، الخطط، الاختبارات |
| `test/catalog.test.mjs` | اختبارات وحدة بـ `node:test` |

طريقة ربط MCP تتبع [مثال Web Components الرسمي](https://github.com/tensorpass/aiconnect/tree/main/examples/web-components) من TensorPass.

## حدود معروفة وأفكار قادمة

- الكتالوج ثابت في الكود؛ الخطوة التالية قاعدة بيانات أو ملفات Markdown للدروس.
- لا حسابات مستخدمين ولا تتبّع تقدّم بعد.
- النشر على استضافة عامة (مع HTTPS) مطلوب ليعمل اتصال AI Wallet خارج `localhost`.

## الشكر

شكرًا لفريق [TensorPass](https://github.com/tensorpass) على SDK مفتوح المصدر يجعل الذكاء الاصطناعي في المواقع يعمل بحساب الزائر نفسه.
