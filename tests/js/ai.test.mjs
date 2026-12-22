// Agent loop against scripted fake APIs for both wire formats.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
require("../../docs/js/core.js");
require("../../docs/js/ai.js");
const { runAgent } = globalThis.BenchAI;
const C = globalThis.BenchCore;

function fakeFetch(replies) {
  const sent = [];
  globalThis.fetch = async (url, init) => {
    sent.push({ url, headers: init.headers, body: JSON.parse(init.body) });
    const r = replies.shift();
    return { ok: (r.status || 200) < 400, status: r.status || 200, json: async () => r.body };
  };
  return sent;
}
const calcTool = { name: "calculate", description: "Evaluate", parameters: { type: "object", properties: { expression: { type: "string" } }, required: ["expression"] }, run: ({ expression }) => ({ result: C.evaluate(expression) }) };

test("anthropic: tool round trip", async () => {
  const sent = fakeFetch([
    { body: { stop_reason: "tool_use", content: [{ type: "text", text: "Let me compute." }, { type: "tool_use", id: "tu1", name: "calculate", input: { expression: "58.44*0.15*0.5" } }] } },
    { body: { stop_reason: "end_turn", content: [{ type: "text", text: "Weigh 4.383 g NaCl." }] } }
  ]);
  const events = [];
  const out = await runAgent({ cfg: { provider: "anthropic", apiKey: "k" }, system: "sys", history: [{ role: "user", content: "NaCl for 500 mL 150 mM?" }], tools: [calcTool], onEvent: e => events.push(e) });
  assert.match(out.text, /4\.383 g/);
  assert.equal(sent[0].url, "https://api.anthropic.com/v1/messages");
  assert.equal(sent[0].headers["anthropic-dangerous-direct-browser-access"], "true");
  assert.equal(sent[0].body.model, "claude-haiku-5-5");
  assert.equal(sent[0].body.tools[0].input_schema.type, "object");
  const toolResult = sent[1].body.messages.at(-1).content[0];
  assert.equal(toolResult.type, "tool_result"); assert.equal(toolResult.tool_use_id, "tu1");
  assert.match(toolResult.content, /4\.383/);
  assert.equal(events.find(e => e.type === "tool").result.result, 4.383);
});

test("openai-compatible: tool round trip and error reporting", async () => {
  const sent = fakeFetch([
    { body: { choices: [{ finish_reason: "tool_calls", message: { content: null, tool_calls: [{ id: "c1", type: "function", function: { name: "calculate", arguments: '{"expression":"2+"}' } }] } }] } },
    { body: { choices: [{ finish_reason: "stop", message: { content: "That expression is incomplete." } }] } }
  ]);
  const out = await runAgent({ cfg: { provider: "groq", apiKey: "k", model: "some-model" }, system: "sys", history: [{ role: "user", content: "2+?" }], tools: [calcTool] });
  assert.equal(out.text, "That expression is incomplete.");
  assert.equal(sent[0].url, "https://api.groq.com/openai/v1/chat/completions");
  assert.equal(sent[0].headers.authorization, "Bearer k");
  assert.equal(sent[0].body.messages[0].role, "system");
  const toolMsg = sent[1].body.messages.at(-1);
  assert.equal(toolMsg.role, "tool"); assert.equal(toolMsg.tool_call_id, "c1"); assert.match(toolMsg.content, /^Error:/);
});

test("http errors become readable messages", async () => {
  fakeFetch([{ status: 401, body: { error: { message: "invalid x-api-key" } } }]);
  await assert.rejects(runAgent({ cfg: { provider: "anthropic", apiKey: "bad" }, system: "s", history: [{ role: "user", content: "hi" }] }), /key was rejected/);
  await assert.rejects(runAgent({ cfg: { provider: "openai", apiKey: "k" }, system: "s", history: [{ role: "user", content: "hi" }] }), /model name/);
});

test("Gemini and Groq work with only a key: the model is filled in", async () => {
  for (const [provider, model] of [["gemini", "gemini-flash-latest"], ["groq", "openai/gpt-oss-120b"]]) {
    const sent = fakeFetch([{ body: { choices: [{ finish_reason: "stop", message: { content: "OK" } }] } }]);
    await runAgent({ cfg: { provider, apiKey: "k", model: "", baseUrl: "" }, system: "s", history: [{ role: "user", content: "hi" }] });
    assert.equal(sent[0].body.model, model);
  }
});

test("Gemini's signature on a tool call goes back with the answer", async () => {
  const extra_content = { google: { thought_signature: "sig123" } };
  const sent = fakeFetch([
    { body: { choices: [{ finish_reason: "tool_calls", message: { content: null, tool_calls: [{ id: "c1", type: "function", extra_content, function: { name: "calculate", arguments: '{"expression":"2+2"}' } }] } }] } },
    { body: { choices: [{ finish_reason: "stop", message: { content: "4" } }] } }
  ]);
  await runAgent({ cfg: { provider: "gemini", apiKey: "k" }, system: "s", history: [{ role: "user", content: "2+2" }], tools: [calcTool] });
  assert.deepEqual(sent[1].body.messages.at(-2).tool_calls[0].extra_content, extra_content);
});

test("Google's wrapped error for a wrong key is recognised", async () => {
  fakeFetch([{ status: 400, body: [{ error: { code: 400, message: "API key not valid. Please pass a valid API key." } }] }]);
  await assert.rejects(runAgent({ cfg: { provider: "gemini", apiKey: "bad" }, system: "s", history: [{ role: "user", content: "hi" }] }), /key was rejected/);
});
