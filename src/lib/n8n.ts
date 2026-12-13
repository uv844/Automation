import "server-only";
import { timingSafeEqual } from "node:crypto";

type WebhookName = "tasks" | "approval";

function configuredWebhookPath(name: WebhookName) {
  const path = name === "tasks" ? process.env.N8N_TASKS_WEBHOOK_PATH : process.env.N8N_APPROVAL_WEBHOOK_PATH;
  if (!path || path.includes("REPLACE_WITH")) throw new Error(`Configure the ${name} workflow endpoint on the server.`);
  if (!path.startsWith("/webhook/") || path.startsWith("//")) throw new Error("Workflow endpoints must be relative /webhook/ paths.");
  return path;
}

export async function postToN8n(name: WebhookName, payload: unknown) {
  const baseUrl = process.env.N8N_BASE_URL;
  const token = process.env.N8N_WEBHOOK_SECRET;
  if (!baseUrl || !token) throw new Error("Configure the publishing workflow connection on the server.");
  const url = new URL(configuredWebhookPath(name), baseUrl);
  if (url.origin !== new URL(baseUrl).origin) throw new Error("The configured workflow endpoint must stay on the publishing service host.");

  const response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json", "X-N8N-Auth-Token": token },
    body: JSON.stringify(payload),
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`The publishing workflow returned ${response.status}. Check its execution details.`);
  const body = await response.text();
  return body;
}

export function hasValidN8nToken(requestToken: string | null) {
  const expected = process.env.N8N_WEBHOOK_SECRET;
  if (!expected || !requestToken) return false;
  const providedBuffer = Buffer.from(requestToken);
  const expectedBuffer = Buffer.from(expected);
  return providedBuffer.length === expectedBuffer.length && timingSafeEqual(providedBuffer, expectedBuffer);
}