#!/usr/bin/env python3
"""BaliLocal userbot: answers new clients in your own Telegram account (MTProto, Telethon).

Same conversation as bot/worker.js: visa -> licence -> passport and visa photos -> day -> taxi -> lead card.
Run once interactively:  python bot.py login   (asks for the code Telegram sends you)
Then as a service:       python bot.py

Owner commands, typed by you in a client's chat (the command is deleted right away):
  .стоп    bot stops answering in this chat        .бот     bot answers here again
  .принял  sends "booking confirmed"               .выдано  asks for a Google review in 2.5 hours
  .заново  starts the conversation from the beginning
In "Избранное" (Saved Messages): .пауза / .старт (all chats), .статус
If you write anything yourself in a client's chat, the bot goes quiet there automatically.
"""
from __future__ import annotations

import asyncio
import json
import logging
import os
import random
import re
import sqlite3
import sys
import time
from collections import deque
from datetime import datetime, timedelta, timezone

from telethon import TelegramClient, events, errors
from telethon.tl.types import User

from texts import PLAN, PRICE, T, detect_lang, money

BASE = os.path.dirname(os.path.abspath(__file__))
API_ID = int(os.environ.get("API_ID", "0"))
API_HASH = os.environ.get("API_HASH", "")
PHONE = os.environ.get("PHONE", "+6287768992943")
LEADS_TO = os.environ.get("LEADS_TO", "me")  # "me" = Saved Messages, or @username of the partner
REVIEW_URL = os.environ.get("REVIEW_URL", "")
DATA = os.environ.get("DATA_DIR", BASE)
BALI = timezone(timedelta(hours=8))
# Days the police do not work (public holidays, cuti bersama). Add more in .env: HOLIDAYS=2027-03-08,2027-03-09
HOLIDAYS = set(filter(None, os.environ.get("HOLIDAYS", "").split(","))) | {"2026-12-24", "2026-12-25", "2026-12-31", "2027-01-01"}

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
log = logging.getLogger("userbot")
logging.getLogger("telethon").setLevel(logging.WARNING)

client = TelegramClient(os.path.join(DATA, "account"), API_ID, API_HASH,
                        device_model="BaliLocal", system_version="Linux", app_version="1.0")

# ---------------------------------------------------------------- storage
db = sqlite3.connect(os.path.join(DATA, "userbot.db"))
db.executescript("""
create table if not exists chats(id integer primary key, mode text, state text, updated real);
create table if not exists jobs(id integer primary key autoincrement, at real, chat integer, kind text, data text);
create table if not exists meta(k text primary key, v text);
""")


def meta(k, default=None):
    r = db.execute("select v from meta where k=?", (k,)).fetchone()
    return r[0] if r else default


def set_meta(k, v):
    db.execute("insert or replace into meta values(?,?)", (k, str(v)))
    db.commit()


if not meta("installed_at"):
    set_meta("installed_at", time.time())
INSTALLED_AT = float(meta("installed_at"))


def get_chat(cid):
    r = db.execute("select mode, state from chats where id=?", (cid,)).fetchone()
    return (r[0], json.loads(r[1])) if r else (None, None)


def put_chat(cid, mode, state):
    db.execute("insert or replace into chats values(?,?,?,?)", (cid, mode, json.dumps(state, ensure_ascii=False), time.time()))
    db.commit()


def set_mode(cid, mode):
    m, s = get_chat(cid)
    put_chat(cid, mode, s or {})


def add_job(at, chat, kind, data=None):
    db.execute("insert into jobs(at,chat,kind,data) values(?,?,?,?)", (at, chat, kind, json.dumps(data or {}, ensure_ascii=False)))
    db.commit()


# ---------------------------------------------------------------- anti-ban sending
SEND_TIMES: deque = deque(maxlen=60)       # global: at most 20 messages a minute, 1 per 2 s
SENT_TEXTS: dict = {}                       # chat -> recent texts the bot sent (to tell them from your own)
SENT_IDS: set = set()


