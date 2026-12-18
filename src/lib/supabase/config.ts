/**
 * Safe, client-visible Supabase configuration.
 *
 * Only a project URL and a publishable/anon key are accepted. Secret keys and
 * service_role JWTs are rejected before any client is created, because anything
 * in NEXT_PUBLIC_* is shipped to the browser.
 */

export type SupabaseConfigReason =
  | "missing"
  | "incomplete"
  | "invalid-url"
  | "invalid-key"
  | "unsafe-key";

export type SupabaseConfigResult =
  | { configured: true; url: string; anonKey: string }
  | { configured: false; reason: SupabaseConfigReason };

export type SupabaseKeyKind = "missing" | "publishable" | "anon-jwt" | "invalid" | "unsafe";

function decodeJwtPayload(token: string): Record<string, unknown> | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  try {
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    const json = atob(padded);
    const parsed: unknown = JSON.parse(json);
    return typeof parsed === "object" && parsed !== null
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

/** Classifies a key without ever logging or returning it. */
export function classifySupabaseKey(keyInput: string | undefined): SupabaseKeyKind {
  const key = (keyInput ?? "").trim();
  if (!key) return "missing";

  if (/service[_-]?role/i.test(key) || /^sb_secret_/i.test(key)) return "unsafe";

  if (key.startsWith("sb_publishable_")) {
    return key.length >= 24 ? "publishable" : "invalid";
  }

  const parts = key.split(".");
  if (parts.length === 3) {
    const payload = decodeJwtPayload(key);
    if (!payload) return "invalid";
    if (payload.role === "service_role") return "unsafe";
    return payload.role === "anon" ? "anon-jwt" : "unsafe";
  }

  return "invalid";
}

function normalizeProjectUrl(urlInput: string | undefined): string | null {
  const raw = (urlInput ?? "").trim();
  if (!raw) return null;

  try {
    const parsed = new URL(raw);
    const isLocal =
      parsed.hostname === "localhost" ||
      parsed.hostname === "127.0.0.1" ||
      parsed.hostname === "[::1]";
    const allowedProtocol =
      parsed.protocol === "https:" || (isLocal && parsed.protocol === "http:");
    if (!allowedProtocol) return null;
    if (parsed.username || parsed.password) return null;
    if (!parsed.hostname) return null;
    return parsed.origin;
  } catch {
    return null;
  }
}

/** Pure parser used by runtime config reading and by unit tests. */
export function parseSupabaseConfig(
  urlInput: string | undefined,
  anonKeyInput: string | undefined,
): SupabaseConfigResult {
  const rawUrl = (urlInput ?? "").trim();
  const rawKey = (anonKeyInput ?? "").trim();

  if (!rawUrl && !rawKey) {
    return { configured: false, reason: "missing" };
  }
  if (!rawUrl || !rawKey) {
    return { configured: false, reason: "incomplete" };
  }

  const keyKind = classifySupabaseKey(rawKey);
  if (keyKind === "unsafe") return { configured: false, reason: "unsafe-key" };
  if (keyKind === "missing" || keyKind === "invalid") {
    return { configured: false, reason: "invalid-key" };
  }

  const url = normalizeProjectUrl(rawUrl);
  if (!url) return { configured: false, reason: "invalid-url" };

  return { configured: true, url, anonKey: rawKey };
}

/**
 * Reads the public Supabase env vars. Next.js inlines these literal accesses at
 * build time. Missing values simply mean local-only mode.
 */
export function getSupabaseConfig(): SupabaseConfigResult {
  return parseSupabaseConfig(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

export function isCloudSaveConfigured(): boolean {
  return getSupabaseConfig().configured;
}

/** Short, honest explanation safe to display in the interface. */
export function getCloudSaveStatusMessage(result: SupabaseConfigResult): string {
  if (result.configured) return "Cloud saving is connected (anonymous insert-only).";
  switch (result.reason) {
    case "missing":
      return "Cloud saving is not configured in this deployment — results stay in your browser.";
    case "incomplete":
      return "Cloud saving is only partially configured. Set both public Supabase variables to enable it.";
    case "unsafe-key":
      return "Cloud saving is disabled because the configured key is not a public anon or publishable key.";
    case "invalid-url":
      return "Cloud saving is disabled because the configured Supabase URL is invalid.";
    case "invalid-key":
    default:
      return "Cloud saving is disabled because the configured public Supabase key is invalid.";
  }
}
