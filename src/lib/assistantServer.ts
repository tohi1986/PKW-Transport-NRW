export type AssistantMessage = {
  role: "user" | "assistant";
  content: string;
};

type AssistantConfig = {
  url?: string;
  token?: string;
  siteUrl?: string;
  development?: boolean;
};

const MAX_BODY_BYTES = 32_768;
const MAX_MESSAGES = 15;
const MAX_USER_MESSAGE_LENGTH = 1000;
const MAX_ASSISTANT_MESSAGE_LENGTH = 2000;
const MAX_SMS_DRAFT_LENGTH = 800;
const SUPPORTED_LOCALES = new Set(["de", "en", "tr", "pl", "ar"]);

function json(data: Record<string, unknown>, status = 200, headers: Record<string, string> = {}) {
  return Response.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store, max-age=0",
      "X-Content-Type-Options": "nosniff",
      ...headers,
    },
  });
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

export function parseAssistantMessages(value: unknown): AssistantMessage[] | null {
  const data = asRecord(value);
  if (!data || Object.hasOwn(data, "message")) return null;

  const messages = data.messages;
  if (!Array.isArray(messages) || messages.length === 0 ||
    messages.length > MAX_MESSAGES || messages.length % 2 === 0) {
    return null;
  }

  const result: AssistantMessage[] = [];

  for (const [index, item] of messages.entries()) {
    const message = asRecord(item);
    const role = index % 2 === 0 ? "user" : "assistant";
    const maxLength = role === "user" ? MAX_USER_MESSAGE_LENGTH : MAX_ASSISTANT_MESSAGE_LENGTH;

    if (!message || message.role !== role || typeof message.content !== "string") {
      return null;
    }

    const content = message.content.trim();
    if (!content || content.length > maxLength) return null;

    result.push({ role, content });
  }

  return result;
}

async function readJson(body: ReadableStream<Uint8Array> | null): Promise<unknown> {
  const reader = body?.getReader();
  if (!reader) throw new Error("Missing body");

  const decoder = new TextDecoder("utf-8", { fatal: true });
  let length = 0;
  let text = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;

      if (length > MAX_BODY_BYTES) {
        void reader.cancel().catch(() => undefined);
        throw new Error("Body too large");
      }

      text += decoder.decode(value, { stream: true });
    }

    return JSON.parse(text + decoder.decode());
  } finally {
    reader.releaseLock();
  }
}

function configuredUrl(value?: string): URL | null {
  try {
    if (!value) return null;
    const url = new URL(value.trim());
    return url.protocol === "https:" &&
      !url.username && !url.password && url.pathname === "/" &&
      !url.search && !url.hash ? url : null;
  } catch {
    return null;
  }
}

function isDevelopmentOrigin(origin: string): boolean {
  try {
    const url = new URL(origin);
    if (url.origin !== origin || !["http:", "https:"].includes(url.protocol)) return false;

    const hostname = url.hostname;
    const local = hostname === "localhost" || hostname === "127.0.0.1" ||
      hostname === "[::1]" || /^10\.\d+\.\d+\.\d+$/.test(hostname) ||
      /^192\.168\.\d+\.\d+$/.test(hostname) ||
      /^172\.(1[6-9]|2\d|3[01])\.\d+\.\d+$/.test(hostname);
    const tunnel = url.protocol === "https:" && (
      hostname.endsWith(".free.pinggy.net") || hostname.endsWith(".run.pinggy-free.link")
    );

    return local || tunnel;
  } catch {
    return false;
  }
}

function sameOrigin(request: Request, config: AssistantConfig): boolean {
  const fetchSite = request.headers.get("Sec-Fetch-Site");
  if (fetchSite === "cross-site") return false;

  const origin = request.headers.get("Origin");
  if (!origin) return true;
  if (origin === new URL(request.url).origin) return true;

  try {
    if (config.siteUrl && origin === new URL(config.siteUrl).origin) return true;
  } catch {
    // Invalid site configuration must not expand the origin allowlist.
  }

  // Local and tunnel testing may expose a different origin from the internal
  // Next.js URL. Only allow a browser's same-origin request in development.
  return config.development === true && fetchSite === "same-origin" && isDevelopmentOrigin(origin);
}

