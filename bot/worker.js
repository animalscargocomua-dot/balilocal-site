// BaliLocal bot: one Cloudflare Worker for Telegram and WhatsApp (Cloud API).
// Client flow: visa -> licence type -> passport and visa photos -> day -> taxi -> lead card to the team chat.
// Team chat (Telegram group): buttons "Принял" / "Права выданы", and replying to a card sends the text to the client.
// Secrets (wrangler secret put): TG_TOKEN, TG_SECRET, ADMIN_CHAT_ID, WA_TOKEN, WA_PHONE_ID, WA_VERIFY, WA_APP_SECRET
// Vars (wrangler.toml): GOOGLE_REVIEW_URL, SITE_URL. KV binding: KV.

const PRICE = { c: 1500000, a: 1500000, ac: 3000000 };
const PLAN_NAME = { c: 'SIM C', a: 'SIM A', ac: 'SIM A + C' };
const SERVICES = { bike: { ru: 'Аренда байка', en: 'Scooter rental' }, housing: { ru: 'Помощь с жильём', en: 'Housing help' }, insurance: { ru: 'Медицинская страховка', en: 'Health insurance' } };
const money = n => n.toLocaleString('ru-RU').replace(/\u00a0/g, ' ');
const TTL = 60 * 60 * 24 * 60;

