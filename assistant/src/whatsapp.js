// WhatsApp on the same number as a linked device (Baileys, no browser needed).
import fs from "node:fs";
import path from "node:path";
import pino from "pino";
import qrcode from "qrcode-terminal";
import makeWASocket, {
  useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion, downloadMediaMessage,
  isJidGroup, isJidBroadcast, isJidNewsletter, isJidStatusBroadcast, jidNormalizedUser, Browsers,
} from "@whiskeysockets/baileys";
import { DATA, getChat, saveChat } from "./store.js";
import { channels, ensureChat, incoming, clientCommand, selfCommand, ownerWrote, isBotText, chatKey, sleep, esc } from "./core.js";

const AUTH = path.join(DATA, "wa-auth");
const MEDIA = path.join(DATA, "media");
fs.mkdirSync(MEDIA, { recursive: true });
const log = (...a) => console.log(new Date().toISOString(), "[wa]", ...a);
const logger = pino({ level: "silent" });

const textOf = (m) => m?.conversation || m?.extendedTextMessage?.text || m?.imageMessage?.caption || m?.videoMessage?.caption || m?.documentMessage?.caption || "";
const unwrap = (m) => m?.ephemeralMessage?.message || m?.viewOnceMessage?.message || m?.viewOnceMessageV2?.message || m?.documentWithCaptionMessage?.message || m;

async function socket(onQr) {
  const { state, saveCreds } = await useMultiFileAuthState(AUTH);
  const { version } = await fetchLatestBaileysVersion().catch(() => ({ version: undefined }));
  const sock = makeWASocket({ version, auth: state, logger, browser: Browsers.macOS("Desktop"), markOnlineOnConnect: false, syncFullHistory: false });
  sock.ev.on("creds.update", saveCreds);
  if (onQr) sock.ev.on("connection.update", (u) => u.qr && onQr(u.qr, sock));
  return sock;
}

/** One-time linking: prints a QR code and an 8-character pairing code, waits until linked. */
export async function loginWhatsApp() {
  let paired = false;
  for (let attempt = 0; attempt < 5; attempt++) {
    let askedCode = false;
    const sock = await socket(async (qr) => {
      console.log("\nWhatsApp → Настройки → Связанные устройства → Привязка устройства → отсканируйте QR:");
      qrcode.generate(qr, { small: true });
      if (!askedCode && !sock.authState.creds.registered) {
        askedCode = true;
        const code = await sock.requestPairingCode(process.env.PHONE.replace(/\D/g, "")).catch(() => null);
        if (code) { console.log(`Или «Привязать по номеру телефона» и введите код: ${code}\n`); fs.writeFileSync(path.join(DATA, "wa-pairing-code.txt"), code + "\n"); }
      }
    });
    const result = await new Promise((resolve) => {
      sock.ev.on("connection.update", ({ connection, lastDisconnect }) => {
        if (connection === "open") resolve("open");
        if (connection === "close") resolve(lastDisconnect?.error?.output?.statusCode);
      });
    });
    if (result === "open") { paired = true; await sleep(8000); sock.end(undefined); break; }
    if (result === DisconnectReason.loggedOut) { console.log("WhatsApp отклонил вход, пробуем снова"); fs.rmSync(AUTH, { recursive: true, force: true }); }
    await sleep(2000); // restartRequired after pairing is normal: reconnect with saved creds
  }
  console.log(paired ? "WhatsApp: устройство привязано" : "WhatsApp: не удалось привязать");
  return paired;
}

