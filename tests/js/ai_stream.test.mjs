// The real network path against a small local server: streaming, slow and busy services, limits, backups.
import { test, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
require("../../docs/js/ai.js");
const { runAgent, waitFrom, PROVIDERS } = globalThis.BenchAI;

let plan = [], seen = [];
const srv = http.createServer((q, a) => { let b = ""; q.on("data", d => (b += d)); q.on("end", () => { const body = JSON.parse(b); seen.push(body); plan.shift()(a, body); }); });
await new Promise(r => srv.listen(0, r));
const base = `http://127.0.0.1:${srv.address().port}`;
after(() => { srv.closeAllConnections(); srv.close(); });
const wait = ms => new Promise(r => setTimeout(r, ms));
const sse = (parts, gap = 5) => async a => { a.writeHead(200, { "content-type": "text/event-stream" }); for (const p of parts) { a.write("data: " + JSON.stringify(p) + "\n\n"); await wait(gap); } a.end("data: [DONE]\n\n"); };
const words = (...w) => sse([...w.map(c => ({ choices: [{ delta: { content: c } }] })), { choices: [{ delta: {}, finish_reason: "stop" }] }]);
const fail = (status, body, headers = {}) => a => { a.writeHead(status, { "content-type": "application/json", ...headers }); a.end(JSON.stringify(body)); };
const hang = a => { a.on("error", () => {}); };
const limits = { first: 2000, firstWithBackup: 1200, stall: 1600, wait: 300, tries: 4 }; // roomy, because a shared test machine can pause for a while
async function ask(provider, steps, more = {}) {
  plan = steps; seen = []; const ev = [];
  const p = runAgent({ cfg: { provider, apiKey: "k", baseUrl: base, limits, ...more.cfg }, system: "s", history: [{ role: "user", content: "hi" }], tools: more.tools || [], onEvent: e => ev.push(e), signal: more.signal });
  return { out: await p.then(o => o, e => ({ error: e })), ev };
}

test("text arrives piece by piece, then whole", async () => {
  const { out, ev } = await ask("groq", [words("4.38", " g", " of NaCl")]);
  assert.equal(out.text, "4.38 g of NaCl");
  assert.deepEqual(ev.filter(e => e.type === "delta").map(e => e.text), ["4.38", "4.38 g", "4.38 g of NaCl"]);
  assert.equal(seen[0].stream, true); assert.equal(seen[0].reasoning_effort, "low");
});
test("a multi-byte letter cut in half still reads right", async () => {
  const raw = Buffer.from('data: {"choices":[{"delta":{"content":"5 µL"}}]}\n\n'), cut = raw.indexOf(0xb5);
  const { out } = await ask("groq", [async a => { a.writeHead(200, { "content-type": "text/event-stream" }); a.write(raw.subarray(0, cut)); await wait(20); a.end(raw.subarray(cut)); }]);
  assert.equal(out.text, "5 µL");
});
test("Gemini busy: the backup answers, and the app says so", async () => {
  const { out, ev } = await ask("gemini", [fail(503, [{ error: { code: 503, message: "This model is currently experiencing high demand." } }]), words("OK")]);
  assert.equal(out.text, "OK"); assert.equal(out.model, PROVIDERS.gemini.backup[0]);
  assert.match(ev.find(e => e.type === "status").text, /busy/);
});
test("a backup that is gone is skipped; if none is left the first problem is reported", async () => {
  const busy = fail(503, { error: { message: "high demand" } }), gone = fail(404, { error: { message: "not found" } });
  assert.equal((await ask("gemini", [busy, gone, words("OK")])).out.text, "OK");
  assert.match((await ask("gemini", [busy, gone, gone])).out.error.message, /very busy/);
});
test("silence is given up on, and the backup is tried", async () => {
  const t = Date.now(), { out } = await ask("groq", [hang, words("OK")]);
  assert.equal(out.text, "OK"); assert.ok(Date.now() - t < 8000);
});
test("an answer that stops halfway is started again, not doubled", async () => {
  const half = async a => { a.writeHead(200, { "content-type": "text/event-stream" }); a.write('data: {"choices":[{"delta":{"content":"Weigh 9"}}]}\n\n'); };
  const { out, ev } = await ask("groq", [half, words("Weigh 4 g")]);
  assert.equal(out.text, "Weigh 4 g"); assert.ok(ev.some(e => e.type === "reset"));
});
test("your own model is never swapped; a short limit is waited for", async () => {
  const limited = fail(429, { error: { message: "Rate limit reached. Please try again in 120ms." } });
  const { out } = await ask("groq", [limited, words("OK")], { cfg: { model: "my-model" } });
  assert.equal(out.text, "OK"); assert.deepEqual(seen.map(b => b.model), ["my-model", "my-model"]);
});
test("a used-up day and a too long question are said plainly, at once", async () => {
  const day = fail(429, { error: { message: "Rate limit reached on tokens per day (TPD)" } });
  assert.match((await ask("groq", [day, day])).out.error.message, /Today's free limit/);
  assert.match((await ask("groq", [fail(413, { error: { message: "Request too large for model" } })])).out.error.message, /too long for Groq's free plan/);
  assert.equal(seen.length, 1);
});
test("a model that refuses reasoning_effort is asked again without it", async () => {
  const { out } = await ask("gemini", [fail(400, [{ error: { message: "Invalid reasoning_effort: low" } }]), words("OK")], { cfg: { model: "gemini-odd" } });
  assert.equal(out.text, "OK"); assert.equal(seen[1].reasoning_effort, undefined);
});
test("Stop stops at once", async () => {
  const c = new AbortController(); setTimeout(() => c.abort(), 40);
  assert.equal((await ask("groq", [hang], { signal: c.signal })).out.error.name, "AbortError");
});
test("streamed tool calls: split arguments, two calls under one index, signatures kept", async () => {
  const got = [], add = { name: "add", description: "", parameters: { type: "object" }, run: x => { got.push(x.a); return { ok: 1 }; } }, sig = { google: { thought_signature: "S" } };
  const calls = sse([
    { choices: [{ delta: { tool_calls: [{ index: 0, id: "c1", extra_content: sig, function: { name: "add", arguments: '{"a":' } }] } }] },
    { choices: [{ delta: { tool_calls: [{ index: 0, function: { arguments: "1}" } }] } }] },
    { choices: [{ delta: { tool_calls: [{ index: 0, id: "c2", function: { name: "add", arguments: '{"a":2}' } }] }, finish_reason: "tool_calls" }] }]);
  const { out } = await ask("gemini", [calls, words("done")], { tools: [add] });
  assert.equal(out.text, "done"); assert.deepEqual(got, [1, 2]);
  const m = seen[1].messages; assert.deepEqual(m.at(-3).tool_calls[0].extra_content, sig); assert.deepEqual(m.slice(-2).map(x => x.tool_call_id), ["c1", "c2"]);
});
test("Claude's stream: text, a tool call, then the answer", async () => {
  const ev = l => sse(l), tool = { name: "calc", description: "", parameters: { type: "object" }, run: x => ({ r: x.e }) };
  const { out } = await ask("anthropic", [ev([
    { type: "content_block_start", index: 0, content_block: { type: "text", text: "" } }, { type: "content_block_delta", index: 0, delta: { type: "text_delta", text: "Let me see." } },
    { type: "content_block_start", index: 1, content_block: { type: "tool_use", id: "t1", name: "calc", input: {} } }, { type: "content_block_delta", index: 1, delta: { type: "input_json_delta", partial_json: '{"e":' } }, { type: "content_block_delta", index: 1, delta: { type: "input_json_delta", partial_json: '"2+2"}' } },
    { type: "message_delta", delta: { stop_reason: "tool_use" } }]),
  ev([{ type: "content_block_start", index: 0, content_block: { type: "text", text: "" } }, { type: "content_block_delta", index: 0, delta: { type: "text_delta", text: "4" } }, { type: "message_delta", delta: { stop_reason: "end_turn" } }])], { tools: [tool] });
  assert.match(out.text, /4$/); assert.deepEqual(seen[1].messages[1].content[1], { type: "tool_use", id: "t1", name: "calc", input: { e: "2+2" } });
});
test("how long to wait is read from every service's wording", () => {
  assert.equal(waitFrom(null, { error: { message: "Please try again in 7.5s." } }), 7500);
  assert.equal(waitFrom(null, { error: { message: "Please try again in 1m2s." } }), 62000);
  assert.equal(waitFrom(null, [{ error: { details: [{ retryDelay: "30s" }] } }]), 30000);
});
