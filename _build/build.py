"""BaliLocal static site builder.
Reads data/site.json, data/services.json and _build/guides_content.py, writes every page as plain HTML.
Run from the repo root:  python3 _build/build.py
GitHub Actions runs it on every push, so edits made in /admin go live without manual steps."""
import json, html, os, re, sys, urllib.parse
sys.path.insert(0, os.path.dirname(__file__))
import guides_content as GC

DOMAIN = 'https://gobalilocal.com'
S = json.load(open('data/site.json'))
V = json.load(open('data/services.json'))
esc = lambda s: html.escape(str(s or ''), quote=True)
LANGS = ('ru', 'en', 'uk', 'id')
UPDATED = '2026-12-19'
UPDATED_H = {'ru': '19 декабря 2026', 'en': '19 December 2026', 'uk': '19 грудня 2026', 'id': '19 Desember 2026'}
OG_LOCALE = {'ru': 'ru_RU', 'en': 'en_US', 'uk': 'uk_UA', 'id': 'id_ID'}
LANG_NAME = {'ru': 'RU', 'en': 'EN', 'uk': 'UA', 'id': 'ID'}

R = {  # page key -> path per language
    'home':     {'ru': '/', 'en': '/en/', 'uk': '/uk/', 'id': '/id/'},
    'prava':    {'ru': '/prava/', 'en': '/en/prava/', 'uk': '/uk/prava/', 'id': '/id/sim/'},
    'services': {'ru': '/uslugi/', 'en': '/en/services/', 'uk': '/uk/posluhy/', 'id': '/id/layanan/'},
    'about':    {'ru': '/o-nas/', 'en': '/en/about/', 'uk': '/uk/pro-nas/', 'id': '/id/tentang/'},
    'faq':      {'ru': '/voprosy/', 'en': '/en/faq/', 'uk': '/uk/pytannia/', 'id': '/id/faq/'},
    'contact':  {'ru': '/kontakty/', 'en': '/en/contact/', 'uk': '/uk/kontakty/', 'id': '/id/kontak/'},
    'guides':   {'ru': '/guides/', 'en': '/guides/index-en.html', 'uk': '/guides/index-uk.html', 'id': '/guides/index-id.html'},
}
url = lambda key, lang: R[key][lang]
GUIDES_IN = {'ru': 'Статьи на русском', 'en': 'Guides in English', 'uk': 'Статті українською', 'id': 'Artikel bahasa Indonesia'}

# Page text is written as tr("русский", "English"); Ukrainian and Indonesian come from _build/i18n.json, keyed by the Russian text.
CUR = 'ru'
TRX = json.load(open(os.path.join(os.path.dirname(__file__), 'i18n.json')))
def tr(ru, en):
    if CUR == 'ru': return ru
    if CUR == 'en': return en
    return TRX.get(ru, {}).get(CUR) or en

T = {
 'ru': dict(nav=[('prava', 'Права'), ('services', 'Услуги'), ('guides', 'Статьи'), ('faq', 'Вопросы'), ('about', 'О нас'), ('contact', 'Контакты')],
   write='Написать', skip='К содержанию', menu='Меню', home='Главная',
   wa='Написать в WhatsApp', tg='Написать в Telegram',
   soon='Скоро', ask='Спросить в чате', all_faq='Все вопросы', all_guides='Все статьи',
   footer_note='Права выдаёт полиция Индонезии (POLRI). BaliLocal готовит документы, записывает и сопровождает.',
   credits='Фото', updated='Обновлено', by='Автор: команда BaliLocal, оформляем права иностранцам 6 лет.',
   sources='Источники', guides='Статьи', services='Услуги', learn='Полезное', mainmenu='Главное меню', sample='образец прав',
   best='выгоднее', read='Читать', idr_word='рупий'),
 'en': dict(nav=[('prava', 'Licence'), ('services', 'Services'), ('guides', 'Guides'), ('faq', 'FAQ'), ('about', 'About'), ('contact', 'Contact')],
   write='Message us', skip='Skip to content', menu='Menu', home='Home',
   wa='Message on WhatsApp', tg='Message on Telegram',
   soon='Coming soon', ask='Ask in chat', all_faq='All questions', all_guides='All guides',
   footer_note='Licences are issued by the Indonesian police (POLRI). BaliLocal prepares the paperwork, books you in and goes with you.',
   credits='Photos', updated='Updated', by='By the BaliLocal team, 6 years of getting foreigners licences.',
   sources='Sources', guides='Guides', services='Services', learn='Learn', mainmenu='Main menu', sample='licence sample',
   best='best value', read='Read', idr_word='rupiah'),
 'uk': dict(nav=[('prava', 'Права'), ('services', 'Послуги'), ('guides', 'Статті'), ('faq', 'Питання'), ('about', 'Про нас'), ('contact', 'Контакти')],
   write='Написати', skip='До змісту', menu='Меню', home='Головна',
   wa='Написати у WhatsApp', tg='Написати в Telegram',
   soon='Незабаром', ask='Запитати в чаті', all_faq='Усі питання', all_guides='Усі статті',
   footer_note='Права видає поліція Індонезії (POLRI). BaliLocal готує документи, записує й супроводжує.',
   credits='Фото', updated='Оновлено', by='Автор: команда BaliLocal, оформлюємо права іноземцям 6 років.',
   sources='Джерела', guides='Статті', services='Послуги', learn='Корисне', mainmenu='Головне меню', sample='зразок прав',
   best='вигідніше', read='Читати', idr_word='рупій'),
 'id': dict(nav=[('prava', 'SIM'), ('services', 'Layanan'), ('guides', 'Artikel'), ('faq', 'FAQ'), ('about', 'Tentang'), ('contact', 'Kontak')],
   write='Hubungi kami', skip='Ke konten', menu='Menu', home='Beranda',
   wa='Chat di WhatsApp', tg='Chat di Telegram',
   soon='Segera hadir', ask='Tanya di chat', all_faq='Semua pertanyaan', all_guides='Semua artikel',
   footer_note='SIM diterbitkan oleh Kepolisian Indonesia (POLRI). BaliLocal menyiapkan dokumen, mendaftarkan dan mendampingi Anda.',
   credits='Foto', updated='Diperbarui', by='Penulis: tim BaliLocal, 6 tahun mengurus SIM untuk warga asing.',
   sources='Sumber', guides='Artikel', services='Layanan', learn='Info', mainmenu='Menu utama', sample='contoh SIM',
   best='lebih hemat', read='Baca', idr_word='rupiah'),
}

