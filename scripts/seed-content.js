'use strict';
// Начальный полезный контент: статья о покупке виллы иностранцем и частые вопросы.
// Запуск: npm run seed-content (повторный запуск ничего не дублирует).
const { db } = require('../lib/db');

const SOURCES = [
  'Emerhub: Buying Property in Bali as a Foreigner | https://emerhub.com/bali/buying-property-in-bali-as-foreigner/',
  'Cekindo (InCorp): Property in Bali | https://www.cekindo.com/property-in-bali-2.html',
  'Indonesia Expat: минимальная цена жилья для иностранцев | https://indonesiaexpat.id/?p=72045',
  'Hukumonline: Foreigners May Purchase Residential Houses with the Following Minimum Prices | https://m.hukumonline.com/klinik/a/foreigners-may-purchase-residential-houses-with-the-following-minimum-prices-lt63eb7faade8c6/',
  'Expat Focus: Buying Property in Indonesia | https://www.expatfocus.com/indonesia/guide/indonesia-buying-property',
  'Bali Home Immo: Legal Requirements for Buying Property in Bali | https://bali-home-immo.com/blog/bali-property-advice/what-are-the-legal-requirements-for-buying-property-in-bali',
].join('\n');

const ARTICLE = {
  slug: 'kak-inostrantsu-kupit-villu-na-bali',
  status: 'published',
  author: 'Редакция BaliLocal',
  title_ru: 'Может ли иностранец купить виллу на Бали: лизхолд, Hak Pakai и PT PMA',
  title_en: 'Can a foreigner buy a villa in Bali: leasehold, Hak Pakai and PT PMA',
  excerpt_ru: 'Иностранец не может оформить виллу в полную собственность на своё имя. Разбираем три законных способа и что проверить до сделки.',
  excerpt_en: 'A foreigner cannot hold full freehold title in their own name. Here are the three legal routes and what to check before a deal.',
  body_ru: `Короткий ответ: в полную собственность на своё имя - нет. Право собственности на землю (Hak Milik) по Основному аграрному закону Индонезии (Закон 5/1960, статья 21) есть только у граждан Индонезии. Но законные способы владеть и пользоваться виллой у иностранцев есть.

## Способ 1. Лизхолд (Hak Sewa)
Это долгосрочная аренда земли или виллы на срок, указанный в нотариальном договоре. Самый распространённый вариант для тех, кто покупает виллу для жизни или отдыха.

Важно: право субаренды в договоре не означает автоматически право принимать туристов. Посуточная сдача требует отдельных разрешений.

## Способ 2. Hak Pakai (право пользования)
Это право, которое иностранец с иммиграционными документами (например, ВНЖ) может зарегистрировать на своё имя. Для жилого дома срок - 30 лет, затем продление на 20 лет и обновление ещё на 30 лет, всего до 80 лет.

Для иностранцев установлена минимальная цена жилья. Для дома на Бали это 5 млрд рупий (решение министра аграрных дел и пространственного планирования № 1241/SK-HK.02/IX/2022). Пороги могут меняться - уточняйте актуальные значения в земельном ведомстве (ATR/BPN) или у нотариуса.

## Способ 3. Компания PT PMA
Иностранец открывает в Индонезии компанию с иностранным капиталом (PT PMA). Компания может держать право застройки (HGB) или право пользования. Этот путь выбирают, когда вилла нужна для бизнеса, например для сдачи в аренду.

## Расходы, о которых стоит знать
- Налог на приобретение прав на землю и здания (BPHTB) - 5% от облагаемой стоимости.
- Услуги нотариуса при оформлении лизхолда - обычно около 1% от суммы сделки.

## Что проверить до сделки
- Кто владелец земли и какой у неё сертификат.
- Зонирование участка: можно ли там жилое или туристическое использование.
- Разрешения на строительство (PBG) и на эксплуатацию здания (SLF).
- Договор и регистрацию через нотариуса (PPAT).

Эта статья - общий обзор, а не юридическая консультация. Правила меняются, поэтому перед сделкой обратитесь к нотариусу или юристу в Индонезии.`,
  body_en: `Short answer: not as full freehold in your own name. Freehold land title (Hak Milik) is reserved for Indonesian citizens under the Basic Agrarian Law (Law 5/1960, Article 21). Foreigners do, however, have legal ways to hold and use a villa.

## Route 1. Leasehold (Hak Sewa)
A long-term lease of land or a villa for the term set in a notarised agreement. The most common choice for people buying a villa to live in or holiday in.

Note: a right to sublet in the lease does not automatically allow tourist accommodation. Short-term rentals need separate permits.

## Route 2. Hak Pakai (right to use)
A right a foreigner with immigration documents (for example a stay permit) can register in their own name. For a house the term is 30 years, extendable by 20 and renewable for another 30, up to 80 years in total.

Foreign buyers must meet a minimum price. For a house in Bali it is IDR 5 billion (Ministerial Decree No. 1241/SK-HK.02/IX/2022). Thresholds can change, so check current figures with the land agency (ATR/BPN) or a notary.

## Route 3. A PT PMA company
A foreigner sets up a foreign-owned Indonesian company (PT PMA), which can hold a right to build (HGB) or a right to use. This route is chosen when the villa is a business, for example for rental.

## Costs to know about
- Land and building acquisition tax (BPHTB): 5% of the taxable value.
- Notary fees for a leasehold: usually around 1% of the deal value.

## What to check before a deal
- Who owns the land and what certificate it has.
- Zoning: whether residential or tourist use is allowed.
- Building permit (PBG) and certificate of occupancy (SLF).
- The agreement and registration through a notary (PPAT).

This article is a general overview, not legal advice. Rules change, so consult a notary or lawyer in Indonesia before a deal.`,
  sources: SOURCES,
};

