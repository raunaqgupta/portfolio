// npm test. Runs the sender against a stand-in for Buffer: nothing is posted.
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { sharePosts } from "./sharePosts.js";

let posts, records, sent, uploads, answer, env;

beforeEach(() => {
  posts = [];
  records = new Map();
  sent = [];
  uploads = [];
  answer = () => ({ post: { id: "post" } });
  env = {
    BUFFER_API_KEY: "key",
    ASSETS: { fetch: async () => Response.json(posts) },
    SHARED_POSTS: {
      get: async (key) => JSON.parse(records.get(key) ?? "null"),
      put: async (key, value) => void records.set(key, value),
    },
  };
  globalThis.fetch = async (url, { body }) => {
    const { query, variables, ...rest } = JSON.parse(body);
    if (url.startsWith("https://uploads.buffer.com")) {
      uploads.push(rest.url);
      return Response.json({ id: "asset", status: "ready" });
    }
    if (query.includes("account")) return Response.json({ data: { account: { organizations: [{ id: "org" }] } } });
    if (query.includes("channels")) {
      const channels = [{ id: "L", service: "linkedin" }, { id: "T", service: "twitter" }];
      return Response.json({ data: { channels } });
    }
    sent.push(variables.input);
    return Response.json({ data: { createPost: answer() } });
  };
});

const note = (id, text, { date = new Date().toISOString(), media = [] } = {}) => ({ id, date, text, media });

test("sends each network its text and media, once", async () => {
  posts = [note("a", { linkedin: "long", x: "short" }, { media: [{ type: "video", url: "https://example.com/v.mp4" }] })];
  await sharePosts(env);
  const byChannel = Object.fromEntries(sent.map((input) => [input.channelId, input]));
  assert.equal(byChannel.L.text, "long");
  assert.equal(byChannel.T.text, "short");
  assert.deepEqual(byChannel.T.assets, [{ video: { id: "asset" } }]);
  assert.deepEqual(uploads, ["https://example.com/v.mp4", "https://example.com/v.mp4"]);

  posts[0].text.x = "edited";
  await sharePosts(env);
  assert.equal(sent.length, 2);
});

test("leaves out old notes", async () => {
  posts = [note("old", { x: "text" }, { date: "2026-01-15T00:00:00Z" })];
  await sharePosts(env);
  assert.equal(sent.length, 0);
});

test("never retries when Buffer's answer is lost", async () => {
  posts = [note("lost", { x: "text" })];
  answer = () => { throw new Error("network"); };
  await assert.rejects(sharePosts(env), /network/);
  await sharePosts(env);
  assert.equal(sent.length, 1);
});

test("retries a post Buffer turned down only once it changes", async () => {
  posts = [note("bad", { x: "text" })];
  answer = () => ({ message: "Too long" });
  await assert.rejects(sharePosts(env), /Too long/);
  answer = () => ({ post: { id: "post" } });
  await sharePosts(env);
  assert.equal(sent.length, 1);
  posts[0].text.x = "fixed";
  await sharePosts(env);
  assert.equal(sent.length, 2);
});

test("without a key, records nothing and fails only when there's something to send", async () => {
  delete env.BUFFER_API_KEY;
  await sharePosts(env);
  posts = [note("later", { x: "text" })];
  await assert.rejects(sharePosts(env), /BUFFER_API_KEY/);
  assert.equal(records.size, 0);
});
