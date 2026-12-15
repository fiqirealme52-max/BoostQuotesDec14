import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const STATUS_LINK = /^https:\/\/(?:x\.com|twitter\.com)\/([A-Za-z0-9_]+)\/status\/\d+$/;

function bail(reason: string): never {
  console.error(`error: ${reason}`);
  process.exit(1);
}

const botFolder = process.env.MAKEFUN_BOT_DIR ?? "/bot";
const outFolder = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const sourcePath = join(botFolder, "POSTS.json");

let rawBytes: Buffer;
try {
  rawBytes = readFileSync(sourcePath);
} catch {
  bail(`could not read POSTS.json at ${sourcePath} — check MAKEFUN_BOT_DIR points to the folder containing it`);
}

let payload: unknown;
try {
  payload = JSON.parse(rawBytes.toString("utf8"));
} catch {
  bail("POSTS.json is not valid JSON");
}

if (typeof payload !== "object" || payload === null || Array.isArray(payload)) {
  bail("POSTS.json must be a JSON object");
}

const links = (payload as Record<string, unknown>).posts;
if (!Array.isArray(links) || links.length < 1 || links.length > 4) {
  bail("posts must be an array with 1 to 4 entries");
}

const seen = new Set<string>();
let owner: string | null = null;

for (const entry of links) {
  if (typeof entry !== "string") {
    bail("every post must be a string URL");
  }
  const matched = STATUS_LINK.exec(entry);
  if (matched === null) {
    bail(`not a valid X status URL: ${entry}`);
  }
  if (seen.has(entry)) {
    bail(`duplicate post URL: ${entry}`);
  }
  seen.add(entry);
  const handle = matched[1].toLowerCase();
  if (owner === null) {
    owner = handle;
  } else if (handle !== owner) {
    bail("all posts must belong to the same handle");
  }
}

mkdirSync(outFolder, { recursive: true });
writeFileSync(join(outFolder, "POSTS.json"), rawBytes);
console.log(`OK: copied ${links.length} post(s) from @${owner} to ${join(outFolder, "POSTS.json")}`);