async def throttle():
    while True:
        now = time.time()
        recent = [t for t in SEND_TIMES if now - t < 60]
        if len(recent) < 20 and (not SEND_TIMES or now - SEND_TIMES[-1] >= 2):
            SEND_TIMES.append(now)
            return
        await asyncio.sleep(1 + random.random())


async def send(chat, text, typing=True):
    await throttle()
    SENT_TEXTS.setdefault(chat, deque(maxlen=20)).append(text.strip())
    if typing:
        try:
            async with client.action(chat, "typing"):
                await asyncio.sleep(min(1.5 + len(text) * 0.03, 8) * random.uniform(0.8, 1.25))
        except Exception:
            pass
    for attempt in range(2):
        try:
            m = await client.send_message(chat, text, link_preview=False, parse_mode=None)
            SENT_IDS.add(m.id)
            return m
        except errors.FloodWaitError as e:
            log.warning("FloodWait %ss, pausing", e.seconds)
            await asyncio.sleep(e.seconds + 5)
        except errors.PeerFloodError:
            log.error("PeerFlood: Telegram limits this account. Pausing all replies for 6 hours.")
            set_meta("paused_until", time.time() + 6 * 3600)
            await notify("⚠️ Telegram ограничил аккаунт (PeerFlood). Бот на паузе 6 часов, отвечайте вручную.")
            return None
    return None


async def notify(text, html=False):
    try:
        await client.send_message(LEADS_TO, text, parse_mode="html" if html else None, link_preview=False)
    except Exception as e:
        log.error("cannot write to LEADS_TO=%s: %s", LEADS_TO, e)


def paused():
    return meta("paused") == "1" or float(meta("paused_until", 0)) > time.time()


# ---------------------------------------------------------------- conversation
def menu(options, hint=None):
    lines = [f"{i}. {label}" for i, (_, label) in enumerate(options, 1)]
    return "\n".join(lines) + (f"\n\n{hint}" if hint else "")


def pick(text, options):
    t = (text or "").strip().lower().rstrip(".)")
    if not t:
        return None
    if t.isdigit():
        i = int(t)
        return options[i - 1][0] if 1 <= i <= len(options) else None
    for oid, label in options:
        lab = label.lower()
        if t == oid or lab in t or (len(t) >= 3 and t in lab):
            return oid
    words = {"tourist": r"турист|tourist|turis|b211|voa|on arrival", "kitas": r"kitas|китас", "kitap": r"kitap|китап",
             "c": r"sim\s*c\b|байк|мопед|scooter|motor", "a": r"sim\s*a\b|машин|авто|car\b|mobil", "ac": r"обе|обидв|both|kedua|a\s*\+\s*c"}
    for oid, _ in options:
        if oid in words and re.search(words[oid], t, re.I):
            return oid
    return None


def next_days(lang, n=5):
    L, out, d = T[lang], [], datetime.now(BALI)
    while len(out) < n:
        d += timedelta(days=1)
        if d.weekday() < 5 and d.strftime("%Y-%m-%d") not in HOLIDAYS:
            out.append((d.strftime("%Y-%m-%d"), f"{L['wd'][d.weekday()]} {d.day} {L['mo'][d.month - 1]}, 8:00"))
    return out


def ref_code(cid):
    h = 7
    for ch in str(cid):
        h = (h * 31 + ord(ch)) & 0xFFFFFFFF
    s, n = "", h
    while n:
        n, r = divmod(n, 36)
        s = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ"[r] + s
    return "BL" + s[:5]


def question(s):
    L = T[s["lang"]]
    st = s["step"]
    if st == "visa":
        return L["visa_q"] + "\n" + menu(L["visa"], L["pick"])
    if st == "plan":
        return L["plan_q"] + "\n" + menu(L["plans"])
    if st == "photos":
        return L["photo_wait"]
    if st == "day":
        return L["day_q"] + "\n" + menu(next_days(s["lang"]))
    if st == "taxi":
        return L["taxi_q"] + "\n" + menu(L["taxis"])
    if st == "address":
        return L["address"]
    return None


