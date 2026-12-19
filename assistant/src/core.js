// Messenger-independent logic: filters, anti-ban pacing, queueing, owner commands, bookings, reminders.
import { getChat, saveChat, allChats, meta, setMeta, jobs, saveJobs, addJob } from "./store.js";
import { think, fixed, refCode, PLAN, PRICE, availableDays } from "./brain.js";

export const channels = {}; // "tg" | "wa" -> adapter { send(id,text), typing(id), read(id,ref), notifyOwner(html, text), sendOwnerPhotos(photos, chat) }
const log = (...a) => console.log(new Date().toISOString(), ...a);

// ---------------------------------------------------------------- pacing (global, all chats)
const sentAt = [];
async function throttle() {
  for (;;) {
    const now = Date.now();
    while (sentAt.length && now - sentAt[0] > 60e3) sentAt.shift();
    if (sentAt.length < 20 && (!sentAt.length || now - sentAt[sentAt.length - 1] >= 2000)) { sentAt.push(now); return; }
    await sleep(1000 + Math.random() * 1000);
  }
}
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rand = (a, b) => a + Math.random() * (b - a);

export function paused() { const m = meta(); return m.paused || (m.pausedUntil || 0) > Date.now(); }

// Remember what the assistant itself sent, to tell it apart from the owner typing by hand.
const botTexts = new Map(); // key -> Set of texts
export function isBotText(key, text) { return botTexts.get(key)?.has((text || "").trim()); }

export async function sendToClient(chat, text, { typing = true } = {}) {
  if (!text) return;
  const ch = channels[chat.channel];
  if (!ch) return;
  await throttle();
  if (!botTexts.has(chat.key)) botTexts.set(chat.key, new Set());
  botTexts.get(chat.key).add(text.trim());
  if (typing) {
    await ch.typing(chat.id).catch(() => {});
    await sleep(Math.min(1500 + text.length * 30, 9000) * rand(0.8, 1.25));
  }
  try {
    await ch.send(chat.id, text);
  } catch (e) {
    const wait = e.seconds || e.data?.retry_after; // Telegram FloodWait
    if (wait) { log("flood wait", wait); await sleep((wait + 5) * 1000); await ch.send(chat.id, text); return; }
    if (/PEER_FLOOD/.test(String(e.message || e.errorMessage))) {
      setMeta({ pausedUntil: Date.now() + 6 * 3600e3 });
      await notifyOwner("⚠️ Telegram ограничил аккаунт (PEER_FLOOD). Помощник на паузе 6 часов, отвечайте вручную.");
    }
    throw e;
  }
}

export async function notifyOwner(html) {
  const ch = channels.tg || channels.wa;
  if (ch) await ch.notifyOwner(html).catch((e) => log("notifyOwner failed", e.message));
}

// ---------------------------------------------------------------- chats
export function chatKey(channel, id) { return `${channel}_${id}`; }

export function ensureChat(channel, id, info, isNew) {
  const key = chatKey(channel, id);
  let chat = getChat(key);
  if (!chat) {
    chat = { key, channel, id: String(id), mode: isNew ? "bot" : "manual", log: [], photos: [], booking: null, ...info };
    saveChat(chat);
    log("new chat", key, chat.mode);
  } else if (info) {
    Object.assign(chat, Object.fromEntries(Object.entries(info).filter(([, v]) => v)));
  }
  return chat;
}

export function setMode(key, mode) {
  const chat = getChat(key);
  if (chat && chat.mode !== mode) { chat.mode = mode; saveChat(chat); log(key, "->", mode); }
}

// The owner typed something by hand in a client's chat: the assistant goes quiet there,
// and the text is kept in the history so the assistant knows about it if switched back on.
export function ownerWrote(key, text) {
  const chat = getChat(key);
  if (!chat) return;
  if (text) chat.log.push({ role: "assistant", content: [{ type: "text", text }] });
  chat.mode = "manual";
  saveChat(chat);
  log(key, "owner wrote -> manual");
}

// ---------------------------------------------------------------- incoming queue
const queues = new Map(); // key -> [{text?, photo?, media?}]
const busy = new Set();
let retryWarned = false;