const T = {
  ru: {
    hi: 'Здравствуйте! Оформляем индонезийские права на Бали за одно утро в полиции. Оплата только после того, как права у вас в руках.\n\nКакая у вас виза?',
    visa: [['tourist', 'Туристическая'], ['kitas', 'KITAS'], ['kitap', 'KITAP'], ['other', 'Другая'], ['unknown', 'Не знаю']],
    visaOther: 'Не страшно: права оформляем с любой визой. Просто пришлите её фото.',
    plan: 'Какие права нужны?',
    plans: [['c', 'SIM C · байк'], ['a', 'SIM A · машина'], ['ac', 'Обе сразу']],
    price: p => `${PLAN_NAME[p]}: ${money(PRICE[p])} рупий. В цену входят госпошлина, медосмотр, психотест, сопровождение и перевод.`,
    photos: 'Пришлите, пожалуйста, фото паспорта (страница с фото) и фото визы. Больше ничего не нужно.',
    photoOk: n => n < 2 ? 'Есть. Теперь второе фото: виза (или паспорт, если ещё не прислали).' : 'Спасибо, оба фото получили.',
    photoWait: 'Жду фото паспорта и визы. Можно отправить двумя сообщениями.',
    day: 'Когда удобно поехать в полицию? Принимают по будням утром, лучше к открытию.',
    taxi: 'Вызвать вам такси до полиции?',
    taxis: [['no', 'Доеду сам'], ['moto', 'Такси-мопед'], ['car', 'Такси-машина']],
    address: 'Напишите, откуда вас забрать: адрес или ссылку на Google Maps.',
    done: (p, d) => `Записали: ${PLAN_NAME[p]}, ${d}.\n\nВ течение дня подтвердим время. Платите только после получения прав: рупии, перевод на карту или USDT. С собой взять паспорт.`,
    human: 'Передал вопрос человеку, ответим здесь же в ближайшее время.',
    confirmed: d => `Запись подтверждена: ${d}. Накануне напомним, что взять с собой.`,
    remind: d => `Напоминаем: завтра, ${d}, едем в полицию Денпасара (Polresta Denpasar, Jl. Gunung Sanghyang). Возьмите паспорт. Оплата после получения прав.`,
    review: (url, code) => `Права у вас, поздравляем!\n\nПомогите нам, пожалуйста: пара слов о нас в Google очень поможет${url ? ': ' + url : '.'}\nИ если не против, пришлите фото с правами, покажем его на сайте.\n\nВаш код для друга: ${code}. Друг получит скидку 100 000 рупий.`,
    soon: s => `Здравствуйте! «${s}» скоро запустим. Напишите, что нужно, и мы сообщим, как только начнём. Сейчас оформляем водительские права.`,
    code: 'Код друга принят: скидка 100 000 рупий будет учтена.',
    faq: [
      [/цен|стоит|сколько.*(руп|денег)|price/i, 'SIM C или SIM A: 1 500 000 рупий, обе сразу: 3 000 000. Платите только после получения прав.'],
      [/оплат|предоплат|аванс|депозит|usdt/i, 'Оплата только после того, как права у вас в руках. Никакой предоплаты. Рупии, перевод на карту или USDT.'],
      [/сколько.*(действ|лет)|срок/i, 'Права действуют 5 лет.'],
      [/таиланд|вьетнам|азии|асеан|других стран|за границ/i, 'Индонезийские права признают девять стран АСЕАН, включая Таиланд и Вьетнам. В Японии, Китае, Корее и Европе они не действуют.'],
      [/экзамен|тест/i, 'Права оформляем всем: неважно, есть ли у вас права из дома и какие, и какая у вас виза. В полиции медосмотр и короткий тест, мы рядом и переводим. Всё уже в цене.'],
      [/сколько.*(времен|по времени)|долго/i, 'Весь процесс в полиции 1–1,5 часа. Права выдают в тот же день, обычно в течение часа.'],
    ],
  },
  en: {
    hi: 'Hi! We get you an Indonesian driving licence in Bali in one morning at the police. You pay only once the licence is in your hands.\n\nWhat visa do you have?',
    visa: [['tourist', 'Tourist'], ['kitas', 'KITAS'], ['kitap', 'KITAP'], ['other', 'Other'], ['unknown', "Not sure"]],
    visaOther: "No problem: we do licences with any visa. Just send us a photo of it.",
    plan: 'Which licence do you need?',
    plans: [['c', 'SIM C · scooter'], ['a', 'SIM A · car'], ['ac', 'Both']],
    price: p => `${PLAN_NAME[p]}: IDR ${PRICE[p].toLocaleString('en-US')}. Includes government fee, medical check, psych test, escort and translation.`,
    photos: 'Please send a photo of your passport (photo page) and your visa. Nothing else needed.',
    photoOk: n => n < 2 ? 'Got it. Now the second photo: your visa (or passport if not sent yet).' : 'Thanks, we have both photos.',
    photoWait: "Waiting for photos of your passport and visa. Two separate messages are fine.",
    day: 'When would you like to go to the police? They take applicants on weekday mornings, best at opening time.',
    taxi: 'Shall we call you a taxi to the police?',
    taxis: [['no', "I'll get there"], ['moto', 'Bike taxi'], ['car', 'Car taxi']],
    address: 'Where should we pick you up? An address or a Google Maps link.',
    done: (p, d) => `Booked: ${PLAN_NAME[p]}, ${d}.\n\nWe'll confirm the time today. You pay only after you get the licence: rupiah, bank transfer or USDT. Bring your passport.`,
    human: "I've passed your question to a person, we'll reply here shortly.",
    confirmed: d => `Booking confirmed: ${d}. We'll remind you the day before.`,
    remind: d => `Reminder: tomorrow, ${d}, we go to the Denpasar police (Polresta Denpasar, Jl. Gunung Sanghyang). Bring your passport. You pay after you get the licence.`,
    review: (url, code) => `Congratulations on your licence!\n\nCould you help us with a few words on Google${url ? ': ' + url : '?'}\nAnd if you don't mind, send a photo with your licence for our website.\n\nYour code for a friend: ${code}. They get IDR 100,000 off.`,
    soon: s => `Hi! ${s} is coming soon. Tell us what you need and we'll let you know when we start. Right now we do driving licences.`,
    code: 'Friend code accepted: IDR 100,000 off.',
    faq: [
      [/price|cost|how much/i, 'SIM C or SIM A: IDR 1,500,000. Both: IDR 3,000,000. You pay only after you get the licence.'],
      [/pay|deposit|upfront|usdt/i, 'You pay only once the licence is in your hands. No deposit. Rupiah, bank transfer or USDT.'],
      [/valid|how long.*(licen|last)|expire/i, 'The licence is valid for 5 years.'],
      [/thailand|vietnam|asean|abroad|other countr/i, 'The Indonesian licence is recognised in nine ASEAN countries, including Thailand and Vietnam. Not in Japan, China, Korea or Europe.'],
      [/exam|test/i, "Anyone can get one, whether or not you have a licence at home, any class, any visa. At the police there's a health check and a short test; we're with you and translate. All included in the price."],
      [/how long|time/i, 'The whole process takes 1 to 1.5 hours. The licence is issued the same day, usually within an hour.'],
    ],
  },
};

