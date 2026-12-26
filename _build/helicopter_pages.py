"""Генерирует статические страницы раздела «Полёты на вертолёте» (/ru/helicopter/ и др.).

Результат - обычные HTML-файлы, их можно править руками и просто заливать на хостинг.
Цены, маршруты и точки маршрутов НЕ здесь, а в /helicopter/data.js (страницы читают его в браузере).
Здесь только каркас страниц, заголовки и SEO-теги.

Запуск из корня репозитория:  python3 _build/helicopter_pages.py
"""
import html, json, os

DOMAIN = "https://gobalilocal.com"
BASE = {"ru": "/ru/helicopter/", "en": "/helicopter/", "uk": "/uk/helicopter/", "id": "/id/helicopter/", "tr": "/tr/helicopter/", "zh": "/zh/helicopter/"}
LOCALE = {"ru": "ru_RU", "en": "en_US", "uk": "uk_UA", "id": "id_ID", "tr": "tr_TR", "zh": "zh_CN"}
V = "12"
ASK = " data-ask" if json.load(open("data/stats.json")).get("ask_europe") else ""

# Скрипт «открыть на языке телефона» берём из основного сайта, чтобы логика была одна
import re as _re
_b = open(os.path.join(os.path.dirname(__file__), "build.py"), encoding="utf-8").read()
LANG_JS = _re.search(r"LANG_JS = '''(.*?)'''", _b, _re.S).group(1)
NOINDEX = True   # черновик: поставить False, когда раздел готов

ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M5 12h14M13 6l6 6-6 6"/></svg>'
WA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Z"/></svg>'
TG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21.9 4.3 18.7 19.4c-.2 1-.9 1.3-1.7.8l-4.8-3.5-2.3 2.2c-.3.3-.5.5-1 .5l.3-4.9 8.9-8c.4-.3-.1-.5-.6-.2L6.5 13.2 1.8 11.7c-1-.3-1-1 .2-1.5l18.5-7.1c.9-.3 1.6.2 1.4 1.2Z"/></svg>'


def esc(s):
    return html.escape(s, quote=True)


def img(name, alt, sizes="100vw", eager=False, w=800, h=533, style=""):
    p = f"/helicopter/images/{name}"
    load = ' fetchpriority="high"' if eager else ' loading="lazy"'
    st = f' style="{style}"' if style else ""
    return (f'<img src="{p}-s.webp" srcset="{p}-s.webp 800w, {p}-l.webp 1600w" sizes="{sizes}" '
            f'alt="{esc(alt)}"{load} decoding="async" width="{w}" height="{h}"{st}>')


def page(lang, slug, title, desc, body, og_img="cabin-uluwatu", route=None, ld=None, langs=("ru",)):
    url = DOMAIN + BASE[lang] + ("" if slug == "index.html" else slug)
    alts = "".join(f'<link rel="alternate" hreflang="{l}" href="{DOMAIN}{BASE[l]}{"" if slug == "index.html" else slug}">' for l in langs)
    if "en" in langs:
        alts += f'<link rel="alternate" hreflang="x-default" href="{DOMAIN}{BASE["en"]}{"" if slug == "index.html" else slug}">'
    alts += LANG_JS
    ldj = f'<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>\n' if ld else ""
    robots = '<meta name="robots" content="noindex"><!-- черновик: убрать noindex, когда раздел готов -->\n' if NOINDEX else ""
    skip = {"ru": "К содержанию", "uk": "До змісту", "en": "Skip to content", "id": "Ke konten", "tr": "İçeriğe geç", "zh": "跳到正文"}[lang]
    rattr = f' data-route="{route}"' if route else ""
    return f"""<!DOCTYPE html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
{robots}<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
<link rel="canonical" href="{url}">
{alts}
<meta property="og:type" content="website"><meta property="og:site_name" content="BaliLocal">
<meta property="og:title" content="{esc(title.split(' | ')[0])}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{url}"><meta property="og:locale" content="{LOCALE[lang]}">
<meta property="og:image" content="{DOMAIN}/helicopter/images/{og_img}-l.webp">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0c131b">
<link rel="icon" href="/assets/favicon-96.png" sizes="96x96" type="image/png"><link rel="icon" href="/assets/icon-192.png" sizes="192x192" type="image/png"><link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Onest:wght@300;400;500;600&family=Unbounded:wght@600&display=swap">
<link rel="stylesheet" href="/helicopter/style.css?v={V}">
{ldj}</head>
<body class="on-dark"{rattr}>
<a class="skip" href="#main">{skip}</a>
<header id="hdr" class="hdr over"></header>
<main id="main">
{body}
</main>
<footer id="ftr" class="ftr"></footer>
<script src="/helicopter/data.js?v={V}"></script>
<script src="/helicopter/main.js?v={V}"></script>
<script src="/assets/choice.js?v={V}"{ASK} defer></script>
<script src="/assets/count.js?v={V}" defer></script>
</body>
</html>
"""