def new_state(text):
    lang = detect_lang(text)
    t = text or ""
    plan = "ac" if re.search(r"a\s*\+\s*c|обе|обидв|both|kedua", t, re.I) else "c" if re.search(r"sim\s*c\b", t, re.I) else "a" if re.search(r"sim\s*a\b", t, re.I) else None
    return {"lang": lang, "step": "visa", "plan": plan, "photos": [], "visa": None, "day": None, "day_label": None,
            "taxi": None, "address": None, "ref": None, "unknown": 0}


async def handle(chat, sender, msg, s):
    """Returns (state, list of reply texts). Side effects: lead cards to LEADS_TO."""
    text = (msg.raw_text or "").strip()
    is_photo = bool(msg.photo) or (msg.document and (msg.file and (msg.file.mime_type or "").startswith("image/")))
    out = []
    if not s or s.get("step") in (None, "new"):
        s = new_state(text)
        L = T[s["lang"]]
        f = next((a for r, a in L["faq"] if text and r.search(text)), None)
        out.append(L["hi"] + ("\n\n" + f if f else "") + "\n\n" + question(s))
        return s, out
    L = T[s["lang"]]
    if s["step"] in ("booked", "issued"):
        # After booking the bot only answers simple questions; everything else goes to you.
        f = next((a for r, a in L["faq"] if text and r.search(text)), None)
        if f:
            return s, [f]
        if not text or THANKS.search(text):
            return s, []
        await need_human(chat, sender, msg, s)
        return s, []

    ref = re.search(r"\bBL[0-9A-Z]{3,5}\b", text.upper())
    if ref and not s.get("ref"):
        s["ref"] = ref.group(0)
        out.append(L["code_ok"])

    st = s["step"]
    ok = False
    if st == "visa":
        c = pick(text, L["visa"])
        if c:
            ok, s["visa"] = True, c
            if c in ("other", "unknown"):
                out.append(L["visa_other"])
            if s["plan"]:
                out.append(L["price"](s["plan"]))
                s["step"] = "photos"
                out.append(L["photos"])
            else:
                s["step"] = "plan"
                out.append(question(s))
    elif st == "plan":
        c = pick(text, L["plans"])
        if c:
            ok, s["plan"], s["step"] = True, c, "photos"
            out += [L["price"](c), L["photos"]]
    elif st == "photos":
        if is_photo:
            ok = True
            s["photos"].append(msg.id)
            if len(s["photos"]) < 2:
                out.append(L["photo1"])
            else:
                s["step"] = "day"
                out += [L["photo2"], question(s)]
    elif st == "day":
        days = next_days(s["lang"])
        c = pick(text, [(d, lab) for d, lab in days])
        if not c and text.isdigit():  # "23" = day of month
            c = next((d for d, _ in days if int(d[-2:]) == int(text)), None)
        if c:
            ok, s["day"], s["day_label"], s["step"] = True, c, dict(days)[c], "taxi"
            out.append(question(s))
    elif st == "taxi":
        c = pick(text, L["taxis"])
        if c:
            ok, s["taxi"] = True, c
            if c == "no":
                out += await finish(chat, sender, s)
            else:
                s["step"] = "address"
                out.append(question(s))
    elif st == "address":
        if text or msg.geo:
            ok = True
            s["address"] = text or (f"https://maps.google.com/?q={msg.geo.lat},{msg.geo.long}" if msg.geo else "")
            out += await finish(chat, sender, s)

    if ok:
        s["unknown"] = 0
        return s, out
    f = next((a for r, a in L["faq"] if text and r.search(text)), None)
    if f:
        return s, out + [f + "\n\n" + question(s)]
    if not text and not is_photo:
        return s, out
    # Not understood: 1st time repeat the question, 2nd time say a person will answer, then stay quiet and forward.
    s["unknown"] = s.get("unknown", 0) + 1
    if s["unknown"] == 1 and not THANKS.search(text):
        return s, out + [question(s)]
    await need_human(chat, sender, msg, s)
    if s["unknown"] <= 2:
        out.append(L["human"])
    return s, out


THANKS = re.compile(r"^\W*(спасибо|спс|благодарю|дякую|thanks?|thank you|thx|terima ?kasih|makasih|ок|окей|ok|okay|хорошо|добре|понял|ясно|👍|🙏)\W*$", re.I)


