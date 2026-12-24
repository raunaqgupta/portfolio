// Sends notes to LinkedIn and X through Buffer (#404). A cron trigger
// (wrangler.jsonc) runs this every 10 minutes on the live site only. It reads
// /shared-posts.json (src/pages/shared-posts.json.ts) from the deployment it's
// part of, so a note is live before it's shared.
//
// The SHARED_POSTS KV namespace records each note and network, keyed
// `<network>:<note id>`, so a note goes out once: later edits, or taking it
// off the site, don't touch the copies. The record is written as "sending"
// before Buffer is asked to post. If the answer is then lost, nobody knows
// whether it was posted, so it stays "sending" and is never retried: a missing
// post is better than a duplicate. Delete the key to send it again. A post
// Buffer turns down is "failed", and is retried once the note changes.
//
// The BUFFER_API_KEY secret is a Buffer personal key with account:read,
// posts:write, assets:read and assets:write.

const API_URL = "https://api.buffer.com";
const UPLOAD_URL = "https://uploads.buffer.com/uploads/url";
const SERVICES = { linkedin: "linkedin", x: "twitter" };

// Older notes aren't sent, so adding `share` to an old note, or renaming its
// file, doesn't post it again.
const MAX_AGE = 7 * 24 * 60 * 60 * 1000;

const CREATE_POST = `mutation CreatePost($input: CreatePostInput!) {
  createPost(input: $input) {
    ... on PostActionSuccess { post { id } }
    ... on MutationError { message }
  }
}`;

function buffer(env, url, body, headers = {}) {
  return fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${env.BUFFER_API_KEY}`, ...headers },
    body: JSON.stringify(body),
  });
}

async function query(env, document, variables) {
  const response = await buffer(env, API_URL, { query: document, variables });
  if (!response.ok) throw new Error(`Buffer answered ${response.status}`);
  const { data, errors } = await response.json();
  if (errors?.length) throw new Error(`Buffer: ${errors[0].message}`);
  return data;
}

/** The connected channels, by service, each with its organization. */
async function findChannels(env) {
  const { account } = await query(env, "{ account { organizations { id } } }");
  const channels = {};
  for (const { id } of account.organizations) {
    const data = await query(
      env,
      "query Channels($id: OrganizationId!) { channels(input: { organizationId: $id }) { id service } }",
      { id },
    );
    for (const channel of data.channels) channels[channel.service] ??= { id: channel.id, organizationId: id };
  }
  return channels;
}

/** Has Buffer copy an image or video, and returns it as a post's asset. */
async function upload({ type, url }, organizationId, env) {
  const filename = new URL(url).pathname.split("/").pop();
  const response = await buffer(env, UPLOAD_URL, { url, metadata: { filename, organizationId } }, { Prefer: "wait=60" });
  const asset = await response.json();
  if (!response.ok) throw new Error(`Buffer couldn't copy ${url}: ${asset.error ?? response.status}`);
  for (let wait = 5; asset.status === "processing" && wait <= 40; wait *= 2) {
    await new Promise((resolve) => setTimeout(resolve, wait * 1000));
    const { assets } = await query(
      env,
      "query Assets($input: AssetsInput!) { assets(input: $input) { edges { node { id status } } } }",
      { input: { organizationId, ids: [asset.id] } },
    );
    asset.status = assets.edges[0]?.node.status ?? "failed";
  }
  if (asset.status !== "ready") throw new Error(`Buffer couldn't copy ${url}: ${asset.status}`);
  return { [type]: { id: asset.id } };
}

async function send({ key, network, text, media, content }, channels, env) {
  const channel = channels[SERVICES[network]];
  if (!channel) throw new Error(`no ${network} channel is connected in Buffer`);
  const assets = [];
  for (const file of media) assets.push(await upload(file, channel.organizationId, env));

  const record = (value) =>
    env.SHARED_POSTS.put(key, JSON.stringify({ ...value, content, at: new Date().toISOString() }));
  await record({ state: "sending" });
  const { createPost } = await query(env, CREATE_POST, {
    input: { channelId: channel.id, text, assets, schedulingType: "automatic", mode: "shareNow" },
  });
  if (!createPost.post) {
    await record({ state: "failed", error: createPost.message });
    throw new Error(`Buffer turned it down: ${createPost.message}`);
  }
  await record({ state: "sent", bufferId: createPost.post.id });
  console.log(`Shared ${key}`);
}

export async function sharePosts(env) {
  const response = await env.ASSETS.fetch(new Request("https://assets.local/shared-posts.json"));
  if (!response.ok) throw new Error(`shared-posts.json answered ${response.status}`);

  const pending = [];
  for (const { id, date, text, media } of await response.json()) {
    if (Date.now() - Date.parse(date) > MAX_AGE) continue;
    for (const network of Object.keys(text)) {
      const key = `${network}:${id}`;
      const content = JSON.stringify([text[network], media]);
      const sent = await env.SHARED_POSTS.get(key, "json");
      if (sent && !(sent.state === "failed" && sent.content !== content)) continue;
      pending.push({ key, network, text: text[network], media, content });
    }
  }
  if (!pending.length) return;
  if (!env.BUFFER_API_KEY) throw new Error("BUFFER_API_KEY isn't set, so nothing was shared.");

  // Oldest first, and one that fails doesn't hold up the rest.
  const channels = await findChannels(env);
  const errors = [];
  for (const post of pending.reverse()) {
    try {
      await send(post, channels, env);
    } catch (error) {
      errors.push(`${post.key}: ${error.message}`);
    }
  }
  if (errors.length) throw new Error(`Not shared: ${errors.join("; ")}`);
}
