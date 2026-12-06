// Project pages under /portfolio/ sit behind Cloudflare Access (one-time PIN
// by email; see #322). Links to them render locked; this checks whether the
// visitor already has an Access session and, if so, sets
// <html data-portfolio-unlocked>, which the stylesheet uses to hide every
// lock. Nothing here grants access: Access still decides on every request,
// so a wrong answer only changes how the cards look.
//
// Signed in means either:
// 1. /cdn-cgi/access/get-identity answers 200 with JSON naming an email, or
// 2. failing that, the tiny protected file /portfolio/_status.json answers
//    200 with {"ok":true}. Signed out, Access answers it with a redirect to
//    its login page, which a manual-redirect fetch sees as opaque.
// Anything else (errors, other statuses, HTML instead of JSON) stays locked.

const ATTRIBUTE = "data-portfolio-unlocked";
// Remembers a positive answer for this tab, so later pages drop the locks
// before the check finishes. The check still runs and corrects it.
const HINT_KEY = "portfolio-unlocked";

const IDENTITY_URL = "/cdn-cgi/access/get-identity";
const STATUS_URL = "/portfolio/_status.json";

async function json(response: Response): Promise<unknown> {
  const type = response.headers.get("content-type") ?? "";
  if (!type.includes("json")) return null;
  return response.json();
}

async function hasIdentity(): Promise<boolean> {
  const response = await fetch(IDENTITY_URL, {
    credentials: "same-origin",
    cache: "no-store",
  });
  if (response.status !== 200) return false;
  const body = (await json(response)) as { email?: unknown } | null;
  return typeof body?.email === "string" && body.email.includes("@");
}

async function canReadStatus(): Promise<boolean> {
  const response = await fetch(STATUS_URL, {
    credentials: "same-origin",
    redirect: "manual",
    cache: "no-store",
  });
  // An opaque redirect (type "opaqueredirect", status 0) means Access sent
  // the request to its login page.
  if (response.type === "opaqueredirect" || response.status !== 200) return false;
  const body = (await json(response)) as { ok?: unknown } | null;
  return body?.ok === true;
}

async function attempt(check: () => Promise<boolean>): Promise<boolean> {
  try {
    return await check();
  } catch {
    return false;
  }
}

export async function isSignedIn(): Promise<boolean> {
  return (await attempt(hasIdentity)) || (await attempt(canReadStatus));
}

function setUnlocked(unlocked: boolean) {
  document.documentElement.toggleAttribute(ATTRIBUTE, unlocked);
  try {
    if (unlocked) sessionStorage.setItem(HINT_KEY, "1");
    else sessionStorage.removeItem(HINT_KEY);
  } catch {}
}

let checked: Promise<boolean> | undefined;

/** Runs the check once per page load and applies its answer. */
export function checkPortfolioAccess(): Promise<boolean> {
  if (!checked) {
    try {
      if (sessionStorage.getItem(HINT_KEY) === "1") {
        document.documentElement.setAttribute(ATTRIBUTE, "");
      }
    } catch {}
    checked = isSignedIn().then((unlocked) => {
      setUnlocked(unlocked);
      return unlocked;
    });
  }
  return checked;
}
