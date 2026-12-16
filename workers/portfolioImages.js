// Serves images for project pages behind a password (#322, #365).
//
// Project pages load their images from /portfolio/img/<path> on the site's
// own origin instead of the public image Worker, so the password gate that
// covers /portfolio/* covers the images too (workers/site.js). This proxies such a request
// to the image Worker (r2-image, which reads the "photos" R2 bucket and
// applies the ?w=, ?h=, ?q= and ?f= transforms), keeping the query string.
//
// Used by the site's Worker, workers/site.js (wrangler.jsonc), which reaches
// the image Worker through its IMAGES service binding: a Worker can't fetch
// another Worker's workers.dev URL on the same account (error 1042).

export const IMAGE_PATH_PREFIX = "/portfolio/img/";
export const IMAGE_ORIGIN = "https://r2-image.raunaqgupta.workers.dev";

/**
 * @param {Request} request
 * @param {{ fetch: typeof fetch }} images The image Worker (service binding).
 */
export async function serveImage(request, images) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response("Method not allowed", {
      status: 405,
      headers: { Allow: "GET, HEAD" },
    });
  }

  const url = new URL(request.url);
  if (!url.pathname.startsWith(IMAGE_PATH_PREFIX)) {
    return new Response("Not found", { status: 404 });
  }
  const path = url.pathname.slice(IMAGE_PATH_PREFIX.length);
  // An object key, nothing that could step out of it.
  if (!path || path.split("/").some((part) => part === "" || part === "." || part === "..")) {
    return new Response("Not found", { status: 404 });
  }

  const upstream = await images.fetch(`${IMAGE_ORIGIN}/${path}${url.search}`, {
    method: request.method,
    // The image Worker picks a format from Accept when ?f=auto.
    headers: { Accept: request.headers.get("Accept") ?? "image/*" },
  });

  const headers = new Headers();
  for (const name of ["Content-Type", "Content-Length", "ETag", "Last-Modified"]) {
    const value = upstream.headers.get(name);
    if (value) headers.set(name, value);
  }
  // Only for the unlocked visitor's browser, never a shared cache: the
  // password gate decides on every request that reaches the site.
  headers.set("Cache-Control", upstream.ok ? "private, max-age=86400" : "no-store");
  headers.set("X-Content-Type-Options", "nosniff");

  return new Response(upstream.body, { status: upstream.status, headers });
}