// ---------- helpers ----------
const isRu = s => /[а-яё]/i.test(s || '');
const nextDays = (lang, n = 5) => {
  const out = []; const d = new Date(Date.now() + 8 * 3600e3); // Bali time, UTC+8
  const wd = lang === 'ru' ? ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'] : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const mo = lang === 'ru' ? ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'] : ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  while (out.length < n) {
    d.setUTCDate(d.getUTCDate() + 1);
    const w = d.getUTCDay(); if (w === 0 || w === 6) continue;
    out.push([d.toISOString().slice(0, 10), `${wd[w]} ${d.getUTCDate()} ${mo[d.getUTCMonth()]}, 8:00`]);
  }
  return out;
};
const code = id => 'BL' + Math.abs([...String(id)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7)).toString(36).toUpperCase().slice(0, 5);
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json' } });

async function getS(env, key) { return (await env.KV.get('s:' + key, 'json')) || { step: 'new', photos: [] }; }
async function putS(env, key, s) { await env.KV.put('s:' + key, JSON.stringify(s), { expirationTtl: TTL }); }

// ---------- channels ----------
async function tg(env, method, body) {
  const r = await fetch(`https://api.telegram.org/bot${env.TG_TOKEN}/${method}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  return r.json();
}
async function wa(env, body) {
  const r = await fetch(`https://graph.facebook.com/v21.0/${env.WA_PHONE_ID}/messages`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + env.WA_TOKEN }, body: JSON.stringify({ messaging_product: 'whatsapp', ...body }) });
  return r.json();
}

// Send text with optional choices [[id,label],...] to a client on either channel.
async function say(env, who, text, choices) {
  if (who.ch === 'tg') {
    const body = { chat_id: who.id, text };
    if (choices) body.reply_markup = { inline_keyboard: choices.map(([id, l]) => [{ text: l, callback_data: id }]) };
    return tg(env, 'sendMessage', body);
  }
  if (!choices) return wa(env, { to: who.id, type: 'text', text: { body: text } });
  if (choices.length <= 3) return wa(env, { to: who.id, type: 'interactive', interactive: { type: 'button', body: { text }, action: { buttons: choices.map(([id, l]) => ({ type: 'reply', reply: { id, title: l.slice(0, 20) } })) } } });
  return wa(env, { to: who.id, type: 'interactive', interactive: { type: 'list', body: { text }, action: { button: who.lang === 'ru' ? 'Выбрать' : 'Choose', sections: [{ rows: choices.slice(0, 10).map(([id, l]) => ({ id, title: l.slice(0, 24) })) }] } } });
}

// ---------- team chat ----------
async function toTeam(env, s, who, title) {
  const L = T.ru;
  const visa = (L.visa.find(v => v[0] === s.visa) || [, s.visa || '—'])[1];
  const taxi = (L.taxis.find(v => v[0] === s.taxi) || [, '—'])[1];
  const contact = who.ch === 'tg' ? (s.username ? '@' + s.username : 'Telegram id ' + who.id) : 'WhatsApp +' + who.id;
  const text = `${title}\n\nИмя: ${s.name || '—'}\nКонтакт: ${contact}\nВиза: ${visa}\nПрава: ${s.plan ? PLAN_NAME[s.plan] + ' · ' + money(PRICE[s.plan]) + ' IDR' : '—'}\nДень: ${s.dayLabel || '—'}\nТакси: ${taxi}${s.address ? '\nАдрес: ' + s.address : ''}${s.ref ? '\nКод друга: ' + s.ref + ' (−100 000)' : ''}\nЯзык: ${who.lang}\n\nОтветьте на это сообщение, чтобы написать клиенту.`;
  const m = await tg(env, 'sendMessage', { chat_id: env.ADMIN_CHAT_ID, text, reply_markup: { inline_keyboard: [[{ text: 'Принял', callback_data: `ok|${who.ch}|${who.id}` }, { text: 'Права выданы', callback_data: `issued|${who.ch}|${who.id}` }]] } });
  if (m.ok) await env.KV.put('m:' + m.result.message_id, JSON.stringify(who), { expirationTtl: TTL });
  for (const p of s.photos || []) {
    const r = p.tg ? await tg(env, 'sendPhoto', { chat_id: env.ADMIN_CHAT_ID, photo: p.tg, reply_to_message_id: m.result?.message_id }) : await waPhotoToTeam(env, p.wa, m.result?.message_id);
    if (r?.ok) await env.KV.put('m:' + r.result.message_id, JSON.stringify(who), { expirationTtl: TTL });
  }
}
async function waPhotoToTeam(env, mediaId, replyTo) {
  const meta = await (await fetch(`https://graph.facebook.com/v21.0/${mediaId}`, { headers: { authorization: 'Bearer ' + env.WA_TOKEN } })).json();
  const img = await fetch(meta.url, { headers: { authorization: 'Bearer ' + env.WA_TOKEN } });
  const fd = new FormData();
  fd.append('chat_id', env.ADMIN_CHAT_ID); if (replyTo) fd.append('reply_to_message_id', String(replyTo));
  fd.append('photo', new Blob([await img.arrayBuffer()], { type: meta.mime_type || 'image/jpeg' }), 'photo.jpg');
  return (await fetch(`https://api.telegram.org/bot${env.TG_TOKEN}/sendPhoto`, { method: 'POST', body: fd })).json();
}
async function needHuman(env, who, s, text) {
  const m = await tg(env, 'sendMessage', { chat_id: env.ADMIN_CHAT_ID, text: `Нужен человек\n${who.ch === 'tg' ? (s.username ? '@' + s.username : 'Telegram ' + who.id) : 'WhatsApp +' + who.id}${s.name ? ' (' + s.name + ')' : ''}:\n\n${text}\n\nОтветьте на это сообщение, чтобы написать клиенту.` });
  if (m.ok) await env.KV.put('m:' + m.result.message_id, JSON.stringify(who), { expirationTtl: TTL });
  await say(env, who, T[who.lang].human);
}

// ---------- the conversation ----------
// ev: { text?, choice?, photo?: {tg|wa}, start?: payload, name?, username? }
async function handle(env, who, ev) {
  const key = who.ch + ':' + who.id;
  const s = await getS(env, key);
  if (ev.name) s.name = ev.name; if (ev.username) s.username = ev.username;
  if (!s.lang) s.lang = ev.lang || (isRu(ev.text) ? 'ru' : (ev.text ? 'en' : 'ru'));
  who.lang = s.lang; const L = T[s.lang];

  // Entry: Telegram /start payload "sim_c_ru" or a WhatsApp first message pre-filled by the site.
  if (ev.start !== undefined || s.step === 'new') {
    const [svc, plan, lang] = String(ev.start || '').split('_');
    if (lang === 'ru' || lang === 'en') { s.lang = lang; who.lang = lang; }
    const Lx = T[s.lang];
    const t = ev.text || '';
    let p = PRICE[plan] ? plan : null;
    if (!p && /a\s*\+\s*c|обе|both/i.test(t)) p = 'ac'; else if (!p && /sim\s*c\b/i.test(t)) p = 'c'; else if (!p && /sim\s*a\b/i.test(t)) p = 'a';
    const soonSvc = SERVICES[svc] ? svc : Object.keys(SERVICES).find(k => t.toLowerCase().includes(SERVICES[k].ru.toLowerCase()) || t.toLowerCase().includes(SERVICES[k].en.toLowerCase()));
    Object.assign(s, { step: 'visa', plan: p, photos: [], visa: null, day: null, dayLabel: null, taxi: null, address: null });
    if (soonSvc) { s.step = 'soon'; await putS(env, key, s); return say(env, who, Lx.soon(SERVICES[soonSvc][s.lang])); }
    await putS(env, key, s);
    return say(env, who, Lx.hi, Lx.visa);
  }

  const text = (ev.text || '').trim();
  // Friend code from another client.
  const ref = text.toUpperCase().match(/\bBL[0-9A-Z]{3,5}\b/);
  if (ref) { s.ref = ref[0]; await putS(env, key, s); await say(env, who, L.code); if (!ev.choice) return; }
  if (/^\/?(start|начать|restart|заново)$/i.test(text)) { s.step = 'new'; await putS(env, key, s); return handle(env, who, { start: '' }); }

  const c = ev.choice;
  switch (s.step) {
    case 'visa':
      if (!c || !L.visa.some(v => v[0] === c)) break;
      s.visa = c; if (c === 'other' || c === 'unknown') await say(env, who, L.visaOther);
      if (s.plan) { await say(env, who, L.price(s.plan)); s.step = 'photos'; await putS(env, key, s); return say(env, who, L.photos); }
      s.step = 'plan'; await putS(env, key, s); return say(env, who, L.plan, L.plans);
    case 'plan':
      if (!c || !PRICE[c]) break;
      s.plan = c; s.step = 'photos'; await putS(env, key, s);
      await say(env, who, L.price(c)); return say(env, who, L.photos);
    case 'photos':
      if (ev.photo) {
        s.photos.push(ev.photo);
        if (s.photos.length < 2) { await putS(env, key, s); return say(env, who, L.photoOk(1)); }
        s.step = 'day'; await putS(env, key, s);
        await say(env, who, L.photoOk(2));
        return say(env, who, L.day, nextDays(s.lang).map(([d, l]) => ['d' + d, l]));
      }
      if (!text) return say(env, who, L.photoWait);
      break;
    case 'day': {
      const days = nextDays(s.lang);
      const hit = c && days.find(([d]) => 'd' + d === c);
      if (!hit) break;
      s.day = hit[0]; s.dayLabel = hit[1]; s.step = 'taxi'; await putS(env, key, s);
      return say(env, who, L.taxi, L.taxis);
    }
    case 'taxi':
      if (!c || !L.taxis.some(v => v[0] === c)) break;
      s.taxi = c;
      if (c !== 'no') { s.step = 'address'; await putS(env, key, s); return say(env, who, L.address); }
      return finish(env, who, s, key);
    case 'address':
      if (!text) break;
      s.address = text; return finish(env, who, s, key);
  }
  // Anything else: known question -> answer; otherwise hand to a person. Then repeat the pending question.
  const f = text && L.faq.find(([re]) => re.test(text));
  if (f) { await say(env, who, f[1]); return repeat(env, who, s); }
  if (text || ev.photo) return needHuman(env, who, s, text || '[фото]');
  return repeat(env, who, s);
}
async function repeat(env, who, s) {
  const L = T[s.lang];
  if (s.step === 'visa') return say(env, who, L.hi.split('\n\n').pop(), L.visa);
  if (s.step === 'plan') return say(env, who, L.plan, L.plans);
  if (s.step === 'photos') return say(env, who, L.photoWait);
  if (s.step === 'day') return say(env, who, L.day, nextDays(s.lang).map(([d, l]) => ['d' + d, l]));
  if (s.step === 'taxi') return say(env, who, L.taxi, L.taxis);
  if (s.step === 'address') return say(env, who, L.address);
}
async function finish(env, who, s, key) {
  s.step = 'booked'; await putS(env, key, s);
  await say(env, who, T[s.lang].done(s.plan, s.dayLabel));
  await toTeam(env, s, who, 'Новая заявка');
  // Reminder the evening before (18:00 Bali = 10:00 UTC).
  const at = Date.parse(s.day + 'T10:00:00Z') - 864e5;
  if (at > Date.now()) await env.KV.put(`j:${at}:${key}`, JSON.stringify({ kind: 'remind', who, day: s.dayLabel }), { expirationTtl: TTL });
}

// ---------- team actions ----------
async function teamUpdate(env, u) {
  if (u.callback_query) {
    const q = u.callback_query; const [act, ch, id] = String(q.data).split('|');
    const who = { ch, id }; const s = await getS(env, ch + ':' + id); who.lang = s.lang || 'ru';
    if (act === 'ok') { await say(env, who, T[who.lang].confirmed(s.dayLabel || '')); await tg(env, 'answerCallbackQuery', { callback_query_id: q.id, text: 'Клиенту отправлено подтверждение' }); }
    if (act === 'issued') {
      const at = Date.now() + 2.5 * 3600e3;
      await env.KV.put(`j:${Math.round(at)}:${ch}:${id}`, JSON.stringify({ kind: 'review', who }), { expirationTtl: TTL });
      s.step = 'issued'; await putS(env, ch + ':' + id, s);
      await tg(env, 'answerCallbackQuery', { callback_query_id: q.id, text: 'Через 2,5 часа попросим отзыв' });
    }
    return;
  }
  const m = u.message; if (!m || !m.reply_to_message || !m.text) return;
  const who = await env.KV.get('m:' + m.reply_to_message.message_id, 'json');
  if (!who) return tg(env, 'sendMessage', { chat_id: m.chat.id, text: 'Не нашёл клиента для этого сообщения.', reply_to_message_id: m.message_id });
  await say(env, who, m.text);
}

// ---------- scheduled jobs (cron) ----------
async function runJobs(env) {
  const list = await env.KV.list({ prefix: 'j:' });
  for (const k of list.keys) {
    const at = Number(k.name.split(':')[1]); if (at > Date.now()) continue;
    const j = await env.KV.get(k.name, 'json'); await env.KV.delete(k.name); if (!j) continue;
    const L = T[j.who.lang || 'ru'];
    if (j.kind === 'remind') await say(env, j.who, L.remind(j.day));
    if (j.kind === 'review') await say(env, j.who, L.review(env.GOOGLE_REVIEW_URL || '', code(j.who.ch + j.who.id)));
  }
}

// ---------- webhooks ----------
async function telegram(req, env) {
  if (req.headers.get('x-telegram-bot-api-secret-token') !== env.TG_SECRET) return new Response('no', { status: 403 });
  const u = await req.json();
  const chat = u.message?.chat || u.callback_query?.message?.chat;
  if (chat && String(chat.id) === String(env.ADMIN_CHAT_ID)) { await teamUpdate(env, u); return json({ ok: true }); }
  if (u.callback_query) {
    const q = u.callback_query; await tg(env, 'answerCallbackQuery', { callback_query_id: q.id });
    await handle(env, { ch: 'tg', id: q.from.id }, { choice: q.data, name: q.from.first_name, username: q.from.username });
  } else if (u.message && u.message.chat.type === 'private') {
    const m = u.message; const t = m.text || m.caption || '';
    const ev = { text: t, name: [m.from.first_name, m.from.last_name].filter(Boolean).join(' '), username: m.from.username, lang: (m.from.language_code || '').startsWith('ru') ? 'ru' : undefined };
    if (/^\/start/.test(t)) ev.start = t.split(' ')[1] || '';
    if (m.photo) ev.photo = { tg: m.photo[m.photo.length - 1].file_id };
    if (m.document && /^image\//.test(m.document.mime_type || '')) ev.photo = { tg: m.document.file_id };
    await handle(env, { ch: 'tg', id: m.chat.id }, ev);
  }
  return json({ ok: true });
}

async function whatsapp(req, env) {
  const url = new URL(req.url);
  if (req.method === 'GET') {
    return url.searchParams.get('hub.verify_token') === env.WA_VERIFY ? new Response(url.searchParams.get('hub.challenge')) : new Response('no', { status: 403 });
  }
  const raw = await req.text();
  if (env.WA_APP_SECRET) {
    const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.WA_APP_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const sig = [...new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(raw)))].map(b => b.toString(16).padStart(2, '0')).join('');
    if (req.headers.get('x-hub-signature-256') !== 'sha256=' + sig) return new Response('bad signature', { status: 401 });
  }
  const body = JSON.parse(raw);
  for (const e of body.entry || []) for (const ch of e.changes || []) {
    const v = ch.value || {}; const name = v.contacts?.[0]?.profile?.name;
    for (const m of v.messages || []) {
      if (await env.KV.get('wa:' + m.id)) continue; // WhatsApp may resend the same event
      await env.KV.put('wa:' + m.id, '1', { expirationTtl: 86400 });
      const ev = { name };
      if (m.type === 'text') ev.text = m.text.body;
      if (m.type === 'interactive') ev.choice = m.interactive.button_reply?.id || m.interactive.list_reply?.id;
      if (m.type === 'button') ev.text = m.button.text;
      if (m.type === 'image') { ev.photo = { wa: m.image.id }; ev.text = m.image.caption || ''; }
      if (m.type === 'document' && /^image\//.test(m.document.mime_type || '')) ev.photo = { wa: m.document.id };
      await handle(env, { ch: 'wa', id: m.from }, ev);
    }
  }
  return json({ ok: true });
}

export default {
  async fetch(req, env) {
    const p = new URL(req.url).pathname;
    try {
      if (p === '/tg' && req.method === 'POST') return await telegram(req, env);
      if (p === '/wa') return await whatsapp(req, env);
      if (p === '/') return new Response('BaliLocal bot is running');
    } catch (err) {
      console.error(err.stack || err);
      return json({ ok: true }); // never make Telegram or WhatsApp retry forever
    }
    return new Response('not found', { status: 404 });
  },
  async scheduled(_, env) { await runJobs(env); },
};
export { handle, nextDays, code, T };