def who(sender):
    name = " ".join(x for x in [sender.first_name, sender.last_name] if x) or "клиент"
    parts = [f'<a href="tg://user?id={sender.id}">{name}</a>']
    if sender.username:
        parts.append("@" + sender.username)
    if sender.phone:
        parts.append("+" + sender.phone)
    return " · ".join(parts)


async def finish(chat, sender, s):
    L, R = T[s["lang"]], T["ru"]
    s["step"] = "booked"
    visa = dict(R["visa"]).get(s["visa"], "—")
    taxi = dict(R["taxis"]).get(s["taxi"], "—")
    card = (f"🆕 <b>Новая заявка</b>\n\n{who(sender)}\nВиза: {visa}\nПрава: {PLAN[s['plan']]} · {money(PRICE[s['plan']], 'ru')} IDR\n"
            f"День: {s['day_label']}\nТакси: {taxi}" + (f"\nАдрес: {s['address']}" if s.get("address") else "")
            + (f"\nКод друга: {s['ref']} (−100 000)" if s.get("ref") else "") + f"\nЯзык: {s['lang']}\n\n"
            "В чате с клиентом: <code>.принял</code> подтвердить, <code>.выдано</code> после выдачи (через 2,5 ч попросит отзыв).")
    await notify(card, html=True)
    if s["photos"]:
        try:
            await client.forward_messages(LEADS_TO, s["photos"], chat)
        except Exception as e:
            log.error("forward photos: %s", e)
    at = datetime.strptime(s["day"], "%Y-%m-%d").replace(hour=18, tzinfo=BALI) - timedelta(days=1)
    if at.timestamp() > time.time():
        add_job(at.timestamp(), chat, "remind", {"day": s["day_label"]})
    return [L["done"](s["plan"], s["day_label"])]


async def need_human(chat, sender, msg, s):
    await notify(f"🙋 <b>Нужен человек</b>\n{who(sender)}\nШаг: {s.get('step')}\n\nОтветьте клиенту сами, бот в этом чате замолчит.", html=True)
    try:
        await client.forward_messages(LEADS_TO, msg.id, chat)
    except Exception as e:
        log.error("forward: %s", e)


# ---------------------------------------------------------------- events
QUEUES: dict = {}
LOCKS: dict = {}
ME = None


def skip_sender(u):
    return (not isinstance(u, User) or u.bot or u.is_self or u.contact or u.mutual_contact
            or u.verified or u.support or u.scam or u.fake or u.id == 777000)


async def is_new_chat(chat, msg):
    """True only for people who never wrote before the bot was installed and whom you never wrote to."""
    async for m in client.iter_messages(chat, limit=20, offset_id=msg.id):
        if m.out or m.date.timestamp() < INSTALLED_AT:
            return False
    return True


@client.on(events.NewMessage(incoming=True, func=lambda e: e.is_private))
async def on_incoming(event):
    msg = event.message
    if msg.date.timestamp() < time.time() - 15 * 60:
        return  # never answer old messages (e.g. after a restart)
    sender = await event.get_sender()
    if skip_sender(sender):
        return
    chat = event.chat_id
    mode, _ = get_chat(chat)
    if mode is None:
        mode = "bot" if await is_new_chat(chat, msg) else "manual"
        put_chat(chat, mode, {})
        log.info("chat %s: %s", chat, mode)
    if mode != "bot" or paused():
        return
    QUEUES.setdefault(chat, []).append(msg)
    lock = LOCKS.setdefault(chat, asyncio.Lock())
    if lock.locked():
        return  # the running worker will pick it up
    async with lock:
        await asyncio.sleep(random.uniform(3, 7))  # wait like a person, and collect bursts (two photos etc.)
        try:
            await client.send_read_acknowledge(chat, max_id=QUEUES[chat][-1].id)
        except Exception:
            pass
        await asyncio.sleep(random.uniform(1, 3))
        while QUEUES.get(chat):
            m = QUEUES[chat].pop(0)
            mode, s = get_chat(chat)
            if mode != "bot" or paused():
                QUEUES[chat].clear()
                return
            try:
                s, replies = await handle(chat, sender, m, s)
            except Exception:
                log.exception("handle failed")
                continue
            put_chat(chat, "bot", s)
            if replies:
                await send(chat, "\n\n".join(replies))


