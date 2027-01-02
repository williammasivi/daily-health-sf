const DEFAULT_MODEL = "@cf/zai-org/glm-4.7-flash";

export function createAIProvider({
  env = process.env,
  fetchImpl = globalThis.fetch,
} = {}) {
  const providerName = String(env.AI_PROVIDER || "cloudflare").toLowerCase();
  if (providerName !== "cloudflare") {
    throw new Error("AI_PROVIDER_UNSUPPORTED");
  }
  if (typeof fetchImpl !== "function") throw new Error("FETCH_UNAVAILABLE");

  const accountId = env.CLOUDFLARE_ACCOUNT_ID;
  const apiToken = env.CLOUDFLARE_API_TOKEN;
  const model = env.AI_MODEL || DEFAULT_MODEL;
  if (!accountId || !apiToken) throw new Error("AI_PROVIDER_NOT_CONFIGURED");

  const endpoint = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/ai/v1/chat/completions`;

  return {
    name: providerName,
    model,
    async *streamChat({ messages, signal }) {
      const response = await fetchImpl(endpoint, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiToken}`,
          "Content-Type": "application/json",
          Accept: "text/event-stream",
        },
        body: JSON.stringify({
          model,
          messages,
          stream: true,
          max_tokens: 900,
          temperature: 0.2,
        }),
        signal,
      });

      if (response.status === 429) {
        // Cloudflare uses 429 for exhausted quotas and temporary capacity limits.
        // Do not expose provider response bodies or internal account details.
        throw new Error("AI_PROVIDER_RATE_LIMITED");
      }
      if (response.status === 403) {
        throw new Error("AI_PROVIDER_ACCESS_DENIED");
      }
      if (!response.ok) {
        // Never expose the provider's response body: it can contain request details.
        throw new Error(`AI_PROVIDER_HTTP_${response.status}`);
      }
      if (!response.body) throw new Error("AI_PROVIDER_EMPTY_STREAM");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      try {
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() || "";

          for (const rawLine of lines) {
            const line = rawLine.trim();
            if (!line.startsWith("data:")) continue;
            const data = line.slice(5).trim();
            if (!data) continue;
            if (data === "[DONE]") return;

            let event;
            try {
              event = JSON.parse(data);
            } catch {
              continue;
            }
            const text = event.choices?.[0]?.delta?.content;
            if (typeof text === "string" && text.length) yield { text };
          }
        }

        const finalLine = buffer.trim();
        if (finalLine.startsWith("data:")) {
          const data = finalLine.slice(5).trim();
          if (data && data !== "[DONE]") {
            try {
              const event = JSON.parse(data);
              const text = event.choices?.[0]?.delta?.content;
              if (typeof text === "string" && text.length) yield { text };
            } catch {
              // An incomplete final SSE frame is safely ignored.
            }
          }
        }
      } finally {
        reader.releaseLock();
      }
    },
  };
}
