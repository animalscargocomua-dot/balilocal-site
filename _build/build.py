"""BaliLocal static site builder.
Reads data/site.json, data/services.json and _build/guides_content.py, writes every page as plain HTML.
Run from the repo root:  python3 _build/build.py
GitHub Actions runs it on every push, so edits made in /admin go live without manual steps."""
import json, html, os, re, sys, time, urllib.parse
sys.path.insert(0, os.path.dirname(__file__))
import guides_content as GC
import guides_zh, guides_tr, guides_more
import news_content as NC
import lessons_content as LC
import visa_content as VC
import kitas_content as KC
import penida_content as NP
import helicopter_content as HC
import usdt_content as UC, usdt_more as UM, js_tr
from details import DETAILS, PRIVACY

DOMAIN = 'https://gobalilocal.com'
S = json.load(open('data/site.json'))
V = json.load(open('data/services.json'))
# ---- licence price: ONE place = data/site.json licence_price / licence_price_both (/admin -> Настройки) ----
P1 = int(S['ru'].get('licence_price') or 1500000)
P2 = int(S['ru'].get('licence_price_both') or 2 * P1)
# Citizens of Türkiye have their own price, shown on /tr/. Both classes: 0 = no fixed sum yet, the page says "ask in chat".
PRICES = {'tr': (int(S['ru'].get('licence_price_tr') or P1), int(S['ru'].get('licence_price_both_tr') or 0) or None)}
def lic_price(lang): return PRICES.get(lang, (P1, P2))
for _l in V:
    for _x in V[_l].get('services', []):
        if _x.get('id') == 'sim':
            _p1, _p2 = lic_price(_l); _x['price_from'] = _p1
            for _i, _pl in enumerate(_x.get('plans', [])): _pl['price'] = _p2 if (_i == 2 or '+' in _pl.get('name', '')) else _p1
esc = lambda s: html.escape(str(s or ''), quote=True)
GC.G += guides_zh.G + guides_tr.G + guides_more.G
UC.P.update(UM.P)
LANGS = ('en', 'ru', 'uk', 'id', 'tr', 'zh')
UPDATED = '2026-12-19'
LASTMOD = {}
def human_date(d, lang):
    y, m, dd = d.split('-')
    if lang == 'zh': return f'{int(y)} 年 {int(m)} 月 {int(dd)} 日'
    return f"{int(dd)} {MONTHS[lang].split()[int(m) - 1]} {y}"
UPDATED_H = {'ru': '19 декабря 2026', 'en': '19 December 2026', 'uk': '19 грудня 2026', 'id': '19 Desember 2026', 'tr': '19 Aralık 2026', 'zh': '2026 年 12 月 19 日'}
OG_LOCALE = {'ru': 'ru_RU', 'en': 'en_US', 'uk': 'uk_UA', 'id': 'id_ID', 'tr': 'tr_TR', 'zh': 'zh_CN'}
LANG_NAME = {'ru': 'RU', 'en': 'EN', 'uk': 'UA', 'id': 'ID', 'tr': 'TR', 'zh': '中文'}

# Dec 19: English is the main language at the root; Russian moved to /ru/. All slugs are English.
PFX = {'en': '', 'ru': '/ru', 'uk': '/uk', 'id': '/id', 'tr': '/tr', 'zh': '/zh'}
SLUG = {'home': '/', 'prava': '/license/', 'services': '/services/', 'about': '/about/', 'faq': '/faq/', 'contact': '/contact/', 'guides': '/guides/', 'news': '/news/', 'privacy': '/privacy/', 'lessons': '/scooter-lessons/', 'visa': '/tourist-visa/', 'visaext': '/visa-extension/', 'visas': '/visas/', 'penida': '/nusa-penida/'}
R = {k: {l: PFX[l] + v for l in PFX} for k, v in SLUG.items()}
GSLUG = {'tourist': 'tourist-visa-licence', 'fines': 'fines-without-licence', 'asean': 'asean-countries', 'homelic': 'home-licence-valid-in-bali', 'rulic': 'russian-licence-in-bali', 'howto': 'how-to-get-driving-licence', 'rental': 'rent-scooter-without-licence', 'cnlic': 'chinese-licence-in-bali', 'trlic': 'turkish-licence-in-bali', 'learn': 'learn-to-ride-scooter', 'rulearn': 'learn-to-ride-scooter-bali', 'renew': 'renew-indonesian-licence', 'rufast': 'one-day-licence-legal', 'india': 'indian-driving-licence-bali', 'nyepi': 'nyepi-2027', 'visaext': 'bali-visa-extension', 'ruvisaext': 'visa-extension-bali', 'ruvisa': 'visa-bali-russians', 'check': 'check-licence-agency', 'ruusdt': 'usdt-exchange-bali', 'usdt': 'sell-usdt-cash-bali', 'visa': 'which-bali-visa'}
TOPIC = {'ruvisa': 'visa', 'ruvisaext': 'visaext', 'rulearn': 'learn', 'ruusdt': 'usdt'}  # the same topic under a separate Russian address: the pages point to each other as language versions
topic = lambda g: TOPIC.get(g['group'], g['group'])
def npath(n, lang): return f"{PFX[lang]}/news/{n['slug']}/"
NEWS_L = {'ru': 'Новости', 'en': 'News', 'uk': 'Новини', 'id': 'Berita', 'tr': 'Haberler', 'zh': '资讯'}
MONTHS = {'ru': 'января февраля марта апреля мая июня июля августа сентября октября ноября декабря', 'uk': 'січня лютого березня квітня травня червня липня серпня вересня жовтня листопада грудня', 'en': 'January February March April May June July August September October November December', 'id': 'Januari Februari Maret April Mei Juni Juli Agustus September Oktober November Desember', 'tr': 'Ocak Şubat Mart Nisan Mayıs Haziran Temmuz Ağustos Eylül Ekim Kasım Aralık'}
hdate = human_date
def gpath(g): return f"{PFX[g['lang']]}/guides/{GSLUG[g['group']]}/"
# Old addresses -> (page, language). The build writes a redirect page at each one.
OLD = {'/prava/': ('prava', 'ru'), '/uslugi/': ('services', 'ru'), '/o-nas/': ('about', 'ru'), '/voprosy/': ('faq', 'ru'), '/kontakty/': ('contact', 'ru'),
       '/en/': ('home', 'en'), '/en/prava/': ('prava', 'en'), '/en/services/': ('services', 'en'), '/en/about/': ('about', 'en'), '/en/faq/': ('faq', 'en'), '/en/contact/': ('contact', 'en'),
       '/uk/prava/': ('prava', 'uk'), '/uk/posluhy/': ('services', 'uk'), '/uk/pro-nas/': ('about', 'uk'), '/uk/pytannia/': ('faq', 'uk'), '/uk/kontakty/': ('contact', 'uk'),
       '/id/sim/': ('prava', 'id'), '/id/layanan/': ('services', 'id'), '/id/tentang/': ('about', 'id'), '/id/kontak/': ('contact', 'id'),
       '/guides/index-en.html': ('guides', 'en'), '/guides/index-uk.html': ('guides', 'uk'), '/guides/index-id.html': ('guides', 'id')}
url = lambda key, lang: R[key][lang]
GUIDES_IN = {'ru': 'Статьи на русском', 'en': 'Guides in English', 'uk': 'Статті українською', 'id': 'Artikel bahasa Indonesia', 'tr': 'Türkçe rehberler', 'zh': '中文指南'}

# Page text is written as tr("русский", "English"); Ukrainian, Indonesian, Turkish and Chinese come from _build/i18n.json, keyed by the Russian text.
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
   soon='Скоро', more='Подробнее', ask='Спросить в чате', all_faq='Все вопросы', all_guides='Все статьи',
   footer_note='Права выдаёт полиция Индонезии (POLRI), визы — иммиграция. BaliLocal готовит документы, записывает и сопровождает.',
   credits='Фото', updated='Обновлено', by='Автор: команда BaliLocal, оформляем права иностранцам 6 лет.',
   sources='Источники', guides='Статьи', services='Услуги', learn='Полезное', mainmenu='Главное меню', sample='образец прав',
   best='выгоднее', read='Читать', idr_word='рупий'),
 'en': dict(nav=[('prava', 'Licence'), ('services', 'Services'), ('guides', 'Guides'), ('faq', 'FAQ'), ('about', 'About'), ('contact', 'Contact')],
   write='Message us', skip='Skip to content', menu='Menu', home='Home',
   wa='Message on WhatsApp', tg='Message on Telegram',
   soon='Coming soon', more='Take a look', ask='Ask in chat', all_faq='All questions', all_guides='All guides',
   footer_note='Licences are issued by the Indonesian police (POLRI), visas by immigration. BaliLocal is a private service that handles the paperwork and bookings.',
   credits='Photos', updated='Updated', by='By the BaliLocal team, 6 years of getting foreigners licences.',
   sources='Sources', guides='Guides', services='Services', learn='Learn', mainmenu='Main menu', sample='licence sample',
   best='best value', read='Read', idr_word='rupiah'),
 'uk': dict(nav=[('prava', 'Права'), ('services', 'Послуги'), ('guides', 'Статті'), ('faq', 'Питання'), ('about', 'Про нас'), ('contact', 'Контакти')],
   write='Написати', skip='До змісту', menu='Меню', home='Головна',
   wa='Написати у WhatsApp', tg='Написати в Telegram',
   soon='Незабаром', more='Докладніше', ask='Запитати в чаті', all_faq='Усі питання', all_guides='Усі статті',
   footer_note='Права видає поліція Індонезії (POLRI), візи — імміграція. BaliLocal готує документи, записує й супроводжує.',
   credits='Фото', updated='Оновлено', by='Автор: команда BaliLocal, оформлюємо права іноземцям 6 років.',
   sources='Джерела', guides='Статті', services='Послуги', learn='Корисне', mainmenu='Головне меню', sample='зразок прав',
   best='вигідніше', read='Читати', idr_word='рупій'),
 'id': dict(nav=[('prava', 'SIM'), ('services', 'Layanan'), ('guides', 'Artikel'), ('faq', 'FAQ'), ('about', 'Tentang'), ('contact', 'Kontak')],
   write='Hubungi kami', skip='Ke konten', menu='Menu', home='Beranda',
   wa='Chat di WhatsApp', tg='Chat di Telegram',
   soon='Segera hadir', more='Selengkapnya', ask='Tanya di chat', all_faq='Semua pertanyaan', all_guides='Semua artikel',
   footer_note='SIM diterbitkan oleh Kepolisian Indonesia (POLRI), visa oleh Imigrasi. BaliLocal menyiapkan dokumen, mendaftarkan dan mendampingi Anda.',
   credits='Foto', updated='Diperbarui', by='Penulis: tim BaliLocal, 6 tahun mengurus SIM untuk warga asing.',
   sources='Sumber', guides='Artikel', services='Layanan', learn='Info', mainmenu='Menu utama', sample='contoh SIM',
   best='lebih hemat', read='Baca', idr_word='rupiah'),
 'tr': dict(nav=[('prava', 'Ehliyet'), ('services', 'Hizmetler'), ('guides', 'Rehber'), ('faq', 'Sorular'), ('about', 'Hakkımızda'), ('contact', 'İletişim')],
   write='Bize yazın', skip='İçeriğe geç', menu='Menü', home='Ana sayfa',
   wa='WhatsApp’tan yazın', tg='Telegram’dan yazın',
   soon='Yakında', more='Ayrıntılar', ask='Sohbette sorun', all_faq='Tüm sorular', all_guides='Tüm rehberler',
   footer_note='Ehliyeti Endonezya polisi (POLRI), vizeyi göçmenlik idaresi verir. BaliLocal evrakı hazırlar, randevuyu ayarlar ve size yol gösterir.',
   credits='Fotoğraflar', updated='Güncelleme:', by='Yazan: BaliLocal ekibi, 6 yıldır yabancılara Endonezya ehliyeti aldırıyoruz.',
   sources='Kaynaklar', guides='Rehber', services='Hizmetler', learn='Faydalı bilgiler', mainmenu='Ana menü', sample='ehliyet örneği',
   best='paket', read='Oku', idr_word='rupi'),
 'zh': dict(nav=[('prava', '驾照'), ('services', '服务'), ('guides', '指南'), ('faq', '常见问题'), ('about', '关于我们'), ('contact', '联系')],
   write='发消息', skip='跳到正文', menu='菜单', home='首页',
   wa='WhatsApp 联系', tg='Telegram 联系',
   soon='即将推出', more='了解更多', ask='在线咨询', all_faq='全部问题', all_guides='全部指南',
   footer_note='驾照由印尼国家警察（POLRI）签发，签证由移民局签发。BaliLocal 负责准备材料、预约和协助办理。',
   credits='图片', updated='更新于', by='作者：BaliLocal 团队，为外国人办理印尼驾照 6 年。',
   sources='资料来源', guides='指南', services='服务', learn='实用信息', mainmenu='主菜单', sample='驾照样本',
   best='一次办齐', read='阅读', idr_word='印尼盾'),
}

PHOTOS = {  # file stem -> (alt per language, credit)
  'traffic': ({'ru': 'Байкеры на улице Бали', 'en': 'Scooter riders on a street in Bali', 'uk': 'Байкери на вулиці Балі', 'id': 'Pengendara motor di jalan Bali', 'tr': 'Bali’de bir caddede scooter kullananlar', 'zh': '巴厘岛街头的摩托车'}, 'Simon_sees, CC BY 2.0'),
  'temple': ({'ru': 'Балийский храм с расколотыми воротами', 'en': 'Balinese temple with a split gate', 'uk': 'Балійський храм із розколотою брамою', 'id': 'Pura Bali dengan candi bentar', 'tr': 'İkiye ayrılmış kapısıyla bir Bali tapınağı', 'zh': '巴厘岛寺庙的善恶门'}, 'Michael Gunther, CC BY-SA 4.0'),
  'rice': ({'ru': 'Рисовые террасы Тегаллаланг', 'en': 'Tegallalang rice terraces', 'uk': 'Рисові тераси Тегаллаланг', 'id': 'Sawah terasering Tegallalang', 'tr': 'Tegallalang pirinç terasları', 'zh': '德格拉朗梯田'}, 'Philip Nalangan, CC BY 4.0'),
  # own photos of the riding school, no credit line needed
  'school-lesson': ({'ru': 'Инструктор застёгивает ученице шлем у рисового поля на Бали', 'en': 'An instructor fastens a learner’s helmet beside a Bali rice field', 'uk': 'Інструктор застібає учениці шолом біля рисового поля на Балі', 'id': 'Instruktur memasangkan helm murid di tepi sawah Bali', 'tr': 'Bali’de pirinç tarlasının yanında eğitmen öğrencinin kaskını bağlıyor', 'zh': '教练在巴厘岛稻田边为学员系好头盔'}, ''),
  'school-moto': ({'ru': 'Инструктор школы в шлеме едет на мотоцикле', 'en': 'A riding school instructor on a motorbike, helmet on', 'uk': 'Інструктор школи в шоломі їде на мотоциклі', 'id': 'Instruktur sekolah berhelm mengendarai motor', 'tr': 'Sürüş okulunun kasklı eğitmeni motosiklet üzerinde', 'zh': '驾驶学校教练戴着头盔骑摩托车'}, ''),
  'school-team': ({'ru': 'Четыре инструктора школы Canggu Scooter Lessons у скутеров', 'en': 'Four Canggu Scooter Lessons instructors in front of their scooters', 'uk': 'Четверо інструкторів школи Canggu Scooter Lessons біля скутерів', 'id': 'Empat instruktur Canggu Scooter Lessons di depan skuter', 'tr': 'Canggu Scooter Lessons okulunun dört eğitmeni scooterların önünde', 'zh': 'Canggu Scooter Lessons 的四位教练站在踏板车前'}, ''),
  'school-scooter': ({'ru': 'Инструктор показывает ученице управление скутером под пальмами', 'en': 'An instructor shows a learner the scooter controls under palm trees', 'uk': 'Інструктор показує учениці керування скутером під пальмами', 'id': 'Instruktur menjelaskan kendali skuter kepada murid di bawah pohon kelapa', 'tr': 'Eğitmen palmiyelerin altında öğrenciye scooter kumandalarını gösteriyor', 'zh': '教练在棕榈树下向学员讲解踏板车操作'}, ''),
  'school-fit': ({'ru': 'Инструктор помогает ученице надеть шлем перед уроком', 'en': 'An instructor helps a learner put on a helmet before the lesson', 'uk': 'Інструктор допомагає учениці вдягнути шолом перед уроком', 'id': 'Instruktur membantu murid memakai helm sebelum les', 'tr': 'Eğitmen ders öncesi öğrencinin kaskını takmasına yardım ediyor', 'zh': '上课前教练帮学员戴头盔'}, ''),
  'school-helmets': ({'ru': 'Два красных шлема на сиденье учебного скутера', 'en': 'Two red helmets on the seat of a lesson scooter', 'uk': 'Два червоні шоломи на сидінні навчального скутера', 'id': 'Dua helm merah di jok skuter latihan', 'tr': 'Ders scooterının selesinde iki kırmızı kask', 'zh': '教学踏板车座位上的两顶红色头盔'}, ''),
  'school-road': ({'ru': 'Ученица и инструктор в шлемах едут по дороге среди рисовых полей', 'en': 'A learner and an instructor in helmets on a road through rice fields', 'uk': 'Учениця та інструктор у шоломах їдуть дорогою серед рисових полів', 'id': 'Murid dan instruktur berhelm di jalan di antara sawah', 'tr': 'Kasklı öğrenci ve eğitmen pirinç tarlaları arasındaki yolda', 'zh': '戴头盔的学员和教练骑行在稻田间的路上'}, ''),
  'manta': ({'ru': 'Манта в море у Нуса-Пениды', 'en': 'A manta ray in the sea off Nusa Penida', 'uk': 'Манта в морі біля Нуса-Пеніди', 'id': 'Pari manta di laut Nusa Penida', 'tr': 'Nusa Penida açıklarında manta vatozu', 'zh': '佩尼达岛海中的蝠鲼'}, 'Sasuke shinozawa, CC BY-SA 4.0 (cropped)'),
  'beach': ({'ru': 'Пляж в Чангу', 'en': 'Beach in Canggu', 'uk': 'Пляж у Чангу', 'id': 'Pantai di Canggu', 'tr': 'Canggu’da plaj', 'zh': '仓古海滩'}, 'Mx. Granger, CC0'),
}
have = lambda k: os.path.exists(f'assets/photos/{k}-1200.webp')

def usd(n):
    r = int(S['ru'].get('usd_rate') or 0)
    return f'<span data-idr="{n}">≈ ${round(n / r)}</span>' if r > 0 else ''
def money(n, lang): return f'{n:,}'.replace(',', {'ru': ' ', 'uk': ' ', 'en': ',', 'id': '.', 'tr': '.', 'zh': ','}[lang])

