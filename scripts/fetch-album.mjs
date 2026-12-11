// Reads one public YouTube Music album (a playlist) and writes data/album.json (album name + tracks).
// Runs in GitHub Actions (Node 20+). The phone's browser can't read YouTube directly.
import { readFile, writeFile, mkdir } from "node:fs/promises";

const PLAYLIST = process.env.PLAYLIST_ID;
const OUT = "data/album.json";
if (!/^[\w-]{10,60}$/.test(PLAYLIST || "")) throw new Error("Bad playlist id");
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

function findTitle(n) {
  if (!n || typeof n !== "object") return "";
  if (n.playlistMetadataRenderer && n.playlistMetadataRenderer.title) return n.playlistMetadataRenderer.title;
  for (const v of Object.values(n)) { const t = findTitle(v); if (t) return t; }
  return "";
}
const first = await browse({ browseId: "VL" + PLAYLIST });
const album = findTitle(first).replace(/^Album\s*-\s*/i, "").trim();
const ids = await playlistIds();
if (!ids.length) throw new Error("No tracks found. Is the album link public?");
const tracks = [];
for (const id of ids.slice(0, 60)) { const s = await meta(id); if (s) tracks.push(s); }
await mkdir("data", { recursive: true });
await writeFile(OUT, JSON.stringify({ id: PLAYLIST, album, tracks }, null, 1) + "\n");
console.log("Album:", album, tracks.length, "tracks");
