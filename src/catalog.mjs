// Darsak catalog: pure logic shared by the web UI, the /api/search
// fallback and the MCP tools that AI Connect exposes to the visitor's AI.
// Keeping it dependency-free makes it easy to unit-test with node:test.

const LEVELS = ["beginner", "intermediate", "advanced"];

export const LESSONS = [
  { id: "py-vars", title: "متغيرات بايثون وأنواع البيانات", topic: "python", level: "beginner", minutes: 25, skills: ["variables", "المتغيرات", "أنواع البيانات"], summary: "تعرّف على المتغيرات والأرقام والنصوص والقيم المنطقية مع أمثلة قصيرة.", quiz: { question: "ما نوع القيمة 3.5 في بايثون؟", choices: ["int", "float", "str"], answerIndex: 1 } },
  { id: "py-loops", title: "الحلقات والشروط في بايثون", topic: "python", level: "beginner", minutes: 35, skills: ["loops", "الحلقات", "if", "for"], summary: "استخدم if وfor وwhile لبناء برامج صغيرة تتخذ قرارات وتكرر المهام.", quiz: { question: "أي كلمة تُستخدم للخروج من حلقة فورًا؟", choices: ["stop", "break", "exit"], answerIndex: 1 } },
  { id: "py-funcs", title: "الدوال وتنظيم الكود", topic: "python", level: "intermediate", minutes: 40, skills: ["functions", "الدوال", "return"], summary: "قسّم الكود إلى دوال قابلة لإعادة الاستخدام والاختبار.", quiz: { question: "ماذا تعيد الدالة إذا لم تستخدم return؟", choices: ["0", "None", "False"], answerIndex: 1 } },
  { id: "py-files", title: "قراءة الملفات وكتابتها", topic: "python", level: "intermediate", minutes: 45, skills: ["files", "الملفات", "csv", "json"], summary: "اقرأ ملفات نصية وCSV وJSON وعالج الأخطاء بأمان.", quiz: { question: "ما الوضع الصحيح لفتح ملف للقراءة؟", choices: ["w", "r", "a"], answerIndex: 1 } },
  { id: "web-html", title: "أساسيات HTML الدلالية", topic: "web", level: "beginner", minutes: 30, skills: ["html", "الويب", "semantic"], summary: "ابنِ صفحة ويب منظمة بعناصر دلالية تساعد المتصفح وقارئات الشاشة.", quiz: { question: "أي عنصر يمثل المحتوى الرئيسي للصفحة؟", choices: ["<div>", "<main>", "<span>"], answerIndex: 1 } },
  { id: "web-css", title: "تنسيق الصفحات بـ CSS وFlexbox", topic: "web", level: "beginner", minutes: 40, skills: ["css", "flexbox", "التنسيق"], summary: "رتّب العناصر واجعل الصفحة متجاوبة مع الجوال والحاسوب.", quiz: { question: "أي خاصية تجعل الحاوية Flexbox؟", choices: ["display: flex", "float: flex", "position: flex"], answerIndex: 0 } },
  { id: "web-js", title: "جافاسكريبت في المتصفح: الأحداث وDOM", topic: "web", level: "intermediate", minutes: 50, skills: ["javascript", "dom", "الأحداث"], summary: "تفاعل مع النقرات وحدّث الصفحة دون إعادة تحميلها.", quiz: { question: "ما الدالة التي تختار عنصرًا بمحدد CSS؟", choices: ["getElement()", "querySelector()", "findNode()"], answerIndex: 1 } },
  { id: "web-rtl", title: "واجهات عربية RTL من اليمين لليسار", topic: "web", level: "intermediate", minutes: 35, skills: ["rtl", "arabic", "العربية", "اتجاه"], summary: "اضبط dir وlang والخصائص المنطقية في CSS لواجهة عربية سليمة.", quiz: { question: "ما قيمة dir للعربية؟", choices: ["ltr", "rtl", "auto فقط"], answerIndex: 1 } },
  { id: "data-sql", title: "الاستعلامات الأساسية في SQL", topic: "data", level: "beginner", minutes: 40, skills: ["sql", "قواعد البيانات", "select"], summary: "استرجع البيانات ورتّبها وصفِّها باستخدام SELECT وWHERE.", quiz: { question: "أي كلمة تصفّي الصفوف في SQL؟", choices: ["WHERE", "ORDER", "GROUP"], answerIndex: 0 } },
  { id: "data-charts", title: "تصوير البيانات ورواية قصة بالأرقام", topic: "data", level: "intermediate", minutes: 45, skills: ["charts", "الرسوم", "البيانات"], summary: "اختر الرسم المناسب واشرح النتيجة بلا مبالغة.", quiz: { question: "ما أفضل رسم لمقارنة فئات قليلة؟", choices: ["أعمدة", "دائري بثلاثين شريحة", "نقاط عشوائية"], answerIndex: 0 } },
  { id: "ai-prompts", title: "كتابة مطالبات واضحة للذكاء الاصطناعي", topic: "ai", level: "beginner", minutes: 20, skills: ["prompts", "المطالبات", "الذكاء الاصطناعي"], summary: "حدّد الهدف والسياق والقيود وصيغة الإخراج للحصول على إجابات أفضل.", quiz: { question: "ما أهم عنصر في المطالبة الجيدة؟", choices: ["الطول", "وضوح الهدف والسياق", "كثرة الرموز"], answerIndex: 1 } },
  { id: "ai-mcp", title: "ما هو MCP وكيف تتصل الأدوات بالنماذج؟", topic: "ai", level: "advanced", minutes: 55, skills: ["mcp", "الأدوات", "ai connect"], summary: "افهم كيف يعرّف الخادم أدوات تستدعيها نماذج الذكاء الاصطناعي بأمان.", quiz: { question: "ماذا يعرّف خادم MCP للنموذج؟", choices: ["أدوات وموارد", "كلمات مرور", "صور فقط"], answerIndex: 0 } },
];

