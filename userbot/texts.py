"""Client-facing texts in 4 languages. Same facts as the site and the Cloudflare bot (bot/worker.js)."""
import re

PRICE = {"c": 1_500_000, "a": 1_500_000, "ac": 3_000_000}
PLAN = {"c": "SIM C", "a": "SIM A", "ac": "SIM A + C"}


def money(n, lang):
    s = f"{n:,}"
    return s.replace(",", " ") if lang in ("ru", "uk") else (s.replace(",", ".") if lang == "id" else s)


T = {
    "ru": {
        "hi": "Здравствуйте! Оформляем индонезийские права на Бали за одно утро в полиции. Оплата только после того, как права у вас в руках.",
        "visa_q": "Какая у вас виза?",
        "visa": [("tourist", "Туристическая"), ("kitas", "KITAS"), ("kitap", "KITAP"), ("other", "Другая"), ("unknown", "Не знаю")],
        "visa_other": "Не страшно, права оформляем с любой визой.",
        "plan_q": "Какие права нужны?",
        "plans": [("c", "SIM C, байк"), ("a", "SIM A, машина"), ("ac", "Обе сразу")],
        "price": lambda p: f"{PLAN[p]}: {money(PRICE[p], 'ru')} рупий. В цену входят госпошлина, медосмотр, психотест, сопровождение и перевод.",
        "photos": "Пришлите, пожалуйста, фото паспорта (страница с фото) и фото визы. Больше ничего не нужно.",
        "photo1": "Есть. Теперь второе фото: виза (или паспорт, если ещё не прислали).",
        "photo2": "Спасибо, оба фото получили.",
        "photo_wait": "Жду фото паспорта и визы, можно двумя сообщениями.",
        "day_q": "Когда удобно поехать в полицию? Принимают по будням утром, лучше к открытию.",
        "taxi_q": "Вызвать вам такси до полиции?",
        "taxis": [("no", "Доеду сам"), ("moto", "Такси-мопед"), ("car", "Такси-машина")],
        "address": "Напишите, откуда вас забрать: адрес или ссылку на Google Maps.",
        "done": lambda p, d: f"Записали: {PLAN[p]}, {d}.\n\nВ течение дня подтвердим время. Платите только после получения прав: рупии, перевод на карту или USDT. С собой взять паспорт.",
        "human": "Уточню и отвечу здесь же чуть позже.",
        "confirmed": lambda d: f"Запись подтверждена{': ' + d if d else ''}. Накануне напомним, что взять с собой.",
        "remind": lambda d: f"Напоминаем: завтра, {d}, едем в полицию Денпасара (Polresta Denpasar, Jl. Gunung Sanghyang). Возьмите паспорт. Оплата после получения прав.",
        "review": lambda url, code: f"Права у вас, поздравляем!\n\nПомогите нам, пожалуйста: пара слов о нас в Google очень поможет{': ' + url if url else '.'}\nИ если не против, пришлите фото с правами, покажем его на сайте.\n\nВаш код для друга: {code}. Друг получит скидку 100 000 рупий.",
        "code_ok": "Код друга принят: скидка 100 000 рупий будет учтена.",
        "pick": "Ответьте цифрой или словом из списка.",
        "wd": ["пн", "вт", "ср", "чт", "пт", "сб", "вс"],
        "mo": ["янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"],
        "faq": [
            (r"цен|стоит|стоим|сколько.*(руп|денег|долл)|прайс", "SIM C или SIM A: 1 500 000 рупий, обе сразу: 3 000 000. Платите только после получения прав."),
            (r"оплат|предоплат|аванс|депозит|usdt", "Оплата только после того, как права у вас в руках. Никакой предоплаты. Рупии, перевод на карту или USDT."),
            (r"сколько.*(действ|лет)|срок действ", "Права действуют 5 лет."),
            (r"таиланд|вьетнам|ази[ия]|асеан|других стран|за границ", "Индонезийские права признают девять стран АСЕАН, включая Таиланд и Вьетнам. В Японии, Китае, Корее и Европе они не действуют."),
            (r"экзамен|тест|сдава", "Посмотрим ваши документы и заранее скажем, что будет в полиции. Медосмотр и психотест уже в цене."),
            (r"сколько.*(времен|по времени)|долго|как быстро", "В полиции около полутора часов. Права обычно выдают в тот же день."),
            (r"виз[аы]|туристическ", "Права оформляем с любой визой, в том числе туристической."),
        ],
    },
    "uk": {
        "hi": "Вітаю! Оформлюємо індонезійські права на Балі за один ранок у поліції. Оплата лише після того, як права у вас в руках.",
        "visa_q": "Яка у вас віза?",
        "visa": [("tourist", "Туристична"), ("kitas", "KITAS"), ("kitap", "KITAP"), ("other", "Інша"), ("unknown", "Не знаю")],
        "visa_other": "Не страшно, права оформлюємо з будь-якою візою.",
        "plan_q": "Які права потрібні?",
        "plans": [("c", "SIM C, байк"), ("a", "SIM A, авто"), ("ac", "Обидві одразу")],
        "price": lambda p: f"{PLAN[p]}: {money(PRICE[p], 'uk')} рупій. У ціну входять держмито, медогляд, психотест, супровід і переклад.",
        "photos": "Надішліть, будь ласка, фото паспорта (сторінка з фото) і фото візи. Більше нічого не потрібно.",
        "photo1": "Є. Тепер друге фото: віза (або паспорт, якщо ще не надіслали).",
        "photo2": "Дякую, обидва фото отримали.",
        "photo_wait": "Чекаю фото паспорта і візи, можна двома повідомленнями.",
        "day_q": "Коли зручно поїхати в поліцію? Приймають у будні вранці, краще до відкриття.",
        "taxi_q": "Викликати вам таксі до поліції?",
        "taxis": [("no", "Доїду сам"), ("moto", "Таксі-мопед"), ("car", "Таксі-авто")],
        "address": "Напишіть, звідки вас забрати: адресу або посилання на Google Maps.",
        "done": lambda p, d: f"Записали: {PLAN[p]}, {d}.\n\nПротягом дня підтвердимо час. Платите лише після отримання прав: рупії, переказ на картку або USDT. З собою взяти паспорт.",
        "human": "Уточню і відповім тут же трохи пізніше.",
        "confirmed": lambda d: f"Запис підтверджено{': ' + d if d else ''}. Напередодні нагадаємо, що взяти з собою.",
        "remind": lambda d: f"Нагадуємо: завтра, {d}, їдемо в поліцію Денпасара (Polresta Denpasar, Jl. Gunung Sanghyang). Візьміть паспорт. Оплата після отримання прав.",
        "review": lambda url, code: f"Права у вас, вітаємо!\n\nДопоможіть нам, будь ласка: кілька слів про нас у Google дуже допоможуть{': ' + url if url else '.'}\nІ якщо не проти, надішліть фото з правами, покажемо його на сайті.\n\nВаш код для друга: {code}. Друг отримає знижку 100 000 рупій.",
        "code_ok": "Код друга прийнято: знижку 100 000 рупій врахуємо.",
        "pick": "Відповідайте цифрою або словом зі списку.",
        "wd": ["пн", "вт", "ср", "чт", "пт", "сб", "нд"],
        "mo": ["січ", "лют", "бер", "кві", "тра", "чер", "лип", "сер", "вер", "жов", "лис", "гру"],
        "faq": [
            (r"ціна|ціни|скільки.*(кошту|руп|грош)|вартість", "SIM C або SIM A: 1 500 000 рупій, обидві одразу: 3 000 000. Платите лише після отримання прав."),
            (r"оплат|передоплат|аванс|депозит|usdt", "Оплата лише після того, як права у вас в руках. Жодної передоплати. Рупії, переказ на картку або USDT."),
            (r"скільки.*(діють|років)|термін", "Права діють 5 років."),
            (r"таїланд|в'?єтнам|азі[їя]|асеан|інших країн|за кордон", "Індонезійські права визнають дев'ять країн АСЕАН, зокрема Таїланд і В'єтнам. У Японії, Китаї, Кореї та Європі вони не діють."),
            (r"іспит|екзамен|тест", "Подивимось ваші документи і заздалегідь скажемо, що буде в поліції. Медогляд і психотест уже в ціні."),
            (r"скільки.*час|довго|як швидко", "У поліції близько півтори години. Права зазвичай видають того ж дня."),
            (r"віз[аи]|туристичн", "Права оформлюємо з будь-якою візою, зокрема туристичною."),
        ],
    },
    "en": {
        "hi": "Hi! We get you an Indonesian driving licence in Bali in one morning at the police. You pay only once the licence is in your hands.",
        "visa_q": "What visa do you have?",
        "visa": [("tourist", "Tourist"), ("kitas", "KITAS"), ("kitap", "KITAP"), ("other", "Other"), ("unknown", "Not sure")],
        "visa_other": "No problem, we do licences with any visa.",
        "plan_q": "Which licence do you need?",
        "plans": [("c", "SIM C, scooter"), ("a", "SIM A, car"), ("ac", "Both")],
        "price": lambda p: f"{PLAN[p]}: IDR {money(PRICE[p], 'en')}. Includes government fee, medical check, psych test, escort and translation.",
        "photos": "Please send a photo of your passport (photo page) and your visa. Nothing else needed.",
        "photo1": "Got it. Now the second photo: your visa (or passport if not sent yet).",
        "photo2": "Thanks, we have both photos.",
        "photo_wait": "Waiting for photos of your passport and visa, two messages are fine.",
        "day_q": "When would you like to go to the police? They take applicants on weekday mornings, best at opening time.",
        "taxi_q": "Shall we call you a taxi to the police?",
        "taxis": [("no", "I'll get there"), ("moto", "Bike taxi"), ("car", "Car taxi")],
        "address": "Where should we pick you up? An address or a Google Maps link.",
        "done": lambda p, d: f"Booked: {PLAN[p]}, {d}.\n\nWe'll confirm the time today. You pay only after you get the licence: rupiah, bank transfer or USDT. Bring your passport.",
        "human": "Let me check and I'll reply here a bit later.",
        "confirmed": lambda d: f"Booking confirmed{': ' + d if d else ''}. We'll remind you the day before.",
        "remind": lambda d: f"Reminder: tomorrow, {d}, we go to the Denpasar police (Polresta Denpasar, Jl. Gunung Sanghyang). Bring your passport. You pay after you get the licence.",
        "review": lambda url, code: f"Congratulations on your licence!\n\nCould you help us with a few words on Google{': ' + url if url else '?'}\nAnd if you don't mind, send a photo with your licence for our website.\n\nYour code for a friend: {code}. They get IDR 100,000 off.",
        "code_ok": "Friend code accepted: IDR 100,000 off.",
        "pick": "Reply with a number or a word from the list.",
        "wd": ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
        "mo": ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
        "faq": [
            (r"price|cost|how much|fee", "SIM C or SIM A: IDR 1,500,000. Both: IDR 3,000,000. You pay only after you get the licence."),
            (r"pay|deposit|upfront|usdt", "You pay only once the licence is in your hands. No deposit. Rupiah, bank transfer or USDT."),
            (r"valid|how long.*(licen|last)|expire", "The licence is valid for 5 years."),
            (r"thailand|vietnam|asean|abroad|other countr", "The Indonesian licence is recognised in nine ASEAN countries, including Thailand and Vietnam. Not in Japan, China, Korea or Europe."),
            (r"exam|test", "We'll look at your documents and tell you in advance what happens at the police. Medical and psych tests are included."),
            (r"how long|how fast|time", "About 1.5 hours at the police. The licence is usually issued the same day."),
            (r"\bvisa\b|tourist", "We do licences with any visa, including a tourist visa."),
        ],
    },
    "id": {
        "hi": "Halo! Kami urus SIM Indonesia untuk WNA di Bali, cukup satu pagi di kantor polisi. Bayar setelah SIM ada di tangan Anda.",
        "visa_q": "Visa apa yang Anda punya?",
        "visa": [("tourist", "Turis"), ("kitas", "KITAS"), ("kitap", "KITAP"), ("other", "Lainnya"), ("unknown", "Tidak tahu")],
        "visa_other": "Tidak masalah, SIM bisa dibuat dengan visa apa pun.",
        "plan_q": "SIM apa yang dibutuhkan?",
        "plans": [("c", "SIM C, motor"), ("a", "SIM A, mobil"), ("ac", "Keduanya")],
        "price": lambda p: f"{PLAN[p]}: Rp {money(PRICE[p], 'id')}. Sudah termasuk biaya resmi, tes kesehatan, tes psikologi, pendampingan dan penerjemah.",
        "photos": "Silakan kirim foto paspor (halaman foto) dan foto visa. Tidak perlu yang lain.",
        "photo1": "Sudah diterima. Sekarang foto kedua: visa (atau paspor kalau belum).",
        "photo2": "Terima kasih, kedua foto sudah kami terima.",
        "photo_wait": "Kami tunggu foto paspor dan visa, boleh dalam dua pesan.",
        "day_q": "Kapan Anda bisa ke kantor polisi? Pelayanan hari kerja pagi, sebaiknya saat buka.",
        "taxi_q": "Perlu kami pesankan taksi ke kantor polisi?",
        "taxis": [("no", "Datang sendiri"), ("moto", "Ojek motor"), ("car", "Taksi mobil")],
        "address": "Jemput di mana? Tulis alamat atau link Google Maps.",
        "done": lambda p, d: f"Tercatat: {PLAN[p]}, {d}.\n\nJamnya kami konfirmasi hari ini. Bayar setelah SIM jadi: rupiah, transfer bank atau USDT. Bawa paspor.",
        "human": "Saya cek dulu dan balas di sini sebentar lagi.",
        "confirmed": lambda d: f"Jadwal dikonfirmasi{': ' + d if d else ''}. Sehari sebelumnya kami ingatkan apa yang perlu dibawa.",
        "remind": lambda d: f"Pengingat: besok, {d}, kita ke Polresta Denpasar (Jl. Gunung Sanghyang). Bawa paspor. Bayar setelah SIM jadi.",
        "review": lambda url, code: f"Selamat, SIM sudah di tangan!\n\nBoleh minta tolong ulasan singkat di Google{': ' + url if url else '?'}\nKalau berkenan, kirim foto dengan SIM untuk website kami.\n\nKode untuk teman: {code}. Teman Anda dapat potongan Rp 100.000.",
        "code_ok": "Kode teman diterima: potongan Rp 100.000.",
        "pick": "Balas dengan angka atau kata dari daftar.",
        "wd": ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"],
        "mo": ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"],
        "faq": [
            (r"harga|biaya|berapa", "SIM C atau SIM A: Rp 1.500.000. Keduanya: Rp 3.000.000. Bayar setelah SIM jadi."),
            (r"bayar|dp\b|uang muka|usdt", "Bayar hanya setelah SIM ada di tangan Anda. Tanpa DP. Rupiah, transfer bank atau USDT."),
            (r"berlaku|masa", "SIM berlaku 5 tahun."),
            (r"thailand|vietnam|asean|luar negeri", "SIM Indonesia diakui di sembilan negara ASEAN, termasuk Thailand dan Vietnam."),
            (r"ujian|tes", "Kami cek dokumen Anda dan jelaskan dulu prosesnya di kantor polisi. Tes kesehatan dan psikologi sudah termasuk."),
            (r"berapa lama|lama", "Sekitar 1,5 jam di kantor polisi. SIM biasanya jadi di hari yang sama."),
        ],
    },
}

for _L in T.values():
    _L["faq"] = [(re.compile(p, re.I), a) for p, a in _L["faq"]]

ID_WORDS = re.compile(r"\b(saya|mau|bisa|berapa|halo|selamat|terima kasih|apa|bikin|buat|gimana|bagaimana|kak|pak|bu)\b", re.I)


def detect_lang(text):
    t = text or ""
    if re.search(r"[іїєґ]", t, re.I):
        return "uk"
    if re.search(r"[а-яё]", t, re.I):
        return "ru"
    if ID_WORDS.search(t):
        return "id"
    return "en"
