const test = require("node:test");
const assert = require("node:assert/strict");
const checkEmail = require("../services/disifyService");

const originalFetch = global.fetch;
const originalTimeout = process.env.DISIFY_TIMEOUT_MS;

test("Disify marks a normal address as Normal", async () => {
 global.fetch = async (url, options) => {
  assert.equal(options.method, "POST");
  assert.equal(new URLSearchParams(options.body).get("email"), "person@example.com");
  return new Response(JSON.stringify({
   format: true,
   disposable: false,
   dns: true
  }), { status: 200 });
 };

 const result = await checkEmail("person@example.com");
 assert.equal(result.status, "Normal");
});

test("Disify marks disposable addresses as Suspicious", async () => {
 global.fetch = async () => new Response(JSON.stringify({
  format: true,
  disposable: true,
  dns: true
 }), { status: 200 });

 const result = await checkEmail("person@temporary.example");
 assert.equal(result.status, "Suspicious");
});

test("Disify rejects invalid email format", async () => {
 global.fetch = async () => new Response(JSON.stringify({
  format: false
 }), { status: 200 });

 const result = await checkEmail("not-an-email");
 assert.equal(result.status, "Invalid");
});

test("Disify failure returns Unknown instead of throwing", async () => {
 global.fetch = async () => {
  throw new Error("Network unavailable");
 };

 const result = await checkEmail("person@example.com");
 assert.equal(result.status, "Unknown");
});

test("Disify timeout returns Unknown", async () => {
 process.env.DISIFY_TIMEOUT_MS = "5";
 global.fetch = async (url, options) => new Promise((resolve, reject) => {
  options.signal.addEventListener("abort", () => {
   const error = new Error("Aborted");
   error.name = "AbortError";
   reject(error);
  });
 });

 const result = await checkEmail("person@example.com");
 assert.equal(result.status, "Unknown");
});

test.after(() => {
 global.fetch = originalFetch;
 if (originalTimeout === undefined) delete process.env.DISIFY_TIMEOUT_MS;
 else process.env.DISIFY_TIMEOUT_MS = originalTimeout;
});