def hero(image, crumbs, h1, lead="", alt="", btns=""):
    lead_html = f'<p class="lead" style="color:rgba(255,255,255,.86);margin:18px 0 0">{lead}</p>' if lead else ""
    btn_html = f'<div class="btns" style="margin-top:26px">{btns}</div>' if btns else ""
    return f"""<section class="tour-hero">
  <div class="bg">{img(image, alt, eager=True)}</div>
  <div class="wrap">
    <p class="crumbs">{crumbs}</p>
    <h1>{h1}</h1>
    {lead_html}{btn_html}
  </div>
</section>"""


def shead(eyebrow, h2, p="", link=""):
    side = f"<p>{p}</p>" if p else link
    return f'<div class="shead" data-reveal><div><p class="eyebrow">{eyebrow}</p><h2>{h2}</h2></div>{side}</div>'


def cta(lang, h2, p, image="penida-islets"):
    return f"""<section class="sec"><div class="wrap">
  <div class="cta" data-reveal>
    {img(image, "", w=800, h=533)}
    <h2>{h2}</h2>
    <p>{p}</p>
    <div class="btns"><a class="btn wa" data-book="" href="#">{WA}WhatsApp</a><a class="btn tg" data-tg href="#">{TG}Telegram</a></div>
  </div>
</div></section>"""


def write(lang, slug, text):
    path = os.path.join(os.path.dirname(__file__), "..", BASE[lang].strip("/"), slug)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)
    assert "\u2014" not in text, f"long dash in {path}"


# ---------------------------------------------------------------------------
# Сборка страниц из текстов helicopter_content.py
# ---------------------------------------------------------------------------
import helicopter_content as HC

LANGS = ("ru", "en", "uk", "id", "tr", "zh")
CONTENT = {l: getattr(HC, l.upper()) for l in LANGS if hasattr(HC, l.upper())}
IMG = {"canggu-tanah-lot": "tanah-lot", "south-gwk-melasti": "gwk", "west-coast-kuta": "waves", "gwk-uluwatu": "cabin-uluwatu",
       "batur-rice-terraces": "volcano", "private-12": "beach-cliffs", "private-18": "cove", "private-25": "waves", "private-35": "penida-islets"}
TYPE = {k: ("private" if k.startswith("private") else "shared") for k in IMG}


def facts_html(facts):
    return '<div class="wrap"><div class="facts" style="margin-top:-36px">' + "".join(
        f'<div><span>{a}</span><b>{b}</b>' + (f"<em>{c}</em>" if c else "") + "</div>" for a, b, c in facts) + "</div></div>"


