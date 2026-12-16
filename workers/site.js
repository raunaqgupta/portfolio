// Entry point of the site's Worker (wrangler.jsonc). Only the paths in
// assets.run_worker_first reach it; everything else is served from ./dist as
// a static asset.
//
// - /portfolio/*: project pages behind a password (#365, workers/portfolioGate.js).
//   With a session, images under /portfolio/img/* are proxied to the image
//   Worker and everything else is a static asset; without one, the visitor is
//   sent to the unlock page.
// - /unlock: POST checks a password; GET goes to the unlock page (/unlock/).
// - /lock: ends the session.
import { IMAGE_PATH_PREFIX, serveImage } from "./portfolioImages.js";
import { GATED_PREFIX, LOCK_PATH, UNLOCK_PATH, lock, locked, session, unlock } from "./portfolioGate.js";

/** A response for one visitor only: never kept by a shared cache. */
function privately(response) {
  const headers = new Headers(response.headers);
  headers.set("Cache-Control", "private, no-cache");
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

export default {
  /**
   * @param {Request} request
   * @param {{
   *   ASSETS: { fetch: typeof fetch },
   *   IMAGES: { fetch: typeof fetch },
   *   PASSWORDS: KVNamespace,
   *   UNLOCK_LIMITER?: { limit(options: { key: string }): Promise<{ success: boolean }> },
   *   AUTH_SECRET?: string,
   * }} env
   */
  async fetch(request, env) {
    const { pathname } = new URL(request.url);

    if (pathname === UNLOCK_PATH && request.method === "POST") return unlock(request, env);
    if (pathname === LOCK_PATH) return lock();

    if (pathname.startsWith(GATED_PREFIX)) {
      if (!(await session(request, env))) return locked(request);
      if (pathname.startsWith(IMAGE_PATH_PREFIX)) return serveImage(request, env.IMAGES);
      return privately(await env.ASSETS.fetch(request));
    }

    return env.ASSETS.fetch(request);
  },
};
