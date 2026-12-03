const test = require("node:test");
const assert = require("node:assert/strict");
const {
 calculateCost,
 parseModelJson,
 buildChatCompletionsUrl
} = require("../services/aiService");

test("cost calculation uses provider token counts and per-million prices", () => {
 const cost = calculateCost(263, 187, 0.075, 0.30);
 assert.ok(Math.abs(cost - 0.000075825) < 1e-12);
});

test("cost calculation returns zero when usage is zero", () => {
 assert.equal(calculateCost(0, 0, 0.075, 0.30), 0);
});

test("AI JSON parser accepts a valid JSON object", () => {
 assert.deepEqual(
  parseModelJson('{"summary":"Payment issue","priority":"High"}'),
  { summary: "Payment issue", priority: "High" }
 );
});

test("AI JSON parser accepts a fenced JSON response", () => {
 assert.deepEqual(
  parseModelJson('```json\n{"summary":"Account access issue","priority":"Medium"}\n```'),
  { summary: "Account access issue", priority: "Medium" }
 );
});

test("AI JSON parser rejects invalid output", () => {
 assert.throws(
  () => parseModelJson("The ticket looks important."),
  /could not be read as JSON/
 );
});

test("chat completion URL builder handles a base URL and a full endpoint", () => {
 assert.equal(
  buildChatCompletionsUrl("https://api.groq.com/openai/v1/"),
  "https://api.groq.com/openai/v1/chat/completions"
 );
 assert.equal(
  buildChatCompletionsUrl("https://api.groq.com/openai/v1/chat/completions"),
  "https://api.groq.com/openai/v1/chat/completions"
 );
});
