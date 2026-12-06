// Cloudflare Pages Function for /portfolio/img/*: images on project pages
// behind Cloudflare Access, proxied to the image Worker (see
// workers/portfolioImages.js). Every other path stays a static asset.
import { serveImage } from "../../../workers/portfolioImages.js";

export const onRequest = ({ request }) => serveImage(request);