PHOTOS = {  # file stem -> (alt per language, credit)
  'traffic': ({'ru': 'Байкеры на улице Бали', 'en': 'Scooter riders on a street in Bali', 'uk': 'Байкери на вулиці Балі', 'id': 'Pengendara motor di jalan Bali'}, 'Simon_sees, CC BY 2.0'),
  'temple': ({'ru': 'Балийский храм с расколотыми воротами', 'en': 'Balinese temple with a split gate', 'uk': 'Балійський храм із розколотою брамою', 'id': 'Pura Bali dengan candi bentar'}, 'Michael Gunther, CC BY-SA 4.0'),
  'rice': ({'ru': 'Рисовые террасы Тегаллаланг', 'en': 'Tegallalang rice terraces', 'uk': 'Рисові тераси Тегаллаланг', 'id': 'Sawah terasering Tegallalang'}, 'Philip Nalangan, CC BY 4.0'),
  'beach': ({'ru': 'Пляж в Чангу', 'en': 'Beach in Canggu', 'uk': 'Пляж у Чангу', 'id': 'Pantai di Canggu'}, 'Mx. Granger, CC0'),
}
have = lambda k: os.path.exists(f'assets/photos/{k}-1200.webp')

def usd(n):
    r = int(S['ru'].get('usd_rate') or 0)
    return f'<span data-idr="{n}">≈ ${round(n / r)}</span>' if r > 0 else ''
def money(n, lang): return f'{n:,}'.replace(',', {'ru': ' ', 'uk': ' ', 'en': ',', 'id': '.'}[lang])

# ---------- messengers ----------
def wa_link(lang, text):
    num = re.sub(r'\D', '', S[lang].get('whatsapp') or S['ru'].get('whatsapp') or '')
    return f'https://wa.me/{num}?text={urllib.parse.quote(text)}' if num else ''
def tg_link(lang, payload):
    bot = re.sub(r'[^A-Za-z0-9_]', '', (S[lang].get('telegram') or S['ru'].get('telegram') or '').lstrip('@'))
    return f'https://t.me/{bot}?start={payload}' if bot else ''
MSG = {
 'ru': ('Здравствуйте! Хочу узнать про «{svc}». Нашёл вас на сайте.', 'Здравствуйте! Хочу оформить права {plan}. Нашёл вас на сайте.', 'Здравствуйте! Хочу оформить права на Бали. Нашёл вас на сайте.'),
 'en': ('Hi! I\'d like to ask about "{svc}". Found you on your website.', 'Hi! I\'d like to get a {plan} driving licence. Found you on your website.', 'Hi! I\'d like to get a driving licence in Bali. Found you on your website.'),
 'uk': ('Вітаю! Хочу дізнатися про «{svc}». Знайшов вас на сайті.', 'Вітаю! Хочу оформити права {plan}. Знайшов вас на сайті.', 'Вітаю! Хочу оформити права на Балі. Знайшов вас на сайті.'),
 'id': ('Halo! Saya ingin tanya tentang "{svc}". Saya menemukan Anda dari situs web.', 'Halo! Saya ingin mengurus {plan}. Saya menemukan Anda dari situs web.', 'Halo! Saya ingin mengurus SIM di Bali. Saya menemukan Anda dari situs web.'),
}
def msg(lang, plan=None, svc=None):
    m = MSG[lang]
    if svc: return m[0].format(svc=svc)
    if plan: return m[1].format(plan=plan)
    return m[2]
WA_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.08-.3-.15-1.26-.46-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.07c.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.7.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2-1.41.25-.7.25-1.29.18-1.41-.08-.13-.28-.2-.57-.35M12.05 21.78a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88a9.88 9.88 0 0 1 9.88 9.89c0 5.45-4.44 9.88-9.89 9.88m8.41-18.3A11.82 11.82 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.69 1.45c6.55 0 11.89-5.34 11.89-11.89 0-3.18-1.24-6.17-3.48-8.41"/></svg>'
TG_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21.9 4.6 18.7 19.7c-.2 1.1-.9 1.3-1.8.8l-4.9-3.6-2.4 2.3c-.3.3-.5.5-1 .5l.3-5 9.2-8.3c.4-.4-.1-.6-.6-.2L6.1 13.4 1.2 11.9c-1.1-.3-1.1-1.1.2-1.6L20.5 2.9c.9-.3 1.7.2 1.4 1.7z"/></svg>'
def chat_buttons(lang, plan=None, code='x', svc=None, sm=False, payload=None):
    t = T[lang]; c = ' sm' if sm else ''
    wa = wa_link(lang, msg(lang, plan, svc)) or url('contact', lang) + '#chat'
    tg = tg_link(lang, payload or f'sim_{code}_{lang}') or url('contact', lang) + '#chat'
    return (f'<a class="btn wa{c}" href="{esc(wa)}"{" rel=noopener" if wa.startswith("http") else ""}>{WA_SVG}<span>{"WhatsApp" if sm else t["wa"]}</span></a>'
            f'<a class="btn tg{c}" href="{esc(tg)}"{" rel=noopener" if tg.startswith("http") else ""}>{TG_SVG}<span>{"Telegram" if sm else t["tg"]}</span></a>')

ICONS = {
 'scooter': '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="16" cy="46" r="9" fill="#17130f"/><circle cx="50" cy="46" r="9" fill="#17130f"/><path d="M14 42c3-12 12-18 26-18h6l8 18H42c-2-6-6-9-12-9H24c-6 0-9 4-10 9z" fill="#c3121f"/><path d="M46 24l-6-14h6" stroke="#17130f" stroke-width="4" fill="none" stroke-linecap="round"/></svg>',
 'home': '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M10 30L32 12l22 18v26H10z" fill="#ece2d2"/><path d="M6 32L32 9l26 23" stroke="#c3121f" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="26" y="38" width="12" height="18" fill="#17130f"/></svg>',
 'medical': '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 6l22 8v16c0 14-9 24-22 28C19 54 10 44 10 30V14z" fill="#c3121f"/><path d="M28 20h8v8h8v8h-8v8h-8v-8h-8v-8h8z" fill="#fff"/></svg>',
 'document': '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M16 6h24l10 10v42H16z" fill="#fffaf2" stroke="#17130f" stroke-width="3"/><path d="M22 26h20M22 34h20M22 42h12" stroke="#17130f" stroke-width="3" stroke-linecap="round"/><circle cx="44" cy="48" r="8" fill="#c3121f"/></svg>',
}