export async function startWhatsApp() {
  if (!fs.existsSync(path.join(AUTH, "creds.json"))) throw new Error("WhatsApp not linked: run npm run login");
  const sentIds = new Set();
  let sock;
  let selfJid = "";

  channels.wa = {
    async send(id, text) { const r = await sock.sendMessage(id, { text }); if (r?.key?.id) sentIds.add(r.key.id); },
    async typing(id) { await sock.sendPresenceUpdate("composing", id); },
    async read(id, key) { if (key) await sock.readMessages([key]); await sock.sendPresenceUpdate("paused", id).catch(() => {}); },
    async notifyOwner(html) { const r = await sock.sendMessage(selfJid, { text: html.replace(/<[^>]+>/g, "") }); if (r?.key?.id) sentIds.add(r.key.id); },
    async sendOwnerPhotos(photos, chat) {
      for (const p of photos) {
        if (!p.file || !fs.existsSync(p.file)) continue;
        if (channels.tg?.sendFileToOwner) await channels.tg.sendFileToOwner(p.file, chat.name || chat.contact || "");
        else { const r = await sock.sendMessage(selfJid, { image: fs.readFileSync(p.file), caption: chat.name || "" }); if (r?.key?.id) sentIds.add(r.key.id); }
      }
    },
  };

  const connect = async () => {
    sock = await socket();
    sock.ev.on("connection.update", ({ connection, lastDisconnect }) => {
      if (connection === "open") { selfJid = jidNormalizedUser(sock.user.id); log("connected as", selfJid); }
      if (connection === "close") {
        const code = lastDisconnect?.error?.output?.statusCode;
        if (code === DisconnectReason.loggedOut) { log("logged out from the phone: run npm run login again"); return; }
        log("disconnected", code, "- reconnecting");
        setTimeout(connect, 5000);
      }
    });

    // Chats that already existed when the device was linked are the owner's: the assistant never answers there.
    sock.ev.on("messaging-history.set", ({ chats }) => {
      for (const c of chats || []) {
        if (!c.id || isJidGroup(c.id)) continue;
        if (!getChat(chatKey("wa", c.id))) saveChat({ key: chatKey("wa", c.id), channel: "wa", id: c.id, mode: "manual", log: [], photos: [], booking: null });
      }
    });

    sock.ev.on("messages.upsert", async ({ messages, type }) => {
      if (type !== "notify" && type !== "append") return;
      for (const m of messages) {
        try { await onMessage(m, type); } catch (e) { log("message error", e.stack || e.message); }
      }
    });
  };

  const onMessage = async (m, type) => {
    const jid = m.key?.remoteJid;
    if (!jid || isJidGroup(jid) || isJidBroadcast(jid) || isJidNewsletter(jid) || isJidStatusBroadcast(jid)) return;
    const body = unwrap(m.message);
    if (!body || body.protocolMessage || body.reactionMessage) return;
    const text = textOf(body);
    const key = chatKey("wa", jid);

    if (m.key.fromMe) {
      if (sentIds.has(m.key.id)) return;
      if (jid === selfJid || jidNormalizedUser(jid) === selfJid) { // chat with yourself
        const r = selfCommand(text);
        if (r) { const s = await sock.sendMessage(jid, { text: r }); if (s?.key?.id) sentIds.add(s.key.id); }
        return;
      }
      if (text.startsWith(".") && (await clientCommand(key, text))) { await sock.sendMessage(jid, { delete: m.key }).catch(() => {}); return; }
      if (isBotText(key, text)) return;
      if (getChat(key)) ownerWrote(key, text);
      else saveChat({ key, channel: "wa", id: jid, mode: "manual", log: [], photos: [], booking: null });
      return;
    }
    if (type !== "notify") return;
    const ts = Number(m.messageTimestamp || 0) * 1000;
    if (ts && ts < Date.now() - 15 * 60e3) return;

    const phoneJid = m.key.remoteJidAlt || m.key.senderPn || (jid.endsWith("@s.whatsapp.net") ? jid : "");
    const digits = phoneJid ? phoneJid.split("@")[0].split(":")[0] : "";
    const contact = digits ? `+${digits} · https://wa.me/${digits}` : "WhatsApp";
    const chat = ensureChat("wa", jid, { name: esc(m.pushName || ""), contact }, true);

    const item = { text, readRef: m.key };
    if (body.imageMessage || (body.documentMessage && /^image\//.test(body.documentMessage.mimetype || ""))) {
      const buf = await downloadMediaMessage(m, "buffer", {}, { logger, reuploadRequest: sock.updateMediaMessage }).catch(() => null);
      const file = path.join(MEDIA, `${m.key.id}.jpg`);
      if (buf) fs.writeFileSync(file, buf, { mode: 0o600 });
      item.photo = { file: buf ? file : null };
    } else if (body.audioMessage) item.media = "voice";
    else if (body.videoMessage || body.ptvMessage) item.media = "video";
    else if (body.documentMessage) item.media = "file";
    else if (!text) return;
    await incoming(chat, item);
  };

  await connect();
}