@client.on(events.NewMessage(outgoing=True, func=lambda e: e.is_private))
async def on_outgoing(event):
    msg, chat = event.message, event.chat_id
    text = (msg.raw_text or "").strip()
    if ME and chat == ME.id:
        return await saved_command(event, text)
    if text.startswith("."):
        if await client_command(event, chat, text.lower()):
            return
    if msg.id in SENT_IDS or text in SENT_TEXTS.get(chat, ()):
        return
    mode, s = get_chat(chat)
    if mode == "manual":
        return
    put_chat(chat, "manual", s or {})
    log.info("chat %s: you wrote yourself -> manual", chat)


async def client_command(event, chat, cmd):
    mode, s = get_chat(chat)
    s = s or {}
    lang = s.get("lang", "ru")
    L = T[lang]
    known = True
    if cmd == ".стоп":
        put_chat(chat, "manual", s)
    elif cmd == ".бот":
        put_chat(chat, "bot", s)
    elif cmd == ".принял":
        await send(chat, L["confirmed"](s.get("day_label") or ""), typing=False)
    elif cmd == ".выдано":
        s["step"] = "issued"
        put_chat(chat, mode or "manual", s)
        add_job(time.time() + 2.5 * 3600, chat, "review", {})
    elif cmd == ".заново":
        put_chat(chat, "bot", {})
        st = new_state("")
        st["lang"] = lang
        put_chat(chat, "bot", st)
        await send(chat, T[lang]["hi"] + "\n\n" + question(st), typing=False)
    else:
        known = False
    if known:
        try:
            await event.message.delete(revoke=True)
        except Exception:
            pass
    return known


async def saved_command(event, text):
    cmd = text.lower()
    if cmd == ".пауза":
        set_meta("paused", "1")
        await event.reply("Бот на паузе во всех чатах. Включить: .старт")
    elif cmd == ".старт":
        set_meta("paused", "0")
        set_meta("paused_until", 0)
        await event.reply("Бот снова отвечает.")
    elif cmd == ".статус":
        rows = db.execute("select mode, state from chats").fetchall()
        bot = sum(1 for m, _ in rows if m == "bot")
        booked = sum(1 for _, st in rows if json.loads(st or "{}").get("step") in ("booked", "issued"))
        jobs = db.execute("select count(*) from jobs").fetchone()[0]
        await event.reply(f"{'⏸ пауза' if paused() else '▶️ работает'}\nЧатов с ботом: {bot}\nЗаявок: {booked}\nЗапланировано сообщений: {jobs}")


async def scheduler():
    while True:
        try:
            for jid, chat, kind, data in db.execute("select id, chat, kind, data from jobs where at<=?", (time.time(),)).fetchall():
                db.execute("delete from jobs where id=?", (jid,))
                db.commit()
                mode, s = get_chat(chat)
                L = T[(s or {}).get("lang", "ru")]
                d = json.loads(data)
                if kind == "remind":
                    await send(chat, L["remind"](d.get("day", "")))
                elif kind == "review":
                    await send(chat, L["review"](REVIEW_URL, ref_code(chat)))
        except Exception:
            log.exception("scheduler")
        await asyncio.sleep(60)


async def main():
    global ME
    if len(sys.argv) > 1 and sys.argv[1] == "login":
        await client.start(phone=PHONE)
        me = await client.get_me()
        print(f"\nГотово: вошли как {me.first_name} ({'+' + me.phone if me.phone else ''}). Теперь запустите сервис.")
        return
    await client.connect()
    if not await client.is_user_authorized():
        log.error("Not logged in. Run: python bot.py login")
        sys.exit(1)
    ME = await client.get_me()
    log.info("running as %s, leads -> %s", ME.first_name, LEADS_TO)
    asyncio.create_task(scheduler())
    await client.run_until_disconnected()


if __name__ == "__main__":
    if not API_ID or not API_HASH:
        sys.exit("Set API_ID and API_HASH (from my.telegram.org) in the .env file")
    client.loop.run_until_complete(main())