def picture(k, lang, cls='photo', sizes='(max-width:900px) 100vw, 50vw', eager=False, link=None):
    if not have(k): return ''
    alt = PHOTOS[k][0][lang]
    img = (f'<picture><source type="image/webp" srcset="/assets/photos/{k}-800.webp 800w, /assets/photos/{k}-1200.webp 1200w, /assets/photos/{k}-1800.webp 1800w" sizes="{sizes}">'
           f'<img src="/assets/photos/{k}-1200.jpg" alt="{esc(alt)}" width="1200" height="{PH_H.get(k, 800)}" {"fetchpriority=high" if eager else "loading=lazy"} decoding="async"></picture>')
    return f'<a class="{cls}" href="{link}">{img}</a>' if link else f'<div class="{cls}">{img}</div>'
PH_H = {}
if os.path.exists('assets/photos/sizes.json'): PH_H = json.load(open('assets/photos/sizes.json'))

# ---------- layout ----------
def page(lang, key, path, title, desc, body, alt=None, ld=(), crumbs=None, og_img='/assets/photos/traffic-1200.jpg'):
    t = T[lang]
    if alt is None: alt = {l: url(key, l) for l in LANGS} if key in R else {lang: path}
    alts = ''.join(f'<link rel="alternate" hreflang="{l}" href="{DOMAIN}{p}">' for l, p in alt.items())
    if 'en' in alt or 'ru' in alt: alts += f'<link rel="alternate" hreflang="x-default" href="{DOMAIN}{alt.get("ru") or alt["en"]}">'
    nav = ''.join(f'<a href="{url(k, lang)}"{" aria-current=page" if k == key else ""}>{esc(n)}</a>' for k, n in t['nav'])
    langs = ''.join(f'<a href="{alt.get(l, url("home", l))}" hreflang="{l}" lang="{l}"{" aria-current=true" if l == lang else ""}>{LANG_NAME[l]}</a>' for l in LANGS)
    lds = list(ld)
    if crumbs:
        lds.append({"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": i + 1, "name": n, "item": DOMAIN + u} for i, (n, u) in enumerate(crumbs)]})
    ldtxt = ''.join(f'<script type="application/ld+json">{json.dumps(x, ensure_ascii=False)}</script>' for x in lds)
    credits = ', '.join(f'{PHOTOS[k][1]}' for k in PHOTOS if have(k))
    ft_links = lambda keys: ''.join(f'<li><a href="{url(k, lang)}">{esc(dict(t["nav"]).get(k, t["home"]))}</a></li>' for k in keys)
    crumb_html = ''
    if crumbs and len(crumbs) > 1:
        crumb_html = '<nav class="crumbs" aria-label="' + (tr('Навигация', 'Breadcrumb')) + '">' + '<span>/</span>'.join(f'<a href="{u}">{esc(n)}</a>' if i < len(crumbs) - 1 else f'<span aria-current="page" style="margin:0">{esc(n)}</span>' for i, (n, u) in enumerate(crumbs)) + '</nav>'
    body = body.replace('{{CRUMBS}}', crumb_html)
    ga = S['ru'].get('ga4_id') or ''; ym = S['ru'].get('yandex_metrika_id') or ''
    analytics = ''
    if re.fullmatch(r'G-[A-Z0-9]+', ga): analytics += f'<script async src="https://www.googletagmanager.com/gtag/js?id={ga}"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){{dataLayer.push(arguments)}}gtag("js",new Date());gtag("config","{ga}");</script>'
    if re.fullmatch(r'\d+', str(ym)): analytics += f'<script>(function(m,e,t,r,i,k,a){{m[i]=m[i]||function(){{(m[i].a=m[i].a||[]).push(arguments)}};m[i].l=1*new Date();k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)}})(window,document,"script","https://mc.yandex.ru/metrika/tag.js","ym");ym({ym},"init",{{clickmap:true,trackLinks:true,accurateTrackBounce:true}});</script>'
    return f'''<!DOCTYPE html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
<link rel="canonical" href="{DOMAIN}{path}">{alts}
<meta property="og:type" content="website"><meta property="og:site_name" content="BaliLocal"><meta property="og:title" content="{esc(title)}"><meta property="og:description" content="{esc(desc)}"><meta property="og:url" content="{DOMAIN}{path}"><meta property="og:locale" content="{OG_LOCALE[lang]}">{f'<meta property="og:image" content="{DOMAIN}{og_img}">' if have("traffic") else ""}<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#f6f0e6">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Onest:wght@400;500;600&family=Unbounded:wght@500;600&display=swap">
<link rel="stylesheet" href="/assets/site.css?v={VERSION}">
{ldtxt}{analytics}
</head>
<body>
<a class="skip" href="#main">{t["skip"]}</a>
<header class="hdr"><div class="wrap">
<a class="logo" href="{url("home", lang)}" aria-label="BaliLocal"><i></i>BaliLocal</a>
<nav class="nav" id="nav" aria-label="{t["mainmenu"]}">{nav}<div class="mobile-extra"><div class="lang">{langs}</div><div class="btns">{chat_buttons(lang)}</div></div></nav>
<div class="lang" aria-label="Язык / Language">{langs}</div>
<a class="btn red sm" href="{url("contact", lang)}#chat">{t["write"]}</a>
<button class="menu-btn" aria-expanded="false" aria-controls="nav" aria-label="{t["menu"]}"><span></span></button>
</div></header>
<main id="main">
{body}
</main>
<footer class="ftr"><div class="wrap">
<div class="cols">
<div><a class="logo" href="{url("home", lang)}"><i></i>BaliLocal</a><p style="margin-top:16px;max-width:36ch">{esc(t["footer_note"])}</p></div>
<div><h4>{t["services"]}</h4><ul>{ft_links(["prava", "services"])}</ul></div>
<div><h4>{t["learn"]}</h4><ul>{ft_links(["guides", "faq"])}</ul></div>
<div><h4>BaliLocal</h4><ul>{ft_links(["about", "contact"])}</ul></div>
</div>
<div class="legal"><span>© BaliLocal</span><span>{t["credits"]}: Wikimedia Commons — {esc(credits)}{"; " if credits else ""}{t["sample"]}: Kent961, CC BY-SA 4.0</span></div>
</div></footer>
<div class="mbar" aria-hidden="true">{chat_buttons(lang, sm=True).replace("<a ", "<a tabindex=\"-1\" ")}</div>
<script src="/assets/site.js?v={VERSION}" defer></script>
</body>
</html>
'''

def write(path, content):
    f = path.lstrip('/')
    f = f + 'index.html' if f.endswith('/') or f == '' else f
    os.makedirs(os.path.dirname(f) or '.', exist_ok=True)
    open(f, 'w').write(content)
    SITEMAP.append(path)

