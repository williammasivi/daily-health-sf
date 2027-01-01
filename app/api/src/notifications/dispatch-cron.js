const apiBase = (process.env.API_BASE_URL || "").replace(/\/$/, "");
const secret = process.env.PUSH_CRON_SECRET;

if (!apiBase || !secret) {
  console.error("API_BASE_URL and PUSH_CRON_SECRET are required.");
  process.exit(1);
}

try {
  const response = await fetch(apiBase + "/api/internal/push/dispatch", {
    method: "POST",
    headers: { "x-push-cron-secret": secret, "content-type": "application/json" },
    body: "{}",
    signal: AbortSignal.timeout(25_000),
  });
  const body = await response.text();
  if (!response.ok) {
    console.error("Push dispatch returned", response.status, body.slice(0, 500));
    process.exit(1);
  }
  console.log("Push dispatch completed:", body);
} catch (error) {
  console.error("Push dispatch request failed:", error.message);
  process.exit(1);
}