const ARTICLE_TR = {
  title_uk: 'Чи може іноземець купити віллу на Балі: лізхолд, Hak Pakai і PT PMA',
  title_id: 'Bisakah orang asing membeli vila di Bali: leasehold, Hak Pakai dan PT PMA',
  excerpt_uk: 'Іноземець не може оформити віллу в повну власність на своє ім’я. Розбираємо три законні способи і що перевірити до угоди.',
  excerpt_id: 'Orang asing tidak bisa memiliki hak milik penuh atas namanya sendiri. Berikut tiga jalur legal dan hal yang perlu diperiksa sebelum transaksi.',
  body_uk: `Коротка відповідь: у повну власність на своє ім’я - ні. Право власності на землю (Hak Milik) за Основним аграрним законом Індонезії (Закон 5/1960, стаття 21) мають лише громадяни Індонезії. Але законні способи володіти віллою та користуватися нею в іноземців є.

## Спосіб 1. Лізхолд (Hak Sewa)
Це довгострокова оренда землі або вілли на строк, зазначений у нотаріальному договорі. Найпоширеніший варіант для тих, хто купує віллу для життя або відпочинку.

Важливо: право суборенди в договорі не означає автоматично права приймати туристів. Подобова здача потребує окремих дозволів.

## Спосіб 2. Hak Pakai (право користування)
Це право, яке іноземець з імміграційними документами (наприклад, дозволом на проживання) може зареєструвати на своє ім’я. Для житлового будинку строк - 30 років, потім продовження на 20 років і оновлення ще на 30 років, загалом до 80 років.

Для іноземців встановлено мінімальну ціну житла. Для будинку на Балі це 5 млрд рупій (рішення міністра аграрних справ і просторового планування № 1241/SK-HK.02/IX/2022). Пороги можуть змінюватися - уточнюйте актуальні значення в земельному відомстві (ATR/BPN) або в нотаріуса.

## Спосіб 3. Компанія PT PMA
Іноземець відкриває в Індонезії компанію з іноземним капіталом (PT PMA). Компанія може тримати право забудови (HGB) або право користування. Цей шлях обирають, коли вілла потрібна для бізнесу, наприклад для здачі в оренду.

## Витрати, про які варто знати
- Податок на набуття прав на землю та будівлі (BPHTB) - 5% від оподатковуваної вартості.
- Послуги нотаріуса під час оформлення лізхолду - зазвичай близько 1% від суми угоди.

## Що перевірити до угоди
- Хто власник землі та який у неї сертифікат.
- Зонування ділянки: чи можна там житлове або туристичне використання.
- Дозволи на будівництво (PBG) і на експлуатацію будівлі (SLF).
- Договір і реєстрацію через нотаріуса (PPAT).

Ця стаття - загальний огляд, а не юридична консультація. Правила змінюються, тому перед угодою зверніться до нотаріуса або юриста в Індонезії.`,
  body_id: `Jawaban singkatnya: tidak sebagai hak milik penuh atas nama sendiri. Hak Milik atas tanah menurut Undang-Undang Pokok Agraria (UU 5/1960, Pasal 21) hanya untuk warga negara Indonesia. Namun orang asing tetap punya cara legal untuk menguasai dan memakai vila.

## Jalur 1. Sewa jangka panjang (Hak Sewa)
Sewa tanah atau vila untuk jangka waktu yang tertulis dalam perjanjian notaris. Pilihan paling umum bagi pembeli vila untuk tinggal atau berlibur.

Catatan: hak menyewakan kembali dalam perjanjian tidak otomatis mengizinkan akomodasi wisata. Sewa harian memerlukan izin tersendiri.

## Jalur 2. Hak Pakai
Hak yang dapat didaftarkan atas nama orang asing yang memiliki dokumen keimigrasian (misalnya izin tinggal). Untuk rumah tinggal jangka waktunya 30 tahun, dapat diperpanjang 20 tahun dan diperbarui 30 tahun lagi, total hingga 80 tahun.

Orang asing harus memenuhi harga minimum. Untuk rumah di Bali nilainya Rp5 miliar (Keputusan Menteri ATR/BPN No. 1241/SK-HK.02/IX/2022). Batas ini dapat berubah, jadi pastikan angka terbaru ke kantor pertanahan (ATR/BPN) atau notaris.

## Jalur 3. Perusahaan PT PMA
Orang asing mendirikan perusahaan penanaman modal asing (PT PMA) di Indonesia. Perusahaan dapat memegang Hak Guna Bangunan (HGB) atau Hak Pakai. Jalur ini dipilih bila vila dipakai untuk usaha, misalnya disewakan.

## Biaya yang perlu diketahui
- Bea Perolehan Hak atas Tanah dan Bangunan (BPHTB): 5% dari nilai kena pajak.
- Biaya notaris untuk leasehold: biasanya sekitar 1% dari nilai transaksi.

## Yang perlu diperiksa sebelum transaksi
- Siapa pemilik tanah dan sertifikat apa yang dimiliki.
- Zonasi: apakah boleh untuk hunian atau pariwisata.
- Persetujuan Bangunan Gedung (PBG) dan Sertifikat Laik Fungsi (SLF).
- Perjanjian dan pendaftaran melalui notaris (PPAT).

Artikel ini adalah gambaran umum, bukan nasihat hukum. Aturan dapat berubah, jadi konsultasikan dengan notaris atau pengacara di Indonesia sebelum bertransaksi.`,
};

