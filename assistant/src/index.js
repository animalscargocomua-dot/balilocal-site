// Entry point: starts Telegram and/or WhatsApp and the reminder scheduler.
import { startScheduler } from "./core.js";

const on = (v) => v !== "0" && v !== "false" && v !== "";
const log = (...a) => console.log(new Date().toISOString(), ...a);

if (!process.env.ANTHROPIC_API_KEY && !process.env.GROQ_API_KEY) { console.error("Set GROQ_API_KEY or ANTHROPIC_API_KEY in .env"); process.exit(1); }
let started = 0;
if (on(process.env.TELEGRAM ?? "1")) {
  try { await (await import("./telegram.js")).startTelegram(); started++; } catch (e) { log("Telegram not started:", e.message); }
}
if (on(process.env.WHATSAPP ?? "1")) {
  try { await (await import("./whatsapp.js")).startWhatsApp(); started++; } catch (e) { log("WhatsApp not started:", e.message); }
}
if (!started) { log("Nothing started. Run: npm run login"); process.exit(1); }
startScheduler();
log("BaliLocal assistant is running");
process.on("unhandledRejection", (e) => log("unhandled", e?.stack || e));
