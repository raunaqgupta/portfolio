// Asks for the password to the project pages under /portfolio/ (#365) in the
// dialog from src/components/unlockModal.astro, and starts a session by
// posting it to /unlock (workers/portfolioGate.js), which answers JSON when
// asked for it and sets the session cookie on success.
import { markUnlocked } from "./portfolioAccess";

const DIALOG_ID = "portfolio-unlock";
const UNLOCK_PARAM = "unlock";

const ERRORS: Record<string, string> = {
  invalid: "That password didn't work. Check it and try again.",
  limited: "Too many attempts. Wait a minute and try again.",
  failed: "Couldn't check the password. Try again.",
};

let resolveRequest: ((unlocked: boolean) => void) | null = null;
let unlocked = false;

function parts() {
  const dialog = document.getElementById(DIALOG_ID) as HTMLDialogElement | null;
  const form = dialog?.querySelector<HTMLFormElement>("form") ?? null;
  const input = form?.querySelector<HTMLInputElement>('input[name="password"]') ?? null;
  const next = form?.querySelector<HTMLInputElement>('input[name="next"]') ?? null;
  const error = dialog?.querySelector<HTMLElement>("#portfolio-password-error") ?? null;
  const submit = dialog?.querySelector<HTMLButtonElement>('button[type="submit"]') ?? null;
  return { dialog, form, input, next, error, submit };
}

function showError(code: string | null) {
  const { input, error } = parts();
  if (!input || !error) return;
  const message = code ? (ERRORS[code] ?? ERRORS.failed) : "";
  error.textContent = message;
  error.hidden = !message;
  if (message) {
    input.setAttribute("aria-invalid", "true");
    input.setAttribute("aria-describedby", error.id);
  } else {
    input.removeAttribute("aria-invalid");
    input.removeAttribute("aria-describedby");
  }
}

/** Only paths on this site; the Worker checks this too. */
function safePath(value: string | null) {
  return value?.startsWith("/") && !value.startsWith("//") && !value.includes("\\") ? value : null;
}

function open(next: string, error: string | null = null) {
  const { dialog, form, next: nextInput } = parts();
  if (!dialog || !form) return false;
  form.reset();
  if (nextInput) nextInput.value = next;
  showError(error);
  unlocked = false;
  if (!dialog.open) dialog.showModal();
  return true;
}

/**
 * Opens the dialog and resolves with whether the visitor entered a correct
 * password (true) or closed it (false). Without the dialog on the page,
 * resolves false.
 */
export function requestUnlock(next = "/"): Promise<boolean> {
  resolveRequest?.(false);
  return new Promise((resolve) => {
    if (!open(next)) {
      resolve(false);
      return;
    }
    resolveRequest = resolve;
  });
}

async function submit(event: SubmitEvent) {
  event.preventDefault();
  const { dialog, form, input, submit } = parts();
  if (!dialog || !form || !input) return;
  if (submit) submit.disabled = true;
  try {
    const response = await fetch(form.action, {
      method: "POST",
      body: new FormData(form),
      headers: { Accept: "application/json" },
      credentials: "same-origin",
    });
    const body = (await response.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
    if (response.ok && body?.ok) {
      unlocked = true;
      markUnlocked();
      dialog.close();
      return;
    }
    showError(body?.error ?? "failed");
    input.select();
  } catch {
    showError("failed");
  } finally {
    if (submit) submit.disabled = false;
  }
}

/** Wires up the dialog; runs once, from unlockModal.astro. */
export function initUnlockDialog() {
  const { dialog, form } = parts();
  if (!dialog || !form) return;

  form.addEventListener("submit", submit);
  document
    .getElementById("portfolio-unlock-cancel")
    ?.addEventListener("click", () => dialog.close());

  dialog.addEventListener("close", () => {
    const resolve = resolveRequest;
    resolveRequest = null;
    if (resolve) {
      resolve(unlocked);
      return;
    }
    // Opened from /?unlock=<url>: on to <url>, or, closed without the
    // password, leave the marker out of the address.
    const url = new URL(location.href);
    const next = safePath(url.searchParams.get(UNLOCK_PARAM));
    url.searchParams.delete(UNLOCK_PARAM);
    url.searchParams.delete("error");
    if (unlocked && next) location.assign(next);
    else history.replaceState(history.state, "", url);
  });

  // Sent here by the Worker (/?unlock=<url>), or back from the no-JavaScript
  // form with ?error=.
  const params = new URLSearchParams(location.search);
  const next = safePath(params.get(UNLOCK_PARAM));
  if (next) open(next, params.get("error"));
}