// Переводы вопросов (по порядку)
const FAQ_TR = [
  ['Чи може іноземець купити віллу на Балі у власність?', 'Повну власність на землю (Hak Milik) в Індонезії можуть оформити лише громадяни країни. Іноземці купують вілли в лізхолд, оформлюють Hak Pakai за наявності дозволу на проживання або володіють через компанію PT PMA. Докладно - у статті про купівлю вілли на Балі.',
    'Bisakah orang asing membeli vila di Bali dengan hak milik?', 'Hak Milik atas tanah hanya untuk warga negara Indonesia. Orang asing membeli vila secara leasehold, mendaftarkan Hak Pakai dengan izin tinggal, atau memilikinya melalui perusahaan PT PMA. Selengkapnya ada di artikel kami tentang membeli vila di Bali.'],
  ['Чим купівля відрізняється від оренди в каталозі?', 'В об’єктах на продаж указано ціну за весь об’єкт, форму володіння (лізхолд або фріхолд) і строк. В оренді - ціну за ніч, місяць або рік, мінімальний термін і умови оплати. Каталоги розділені, щоб їх було зручно порівнювати.',
    'Apa beda membeli dan menyewa di katalog?', 'Iklan jual menampilkan harga seluruh properti, jenis kepemilikan (leasehold atau freehold) dan jangka waktunya. Iklan sewa menampilkan harga per malam, bulan atau tahun, masa sewa minimum dan ketentuan pembayaran. Katalognya dipisah agar mudah dibandingkan.'],
  ['Чи можна здавати куплену віллу туристам?', 'Право суборенди в договорі лізхолду не дає автоматично права на туристичне розміщення: для подобової здачі потрібні окремі дозволи. Уточнюйте це до угоди.',
    'Bolehkah vila yang dibeli disewakan kepada wisatawan?', 'Hak menyewakan kembali dalam perjanjian leasehold tidak otomatis mengizinkan akomodasi wisata: sewa harian memerlukan izin tersendiri. Pastikan hal ini sebelum transaksi.'],
  ['Як дізнатися подробиці про віллу?', 'На сторінці кожного об’єкта є кнопка WhatsApp. Вона відкриває чат, де вже вказано назву вілли та тип угоди, тож нам одразу зрозуміло, про який об’єкт ідеться.',
    'Bagaimana cara mendapatkan detail vila?', 'Setiap iklan punya tombol WhatsApp. Tombol ini membuka obrolan yang sudah menyebut nama vila dan jenis transaksinya, sehingga kami langsung tahu properti mana yang Anda maksud.'],
  ['Що означає позначка «Приклад оголошення»?', 'Так позначено демонстраційні оголошення: вони показують, як виглядає каталог, але це не реальні пропозиції. Напишіть нам, яку віллу ви шукаєте, і ми підберемо реальні варіанти.',
    'Apa arti label "Contoh iklan"?', 'Label ini menandai iklan demonstrasi yang menunjukkan tampilan katalog. Itu bukan penawaran nyata. Ceritakan vila yang Anda cari, kami carikan pilihan yang nyata.'],
];

