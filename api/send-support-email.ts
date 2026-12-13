import { guardApi } from "./_auth";
import { enforceRateLimit } from "./_geminiGrounding";

interface ApiRequestLike {
  method?: string;
  headers?: Record<string, string | string[] | undefined>;
  body?: unknown;
}

interface ApiResponseLike {
  status: (code: number) => { json: (payload: unknown) => void };
}

const TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token";
const SEND_ENDPOINT = "https://gmail.googleapis.com/gmail/v1/users/me/messages/send";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function toBase64Url(value: string): string {
  return Buffer.from(value, "utf8")
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

async function gmailAccessToken(): Promise<string> {
  const clientId = process.env.GMAIL_CLIENT_ID;
  const clientSecret = process.env.GMAIL_CLIENT_SECRET;
  const refreshToken = process.env.GMAIL_REFRESH_TOKEN;
  if (!clientId || !clientSecret || !refreshToken) {
    throw new Error("GMAIL_NOT_CONFIGURED");
  }

  const res = await fetch(TOKEN_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: "refresh_token",
    }),
  });

  const data = (await res.json()) as { access_token?: string };
  if (!res.ok || !data.access_token) {
    throw new Error("GMAIL_TOKEN_FAILED");
  }
  return data.access_token;
}

export default async function handler(req: ApiRequestLike, res: ApiResponseLike) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const auth = await guardApi(req, res);
  if (!auth) return;

  if (!(await enforceRateLimit(auth.uid, "send_support_email", 20, 60 * 60 * 1000))) {
    return res.status(429).json({ error: "Too many email requests. Please wait a bit." });
  }

  const body = (req.body && typeof req.body === "object" ? req.body : {}) as {
    to?: string;
    type?: "created" | "resolved";
    ticketSubject?: string;
    category?: string;
    chatLogs?: Array<{ senderLabel?: string; text?: string; createdAt?: string }>;
  };

  const to = String(body.to || "").trim();
  const type = body.type === "resolved" ? "resolved" : "created";
  const ticketSubject = String(body.ticketSubject || "Support Request").trim();
  const category = String(body.category || "General").trim();

  if (!to || !to.includes("@")) {
    return res.status(400).json({ error: "Valid recipient email is required" });
  }

  const sender = process.env.GMAIL_SENDER || "noreply@careermitra.app";
  const emailSubject =
    type === "resolved"
      ? `CareerMitra Support Ticket Resolved: ${ticketSubject}`
      : `CareerMitra Support Request Received: ${ticketSubject}`;

  const logsHtml =
    type === "resolved" && Array.isArray(body.chatLogs) && body.chatLogs.length > 0
      ? `<div style="margin-top:16px;padding:12px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;">
          <p style="margin:0 0 8px 0;font-weight:600;color:#0f172a;">Chat Transcript</p>
          ${body.chatLogs
            .map(
              (m) =>
                `<p style="margin:4px 0;font-size:13px;color:#334155;"><strong>${escapeHtml(
                  String(m.senderLabel || "User")
                )}:</strong> ${escapeHtml(String(m.text || ""))}</p>`
            )
            .join("")}
        </div>`
      : "";

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;color:#0f172a;">
      <h2 style="margin:0 0 12px 0;color:#4f46e5;">CareerMitra Customer Support</h2>
      <p style="margin:0 0 12px 0;">
        ${
          type === "resolved"
            ? `Your support ticket <strong>${escapeHtml(ticketSubject)}</strong> (${escapeHtml(
                category
              )}) has been marked as <strong>Resolved</strong>.`
            : `We have received your support request <strong>${escapeHtml(
                ticketSubject
              )}</strong> (${escapeHtml(category)}). Our Customer Support team will revert shortly.`
        }
      </p>
      ${logsHtml}
      <p style="margin-top:20px;font-size:12px;color:#64748b;">— CareerMitra Support</p>
    </div>
  `;

  const raw = [
    `From: CareerMitra Support <${sender}>`,
    `To: ${to}`,
    `Subject: ${emailSubject}`,
    "MIME-Version: 1.0",
    "Content-Type: text/html; charset=UTF-8",
    "",
    html,
  ].join("\r\n");

  try {
    const accessToken = await gmailAccessToken();
    const gmailRes = await fetch(SEND_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ raw: toBase64Url(raw) }),
    });

    if (!gmailRes.ok) {
      const errText = await gmailRes.text();
      return res.status(502).json({ error: "Failed to send support email", detail: errText });
    }
    return res.status(200).json({ ok: true });
  } catch (err) {
    return res.status(500).json({ error: err instanceof Error ? err.message : "Email send failed" });
  }
}
