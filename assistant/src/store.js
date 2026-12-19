// Tiny JSON-file store: one file per chat, plus meta and scheduled jobs.
import fs from "node:fs";
import path from "node:path";

export const DATA = process.env.DATA_DIR || path.resolve("data");
const CHATS = path.join(DATA, "chats");
fs.mkdirSync(CHATS, { recursive: true });

const safe = (key) => key.replace(/[^a-zA-Z0-9_.@-]/g, "_");
const readJson = (file, fallback) => {
  try { return JSON.parse(fs.readFileSync(file, "utf8")); } catch { return fallback; }
};
const writeJson = (file, obj) => {
  const tmp = file + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(obj, null, 1));
  fs.renameSync(tmp, file);
};

// chat: { key, channel, id, mode: "bot"|"manual", log: [{role, content}], photos: [...], booking, name, contact }
export function getChat(key) {
  return readJson(path.join(CHATS, safe(key) + ".json"), null);
}
export function saveChat(chat) {
  chat.updated = Date.now();
  writeJson(path.join(CHATS, safe(chat.key) + ".json"), chat);
}
export function allChats() {
  return fs.readdirSync(CHATS).filter((f) => f.endsWith(".json")).map((f) => readJson(path.join(CHATS, f), null)).filter(Boolean);
}

const META = path.join(DATA, "meta.json");
export function meta() { return readJson(META, {}); }
export function setMeta(patch) { writeJson(META, { ...meta(), ...patch }); }
if (!meta().installedAt) setMeta({ installedAt: Date.now() });

const JOBS = path.join(DATA, "jobs.json");
export function jobs() { return readJson(JOBS, []); }
export function saveJobs(list) { writeJson(JOBS, list); }
export function addJob(job) { saveJobs([...jobs(), job]); }