# ---------- messengers ----------
def wa_link(lang, text):
    num = re.sub(r'\D', '', S[lang].get('whatsapp') or S['ru'].get('whatsapp') or '')
    return f'https://wa.me/{num}?text={urllib.parse.quote(text)}' if num else ''
def tg_link(lang, payload, text=''):
    raw = (S[lang].get('telegram') or S['ru'].get('telegram') or '').strip()
    if re.fullmatch(r'\+?[\d\s()-]{8,}', raw): return 'https://t.me/+' + re.sub(r'\D', '', raw)
    user = re.sub(r'[^A-Za-z0-9_]', '', raw.lstrip('@'))
    return f'https://t.me/{user}?text={urllib.parse.quote(text)}' if user else ''
MSG = {
 'ru': ('Здравствуйте! Хочу узнать про «{svc}». Нашёл вас на сайте.', 'Здравствуйте! Хочу оформить права {plan}. Нашёл вас на сайте.', 'Здравствуйте! Хочу оформить права на Бали. Нашёл вас на сайте.'),
 'en': ('Hi! I\'d like to ask about "{svc}". Found you on your website.', 'Hi! I\'d like to get a {plan} driving licence. Found you on your website.', 'Hi! I\'d like to get a driving licence in Bali. Found you on your website.'),
 'uk': ('Вітаю! Хочу дізнатися про «{svc}». Знайшов вас на сайті.', 'Вітаю! Хочу оформити права {plan}. Знайшов вас на сайті.', 'Вітаю! Хочу оформити права на Балі. Знайшов вас на сайті.'),
 'id': ('Halo! Saya ingin tanya tentang "{svc}". Saya menemukan Anda dari situs web.', 'Halo! Saya ingin mengurus {plan}. Saya menemukan Anda dari situs web.', 'Halo! Saya ingin mengurus SIM di Bali. Saya menemukan Anda dari situs web.'),
 'tr': ('Merhaba! “{svc}” hakkında bilgi almak istiyorum. BaliLocal sitesinden yazıyorum.', 'Merhaba! {plan} ehliyeti almak istiyorum. BaliLocal sitesinden yazıyorum.', 'Merhaba! Bali’de ehliyet almak istiyorum. BaliLocal sitesinden yazıyorum.'),
 'zh': ('你好！我在 BaliLocal 网站上看到你们，想咨询「{svc}」。', '你好！我在 BaliLocal 网站上看到你们，想办理 {plan} 驾照。', '你好！我在 BaliLocal 网站上看到你们，想在巴厘岛办驾照。'),
}
GEN_MSG = {'ru': 'Здравствуйте! Нашёл вас на сайте BaliLocal, хочу кое-что спросить.', 'en': 'Hi! Found you on the BaliLocal website and have a question.',
           'uk': 'Вітаю! Знайшов вас на сайті BaliLocal, хочу дещо запитати.', 'id': 'Halo! Saya menemukan BaliLocal dari situs web dan ingin bertanya.', 'tr': 'Merhaba! BaliLocal sitesinden yazıyorum, bir sorum var.', 'zh': '你好！我在 BaliLocal 网站上看到你们，想咨询一下。'}
def msg(lang, plan=None, svc=None):
    m = MSG[lang]
    if svc == '*': return GEN_MSG[lang]
    if svc: return m[0].format(svc=svc)
    if plan: return m[1].format(plan=plan)
    return m[2]
WA_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.08-.3-.15-1.26-.46-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.07c.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.7.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2-1.41.25-.7.25-1.29.18-1.41-.08-.13-.28-.2-.57-.35M12.05 21.78a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88a9.88 9.88 0 0 1 9.88 9.89c0 5.45-4.44 9.88-9.89 9.88m8.41-18.3A11.82 11.82 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.69 1.45c6.55 0 11.89-5.34 11.89-11.89 0-3.18-1.24-6.17-3.48-8.41"/></svg>'
TG_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21.9 4.6 18.7 19.7c-.2 1.1-.9 1.3-1.8.8l-4.9-3.6-2.4 2.3c-.3.3-.5.5-1 .5l.3-5 9.2-8.3c.4-.4-.1-.6-.6-.2L6.1 13.4 1.2 11.9c-1.1-.3-1.1-1.1.2-1.6L20.5 2.9c.9-.3 1.7.2 1.4 1.7z"/></svg>'
def chat_buttons(lang, plan=None, code='x', svc=None, sm=False, payload=None):
    t = T[lang]; c = ' sm' if sm else ''
    wa = wa_link(lang, msg(lang, plan, svc)) or url('contact', lang) + '#chat'
    tg = tg_link(lang, payload or f'sim_{code}_{lang}', msg(lang, plan, svc)) or url('contact', lang) + '#chat'
    ev = f' data-contact="{{ch}}" data-plan="{esc(code)}"'
    return (f'<a class="btn wa{c}"{ev.format(ch="whatsapp")} href="{esc(wa)}"{" rel=noopener" if wa.startswith("http") else ""}>{WA_SVG}<span>{"WhatsApp" if sm else t["wa"]}</span></a>'
            f'<a class="btn tg{c}"{ev.format(ch="telegram")} href="{esc(tg)}"{" rel=noopener" if tg.startswith("http") else ""}>{TG_SVG}<span>{"Telegram" if sm else t["tg"]}</span></a>')

ICONS = {
 'helicopter': '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M8 14h48" stroke="#17130f" stroke-width="4" stroke-linecap="round"/><path d="M32 14v8" stroke="#17130f" stroke-width="4"/><path d="M14 34c0-7 7-12 18-12s16 6 16 13-6 11-16 11H22c-5 0-8-5-8-12z" fill="#c3121f"/><path d="M48 34h10" stroke="#17130f" stroke-width="4" stroke-linecap="round"/><path d="M22 50h24M26 46v4M40 46v4" stroke="#17130f" stroke-width="4" stroke-linecap="round"/></svg>',
 'scooter': '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="16" cy="46" r="9" fill="#17130f"/><circle cx="50" cy="46" r="9" fill="#17130f"/><path d="M14 42c3-12 12-18 26-18h6l8 18H42c-2-6-6-9-12-9H24c-6 0-9 4-10 9z" fill="#c3121f"/><path d="M46 24l-6-14h6" stroke="#17130f" stroke-width="4" fill="none" stroke-linecap="round"/></svg>',
 'sea': '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M4 30c12-2 18-12 28-12s16 10 28 12c-12 2-18 12-28 12S16 32 4 30z" fill="#c3121f"/><path d="M32 42v14" stroke="#17130f" stroke-width="4" stroke-linecap="round"/></svg>',
 'home': '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M10 30L32 12l22 18v26H10z" fill="#ece2d2"/><path d="M6 32L32 9l26 23" stroke="#c3121f" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="26" y="38" width="12" height="18" fill="#17130f"/></svg>',
 'medical': '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 6l22 8v16c0 14-9 24-22 28C19 54 10 44 10 30V14z" fill="#c3121f"/><path d="M28 20h8v8h8v8h-8v8h-8v-8h-8v-8h8z" fill="#fff"/></svg>',
 'document': '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M16 6h24l10 10v42H16z" fill="#fffaf2" stroke="#17130f" stroke-width="3"/><path d="M22 26h20M22 34h20M22 42h12" stroke="#17130f" stroke-width="3" stroke-linecap="round"/><circle cx="44" cy="48" r="8" fill="#c3121f"/></svg>',
}

def picture(k, lang, cls='photo', sizes='(max-width:900px) 100vw, 50vw', eager=False, link=None):
    if not have(k): return ''
    alt = PHOTOS[k][0][lang]
    big = f', /assets/photos/{k}-1800.webp 1800w' if os.path.exists(f'assets/photos/{k}-1800.webp') else ''
    img = (f'<picture><source type="image/webp" srcset="/assets/photos/{k}-800.webp 800w, /assets/photos/{k}-1200.webp 1200w{big}" sizes="{sizes}">'
           f'<img src="/assets/photos/{k}-1200.jpg" alt="{esc(alt)}" width="1200" height="{PH_H.get(k, 800)}" {"fetchpriority=high" if eager else "loading=lazy"} decoding="async"></picture>')
    return f'<a class="{cls}" href="{link}">{img}</a>' if link else f'<div class="{cls}">{img}</div>'
PH_H = {}
if os.path.exists('assets/photos/sizes.json'): PH_H = json.load(open('assets/photos/sizes.json'))

# ---------- layout ----------
def h1_txt(x):
    """Heading text; in Chinese adds break points so a line never splits a word (CSS uses keep-all)."""
    return re.sub('(巴厘岛|办理)', r'\1<wbr>', esc(x))
STATS = json.load(open('data/stats.json'))
STATS_L = {'ru': 'Настройки статистики', 'uk': 'Налаштування статистики', 'en': 'Statistics choice', 'id': 'Pilihan statistik', 'tr': 'İstatistik tercihi', 'zh': '统计设置'}
LANG_JS = '''<script>(function(){try{var u=navigator.userAgent||"";if(/bot|crawl|spider|slurp|google|bing|yandex|lighthouse|headless|preview/i.test(u))return;var S=["ru","uk","en","id","tr","zh"],cur=document.documentElement.lang,ls=localStorage;var want=ls.getItem("lang");if(!want){var r=document.referrer;if(r&&r.indexOf(location.host)>-1)return;var L=navigator.languages||[navigator.language||""];for(var i=0;i<L.length;i++){var c=(L[i]||"").slice(0,2).toLowerCase();if(c=="ua")c="uk";if(S.indexOf(c)>-1){want=c;break}}}if(!want||want==cur)return;var a=document.querySelector('link[rel=alternate][hreflang="'+want+'"]');if(a){try{if(document.referrer)sessionStorage.setItem("blRef",document.referrer)}catch(e){}location.replace(new URL(a.href).pathname+location.search+location.hash)}}catch(e){}})()</script>'''
def page_chat(lang, key, sm=False, svc=None, code='x'):
    """Header menu and phone bar: the pre-typed message is about the service of this page, a licence only on licence pages."""
    if svc is None:
        if key in ('lessons', 'visa', 'visaext'): svc, code = svc_by_id(lang, key)['title'], key
        elif key == 'visas': svc, code = re.sub('<[^>]+>', '', VC.H[lang]['h1']), 'visas'
        elif key not in ('prava', 'news', 'guide'): svc = '*'
    return chat_buttons(lang, svc=svc, code=code, sm=sm, payload=f'{code}_{lang}' if code != 'x' else f'home_x_{lang}' if svc == '*' else None)
def page(lang, key, path, title, desc, body, alt=None, ld=(), crumbs=None, og_img='/assets/photos/traffic-1200.jpg', chat=None):
    """chat = (service title, code) when the page is about one service but its key does not say which."""
    t = T[lang]; svc, code = chat or (None, 'x')
    if alt is None: alt = {l: url(key, l) for l in LANGS} if key in R else {lang: path}
    alts = ''.join(f'<link rel="alternate" hreflang="{l}" href="{DOMAIN}{p}">' for l, p in alt.items())
    if 'en' in alt or 'ru' in alt: alts += f'<link rel="alternate" hreflang="x-default" href="{DOMAIN}{alt.get("en") or alt["ru"]}">'
    nav = f'<a href="{url("services", lang)}"{" aria-current=page" if key in ("services", "prava", "lessons", "visa", "visaext", "visas", "penida", "usdt") else ""}>{esc(dict(t["nav"])["services"])}</a>'
    nav += ''.join(f'<a href="{url(k, lang)}"{" aria-current=page" if k == key else ""}>{esc(n)}</a>' for k, n in t['nav'] if k not in ('services', 'prava'))
    langs = ''.join(f'<a href="{alt.get(l, url("home", l))}" hreflang="{l}" lang="{l}"{" aria-current=true" if l == lang else ""}>{LANG_NAME[l]}</a>' for l in LANGS)
    lds = list(ld)
    if crumbs:
        lds.append({"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": i + 1, "name": n, "item": DOMAIN + u} for i, (n, u) in enumerate(crumbs)]})
    ldtxt = ''.join(f'<script type="application/ld+json">{json.dumps(x, ensure_ascii=False)}</script>' for x in lds)
    credits = ', '.join(f'{PHOTOS[k][1]}' for k in PHOTOS if have(k) and PHOTOS[k][1])
    ft_links = lambda keys: ''.join(f'<li><a href="{svc_href(lang, svc_by_id(lang, k)) if k in ("helicopter", "usdt") else url(k, lang)}">{esc(NEWS_L[lang] if k == "news" else svc_by_id(lang, k)["nav" if k != "lessons" else "title"] if k in ("lessons", "visa", "visaext", "helicopter", "usdt") else VC.H[lang]["nav"] if k == "visas" else NP.P[lang]["nav"] if k == "penida" else dict(t["nav"]).get(k, t["home"]))}</a></li>' for k in keys if (sec_services(lang, 'penida') if k == 'penida' else k not in ('lessons', 'visa', 'visaext', 'helicopter', 'usdt') or svc_by_id(lang, k)))
    crumb_html = ''
    if crumbs and len(crumbs) > 1:
        crumb_html = '<nav class="crumbs" aria-label="' + (tr('Навигация', 'Breadcrumb')) + '">' + '<span>/</span>'.join(f'<a href="{u}">{esc(n)}</a>' if i < len(crumbs) - 1 else f'<span aria-current="page" style="margin:0">{esc(n)}</span>' for i, (n, u) in enumerate(crumbs)) + '</nav>'
    body = body.replace('{{CRUMBS}}', crumb_html)
    ga = S['ru'].get('ga4_id') or ''; ym = S['ru'].get('yandex_metrika_id') or ''
    # Google, Clarity and Metrica start from one place, so that the visitor's choice (assets/choice.js) covers them all
    tags = ''
    if re.fullmatch(r'(GTM|G)-[A-Z0-9]+', ga):
        tags += f'add("https://www.googletagmanager.com/{"gtm.js" if ga.startswith("GTM") else "gtag/js"}?id={ga}");w.dataLayer=w.dataLayer||[];w.gtag=function(){{dataLayer.push(arguments)}};gtag("js",new Date());' + ('' if ga.startswith('GTM') else f'gtag("config","{ga}");')
    cl = S['ru'].get('clarity_id') or ''
    if re.fullmatch(r'[a-z0-9]{6,20}', cl): tags += f'w.clarity=w.clarity||function(){{(w.clarity.q=w.clarity.q||[]).push(arguments)}};add("https://www.clarity.ms/tag/{cl}");'
    if re.fullmatch(r'\d+', str(ym)): tags += f'w.ym=w.ym||function(){{(w.ym.a=w.ym.a||[]).push(arguments)}};w.ym.l=1*new Date();add("https://mc.yandex.ru/metrika/tag.js");w.ymId={ym};ym({ym},"init",{{clickmap:true,trackLinks:true,accurateTrackBounce:true}});'
    analytics = ''
    for k, name in (('yandex_verification', 'yandex-verification'), ('bing_verification', 'msvalidate.01')):
        v = S['ru'].get(k) or ''
        if re.fullmatch(r'[A-Za-z0-9_-]{8,64}', v): analytics += f'<meta name="{name}" content="{v}">'
    if tags:
        wait = '||(!c&&/^Europe\\//.test(z))' if STATS.get('ask_europe') else ''
        analytics += ('<script>(function(w,d){function add(u){var s=d.createElement("script");s.async=1;s.src=u;d.head.appendChild(s)}'
            f'w.blLoad=function(){{w.blLoad=null;{tags}}};var c="",z="",n=navigator;try{{c=localStorage.getItem("blStats")||"";z=Intl.DateTimeFormat().resolvedOptions().timeZone}}catch(e){{}}'
            f'if(!c&&(n.globalPrivacyControl||n.doNotTrack=="1"))c="no";w.blNo=c=="no";if(!(w.blNo{wait}))w.blLoad()}})(window,document)</script>')
    return f'''<!DOCTYPE html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
<link rel="canonical" href="{DOMAIN}{path}">{alts}{LANG_JS}
<meta property="og:type" content="website"><meta property="og:site_name" content="BaliLocal"><meta property="og:title" content="{esc(title)}"><meta property="og:description" content="{esc(desc)}"><meta property="og:url" content="{DOMAIN}{path}"><meta property="og:locale" content="{OG_LOCALE[lang]}">{f'<meta property="og:image" content="{DOMAIN}{og_img}">' if have("traffic") else ""}<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0c131b">
<link rel="icon" href="/assets/favicon-96.png" sizes="96x96" type="image/png"><link rel="icon" href="/assets/icon-192.png" sizes="192x192" type="image/png"><link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="apple-touch-icon" href="/assets/apple-touch-icon.png"><link rel="manifest" href="/site.webmanifest">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Onest:wght@300;400;500;600&family=Unbounded:wght@600&display=swap">
<link rel="stylesheet" href="/assets/site.css?v={VERSION}">
{ldtxt}{analytics}
</head>
<body>
<a class="skip" href="#main">{t["skip"]}</a>
<header class="hdr"><div class="wrap">
<a class="logo" href="{url("home", lang)}" aria-label="BaliLocal"><i></i>BaliLocal</a>
<nav class="nav" id="nav" aria-label="{t["mainmenu"]}">{nav}<div class="mobile-extra"><div class="lang">{langs}</div><div class="btns">{sec_wa(lang, "penida") if key == "penida" else page_chat(lang, key, svc=svc, code=code)}</div></div></nav>
<div class="lang" aria-label="Язык / Language">{langs}</div>
<a class="btn red sm" href="{"" if 'id="chat"' in body else url("contact", lang)}#chat">{t["write"]}</a>
<button class="menu-btn" aria-expanded="false" aria-controls="nav" aria-label="{t["menu"]}"><span></span></button>
</div></header>
<main id="main">
{body}
</main>
<footer class="ftr"><div class="wrap">
<div class="cols">
<div><a class="logo" href="{url("home", lang)}"><i></i>BaliLocal</a><p style="margin-top:16px;max-width:36ch">{esc(t["footer_note"])}</p></div>
<div><h4>{t["services"]}</h4><ul>{ft_links(["prava", "lessons", "visas", "visa", "visaext", "helicopter", "penida", "usdt", "services"])}</ul></div>
<div><h4>{t["learn"]}</h4><ul>{ft_links(["guides", "news", "faq"])}</ul></div>
<div><h4 lang="en">BaliLocal</h4><ul>{ft_links(["about", "contact"])}</ul></div>
</div>
<div class="legal"><span>© BaliLocal · <a href="{url("privacy", lang)}">{PRIVACY[lang][0]}</a> · <button type="button" class="linkbtn" data-stats-choice>{STATS_L[lang]}</button></span><span>{t["credits"]}: Wikimedia Commons — {esc(credits)}{"; " if credits else ""}{t["sample"]}: Kent961, CC BY-SA 4.0</span></div>
</div></footer>
<div class="mbar{" one" if key == "penida" else ""}" aria-hidden="true">{(sec_wa(lang, "penida") if key == "penida" else page_chat(lang, key, sm=True, svc=svc, code=code)).replace("<a ", "<a tabindex=\"-1\" ")}</div>
<script src="/assets/site.js?v={VERSION}" defer></script><script src="/assets/choice.js?v={VERSION}"{" data-ask" if STATS.get("ask_europe") else ""} defer></script><script src="/assets/count.js?v={VERSION}" defer></script><script>if(!window.blNo){{var b=document.createElement("script");b.defer=true;b.src="https://static.cloudflareinsights.com/beacon.min.js";b.setAttribute("data-cf-beacon",'{{"token": "5d90ee9739fc4fbc882c1102fb6f2122"}}');document.body.appendChild(b)}}</script>
</body>
</html>
'''

