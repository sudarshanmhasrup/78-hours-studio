// Reads the public YouTube playlist and writes data/playlist.json (videoId, title, artist).
// Runs in GitHub Actions (Node 20+). The phone's browser can't read YouTube directly.
import { readFile, writeFile, mkdir } from "node:fs/promises";

const PLAYLIST = process.env.PLAYLIST_ID || "PLAMB__mjd5RU";
const OUT = "data/playlist.json";
const API = "https://www.youtube.com/youtubei/v1/browse?prettyPrint=false";
const CONTEXT = { client: { clientName: "WEB", clientVersion: "2.20241201.00.00", hl: "en" } };

// Only real playlist entries: video "lockups" (the playlist's own rows) and the old
// playlistVideoRenderer. The page also holds recommended videos, which must not be picked up.
// Page-turning tokens are only followed from the playlist's own continuation item.
function walk(node, ids, tokens, inCont) {
  if (Array.isArray(node)) { node.forEach((n) => walk(n, ids, tokens, inCont)); return; }
  if (!node || typeof node !== "object") return;
  for (const [k, v] of Object.entries(node)) {
    if (k === "playlistVideoRenderer" && v && /^[\w-]{11}$/.test(v.videoId || "")) ids.push(v.videoId);
    else if (k === "lockupViewModel" && v && v.contentType === "LOCKUP_CONTENT_TYPE_VIDEO" && /^[\w-]{11}$/.test(v.contentId || "")) ids.push(v.contentId);
    else if (k === "continuationCommand" && v && v.token) { if (inCont) tokens.push(v.token); }
    else walk(v, ids, tokens, inCont || k === "continuationItemRenderer");
  }
}

async function browse(body) {
  const r = await fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ context: CONTEXT, ...body }) });
  if (!r.ok) throw new Error("browse " + r.status);
  return r.json();
}

// Debug: which object types carry a video id, so the right ones can be picked.
function probe(node, path, out) {
  if (Array.isArray(node)) { node.forEach((n) => probe(n, path, out)); return; }
  if (!node || typeof node !== "object") return;
  for (const [k, v] of Object.entries(node)) {
    if (v && typeof v === "object" && !Array.isArray(v) && (typeof v.videoId === "string" || typeof v.contentId === "string")) {
      const id = v.videoId || v.contentId;
      const key = path + ">" + k;
      (out[key] = out[key] || []).push(id + (v.contentType ? ":" + v.contentType : ""));
    }
    probe(v, path + ">" + k, out);
  }
}

async function playlistIds() {
  const seen = new Set(), order = [], used = new Set();
  let queue = [{ browseId: "VL" + PLAYLIST }];
  for (let page = 0; page < 60 && queue.length; page++) {
    const ids = [], tokens = [];
    walk(await browse(queue.shift()), ids, tokens, false);
    let fresh = 0;
    for (const id of ids) if (!seen.has(id)) { seen.add(id); order.push(id); fresh++; }
    if (!fresh && page > 0) continue;
    for (const t of tokens) if (!used.has(t)) { used.add(t); queue.push({ continuation: t }); }
  }
  return order;
}

async function meta(id) {
  const r = await fetch("https://www.youtube.com/oembed?format=json&url=" + encodeURIComponent("https://www.youtube.com/watch?v=" + id));
  if (!r.ok) return null;
  const j = await r.json();
  return { videoId: id, title: j.title || "", artist: (j.author_name || "").replace(/\s*-\s*Topic$/i, "").replace(/VEVO$/i, "") };
}

const old = await readFile(OUT, "utf8").then(JSON.parse).catch(() => ({ songs: [] }));
const known = new Map(old.songs.map((s) => [s.videoId, s]));
const ids = await playlistIds();
if (!ids.length) {
  const out = {}; probe(await browse({ browseId: "VL" + PLAYLIST }), "", out);
  for (const [k, v] of Object.entries(out)) console.log("PROBE", k.slice(-120), v.length, v.slice(0, 3).join(","));
  throw new Error("No songs found. Is the playlist public?");
}
const songs = [];
for (const id of ids) {
  const s = known.get(id) || (await meta(id));
  if (s) songs.push(s);
}
await mkdir("data", { recursive: true });
const same = JSON.stringify(songs) === JSON.stringify(old.songs);
const updated = same && old.updated ? old.updated : new Date().toISOString().slice(0, 10);
await writeFile(OUT, JSON.stringify({ playlistId: PLAYLIST, updated, songs }, null, 2) + "\n");
console.log(`${songs.length} songs`);
