import assert from "node:assert/strict";
import test from "node:test";
import {
  buildStudyPlan,
  getQuiz,
  listTopics,
  normalizeArabic,
  searchLessons,
} from "../src/catalog.mjs";

test("normalizeArabic forgives hamza, diacritics and teh marbuta", () => {
  assert.equal(normalizeArabic("الإِسْلَام"), normalizeArabic("الاسلام"));
  assert.equal(normalizeArabic("مدرسة"), normalizeArabic("مدرسه"));
  assert.equal(normalizeArabic("  Python  "), "python");
});

test("search finds Arabic lessons across spelling variants", () => {
  const results = searchLessons("الحلقات");
  assert.ok(results.some((lesson) => lesson.id === "py-loops"));
});

test("search respects topic, level and minute filters", () => {
  const results = searchLessons("", { topic: "web", level: "beginner", maxMinutes: 30 });
  assert.deepEqual(results.map((lesson) => lesson.id), ["web-html"]);
});

test("search returns nothing for an unknown term", () => {
  assert.deepEqual(searchLessons("فيزياء الكم المتقدمة جدًا"), []);
});

test("study plan respects the daily budget and starts easy", () => {
  const plan = buildStudyPlan({ topic: "python", days: 5, minutesPerDay: 45 });
  assert.ok(plan.length >= 2);
  assert.equal(plan[0].lessons[0].level, "beginner");
  for (const day of plan) {
    assert.ok(day.totalMinutes <= 45 || day.lessons.length === 1);
  }
  const planned = plan.flatMap((day) => day.lessons.map((lesson) => lesson.id));
  assert.equal(new Set(planned).size, planned.length, "no lesson repeats");
});

test("quiz hides the answer and unknown topics return null", () => {
  const quiz = getQuiz("data");
  assert.ok(quiz.question.length > 0);
  assert.ok(quiz.choices.length >= 3);
  assert.equal("answerIndex" in quiz, false);
  assert.equal(getQuiz("nope"), null);
});

test("topics are the four catalog areas", () => {
  assert.deepEqual(listTopics().sort(), ["ai", "data", "python", "web"]);
});