/** item: { text?: string, photo?: object (adapter ref), media?: "voice"|"video"|"file", readRef?: any } */
export async function incoming(chat, item) {
  if (chat.mode !== "bot" || paused()) return;
  if (!queues.has(chat.key)) queues.set(chat.key, []);
  queues.get(chat.key).push(item);
  if (busy.has(chat.key)) return;
  busy.add(chat.key);
  try {
    await sleep(rand(4000, 8000)); // read like a person, and collect bursts (two photos in a row etc.)
    const ch = channels[chat.channel];
    const last = queues.get(chat.key).at(-1);
    await ch.read(chat.id, last.readRef).catch(() => {});
    await sleep(rand(1000, 2500));
    while (queues.get(chat.key)?.length) {
      const items = queues.get(chat.key).splice(0);
      const fresh = (await import("./store.js")).getChat(chat.key);
      if (!fresh || fresh.mode !== "bot" || paused()) return;
      await handleItems(fresh, items);
    }
  } catch (e) {
    log("handle error", chat.key, e.stack || e.message);
    if (e.retryable) {
      // The model is out of limits: keep the client's messages and try again in 10 minutes.
      const left = (queues.get(chat.key) || []);
      queues.set(chat.key, [...(e.items || []), ...left]);
      if (!retryWarned) { retryWarned = true; await notifyOwner("⚠️ Лимит ИИ исчерпан, помощник повторит ответы через 10 минут. Если клиент ждёт — ответьте сами."); setTimeout(() => { retryWarned = false; }, 3 * 3600e3); }
      setTimeout(() => { const items = queues.get(chat.key)?.splice(0) || []; for (const it of items) incoming(getChat(chat.key), it); }, 10 * 60e3);
    }
  } finally {
    busy.delete(chat.key);
  }
}

async function handleItems(chat, items) {
  try { return await handleItemsInner(chat, items); } catch (e) { e.items = items; throw e; }
}
async function handleItemsInner(chat, items) {
  const blocks = [];
  for (const it of items) {
    if (it.photo) { chat.photos.push(it.photo); blocks.push({ type: "text", text: `[фото №${chat.photos.length}]` + (it.text ? " " + it.text : "") }); continue; }
    if (it.media) { blocks.push({ type: "text", text: `[клиент прислал ${it.media === "voice" ? "голосовое сообщение" : it.media === "video" ? "видео" : "файл"}, ты его не видишь]` + (it.text ? " " + it.text : "") }); continue; }
    if (it.text) blocks.push({ type: "text", text: it.text });
  }
  if (!blocks.length) return;
  const reply = await think(chat, blocks, {
    booking: (input) => createBooking(chat, input),
    owner: (reason) => callOwner(chat, reason, items),
  });
  saveChat(chat);
  const now = (await import("./store.js")).getChat(chat.key);
  if (now?.mode === "bot" && reply) await sendToClient(chat, reply);
}

function contactLine(chat) {
  return [chat.name, chat.contact].filter(Boolean).join(" · ") || chat.key;
}

async function createBooking(chat, b) {
  const days = availableDays(10);
  if (!days.includes(b.day)) return `Ошибка: день ${b.day} недоступен. Доступны: ${days.join(", ")}`;
  if (chat.photos.length < 2) return `Ошибка: получено фото ${chat.photos.length} из 2. Попроси клиента прислать фото паспорта и визы.`;
  chat.booking = { ...b, at: Date.now() };
  const taxi = { none: "не нужно", bike: "такси-мопед", car: "такси-машина" }[b.taxi];
  const card = `🆕 <b>Новая заявка</b> (${chat.channel === "tg" ? "Telegram" : "WhatsApp"})\n\n${esc(contactLine(chat))}${b.client_name ? "\nИмя: " + esc(b.client_name) : ""}\nВиза: ${esc(b.visa)}\nПрава: ${PLAN[b.licence]} · ${PRICE[b.licence].toLocaleString("ru-RU")} IDR\nДень: ${b.day}, 8:00\nТакси: ${taxi}${b.pickup ? "\nОткуда: " + esc(b.pickup) : ""}${b.notes ? "\nЗаметки: " + esc(b.notes) : ""}\n\nВ чате с клиентом: <code>.принял</code> подтвердить, <code>.выдано</code> после выдачи (через 2,5 ч попросим отзыв), любое своё сообщение — помощник замолчит.`;
  await notifyOwner(card);
  await channels[chat.channel]?.sendOwnerPhotos(chat.photos, chat).catch((e) => log("photos", e.message));
  const remindAt = Date.parse(b.day + "T10:00:00Z") - 864e5; // 18:00 Bali the evening before
  if (remindAt > Date.now()) addJob({ at: remindAt, key: chat.key, kind: "remind", day: b.day });
  return "Заявка передана менеджеру. Теперь подтверди клиенту запись.";
}