# ---------- blocks ----------
def svc_of(lang): return V[lang]['services'][0]
def plans_html(lang):
    s = svc_of(lang); t = T[lang]
    rows = ''
    for p in s['plans']:
        code = re.sub(r'[^a-z]', '', p['name'].lower().replace('sim', '')) or 'x'
        rows += (f'<div class="plan" data-reveal><div><h3>{esc(p["name"])}{f"<span class=tag>{T[lang]["best"]}</span>" if p.get("highlight") else ""}</h3></div>'
                 f'<div class="note">{esc(p["note"])}</div><div class="amt">{money(p["price"], lang)}<small>IDR</small><span class="usd">{usd(p["price"])}</span></div>'
                 f'<div class="btns">{chat_buttons(lang, p["name"], code, sm=True)}</div></div>')
    incl = (tr('В цену входят госпошлина, медосмотр, психотест, сопровождение в полиции и перевод. Платите только после того, как права у вас в руках.', 'The price includes the government fee, medical check, psych test, escort at the police office and translation. You pay only once the licence is in your hands.'))
    return f'<div class="plans">{rows}</div><p class="incl">{incl}</p>'

def steps_html(lang):
    return '<ol class="steps">' + ''.join(f'<li data-reveal><h3>{esc(st["title"])}</h3><p>{esc(st["text"])}</p></li>' for st in svc_of(lang)['steps']) + '</ol>'

def aside_html(lang):
    s = svc_of(lang); ru = lang == 'ru'
    docs = ''.join(f'<li><span>{esc(d)}</span><span class="muted">{tr("фото", "photo")}</span></li>' for d in s['documents'])
    return (f'<aside class="aside" data-reveal><p class="eyebrow" style="margin-bottom:14px">{tr("Коротко", "In short")}</p>'
            f'<div class="price">{tr("от", "from")} {money(s["price_from"], lang)} IDR</div><p class="usd-line">{usd(s["price_from"])}</p><p class="muted small">{tr("за одну категорию, оплата после получения", "per category, pay after you get it")}</p>'
            f'<h3>{tr("Нужно от вас", "What we need")}</h3><ul>{docs}</ul>'
            f'<h3>{tr("По времени", "Time")}</h3><ul><li><span>{tr("В полиции", "At the police")}</span><span>{tr("≈ 1,5 часа", "≈ 1.5 hours")}</span></li><li><span>{tr("Права", "Licence")}</span><span>{tr("обычно в тот же день", "usually same day")}</span></li><li><span>{tr("Срок действия", "Valid for")}</span><span>{tr("5 лет", "5 years")}</span></li></ul>'
            f'<div class="btns">{chat_buttons(lang, sm=True)}</div></aside>')

def faq_html(lang, items):
    return '<div class="faq">' + ''.join(f'<details data-reveal><summary>{esc(f["q"])}</summary><div class="a">{esc(f["a"])}</div></details>' for f in items) + '</div>'
