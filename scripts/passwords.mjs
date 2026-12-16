#!/usr/bin/env node
// Manages the passwords for the project pages under /portfolio/ (#365): the
// PASSWORDS KV namespace that workers/portfolioGate.js reads. Uses wrangler,
// so sign in first (`npx wrangler login`).
//
//   npm run passwords -- add <label> [--expires YYYY-MM-DD] [--password <password>]
//   npm run passwords -- list
//   npm run passwords -- revoke <label>
//
// `add` prints a generated password unless one is given; share it with the
// person the label names. A date-only --expires runs to the end of that day
// (UTC). `revoke` deletes the label's password, which also ends the sessions
// it started within a minute. Add --local to work on `wrangler dev`'s local
// KV instead of the deployed namespace.
import { execFileSync } from "node:child_process";
import { randomInt } from "node:crypto";
import { passwordKey } from "../workers/portfolioGate.js";

const args = process.argv.slice(2);
const flags = new Map();
const positional = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === "--local") flags.set("local", true);
  else if (args[i].startsWith("--")) flags.set(args[i].slice(2), args[++i]);
  else positional.push(args[i]);
}
const [command, label] = positional;
const where = flags.get("local") ? "--local" : "--remote";

function wrangler(...rest) {
  return execFileSync("npx", ["wrangler", "kv", ...rest, "--binding", "PASSWORDS", where], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
  });
}

function entries() {
  const keys = JSON.parse(wrangler("key", "list", "--prefix", "pw:"));
  return keys.map(({ name, metadata }) => ({ key: name, ...metadata }));
}

// 4 groups of 5 from 31 characters that are hard to confuse: ~99 bits.
function generate() {
  const alphabet = "abcdefghjkmnpqrstuvwxyz23456789";
  const group = () => Array.from({ length: 5 }, () => alphabet[randomInt(alphabet.length)]).join("");
  return [group(), group(), group(), group()].join("-");
}

function expiry(value) {
  if (!value) return undefined;
  const iso = /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T23:59:59Z` : value;
  if (Number.isNaN(Date.parse(iso))) throw new Error(`Not a date: ${value}`);
  return new Date(iso).toISOString();
}

function usage() {
  console.error("Usage: npm run passwords -- add <label> [--expires YYYY-MM-DD] [--password <password>] | list | revoke <label> [--local]");
  process.exit(1);
}

if (command === "add") {
  if (!label) usage();
  if (entries().some((entry) => entry.label === label)) {
    throw new Error(`"${label}" already has a password; revoke it first.`);
  }
  const password = flags.get("password") ?? generate();
  const entry = { label, expires: expiry(flags.get("expires")), created: new Date().toISOString() };
  const json = JSON.stringify(entry);
  wrangler("key", "put", await passwordKey(password.trim()), json, "--metadata", json);
  console.log(`Added "${label}"${entry.expires ? `, expires ${entry.expires}` : ""}.`);
  console.log(`Password: ${password}`);
} else if (command === "list") {
  const list = entries();
  if (!list.length) console.log("No passwords.");
  for (const entry of list) {
    const expired = entry.expires && Date.parse(entry.expires) <= Date.now();
    console.log(
      `${entry.label}\t${entry.expires ? `expires ${entry.expires}${expired ? " (expired)" : ""}` : "no expiry"}\tcreated ${entry.created ?? "?"}`,
    );
  }
} else if (command === "revoke") {
  if (!label) usage();
  const matches = entries().filter((entry) => entry.label === label);
  if (!matches.length) throw new Error(`No password labelled "${label}".`);
  for (const { key } of matches) wrangler("key", "delete", key);
  console.log(`Revoked "${label}".`);
} else {
  usage();
}