SHORT = {'ru': lambda n: f"{n / 1e6:g} млн".replace('.', ','), 'uk': lambda n: f"{n / 1e6:g} млн".replace('.', ','),
         'en': lambda n: f"{n / 1e6:g}M", 'id': lambda n: f"{n / 1e6:g} juta".replace('.', ','), 'tr': lambda n: f"{n / 1e6:g} milyon".replace('.', ','), 'zh': lambda n: f"{n / 1e4:g} 万"}
def fill_prices(text, lang):
    r = int(S['ru'].get('usd_rate') or 0) or 18400
    lp = [p['price'] for p in (svc_by_id(lang, 'lessons') or {}).get('plans', [])]
    visa_p = {f'V{i + k}': p['price'] for sid, k in (('visa', 1), ('visaext', 3)) for i, p in enumerate((svc_by_id(lang, sid) or {}).get('plans', [])[:2])}
    kp = (svc_by_id(lang, 'kitas') or {}).get('plans') or []
    visa_p['K1'] = min([p['price'] for p in kp] or [0])
    visa_p.update({'K' + p['note'][:4].strip(' ,，'): p['price'] for p in kp})
    p1, p2 = lic_price(lang)
    if p2 is None and '§P2' in text: raise ValueError(f'{lang}: a text uses §P2§ but licence_price_both_{lang} is not set')
    for k, n in [('P1', p1), ('P2', p2 or 0)] + [(f'L{i + 1}', p) for i, p in enumerate(lp)] + list(visa_p.items()) + [('B1', (svc_by_id(lang, 'penida-scooter') or {}).get('price_from') or 0), ('M1', (svc_by_id(lang, 'manta') or {}).get('price_from') or 0)]:
        text = (text.replace(f'§{k}§', money(n, lang)).replace(f'§{k}D§', f'${round(n / r)}')
                    .replace(f'§{k}S§', SHORT[lang](n)))
    return text
def lang_of(path):
    seg = path.strip('/').split('/')[0]
    return seg if seg in ('ru', 'uk', 'id', 'tr', 'zh') else 'en'

def write(path, content):
    content = fill_prices(content, lang_of(path))
    f = path.lstrip('/')
    f = f + 'index.html' if f.endswith('/') or f == '' else f
    os.makedirs(os.path.dirname(f) or '.', exist_ok=True)
    open(f, 'w').write(content)
    SITEMAP.append(path)

# ---------- blocks ----------
def svc_of(lang): return V[lang]['services'][0]
GBP_MAPS = 'https://www.google.com/maps?cid=13628499257821980070'
GBP_REVIEW = 'https://g.page/r/CaZlJzzeJyK9EBM/review'
TRUSTPILOT = 'https://www.trustpilot.com/review/gobalilocal.com'
def gbp_links():
    """Our own Google Business Profile (verified 30.12.2026): listing + review link. Reviews only from real clients."""
    return (f'<a href="{GBP_MAPS}" data-out="gbp" target="_blank" rel="noopener">{tr("BaliLocal в Google Maps", "BaliLocal on Google Maps")}</a> · '
            f'<a href="{GBP_REVIEW}" data-out="gbp_review" target="_blank" rel="noopener">{tr("Оставить отзыв в Google", "Leave a Google review")}</a> '
            f'{tr("(если вы уже получили права с нами)", "(if you already got your licence with us)")} · '
            f'<a href="{TRUSTPILOT}" data-out="trustpilot" target="_blank" rel="noopener">{tr("Отзывы на Trustpilot", "Reviews on Trustpilot")}</a>')

def plans_html(lang, partner_note=False):
    s = svc_of(lang); t = T[lang]
    rows = ''
    for p in s['plans']:
        code = re.sub(r'[^a-z]', '', p['name'].lower().replace('sim', '')) or 'x'
        amt = f'{money(p["price"], lang)}<small>IDR</small><span class="usd">{usd(p["price"])}</span>' if p['price'] else f'<small style="margin:0">{tr("Цена по запросу в чате", "Ask for the price in chat")}</small>'
        rows += (f'<div class="plan" data-reveal><div><h3>{esc(p["name"])}</h3></div>'
                 f'<div class="note">{esc(p["note"])}</div><div class="amt">{amt}</div>'
                 f'<div class="btns">{chat_buttons(lang, p["name"], code, sm=True)}</div></div>')
    incl = (tr('В цену входят госпошлина, медосмотр, психотест, сопровождение в полиции и перевод. Платите только после того, как права у вас в руках.', 'The price includes the government fee, medical check, psych test, escort at the police office and translation. You pay only once the licence is in your hands.'))
    fee = tr('Сама государственная пошлина за новые права — 100 000 IDR за SIM C и 120 000 IDR за SIM A. Остальное — медосмотр, психотест и наша работа: запись, документы, сопровождение и перевод. Пошлина по', 'The government fee itself is IDR 100,000 for a new SIM C and IDR 120,000 for a new SIM A. The rest covers the medical check, psych test and our work: booking, paperwork, escort and translation. Fee source:')
    fee += ' <a href="https://www.peraturan.go.id/files/pp76-2020bt.pdf" target="_blank" rel="noopener">PP 76/2020</a> (' + tr('проверено 20.12.2026', 'checked 20 Dec 2026') + ').'
    partner = tr('BaliLocal — проект школы вождения Canggu Scooter Lessons: права оформляет та же команда, что учит ездить на скутере. У школы 5,0 в Google по 1 289 отзывам (на 26.12.2026). Их оставляют ученики школы, и они об уроках, а не о правах.', 'BaliLocal is run by the riding school Canggu Scooter Lessons: the people who teach you to ride are the people who take you for your licence. The school holds 5.0 on Google from 1,289 reviews (26 Dec 2026). Those reviews come from its students and are about lessons, not licences.') + ' <a href="https://www.google.com/maps?cid=9529025021105414956" data-out="school_reviews" target="_blank" rel="noopener">' + tr('Отзывы школы в Google', 'See the school’s Google reviews') + '</a>.'
    return f'<div class="plans">{rows}</div><p class="incl">{incl}</p><p class="incl">{fee}</p>' + (f'<p class="incl">{partner}</p><p class="incl">{gbp_links()}</p>' if partner_note else '')

def steps_html(lang, s=None):
    return '<ol class="steps">' + ''.join(f'<li data-reveal><h3>{esc(st["title"])}</h3><p>{esc(st["text"])}</p></li>' for st in (s or svc_of(lang))['steps']) + '</ol>'

def aside_html(lang):
    s = svc_of(lang); ru = lang == 'ru'
    docs = ''.join(f'<li><span>{esc(d)}</span><span class="muted">{tr("фото", "photo")}</span></li>' for d in s['documents'])
    return (f'<aside class="aside" data-reveal><p class="eyebrow" style="margin-bottom:14px">{tr("Коротко", "In short")}</p>'
            f'<div class="price">{tr("от", "from")} {money(s["price_from"], lang)} IDR</div><p class="usd-line">{usd(s["price_from"])}</p><p class="muted small">{tr("за одну категорию, оплата после получения", "per category, pay after you get it")}</p>'
            f'<h3>{tr("Нужно от вас", "What we need")}</h3><ul>{docs}</ul>'
            f'<h3>{tr("По времени", "Time")}</h3><ul><li><span>{tr("В полиции", "At the police")}</span><span>{tr("1–1,5 часа", "1–1.5 hours")}</span></li><li><span>{tr("Права", "Licence")}</span><span>{tr("в тот же день", "same day")}</span></li><li><span>{tr("Срок действия", "Valid for")}</span><span>{tr("5 лет", "5 years")}</span></li></ul>'
            f'<div class="btns">{chat_buttons(lang, sm=True)}</div></aside>')

def faq_html(lang, items):
    return '<div class="faq">' + ''.join(f'<details data-reveal><summary>{esc(f["q"])}</summary><div class="a">{esc(f["a"])}</div></details>' for f in items) + '</div>'
