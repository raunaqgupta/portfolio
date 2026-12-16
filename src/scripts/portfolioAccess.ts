// Project pages under /portfolio/ sit behind a password (#365; the site's
// Worker checks a session cookie, workers/portfolioGate.js). Links to them
// render locked; this checks whether the visitor already has a session and,
// if so, sets <html data-portfolio-unlocked>, which the stylesheet uses to
// hide every lock. Nothing here grants access: the Worker still decides on
// every request, so a wrong answer only changes how the cards look.
//
// Unlocked means the tiny protected file /portfolio/_status.json answers 200
// with {"ok":true}. Without a session, the Worker answers it with a redirect
// to the password dialog, which a manual-redirect fetch sees as opaque. Anything
// else (errors, other statuses, HTML instead of JSON) stays locked.

const ATTRIBUTE = "data-portfolio-unlocked";
// Remembers a positive answer for this tab, so later pages drop the locks
// before the check finishes. The check still runs and corrects it.
const HINT_KEY = "portfolio-unlocked";

const STATUS_URL = "/portfolio/_status.json";

async function json(response: Response): Promise<unknown> {
  const type = response.headers.get("content-type") ?? "";
  if (!type.includes("json")) return null;
  return response.json();
}

async function canReadStatus(): Promise<boolean> {
  const response = await fetch(STATUS_URL, {
    credentials: "same-origin",
    redirect: "manual",
    cache: "no-store",
  });
  // An opaque redirect (type "opaqueredirect", status 0) means the Worker
  // sent the request to the password dialog.
  if (response.type === "opaqueredirect" || response.status !== 200) return false;
  const body = (await json(response)) as { ok?: unknown } | null;
  return body?.ok === true;
}

export async function isSignedIn(): Promise<boolean> {
  try {
    return await canReadStatus();
  } catch {
    return false;
  }
}

function setUnlocked(unlocked: boolean) {
  document.documentElement.toggleAttribute(ATTRIBUTE, unlocked);
  try {
    if (unlocked) sessionStorage.setItem(HINT_KEY, "1");
    else sessionStorage.removeItem(HINT_KEY);
  } catch {}
}

let checked: Promise<boolean> | undefined;

/** After a correct password (portfolioUnlock.ts): drops every lock now. */
export function markUnlocked() {
  setUnlocked(true);
  checked = Promise.resolve(true);
}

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