def build(L):
    C = CONTENT[L]; B = BASE[L]; cm = C["common"]
    langs = tuple(CONTENT)
    home = f'<a href="{B}">{C["crumb"]}</a>'
    P = lambda slug, title, desc, body, **kw: write(L, slug, page(L, slug, title, desc, body, langs=langs, **kw))

    # ----- Главная -----
    c = C["index"]
    stats = "".join(f"<div><b>{a}</b><span>{b}</span></div>" for a, b in c["stats"])
    sc, pc = c["shared_card"], c["private_card"]
    chips = lambda xs: "<ul>" + "".join(f"<li>{x}</li>" for x in xs) + "</ul>"
    why = "".join(f'<div data-reveal><span class="n">{i+1:02d}</span><h3>{h}</h3><p>{p}</p></div>' for i, (h, p) in enumerate(c["why"]))
    steps = "".join(f"<li data-reveal><h3>{h}</h3><p>{p}</p></li>" for h, p in c["steps"])
    strip = "".join(f'<figure data-reveal>{img(i, alt, "340px")}<figcaption>{cap}</figcaption></figure>' for i, cap, alt in c["strip"])
    # Reviews block shows only real reviews: add c["reviews"] = [(text, name), ...] when they exist.
    revs = "".join(f'<div class="review" data-reveal><span class="q">“</span><p>{t}</p><b>{n}</b></div>' for t, n in c.get("reviews", []))
    rev_sec = f"""<section class="sec" style="padding-top:0"><div class="wrap">
  {shead(c["rev_eyebrow"], c["rev_h2"])}
  <div class="reviews">{revs}</div>
</div></section>
""" if revs else ""
    body = f"""<section class="hero">
  <div class="bg">{img("beach-cliffs", c["hero_alt"], eager=True, w=1600, h=1067)}</div>
  <div class="wrap">
    <p class="eyebrow">{c["eyebrow"]}</p>
    <h1>{c["h1"]}</h1>
    <p class="lead">{c["lead"]}</p>
    <div class="btns"><a class="btn red" href="#choose">{c["choose_btn"]}</a><a class="btn glass" data-book="" href="#">WhatsApp</a></div>
    <div class="stats">{stats}</div>
  </div>
</section>
<section class="sec" id="choose"><div class="wrap">
  {shead(c["choose_eyebrow"], c["choose_h2"], c["choose_p"])}
  <div class="choose">
    <a class="choice" href="{B}shared.html" data-reveal>{img("cabin-cliffs", sc["alt"], "(max-width:860px) 100vw, 50vw")}
      <div class="in"><span class="k">{sc["k"]}</span><h3>{sc["h"]}</h3><p>{sc["p"]}</p>{chips(sc["chips"])}
      <div class="row"><b data-min-price="shared"></b><span class="arrow">{ARROW}</span></div></div></a>
    <a class="choice" href="{B}private.html" data-reveal>{img("pilot", pc["alt"], "(max-width:860px) 100vw, 50vw", style="object-position:30% 50%")}
      <div class="in"><span class="k">{pc["k"]}</span><h3>{pc["h"]}</h3><p>{pc["p"]}</p>{chips(pc["chips"])}
      <div class="row"><b>{pc["row"]}</b><span class="arrow">{ARROW}</span></div></div></a>
  </div>
</div></section>
<section class="sec" style="padding-top:0"><div class="wrap">
  {shead(c["routes_eyebrow"], c["routes_h2"], link=f'<a class="link" href="{B}shared.html">{cm["all_routes"]} {ARROW}</a>')}
  <div class="cards" data-routes="featured"></div>
</div></section>
<section class="sec dark"><div class="wrap">
  {shead(c["why_eyebrow"], c["why_h2"], c["why_p"])}
  <div class="why">{why}</div>
</div></section>
<section class="sec"><div class="wrap">
  {shead(c["how_eyebrow"], c["how_h2"], c["how_p"])}
  <ol class="steps">{steps}</ol>
</div></section>
<section class="sec" style="padding-top:0"><div class="wrap">
  {shead(c["see_eyebrow"], c["see_h2"])}
  <div class="strip">{strip}</div>
</div></section>
{rev_sec}{cta(L, c["cta_h2"], c["cta_p"])}"""
    ld = {"@context": "https://schema.org", "@type": "TouristTrip", "name": c["title"].split(" | ")[0], "description": c["desc"],
          "provider": {"@type": "Organization", "name": "BaliLocal", "url": DOMAIN + "/"},
          "offers": {"@type": "AggregateOffer", "priceCurrency": "IDR", "lowPrice": "1990000", "highPrice": "9990000"}}
    P("index.html", c["title"], c["desc"], body, og_img="beach-cliffs", ld=ld)

    # ----- Место в вертолёте -----
    c = C["shared"]
    how = "".join(f'<li style="border-color:var(--night-line)"><span>{i+1:02d}</span>{x}</li>' for i, x in enumerate(c["how"]))
    (h1_, l1, k1), (h2_, l2, k2) = c["cmp"]
    li = lambda xs: "".join(f"<li>{x}</li>" for x in xs)
    body = hero("cabin-cliffs", home, c["h1"], c["lead"], c["hero_alt"],
                f'<a class="btn red" href="#routes">{c["btn"]}</a><a class="btn glass" data-book="" href="#">WhatsApp</a>')
    body += f"""
{facts_html(c["facts"])}
<section class="sec" id="routes"><div class="wrap">
  {shead(c["routes_eyebrow"], c["routes_h2"], c["routes_p"])}
  <div class="cards" data-routes="shared"></div>
</div></section>
<section class="sec dark"><div class="wrap split">
  <div data-reveal><p class="eyebrow">{c["how_eyebrow"]}</p><h2>{c["how_h2"]}</h2>
    <ul class="points" style="border-color:var(--night-line)">{how}</ul></div>
  <div class="frame" data-reveal>{img("heli-pad", c["frame_alt"], "(max-width:920px) 100vw, 45vw", w=800, h=800)}</div>
</div></section>
<section class="sec"><div class="wrap">
  {shead(c["cmp_eyebrow"], c["cmp_h2"])}
  <div class="compare" data-reveal>
    <div><h3>{h1_}</h3><ul class="inc">{li(l1)}</ul><a class="link" href="#routes" style="margin-top:20px">{k1} {ARROW}</a></div>
    <div><h3>{h2_}</h3><ul class="inc">{li(l2)}</ul><a class="link" href="{B}private.html" style="margin-top:20px">{k2} {ARROW}</a></div>
  </div>
</div></section>
{cta(L, c["cta_h2"], c["cta_p"])}"""
    P("shared.html", c["title"], c["desc"], body, og_img="cabin-cliffs")

    # ----- Частный вертолёт -----
    c = C["private"]
    sp = f'<a href="{B}special.html" style="color:#fff">{c["special_link"]}</a>'
    why = "".join(f'<div data-reveal><span class="n">{i+1:02d}</span><h3>{h}</h3><p>{p.replace("{special}", sp)}</p></div>' for i, (h, p) in enumerate(c["why"]))
    body = hero("pilot", home, c["h1"], c["lead"], c["hero_alt"],
                f'<a class="btn red" href="#routes">{c["btn"]}</a><a class="btn glass" data-book-text="{esc(c["book"])}" href="#">WhatsApp</a>')
    body += f"""
{facts_html(c["facts"])}
<section class="sec" id="routes"><div class="wrap">
  {shead(c["routes_eyebrow"], c["routes_h2"], c["routes_p"])}
  <div class="cards" data-routes="private"></div>
</div></section>
<section class="sec dark"><div class="wrap">
  {shead(c["why_eyebrow"], c["why_h2"], c["why_p"])}
  <div class="why">{why}</div>
</div></section>
{cta(L, c["cta_h2"], c["cta_p"], "cove")}"""
    P("private.html", c["title"], c["desc"], body, og_img="pilot")

    # ----- Трансферы -----
    c = C["transfers"]
    body = hero("islands-agung", home, c["h1"], c["lead"], c["hero_alt"])
    body += f"""
<section class="sec"><div class="wrap">
  {shead(c["dest_eyebrow"], c["dest_h2"], c["dest_p"])}
  <div class="cards" data-routes="transfer"></div>
</div></section>
<section class="sec" style="padding-top:0"><div class="wrap"><div class="split">
  <div class="frame" data-reveal style="aspect-ratio:4/3">{img("east-coast", c["any_alt"], "(max-width:920px) 100vw, 45vw")}</div>
  <div data-reveal><p class="eyebrow">{c["any_eyebrow"]}</p><h2>{c["any_h2"]}</h2>
    <p class="lead" style="margin-top:18px">{c["any_p"]}</p>
    <ul class="inc" style="margin:22px 0 26px">{"".join(f"<li>{x}</li>" for x in c["any_list"])}</ul>
    <a class="btn red" data-book-text="{esc(c["any_book"])}" href="#">{c["any_btn"]}</a></div>
</div></div></section>
{cta(L, c["cta_h2"], c["cta_p"], "penida-pool")}"""
    P("transfers.html", c["title"], c["desc"], body, og_img="islands-agung")

    # ----- Особые полёты -----
    c = C["special"]
    cards = "".join(f"""<article class="occ" data-reveal><div class="ph">{img(i, k, "(max-width:860px) 100vw, 50vw")}</div>
  <div class="body"><span class="eyebrow">{k}</span><h3>{h}</h3><p>{p}</p><a class="btn red sm" data-book-text="{esc(bt)}" href="#">{c["occ_btn"]}</a></div></article>""" for i, k, h, p, bt in c["occ"])
    steps = "".join(f"<li data-reveal><h3>{h}</h3><p>{p}</p></li>" for h, p in c["steps"])
    body = hero("cove", home, c["h1"], c["lead"], c["hero_alt"])
    body += f"""
<section class="sec"><div class="wrap">
  {shead(c["occ_eyebrow"], c["occ_h2"], c["occ_p"])}
  <div class="occs">{cards}</div>
</div></section>
<section class="sec dark"><div class="wrap">
  {shead(c["prep_eyebrow"], c["prep_h2"])}
  <ol class="steps dark-steps">{steps}</ol>
</div></section>
{cta(L, c["cta_h2"], c["cta_p"])}"""
    P("special.html", c["title"], c["desc"], body, og_img="cove")

    # ----- Безопасность -----
    c = C["safety"]
    rows = "".join(f'<div class="rule" data-reveal><h3>{a}</h3><p>{b}</p></div>' for a, b in c["rules"])
    board = "".join(f"<li>{x}</li>" for x in c["board"])
    fl = f'<a href="{B}faq.html" style="color:#fff">{c["faq_link"]}</a>'
    body = hero("heli-white", home, c["h1"], c["lead"], c["hero_alt"])
    body += f"""
<section class="sec"><div class="wrap">
  {shead(c["rules_eyebrow"], c["rules_h2"])}
  <div class="rules">{rows}</div>
</div></section>
<section class="sec dark"><div class="wrap split">
  <div data-reveal><p class="eyebrow">{c["board_eyebrow"]}</p><h2>{c["board_h2"]}</h2>
    <ul class="inc" style="margin-top:26px;color:#e9eef3">{board}</ul></div>
  <div class="frame" data-reveal>{img("cockpit-sky", c["frame_alt"], "(max-width:920px) 100vw, 45vw", w=800, h=341, style="object-position:60% 50%")}</div>
</div></section>
{cta(L, c["cta_h2"], c["cta_p"].replace("{faq}", fl), "volcano")}"""
    P("safety.html", c["title"], c["desc"], body, og_img="heli-white")

    # ----- FAQ -----
    c = C["faq"]
    items = "".join(f'<details class="qa" data-reveal><summary>{q}</summary><p>{a}</p></details>' for q, a in c["qa"])
    ld = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
        {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in c["qa"]]}
    body = hero("volcano", home, c["h1"], c["lead"], c["hero_alt"])
    body += f"""
<section class="sec"><div class="wrap narrow"><div class="faq">{items}</div></div></section>
{cta(L, c["cta_h2"], c["cta_p"], "waves")}"""
    P("faq.html", c["title"], c["desc"], body, og_img="volcano", ld=ld)

    # ----- Контакты -----
    c = C["contact"]
    body = hero("rice-aerial", home, c["h1"], c["lead"], c["hero_alt"])
    body += f"""
<section class="sec"><div class="wrap contact-grid">
  <form id="bookform" class="bookform" data-reveal>
    <h2>{c["form_h2"]}</h2>
    <label>{c["route"]}<select name="route"></select></label>
    <div class="two">
      <label>{c["date"]}<input type="date" name="date"></label>
      <label>{c["people"]}<select name="people"><option>1</option><option selected>2</option><option>3</option><option>4</option><option value="5+">{c["more4"]}</option></select></label>
    </div>
    <label>{c["hotel"]} <small>{c["hotel_small"]}</small><input type="text" name="hotel" autocomplete="off" placeholder="{esc(c["hotel_ph"])}"></label>
    <label>{c["note"]} <small>{c["note_small"]}</small><textarea name="note" rows="3" placeholder="{esc(c["note_ph"])}"></textarea></label>
    <button class="btn wa" type="submit">{WA}{c["submit"]}</button>
    <p class="small muted" style="margin:12px 0 0">{c["privacy"]}</p>
  </form>
  <aside class="contacts" data-reveal>
    <h2>{c["side_h2"]}</h2>
    <p class="muted">{c["side_p"]}</p>
    <div class="btns" style="flex-direction:column;margin:22px 0">
      <a class="btn wa" data-book="" href="#">{WA}WhatsApp +62 877 6899 2943</a>
      <a class="btn tg" data-tg href="#">{TG}Telegram</a>
    </div>
    <hr>
    <h3>{c["pads_h3"]}</h3>
    <ul class="inc">{"".join(f"<li>{x}</li>" for x in c["pads"])}</ul>
    <p class="small muted" style="margin-top:16px">{c["pads_note"]}</p>
  </aside>
</div></section>"""
    P("contact.html", c["title"], c["desc"], body, og_img="rice-aerial")

    # ----- Маршруты -----
    for rid, (h1, title, desc) in C["tours"].items():
        typ = TYPE[rid]
        listing = "shared.html" if typ == "shared" else "private.html"
        body = f"""<div id="tour">
<section class="tour-hero">
  <div class="bg" data-t="hero-img"></div>
  <div class="wrap">
    <p class="crumbs">{home} · <a href="{B}{listing}">{cm[typ]}</a></p>
    <h1>{h1}</h1>
  </div>
</section>
<div class="wrap"><div class="facts" data-t="facts"></div></div>
<section class="sec"><div class="wrap tour-grid">
  <div>
    <p class="eyebrow" data-reveal>{cm["about"]}</p>
    <p class="tour-text" data-t="text" data-reveal></p>
    <h2 style="margin-top:clamp(30px,4vw,52px)" data-reveal>{cm["see"]}</h2>
    <ol class="points" data-t="points"></ol>
    <div class="gallery" data-t="gallery"></div>
  </div>
  <aside class="book" data-reveal>
    <h2>{cm["price"]}</h2>
    <div data-t="price"></div>
    <div class="btns">
      <a class="btn red" data-book="{rid}" href="#">{cm["book_wa"]}</a>
      <a class="btn ghost" data-tg href="#">{cm["tg"]}</a>
    </div>
    <p class="small muted">{cm["pay_note"]}</p>
    <hr>
    <h3>{cm["included"]}</h3>
    <ul class="inc" data-t="inc"></ul>
  </aside>
</div></section>
<section class="sec" style="padding-top:0"><div class="wrap">
  {shead(cm["more"], cm["other"], link=f'<a class="link" href="{B}{listing}">{cm["all_routes"]} {ARROW}</a>')}
  <div class="cards" data-routes="except:{rid}"></div>
</div></section>
</div>"""
        ld = {"@context": "https://schema.org", "@type": "TouristTrip", "name": h1.replace("<b>", "").replace("</b>", ""),
              "description": desc, "provider": {"@type": "Organization", "name": "BaliLocal", "url": DOMAIN + "/"}}
        P(f"tour-{rid}.html", title, desc, body, og_img=IMG[rid], route=rid, ld=ld)


SLUGS = ["index.html", "shared.html", "private.html", "transfers.html", "special.html", "safety.html", "faq.html", "contact.html"] + [f"tour-{k}.html" for k in IMG]


def sitemap():
    urls = []
    for l in CONTENT:
        for s in SLUGS:
            urls.append(f"  <url><loc>{DOMAIN}{BASE[l]}{'' if s == 'index.html' else s}</loc></url>")
    path = os.path.join(os.path.dirname(__file__), "..", "helicopter", "sitemap.xml")
    with open(path, "w", encoding="utf-8") as f:
        f.write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "\n".join(urls) + "\n</urlset>\n")


if __name__ == "__main__":
    for l in CONTENT:
        build(l)
    sitemap()
    print("ok", list(CONTENT))