const lastCall = new Map();
async function callOwner(chat, reason, items) {
  const t = items.map((i) => i.text).filter(Boolean).join("\n");
  if (lastCall.get(chat.key) > Date.now() - 10 * 60e3) {
    await notifyOwner(`🙋 ${esc(contactLine(chat))} ещё пишет:\n${esc(t || "[медиа]")}`);
  } else {
    await notifyOwner(`🙋 <b>Нужен человек</b> (${chat.channel === "tg" ? "Telegram" : "WhatsApp"})\n${esc(contactLine(chat))}\nЧто нужно: ${esc(reason)}\n\nПоследнее сообщение:\n${esc(t || "[медиа]")}\n\nОтветьте клиенту сами в его чате — помощник там замолчит.`);
  }
  lastCall.set(chat.key, Date.now());
  return "Менеджер уведомлён. Скажи клиенту, что уточнишь и ответишь здесь же.";
}

export const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// ---------------------------------------------------------------- owner commands
/** Returns true if `text` was a command (the adapter then deletes it). */
export async function clientCommand(key, text) {
  const cmd = (text || "").trim().toLowerCase();
  const chat = getChat(key);
  if (!chat || !cmd.startsWith(".")) return false;
  const day = chat.booking?.day || "";
  if (cmd === ".стоп" || cmd === ".stop") setMode(key, "manual");
  else if (cmd === ".бот" || cmd === ".bot") setMode(key, "bot");
  else if (cmd === ".принял" || cmd === ".ok") {
    const t = fixed("confirmed", chat, day);
    chat.log.push({ role: "assistant", content: [{ type: "text", text: t }] }); saveChat(chat);
    await sendToClient(chat, t, { typing: false });
  } else if (cmd === ".выдано" || cmd === ".done") {
    chat.issued = Date.now(); saveChat(chat);
    addJob({ at: Date.now() + 2.5 * 3600e3, key, kind: "review" });
  } else if (cmd === ".заново" || cmd === ".reset") {
    Object.assign(chat, { log: [], photos: [], booking: null, mode: "bot" }); saveChat(chat);
  } else return false;
  log(key, "command", cmd);
  return true;
}

/** Commands in Telegram "Избранное" / WhatsApp chat with yourself. Returns reply text or null. */
export function selfCommand(text) {
  const cmd = (text || "").trim().toLowerCase();
  if (cmd === ".пауза") { setMeta({ paused: true }); return "Помощник на паузе во всех чатах. Включить: .старт"; }
  if (cmd === ".старт") { setMeta({ paused: false, pausedUntil: 0 }); return "Помощник снова отвечает."; }
  if (cmd === ".статус") {
    const chats = allChats();
    return `${paused() ? "⏸ пауза" : "▶️ работает"}\nЧатов с помощником: ${chats.filter((c) => c.mode === "bot").length}\nЗаявок: ${chats.filter((c) => c.booking).length}\nЗапланировано сообщений: ${jobs().length}`;
  }
  return null;
}

// ---------------------------------------------------------------- scheduler
export function startScheduler() {
  setInterval(async () => {
    const due = jobs().filter((j) => j.at <= Date.now());
    if (!due.length) return;
    saveJobs(jobs().filter((j) => j.at > Date.now()));
    for (const j of due) {
      const chat = getChat(j.key);
      if (!chat) continue;
      const t = j.kind === "remind" ? fixed("remind", chat, j.day) : fixed("review", chat, process.env.REVIEW_URL || "", refCode(chat.key));
      chat.log.push({ role: "assistant", content: [{ type: "text", text: t }] }); saveChat(chat);
      await sendToClient(chat, t).catch((e) => log("job failed", e.message));
    }
  }, 60e3);
}