const FAQ = [
  ['Может ли иностранец купить виллу на Бали в собственность?', 'Полную собственность на землю (Hak Milik) в Индонезии могут оформить только граждане страны. Иностранцы покупают виллы в лизхолд, оформляют Hak Pakai при наличии ВНЖ или владеют через компанию PT PMA. Подробно - в статье «Может ли иностранец купить виллу на Бали».',
    'Can a foreigner buy a villa in Bali as freehold?', 'Only Indonesian citizens can hold freehold land title (Hak Milik). Foreigners buy villas on leasehold, register Hak Pakai with a stay permit, or hold property through a PT PMA company. See our article on buying a villa in Bali.'],
  ['Чем покупка отличается от аренды в каталоге?', 'У объектов на продажу указана цена за весь объект, форма владения (лизхолд или фрихолд) и срок. У аренды - цена за ночь, месяц или год, минимальный срок и условия оплаты. Каталоги разделены, чтобы их было удобно сравнивать.',
    'How does buying differ from renting in the catalogue?', 'Sale listings show the price for the whole property, the ownership type (leasehold or freehold) and the term. Rentals show the price per night, month or year, the minimum stay and payment terms. The catalogues are separate so they are easy to compare.'],
  ['Можно ли сдавать купленную виллу туристам?', 'Право субаренды в договоре лизхолда не даёт автоматически права на туристическое размещение: для посуточной сдачи нужны отдельные разрешения. Уточняйте это до сделки.',
    'Can I rent out a villa I buy to tourists?', 'A right to sublet in a leasehold agreement does not automatically allow tourist accommodation: short-term rentals need separate permits. Check this before the deal.'],
  ['Как узнать подробности о вилле?', 'На странице каждого объекта есть кнопка WhatsApp. Она открывает чат, где уже указано название виллы и тип сделки, поэтому нам сразу понятно, о каком объекте речь.',
    'How do I get details about a villa?', 'Every listing has a WhatsApp button. It opens a chat that already names the villa and the deal type, so we know right away which property you mean.'],
  ['Что значит метка «Пример объявления»?', 'Так отмечены демонстрационные объявления: они показывают, как выглядит каталог, но это не реальные предложения. Напишите нам, какую виллу вы ищете, и мы подберём реальные варианты.',
    'What does the "Sample listing" label mean?', 'It marks demonstration listings that show how the catalogue looks. They are not real offers. Tell us what villa you are looking for and we will find real options.'],
];

const art = db.prepare('SELECT id FROM articles WHERE slug = ?').get(ARTICLE.slug);
if (!art) {
  const full = { ...ARTICLE, ...ARTICLE_TR };
  const cols = Object.keys(full);
  db.prepare(`INSERT INTO articles (${cols.join(',')}, published_at) VALUES (${cols.map((c) => '@' + c).join(',')}, datetime('now'))`).run(full);
  console.log('Статья добавлена');
} else {
  db.prepare(`UPDATE articles SET ${Object.keys(ARTICLE_TR).map((k) => `${k} = @${k}`).join(', ')} WHERE id = @id`).run({ ...ARTICLE_TR, id: art.id });
}
let n = 0;
FAQ.forEach(([q_ru, a_ru, q_en, a_en], i) => {
  const [q_uk, a_uk, q_id, a_id] = FAQ_TR[i];
  const ex = db.prepare('SELECT id FROM faq WHERE q_ru = ?').get(q_ru);
  if (ex) { db.prepare('UPDATE faq SET q_uk = ?, a_uk = ?, q_id = ?, a_id = ? WHERE id = ?').run(q_uk, a_uk, q_id, a_id, ex.id); return; }
  db.prepare('INSERT INTO faq (q_ru, a_ru, q_en, a_en, q_uk, a_uk, q_id, a_id, position, published) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)').run(q_ru, a_ru, q_en, a_en, q_uk, a_uk, q_id, a_id, i + 1);
  n++;
});
console.log(`Вопросов добавлено: ${n}`);