def faq_ld(items):
    return {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": f["q"], "acceptedAnswer": {"@type": "Answer", "text": f["a"]}} for f in items]}

# ---------- USDT exchange: /usdt/ in six languages; texts: usdt_content.py (en, ru), usdt_more.py (the rest) ----------
def usdt_nums(lang):
    """Figures for the texts, counted the same way as in the calculator (_build/usdt.html)."""
    d = json.load(open('data/exchange.json')); mk, mn = d['market_rate'], d['min_usdt']
    pct = lambda n: (lambda x: '%' + x if lang == 'tr' else x + '%')(f'{n:g}'.replace('.', '.' if lang in ('en', 'zh') else ','))
    def cash(fee): return money(-(-mn * int(mk * (1 - fee / 100) + .5) // 10000) * 10000, lang).replace(' ', '\u00a0') + '\u00a0Rp'
    rd = d.get('rate_date') or ''
    if not d.get('rate_auto', True) or not re.fullmatch(r'\d{4}-\d\d-\d\d', rd): rd = time.strftime('%Y-%m-%d', time.gmtime(time.time() + 8 * 3600))  # rate set by hand: the day of the build, Bali time
    y, m, day = rd.split('-')
    date = f'{int(m)} 月 {int(day)} 日' if lang == 'zh' else f'{int(day)} {MONTHS[lang].split()[int(m) - 1]}'
    return {'min': money(mn, lang), 'fs': pct(d['fee_self']), 'fc': pct(d['fee_courier']), 'ss': cash(d['fee_self']), 'sc': cash(d['fee_courier']), 'date': date}
def usdt(lang):
    t = T[lang]; c = UC.P[lang]; path = USDT[lang]; LASTMOD[path] = '2027-01-01'; n = usdt_nums(lang)
    faq = [{'q': q, 'a': a.format(**n)} for q, a in c['faq']]; li = lambda xs: ''.join(f'<li>{x}</li>' for x in xs)
    btns = lambda sm=False: re.sub('data-contact="(whatsapp|telegram)"', lambda m: f'data-app="{"wa" if m[1] == "whatsapp" else "tg"}" {m[0]}', chat_buttons(lang, svc=c['name'], code='usdt', sm=sm, payload=f'usdt_{lang}'))
    style, body = open('_build/usdt.html').read().split('\n<!--BODY-->\n')
    if lang not in ('ru', 'en'):
        ui = {k: v[lang] for k, v in UM.UI.items()}; miss = []
        body = js_tr.translate(body, ui, miss)
        body = re.sub(r'data-en="([^"]*)"', lambda m: f'data-en="{ui[m[1]]}"' if m[1] in ui else miss.append(m[1]) or m[0], body)
        for ru_a, a in zip(UM.AREAS.get(lang, []), re.findall(r"\['[^']+','([^']+)'\]", body[body.index('const AREAS='):body.index('const WIN=')])): body = body.replace(f"','{a}']", f"','{ru_a}']", 1)
        for k in miss: print('WARNING: no', lang, 'text in usdt_more.py for:', k[:90])
    # texts sit side by side in the template: Russian inside the tag, English in data-en
    body = re.sub(r'<(\w+)([^<>]*?) data-en="([^"]*)"([^>]*)>(.*?)</\1>', lambda m: f'<{m[1]}{m[2]}{m[4]}>{m[5] if lang == "ru" else m[3]}</{m[1]}>', body, flags=re.S)
    for k, v in (('STEPS', ''.join(f'<li><h3>{a}</h3><p>{b}</p></li>' for a, b in c['steps'])), ('DO', li(c['do'])), ('DONT', li(c['dont'])), ('BTNS', btns()),
                 ('FAQ', ''.join(f'<details><summary>{esc(f["q"])}</summary><div class="a">{esc(f["a"])}</div></details>' for f in faq))):
        body = body.replace('{{' + k + '}}', v)
    ld = [{"@context": "https://schema.org", "@type": "Service", "name": c['name'], "serviceType": c['name'], "description": c['desc'].format(**n), "url": DOMAIN + path, "areaServed": {"@type": "AdministrativeArea", "name": "Bali"}, "hoursAvailable": {"@type": "OpeningHoursSpecification", "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"], "opens": "09:00", "closes": "23:59"}, "provider": {"@type": "Organization", "name": "BaliLocal", "url": DOMAIN + '/'}}, faq_ld(faq)]
    h = page(lang, 'usdt', path, c['title'], c['desc'].format(**n), body, alt=USDT, ld=ld, crumbs=[(t['home'], url('home', lang)), (dict(t['nav'])['services'], url('services', lang)), (c['name'], path)], og_img='/helicopter/images/beach-cliffs-l.webp')
    a = h.index('<div class="btns">', h.index('class="mobile-extra"')); b = h.index('</div>', a)  # menu and phone bar: the message comes from the calculator
    h = h[:a] + '<div class="btns">' + btns() + h[b:]
    a = h.index('<div class="mbar'); b = h.index('</div>', a)
    h = h[:a] + '<div class="xbar" id="bar">' + btns(True) + h[b:]
    write(path, h.replace('class="btn red sm" href="#chat"', 'class="btn red sm" href="#card"').replace('</head>', style + '\n</head>', 1))
USDT = {l: PFX[l] + '/usdt/' for l in LANGS}

def guides_of(lang): return [g for g in GC.G if g['lang'] == lang]
def articles_html(lang):
    gs = guides_of(lang); t = T[lang]
    if not gs: return ''
    main, rest = gs[0], gs[1:]
    return (f'<div class="articles"><a class="art-main" href="{gpath(main)}" data-reveal>{picture("rice", lang, "photo zoom", "(max-width:900px) 100vw, 55vw")}'
            f'<h3>{esc(main["h1"])}</h3><p class="muted">{esc(main["lead"])}</p><span class="link arrow">{T[lang]["read"]}</span></a>'
            f'<div class="art-list" data-reveal>' + ''.join(f'<a href="{gpath(g)}"><h3>{esc(g["h1"])}</h3><span>{esc(g["lead"])}</span></a>' for g in rest) +
            f'<a href="{url("guides", lang)}"><span class="link arrow" style="color:var(--ink)">{t["all_guides"]}</span></a></div></div>')

def soon_html(lang, sec=None):
    t = T[lang]; out = ''
    for x in soon_services(lang):
        if (x.get('section') or None) != sec: continue
        img = card_img(x) or f'<span style="position:absolute;right:22px;top:22px;width:56px;opacity:.6">{ICONS.get(x.get("icon"), ICONS["document"])}</span>'
        h = (x.get('page') or '').strip()  # a "soon" service can already have a page (USDT): then the card is a link
        tag, go = (f'a href="{esc(h)}" rel="nofollow"', f'<div class="row"><b>{t["more"]}</b><span class="go">{GO_SVG}</span></div>') if h else ('div', '')
        out += f'<{tag} class="choice soon-c" data-reveal>{img}<div class="in"><span class="chip">{t["soon"]}</span><h3>{esc(x["title"])}</h3><p>{esc(x.get("card") or x.get("tagline") or "")}</p>{go}</div></{tag.split()[0]}>'
    return f'<div class="soonrow">{out}</div>' if out else ''

def cta_html(lang, general=False):
    ru = lang == 'ru'
    if general:
        return (f'<section class="sec" id="chat"><div class="wrap"><div class="cta-block" data-reveal><div><p class="eyebrow">{tr("Связаться", "Get in touch")}</p>'
                f'<h2>{tr("Напишите, что нужно. <em class=r>Остальное</em> сделаем мы.", "Tell us what you need. <em class=r>We’ll</em> handle the rest.")}</h2>'
                f'<p class="muted">{tr("Права, виза, урок на скутере, полёт на вертолёте или вопрос, которого нет в списке. Отвечаем на вашем языке.", "A licence, a visa, a scooter lesson, a helicopter flight or something not on the list. We reply in your language.")}</p></div>'
                f'<div><div class="btns">{chat_buttons(lang, svc="*", payload=f"home_x_{lang}")}</div></div></div></div></section>')
    return (f'<section class="sec" id="chat"><div class="wrap"><div class="cta-block" data-reveal><div><p class="eyebrow">{tr("Связаться", "Get in touch")}</p>'
            f'<h2>{tr("Напишите, какие права нужны. <em class=r>Остальное</em> сделаем мы.", "Scooter, car or both? <em class=r>Tell us</em> and we’ll book you in.")}</h2>'
            f'<p class="muted">{tr("Сообщение уже будет набрано, останется нажать «Отправить». Отвечаем на вашем языке.", "Your message is pre-typed, just hit send. We reply in your language.")}</p></div>'
            f'<div><div class="btns" style="margin-bottom:28px">{chat_buttons(lang)}</div>'
            f'<div class="where"><b>{tr("Где оформляем", "Where it happens")}</b><span>Polres Badung, Jl. Raya Mengwi, Mengwitani, Mengwi, Badung</span>'
            f'<span class="muted">{tr("Если ехать неудобно, вызовем такси на мопеде или на машине.", "If it is hard to get there, we call you a bike or car taxi.")}</span></div></div></div></div></section>')

def lic_img(): return '<img class="card-lic" src="/assets/img/sim-real.webp" width="1012" height="638" alt="" loading="lazy">'

# ---------- pages ----------
# Helicopter section pages that exist per language (the helicopter thread adds the rest).
# Services shown on the home page and in the nav come from data/services.json (editable in /admin):
# active + soon=false -> big card; soon=true -> "coming soon" row. Add a service there, no code needed.
def live_services(lang): return [x for x in V[lang]['services'] if x.get('active', True) and not x.get('soon')]
def soon_services(lang): return [x for x in V[lang]['services'] if x.get('active', True) and x.get('soon')]
def svc_by_id(lang, sid): return next((x for x in V[lang]['services'] if x['id'] == sid and x.get('active', True)), None)
def svc_href(lang, x):
    """Page of a service in this language, or '' when it has none (then cards open a chat)."""
    if x['id'] == 'sim': return url('prava', lang)
    p = (x.get('page') or '').strip()
    if not p: return sec_path(lang, x) if sec_has_page(x) else ''
    return p if p.startswith('http') else '/' + p.lstrip('/')
# Sections: services with the same "section" share one card on the home page and one common page (visa -> /visas/, penida -> /nusa-penida/).
# A new visa service (KITAS, long-stay...) needs only data in /admin: with prices or steps filled in it gets its own page /visas/<id>/.
def sec_services(lang, sec): return [x for x in live_services(lang) if x.get('section') == sec]
def sec_has_page(x): return x.get('section') == 'visa' and x['id'] not in ('visa', 'visaext') and bool(x.get('plans') or x.get('steps'))
def sec_path(lang, x): return f"{url('visas', lang)}{x['id']}/"
def partner_wa(num, name):
    """The partner gets every message in English, whatever the page language."""
    text = msg('en', svc=name).replace('on your website.', 'on the BaliLocal website.')
    return f'https://wa.me/{num}?text={urllib.parse.quote(text)}'
def sec_num(lang, sec): return next((re.sub(r'\D', '', x['whatsapp']) for x in sec_services(lang, sec) if x.get('whatsapp')), '')
def sec_wa(lang, sec):
    """One WhatsApp button of the partner who runs the section; no Telegram there (user, Dec 24)."""
    return f'<a class="btn wa" data-contact="whatsapp" data-plan="{sec}" href="{esc(partner_wa(sec_num(lang, sec), "Nusa Penida services"))}" rel="noopener">{WA_SVG}<span>{T[lang]["wa"]}</span></a>'
def svc_chat(lang, x):
    own = re.sub(r'\D', '', x.get('whatsapp') or '')  # a service run by a partner can have its own WhatsApp
    if own: return partner_wa(own, next((e['title'] for e in V['en']['services'] if e['id'] == x['id']), x['title']))
    return wa_link(lang, msg(lang, svc=x['title'])) or url('contact', lang) + '#chat'

GO_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M5 12h14M13 6l6 6-6 6"/></svg>'
def card_img(x, eager=False):
    src = x.get('card_image') or ''
    if not src: return ''
    big = src.replace('-s.webp', '-l.webp').replace('-800.webp', '-1200.webp')
    srcset = f' srcset="{esc(src)} 800w, {esc(big)} 1600w" sizes="(max-width:860px) 100vw, 50vw"' if big != src else ''
    return f'<img src="{esc(src)}"{srcset} alt="{esc(x["title"])}" width="800" height="533" {"fetchpriority=high" if eager else "loading=lazy"} decoding="async">'

def portal_items(lang, sec=None):
    """Cards of the services portal: a section (visas, Nusa Penida) is one card on the home page."""
    items = []
    for x in (sec_services(lang, sec) if sec else live_services(lang)):
        if not sec and x.get('section') == 'penida':  # one card for the island
            if not any(i['id'] == 'penida' for i in items):
                c = NP.P[lang]
                items.append({'id': 'penida', 'title': c['nav'], 'nav': c['nav'], 'card': c['card'], 'points': c['points'], 'page': url('penida', lang), 'card_image': '/helicopter/images/penida-islets-s.webp',
                              'price_from': min([i['price_from'] for i in sec_services(lang, 'penida') if i.get('price_from')] or [0]), 'price_note': c['price_note'], 'price_exact': True, 'wa': partner_wa(sec_num(lang, 'penida'), 'Nusa Penida services')})
        elif sec or x.get('section') != 'visa': items.append(x)
        elif not any(i['id'] == 'visas' for i in items):  # the whole visa section is one card
            h = VC.H[lang]; first = next((s for s in sec_services(lang, 'visa') if s.get('price_from')), x)
            prices = [s['price_from'] for s in sec_services(lang, 'visa') if s.get('price_from')]
            items.append({**first, 'id': 'visas', 'title': re.sub('<[^>]+>', '', h['h1']), 'nav': h['nav'], 'card': h['card'], 'points': h['points'], 'page': url('visas', lang), 'price_from': min(prices) if prices else 0})
    return items
def price_txt(lang, x):
    if x.get('price_text'): return esc(x['price_text'])  # not a price in rupiah (USDT: the minimum amount)
    pf = x.get('price_from') or 0
    if not pf: return tr("Цена по запросу в чате", "Ask for the price in chat")
    return (('' if x.get('price_exact') else tr("от", "from") + ' ') + f'{money(pf, lang)} IDR' + (f' {usd(pf)}' if usd(pf) else '') + (f' <small>{esc(x["price_note"])}</small>' if x.get('price_note') else ''))

def portal_html(lang, sec=None):
    t = T[lang]; out = ''; items = portal_items(lang, sec)
    for x in items:
        page_url = svc_href(lang, x); h = page_url or svc_chat(lang, x)
        own = f' data-own="{esc(x["id"])}"' if x.get('whatsapp') and not page_url else f' data-own="{esc(x["id"])}" data-wa="{esc(x["wa"])}"' if x.get('wa') else ''  # site.js: phone bar shows only this WhatsApp
        price = price_txt(lang, x)
        pts = ''.join(f'<li>{esc(pt)}</li>' for pt in (x.get('points') or []))
        out += (f'<a class="choice" href="{esc(h)}"{" rel=noopener" if h.startswith("http") else ""}{own} data-reveal>{card_img(x)}<div class="in"><span class="chip ok">{tr("Работает", "Open now")}</span>'
                f'<h3>{esc(x["title"])}</h3><p>{esc(x.get("card") or x.get("summary") or x.get("tagline") or "")}</p>{f"<ul>{pts}</ul>" if pts else ""}'
                f'<div class="row"><b>{price}</b><span class="go">{GO_SVG}</span></div></div></a>')
    return f'<div class="choose">{out}</div>{soon_html(lang, sec)}'

HOME_GUIDES = ['howto', 'learn', 'rulearn', 'visaext', 'ruvisaext', 'nyepi', 'rental', 'fines', 'homelic', 'rulic', 'trlic', 'cnlic', 'tourist', 'asean', 'renew']
def home_guides(lang):
    """Guides on different services first (licence, lessons, visa, trip), not four licence guides in a row."""
    gs = guides_of(lang); pick = []
    for grp in HOME_GUIDES:
        pick += [g for g in gs if g['group'] == grp and g not in pick]
    return (pick + [g for g in gs if g not in pick])[:4]
def home_faq(lang):
    s = svc_of(lang); ls = svc_by_id(lang, 'lessons')
    out = list(s['faq'][:2])
    if sec_services(lang, 'visa') and VC.H[lang].get('faq'): out.append(dict(zip(('q', 'a'), VC.H[lang]['faq'][0])))
    if ls and ls.get('faq'): out.append(ls['faq'][0])
    if sec_services(lang, 'penida') and NP.P[lang].get('faq'): out.append(dict(zip(('q', 'a'), NP.P[lang]['faq'][0])))
    out += [f for f in s['faq'][2:] if f not in out][:max(0, 5 - len(out))]
    return out[:5]

TILE_ORDER = ['sim', 'visas', 'lessons', 'helicopter', 'penida', 'usdt']
def home(lang):
    s = svc_of(lang); t = T[lang]
    items = portal_items(lang); soon = soon_services(lang)
    n_live = len(items)  # cards people see, not rows in services.json (visas and Penida are one card each)
    low = min([x['price_from'] for x in items if x.get('price_from')] or [0])
    stats = [(f'{n_live} ' + tr('услуги' if n_live < 5 else 'услуг', 'services'), tr('работают', 'open now') + (f', {tr("ещё", "")} {len(soon)} {tr("готовим", "on the way")}' if soon else ''))]
    if low: stats.append((tr('от', 'from') + ' ' + money(low, lang), tr('рупий, цену видно до начала', 'rupiah, price shown up front') + f' ({usd(low)})'))
    stats += [(tr('1 чат', '1 chat'), tr('на все услуги, WhatsApp или Telegram', 'for every service, WhatsApp or Telegram')),
              (tr('6 языков', '6 languages'), tr('пишите на своём, ответим на нём же', 'write in yours, we reply in it'))]
    tiles = ''.join(f'<a href="{esc(svc_href(lang, x) or svc_chat(lang, x))}"{" rel=noopener" if (svc_href(lang, x) or svc_chat(lang, x)).startswith("http") else ""}>{esc(x.get("nav") or x["title"])}</a>' for x in sorted(items, key=lambda x: TILE_ORDER.index(x['id']) if x['id'] in TILE_ORDER else 99))
    plist = ''.join(f'<a class="pr" href="{esc(svc_href(lang, x) or svc_chat(lang, x))}"{" rel=noopener" if (svc_href(lang, x) or svc_chat(lang, x)).startswith("http") else ""}><span>{esc(x.get("nav") or x["title"])}</span><b>{price_txt(lang, x)}</b></a>' for x in sorted(items, key=lambda x: TILE_ORDER.index(x['id']) if x['id'] in TILE_ORDER else 99))
    why = [(tr("Живём на Бали", "We live in Bali"), tr("Знаем, куда идти, сколько это стоит и что недавно поменялось в правилах. Права иностранцам оформляем 6 лет.", "We know where to go, what it costs and what changed in the rules lately. We've done licences for foreigners for six years.")),
           (tr("Документы выдаёт государство", "Documents come from the state"), tr("Права печатает полиция Индонезии (POLRI), визу выдаёт иммиграция. Мы готовим бумаги и ведём вас по шагам.", "The licence is printed by the Indonesian police (POLRI), the visa comes from immigration. We prepare the papers and walk you through each step.")),
           (tr("За права платите после получения", "Pay for a licence once you have it"), tr("Никакой предоплаты за права. Не выдали, значит вы ничего не платите.", "No deposit for a licence. If it isn't issued, you pay nothing.")),
           (tr("Цена известна заранее", "You see the price first"), tr("Итоговая цена есть на сайте. У визы рядом расклад: наша работа и госсбор.", "The full price is on the site. For visas it is split into our fee and the state fee.")),
           (tr("Проверенные исполнители", "People who do it properly"), tr("Уроки ведёт инструктор один на один, полёты выполняют операторы с собственными вертолётами и лицензированными пилотами.", "Lessons are one-to-one with an instructor. Flights are run by operators with their own helicopters and licensed pilots.")),
           (tr("Один чат на всё", "One chat for everything"), tr("Права, виза, урок или полёт: всё в один WhatsApp или Telegram.", "Licence, visa, lesson or flight: it all goes to one WhatsApp or Telegram."))]
    steps = [(tr("Выбираете услугу", "Pick a service"), tr("Права, визу, урок на скутере, полёт или день на Нуса-Пениде.", "A licence, a visa, a scooter lesson, a flight or a day on Nusa Penida.")),
             (tr("Пишете нам", "Message us"), tr("Кнопка откроет WhatsApp или Telegram с готовым сообщением.", "The button opens WhatsApp or Telegram with your message already typed.")),
             (tr("Мы всё организуем", "We arrange it"), tr("Запись в полицию, заявка на визу, время урока или бронь полёта. Детали присылаем в чат.", "Police appointment, visa application, lesson time or flight booking. The details come to your chat.")),
             (tr("Платите, как договорились", "Pay as agreed"), tr("За права только после получения. Как платить за другие услуги, говорим в чате до начала.", "For a licence only once it's issued. For other services we tell you how to pay in the chat before we start."))]
    gl = ''.join(f'<a href="{gpath(g)}" data-reveal><span class="n">0{i + 1}</span><h3>{esc(g["h1"])}</h3><p>{esc(g["lead"][:110] + ("…" if len(g["lead"]) > 110 else ""))}</p></a>' for i, g in enumerate(home_guides(lang)))
    body = f'''
<section class="bighero">
  <div class="bg"><img src="/helicopter/images/rice-terraces-s.webp" srcset="/helicopter/images/rice-terraces-s.webp 800w, /helicopter/images/rice-terraces-l.webp 1600w" sizes="100vw" alt="{esc(tr("Рисовые террасы Бали с высоты", "Bali rice terraces from above"))}" fetchpriority="high" decoding="async" width="800" height="533"></div>
  <div class="wrap">
    <p class="eyebrow">{tr("BaliLocal · услуги на Бали", "BaliLocal · local help in Bali")}</p>
    <h1>{tr("Бали <b>без беготни</b>", "Bali, <b>sorted</b>")}</h1>
    <p class="lead">{tr("Права, туристическая виза и продление, уроки на скутере, полёт на вертолёте и Нуса-Пенида без экскурсии. Пишете в один чат, дальше всё на нас.", "Driving licence, tourist visa and extension, scooter lessons, a helicopter flight and Nusa Penida without a tour. One chat, and we take it from there.")}</p>
    <nav class="htiles" aria-label="{esc(tr("Услуги", "Services"))}">{tiles}</nav>
    <div class="btns"><a class="btn red" href="#services">{tr("Выбрать услугу", "Choose a service")}</a>{chat_buttons(lang, svc="*", payload=f"home_x_{lang}", sm=True)}</div>
    <div class="stats">{"".join(f"<div><b>{esc(a)}</b><span>{b}</span></div>" for a, b in stats)}</div>
  </div>
</section>

<section class="sec" id="services"><div class="wrap">
  <div class="shead" data-reveal><div><p class="eyebrow">{tr("Услуги", "Services")}</p><h2>{tr("Что нужно <b>на Бали?</b>", "What do you need <b>in Bali?</b>")}</h2></div><p>{tr("Выберите услугу. Каждая кнопка открывает чат с уже набранным сообщением.", "Pick a service. Every button opens a chat with your message already typed.")}</p></div>
  {portal_html(lang)}
</div></section>

<section class="sec tight" id="prices"><div class="wrap"><span id="license"></span>
  <div class="shead" data-reveal><div><p class="eyebrow">{tr("Цены", "Prices")}</p><h2>{tr("Сколько стоит <b>коротко</b>", "Prices <b>at a glance</b>")}</h2></div><p>{tr("Итоговые цены. Подробности, что входит и как всё проходит, на странице каждой услуги.", "Full prices. What's included and how it works is on each service page.")}</p></div>
  <div class="plist" data-reveal>{plist}</div>
</div></section>

<section class="sec dark"><div class="wrap">
  <div class="shead" data-reveal><div><p class="eyebrow">{tr("Почему BaliLocal", "Why BaliLocal")}</p><h2>{tr("Живём здесь, <b>а не в колл-центре</b>", "We live here, <b>not in a call centre</b>")}</h2></div><p>{tr("Мы не обещаем того, что нельзя проверить. Вот что можно.", "No promises we can’t back up. Here’s what we can.")}</p></div>
  <div class="why">{"".join(f'<div data-reveal><span class="n">0{i + 1}</span><h3>{esc(a)}</h3><p>{esc(b)}</p></div>' for i, (a, b) in enumerate(why))}</div>
</div></section>

<section class="sec"><div class="wrap">
  <div class="shead" data-reveal><div><p class="eyebrow">{tr("Как это работает", "How it works")}</p><h2>{tr("Четыре шага, <b>и готово</b>", "Four steps, <b>done</b>")}</h2></div><p>{tr("Обычно всё решается в одной переписке.", "Usually it all happens in one chat.")}</p></div>
  <ol class="steps">{"".join(f'<li data-reveal><h3>{esc(a)}</h3><p>{esc(b)}</p></li>' for a, b in steps)}</ol>
</div></section>

<section class="sec tight"><div class="wrap">
  <div class="shead" data-reveal><div><p class="eyebrow">{tr("Полезно знать", "Good to know")}</p><h2>{tr("Перед поездкой <b>на Бали</b>", "Before your <b>Bali trip</b>")}</h2></div><a class="link-arrow" href="{url("guides", lang)}">{T[lang]["all_guides"]}</a></div>
  <div class="glinks">{gl}</div>
</div></section>

<section class="sec tight"><div class="wrap faq-grid">
<div data-reveal><p class="eyebrow">{tr("Вопросы", "Questions")}</p><h2>{tr("Частые <b>вопросы</b>", "Questions <b>people ask</b>")}</h2><p style="margin-top:20px"><a class="link-arrow" href="{url("faq", lang)}">{T[lang]["all_faq"]}</a></p></div>
{faq_html(lang, home_faq(lang))}
</div></section>

<section class="sec tight" id="chat"><div class="wrap">
  <div class="cta" data-reveal>
    <img src="/helicopter/images/penida-islets-s.webp" srcset="/helicopter/images/penida-islets-s.webp 800w, /helicopter/images/penida-islets-l.webp 1600w" sizes="100vw" alt="" loading="lazy" decoding="async" width="800" height="533">
    <h2>{tr("Напишите, что нужно, <b>остальное на нас</b>", "Tell us what you need, <b>we’ll handle the rest</b>")}</h2>
    <p>{tr("Права, виза, урок на скутере, полёт на вертолёте или вопрос, которого нет в списке. Отвечаем на вашем языке.", "A licence, a visa, a scooter lesson, a helicopter flight or something not on the list. We reply in your language.")}</p>
    <div class="btns">{chat_buttons(lang, svc="*", payload=f"home_x_{lang}")}</div>
  </div>
</div></section>'''
    title = tr('BaliLocal: услуги на Бали — права, визы, уроки на скутере, вертолёт', 'BaliLocal: Bali Services — Driving Licence, Visas, Scooter Lessons, Helicopter')
    desc = tr('Местные услуги на Бали для туристов и экспатов: права SIM C и SIM A (§P1§ рупий, оплата после получения), туристическая виза и продление, уроки вождения скутера, полёты на вертолёте, снорклинг с мантами на Нуса-Пениде.',
              'Local services in Bali for travellers and expats: SIM C and SIM A driving licences (IDR §P1S§, pay after issue), tourist visa and extension, scooter lessons, helicopter flights and manta snorkelling on Nusa Penida.')
    write(url('home', lang), page(lang, 'home', url('home', lang), title, desc, body, ld=org_ld(lang, desc)))

def org_ld(lang, desc):
    p1, p2 = lic_price(lang)
    s = S['ru']; wa = re.sub(r'\D', '', s['whatsapp']); tg = s['telegram'].lstrip('@')
    biz = {"@context": "https://schema.org", "@type": "LocalBusiness", "@id": DOMAIN + "/#org", "name": "BaliLocal", "url": DOMAIN + "/",
           "description": desc, "logo": DOMAIN + "/assets/brand/avatar-red.png", "image": DOMAIN + "/assets/photos/traffic-1200.jpg",
           "telephone": "+" + wa, "email": s.get("email") or None, "priceRange": f"IDR {p1:,}–{p2:,}" if p2 else f"IDR {p1:,}",
           "areaServed": [{"@type": "AdministrativeArea", "name": "Badung"}, {"@type": "AdministrativeArea", "name": "Bali"}],
           "knowsLanguage": ["ru", "en"],
           "parentOrganization": {"@type": "Organization", "name": "Canggu Scooter Lessons", "sameAs": "https://www.google.com/maps?cid=9529025021105414956"},
           "sameAs": [GBP_MAPS, TRUSTPILOT, "https://wa.me/" + wa, "https://t.me/" + tg, "https://www.instagram.com/gobalilocal/", "https://www.threads.com/@gobalilocal"],
           "contactPoint": [{"@type": "ContactPoint", "contactType": "customer service", "telephone": "+" + wa, "availableLanguage": ["Russian", "English", "Ukrainian", "Indonesian", "Turkish", "Chinese"]}],
           "makesOffer": [{"@type": "Offer", "price": str(p1), "priceCurrency": "IDR", "itemOffered": {"@type": "Service", "name": n}} for n in ("SIM C (motorcycle licence)", "SIM A (car licence)")]}
    biz = {k: v for k, v in biz.items() if v is not None}
    site = {"@context": "https://schema.org", "@type": "WebSite", "@id": DOMAIN + "/#website", "name": "BaliLocal", "alternateName": ["Bali Local", "gobalilocal.com"], "url": DOMAIN + "/", "inLanguage": list(LANGS), "publisher": {"@id": DOMAIN + "/#org"}}
    return [biz, site]

def lessons_note(lang):
    if not svc_by_id(lang, 'lessons'): return ''
    return (f'<div class="lnote" data-reveal>{picture("school-helmets", lang, "photo", "(max-width:700px) 100vw, 260px", link=url("lessons", lang))}'
            f'<p>{tr("Ещё не умеете ездить? Есть", "New to scooters? We also run")} <a href="{url("lessons", lang)}">{tr("уроки вождения скутера", "one-to-one scooter lessons")}</a>.</p></div>')

def prava(lang):
    ru = lang == 'ru'; s = svc_of(lang); t = T[lang]
    crumbs = [(t['home'], url('home', lang)), (s['title'], url('prava', lang))]
    countries = ''.join(f'<span>{esc(c["country"])}{f" <small>· {esc(c["note"])}</small>" if c.get("note") else ""}</span>' for c in s.get('abroad', []))
    body = f'''
<section class="phead ph-photo"><div class="wrap">{{{{CRUMBS}}}}
<div class="hero" style="padding:0"><div class="grid">
<div><h1 data-enter>{h1_txt(s["title"])}</h1><p class="lead" data-enter="2">{esc(s["summary"])}</p><div class="btns" data-enter="3">{chat_buttons(lang)}</div></div>
<div class="visual" data-enter="3"><img class="sim-real" src="/assets/img/sim-real.webp" width="1012" height="638" alt="{tr("Настоящие индонезийские права SIM C, личные данные размыты", "A real Indonesian SIM C licence, personal details blurred")}" fetchpriority="high"></div>
</div></div></div></section>

<section class="sec tight" id="price"><div class="wrap">
<div class="shead" data-reveal><h2>{tr("Сколько стоит", "Price")}</h2><p>{tr("Для сравнения: в агентствах на Бали те же права обычно стоят от 1,8 до 2,6 млн рупий.", "Most Bali agencies charge IDR 1.8–2.6 million for the same card.")}</p></div>
{plans_html(lang, partner_note=True)}
{lessons_note(lang)}
</div></section>

<section class="sec tight" id="how"><div class="wrap">
<div class="shead" data-reveal><h2>{tr("Как проходит день", "How it works")}</h2><p>{tr("Пять шагов, большая часть которых занимает пару минут вашего времени.", "You’ll spend 1 to 1.5 hours at the station. Everything else is a few messages.")}</p></div>
<div class="proc">{steps_html(lang)}{aside_html(lang)}</div>
</div></section>

<section class="sec tight"><div class="wrap split">
<div data-reveal><h2 style="margin-bottom:28px">{tr("Кому оформляем", "Who can apply")}</h2>
<ul class="checks">{"".join(f'<li class="{"q" if e["level"] != "ok" else ""}"><b>{esc(e["title"])}</b> — {esc(e["text"])}</li>' for e in s["eligibility"])}</ul></div>
<div data-reveal><h2 style="margin-bottom:20px">{esc(s.get("abroad_title", ""))}</h2><p class="muted">{esc(s.get("abroad_text", ""))}</p><div class="countries">{countries}</div>
<p class="small muted">{tr("Источник", "Source")}: <a href="https://en.tempo.co/read/1874805/indonesian-drivers-license-can-be-used-in-8-countries-starting-june-2025" rel="nofollow noopener">Tempo, {tr("заявление дорожной полиции Индонезии", "Indonesian traffic police statement")}</a>. {tr("Проверено", "Checked")} {UPDATED_H[lang]}.</p></div>
</div></section>

<section class="sec"><div class="wrap"><div class="trust" data-reveal><div class="inner">
<div><h2>{esc(s.get("why_title", ""))}</h2><p class="muted" style="margin-top:20px">{esc(s.get("why_note", ""))}</p></div>
<dl>{"".join(f"<dt>{esc(w['big'])}</dt><dd>{esc(w['text'])}</dd>" for w in s.get("why", []))}</dl>
</div></div></div></section>

<section class="sec tight" id="details"><div class="wrap"><div class="faq more" style="max-width:860px">{accordion(DETAILS[lang])}</div></div></section>

<section class="sec tight" id="faq"><div class="wrap faq-grid">
<div data-reveal><h2>{tr("Вопросы", "Questions")}</h2></div>
{faq_html(lang, s["faq"])}
</div></section>
{cta_html(lang)}'''
    title = (tr('Водительские права на Бали (SIM A и SIM C) за один визит — BaliLocal', 'Bali Driving License for Foreigners (SIM C/A) | BaliLocal'))
    desc = (tr('Оформляем индонезийские права иностранцам 6 лет: SIM C на байк и SIM A на машину. Запись, документы, сопровождение и перевод в полиции Бадунга (Менгви). §P1§ рупий, оплата после получения.', 'Riding a scooter on an IDP without a motorcycle class? Get an Indonesian SIM C or SIM A at Polres Badung in one visit. IDR §P1§, pay after issue.'))
    svc_ld = {"@context": "https://schema.org", "@type": "Service", "name": s["title"], "description": fill_prices(desc, lang), "url": DOMAIN + url('prava', lang), "serviceType": "Indonesian driving licence (SIM) for foreigners", "areaServed": "Bali, Indonesia", "provider": {"@type": "LocalBusiness", "@id": DOMAIN + "/#org", "name": "BaliLocal", "url": DOMAIN + "/"},
              "offers": [{"@type": "Offer", "name": p["name"], "price": str(p["price"]), "priceCurrency": "IDR"} for p in s["plans"] if p["price"]]}
    write(url('prava', lang), page(lang, 'prava', url('prava', lang), title, desc, body, ld=[svc_ld, faq_ld(s['faq'])], crumbs=crumbs))

def lessons(lang):
    """Scooter lessons. Prices, steps and FAQ: data/services.json (id lessons). Other texts: _build/lessons_content.py."""
    s = svc_by_id(lang, 'lessons')
    if not s: return
    t = T[lang]; c = LC.L[lang]; path = url('lessons', lang); LASTMOD[path] = '2026-12-26'
    crumbs = [(t['home'], url('home', lang)), (dict(t['nav'])['services'], url('services', lang)), (s['title'], path)]
    btns = lambda plan=None, code='lessons', sm=False: chat_buttons(lang, svc=s['title'] + (f', {plan}' if plan else ''), code=code, sm=sm, payload=f'{code}_{lang}')
    rows = ''
    for i, p in enumerate(s['plans'], 1):
        each = f' · {c["save"].lower()} {money(round(p["price"] / i), lang).replace(" ", chr(160))}{chr(160)}IDR {c["per"]}' if i > 1 else ''
        rows += (f'<div class="plan" data-reveal><div><h3>{esc(p["name"])}{f"<span class=tag>{t['best']}</span>" if p.get("highlight") else ""}</h3></div>'
                 f'<div class="note">{esc(p["note"])}{each}</div><div class="amt">{money(p["price"], lang)}<small>IDR</small><span class="usd">{usd(p["price"])}</span></div>'
                 f'<div class="btns">{btns(p["name"], f"lessons{i}", True)}</div></div>')
    # lessons + SIM C = plain sum: licence price from data/site.json plus the biggest lesson pack
    last = s['plans'][-1]; both = last['price'] + lic_price(lang)[0]; cname = f'{last["name"]} + SIM C'
    combo = (f'<div class="plan" data-reveal><div><h3>{esc(cname)}</h3></div><div class="note">{esc(c["combo"])}</div>'
             f'<div class="amt">{money(both, lang)}<small>IDR</small><span class="usd">{usd(both)}</span></div><div class="btns">{btns(cname, "lessons_sim", True)}</div></div>')
    li = lambda xs: ''.join(f'<li>{esc(x)}</li>' for x in xs)
    body = f'''
<section class="phead ph-lesson"><div class="wrap">{{{{CRUMBS}}}}<h1 data-enter>{c["h1"]}</h1><p class="lead" data-enter="2">{esc(c["lead"])}</p><div class="btns" style="margin-top:26px" data-enter="3">{btns()}</div></div></section>

<section class="sec tight" id="price"><div class="wrap">
<div class="shead" data-reveal><h2>{c["price_h"]}</h2><p>{esc(c["price_p"])}</p></div>
<div class="plans">{rows}{combo}</div><p class="incl">{esc(c["any"])}</p><p class="incl">{esc(c["bike"])} {esc(c["lang"])}</p>
</div></section>

<section class="sec tight"><div class="wrap">
<div class="shead" data-reveal><h2>{c["incl_h"]}</h2></div>
<div class="glinks incl4">{"".join(f'<div data-reveal><h3>{esc(a)}</h3><p>{esc(b)}</p></div>' for a, b in c["incl"])}</div>
<div class="pics" data-reveal>{picture("school-scooter", lang)}{picture("school-fit", lang)}{picture("school-helmets", lang)}</div>
</div></section>

<section class="sec dark"><div class="wrap">
<div class="shead" data-reveal><h2>{c["prog_h"]}</h2><p>{esc(c["prog_p"])}</p></div>
<div class="split" style="align-items:start"><div data-reveal><h3>{esc(c["lot_h"])}</h3><ul class="checks">{li(c["lot"])}</ul></div>
<div data-reveal><h3>{esc(c["road_h"])}</h3><p style="margin-top:14px;color:#a8b5c2">{esc(c["road_p"])}</p></div></div>
</div></section>

<section class="sec"><div class="wrap">
<div class="shead" data-reveal><h2>{c["how_h"]}</h2><p>{esc(c["how_p"])}</p></div>
{steps_html(lang, s)}
</div></section>

<section class="sec tight"><div class="wrap"><div class="cta-block" data-reveal><div><h2>{esc(c["lic_h"])}</h2></div>
<div><p class="muted">{esc(c["lic_p"])}</p><p style="margin-top:16px"><a class="link-arrow" href="{url("prava", lang)}">{esc(c["lic_a"])}</a></p></div></div></div></section>

<section class="sec tight" id="faq"><div class="wrap faq-grid"><div data-reveal><h2>{c["faq_h"]}</h2></div>{faq_html(lang, s["faq"])}</div></section>

<section class="sec tight" id="chat"><div class="wrap"><div class="cta" data-reveal>
<img src="/assets/photos/school-road-800.webp" srcset="/assets/photos/school-road-800.webp 800w, /assets/photos/school-road-1800.webp 1800w" sizes="100vw" alt="" loading="lazy" decoding="async" width="800" height="533" style="object-position:50% 20%">
<h2>{c["cta_h"]}</h2><p>{esc(c["cta_p"])}</p><div class="btns">{btns()}</div></div></div></section>'''
    ld = {"@context": "https://schema.org", "@type": "Service", "name": s["title"], "description": fill_prices(c["desc"], lang), "url": DOMAIN + path, "areaServed": ["Canggu", "Pererenan", "Umalas"], "provider": {"@type": "LocalBusiness", "@id": DOMAIN + "/#org", "name": "BaliLocal", "url": DOMAIN + "/"},
          "offers": [{"@type": "Offer", "name": p["name"], "price": str(p["price"]), "priceCurrency": "IDR"} for p in s["plans"] + [{"name": cname, "price": both}]]}
    write(path, page(lang, 'lessons', path, c['title'], c['desc'], body, ld=[ld, faq_ld(s['faq'])], crumbs=crumbs, og_img='/assets/photos/school-lesson-1200.jpg'))

def visa_rows(lang, s, code):
    """Price rows: total plus what it is made of (state fee, tourist levy, our work)."""
    c = {**VC.L[lang], **(VC.E[lang] if code == 'visaext' else KC.K[lang] if code == 'kitas' else {})}
    rows = ''; extra = '<li><span>%s</span><span>%s</span></li>' % tuple(map(esc, c['extra'])) if c.get('extra') else ''  # a cost outside our price
    for i, p in enumerate(s.get('plans') or [], 1):
        fee = p.get('gov_fee') or 0; levy = p.get('levy') or 0
        parts = [(c['fee'], fee), (c['levy'], levy), (c['work'], p['price'] - fee - levy)] if fee else []
        split = ''.join(f'<li><span>{esc(n)}</span><span>{money(v, lang)} IDR {usd(v)}</span></li>' for n, v in parts if v)
        split = f'<ul class="split-sum">{split}<li><b>{esc(c["total"])}</b><b>{money(p["price"], lang)} IDR {usd(p["price"])}</b></li>{extra}</ul>' if split else ''
        rows += (f'<div class="plan" id="plan{i}" data-reveal><div><h3>{esc(p["name"])}</h3></div><div class="note">{esc(p["note"])}{split}</div>'
                 f'<div class="amt">{money(p["price"], lang)}<small>IDR</small>{usd(p["price"]).replace("<span ", '<span class="usd" ')}</div><div class="btns">{chat_buttons(lang, svc=p["name"], code=f"{code}{i}", sm=True, payload=f"{code}{i}_{lang}")}</div></div>')
    return rows

def visa(lang, sid='visa'):
    """Two pages: getting a tourist visa (sid visa) and extending one (sid visaext). Prices (total, and the state fee inside it), steps and FAQ: data/services.json (ids visa, visaext). Other texts: _build/visa_content.py."""
    s = svc_by_id(lang, sid); ext = sid == 'visaext'; other = 'visa' if ext else 'visaext'
    if not s: return
    t = T[lang]; c = {**VC.L[lang], **(VC.E[lang] if ext else {})}; path = url(sid, lang); LASTMOD[path] = '2026-12-29'
    crumbs = [(t['home'], url('home', lang)), (VC.H[lang]['nav'], url('visas', lang)), (s['nav'], path)]
    btns = lambda plan=None, code=sid, sm=False: chat_buttons(lang, svc=plan or s['title'], code=code, sm=sm, payload=f'{code}_{lang}')
    rows = visa_rows(lang, s, sid)
    li = lambda xs: ''.join(f'<li>{esc(x)}</li>' for x in xs)
    k = c['countries']; ct = VC.COUNTRIES[lang]; sep = '、' if lang == 'zh' else ', '
    line = lambda xs: esc(sep.join(xs))
    col = '：' if lang == 'zh' else ':&#32;'; dot = '。' if lang == 'zh' else '.'
    kinds = ''
    for name, text in ([] if ext else c['kinds']):
        kind = 'voa' if 'e-VOA' in name else 'c1' if name.startswith('C1') else 'free'
        who = (f'<h4>{esc(k["c1"])}</h4><p>{esc(k["c1_x"])}</p><p><b>{esc(k["g"])}{col}</b>{line(ct["guarantor"])}{dot}</p><p><b>{esc(k["a"])}{col}</b>{line(ct["approval"])}{dot}</p>' if kind == 'c1' else
               f'<h4>{esc(k[kind].format(n=len(ct[kind])))}</h4><p>{line(ct[kind])}{dot}</p>' + (f'<p>{esc(k["voa_x"])}</p>' if kind == 'voa' else ''))
        kinds += f'<div class="vkind" data-reveal><div><h3>{esc(name)}</h3><p>{esc(text)}</p><ul>{li(k["cond"][kind])}</ul></div><div>{who}</div></div>'
    if ext:
        kinds = ''.join(f'<div class="vkind" data-reveal><h3>{esc(n)}</h3><ul>{li(xs)}</ul></div>' for n, xs in c['kinds'])
        mid = f'<section class="sec tight" id="which"><div class="wrap"><div class="shead" data-reveal><h2>{c["mid_h"]}</h2><p>{esc(c["mid_p"])}</p></div><div class="vkinds three">{kinds}</div><p class="incl">{esc(c["over"])}</p></div></section>'
    else:
        mid = f'<section class="sec tight" id="countries"><div class="wrap"><div class="shead" data-reveal><h2>{k["h"]}</h2><p>{esc(k["p"])}</p></div><div class="vkinds">{kinds}</div></div></section>'
    o = svc_by_id(lang, other)  # getting <-> extending
    cross = f'<p class="incl">{esc(c["over"])} <a class="link-arrow" href="{url(other, lang)}">{esc(o["title"])}</a></p>' if o and not ext else ''
    guide = f'<p class="incl"><a class="link-arrow" href="{c["guide"][0]}">{esc(c["guide"][1])}</a></p>' if ext and c.get('guide') else ''
    src = ', '.join(f'<a href="{esc(u)}" target="_blank" rel="nofollow noopener">{esc(n)}</a>' for n, u in VC.SRC)
    body = f'''
<section class="phead {"ph-visaext" if ext else "ph-visa"}"><div class="wrap">{{{{CRUMBS}}}}<h1 data-enter>{c["h1"]}</h1><p class="lead" data-enter="2">{esc(c["lead"])}</p><div class="btns" style="margin-top:26px" data-enter="3">{btns()}</div></div></section>

<section class="sec tight" id="price"><div class="wrap">
<div class="shead" data-reveal><h2>{c["price_h"]}</h2><p>{esc(c["price_p"])}</p></div>
<div class="plans">{rows}</div><p class="incl">{esc(c["note"])}</p>{cross}
</div></section>

{mid}

<section class="sec dark"><div class="wrap">
<div class="shead" data-reveal><h2>{c["who_h"]}</h2></div>
<div class="split" style="align-items:start"><div data-reveal><h3>{esc(c["we_h"])}</h3><ul class="checks">{li(c["we"])}</ul></div>
<div data-reveal><h3>{esc(c["you_h"])}</h3><ul class="checks">{li(c["you"])}</ul></div></div>
</div></section>

<section class="sec"><div class="wrap">
<div class="shead" data-reveal><h2>{c["how_h"]}</h2><p>{esc(c["how_p"])}</p></div>
{steps_html(lang, s)}{guide}
</div></section>

<section class="sec tight" id="faq"><div class="wrap faq-grid"><div data-reveal><h2>{c["faq_h"]}</h2></div>{faq_html(lang, s["faq"])}</div></section>

<section class="sec tight"><div class="wrap"><div class="cta-block" data-reveal><div><h2>{esc(c["lic_h"])}</h2></div>
<div><p class="muted">{esc(c["lic_p"])}</p><p style="margin-top:16px"><a class="link-arrow" href="{url("prava", lang)}">{esc(c["lic_a"])}</a></p></div></div></div></section>

<section class="sec tight" id="chat"><div class="wrap"><div class="cta" data-reveal>
<img src="/helicopter/images/east-coast-s.webp" srcset="/helicopter/images/east-coast-s.webp 800w, /helicopter/images/east-coast-l.webp 1600w" sizes="100vw" alt="" loading="lazy" decoding="async" width="800" height="533">
<h2>{c["cta_h"]}</h2><p>{esc(c["cta_p"])}</p><div class="btns">{btns()}</div></div>
<p class="small muted" style="margin-top:22px">{esc(c["private"])} {esc(c["src"])}: {src}.</p></div></section>'''
    ld = {"@context": "https://schema.org", "@type": "Service", "name": s["title"], "description": fill_prices(c["desc"], lang), "url": DOMAIN + path, "serviceType": "Bali tourist visa extension assistance" if ext else "Indonesian tourist visa application assistance", "areaServed": "Bali, Indonesia", "provider": {"@type": "LocalBusiness", "@id": DOMAIN + "/#org", "name": "BaliLocal", "url": DOMAIN + "/"},
          "offers": [{"@type": "Offer", "name": p["name"], "price": str(p["price"]), "priceCurrency": "IDR"} for p in s["plans"]]}
    write(path, page(lang, sid, path, c['title'], c['desc'], body, ld=[ld, faq_ld(s['faq'])], crumbs=crumbs, og_img=f'/helicopter/images/{"beach-cliffs" if ext else "islands-agung"}-l.webp'))

def visas(lang):
    """Visas section: common page /visas/ plus a page for every service of the section that has none of its own."""
    ss = sec_services(lang, 'visa')
    if not ss: return
    t = T[lang]; h = VC.H[lang]; path = url('visas', lang); LASTMOD[path] = '2026-12-29'; name = re.sub('<[^>]+>', '', h['h1'])
    tv = url('visa', lang) if svc_by_id(lang, 'visa') else ''
    pp = {i + k: (url(sid, lang) + f'#plan{i + 1}', p['price']) for sid, k in (('visa', 1), ('visaext', 3)) for i, p in enumerate((svc_by_id(lang, sid) or {}).get('plans', [])[:2])}
    pick = ''.join(f'<a href="{pp[n][0]}" data-reveal><h3>{esc(a)}</h3><p>{esc(b)}</p><b class="pr">{money(pp[n][1], lang)} IDR {usd(pp[n][1])}</b></a>' for a, b, n in h['pick'] if n in pp)
    btns = chat_buttons(lang, svc=name, code='visas', payload=f'visas_{lang}')
    pick_sec = f'''<section class="sec tight"><div class="wrap">
<div class="shead" data-reveal><h2>{h["pick_h"]}</h2><p>{esc(h["pick_p"])}</p></div>
<div class="glinks incl4 vpick">{pick}</div><p class="incl"><a class="link-arrow" href="{tv}#countries">{esc(h["who"])}</a></p>
</div></section>''' if pick else ''
    body = f'''
<section class="phead ph-visa"><div class="wrap">{{{{CRUMBS}}}}<h1 data-enter>{h["h1"]}</h1><p class="lead" data-enter="2">{esc(h["lead"])}</p><div class="btns" style="margin-top:26px" data-enter="3">{btns}</div></div></section>
<section class="sec tight" id="services"><div class="wrap">
<div class="shead" data-reveal><h2>{h["all_h"]}</h2><p>{esc(h["all_p"])}</p></div>
{portal_html(lang, 'visa')}
</div></section>
{pick_sec}
<section class="sec tight" id="faq"><div class="wrap faq-grid"><div data-reveal><h2>{h["faq_h"]}</h2></div>{faq_html(lang, [dict(q=q, a=a) for q, a in h["faq"]])}</div></section>
<section class="sec tight"><div class="wrap"><p class="small muted">{esc(VC.L[lang]["private"])}</p></div></section>'''
    ld = {"@context": "https://schema.org", "@type": "ItemList", "name": name, "itemListElement": [{"@type": "ListItem", "position": i + 1, "name": x["title"], "url": DOMAIN + svc_href(lang, x)} for i, x in enumerate(x for x in ss if svc_href(lang, x))]}
    write(path, page(lang, 'visas', path, h['title'], h['desc'], body, ld=[ld, faq_ld([dict(q=q, a=a) for q, a in h['faq']])], crumbs=[(t['home'], url('home', lang)), (h['nav'], path)], og_img='/helicopter/images/islands-agung-l.webp'))
    for s in ss:
        if sec_has_page(s) and not (s.get('page') or '').strip(): visa_sub(lang, s)

def visa_sub(lang, s):
    """Page of a visa service filled in /admin: summary, prices, documents, steps, questions. KITAS has more texts of its own in _build/kitas_content.py."""
    k = KC.K[lang] if s['id'] == 'kitas' else {}
    t = T[lang]; c = {**VC.L[lang], **k}; h = VC.H[lang]; path = sec_path(lang, s)
    if k: LASTMOD[path] = '2027-01-02'
    alt = {l: sec_path(l, s) for l in LANGS if any(x['id'] == s['id'] and sec_has_page(x) and not (x.get('page') or '').strip() for x in sec_services(l, 'visa'))}
    code = re.sub(r'[^a-z0-9]', '', s['id']); btns = chat_buttons(lang, svc=s['title'], code=code, payload=f'{code}_{lang}')
    sec = lambda head, inner, p='', cls='sec tight', sid='': f'<section class="{cls}"{f' id="{sid}"' if sid else ""}><div class="wrap"><div class="shead" data-reveal><h2>{head}</h2>{f"<p>{esc(p)}</p>" if p else ""}</div>{inner}</div></section>'
    li = lambda xs: ''.join(f'<li>{esc(x)}</li>' for x in xs)
    lead = k.get('lead') or s.get('summary') or s.get('card') or s.get('tagline') or ''
    body = f'<section class="phead {"ph-kitas" if k else "ph-visa"}"><div class="wrap">{{{{CRUMBS}}}}<h1 data-enter>{k.get("h1") or h1_txt(s["title"])}</h1><p class="lead" data-enter="2">{esc(lead)}</p><div class="btns" style="margin-top:26px" data-enter="3">{btns}</div></div></section>'
    if s.get('plans'): body += sec(c['price_h'], f'<div class="plans">{visa_rows(lang, s, code)}</div>' + (f'<p class="incl">{esc(k["note"])}</p>' if k else ''), k.get('price_p', ''), sid='price')
    if k:
        kinds = ''.join(f'<div class="vkind" data-reveal><div><h3>{esc(n)}</h3><p>{esc(who)}</p><ul>{li(cond)}</ul></div><div><h4>{esc(k["fee_h"])}</h4><p>{esc(fee)}</p><h4 style="margin-top:14px">{esc(k["doc_h"])}</h4><p>{esc(doc)}</p></div></div>' for n, who, cond, fee, doc in k['kinds'])
        body += sec(k['kinds_h'], f'<div class="vkinds">{kinds}</div><p class="incl">{esc(k["other"])}</p>', k['kinds_p'], sid='which')
    if s.get('documents'): body += sec(tr("Нужно от вас", "What we need"), f'<ul class="checks">{li(s["documents"])}</ul>', cls='sec dark' if k else 'sec tight')
    if s.get('steps'): body += sec(VC.L[lang]['how_h'], steps_html(lang, s), cls='sec' if k else 'sec tight')
    if s.get('faq'): body += f'<section class="sec tight" id="faq"><div class="wrap faq-grid"><div data-reveal><h2>{k.get("faq_h") or c["faq_h"]}</h2></div>{faq_html(lang, s["faq"])}</div></section>'
    if k:
        src = ', '.join(f'<a href="{esc(u)}" target="_blank" rel="nofollow noopener">{esc(n)}</a>' for n, u in KC.SRC)
        body += f'''<section class="sec tight"><div class="wrap"><div class="cta-block" data-reveal><div><h2>{esc(k["lic_h"])}</h2></div>
<div><p class="muted">{esc(k["lic_p"])}</p><p style="margin-top:16px"><a class="link-arrow" href="{url("prava", lang)}">{esc(c["lic_a"])}</a></p></div></div></div></section>
<section class="sec tight" id="chat"><div class="wrap"><div class="cta" data-reveal>
<img src="/helicopter/images/east-coast-s.webp" srcset="/helicopter/images/east-coast-s.webp 800w, /helicopter/images/east-coast-l.webp 1600w" sizes="100vw" alt="" loading="lazy" decoding="async" width="800" height="533">
<h2>{k["cta_h"]}</h2><p>{esc(k["cta_p"])}</p><div class="btns">{btns}</div></div>
<p class="small muted" style="margin-top:22px">{esc(k["private"])} {esc(k["src"])}: {src}.</p></div></section>'''
    else: body += f'<section class="sec tight" id="chat"><div class="wrap"><div class="btns">{btns}</div><p class="small muted" style="margin-top:22px">{esc(c["private"])}</p></div></section>'
    svc_ld = {"@context": "https://schema.org", "@type": "Service", "name": s["title"], "description": fill_prices(k.get('desc') or lead, lang), "url": DOMAIN + path, "areaServed": "Bali, Indonesia", "provider": {"@type": "LocalBusiness", "@id": DOMAIN + "/#org", "name": "BaliLocal", "url": DOMAIN + "/"}}
    if k: svc_ld["offers"] = [{"@type": "Offer", "name": p["name"], "price": str(p["price"]), "priceCurrency": "IDR"} for p in s["plans"]]
    write(path, page(lang, 'visas', path, k.get('title') or f'{s["title"]} | BaliLocal', k.get('desc') or lead, body, alt=alt, ld=[svc_ld] + ([faq_ld(s['faq'])] if s.get('faq') else []), crumbs=[(t['home'], url('home', lang)), (h['nav'], url('visas', lang)), (s['nav'], path)], og_img=f'/helicopter/images/{"rice-terraces" if k else "islands-agung"}-l.webp', chat=(s['title'], code)))

def penida(lang):
    """Nusa Penida: one page for everything the partner does on the island. Texts: _build/penida_content.py, services: section "penida"."""
    ss = sec_services(lang, 'penida')
    if not ss: return
    t = T[lang]; c = NP.P[lang]; path = url('penida', lang); LASTMOD[path] = '2026-12-29'; name = c['nav']; btn = sec_wa(lang, 'penida')
    faq = [dict(q=q, a=a) for q, a in c['faq']]
    body = f'''
<section class="phead ph-penida"><div class="wrap">{{{{CRUMBS}}}}<h1 data-enter>{c["h1"]}</h1><p class="lead" data-enter="2">{esc(c["lead"])}</p><div class="btns" style="margin-top:26px" data-enter="3">{btn}</div></div></section>

<section class="sec tight" id="services"><div class="wrap">
<div class="shead" data-reveal><h2>{c["all_h"]}</h2><p>{esc(c["all_p"])}</p></div>
{portal_html(lang, 'penida')}
</div></section>

<section class="sec tight"><div class="wrap">
<div class="shead" data-reveal><h2>{c["tips_h"]}</h2></div>
<div class="glinks incl4">{"".join(f'<div data-reveal><h3>{esc(a)}</h3><p>{esc(b)}</p></div>' for a, b in c["tips"])}</div>
</div></section>

<section class="sec tight"><div class="wrap"><div class="cta-block" data-reveal><div><h2>{esc(c["lic_h"])}</h2></div>
<div><p class="muted">{esc(c["lic_p"])}</p><p style="margin-top:16px"><a class="link-arrow" href="{url("prava", lang)}">{esc(c["lic_a"])}</a></p></div></div></div></section>

<section class="sec tight" id="faq"><div class="wrap faq-grid"><div data-reveal><h2>{c["faq_h"]}</h2></div>{faq_html(lang, faq)}</div></section>

<section class="sec tight" id="chat"><div class="wrap"><div class="cta" data-reveal>
<img src="/helicopter/images/coast-green-s.webp" srcset="/helicopter/images/coast-green-s.webp 800w, /helicopter/images/coast-green-l.webp 1600w" sizes="100vw" alt="" loading="lazy" decoding="async" width="800" height="533">
<h2>{c["cta_h"]}</h2><p>{esc(c["cta_p"])}</p><div class="btns">{btn}</div></div></div></section>'''
    ld = [{"@context": "https://schema.org", "@type": "Service", "name": x["title"], "description": x["card"], "url": DOMAIN + path, "areaServed": "Nusa Penida, Bali, Indonesia", "provider": {"@type": "LocalBusiness", "@id": DOMAIN + "/#org", "name": "BaliLocal", "url": DOMAIN + "/"}, **({"offers": {"@type": "Offer", "price": str(x["price_from"]), "priceCurrency": "IDR"}} if x.get("price_from") else {})} for x in ss]
    write(path, page(lang, 'penida', path, c['title'], c['desc'], body, ld=ld + [faq_ld(faq)], crumbs=[(t['home'], url('home', lang)), (dict(t['nav'])['services'], url('services', lang)), (name, path)], og_img='/helicopter/images/penida-islets-l.webp'))

def services(lang):
    ru = lang == 'ru'; t = T[lang]; s = svc_of(lang)
    crumbs = [(t['home'], url('home', lang)), (dict(t['nav'])['services'], url('services', lang))]
    body = f'''
<section class="phead"><div class="wrap">{{{{CRUMBS}}}}<h1 data-enter>{tr("Услуги BaliLocal", "What BaliLocal does")}</h1>
<p class="lead" data-enter="2">{tr("Сейчас работают водительские права, уроки на скутере, туристические визы, полёты на вертолёте, а на Нуса-Пениде снорклинг с мантами и аренда скутера. Остальное готовим и честно помечаем, пока не заработало.", "Open now: driving licences, scooter lessons, tourist visas, helicopter flights, plus manta snorkelling and scooter rental on Nusa Penida. More is coming, and we label it clearly until it’s live.")}</p></div></section>
<section class="sec tight"><div class="wrap">{portal_html(lang)}</div></section>
{cta_html(lang, general=True)}'''
    write(url('services', lang), page(lang, 'services', url('services', lang), tr('Услуги для иностранцев на Бали — BaliLocal', 'Services for Expats and Travellers in Bali | BaliLocal'),
          tr('Водительские права, туристические визы, уроки вождения скутера и полёты на вертолёте на Бали, снорклинг с мантами и аренда скутера на Нуса-Пениде.', 'Driving licences, tourist visas, scooter lessons and helicopter flights in Bali, plus manta ray snorkelling and scooter rental on Nusa Penida.'), body, crumbs=crumbs))

def yt_id(u):
    m = re.search(r'(?:youtu\.be/|v=|shorts/|embed/)([\w-]{11})', u or '')
    return m.group(1) if m else ''

def team_html(lang):
    photo = S['ru'].get('partner_photo') or ''; vid = yt_id(S['ru'].get('partner_video'))
    if not photo and not vid: return ''
    ru = lang == 'ru'
    ph = f'<img src="{esc(photo)}" alt="{esc(tr("Наша команда на Бали", "Our team in Bali"))}" loading="lazy" style="width:100%;border-radius:var(--r,14px)">' if photo else ''
    vd = f'<div style="position:relative;aspect-ratio:16/9"><iframe src="https://www.youtube-nocookie.com/embed/{vid}" title="BaliLocal" loading="lazy" allowfullscreen style="position:absolute;inset:0;width:100%;height:100%;border:0;border-radius:var(--r,14px)"></iframe></div>' if vid else ''
    return f'<section class="sec tight" id="team"><div class="wrap"><h2>{tr("Кто оформляет ваши права", "Who handles your licence")}</h2><div class="split" style="margin-top:16px">{ph}{vd}</div></div></section>'

def about(lang):
    ru = lang == 'ru'; t = T[lang]
    crumbs = [(t['home'], url('home', lang)), (dict(t['nav'])['about'], url('about', lang))]
    body = f'''
<section class="phead"><div class="wrap">{{{{CRUMBS}}}}<h1 data-enter>{tr("Мы делаем Бали <em class=r>проще</em> для тех, кто приехал жить", "Bali paperwork, <em class=r>handled</em>")}</h1></div></section>
<section class="sec tight"><div class="wrap split">
<div class="prose" data-reveal>
<p class="lead">{tr("BaliLocal вырос из водительских прав для иностранцев. Оформляем их уже 6 лет и знаем в полиции Бадунга (Менгви) каждое окно.", "We started with one problem every newcomer hits: how to ride legally. Six years on, it’s still our core job.")}</p>
<p>{tr("Мы записываем вас в полицию Бадунга (Менгви), готовим документы, едем вместе и переводим. Права выдаёт полиция Индонезии, а мы делаем так, чтобы на это ушло одно утро, а не неделя.", "The police issue the licence. Our part is everything around it: the booking, the forms, the right windows in the right order, and translation, so a process that can eat a week fits into one morning.")}</p>
<p>{tr('За BaliLocal стоит школа вождения Canggu Scooter Lessons. Мы учим иностранцев ездить на скутере и делаем им индонезийские права, одной командой.', 'Behind BaliLocal is Canggu Scooter Lessons, a riding school in Canggu. One team teaches foreigners to ride and gets them their Indonesian licence.')} <a href="https://www.google.com/maps?cid=9529025021105414956" data-out="school_reviews" target="_blank" rel="noopener">{tr('Отзывы школы в Google', 'See the school’s Google reviews')}</a>.</p>
<h2>{tr("Как мы работаем", "How we work")}</h2>
<ul><li>{tr("Платите только после того, как права у вас в руках.", "You pay only once the licence is in your hands.")}</li><li>{tr("Называем цену сразу и без доплат на месте.", "We name the price upfront, no extras on the day.")}</li><li>{tr("Переписываемся на вашем языке. В полиции говорим с вами по-русски и по-английски, уроки вождения идут на английском.", "We chat in your language. At the police we speak English and Russian; riding lessons are in English.")}</li><li>{tr("Не обещаем того, чего не можем сделать, и честно говорим, когда что-то зависит от полиции.", "We don't promise what we can't do, and we say so when something depends on the police.")}</li></ul>
<h2>{t["services"]}</h2>
<p>{" · ".join(f'<a href="{esc(svc_href(lang, x) or url("services", lang))}">{esc(x.get("nav") or x["title"])}</a>' for x in portal_items(lang))}</p>
<h2>{tr("Что дальше", "What’s next")}</h2>
<p>{tr("Готовим аренду байков, помощь с жильём и медицинскую страховку. Пока они не запущены, на сайте они помечены как «скоро».", "Scooter rental, help finding a place and health insurance. Each one is marked “coming soon” until it really works.")}</p>
</div>
<div data-reveal>{picture("school-team", lang, "photo")}</div>
</div></section>
{team_html(lang)}
{cta_html(lang, general=True)}'''
    write(url('about', lang), page(lang, 'about', url('about', lang), tr('О нас — BaliLocal', 'About BaliLocal: 6 Years of Licences in Bali'),
          tr('BaliLocal 6 лет оформляет водительские права иностранцам на Бали. Как мы работаем.', 'Who we are, how we work and why you pay only after your Bali licence is issued.'), body, crumbs=crumbs))

# Which ready answers of each service go to the common FAQ page (indexes in the service's own list; the full list stays on its page)
FAQ_PICK = {'visa': {'en': (0, 2), 'ru': (0, 3), 'uk': (0, 1), 'id': (0, 3), 'tr': (0, 1), 'zh': (0, 1)},
            'visaext': {'tr': (0, 2, 3)}, 'helicopter': (0, 1, 2, 4, 7)}
def faq_sections(lang):
    """FAQ page: (card, questions) per service, licence first. Texts come from the services' own pages, nothing is written here."""
    qa = lambda pairs: [dict(q=q, a=a) for q, a in pairs]
    pick = lambda sid, d: [x for i, x in enumerate((svc_by_id(lang, sid) or {}).get('faq', [])) if i in FAQ_PICK[sid].get(lang, d)]
    out = []
    for x in sorted(portal_items(lang), key=lambda x: TILE_ORDER.index(x['id']) if x['id'] in TILE_ORDER else 99):
        if x['id'] == 'visas': fs = qa(VC.H[lang]['faq']) + pick('visa', (0, 1)) + pick('visaext', (0, 1, 2))
        elif x['id'] == 'penida': fs = qa(NP.P[lang]['faq'])
        elif x['id'] == 'helicopter': fs = qa([getattr(HC, lang.upper())['faq']['qa'][i] for i in FAQ_PICK['helicopter']])
        else: fs = list(x.get('faq') or [])
        if fs: out.append((x, fs))
    return out

def faq(lang):
    t = T[lang]; secs = faq_sections(lang)
    crumbs = [(t['home'], url('home', lang)), (dict(t['nav'])['faq'], url('faq', lang))]
    tiles = ''.join(f'<a href="#{esc(x["id"])}">{esc(x.get("nav") or x["title"])}</a>' for x, _ in secs)
    parts = ''.join(f'<div class="faq-sec" id="{esc(x["id"])}"><h2>{esc(x["title"])}</h2>{faq_html(lang, fs)}'
                    + (f'<div class="btns" style="margin-top:14px">{sec_wa(lang, "penida")}</div>' if x['id'] == 'penida' else '')  # the island has its own WhatsApp
                    + (f'<p><a class="link arrow" href="{esc(svc_href(lang, x))}"' + '>' + f'{tr("Подробнее об услуге", "More about this service")}</a></p>' if svc_href(lang, x) else '') + '</div>' for x, fs in secs)
    body = f'''
<section class="phead"><div class="wrap">{{{{CRUMBS}}}}<h1 data-enter>{tr("Вопросы о правах, визах и других услугах на Бали", "Bali FAQ: driving licence, visas and more")}</h1>
<p class="lead" data-enter="2">{tr("Если ответа нет, напишите нам. Ответим в чате.", "Not covered here? Ask us in chat.")}</p><nav class="htiles" style="margin:18px 0 0" aria-label="{esc(t["services"])}">{tiles}</nav></div></section>
<section class="sec tight"><div class="wrap faq-page">{parts}</div></section>
{cta_html(lang, general=True)}'''
    write(url('faq', lang), page(lang, 'faq', url('faq', lang), tr('Вопросы о правах, визах и услугах на Бали | BaliLocal', 'Bali FAQ: Driving Licence, Visa, Scooter Lessons | BaliLocal'),
          tr('Ответы на частые вопросы: права на Бали и экзамен, туристическая виза и продление, уроки на скутере, полёты на вертолёте, Нуса-Пенида.', 'Does an IDP cover scooters? Can I get a licence on a tourist visa? How do visa extensions, scooter lessons, helicopter flights and Nusa Penida work? Straight answers.'), body, ld=[faq_ld([q for _, fs in secs for q in fs])], crumbs=crumbs))

def contact(lang):
    ru = lang == 'ru'; t = T[lang]
    crumbs = [(t['home'], url('home', lang)), (dict(t['nav'])['contact'], url('contact', lang))]
    body = f'''
<section class="phead"><div class="wrap">{{{{CRUMBS}}}}<h1 data-enter>{tr("Контакты", "Contact")}</h1>
<p class="lead" data-enter="2">{tr("Удобнее всего написать в WhatsApp или Telegram. Сообщение уже будет набрано.", "Quickest via WhatsApp or Telegram. Your first message is pre-written.")}</p></div></section>
<section class="sec tight" id="chat"><div class="wrap split">
<div data-reveal><div class="btns" style="margin-bottom:40px">{chat_buttons(lang, svc="*", payload=f"home_x_{lang}")}</div>{f'<p style="margin:-24px 0 32px">Email: <a href="mailto:{esc(S["ru"]["email"])}">{esc(S["ru"]["email"])}</a></p>' if S["ru"].get("email") else ""}
<ul class="checks"><li><b>{tr("Где работаем", "Where we work")}</b> — {tr("по всему Бали, обо всём договариваемся в чате", "all over Bali, everything is arranged in chat")}</li>
<li><b>Google Maps</b> — {gbp_links()}</li>
<li><b>{tr("Где выдают права", "Where the licence is issued")}</b> — {tr("в полиции:", "at the police:")} Satpas Polres Badung, Jl. Raya Mengwi, Mengwitani, Mengwi, Badung</li>
<li><b>{tr("Когда", "When")}</b> — {tr("в полицию едем в будни к 10:00 и в субботу к 9:00, день выбираем вместе", "we go to the station on weekdays at 10:00 and on Saturdays at 9:00, you pick the day")}</li>
<li><b>{tr("Как добраться", "Getting there")}</b> — {tr("если неудобно ехать самому, вызовем такси на мопеде или на машине", "if it's hard to get there, we'll call you a bike or car taxi")}</li>
<li><b>{tr("Языки в чате", "Languages in chat")}</b> — {tr("русский, английский, украинский, индонезийский, турецкий, китайский", "Russian, English, Ukrainian, Indonesian, Turkish, Chinese")}</li></ul></div>
<div data-reveal>{picture("beach" if have("beach") else "temple", lang, "photo")}</div>
</div></section>'''
    write(url('contact', lang), page(lang, 'contact', url('contact', lang), tr('Контакты — BaliLocal', 'Contact BaliLocal: WhatsApp & Telegram'),
          tr('Напишите BaliLocal в WhatsApp или Telegram. Оформление прав в полиции Бадунга (Менгви).', 'Message us to book your Bali licence. Applications are handled at Polres Badung, Jl. Raya Mengwi, Mengwitani.'), body, crumbs=crumbs))

guides_zh_src = lambda grp: next(g["src"] for g in guides_zh.G + guides_tr.G if g["group"] == grp)
BALICOM = ("bali.com: International driving license for Bali", "https://bali.com/bali/travel-guide/transportation-guide/international-driving-license-for-bali/")
TEMPO = ("Tempo: Indonesian Driver's License Can Be Used in 8 Countries Starting June 2025", "https://en.tempo.co/read/1874805/indonesian-drivers-license-can-be-used-in-8-countries-starting-june-2025")
DETIK = ("detikOto: denda tidak punya SIM dan tidak bawa SIM (UU 22/2009)", "https://oto.detik.com/berita/d-6222264/ditilang-bayar-berapa-segini-denda-tak-ada-sim-tak-pakai-helm-dan-jalan-kepelanan")
HUKUM = ("Hukumonline: masa berlaku SIM untuk WNA (Perpol 5/2021)", "https://www.hukumonline.com/klinik/a/masa-berlaku-sim-untuk-wna-lt555ecfcb9891e/")
NRMA = ("NRMA (Australia): licence, IDP and travel insurance for scooter riders overseas", "https://www.mynrma.com.au/open-road/advice-and-how-to/travel-advice/warning-about-overseas-scooter-accidents")
GOVUK_IDP = ("GOV.UK: International Driving Permit types by country (Indonesia: 1968)", "https://www.gov.uk/driving-abroad/international-driving-permit")
GOVUK_ID = ("GOV.UK foreign travel advice, Indonesia: safety and security (driving)", "https://www.gov.uk/foreign-travel-advice/indonesia/safety-and-security")
SMART = ("Smartraveller (Australian Government): Indonesia", "https://www.smartraveller.gov.au/destinations/asia/indonesia")
STATEGOV = ("U.S. Department of State: Indonesia travel advisory (traffic laws)", "https://travel.state.gov/en/international-travel/travel-advisories/indonesia.html")
AAAIDP = ("AAA: International Driving Permit (1949 Convention)", "https://www.aaa.com/international/idp.html")
CGIBALI = ("Consulate General of India, Bali: guidance for Indian tourists", "https://cgibali.gov.in/page/guidance-for-indian-tourists")
HUKUM_EN = ("Hukumonline: can a foreigner have a driving licence in Indonesia (Perpol 5/2021)", "https://hukumonline.com/klinik/a/can-a-foreigner-have-a-driving-license-in-indonesia--lt64d48b4c71666/")
KDMID = ("МИД России, консульский портал: общая информация об Индонезии", "https://www.kdmid.ru/docs/indonesia/information-about-the-country/")
UNTC68 = ("UN Treaty Collection: 1968 Convention on Road Traffic, status and reservations", "https://treaties.un.org/doc/Publication/MTDSG/Volume%20I/Chapter%20XI/XI-B-19.en.xml")
PDD_FEE = ("pddmaster.ru: госпошлина за МВУ с 1 сентября 2025 (271-ФЗ)", "https://pddmaster.ru/novoe/vu-0925.html")
PDD_TERM = ("pddmaster.ru: срок действия МВУ (п. 33 Правил выдачи ВУ)", "https://pddmaster.ru/otvet/srok-mvu-22.html")
PP76 = ("PP 76/2020: tarif PNBP Polri (peraturan.go.id)", "https://www.peraturan.go.id/files/pp76-2020bt.pdf")
ANTARA_RENT = ("Antara Bali (12 Mar 2023): Gubernur Koster larang wisman gunakan motor sewaan", "https://bali.antaranews.com/berita/310509/gubernur-koster-larang-wisman-di-bali-gunakan-motor-sewaan")
COCO_RENT = ("Coconuts Bali: officials to enforce international licence requirement for tourists renting motorbikes", "https://coconuts.co/bali/news/renting-a-motorbike-in-bali-officials-set-to-enforce-international-driving-license-requirement-for-foreign-tourists/")
SBS_RENT = ("SBS (Mar 2025): action against motorbike rental for foreign tourists in Bali", "https://www.sbs.com.au/language/indonesian/en/podcast-episode/action-against-motorbike-rental-for-foreign-tourists-in-bali/ebdsmhy33")
DETIK_AGE = ("detikJateng: jenis SIM dan syarat usia (Perpol 5/2021 Pasal 7)", "https://www.detik.com/jateng/bisnis/d-7929364/12-jenis-sim-di-indonesia-berdasarkan-golongan-pengendara-dan-cara-membuatnya")
CNN_RENEW = ("CNN Indonesia: biaya perpanjangan SIM Desember 2026", "https://cnnindonesia.com/otomotif/20261204135842-579-1434995/biaya-perpanjangan-sim-desember-2026")
DETIK_DEAD = ("detikOto: SIM mati telat sehari harus bikin baru (Perpol 5/2021)", "https://oto.detik.com/berita/d-8554640/sim-mati-telat-sehari-harus-bikin-baru-ini-aturannya")
ANTARA_PUNGLI = ("Antara Bali (14.07.2026): Polresta Denpasar periksa anggota soal dugaan pungli SIM", "https://bali.antaranews.com/berita/409621/polresta-denpasar-periksa-anggota-soal-dugaan-pungli-sim")
ASEAN85 = ("Соглашение АСЕАН 1985 г. о признании национальных водительских удостоверений (текст, NUS CIL)", "https://cil.nus.edu.sg/wp-content/uploads/2019/02/1985-Recognition-of-ASEAN-Domestic-Driving-Licenses-1.pdf")
ASEAN85_ST = ("NUS CIL: статус участников соглашения АСЕАН 1985 г.", "https://cil.nus.edu.sg/databasecil/1985-agreement-on-the-recognition-of-domestic-driving-licenses-issued-by-asean-countries")
DELHI_IDP = ("Transport Department, Govt of NCT of Delhi: International Driving Permit", "https://transport.delhi.gov.in/transport/international-driving-permit")
KEMENKO_2027 = ("Kemenko PMK (16 Sep 2026): 18 hari libur nasional dan 8 cuti bersama tahun 2027", "https://kemenkopmk.go.id/node/6444")
SBS_NYEPI = ("SBS (Mar 2019): Bali's international airport to close 24 hours for Day of Silence", "https://www.sbs.com.au/language/indonesian/en/article/balis-international-airport-to-close-24-hours-for-day-of-silence/lb8spu2kp")
IMI_NGR = ("Kantor Imigrasi Ngurah Rai: layanan WNA (stay permit extension, fee, hours)", "https://ngurahrai.imigrasi.go.id/layanan-wna/")
IMI_PR25 = ("Ditjen Imigrasi press release (28 May 2025): WNA wajib ke kantor imigrasi untuk perpanjangan izin tinggal", "https://imigrasi.go.id/siaran_pers/2025/05/28/tekan-angka-pelanggaran-keimigrasian-wna-wajib-ke-kantor-imigrasi-untuk-perpanjangan-izin-tinggal")
PP45 = ("PP 45/2024 on immigration fees (PNBP)", "https://pemalang.imigrasi.go.id/wp-content/uploads/2026/04/PP-Nomor-45-Tahun-2024.pdf")
LOVEBALI = ("Love Bali: Bali tourist levy", "https://lovebali.baliprov.go.id/")
IMI_RU22 = ("Ditjen Imigrasi (30 Mei 2022): Rusia dan Ukraina masuk daftar subjek VoA khusus wisata", "https://www.imigrasi.go.id/siaran_pers/2022/05/30/siaran-pers-rusia-dan-ukraina-masuk-daftar-12-negara-yang-ditambahkan-ke-dalam-subjek-voa-khusus-wisata")
DETIK_VOA97 = ("detikNews: Daftar 97 negara penerima Visa on Arrival Indonesia", "https://news.detik.com/berita/d-8322745/daftar-97-negara-penerima-visa-on-arrival-indonesia")
IMI_C1 = ("Kantor Imigrasi Jakarta Pusat: C1 visa wisata", "https://jakartapusat.imigrasi.go.id/layanan/warga-negara-asing-wna/visa-republik-indonesia/c1-visa-wisata")
SRC = {"visa": [IMI_RU22, DETIK_VOA97, IMI_C1, PP45, LOVEBALI], "cnlic": guides_zh_src("cnlic"), "trlic": guides_zh_src("trlic"), "check": [PP76, HUKUM, ANTARA_PUNGLI], "ruvisa": [IMI_RU22, DETIK_VOA97, IMI_C1, PP45, LOVEBALI], "ruvisaext": [IMI_NGR, IMI_PR25, PP45, LOVEBALI], "visaext": [IMI_NGR, IMI_PR25, PP45, LOVEBALI], "nyepi": [KEMENKO_2027, SBS_NYEPI], "india": [CGIBALI, DELHI_IDP, UNTC68, HUKUM_EN, DETIK], "rufast": [ANTARA_PUNGLI, ASEAN85, ASEAN85_ST, HUKUM], "renew": [PP76, CNN_RENEW, DETIK_DEAD, HUKUM], "rulearn": [KDMID, DETIK_AGE, DETIK], "learn": [DETIK_AGE, DETIK, HUKUM], "rental": [ANTARA_RENT, COCO_RENT, SBS_RENT, DETIK, NRMA], "howto": [PP76, HUKUM, DETIK], "rulic": [KDMID, UNTC68, HUKUM, BALICOM, PDD_FEE, PDD_TERM, DETIK], "homelic": [HUKUM_EN, GOVUK_IDP, GOVUK_ID, SMART, STATEGOV, AAAIDP, CGIBALI], "tourist": [BALICOM, HUKUM, NRMA], "fines": [DETIK, NRMA, BALICOM], "asean": [TEMPO]}
def block_raw(kind, v):
    if kind == 'h2': return f'<h2>{esc(v)}</h2>'
    if kind == 'p': return f'<p>{esc(v)}</p>'
    if kind == 'pa': return f'<p>{esc(v[0])}<a href="{esc(v[2])}">{esc(v[1])}</a>{esc(v[3])}</p>'
    if kind in ('ul', 'ol'): return f'<{kind}>' + ''.join(f'<li>{esc(x)}</li>' for x in v) + f'</{kind}>'
    if kind == 'table':
        h, *rows = v
        return '<div class="scroll"><table><thead><tr>' + ''.join(f'<th>{esc(x)}</th>' for x in h) + '</tr></thead><tbody>' + ''.join('<tr>' + ''.join(f'<td>{esc(x)}</td>' for x in r) + '</tr>' for r in rows) + '</tbody></table></div>'
    return ''

def block(kind, v):
    return re.sub(r'(?<=\d) (?=\d{3}(?!\d))', '\u00a0', block_raw(kind, v))  # 1 000 000 never breaks across lines

def accordion(blocks):
    out, cur = [], None
    for k, v in blocks:
        if k == 'h2':
            if cur is not None: out.append(cur + '</div></details>')
            cur = f'<details><summary><h2>{esc(v)}</h2></summary><div class="a prose">'
        else: cur += block(k, v)
    if cur is not None: out.append(cur + '</div></details>')
    return ''.join(out)

GUIDE_SVC = {'visa': 'visa', 'ruvisa': 'visa', 'visaext': 'visaext', 'ruvisaext': 'visaext', 'learn': 'lessons', 'rulearn': 'lessons'}  # guide group -> service offered in it (others: licence)
def guide(g):
    lang = g['lang']; ru = lang == 'ru'; t = T[lang]; path = gpath(g)
    mod = max(UPDATED, g.get('published', UPDATED)); LASTMOD[path] = mod
    crumbs = [(t['home'], url('home', lang)), (t['guides'], url('guides', lang)), (g['h1'], path)]
    alt = {x['lang']: gpath(x) for x in GC.G if topic(x) == topic(g)}
    src = g.get('src') or g.get('src_more', []) + SRC.get(g['group'], [])
    others = [x for x in guides_of(lang) if x['slug'] != g['slug']]
    sv = svc_by_id(lang, GUIDE_SVC.get(g['group'], '')); chat = (sv['title'], sv['id']) if sv else None  # a visa guide sells the visa, not a licence
    if sv: cta = f'<div class="side-cta" id="chat"><h2>{esc(sv["title"])}</h2><p>{price_txt(lang, sv)}</p><div class="btns">{chat_buttons(lang, svc=sv["title"], code=sv["id"], sm=True, payload=f"{sv['id']}_{lang}")}</div><p style="margin-top:12px"><a class="link arrow" href="{esc(svc_href(lang, sv))}">{tr("Цены и шаги", "Prices and steps")}</a></p></div>'
    else: cta = f'<div class="side-cta" id="chat"><h2>{tr("Права за один визит в полицию", "Your licence in one police visit")}</h2><p>{"SIM C / SIM A — " + money(lic_price(lang)[0], lang) + " IDR (" + usd(lic_price(lang)[0]) + "), " + tr("оплата после получения.", "pay after you get it.")}</p><div class="btns">{chat_buttons(lang, sm=True)}</div></div>'
    body = f'''
<section class="phead"><div class="wrap">{{{{CRUMBS}}}}<h1 data-enter>{h1_txt(g["h1"])}</h1><p class="lead" data-enter="2">{esc(g["lead"])}</p></div></section>
<section class="sec tight"><div class="wrap split" style="align-items:start">
<article class="prose"><p class="byline">{esc(t["by"])} {t["updated"]} {human_date(mod, lang)}.</p>
{"".join(block(k, v) for k, v in g["body"])}
{('<h2>' + tr("Частые вопросы", "FAQ") + '</h2>' + faq_html(lang, [{"q": q, "a": a} for q, a in g["faq"]])) if g.get("faq") else ""}
{f'<p class="sources">{t["sources"]}: ' + "; ".join(f'<a href="{esc(u)}" rel="nofollow noopener">{esc(n)}</a>' for n, u in src) + '</p>' if src else ""}
{cta}
</article>
<aside data-reveal style="position:sticky;top:110px">{picture("rice" if lang in ("ru", "uk") else "temple", lang, "photo")}
<h3 style="margin:32px 0 8px">{tr("Ещё по теме", "More guides")}</h3><div class="art-list">{"".join(f'<a href="{gpath(o)}"><h3>{esc(o["h1"])}</h3></a>' for o in others)}<a href="{url("prava", lang)}"><h3>{esc(svc_of(lang)["title"])}</h3><span>{tr("Цены и шаги", "Prices and steps")}</span></a></div></aside>
</div></section>'''
    art = {"@context": "https://schema.org", "@type": "Article", "headline": g["title"], "description": g["desc"], "inLanguage": lang, "author": {"@type": "Organization", "name": "BaliLocal", "url": DOMAIN + "/"}, "publisher": {"@id": DOMAIN + "/#org"}, "datePublished": g.get("published", "2026-12-19"), "dateModified": mod, "mainEntityOfPage": DOMAIN + path}
    write(path, page(lang, 'guide', path, g['title'], g['desc'], body, alt=alt, ld=[art] + ([faq_ld([{"q": q, "a": a} for q, a in g["faq"]])] if g.get("faq") else []), crumbs=crumbs, chat=chat))

def guides_index(lang):
    ru = lang == 'ru'; t = T[lang]; path = url('guides', lang)
    crumbs = [(t['home'], url('home', lang)), (t['guides'], path)]
    gs = guides_of(lang)
    body = f'''
<section class="phead"><div class="wrap">{{{{CRUMBS}}}}<h1 data-enter>{tr("Статьи о правах на Бали", "Riding in Bali: guides")}</h1>
<p class="lead" data-enter="2">{tr("Коротко и по делу: что можно туристу, какие штрафы и где действуют индонезийские права.", "What tourists can legally ride, the fines, and where your Indonesian SIM works.")}</p></div></section>
<section class="sec tight"><div class="wrap"><div class="art-list">{"".join(f'<a href="{gpath(g)}" data-reveal><h3>{esc(g["h1"])}</h3><span>{esc(g["lead"])}</span></a>' for g in gs)}</div>
<p class="other-langs" style="margin-top:32px;display:flex;gap:24px;flex-wrap:wrap">{"".join(f'<a class="link arrow" href="{url("guides", l)}" hreflang="{l}" lang="{l}">{GUIDES_IN[l]}</a>' for l in LANGS if l != lang)}</p></div></section>
<section class="sec tight"><div class="wrap"><h2>{NEWS_T[lang]["h1"]}</h2>{news_list_html(lang, [n for n in news_sorted() if lang in n][:3])}<p style="margin-top:16px"><a class="link arrow" href="{url("news", lang)}">{NEWS_T[lang]["all"]}</a></p></div></section>
{cta_html(lang, general=True)}'''
    write(path, page(lang, 'guides', path, tr('Статьи о правах на Бали — BaliLocal', 'Bali Driving Guides for Foreigners | BaliLocal'),
          tr('Полезное о водительских правах на Бали: туристам, штрафы, где действуют индонезийские права.', 'IDP vs local SIM, police fines in Bali and ASEAN recognition, explained by people who do this daily.'), body, crumbs=crumbs))

NEWS_T = {
 'ru': dict(h1='Новости: права и дороги Бали', lead='Рейды, штрафы и правила для иностранцев за рулём на Бали. Только то, что подтверждено источником, со ссылкой.', title='Новости о правах и рейдах на Бали — BaliLocal', desc='Свежие новости для иностранцев на Бали: рейды полиции, штрафы, правила вождения и права. Со ссылками на источники.', guide='По теме', cta='Права за один визит в полицию', pay='оплата после получения.', all='Все новости'),
 'en': dict(h1='Bali road news for foreigners', lead='Police operations, fines and riding rules in Bali, in plain words. Every item links to its source.', title='Bali Traffic & Licence News for Foreigners | BaliLocal', desc='Latest Bali news for foreign riders: police raids, fines, licence and IDP rules. Each story with its source.', guide='Related guide', cta='Your licence in one police visit', pay='pay after you get it.', all='All news'),
 'uk': dict(h1='Новини: права і дороги Балі', lead='Рейди, штрафи і правила для іноземців за кермом на Балі. Тільки підтверджене, з посиланням на джерело.', title='Новини про права і рейди на Балі — BaliLocal', desc='Свіжі новини для іноземців на Балі: рейди поліції, штрафи, правила та права. З посиланнями на джерела.', guide='На тему', cta='Права за один візит до поліції', pay='оплата після отримання.', all='Усі новини'),
 'tr': dict(h1='Bali’de yol ve trafik haberleri', lead='Polis kontrolleri, cezalar ve sürüş kuralları. Yalnızca kaynağı belli haberler, bağlantısıyla birlikte.', title='Bali Trafik ve Ehliyet Haberleri (Türkçe) | BaliLocal', desc='Bali’de araç kullanan Türkler için güncel haberler: polis kontrolleri, trafik cezaları ve ehliyet kuralları. Her haberde kaynağı var.', guide='İlgili rehber', cta='Emniyete tek ziyaret, ehliyet cebinizde', pay='ödeme ehliyeti alınca.', all='Tüm haberler'),
 'zh': dict(h1='巴厘岛交通资讯', lead='查车行动、罚款和骑行规定，只写有来源的消息，每条都附原文链接。', title='巴厘岛交通与驾照资讯（中文） | BaliLocal', desc='给在巴厘岛骑车、开车的中国游客：最近的警方查车、罚款和驾照规定，附消息来源。', guide='相关指南', cta='跑一趟警局，把驾照办好', pay='拿到驾照后付款。', all='全部资讯'),
 'id': dict(h1='Berita lalu lintas Bali untuk WNA', lead='Razia, tilang dan aturan berkendara bagi WNA di Bali. Setiap berita disertai sumbernya.', title='Berita Razia & SIM WNA di Bali | BaliLocal', desc='Berita terbaru untuk WNA di Bali: razia polisi, tilang, aturan SIM. Lengkap dengan sumber.', guide='Artikel terkait', cta='SIM dalam satu kunjungan', pay='dibayar setelah SIM terbit.', all='Semua berita'),
}
def news_sorted(): return sorted(NC.N, key=lambda n: n['date'], reverse=True)
def news_list_html(lang, items):
    return '<div class="art-list">' + ''.join(f'<a href="{npath(n, lang)}" data-reveal><h3>{esc(n[lang]["h1"])}</h3><span>{hdate(n["date"], lang)} · {esc(n[lang]["lead"])}</span></a>' for n in items) + '</div>'

def news_item(n, lang):
    t = T[lang]; x = n[lang]; nt = NEWS_T[lang]; path = npath(n, lang)
    crumbs = [(t['home'], url('home', lang)), (NEWS_L[lang], url('news', lang)), (x['h1'], path)]
    alt = {l: npath(n, l) for l in LANGS if l in n}
    rel = [g for g in guides_of(lang) if g['group'] == n.get('guide')]
    others = [o for o in news_sorted() if o['slug'] != n['slug'] and lang in o][:4]
    src = '; '.join(f'<a href="{esc(u)}" rel="nofollow noopener">{esc(nm)}</a>' for nm, u in n['sources'])
    body = f"""
<section class="phead"><div class="wrap">{{{{CRUMBS}}}}<h1 data-enter>{h1_txt(x["h1"])}</h1><p class="lead" data-enter="2">{esc(x["lead"])}</p></div></section>
<section class="sec tight"><div class="wrap split" style="align-items:start">
<article class="prose"><p class="byline"><time datetime="{n["date"]}">{hdate(n["date"], lang)}</time> · BaliLocal</p>
{"".join(block(k, v) for k, v in x["body"])}
<p class="sources">{t["sources"]}: {src}</p>
<div class="side-cta"><h2>{nt["cta"]}</h2><p>SIM C / SIM A — {money(lic_price(lang)[0], lang)} IDR ({usd(lic_price(lang)[0])}), {nt["pay"]}</p><div class="btns">{chat_buttons(lang, sm=True, payload="news_" + lang)}</div><p style="margin-top:12px"><a class="link arrow" href="{url("prava", lang)}">{esc(svc_of(lang)["title"])}</a></p></div>
</article>
<aside data-reveal style="position:sticky;top:110px">
{f'<h3 style="margin:0 0 8px">{nt["guide"]}</h3><div class="art-list">' + "".join(f'<a href="{gpath(g)}"><h3>{esc(g["h1"])}</h3></a>' for g in rel) + '</div>' if rel else ''}
<h3 style="margin:32px 0 8px">{NEWS_L[lang]}</h3><div class="art-list">{"".join(f'<a href="{npath(o, lang)}"><h3>{esc(o[lang]["h1"])}</h3><span>{hdate(o["date"], lang)}</span></a>' for o in others)}<a href="{url("news", lang)}"><span class="link arrow" style="color:var(--ink)">{nt["all"]}</span></a></div></aside>
</div></section>"""
    ld = {"@context": "https://schema.org", "@type": "NewsArticle", "headline": x["title"][:110], "description": x["desc"], "inLanguage": lang, "datePublished": n["date"], "dateModified": n.get("updated", n["date"]),
          "author": {"@type": "Organization", "name": "BaliLocal", "url": DOMAIN + "/"}, "publisher": {"@id": DOMAIN + "/#org"}, "mainEntityOfPage": DOMAIN + path, "image": DOMAIN + "/assets/photos/traffic-1200.jpg", "isBasedOn": [u for _, u in n["sources"]]}
    write(path, page(lang, 'news', path, x['title'], x['desc'], body, alt=alt, ld=[ld], crumbs=crumbs))

def news_index(lang):
    t = T[lang]; nt = NEWS_T[lang]; path = url('news', lang)
    crumbs = [(t['home'], url('home', lang)), (NEWS_L[lang], path)]
    items = [n for n in news_sorted() if lang in n]
    body = f"""
<section class="phead"><div class="wrap">{{{{CRUMBS}}}}<h1 data-enter>{nt["h1"]}</h1><p class="lead" data-enter="2">{nt["lead"]}</p></div></section>
<section class="sec tight"><div class="wrap">{news_list_html(lang, items)}
<p class="other-langs" style="margin-top:32px;display:flex;gap:24px;flex-wrap:wrap"><a class="link arrow" href="{url("guides", lang)}">{t["all_guides"]}</a><a class="link arrow" href="{url("prava", lang)}">{esc(svc_of(lang)["title"])}</a></p></div></section>
{cta_html(lang)}"""
    write(path, page(lang, 'news', path, nt['title'], nt['desc'], body, crumbs=crumbs))

def privacy(lang):
    t = T[lang]; h1, lead, body_blocks = PRIVACY[lang]
    crumbs = [(t['home'], url('home', lang)), (h1, url('privacy', lang))]
    body = f'''
<section class="phead"><div class="wrap">{{{{CRUMBS}}}}<h1 data-enter>{esc(h1)}</h1><p class="lead" data-enter="2">{esc(lead)}</p></div></section>
<section class="sec tight"><div class="wrap"><article class="prose"><p class="byline">{t["updated"]} {UPDATED_H[lang]}.</p>{"".join(block(k, v) for k, v in body_blocks)}</article></div></section>'''
    write(url('privacy', lang), page(lang, 'privacy', url('privacy', lang), f'{h1} — BaliLocal', lead, body, crumbs=crumbs))

def redirect(old, new):
    f = old.lstrip('/'); f = f + 'index.html' if f.endswith('/') else f
    os.makedirs(os.path.dirname(f) or '.', exist_ok=True)
    open(f, 'w').write(f'<!DOCTYPE html><html><head><meta charset="utf-8"><title>BaliLocal</title><meta name="robots" content="noindex"><link rel="canonical" href="{DOMAIN}{new}"><meta http-equiv="refresh" content="0; url={new}"><script>location.replace("{new}"+location.hash)</script></head><body><a href="{new}">{DOMAIN}{new}</a></body></html>')

# One 404.html serves every address, so it carries all languages: English in the page, the others in <template>, picked in the browser.
NF = {  # title, lead, home button, services button, document title
    'en': ('Oops!', 'This page doesn’t exist. Looks like a wrong turn.', 'Home page', 'Our services', 'Page not found'),
    'ru': ('Упс!', 'Такой страницы нет. Похоже, свернули не туда.', 'На главную', 'Услуги', 'Страница не найдена'),
    'uk': ('Ой!', 'Такої сторінки немає. Мабуть, не той поворот.', 'На головну', 'Послуги', 'Сторінку не знайдено'),
    'id': ('Ups!', 'Halaman ini tidak ada. Sepertinya salah belok.', 'Ke beranda', 'Layanan', 'Halaman tidak ditemukan'),
    'tr': ('Hay aksi!', 'Böyle bir sayfa yok. Galiba yanlış yola saptık.', 'Ana sayfa', 'Hizmetler', 'Sayfa bulunamadı'),
    'zh': ('哎呀！', '这个页面不存在，好像走错路了。', '返回首页', '查看服务', '页面不存在')}
NF_SIGN = ('<svg class="nf-sign" viewBox="0 0 340 380" aria-hidden="true"><ellipse cx="170" cy="368" rx="78" ry="8" fill="#000" opacity=".35"/><rect x="163" y="14" width="14" height="354" rx="5" fill="#c9d1d9"/>'
    '<path d="M62 40h206l34 32-34 32H62z" fill="#fff"/><path d="M278 124H72l-34 32 34 32h206z" fill="#fff"/><g class="nf-loose"><path d="M62 212h206l34 36-34 36H62z" fill="#c3121f"/><circle cx="76" cy="248" r="4" fill="#fff"/></g>'
    '<g font-family="Onest,Arial,sans-serif" font-size="28" font-weight="600" text-anchor="middle" fill="#0c131b"><text x="172" y="82">Canggu</text><text x="168" y="166">Ubud</text></g><text class="nf-loose" x="174" y="262" font-family="Unbounded,Onest,Arial,sans-serif" font-size="38" font-weight="600" text-anchor="middle" fill="#fff">404</text></svg>')
def notfound():
    global CUR
    cut = lambda h: h[h.index('<header class="hdr">'):h.index('<script src="/assets/site.js')].replace('href="/404.html" hreflang="en"', 'href="/" hreflang="en"')
    parts = {}
    for lang in LANGS:
        CUR = lang; h1, lead, home_, serv, title = NF[lang]
        body = (f'<section class="phead nf"><div class="wrap"><div><h1>{h1}</h1><p class="lead">{lead}</p><div class="btns"><a class="btn red" href="{url("home", lang)}">{home_}</a><a class="btn ghost" href="{url("services", lang)}">{serv}</a></div>'
                f'<div class="btns" id="chat">{chat_buttons(lang, svc="*", code="404")}</div></div>{NF_SIGN}</div></section>')
        parts[lang] = fill_prices(page(lang, '404', '/404.html', f'{title} | BaliLocal', title, body, alt={'en': '/404.html'}), lang)
    CUR = 'en'; h = parts['en']; a = h.index('<header class="hdr">'); b = h.index('<script src="/assets/site.js')
    tpl = ''.join(f'<template data-l="{l}" data-t="{NF[l][4]} | BaliLocal">{cut(parts[l])}</template>' for l in LANGS if l != 'en')
    pick = """<script>(function(){var d=document,L=["ru","uk","id","tr","zh"],l=(location.pathname.match(/^\\/(ru|uk|id|tr|zh)(\\/|$)/)||[])[1],s=d.currentScript;
try{l=l||localStorage.getItem("lang")}catch(e){}
if(!l)l=(navigator.languages||[navigator.language||""]).map(function(x){return x.slice(0,2).toLowerCase()}).filter(function(x){return x=="en"||L.indexOf(x)>=0})[0];
var t=l&&l!="en"&&d.querySelector('template[data-l="'+l+'"]');if(!t)return;
d.querySelectorAll(".hdr,#main,.ftr,.mbar").forEach(function(e){e.remove()});d.body.insertBefore(t.content,s);d.documentElement.lang=l;d.title=t.dataset.t})()</script>"""
    open('404.html', 'w').write(h[:a] + cut(h) + tpl + pick + h[b:])

VERSION = '20270101v4'
SITEMAP = []
if __name__ == '__main__':
    for lang in LANGS:
        CUR = lang
        home(lang); prava(lang); lessons(lang); visa(lang); visa(lang, 'visaext'); visas(lang); penida(lang); services(lang); about(lang); faq(lang); contact(lang); guides_index(lang); news_index(lang); privacy(lang)
        for n in NC.N:
            if lang in n: news_item(n, lang)
    for g in GC.G:
        CUR = g['lang']; guide(g)
    for l in USDT: CUR = l; usdt(l)
    CUR = 'en'; notfound()
    old_guides = {f"/guides/{g['slug']}.html": gpath(g) for g in GC.G if g['lang'] not in ('tr', 'zh') and '-more-' not in g['slug']}  # these languages never had old addresses
    for old, new in list({o: url(k, l) for o, (k, l) in OLD.items()}.items()) + list(old_guides.items()):
        redirect(old, new)
    open('llms.txt', 'w').write(fill_prices(re.sub('§U_(\\w+)§', lambda m: usdt_nums('en')[m[1]], open('_build/llms.template.txt').read()).replace('§T1§', money(lic_price('tr')[0], 'en')).replace('§T2§', money(lic_price('tr')[1] or 2 * lic_price('tr')[0], 'en')), 'en'))
    open('sitemap.xml', 'w').write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
        ''.join(f'  <url><loc>{DOMAIN}{p}</loc><lastmod>{LASTMOD.get(p, UPDATED)}</lastmod></url>\n' for p in SITEMAP) + '</urlset>\n')
    print('built', len(SITEMAP), 'pages')
