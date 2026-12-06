// Entry point if the site is deployed as a Worker with static assets
// (wrangler.jsonc). Only /portfolio/img/* reaches it (assets.run_worker_first);
// everything else is served from ./dist. The live site is deployed with
// Cloudflare Pages, which uses functions/ instead.
import { IMAGE_PATH_PREFIX, serveImage } from "./portfolioImages.js";

export default {
  /** @param {Request} request @param {{ ASSETS: { fetch: typeof fetch } }} env */
  async fetch(request, env) {
    if (new URL(request.url).pathname.startsWith(IMAGE_PATH_PREFIX)) {
      return serveImage(request);
    }
    return env.ASSETS.fetch(request);
  },
};
