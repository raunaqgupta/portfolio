// Entry point of the site's Worker (wrangler.jsonc; #364). Only
// /portfolio/img/* reaches it (assets.run_worker_first); everything else is
// served from ./dist as a static asset.
import { IMAGE_PATH_PREFIX, serveImage } from "./portfolioImages.js";

export default {
  /**
   * @param {Request} request
   * @param {{ ASSETS: { fetch: typeof fetch }, IMAGES: { fetch: typeof fetch } }} env
   */
  async fetch(request, env) {
    if (new URL(request.url).pathname.startsWith(IMAGE_PATH_PREFIX)) {
      return serveImage(request, env.IMAGES);
    }
    return env.ASSETS.fetch(request);
  },
};