/**
 * Normalize Arabic (and Latin) text so search forgives spelling variants:
 * diacritics, tatweel, alef/hamza forms, teh marbuta and alef maksura.
 * e.g. normalizeArabic("الإِسْلَام") === normalizeArabic("الاسلام").
 */
export function normalizeArabic(value = "") {
  return String(value)
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0640]/g, "")
    .replace(/[إأآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function scoreLesson(lesson, tokens) {
  const title = normalizeArabic(lesson.title);
  const haystack = normalizeArabic(
    [lesson.title, lesson.topic, lesson.summary, ...lesson.skills].join(" "),
  );
  let score = 0;
  for (const token of tokens) {
    if (title.includes(token)) score += 3;
    else if (haystack.includes(token)) score += 1;
  }
  return score;
}

/** Search lessons. An empty query returns everything (filters still apply). */
export function searchLessons(query = "", { topic, level, maxMinutes } = {}) {
  const tokens = normalizeArabic(query).split(" ").filter(Boolean);
  return LESSONS.filter(
    (lesson) =>
      (!topic || lesson.topic === topic) &&
      (!level || lesson.level === level) &&
      (!maxMinutes || lesson.minutes <= maxMinutes),
  )
    .map((lesson) => ({ lesson, score: tokens.length ? scoreLesson(lesson, tokens) : 1 }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || a.lesson.minutes - b.lesson.minutes)
    .map(({ lesson }) => lesson);
}

export function listTopics() {
  return [...new Set(LESSONS.map((lesson) => lesson.topic))];
}

/**
 * Build a day-by-day plan: easiest lessons first, packed into days that
 * respect the learner's daily minute budget (a single long lesson may
 * exceed it rather than being dropped).
 */
export function buildStudyPlan({ topic, days = 5, minutesPerDay = 45 } = {}) {
  const pool = searchLessons("", { topic }).sort(
    (a, b) => LEVELS.indexOf(a.level) - LEVELS.indexOf(b.level) || a.minutes - b.minutes,
  );
  const plan = [];
  let index = 0;
  for (let day = 1; day <= days && index < pool.length; day += 1) {
    const lessons = [];
    let total = 0;
    while (index < pool.length && (lessons.length === 0 || total + pool[index].minutes <= minutesPerDay)) {
      lessons.push(pool[index]);
      total += pool[index].minutes;
      index += 1;
    }
    plan.push({ day, totalMinutes: total, lessons });
  }
  return plan;
}

/** One quiz question for a topic, without revealing the answer index. */
export function getQuiz(topic) {
  const lesson = searchLessons("", { topic })[0];
  if (!lesson) return null;
  const { question, choices } = lesson.quiz;
  return { lessonId: lesson.id, lessonTitle: lesson.title, question, choices };
}
