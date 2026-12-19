// Telegram personal account (MTProto via GramJS).
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline/promises";
import { TelegramClient, Api } from "telegram";
import bigInt from "big-integer";
import { StringSession } from "telegram/sessions/index.js";
import { NewMessage } from "telegram/events/index.js";
import { DATA, meta } from "./store.js";
import { channels, ensureChat, incoming, clientCommand, selfCommand, ownerWrote, isBotText, chatKey, esc } from "./core.js";

const SESSION = path.join(DATA, "tg.session");
const LEADS_TO = process.env.LEADS_TO || "me";
const log = (...a) => console.log(new Date().toISOString(), "[tg]", ...a);

function makeClient() {
  const session = new StringSession(fs.existsSync(SESSION) ? fs.readFileSync(SESSION, "utf8").trim() : "");
  const client = new TelegramClient(session, Number(process.env.TG_API_ID), process.env.TG_API_HASH, {
    connectionRetries: 10, deviceModel: "BaliLocal", systemVersion: "Linux", appVersion: "1.0",
  });
  client.setLogLevel("error");
  return client;
}

export async function loginTelegram() {
  const client = makeClient();
  const tty = process.stdin.isTTY;
  const rl = tty ? readline.createInterface({ input: process.stdin, output: process.stdout }) : null;
  // Without a terminal (remote setup) the code is read from data/tg.code once someone writes it there.
  const fromFile = async (name, label) => {
    const f = path.join(DATA, name);
    console.log(`Жду ${label}: запишите его в ${f}`);
    for (let i = 0; i < 600; i++) {
      if (fs.existsSync(f)) { const v = fs.readFileSync(f, "utf8").trim(); fs.rmSync(f); if (v) return v; }
      await new Promise((r) => setTimeout(r, 1000));
    }
    throw new Error("timeout waiting for " + label);
  };
  await client.start({
    phoneNumber: process.env.PHONE,
    phoneCode: () => (tty ? rl.question("Код из Telegram: ") : fromFile("tg.code", "код из Telegram")),
    password: () => (tty ? rl.question("Пароль двухэтапной проверки: ") : fromFile("tg.password", "пароль двухэтапной проверки")),
    onError: (e) => console.error(e.message),
  });
  rl?.close();
  fs.writeFileSync(SESSION, client.session.save(), { mode: 0o600 });
  const me = await client.getMe();
  console.log(`Telegram: вошли как ${me.firstName} (+${me.phone})`);
  await client.disconnect();
}

export async function startTelegram() {
  if (!fs.existsSync(SESSION)) throw new Error("Telegram not logged in: run npm run login");
  const client = makeClient();
  await client.connect();
  if (!(await client.checkAuthorization())) throw new Error("Telegram session expired: run npm run login");
  const me = await client.getMe();
  await client.getDialogs({ limit: 200 }).catch(() => {}); // fill the entity cache so we can write to known chats after a restart
  const peers = new Map();
  const peer = async (id) => peers.get(id) || client.getInputEntity(bigInt(id));

  channels.tg = {
    async send(id, text) { await client.sendMessage(await peer(id), { message: text, linkPreview: false }); },
    async typing(id) { await client.invoke(new Api.messages.SetTyping({ peer: await peer(id), action: new Api.SendMessageTypingAction() })); },
    async read(id, msgId) { await client.markAsRead(await peer(id), msgId); },
    async notifyOwner(html) { await client.sendMessage(LEADS_TO, { message: html, parseMode: "html", linkPreview: false }); },
    async sendOwnerPhotos(photos, chat) {
      for (const p of photos) {
        if (p.tg) await client.forwardMessages(LEADS_TO, { messages: [p.tg], fromPeer: await peer(chat.id) });
        else if (p.file) await client.sendFile(LEADS_TO, { file: p.file, caption: chat.name || "" });
      }
    },
    // WhatsApp photos can also be delivered to the owner through Telegram.
    async sendFileToOwner(file, caption) { await client.sendFile(LEADS_TO, { file, caption }); },
  };

  client.addEventHandler(async (event) => {
    try {
      const msg = event.message;
      if (!event.isPrivate) return;
      const id = String(msg.chatId);
      const text = msg.message || "";
      if (msg.out) {
        if (id === String(me.id)) { // Saved Messages
          const r = selfCommand(text);
          if (r) await msg.reply({ message: r });
          return;
        }
        if (text.startsWith(".") && (await clientCommand(chatKey("tg", id), text))) { await msg.delete({ revoke: true }).catch(() => {}); return; }
        if (isBotText(chatKey("tg", id), text)) return;
        ownerWrote(chatKey("tg", id), text);
        return;
      }
      if (msg.date * 1000 < Date.now() - 15 * 60e3) return; // never answer old messages
      const sender = await msg.getSender();
      if (!sender || sender.className !== "User" || sender.bot || sender.self || sender.contact || sender.mutualContact || sender.verified || sender.support || sender.scam || sender.fake || String(sender.id) === "777000") return;
      peers.set(id, await msg.getInputChat());

      let isNew = true;
      const key = chatKey("tg", id);
      if (!(await import("./store.js")).getChat(key)) {
        const prev = await client.getMessages(peers.get(id), { limit: 20, offsetId: msg.id });
        isNew = !prev.some((m) => m.out || m.date * 1000 < meta().installedAt);
      }
      const name = [sender.firstName, sender.lastName].filter(Boolean).join(" ");
      const contact = [sender.username ? "@" + sender.username : "", sender.phone ? "+" + sender.phone : "", `<a href="tg://user?id=${sender.id}">открыть чат</a>`].filter(Boolean).join(" · ");
      const chat = ensureChat("tg", id, { name: esc(name), contact }, isNew);

      const item = { text, readRef: msg.id };
      const isImage = msg.photo || (msg.document && /^image\//.test(msg.document.mimeType || ""));
      if (isImage) item.photo = { tg: msg.id };
      else if (msg.voice || msg.audio) item.media = "voice";
      else if (msg.video || msg.videoNote) item.media = "video";
      else if (msg.document) item.media = "file";
      else if (!text) return; // stickers, service messages
      await incoming(chat, item);
    } catch (e) {
      log("event error", e.stack || e.message);
    }
  }, new NewMessage({}));

  log(`running as ${me.firstName} (+${me.phone}), leads -> ${LEADS_TO}`);
  return client;
}