// A per-instance guard, not a shared production quota.
export function createAssistantBudget(minuteLimit = 12, dailyLimit = 180) {
  let minute = -1;
  let day = -1;
  let minuteRequests = 0;
  let dayRequests = 0;

  return (now = Date.now()): number => {
    const nextMinute = Math.floor(now / 60_000);
    const nextDay = Math.floor(now / 86_400_000);

    if (minute !== nextMinute) {
      minute = nextMinute;
      minuteRequests = 0;
    }

    if (day !== nextDay) {
      day = nextDay;
      dayRequests = 0;
    }

    if (dayRequests >= dailyLimit) {
      return Math.ceil(((nextDay + 1) * 86_400_000 - now) / 1000);
    }

    if (minuteRequests >= minuteLimit) {
      return Math.ceil(((nextMinute + 1) * 60_000 - now) / 1000);
    }

    minuteRequests++;
    dayRequests++;
    return 0;
  };
}

export function createAssistantHandler(
  fetchUpstream: typeof fetch = fetch,
  consumeBudget = createAssistantBudget(),
) {
  return async (request: Request, config: AssistantConfig): Promise<Response> => {
    if (request.method !== "POST") {
      return json({ status: "method_not_allowed" }, 405, { Allow: "POST" });
    }

    if (!sameOrigin(request, config)) {
      return json({ status: "forbidden" }, 403);
    }

    const contentType = request.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase();
    if (contentType !== "application/json") {
      return json({ status: "invalid_conversation" }, 415);
    }

    if (Number(request.headers.get("Content-Length")) > MAX_BODY_BYTES) {
      return json({ status: "invalid_conversation" }, 413);
    }

    let messages: AssistantMessage[] | null;
    let locale: string | undefined;

    try {
      const payload = await readJson(request.body);
      messages = parseAssistantMessages(payload);

      const selectedLocale = asRecord(payload)?.locale;
      if (selectedLocale !== undefined) {
        if (typeof selectedLocale !== "string" || !SUPPORTED_LOCALES.has(selectedLocale)) {
          return json({ status: "invalid_conversation" }, 400);
        }
        locale = selectedLocale;
      }
    } catch (error) {
      const oversized = error instanceof Error && error.message === "Body too large";
      return json({ status: "invalid_conversation" }, oversized ? 413 : 400);
    }

    if (!messages) return json({ status: "invalid_conversation" }, 400);

    const upstreamUrl = configuredUrl(config.url);
    const token = config.token?.trim();

    if (!upstreamUrl || !token || !/^[a-f0-9]{64}$/i.test(token)) {
      return json({ status: "not_configured" }, 503);
    }

    const retryAfter = consumeBudget();
    if (retryAfter > 0) {
      return json({ status: "rate_limited" }, 429, { "Retry-After": String(retryAfter) });
    }

    try {
      const response = await fetchUpstream(upstreamUrl, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ messages, ...(locale ? { locale } : {}) }),
        cache: "no-store",
        credentials: "omit",
        redirect: "error",
        signal: AbortSignal.any([request.signal, AbortSignal.timeout(25_000)]),
      });

      if (response.status === 429) return json({ status: "rate_limited" }, 429);
      if (!response.ok) return json({ status: "unavailable" }, 502);

      const payload = asRecord(await readJson(response.body));
      const reply = typeof payload?.reply === "string" ? payload.reply.trim() : "";

      if (!reply || reply.length > MAX_ASSISTANT_MESSAGE_LENGTH) {
        return json({ status: "unavailable" }, 502);
      }

      const draft = payload?.smsDraft;
      if (draft !== undefined && draft !== null) {
        if (typeof draft !== "string" || !draft.trim() || draft.trim().length > MAX_SMS_DRAFT_LENGTH) {
          return json({ status: "unavailable" }, 502);
        }
        return json({ status: "ok", reply, smsDraft: draft.trim() });
      }

      return json({ status: "ok", reply });
    } catch {
      return json({ status: "unavailable" }, 502);
    }
  };
}
