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

if (!db.prepare('SELECT id FROM articles WHERE slug = ?').get(ARTICLE.slug)) {
  const cols = Object.keys(ARTICLE);
  db.prepare(`INSERT INTO articles (${cols.join(',')}, published_at) VALUES (${cols.map((c) => '@' + c).join(',')}, datetime('now'))`).run(ARTICLE);
  console.log('Статья добавлена');
}
let n = 0;
FAQ.forEach(([q_ru, a_ru, q_en, a_en], i) => {
  if (db.prepare('SELECT id FROM faq WHERE q_ru = ?').get(q_ru)) return;
  db.prepare('INSERT INTO faq (q_ru, a_ru, q_en, a_en, position, published) VALUES (?, ?, ?, ?, ?, 1)').run(q_ru, a_ru, q_en, a_en, i + 1);
  n++;
});
console.log(`Вопросов добавлено: ${n}`);
