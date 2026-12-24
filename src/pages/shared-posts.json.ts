// The notes to share on other networks, for the site's Worker
// (workers/sharePosts.js), which reads this from the same deployment. A note
// that can't be shared as written fails the build here.
import { getNotes, sharedPost } from "../notes";

export async function GET() {
  const posts = (await getNotes()).map(({ entry }) => sharedPost(entry)).filter(Boolean);
  return Response.json(posts);
}
