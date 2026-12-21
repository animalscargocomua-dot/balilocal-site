"""Генерирует статические страницы раздела «Полёты на вертолёте» (/ru/helicopter/ и др.).

Результат - обычные HTML-файлы, их можно править руками и просто заливать на хостинг.
Цены, маршруты и точки маршрутов НЕ здесь, а в /helicopter/data.js (страницы читают его в браузере).
Здесь только каркас страниц, заголовки и SEO-теги.

Запуск из корня репозитория:  python3 _build/helicopter_pages.py
"""
import html, json, os

DOMAIN = "https://gobalilocal.com"
BASE = {"ru": "/ru/helicopter/", "en": "/helicopter/", "uk": "/uk/helicopter/", "id": "/id/helicopter/"}
LOCALE = {"ru": "ru_RU", "en": "en_US", "uk": "uk_UA", "id": "id_ID"}
V = "3"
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
    ldj = f'<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>\n' if ld else ""
    robots = '<meta name="robots" content="noindex"><!-- черновик: убрать noindex, когда раздел готов -->\n' if NOINDEX else ""
    skip = {"ru": "К содержанию", "uk": "До змісту", "en": "Skip to content", "id": "Ke konten"}[lang]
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
<link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" href="/assets/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">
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
# Русский
# ---------------------------------------------------------------------------
def ru():
    L = "ru"
    B = BASE[L]
    home = f'<a href="{B}">Полёты на вертолёте</a>'

    # ----- Место в вертолёте -----
    body = hero("cabin-cliffs", home, "Место <b>в вертолёте</b>",
                "Общий полёт: вы платите только за своё кресло, а вертолёт делите с другими гостями. До 4 пассажиров на борту, вылеты из Чангу и Нуса-Дуа.",
                "Пассажирка снимает скалы из окна вертолёта",
                f'<a class="btn red" href="#routes">Выбрать маршрут</a><a class="btn glass" data-book="" href="#">WhatsApp</a>')
    body += f"""
<div class="wrap"><div class="facts" style="margin-top:-36px">
  <div><span>Цена</span><b>от 1 990 000 IDR</b><em>за одно место</em></div>
  <div><span>Длительность</span><b>10, 15 или 55 минут</b></div>
  <div><span>На борту</span><b>до 4 пассажиров</b></div>
  <div><span>Площадки</span><b>Чангу (Табанан), Нуса-Дуа</b></div>
</div></div>
<section class="sec" id="routes"><div class="wrap">
  {shead("Маршруты", "Пять полётов <b>на выбор</b>", "Цены указаны за одного человека. Нажмите на маршрут, чтобы увидеть точки полёта и что включено.")}
  <div class="cards" data-routes="shared"></div>
</div></section>
<section class="sec dark"><div class="wrap split">
  <div data-reveal>
    <p class="eyebrow">Как проходит общий полёт</p>
    <h2>Вы, пилот и ещё <b>пара гостей</b></h2>
    <ul class="points" style="border-color:var(--night-line)">
      <li style="border-color:var(--night-line)"><span>01</span>Бронируете место на нужный маршрут и время.</li>
      <li style="border-color:var(--night-line)"><span>02</span>Мы сообщаем вес для рассадки и подтверждаем вылет.</li>
      <li style="border-color:var(--night-line)"><span>03</span>Приезжаете на площадку за 15 минут до взлёта.</li>
      <li style="border-color:var(--night-line)"><span>04</span>Инструктаж, наушники, посадка, и вертолёт поднимается.</li>
      <li style="border-color:var(--night-line)"><span>05</span>Пилот рассаживает гостей так, чтобы у каждого был хороший вид.</li>
    </ul>
  </div>
  <div class="frame" data-reveal>{img("heli-pad", "Вертолёт на площадке перед вылетом", "(max-width:920px) 100vw, 45vw", w=800, h=800)}</div>
</div></section>
<section class="sec"><div class="wrap">
  {shead("Сравнение", "Общий или <b>частный?</b>")}
  <div class="compare" data-reveal>
    <div><h3>Место в вертолёте</h3><ul class="inc"><li>Платите только за себя</li><li>Фиксированные маршруты и время</li><li>Вылет из Чангу или Нуса-Дуа</li><li>Удобно для одного-двух человек</li></ul>
      <a class="link" href="#routes" style="margin-top:20px">Маршруты {ARROW}</a></div>
    <div><h3>Частный вертолёт</h3><ul class="inc"><li>Весь вертолёт только для вас, до 4 человек</li><li>Время вылета выбираете сами</li><li>Маршрут можно подстроить</li><li>Для пар, семей и сюрпризов</li></ul>
      <a class="link" href="{B}private.html" style="margin-top:20px">Частный полёт {ARROW}</a></div>
  </div>
</div></section>
{cta(L, "Не знаете, какой <b>маршрут выбрать?</b>", "Напишите, где вы живёте и что хотите увидеть. Подскажем полёт и ближайшую площадку.")}"""
    write(L, "shared.html", page(L, "shared.html", "Место в вертолёте над Бали: от 1 990 000 IDR | BaliLocal",
                                 "Общий полёт на вертолёте над Бали: платите только за своё место. 10, 15 или 55 минут: Танах-Лот, Улувату, GWK, вулкан Батур. Вылет из Чангу и Нуса-Дуа.",
                                 body, og_img="cabin-cliffs"))

    # ----- Частный вертолёт -----
    body = hero("pilot", home, "Частный <b>вертолёт</b>",
                "Весь вертолёт только для вас и ваших близких, до 4 человек. Вылет с площадки в Унгасане, рядом с Улувату, в удобное вам время.",
                "Пилот в кабине вертолёта",
                f'<a class="btn red" href="#routes">Выбрать полёт</a><a class="btn glass" data-book-text="Частный вертолёт" href="#">WhatsApp</a>')
    body += f"""
<div class="wrap"><div class="facts" style="margin-top:-36px">
  <div><span>Цена</span><b>за весь вертолёт</b><em>а не за место</em></div>
  <div><span>Длительность</span><b>12, 18, 25 или 35 минут</b></div>
  <div><span>На борту</span><b>до 4 человек</b></div>
  <div><span>Площадка</span><b>Унгасан, юг Бали</b></div>
</div></div>
<section class="sec" id="routes"><div class="wrap">
  {shead("Обзорные полёты", "Выберите <b>сколько лететь</b>", "Чем дольше полёт, тем дальше от площадки: от скал Улувату до западного берега и Нуса-Пениды.")}
  <div class="cards" data-routes="private"></div>
</div></section>
<section class="sec dark"><div class="wrap">
  {shead("Почему частный", "Полёт, который <b>подстроится под вас</b>", "Общий полёт идёт по расписанию. Частный начинается, когда удобно вам.")}
  <div class="why">
    <div data-reveal><span class="n">01</span><h3>Только ваши люди</h3><p>Никаких незнакомцев на соседнем кресле. Можно говорить, смеяться и снимать сколько хочется.</p></div>
    <div data-reveal><span class="n">02</span><h3>Ваше время</h3><p>Рассвет, закат или середина дня: подберём слот под ваши планы.</p></div>
    <div data-reveal><span class="n">03</span><h3>Свой маршрут</h3><p>Хотите пролететь над своей виллой или конкретным пляжем? Скажите, пилот проверит, можно ли.</p></div>
    <div data-reveal><span class="n">04</span><h3>Повод для сюрприза</h3><p>Предложение, годовщина, день рождения. Смотрите <a href="{B}special.html" style="color:#fff">особые полёты</a>.</p></div>
    <div data-reveal><span class="n">05</span><h3>Рядом с Улувату</h3><p>Площадка на юге: удобно, если вы живёте на Буките, в Джимбаране или Нуса-Дуа.</p></div>
    <div data-reveal><span class="n">06</span><h3>Трансфер из отеля</h3><p>Заберём и отвезём обратно, если предупредите за 2 дня.</p></div>
  </div>
</div></section>
{cta(L, "Забронируйте <b>весь вертолёт</b>", "Напишите дату, сколько вас и сколько минут хотите лететь. Пришлём цену и свободное время.", "cove")}"""
    write(L, "private.html", page(L, "private.html", "Частный вертолёт на Бали: полёт только для вас | BaliLocal",
                                  "Аренда частного вертолёта на Бали для 1-4 человек: обзорные полёты 12, 18, 25 и 35 минут с площадки в Унгасане у Улувату. Время и маршрут под вас.",
                                  body, og_img="pilot"))

    # ----- Трансферы -----
    body = hero("islands-agung", home, "Трансферы <b>на вертолёте</b>",
                "Вместо двух часов в пробке или парома по волнам: 15-35 минут в воздухе до Убуда, Нуса-Пениды, Гили или Ломбока.",
                "Остров Нуса-Пенида и вулкан Агунг на горизонте")
    body += f"""
<section class="sec"><div class="wrap">
  {shead("Направления", "Куда <b>долететь</b>", "Цена трансфера зависит от числа пассажиров, багажа и площадки посадки, поэтому считаем её под ваш запрос.")}
  <div class="cards" data-routes="transfer"></div>
</div></section>
<section class="sec" style="padding-top:0"><div class="wrap">
  <div class="split">
    <div class="frame" data-reveal style="aspect-ratio:4/3">{img("east-coast", "Восточное побережье Бали и вулкан", "(max-width:920px) 100vw, 45vw")}</div>
    <div data-reveal>
      <p class="eyebrow">Под запрос</p>
      <h2>Любой маршрут, <b>который нужен вам</b></h2>
      <p class="lead" style="margin-top:18px">Нет нужного направления в списке? Напишите, откуда и куда хотите долететь, сколько вас и сколько багажа. Проверим площадки для посадки и пришлём цену.</p>
      <ul class="inc" style="margin:22px 0 26px"><li>Аэропорт, отель, вилла, соседний остров</li><li>Багаж обсуждаем заранее: место в вертолёте ограничено</li><li>Можно совместить трансфер с обзорным полётом</li></ul>
      <a class="btn red" data-book-text="Трансфер на вертолёте, свой маршрут" href="#">Запросить цену</a>
    </div>
  </div>
</div></section>
{cta(L, "Долетите <b>быстрее дороги</b>", "Сообщите дату, маршрут и число пассажиров. Ответим с ценой и временем вылета.", "penida-pool")}"""
    write(L, "transfers.html", page(L, "transfers.html", "Трансфер на вертолёте с Бали: Убуд, Нуса-Пенида, Гили, Ломбок | BaliLocal",
                                    "Трансферы на вертолёте по Бали и на соседние острова: Чангу, Убуд, Нуса-Пенида, Гили, Ломбок. Любой маршрут под запрос, цену считаем под вас.",
                                    body, og_img="islands-agung"))

    # ----- Особые полёты -----
    occ = [
        ("cove", "Предложение руки и сердца", "Кольцо над океаном", "Пилот выберет красивую точку над скалами или бухтой, а мы поможем всё сохранить в секрете до последней минуты. Можно договориться о фото и видео.", "Особый полёт: предложение руки и сердца"),
        ("penida-tall", "День рождения", "Подарок, который не забудут", "Частный полёт для именинника и близких. Подскажем время с самым мягким светом и маршрут, который подойдёт по длительности.", "Особый полёт: день рождения"),
        ("beach-cliffs", "Свадьба", "Первые минуты в браке над Бали", "Полёт для пары после церемонии или фотосессии на фоне вертолёта. Время согласуем с вашим организатором.", "Особый полёт: свадьба"),
        ("cabin-uluwatu", "Фото и видео с воздуха", "Кадры, которые не снять с дрона", "Съёмка из кабины для блогеров, фотографов и тех, кто хочет снять свою виллу или отель. Маршрут и высоту обсуждаем заранее.", "Особый полёт: фото и видео с воздуха"),
    ]
    cards = "".join(f"""<article class="occ" data-reveal>
  <div class="ph">{img(i, k, "(max-width:860px) 100vw, 50vw")}</div>
  <div class="body"><span class="eyebrow">{k}</span><h3>{h}</h3><p>{p}</p><a class="btn red sm" data-book-text="{esc(bt)}" href="#">Обсудить в WhatsApp</a></div>
</article>""" for i, k, h, p, bt in occ)
    body = hero("cove", home, "Особые <b>полёты</b>",
                "Предложение, день рождения, свадьба или съёмка: частный вертолёт на ваш повод, с маршрутом и временем под задумку.",
                "Бухта с белым пляжем, вид сверху")
    body += f"""
<section class="sec"><div class="wrap">
  {shead("Поводы", "Для особенного <b>момента</b>", "Все особые полёты проходят на частном вертолёте: на борту только вы и ваши гости, до 4 человек.")}
  <div class="occs">{cards}</div>
</div></section>
<section class="sec dark"><div class="wrap">
  {shead("Как готовим", "Сюрприз без <b>лишних хлопот</b>")}
  <ol class="steps dark-steps">
    <li data-reveal><h3>Рассказываете идею</h3><p>Что за повод, сколько гостей, какая дата.</p></li>
    <li data-reveal><h3>Подбираем полёт</h3><p>Маршрут, длительность и время с лучшим светом.</p></li>
    <li data-reveal><h3>Договариваемся о деталях</h3><p>Цветы, фото, трансфер, секретность до момента.</p></li>
    <li data-reveal><h3>Вы в небе</h3><p>Остальное делает пилот и вид за окном.</p></li>
  </ol>
</div></section>
{cta(L, "Расскажите <b>о своём поводе</b>", "Напишите в WhatsApp или Telegram, придумаем полёт вместе.", "penida-islets")}"""
    write(L, "special.html", page(L, "special.html", "Особые полёты на вертолёте на Бали: предложение, свадьба, день рождения | BaliLocal",
                                  "Предложение руки и сердца, день рождения, свадьба или фото и видео с воздуха: частный полёт на вертолёте над Бали под ваш повод.",
                                  body, og_img="cove"))

    # ----- Безопасность -----
    body = hero("heli-white", home, "Безопасность <b>и правила</b>",
                "Летают наши партнёры-операторы с собственными вертолётами и лицензированными пилотами. Ниже всё, что важно знать до полёта.",
                "Белый вертолёт в полёте")
    rules = [
        ("Вертолёты", "Современные вертолёты партнёров-операторов, которые проходят регулярное техническое обслуживание."),
        ("Пилоты", "Опытные лицензированные пилоты, которые летают над Бали каждый день и знают местную погоду."),
        ("Погода", "Взлетаем только при безопасной погоде. Решение принимает пилот, и оно не обсуждается."),
        ("Если погода плохая", "Переносим полёт на другое время в тот же день или на другой день. Если ни один вариант не подходит, возвращаем деньги полностью."),
        ("Пассажиры", "До 4 пассажиров в одном вертолёте."),
        ("Вес", "Ограничение по весу и рассадку уточняем при бронировании: это важно для балансировки вертолёта."),
        ("Дети", "Дети от 2 лет летают на отдельном месте."),
        ("Когда приезжать", "За 15 минут до вылета: регистрация и инструктаж."),
        ("Трансфер из отеля", "По запросу, предупредите нас минимум за 2 дня."),
    ]
    rows = "".join(f'<div class="rule" data-reveal><h3>{a}</h3><p>{b}</p></div>' for a, b in rules)
    body += f"""
<section class="sec"><div class="wrap">
  {shead("Правила", "Коротко <b>о главном</b>")}
  <div class="rules">{rows}</div>
</div></section>
<section class="sec dark"><div class="wrap split">
  <div data-reveal>
    <p class="eyebrow">На борту</p>
    <h2>Перед взлётом <b>и в воздухе</b></h2>
    <ul class="inc" style="margin-top:26px;color:#e9eef3">
      <li>Перед полётом короткий инструктаж: как садиться, где держать вещи, как пристегнуться.</li>
      <li>Подходите к вертолёту только вместе с сопровождающим и только спереди.</li>
      <li>Ремни не отстёгиваем до полной остановки винта.</li>
      <li>Телефон и камеру держите на ремешке или крепко в руке, окна не открываются.</li>
      <li>Шляпы, кепки и лёгкие вещи убираем до посадки в вертолёт.</li>
    </ul>
  </div>
  <div class="frame" data-reveal>{img("cockpit-sky", "Кабина вертолёта в полёте", "(max-width:920px) 100vw, 45vw", w=800, h=341, style="object-position:60% 50%")}</div>
</div></section>
{cta(L, "Остались <b>вопросы?</b>", "Спросите нас в WhatsApp или Telegram, ответим по-русски. Ещё больше ответов в разделе <a href=\"" + B + "faq.html\" style=\"color:#fff\">вопросы</a>.", "volcano")}"""
    write(L, "safety.html", page(L, "safety.html", "Безопасность полётов на вертолёте на Бали: правила и погода | BaliLocal",
                                 "Правила полётов на вертолёте над Бали: лицензированные пилоты, полёт только в безопасную погоду, перенос или полный возврат, дети от 2 лет, вес, трансфер.",
                                 body, og_img="heli-white"))

    # ----- FAQ -----
    faq = [
        ("Сколько длится полёт?", "Общие полёты идут 10, 15 или 55 минут, частные 12, 18, 25 или 35 минут. С учётом регистрации и инструктажа закладывайте около часа на площадке."),
        ("Что будет, если погода плохая?", "Летим только при безопасной погоде, решение принимает пилот. Если погода не позволяет, переносим полёт на другое время в тот же день или на другой день. Если ни один вариант не подходит, возвращаем деньги полностью."),
        ("Можно лететь с детьми?", "Да. Дети от 2 лет летают на отдельном месте, место оплачивается как обычное. Скажите при бронировании, сколько детей и какого возраста."),
        ("Есть ли ограничение по весу?", "Да, для балансировки вертолёта пилоту нужен вес каждого пассажира. Ограничение и рассадку уточняем при бронировании."),
        ("Как оплатить полёт?", "Способ оплаты обсуждаем в переписке при бронировании. Цены на сайте указаны в индонезийских рупиях, на площадке ничего не доплачиваете."),
        ("Чем общий полёт отличается от частного?", "В общем полёте вы покупаете одно место и летите с другими гостями по готовому маршруту. В частном весь вертолёт ваш: до 4 человек, удобное время и маршрут можно подстроить."),
        ("Можно ли заказать свой маршрут?", "Да, на частном вертолёте или как трансфер. Напишите, что хотите увидеть или куда долететь, пилот проверит маршрут и площадки, а мы пришлём цену."),
        ("Откуда вылет?", "Общие полёты вылетают из Чангу (Табанан) и Нуса-Дуа, частные из Унгасана на юге, рядом с Улувату. Точный адрес пришлём при подтверждении."),
        ("Что взять с собой?", "Солнцезащитные очки, телефон или камеру на ремешке и удобную обувь. Тёмная одежда меньше бликует в стекле на фото. Шляпы и лёгкие вещи перед посадкой уберите."),
        ("Можно забрать нас из отеля?", "Да, трансфер до площадки и обратно организуем по запросу. Предупредите нас минимум за 2 дня."),
    ]
    items = "".join(f'<details class="qa" data-reveal><summary>{q}</summary><p>{a}</p></details>' for q, a in faq)
    ld = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
        {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in faq]}
    body = hero("volcano", home, "Частые <b>вопросы</b>", "Коротко о погоде, детях, оплате и о том, что взять с собой.", "Вулкан над облаками")
    body += f"""
<section class="sec"><div class="wrap narrow">
  <div class="faq">{items}</div>
</div></section>
{cta(L, "Не нашли <b>ответ?</b>", "Напишите нам, ответит человек, по-русски или по-английски.", "waves")}"""
    write(L, "faq.html", page(L, "faq.html", "Вопросы о полётах на вертолёте на Бали: погода, дети, оплата | BaliLocal",
                              "Ответы на частые вопросы о полётах на вертолёте над Бали: длительность, плохая погода, дети, вес, оплата, свой маршрут, что взять с собой.",
                              body, og_img="volcano", ld=ld))

    # ----- Контакты и бронирование -----
    body = hero("rice-aerial", home, "Бронирование <b>и контакты</b>",
                "Заполните форму, и откроется WhatsApp с готовым сообщением. Или просто напишите нам в мессенджер.",
                "Рисовые террасы, вид с вертолёта")
    body += f"""
<section class="sec"><div class="wrap contact-grid">
  <form id="bookform" class="bookform" data-reveal>
    <h2>Заявка <b>на полёт</b></h2>
    <label>Маршрут<select name="route"></select></label>
    <div class="two">
      <label>Дата<input type="date" name="date"></label>
      <label>Сколько человек<select name="people"><option>1</option><option selected>2</option><option>3</option><option>4</option><option value="5+">больше 4</option></select></label>
    </div>
    <label>Отель или район <small>(если нужен трансфер)</small><input type="text" name="hotel" autocomplete="off" placeholder="Например, Семиньяк"></label>
    <label>Комментарий <small>(необязательно)</small><textarea name="note" rows="3" placeholder="Повод, удобное время, вопросы"></textarea></label>
    <button class="btn wa" type="submit">{WA}Отправить в WhatsApp</button>
    <p class="small muted" style="margin:12px 0 0">Форма ничего не хранит: текст уходит прямо в чат WhatsApp, и вы видите его перед отправкой.</p>
  </form>
  <aside class="contacts" data-reveal>
    <h2>Или напишите <b>сразу</b></h2>
    <p class="muted">Отвечаем на русском и английском. Обычно в течение часа днём по времени Бали.</p>
    <div class="btns" style="flex-direction:column;margin:22px 0">
      <a class="btn wa" data-book="" href="#">{WA}WhatsApp +62 877 6899 2943</a>
      <a class="btn tg" data-tg href="#">{TG}Telegram</a>
    </div>
    <hr>
    <h3>Площадки вылета</h3>
    <ul class="inc"><li>Чангу (Табанан): общие полёты по западному берегу</li><li>Нуса-Дуа: общие полёты по югу</li><li>Унгасан, рядом с Улувату: частные полёты</li></ul>
    <p class="small muted" style="margin-top:16px">Точный адрес площадки пришлём вместе с подтверждением брони.</p>
  </aside>
</div></section>"""
    write(L, "contact.html", page(L, "contact.html", "Забронировать полёт на вертолёте на Бали | BaliLocal",
                                  "Бронирование полёта на вертолёте над Бали: выберите маршрут, дату и число гостей, и откроется WhatsApp с готовым сообщением. Или напишите в Telegram.",
                                  body, og_img="rice-aerial"))

    # ----- Страницы маршрутов -----
    tours = {
        "canggu-tanah-lot": ("Чангу и <b>Танах-Лот</b>", "Вертолёт над Танах-Лот и Чангу, 10 минут: 1 990 000 IDR | BaliLocal",
                             "10 минут на вертолёте над побережьем Чангу, пляжем Бату-Болонг и храмом Танах-Лот. Место в общем вертолёте 1 990 000 рупий, вылет из Табанана.", "shared"),
        "south-gwk-melasti": ("Юг Бали: <b>GWK и Меласти</b>", "Вертолёт над GWK и пляжем Меласти, 10 минут: 1 990 000 IDR | BaliLocal",
                              "10 минут над югом Бали: статуя GWK, пляж Меласти и лагуны Нуса-Дуа. Место в общем вертолёте 1 990 000 рупий, вылет из Нуса-Дуа.", "shared"),
        "west-coast-kuta": ("Западное побережье <b>до Куты</b>", "Вертолёт над Чангу, Семиньяком и Кутой, 15 минут: 2 990 000 IDR | BaliLocal",
                            "15 минут вдоль западного берега Бали: Чангу, Семиньяк, Легиан и Кута. Место в общем вертолёте 2 990 000 рупий.", "shared"),
        "gwk-uluwatu": ("GWK, Улувату и <b>скалы юга</b>", "Вертолёт над Улувату и GWK, 15 минут: 2 990 000 IDR | BaliLocal",
                        "15 минут на вертолёте над югом Бали: статуя GWK, скалы Букита, храм Улувату и пляжи Паданг-Паданг. Место в общем вертолёте 2 990 000 рупий, вылет из Нуса-Дуа.", "shared"),
        "batur-rice-terraces": ("Вулкан Батур и <b>рисовые террасы</b>", "Вертолёт к вулкану Батур и террасам Джатилувих, 55 минут | BaliLocal",
                                "55 минут через весь Бали: вулкан Батур, озеро, рисовые террасы Тегаллаланг и Джатилувих. Место в общем вертолёте 9 990 000 рупий.", "shared"),
        "private-12": ("Частный полёт <b>12 минут</b>", "Частный вертолёт над Улувату, 12 минут | BaliLocal",
                       "Частный вертолёт на 12 минут для 1-4 человек: скалы и храм Улувату, пляжи Букита. Вылет из Унгасана.", "private"),
        "private-18": ("Частный полёт <b>18 минут</b>", "Частный вертолёт над югом Бали, 18 минут | BaliLocal",
                       "Частный вертолёт на 18 минут: Улувату, статуя GWK, пляж Меласти и Нуса-Дуа. Только ваша компания, до 4 человек.", "private"),
        "private-25": ("Частный полёт <b>25 минут</b>", "Частный вертолёт: юг Бали и Танах-Лот, 25 минут | BaliLocal",
                       "Частный полёт на 25 минут от Улувату вдоль западного берега до Чангу и храма Танах-Лот. До 4 человек, вылет из Унгасана.", "private"),
        "private-35": ("Частный полёт <b>35 минут</b>", "Частный вертолёт к Нуса-Пениде, 35 минут | BaliLocal",
                       "Частный полёт на 35 минут: юг Бали и пролив к берегам Нуса-Пениды. Маршрут подстроим под вас, до 4 человек.", "private"),
    }
    IMG = {"canggu-tanah-lot": "tanah-lot", "south-gwk-melasti": "gwk", "west-coast-kuta": "waves", "gwk-uluwatu": "cabin-uluwatu",
           "batur-rice-terraces": "volcano", "private-12": "beach-cliffs", "private-18": "cove", "private-25": "waves", "private-35": "penida-islets"}
    for rid, (h1, title, desc, typ) in tours.items():
        listing = "shared.html" if typ == "shared" else "private.html"
        lname = "Место в вертолёте" if typ == "shared" else "Частный вертолёт"
        body = f"""<div id="tour">
<section class="tour-hero">
  <div class="bg" data-t="hero-img"></div>
  <div class="wrap">
    <p class="crumbs">{home} · <a href="{B}{listing}">{lname}</a></p>
    <h1>{h1}</h1>
  </div>
</section>
<div class="wrap"><div class="facts" data-t="facts"></div></div>
<section class="sec"><div class="wrap tour-grid">
  <div>
    <p class="eyebrow" data-reveal>О полёте</p>
    <p class="tour-text" data-t="text" data-reveal></p>
    <h2 style="margin-top:clamp(30px,4vw,52px)" data-reveal>Что <b>увидите</b></h2>
    <ol class="points" data-t="points"></ol>
    <div class="gallery" data-t="gallery"></div>
  </div>
  <aside class="book" data-reveal>
    <h2>Стоимость</h2>
    <div data-t="price"></div>
    <div class="btns">
      <a class="btn red" data-book="{rid}" href="#">Забронировать в WhatsApp</a>
      <a class="btn ghost" data-tg href="#">Написать в Telegram</a>
    </div>
    <p class="small muted">Оплата и детали в переписке. Если погода нелётная, перенесём или вернём деньги полностью.</p>
    <hr>
    <h3>Что включено</h3>
    <ul class="inc" data-t="inc"></ul>
  </aside>
</div></section>
<section class="sec" style="padding-top:0"><div class="wrap">
  {shead("Ещё полёты", "Другие <b>маршруты</b>", link=f'<a class="link" href="{B}{listing}">Все маршруты {ARROW}</a>')}
  <div class="cards" data-routes="except:{rid}"></div>
</div></section>
</div>"""
        ld = {"@context": "https://schema.org", "@type": "TouristTrip", "name": html.unescape(h1.replace("<b>", "").replace("</b>", "")),
              "description": desc, "provider": {"@type": "Organization", "name": "BaliLocal", "url": DOMAIN + "/"}}
        write(L, f"tour-{rid}.html", page(L, f"tour-{rid}.html", title, desc, body, og_img=IMG[rid], route=rid, ld=ld))


if __name__ == "__main__":
    ru()
    print("ok")
