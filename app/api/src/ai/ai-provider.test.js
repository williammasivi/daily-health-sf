import test from "node:test";
import assert from "node:assert/strict";
import { createAIProvider } from "./ai-provider.js";

const env = {
  AI_PROVIDER: "cloudflare",
  CLOUDFLARE_ACCOUNT_ID: "synthetic-account-id",
  CLOUDFLARE_API_TOKEN: "synthetic-token",
  AI_MODEL: "@cf/zai-org/glm-4.7-flash",
};

function streamResponse(events, status = 200) {
  const encoder = new TextEncoder();
  const body = new ReadableStream({
    start(controller) {
      for (const event of events) controller.enqueue(encoder.encode(event));
      controller.close();
    },
  });
  return { ok: status >= 200 && status < 300, status, body };
}

test("lit un flux SSE Cloudflare et renvoie les fragments texte", async () => {
  let request;
  const provider = createAIProvider({
    env,
    fetchImpl: async (url, options) => {
      request = { url, options };
      return streamResponse([
        'data: {"choices":[{"delta":{"content":"Bonjour"}}]}\n\n',
        'data: {"choices":[{"delta":{"content":" le monde"}}]}\n\n',
        "data: [DONE]\n\n",
      ]);
    },
  });
  const chunks = [];
  for await (const part of provider.streamChat({ messages: [{ role: "user", content: "Question fictive" }] })) {
    chunks.push(part.text);
  }
  assert.deepEqual(chunks, ["Bonjour", " le monde"]);
  assert.equal(request.options.headers.Authorization, "Bearer synthetic-token");
  assert.equal(JSON.parse(request.options.body).model, env.AI_MODEL);
  assert.equal(JSON.parse(request.options.body).stream, true);
  assert.match(request.url, /\/ai\/v1\/chat\/completions$/);
});

test("refuse une configuration fournisseur incomplète", () => {
  assert.throws(() => createAIProvider({ env: {} }), /AI_PROVIDER_NOT_CONFIGURED/);
});

test("traduit le quota ou la capacité Cloudflare 429 sans divulguer le corps", async () => {
  const provider = createAIProvider({
    env,
    fetchImpl: async () => ({ ok: false, status: 429, text: async () => "secret provider response" }),
  });
  await assert.rejects(async () => {
    for await (const _part of provider.streamChat({ messages: [] })) {}
  }, (error) => error.message === "AI_PROVIDER_RATE_LIMITED" && !error.message.includes("secret"));
});

test("identifie un refus d'accès Cloudflare sans exposer la réponse", async () => {
  const provider = createAIProvider({
    env,
    fetchImpl: async () => ({ ok: false, status: 403, text: async () => "secret provider response" }),
  });
  await assert.rejects(async () => {
    for await (const _part of provider.streamChat({ messages: [] })) {}
  }, (error) => error.message === "AI_PROVIDER_ACCESS_DENIED" && !error.message.includes("secret"));
});
