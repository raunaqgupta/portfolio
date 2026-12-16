// Password access to the project pages under /portfolio/ (#365).
//
// Every /portfolio/* request (pages, _status.json, /portfolio/img/*) needs a
// session cookie; without one the visitor is sent to the home page as
// /?unlock=<url>, which opens the password dialog (unlockModal.astro). The
// dialog, like a locked card on the home page, posts the password to /unlock,
// which looks it up in the PASSWORDS KV namespace and, if it's there and
// hasn't expired, sets the cookie. Asked for JSON (the dialog's fetch), it
// answers { ok: true } or { error: "invalid" | "limited" }; a plain form post
// is sent on to `next`, or back to the dialog with ?error=.
//
// Passwords: each one is a KV entry keyed by passwordKey(password), a SHA-256
// of the password, so a lookup is a single read and KV never holds the
// password itself. The value (and the key's metadata, so `wrangler kv key
// list` shows it) is { label, expires? }: the label names who the password
// was shared with, and is what the logs record. Add, list and revoke them
// with scripts/passwords.mjs. Generate passwords rather than picking them:
// the hash is unsalted so that a lookup is one read.
//
// Sessions: the cookie is <password key>.<expiry>.<signature>, an HMAC-SHA256
// over the first two parts with the AUTH_SECRET Worker secret. Each request
// checks the signature and expiry, then that the password's entry is still in
// KV and hasn't expired, so revoking one password ends only its sessions
// (within KV_CACHE_TTL seconds).
//
// Attempts at /unlock are rate-limited per IP (UNLOCK_LIMITER).

export const UNLOCK_PATH = "/unlock";
export const LOCK_PATH = "/lock";
export const GATED_PREFIX = "/portfolio/";

const COOKIE = "portfolio_session";
const SESSION_SECONDS = 30 * 24 * 60 * 60;
const KV_CACHE_TTL = 60;
const MAX_PASSWORD_LENGTH = 256;

const encoder = new TextEncoder();

function hex(buffer) {
  return [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function base64url(buffer) {
  let binary = "";
  for (const byte of new Uint8Array(buffer)) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** The KV key for a password. Also used by scripts/passwords.mjs. */
export async function passwordKey(password) {
  return `pw:${hex(await crypto.subtle.digest("SHA-256", encoder.encode(password)))}`;
}

async function sign(secret, value) {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return base64url(await crypto.subtle.sign("HMAC", key, encoder.encode(value)));
}

/** Compares two strings in time that doesn't depend on where they differ. */
function equal(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function readCookie(request, name) {
  for (const part of (request.headers.get("Cookie") ?? "").split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return rest.join("=");
  }
  return null;
}

function cookieHeader(value, maxAge) {
  return `${COOKIE}=${value}; Max-Age=${maxAge}; Path=/; HttpOnly; Secure; SameSite=Lax`;
}

/** An entry's expiry as epoch seconds, or Infinity when it has none. */
function entryExpiry(entry) {
  if (!entry?.expires) return Infinity;
  const time = Date.parse(entry.expires);
  return Number.isNaN(time) ? 0 : Math.floor(time / 1000);
}

async function readEntry(env, key) {
  return env.PASSWORDS.get(key, { type: "json", cacheTtl: KV_CACHE_TTL });
}

/** The password entry behind a valid session cookie, or null. */
export async function session(request, env) {
  const cookie = readCookie(request, COOKIE);
  if (!cookie || !env.AUTH_SECRET) return null;
  const [key, expiry, signature] = cookie.split(".");
  if (!key || !expiry || !signature) return null;
  if (!equal(signature, await sign(env.AUTH_SECRET, `${key}.${expiry}`))) return null;
  const now = Date.now() / 1000;
  if (!(Number(expiry) > now)) return null;
  const entry = await readEntry(env, key);
  if (!entry || entryExpiry(entry) <= now) return null;
  return entry;
}

/** Only paths on this site, so `next` can't send the visitor elsewhere. */
function safeNext(value) {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return "/";
  }
  return value;
}

function redirect(location, headers = {}) {
  return new Response(null, {
    status: 303,
    headers: { Location: location, "Cache-Control": "no-store", ...headers },
  });
}

function unlockPage(next, error) {
  const params = new URLSearchParams({ unlock: next });
  if (error) params.set("error", error);
  return `/?${params}`;
}

function wantsJson(request) {
  return (request.headers.get("Accept") ?? "").includes("application/json");
}

function failure(request, next, error) {
  if (!wantsJson(request)) return redirect(unlockPage(next, error));
  return Response.json(
    { error },
    { status: error === "limited" ? 429 : 401, headers: { "Cache-Control": "no-store" } },
  );
}

/** A /portfolio/* request without a session: off to the password dialog. */
export function locked(request) {
  const url = new URL(request.url);
  return new Response(null, {
    status: 302,
    headers: {
      Location: unlockPage(url.pathname + url.search),
      "Cache-Control": "no-store",
    },
  });
}

/** POST /unlock: checks the password and starts a session. */
export async function unlock(request, env) {
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  const form = await request.formData().catch(() => null);
  const next = safeNext(form?.get("next"));
  const password = form?.get("password");

  if (env.UNLOCK_LIMITER) {
    const { success } = await env.UNLOCK_LIMITER.limit({ key: ip });
    if (!success) {
      console.log(JSON.stringify({ event: "unlock_limited", ip }));
      return failure(request, next, "limited");
    }
  }

  if (typeof password !== "string" || !password || password.length > MAX_PASSWORD_LENGTH) {
    return failure(request, next, "invalid");
  }

  const key = await passwordKey(password.trim());
  const entry = await env.PASSWORDS.get(key, { type: "json" });
  const now = Math.floor(Date.now() / 1000);
  const expiresAt = entryExpiry(entry);
  if (!entry || expiresAt <= now || !env.AUTH_SECRET) {
    console.log(JSON.stringify({ event: "unlock_failed", ip, expired: Boolean(entry) }));
    return failure(request, next, "invalid");
  }

  const sessionEnd = Math.min(now + SESSION_SECONDS, expiresAt);
  const value = `${key}.${sessionEnd}`;
  const signature = await sign(env.AUTH_SECRET, value);
  console.log(JSON.stringify({ event: "unlock", label: entry.label, ip }));
  const cookie = cookieHeader(`${value}.${signature}`, sessionEnd - now);
  if (wantsJson(request)) {
    return Response.json({ ok: true }, { headers: { "Set-Cookie": cookie, "Cache-Control": "no-store" } });
  }
  return redirect(next, { "Set-Cookie": cookie });
}

/** GET /lock: ends the session. */
export function lock() {
  return redirect("/", { "Set-Cookie": cookieHeader("", 0) });
}
