// One-time interactive login: Telegram code, then WhatsApp QR / pairing code.
const on = (v) => v !== "0" && v !== "false" && v !== "";
const only = process.argv[2]; // "tg" | "wa" | undefined (both)
if (on(process.env.TELEGRAM ?? "1") && only !== "wa") {
  console.log("\n=== Telegram ===");
  await (await import("./telegram.js")).loginTelegram();
}
if (on(process.env.WHATSAPP ?? "1") && only !== "tg") {
  console.log("\n=== WhatsApp ===");
  await (await import("./whatsapp.js")).loginWhatsApp();
}
process.exit(0);
