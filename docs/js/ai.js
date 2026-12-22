/* BenchSide AI: a small tool-using agent loop that talks to either the Anthropic Messages API
 * or any OpenAI-compatible Chat Completions API, straight from the browser with the user's own key.
 * No DOM access here; the app supplies the tools. Exposes window.BenchAI. */
(function (root) {
  "use strict";

  const PROVIDERS = {
    // model: used when the Model box is empty. keys: where to make a key. free: works without paying first.
    anthropic: { label: "Anthropic (Claude)", short: "Anthropic", baseUrl: "https://api.anthropic.com/v1", model: "claude-haiku-5-5", keys: "https://platform.claude.com/settings/keys", kind: "anthropic" },
    openai: { label: "OpenAI", short: "OpenAI", baseUrl: "https://api.openai.com/v1", model: "", keys: "https://platform.openai.com/api-keys", kind: "openai" },
    openrouter: { label: "OpenRouter", short: "OpenRouter", baseUrl: "https://openrouter.ai/api/v1", model: "", keys: "https://openrouter.ai/keys", kind: "openai" },
    groq: { label: "Groq", short: "Groq", baseUrl: "https://api.groq.com/openai/v1", model: "openai/gpt-oss-120b", keys: "https://console.groq.com/keys", free: true, textOnly: true, kind: "openai" },
    gemini: { label: "Google Gemini", short: "Google", baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai", model: "gemini-flash-latest", keys: "https://aistudio.google.com/apikey", free: true, kind: "openai" }, // "latest" follows Google's newest Flash model
    custom: { label: "Other OpenAI-compatible", baseUrl: "", model: "", kind: "openai" }
  };
  const MAX_ROUNDS = 8;

  class AIError extends Error {
    constructor(message, status) { super(message); this.status = status; }
  }

  function friendlyHttpError(status, body) {
    if (Array.isArray(body)) body = body[0]; // Google wraps its errors in a list
    const detail = (body && (body.error && (body.error.message || body.error)) || body && body.message) || "";
    if (status === 401 || status === 403 || (status === 400 && /api.?key/i.test(String(detail)))) return `The API key was rejected (${status}). Check it in Settings.`;
    if (status === 404) return `The model or endpoint wasn't found (404). Check the model name and base URL in Settings.${detail ? " " + detail : ""}`;
    if (status === 429) return "Rate limit or quota reached (429). Wait a minute, or check your plan's credits.";
    if (status >= 500) return `The AI service had an error (${status}). Try again shortly.`;
    return `The AI service refused the request (${status}). ${typeof detail === "string" ? detail : ""}`.trim();
  }

  async function postJSON(url, headers, body, signal) {
    let res;
    try {
      res = await fetch(url, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body), signal });
    } catch (e) {
      if (e && e.name === "AbortError") throw e;
      throw new AIError("Couldn't reach the AI service. Check your connection; some providers also block calls made directly from a browser.");
    }
    let data = null;
    try { data = await res.json(); } catch { /* non-JSON error page */ }
    if (!res.ok) throw new AIError(friendlyHttpError(res.status, data), res.status);
    return data;
  }

  /* ---- Anthropic Messages API ---- */
  async function anthropicRound(cfg, state, toolDefs, signal) {
    const data = await postJSON(`${cfg.baseUrl.replace(/\/$/, "")}/messages`, {
      "x-api-key": cfg.apiKey,
      "anthropic-version": "2023-06-01",
      "anthropic-dangerous-direct-browser-access": "true"
    }, {
      model: cfg.model, max_tokens: cfg.maxTokens || 2048, system: state.system,
      messages: state.messages,
      ...(toolDefs.length ? { tools: toolDefs.map(t => ({ name: t.name, description: t.description, input_schema: t.parameters })) } : {})
    }, signal);
    const content = Array.isArray(data.content) ? data.content : [];
    state.messages.push({ role: "assistant", content });
    return {
      text: content.filter(b => b.type === "text").map(b => b.text).join("\n").trim(),
      calls: content.filter(b => b.type === "tool_use").map(b => ({ id: b.id, name: b.name, input: b.input || {} })),
      truncated: data.stop_reason === "max_tokens"
    };
  }
  function anthropicResults(state, results) {
    state.messages.push({ role: "user", content: results.map(r => ({ type: "tool_result", tool_use_id: r.id, content: r.content, ...(r.isError ? { is_error: true } : {}) })) });
  }

  /* ---- OpenAI-compatible Chat Completions API ---- */
  async function openaiRound(cfg, state, toolDefs, signal) {
    const data = await postJSON(`${cfg.baseUrl.replace(/\/$/, "")}/chat/completions`, {
      authorization: `Bearer ${cfg.apiKey}`
    }, {
      model: cfg.model,
      messages: [{ role: "system", content: state.system }, ...state.messages],
      ...(toolDefs.length ? { tools: toolDefs.map(t => ({ type: "function", function: { name: t.name, description: t.description, parameters: t.parameters } })) } : {})
    }, signal);
    const choice = data && data.choices && data.choices[0];
    if (!choice) throw new AIError("The AI service returned an empty answer.");
    const msg = choice.message || {};
    state.messages.push({ role: "assistant", content: msg.content || "", ...(msg.tool_calls ? { tool_calls: msg.tool_calls } : {}) });
    const calls = (msg.tool_calls || []).map(tc => {
      let input = {};
      try { input = JSON.parse(tc.function && tc.function.arguments || "{}"); } catch { input = { __unparsed: tc.function && tc.function.arguments }; }
      return { id: tc.id, name: tc.function && tc.function.name, input };
    });
    return { text: (typeof msg.content === "string" ? msg.content : "").trim(), calls, truncated: choice.finish_reason === "length" };
  }
  function openaiResults(state, results) {
    results.forEach(r => state.messages.push({ role: "tool", tool_call_id: r.id, content: r.content }));
  }

  /**
   * Run one user turn to completion.
   * cfg: {provider, apiKey, model, baseUrl}
   * history: [{role:"user"|"assistant", content:string}] (plain text, oldest first, ends with the new user message)
   * tools: [{name, description, parameters (JSON schema), run(input) => result (may be async)}]
   * onEvent: ({type:"tool", name, input, result|error} | {type:"text", text}) => void
   */
  async function runAgent({ cfg, system, history, tools = [], onEvent = () => {}, signal }) {
    const p = PROVIDERS[cfg.provider] || PROVIDERS.custom;
    const conf = { ...cfg, baseUrl: cfg.baseUrl || p.baseUrl, model: cfg.model || p.model };
    if (!conf.apiKey) throw new AIError("Add an API key in Settings first.");
    if (!conf.model) throw new AIError("Set a model name in Settings first.");
    if (!conf.baseUrl) throw new AIError("Set the API base URL in Settings first.");
    const isAnthropic = p.kind === "anthropic";
    const state = { system, messages: history.map(m => ({ role: m.role, content: m.content })) };
    const byName = Object.fromEntries(tools.map(t => [t.name, t]));
    const texts = [];
    for (let round = 0; round < MAX_ROUNDS; round++) {
      const useTools = round < MAX_ROUNDS - 1 ? tools : []; // last round must answer
      const r = isAnthropic ? await anthropicRound(conf, state, useTools, signal) : await openaiRound(conf, state, useTools, signal);
      if (r.text) { texts.push(r.text); onEvent({ type: "text", text: r.text }); }
      if (!r.calls.length) return { text: texts.join("\n\n"), truncated: r.truncated };
      const results = [];
      for (const call of r.calls) {
        const tool = byName[call.name];
        let content, isError = false;
        try {
          if (!tool) throw new Error(`Unknown tool ${call.name}`);
          if (call.input && call.input.__unparsed !== undefined) throw new Error("Arguments were not valid JSON");
          const out = await tool.run(call.input || {});
          content = typeof out === "string" ? out : JSON.stringify(out);
          onEvent({ type: "tool", name: call.name, input: call.input, result: out });
        } catch (e) {
          isError = true; content = "Error: " + (e && e.message || e);
          onEvent({ type: "tool", name: call.name, input: call.input, error: e && e.message || String(e) });
        }
        results.push({ id: call.id, content: content.slice(0, 20000), isError });
      }
      (isAnthropic ? anthropicResults : openaiResults)(state, results);
    }
    return { text: texts.join("\n\n") || "I ran out of steps before finishing. Try a narrower question.", truncated: true };
  }

  /** One-shot request with images/documents for the protocol scanner (no tools). Returns the reply text. */
  async function complete({ cfg, prompt, images = [], pdfs = [], signal }) {
    const p = PROVIDERS[cfg.provider] || PROVIDERS.custom;
    const conf = { ...cfg, baseUrl: cfg.baseUrl || p.baseUrl, model: cfg.model || p.model };
    if (!conf.apiKey || !conf.model) throw new AIError("Add an API key and model in Settings first.");
    if (p.kind === "anthropic") {
      const content = [
        ...pdfs.map(b64 => ({ type: "document", source: { type: "base64", media_type: "application/pdf", data: b64 } })),
        ...images.map(im => ({ type: "image", source: { type: "base64", media_type: im.mime, data: im.b64 } })),
        { type: "text", text: prompt }
      ];
      const state = { system: "You extract structured data from laboratory documents.", messages: [{ role: "user", content }] };
      return (await anthropicRound({ ...conf, maxTokens: 8000 }, state, [], signal)).text;
    }
    if (pdfs.length) throw new AIError("This provider can't read PDFs directly; the app sends PDF text or page images instead.");
    const content = [{ type: "text", text: prompt }, ...images.map(im => ({ type: "image_url", image_url: { url: `data:${im.mime};base64,${im.b64}` } }))];
    const state = { system: "You extract structured data from laboratory documents.", messages: [{ role: "user", content }] };
    return (await openaiRound(conf, state, [], signal)).text;
  }

  root.BenchAI = { PROVIDERS, runAgent, complete, AIError };
})(typeof window !== "undefined" ? window : globalThis);