def faq_ld(items):
    return {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": f["q"], "acceptedAnswer": {"@type": "Answer", "text": f["a"]}} for f in items]}

def guides_of(lang): return [g for g in GC.G if g['lang'] == lang]
def articles_html(lang):
    gs = guides_of(lang); t = T[lang]
    if not gs: return ''
    main, rest = gs[0], gs[1:]
    return (f'<div class="articles"><a class="art-main" href="/guides/{main["slug"]}.html" data-reveal>{picture("rice", lang, "photo zoom", "(max-width:900px) 100vw, 55vw")}'
            f'<h3>{esc(main["h1"])}</h3><p class="muted">{esc(main["lead"])}</p><span class="link arrow">{T[lang]["read"]}</span></a>'
            f'<div class="art-list" data-reveal>' + ''.join(f'<a href="/guides/{g["slug"]}.html"><h3>{esc(g["h1"])}</h3><span>{esc(g["lead"])}</span></a>' for g in rest) +
            f'<a href="{url("guides", lang)}"><span class="link arrow" style="color:var(--ink)">{t["all_guides"]}</span></a></div></div>')

def soon_html(lang):
    t = T[lang]; out = ''
    for s in V[lang]['services'][1:]:
        if not s.get('active', True): continue
        out += (f'<div data-reveal>{ICONS.get(s["icon"], ICONS["document"])}<h3>{esc(s["title"])}</h3><p>{esc(s["tagline"])}</p>'
                f'<span class="pill">{t["soon"]}</span> <a class="link small" style="margin-left:10px" href="{esc(wa_link(lang, msg(lang, svc=s["title"])) or tg_link(lang, s["id"] + "_x_" + lang) or url("contact", lang) + "#chat")}">{t["ask"]}</a></div>')
    return f'<div class="soon">{out}</div>'

def cta_html(lang):
    ru = lang == 'ru'
    return (f'<section class="sec" id="chat"><div class="wrap"><div class="cta-block" data-reveal><div><p class="eyebrow">{tr("Связаться", "Get in touch")}</p>'
            f'<h2>{tr("Напишите, какие права нужны. <em class=r>Остальное</em> сделаем мы.", "Tell us which licence you need. <em class=r>We handle</em> the rest.")}</h2>'
            f'<p class="muted">{tr("Сообщение уже будет набрано, останется нажать «Отправить». Отвечаем по-русски и по-английски.", "Your message is pre-typed, just hit Send. We reply in Russian and English.")}</p></div>'
            f'<div><div class="btns" style="margin-bottom:28px">{chat_buttons(lang)}</div>'
            f'<div class="where"><b>{tr("Где оформляем", "Where it happens")}</b><span>Polresta Denpasar, Jl. Gunung Sanghyang, Denpasar</span>'
            f'<span class="muted">{tr("Если ехать неудобно, вызовем такси на мопеде или на машине.", "If it is hard to get there, we call you a bike or car taxi.")}</span></div></div></div></div></section>')

def lic_img(): return '<img class="card-lic" src="/assets/img/sim-sample.webp" width="485" height="306" alt="" loading="lazy">'

# ---------- pages ----------
def home(lang):
    ru = lang == 'ru'; s = svc_of(lang); site = S[lang]
    h1 = tr('Местные права на Бали <em class="r">за один визит</em>', 'Your Bali driving licence <em class="r">in one visit</em>')
    lead = (tr('Оформляем индонезийские права SIM C на байк и SIM A на машину для иностранцев, в том числе с туристической визой. Записываем, готовим бумаги, едем с вами в полицию и переводим.', 'We get foreigners an Indonesian SIM C for a scooter and SIM A for a car, tourist visa included. We book you in, prepare the paperwork, go to the police with you and translate.'))
    facts = [(money(1500000, lang), tr('рупий', 'rupiah') + f' ({usd(1500000)}) ' + tr('за категорию, всё включено', 'per category, all included')),
             (tr('0 IDR', 'IDR 0'), tr('заранее: платите после получения', 'upfront: pay after you get it')),
             (tr('≈ 1,5 часа', '≈ 1.5 h'), tr('в полиции Денпасара', 'at the Denpasar police')),
             (tr('5 лет', '5 years'), tr('срок действия прав', 'licence validity'))]
    body = f'''
<section class="hero"><div class="wrap"><div class="grid">
<div><p class="eyebrow" data-enter>{tr("Водительские права для иностранцев", "Driving licences for foreigners")}</p>
<h1 data-enter="2">{h1}</h1><p class="lead" data-enter="2">{lead}</p>
<div class="btns" data-enter="3">{chat_buttons(lang)}</div>
<p class="small muted" style="margin-top:18px" data-enter="3"><a class="link arrow" href="{url("prava", lang)}">{tr("Цены, шаги и документы", "Prices, steps and documents")}</a></p></div>
<div class="visual" data-enter="3">{picture("traffic", lang, "photo", "(max-width:900px) 100vw, 46vw", eager=True)}{lic_img()}<div class="stamp">{tr("Оплата <b>после</b> получения", "Pay <b>after</b> you get it")}</div></div>
</div>
<div class="facts" data-reveal>{"".join(f"<div><b>{esc(a)}</b><span>{b}</span></div>" for a, b in facts)}</div>
</div></section>

<section class="sec tight" id="how"><div class="wrap">
<div class="shead" data-reveal><h2>{tr("Как это проходит", "How it works")}</h2><p>{tr("Обычно всё укладывается в одно утро. От вас только фото паспорта и визы, остальное готовим мы.", "It usually fits into one morning. We only need photos of your passport and visa, we prepare the rest.")}</p></div>
<div class="proc">{steps_html(lang)}{aside_html(lang)}</div>
</div></section>

<section class="sec tight" id="price"><div class="wrap">
<div class="shead" data-reveal><h2>{tr("Цены", "Prices")}</h2><p>{tr("Одна цена, без доплат на месте. Выберите права, и откроется чат с готовым сообщением.", "One price, no extras on the day. Pick your licence and a chat opens with the message ready.")}</p></div>
{plans_html(lang)}
</div></section>

<section class="sec tight"><div class="wrap"><div class="trust" data-reveal><div class="inner">
<div><p class="eyebrow" style="color:#ff8a80">{tr("Почему нам доверяют", "Why people trust us")}</p><h2>{tr("Шесть лет <em class=r>одного дела</em>", "Six years of <em class=r>one job</em>")}</h2>
<p class="muted" style="margin-top:20px;max-width:40ch">{tr("Мы не обещаем того, что нельзя проверить. Вот что можно.", "We don't promise what you can't check. Here's what you can.")}</p></div>
<dl>
<dt>{tr("Права выдаёт полиция", "Issued by the police")}</dt><dd>{tr("Карточку SIM печатает полиция Индонезии (POLRI). Это официальный документ из её базы, его вы и показываете при проверке на дороге.", "The SIM card is printed by the Indonesian police (POLRI). It's an official document from their database, the one you show at a roadside check.")}</dd>
<dt>{tr("Платите после получения", "Pay after you get it")}</dt><dd>{tr("Никакой предоплаты. Если права по какой-то причине не выдадут, вы ничего не платите.", "No deposit. If for any reason the licence isn't issued, you pay nothing.")}</dd>
<dt>{"С 2020 года на Бали" if False else (tr("6 лет оформляем права", "6 years doing licences"))}</dt><dd>{tr("Знаем, какие бумаги нужны, в какое окно идти и что меняется в правилах.", "We know the paperwork, the right desk and what changes in the rules.")}</dd>
<dt>{tr("Русский и английский", "Russian and English")}</dt><dd>{tr("Объясняем всё на понятном языке и переводим в полиции.", "We explain everything in plain words and translate at the police office.")}</dd>
</dl></div></div></div></section>

<section class="sec"><div class="wrap split">
<div data-reveal><p class="eyebrow">{tr("Кому подходит", "Who it's for")}</p><h2 style="margin-bottom:28px">{tr("Туристам <em class=r>тоже</em>", "Tourists <em class=r>too</em>")}</h2>
<ul class="checks">{"".join(f'<li class="{"q" if e["level"] != "ok" else ""}"><b>{esc(e["title"])}</b> — {esc(e["text"])}</li>' for e in s["eligibility"])}</ul></div>
<div data-reveal>{picture("temple", lang, "photo zoom")}</div>
</div></section>

<section class="sec tight"><div class="wrap">
<div class="shead" data-reveal><h2>{tr("Скоро в BaliLocal", "Coming soon")}</h2><p>{tr("Эти услуги ещё готовим. Можно спросить в чате, и мы напишем, когда запустим.", "These are still being prepared. Ask in chat and we'll tell you when they launch.")}</p></div>
{soon_html(lang)}
</div></section>

<section class="sec"><div class="wrap">
<div class="shead" data-reveal><h2>{tr("Полезно знать", "Good to know")}</h2><p>{tr("Короткие статьи о правах на Бали: что можно туристу, какие штрафы и где ещё действуют индонезийские права.", "Short guides on driving in Bali: what tourists can do, the fines, and where the Indonesian licence works.")}</p></div>
{articles_html(lang)}
</div></section>

<section class="sec tight"><div class="wrap faq-grid">
<div data-reveal><h2>{tr("Частые вопросы", "Questions")}</h2><p style="margin-top:20px"><a class="link arrow" href="{url("faq", lang)}">{T[lang]["all_faq"]}</a></p></div>
{faq_html(lang, s["faq"][:5])}
</div></section>
{cta_html(lang)}'''
    title = tr('BaliLocal: водительские права на Бали для иностранцев', 'BaliLocal: Bali driving licence for foreigners')
    desc = (tr('Индонезийские права на Бали за один визит в полицию, обычно за утро: SIM C на байк и SIM A на машину, туристам тоже. От 1 500 000 рупий, оплата после получения.', 'Indonesian driving licence in Bali in one police visit, usually a morning: SIM C for a scooter, SIM A for a car, tourists welcome. From IDR 1,500,000, pay after you get it.'))
    org = {"@context": "https://schema.org", "@type": "LocalBusiness", "name": "BaliLocal", "url": DOMAIN + url('home', lang), "areaServed": "Bali, Indonesia", "address": {"@type": "PostalAddress", "addressRegion": "Bali", "addressCountry": "ID"}, "knowsLanguage": ["ru", "en"]}
    write(url('home', lang), page(lang, 'home', url('home', lang), title, desc, body, ld=[org]))

def prava(lang):
    ru = lang == 'ru'; s = svc_of(lang); t = T[lang]
    crumbs = [(t['home'], url('home', lang)), (s['title'], url('prava', lang))]
    countries = ''.join(f'<span>{esc(c["country"])}{f" <small>· {esc(c["note"])}</small>" if c.get("note") else ""}</span>' for c in s.get('abroad', []))
    body = f'''
<section class="phead"><div class="wrap">{{{{CRUMBS}}}}
<div class="hero" style="padding:0"><div class="grid">
<div><h1 data-enter>{esc(s["title"])}</h1><p class="lead" data-enter="2">{esc(s["summary"])}</p><div class="btns" data-enter="3">{chat_buttons(lang)}</div></div>
<div class="visual" data-enter="3"><img src="/assets/img/sim-sample.webp" width="485" height="306" alt="{tr("Индонезийские права SIM, образец с размытыми данными", "Indonesian SIM licence, sample with blurred details")}" style="width:100%;border-radius:18px;box-shadow:0 30px 60px -28px rgba(23,19,15,.5);transform:rotate(-2deg)" fetchpriority="high"></div>
</div></div></div></section>

<section class="sec tight" id="price"><div class="wrap">
<div class="shead" data-reveal><h2>{tr("Сколько стоит", "What it costs")}</h2><p>{tr("Для сравнения: в агентствах на Бали те же права обычно стоят от 1,8 до 2,6 млн рупий.", "For comparison, agencies in Bali usually charge IDR 1.8–2.6 million for the same licence.")}</p></div>
{plans_html(lang)}
</div></section>

<section class="sec tight" id="how"><div class="wrap">
<div class="shead" data-reveal><h2>{tr("Как проходит день", "How the day goes")}</h2><p>{tr("Пять шагов, большая часть которых занимает пару минут вашего времени.", "Five steps, most of which take a couple of minutes of your time.")}</p></div>
<div class="proc">{steps_html(lang)}{aside_html(lang)}</div>
</div></section>

<section class="sec tight"><div class="wrap split">
<div data-reveal><h2 style="margin-bottom:28px">{tr("Кому оформляем", "Who we can help")}</h2>
<ul class="checks">{"".join(f'<li class="{"q" if e["level"] != "ok" else ""}"><b>{esc(e["title"])}</b> — {esc(e["text"])}</li>' for e in s["eligibility"])}</ul></div>
<div data-reveal><h2 style="margin-bottom:20px">{esc(s.get("abroad_title", ""))}</h2><p class="muted">{esc(s.get("abroad_text", ""))}</p><div class="countries">{countries}</div>
<p class="small muted">{tr("Источник", "Source")}: <a href="https://en.tempo.co/read/1874805/indonesian-drivers-license-can-be-used-in-8-countries-starting-june-2025" rel="nofollow noopener">Tempo, {tr("заявление дорожной полиции Индонезии", "Indonesian traffic police statement")}</a>. {tr("Проверено", "Checked")} {UPDATED_H[lang]}.</p></div>
</div></section>

<section class="sec"><div class="wrap"><div class="trust" data-reveal><div class="inner">
<div><h2>{esc(s.get("why_title", ""))}</h2><p class="muted" style="margin-top:20px">{esc(s.get("why_note", ""))}</p></div>
<dl>{"".join(f"<dt>{esc(w['big'])}</dt><dd>{esc(w['text'])}</dd>" for w in s.get("why", []))}</dl>
</div></div></div></section>

<section class="sec tight" id="faq"><div class="wrap faq-grid">
<div data-reveal><h2>{tr("Вопросы", "Questions")}</h2></div>
{faq_html(lang, s["faq"])}
</div></section>
{cta_html(lang)}'''
    title = (tr('Водительские права на Бали (SIM A и SIM C) за один визит — BaliLocal', 'Bali driving licence (SIM A and SIM C) in one visit — BaliLocal'))
    desc = (tr('Оформляем индонезийские права иностранцам 6 лет: SIM C на байк и SIM A на машину. Запись, документы, сопровождение и перевод в полиции Денпасара. 1 500 000 рупий, оплата после получения.', 'Indonesian driving licences for foreigners for 6 years: SIM C for a scooter, SIM A for a car. Booking, paperwork, escort and translation at the Denpasar police. IDR 1,500,000, pay after you get it.'))
    svc_ld = {"@context": "https://schema.org", "@type": "Service", "name": s["title"], "areaServed": "Bali, Indonesia", "provider": {"@type": "LocalBusiness", "name": "BaliLocal", "url": DOMAIN + url('home', lang)},
              "offers": [{"@type": "Offer", "name": p["name"], "price": str(p["price"]), "priceCurrency": "IDR"} for p in s["plans"]]}
    write(url('prava', lang), page(lang, 'prava', url('prava', lang), title, desc, body, ld=[svc_ld, faq_ld(s['faq'])], crumbs=crumbs))

def services(lang):
    ru = lang == 'ru'; t = T[lang]; s = svc_of(lang)
    crumbs = [(t['home'], url('home', lang)), (dict(t['nav'])['services'], url('services', lang))]
    body = f'''
<section class="phead"><div class="wrap">{{{{CRUMBS}}}}<h1 data-enter>{tr("Услуги BaliLocal", "BaliLocal services")}</h1>
<p class="lead" data-enter="2">{tr("Сейчас мы оформляем водительские права. Остальные услуги готовим и честно помечаем, пока они не заработали.", "Right now we do driving licences. Other services are in the works, and we mark them clearly until they launch.")}</p></div></section>
<section class="sec tight"><div class="wrap split">
<div data-reveal><p class="eyebrow">{tr("Доступно сейчас", "Available now")}</p><h2 style="margin-bottom:20px">{esc(s["title"])}</h2><p class="lead">{esc(s["tagline"])}. {(tr("От", "From"))} {money(s["price_from"], lang)} IDR ({usd(s["price_from"])}), {tr("оплата после получения.", "pay after you get it.")}</p>
<div class="btns" style="margin-top:28px"><a class="btn red" href="{url("prava", lang)}">{tr("Цены и шаги", "Prices and steps")}</a>{chat_buttons(lang, sm=True)}</div></div>
<div data-reveal>{picture("traffic", lang, "photo zoom", link=url("prava", lang))}</div>
</div></section>
<section class="sec"><div class="wrap">
<div class="shead" data-reveal><h2>{tr("Готовим к запуску", "Coming soon")}</h2><p>{tr("Напишите, если вам это нужно уже сейчас: подскажем, к кому обратиться, и сообщим о запуске.", "Tell us if you need any of these now: we'll point you in the right direction and let you know when we launch.")}</p></div>
{soon_html(lang)}</div></section>
{cta_html(lang)}'''
    write(url('services', lang), page(lang, 'services', url('services', lang), tr('Услуги для иностранцев на Бали — BaliLocal', 'Services for foreigners in Bali — BaliLocal'),
          tr('Водительские права на Бали сейчас; скоро аренда байка, помощь с жильём и медицинская страховка.', 'Bali driving licences now; scooter rental, housing help and health insurance coming soon.'), body, crumbs=crumbs))

def about(lang):
    ru = lang == 'ru'; t = T[lang]
    crumbs = [(t['home'], url('home', lang)), (dict(t['nav'])['about'], url('about', lang))]
    body = f'''
<section class="phead"><div class="wrap">{{{{CRUMBS}}}}<h1 data-enter>{tr("Мы делаем Бали <em class=r>проще</em> для тех, кто приехал жить", "We make Bali <em class=r>simpler</em> for people who come to live here")}</h1></div></section>
<section class="sec tight"><div class="wrap split">
<div class="prose" data-reveal>
<p class="lead">{tr("BaliLocal начался с одного дела: водительских прав для иностранцев. Этим мы занимаемся 6 лет.", "BaliLocal started with one job: driving licences for foreigners. We've been doing it for 6 years.")}</p>
<p>{tr("Мы записываем вас в полицию Денпасара, готовим документы, едем вместе и переводим. Права выдаёт полиция Индонезии, а мы делаем так, чтобы на это ушло одно утро, а не неделя.", "We book you in at the Denpasar police, prepare the paperwork, go with you and translate. The licence is issued by the Indonesian police; we make sure it takes one morning, not a week.")}</p>
<h2>{tr("Как мы работаем", "How we work")}</h2>
<ul><li>{tr("Платите только после того, как права у вас в руках.", "You pay only once the licence is in your hands.")}</li><li>{tr("Называем цену сразу и без доплат на месте.", "We name the price upfront, no extras on the day.")}</li><li>{tr("Пишем и говорим по-русски и по-английски.", "We write and speak Russian and English.")}</li><li>{tr("Не обещаем того, чего не можем сделать, и честно говорим, когда что-то зависит от полиции.", "We don't promise what we can't do, and we say so when something depends on the police.")}</li></ul>
<h2>{tr("Что дальше", "What's next")}</h2>
<p>{tr("Готовим аренду байков, помощь с жильём и медицинскую страховку. Пока они не запущены, на сайте они помечены как «скоро».", "We're preparing scooter rental, housing help and health insurance. Until they launch, they're marked as coming soon.")}</p>
</div>
<div data-reveal>{picture("rice", lang, "photo")}</div>
</div></section>
{cta_html(lang)}'''
    write(url('about', lang), page(lang, 'about', url('about', lang), tr('О нас — BaliLocal', 'About — BaliLocal'),
          tr('BaliLocal 6 лет оформляет водительские права иностранцам на Бали. Как мы работаем.', 'BaliLocal has been getting foreigners driving licences in Bali for 6 years. How we work.'), body, crumbs=crumbs))

def faq(lang):
    ru = lang == 'ru'; t = T[lang]; s = svc_of(lang)
    crumbs = [(t['home'], url('home', lang)), (dict(t['nav'])['faq'], url('faq', lang))]
    body = f'''
<section class="phead"><div class="wrap">{{{{CRUMBS}}}}<h1 data-enter>{tr("Частые вопросы о правах на Бали", "Bali driving licence FAQ")}</h1>
<p class="lead" data-enter="2">{tr("Если ответа нет, напишите нам. Ответим в чате.", "If your question isn't here, message us and we'll answer in chat.")}</p></div></section>
<section class="sec tight"><div class="wrap faq-grid"><div></div>{faq_html(lang, s["faq"])}</div></section>
{cta_html(lang)}'''
    write(url('faq', lang), page(lang, 'faq', url('faq', lang), tr('Вопросы о правах на Бали — BaliLocal', 'Bali driving licence FAQ — BaliLocal'),
          tr('Ответы на частые вопросы: законно ли, нужен ли экзамен, как платить, сколько действуют права, где они работают.', 'Answers to common questions: is it legal, is there a test, how to pay, how long it lasts, where it works.'), body, ld=[faq_ld(s['faq'])], crumbs=crumbs))

def contact(lang):
    ru = lang == 'ru'; t = T[lang]
    crumbs = [(t['home'], url('home', lang)), (dict(t['nav'])['contact'], url('contact', lang))]
    body = f'''
<section class="phead"><div class="wrap">{{{{CRUMBS}}}}<h1 data-enter>{tr("Контакты", "Contact")}</h1>
<p class="lead" data-enter="2">{tr("Удобнее всего написать в WhatsApp или Telegram. Сообщение уже будет набрано.", "The easiest way is WhatsApp or Telegram. Your message will be pre-typed.")}</p></div></section>
<section class="sec tight" id="chat"><div class="wrap split">
<div data-reveal><div class="btns" style="margin-bottom:40px">{chat_buttons(lang)}</div>
<ul class="checks"><li><b>{tr("Где оформляем", "Where")}</b> — Polresta Denpasar, Jl. Gunung Sanghyang, Denpasar</li>
<li><b>{tr("Когда", "When")}</b> — {tr("полиция принимает по будням утром, день выбираем вместе", "the police take applicants on weekday mornings, we pick the day together")}</li>
<li><b>{tr("Как добраться", "Getting there")}</b> — {tr("если неудобно ехать самому, вызовем такси на мопеде или на машине", "if it's hard to get there, we'll call you a bike or car taxi")}</li>
<li><b>{tr("Языки", "Languages")}</b> — {tr("русский, английский", "Russian, English")}</li></ul></div>
<div data-reveal>{picture("beach" if have("beach") else "temple", lang, "photo")}</div>
</div></section>'''
    write(url('contact', lang), page(lang, 'contact', url('contact', lang), tr('Контакты — BaliLocal', 'Contact — BaliLocal'),
          tr('Напишите BaliLocal в WhatsApp или Telegram. Оформление прав в полиции Денпасара.', 'Message BaliLocal on WhatsApp or Telegram. Licences are done at the Denpasar police office.'), body, crumbs=crumbs))

BALICOM = ("bali.com: International driving license for Bali", "https://bali.com/bali/travel-guide/transportation-guide/international-driving-license-for-bali/")
TEMPO = ("Tempo: Indonesian Driver's License Can Be Used in 8 Countries Starting June 2025", "https://en.tempo.co/read/1874805/indonesian-drivers-license-can-be-used-in-8-countries-starting-june-2025")
SRC = {"tourist": [BALICOM], "fines": [BALICOM], "asean": [TEMPO]}
def block(kind, v):
    if kind == 'h2': return f'<h2>{esc(v)}</h2>'
    if kind == 'p': return f'<p>{esc(v)}</p>'
    if kind in ('ul', 'ol'): return f'<{kind}>' + ''.join(f'<li>{esc(x)}</li>' for x in v) + f'</{kind}>'
    if kind == 'table':
        h, *rows = v
        return '<div class="scroll"><table><thead><tr>' + ''.join(f'<th>{esc(x)}</th>' for x in h) + '</tr></thead><tbody>' + ''.join('<tr>' + ''.join(f'<td>{esc(x)}</td>' for x in r) + '</tr>' for r in rows) + '</tbody></table></div>'
    return ''

def guide(g):
    lang = g['lang']; ru = lang == 'ru'; t = T[lang]; path = f'/guides/{g["slug"]}.html'
    crumbs = [(t['home'], url('home', lang)), (t['guides'], url('guides', lang)), (g['h1'], path)]
    alt = {x['lang']: f'/guides/{x["slug"]}.html' for x in GC.G if x['group'] == g['group']}
    src = SRC.get(g['group'], [])
    others = [x for x in guides_of(lang) if x['slug'] != g['slug']]
    body = f'''
<section class="phead"><div class="wrap">{{{{CRUMBS}}}}<h1 data-enter>{esc(g["h1"])}</h1><p class="lead" data-enter="2">{esc(g["lead"])}</p></div></section>
<section class="sec tight"><div class="wrap split" style="align-items:start">
<article class="prose"><p class="byline">{esc(t["by"])} {t["updated"]} {UPDATED_H[lang]}.</p>
{"".join(block(k, v) for k, v in g["body"])}
{f'<p class="sources">{t["sources"]}: ' + "; ".join(f'<a href="{esc(u)}" rel="nofollow noopener">{esc(n)}</a>' for n, u in src) + '</p>' if src else ""}
<div class="side-cta"><h2>{tr("Права за один визит в полицию", "Your licence in one police visit")}</h2><p>{"SIM C / SIM A — " + money(1500000, lang) + " IDR (" + usd(1500000) + "), " + tr("оплата после получения.", "pay after you get it.")}</p><div class="btns">{chat_buttons(lang, sm=True)}</div></div>
</article>
<aside data-reveal style="position:sticky;top:110px">{picture("rice" if lang in ("ru", "uk") else "temple", lang, "photo")}
<h3 style="margin:32px 0 8px">{tr("Ещё по теме", "More guides")}</h3><div class="art-list">{"".join(f'<a href="/guides/{o["slug"]}.html"><h3>{esc(o["h1"])}</h3></a>' for o in others)}<a href="{url("prava", lang)}"><h3>{esc(svc_of(lang)["title"])}</h3><span>{tr("Цены и шаги", "Prices and steps")}</span></a></div></aside>
</div></section>'''
    art = {"@context": "https://schema.org", "@type": "Article", "headline": g["title"], "description": g["desc"], "inLanguage": lang, "author": {"@type": "Organization", "name": "BaliLocal"}, "datePublished": "2026-12-19", "dateModified": UPDATED[0], "mainEntityOfPage": DOMAIN + path}
    write(path, page(lang, 'guide', path, g['title'], g['desc'], body, alt=alt, ld=[art], crumbs=crumbs))

def guides_index(lang):
    ru = lang == 'ru'; t = T[lang]; path = url('guides', lang)
    crumbs = [(t['home'], url('home', lang)), (t['guides'], path)]
    gs = guides_of(lang)
    body = f'''
<section class="phead"><div class="wrap">{{{{CRUMBS}}}}<h1 data-enter>{tr("Статьи о правах на Бали", "Bali driving guides")}</h1>
<p class="lead" data-enter="2">{tr("Коротко и по делу: что можно туристу, какие штрафы и где действуют индонезийские права.", "Short and practical: what tourists can do, the fines, and where the Indonesian licence works.")}</p></div></section>
<section class="sec tight"><div class="wrap"><div class="art-list">{"".join(f'<a href="/guides/{g["slug"]}.html" data-reveal><h3>{esc(g["h1"])}</h3><span>{esc(g["lead"])}</span></a>' for g in gs)}</div>
<p class="other-langs" style="margin-top:32px;display:flex;gap:24px;flex-wrap:wrap">{"".join(f'<a class="link arrow" href="{url("guides", l)}" hreflang="{l}" lang="{l}">{GUIDES_IN[l]}</a>' for l in LANGS if l != lang)}</p></div></section>
{cta_html(lang)}'''
    write(path, page(lang, 'guides', path, tr('Статьи о правах на Бали — BaliLocal', 'Bali driving licence guides — BaliLocal'),
          tr('Полезное о водительских правах на Бали: туристам, штрафы, где действуют индонезийские права.', 'Guides on driving licences in Bali for foreigners.'), body, crumbs=crumbs))

def notfound():
    body = '''<section class="phead"><div class="wrap"><h1>Страница не найдена</h1><p class="lead">Page not found.</p><div class="btns"><a class="btn red" href="/">На главную</a><a class="btn ghost" href="/en/">English</a></div></div></section>'''
    open('404.html', 'w').write(page('ru', '404', '/404.html', 'Страница не найдена — BaliLocal', 'Страница не найдена', body, alt={'ru': '/404.html'}))

VERSION = '20261219h'
SITEMAP = []
if __name__ == '__main__':
    for lang in LANGS:
        CUR = lang
        home(lang); prava(lang); services(lang); about(lang); faq(lang); contact(lang); guides_index(lang)
    for g in GC.G:
        CUR = g['lang']; guide(g)
    CUR = 'ru'; notfound()
    open('sitemap.xml', 'w').write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
        ''.join(f'  <url><loc>{DOMAIN}{p}</loc><lastmod>{UPDATED}</lastmod></url>\n' for p in SITEMAP) + '</urlset>\n')
    print('built', len(SITEMAP), 'pages')
