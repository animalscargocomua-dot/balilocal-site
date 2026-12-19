'use strict';

const LANGS = ['ru', 'en', 'uk', 'id'];
const LANG_NAMES = { ru: 'Русский', en: 'English', uk: 'Українська', id: 'Bahasa Indonesia' };
// Если текста на нужном языке нет, берём следующий по списку
const FALLBACK = { ru: ['ru', 'en'], en: ['en', 'ru'], uk: ['uk', 'en', 'ru'], id: ['id', 'en', 'ru'] };
const LOCALES = { ru: 'ru-RU', en: 'en-US', uk: 'uk-UA', id: 'id-ID' };
function pick(obj, field, lang) {
  for (const l of FALLBACK[lang] || ['ru']) { const v = obj && obj[`${field}_${l}`]; if (v) return v; }
  return '';
}

// Адреса разделов на каждом языке
const PATHS = {
  ru: { areas: '/ru/rajony/', home: '/ru/', sale: '/ru/prodazha-vill/', rent: '/ru/arenda-vill/', articles: '/ru/stati/', faq: '/ru/voprosy/', about: '/ru/o-nas/', contacts: '/ru/kontakty/' },
  uk: { areas: '/uk/rayony/', home: '/uk/', sale: '/uk/prodazh-vil/', rent: '/uk/orenda-vil/', articles: '/uk/statti/', faq: '/uk/pytannya/', about: '/uk/pro-nas/', contacts: '/uk/kontakty/' },
  id: { areas: '/id/kawasan/', home: '/id/', sale: '/id/vila-dijual/', rent: '/id/vila-disewakan/', articles: '/id/artikel/', faq: '/id/tanya-jawab/', about: '/id/tentang/', contacts: '/id/kontak/' },
  en: { areas: '/en/areas/', home: '/en/', sale: '/en/villas-for-sale/', rent: '/en/villas-for-rent/', articles: '/en/articles/', faq: '/en/faq/', about: '/en/about/', contacts: '/en/contacts/' },
};

const T = {
  ru: {
    locale: 'ru_RU',
    skip: 'Перейти к содержимому',
    nav_sale: 'Купить виллу', nav_rent: 'Арендовать виллу', nav_articles: 'Статьи', nav_faq: 'Вопросы', nav_about: 'О нас', nav_contacts: 'Контакты',
    menu: 'Меню', close: 'Закрыть',
    write_whatsapp: 'Написать в WhatsApp',
    home_title: 'BaliLocal - покупка и аренда вилл на Бали',
    home_desc: 'Каталог вилл на Бали: отдельно продажа и отдельно аренда. Фильтры по району, цене и спальням, связь напрямую в WhatsApp.',
    hero_kicker: 'Виллы на Бали',
    hero_title_1: 'Виллы на Бали:',
    hero_title_2: 'купить или арендовать',
    hero_lead: 'BaliLocal собирает виллы на продажу и в аренду в двух отдельных каталогах. Выберите, что вам нужно, сравните условия и напишите нам напрямую.',
    choose_sale_t: 'Купить виллу', choose_sale_d: 'Объекты в собственность или долгосрочный лизхолд. Цена объекта, форма владения, условия сделки.',
    choose_rent_t: 'Арендовать виллу', choose_rent_d: 'Жильё на месяц, сезон или год. Цена за период, минимальный срок, что входит в оплату.',
    open_catalog: 'Открыть каталог',
    diff_title: 'Покупка и аренда - два разных пути',
    diff_lead: 'Мы не смешиваем их в одной ленте: у каждого каталога свои фильтры и свои условия в карточке.',
    diff_rows: ['Цена', 'Владение и срок', 'Условия'],
    sale_kicker: 'Продажа', rent_kicker: 'Аренда',
    steps_lead: 'Три шага от выбора до разговора с нами.',
    diff_sale: ['Цена указана за весь объект', 'Форма владения: лизхолд или фрихолд, срок аренды земли', 'Условия сделки описаны на странице объекта'],
    diff_rent: ['Цена указана за ночь, месяц или год', 'Минимальный срок аренды и условия оплаты', 'Что входит в стоимость: мебель, интернет, уборка'],
    steps_title: 'Как это работает',
    steps: [['Выберите каталог', 'Продажа или аренда - фильтры подстроятся под задачу.'], ['Сравните виллы', 'Район, цена, спальни, площадь, бассейн и другие параметры.'], ['Напишите нам', 'Кнопка на странице объекта откроет чат, где уже указано, какая вилла вас интересует.']],
    latest_sale: 'Новое в продаже', latest_rent: 'Новое в аренде', see_all: 'Смотреть все',
    contact_band_t: 'Не нашли подходящую виллу?', contact_band_d: 'Расскажите, что ищете: район, бюджет, сроки. Ответим в WhatsApp.',
    // каталог
    sale_title: 'Виллы на продажу на Бали', rent_title: 'Виллы в аренду на Бали',
    sale_lead: 'Объекты для покупки: цена за объект, форма владения и условия сделки.',
    rent_lead: 'Виллы для аренды на срок: цена за период, минимальный срок и условия оплаты.',
    switch_to_rent: 'Нужна аренда?', switch_to_sale: 'Хотите купить?',
    f_area: 'Район', f_any: 'Любой', f_price: 'Цена', f_from: 'от', f_to: 'до', f_bedrooms: 'Спальни', f_type: 'Тип', f_pool: 'С бассейном',
    f_land: 'Земля от, м²', f_building: 'Дом от, м²', f_ownership: 'Владение', f_period: 'Оплата', f_term: 'Срок аренды до', f_available: 'Только доступные',
    f_apply: 'Показать', f_reset: 'Сбросить', f_filters: 'Фильтры', f_currency_note: 'Фильтр по цене работает в валюте объявления',
    sort: 'Сортировка', sort_new: 'Сначала новые', sort_price_asc: 'Сначала дешевле', sort_price_desc: 'Сначала дороже', sort_area: 'По площади дома',
    found: (n) => `${n} ${plural(n, ['объект', 'объекта', 'объектов'])}`,
    empty_t: 'По этим условиям ничего не нашлось', empty_d: 'Попробуйте убрать часть фильтров или напишите нам - подберём вручную.',
    empty_catalog_t: 'Скоро здесь появятся объекты', empty_catalog_d: 'Мы готовим первые предложения. Напишите нам, если хотите узнать о них раньше.',
    page: 'Страница', prev: 'Назад', next: 'Дальше',
    // объект
    st_published: 'Доступна', st_reserved: 'Забронирована', st_closed_sale: 'Продана', st_closed_rent: 'Сдана',
    deal_sale: 'Продажа', deal_rent: 'Аренда',
    price_on_request: 'Цена по запросу',
    per_night: 'за ночь', per_month: 'в месяц', per_year: 'в год',
    bedrooms: 'Спальни', bathrooms: 'Ванные', land: 'Земля', building: 'Дом', type: 'Тип',
    m2: 'м²', are: 'соток',
    gallery_all: (n) => `Все фото (${n})`, photo_of: (i, n) => `Фото ${i} из ${n}`,
    description: 'Описание', features: 'Характеристики', amenities: 'Удобства', location: 'Расположение', terms: 'Условия',
    ownership: 'Форма владения', lease_years: 'Срок лизхолда', years: 'лет', min_term: 'Минимальный срок',
    location_note: 'Точный адрес сообщаем после обращения.',
    ask_title: 'Узнать детали', ask_lead: 'Сообщение уже будет содержать название виллы и тип сделки.',
    ask_whatsapp: 'Спросить в WhatsApp', ask_telegram: 'Telegram', ask_email: 'Email',
    msg_template: (title, deal, url) => `Здравствуйте! Интересует вилла «${title}» (${deal}). ${url}`,
    updated: 'Обновлено', closed_note_sale: 'Этот объект уже продан. Посмотрите другие виллы на продажу.', closed_note_rent: 'Эта вилла сейчас сдана. Посмотрите другие варианты аренды.',
    reserved_note: 'Вилла забронирована, но можно уточнить, освободится ли она.',
    similar: 'Похожие предложения', back_to: 'Назад в каталог',
    // типы и удобства
    types: { villa: 'Вилла', house: 'Дом', townhouse: 'Таунхаус', apartment: 'Апартаменты', land: 'Земля' },
    own: { leasehold: 'Лизхолд', freehold: 'Фрихолд' },
    units: { day: 'дн.', month: 'мес.', year: 'г.' },
    am: { pool: 'Бассейн', parking: 'Парковка', furnished: 'Мебель', internet: 'Интернет', ac: 'Кондиционер', kitchen: 'Кухня', garden: 'Сад', security: 'Охрана', cleaning: 'Уборка', laundry: 'Стирка', workspace: 'Рабочее место', view: 'Вид' },
    // статьи и прочее
    articles_title: 'Статьи', articles_lead: 'Разбираем покупку, аренду и жизнь на Бали.', no_articles: 'Статей пока нет.',
    author: 'Автор', sources: 'Источники', read: 'Читать',
    faq_title: 'Частые вопросы', faq_lead: 'Ответы на вопросы о покупке и аренде вилл.', no_faq: 'Раздел пока наполняется.',
    about_title: 'О BaliLocal', about_empty: 'Информация о компании скоро появится.', founder: 'Основательница BaliLocal', about_write: 'Напишите нам',
    contacts_title: 'Контакты', contacts_lead: 'Напишите нам удобным способом - ответим и поможем подобрать виллу.',
    nf_title: 'Страница не найдена', nf_text: 'Возможно, объект снят с публикации или ссылка устарела.', to_home: 'На главную',
    footer_note: 'Каталог вилл на Бали: продажа и аренда.',
    lang_switch: 'English', lang_switch_short: 'EN',
    no_photo: 'Фото объекта готовятся',
    example_flag: 'Пример объявления',
    example_note: 'Это пример оформления объявления BaliLocal, а не реальное предложение: объект не продаётся и не сдаётся через нас. Напишите, какую виллу вы ищете, и мы подберём реальные варианты.',
    example_ask: 'Подобрать похожую виллу',
    example_msg: (title, url) => `Здравствуйте! Увидел пример «${title}» на сайте BaliLocal. Ищу похожую виллу. ${url}`,
    districts_title: 'Районы Бали', districts_lead: 'Где искать виллу: у каждого района свой характер.',
    district_cta: 'Виллы в районе', nav_areas: 'Районы', all_areas: 'Все районы', area_buy: 'Купить', area_rent: 'Арендовать',
    areas_page_lead: 'Десять популярных районов для жизни, отдыха и покупки виллы. Выберите район - и откройте виллы в нём.',
    preview_banner: 'Предпросмотр - эту страницу видите только вы',
  },
  en: {
    locale: 'en_US',
    skip: 'Skip to content',
    nav_sale: 'Buy a villa', nav_rent: 'Rent a villa', nav_articles: 'Articles', nav_faq: 'FAQ', nav_about: 'About', nav_contacts: 'Contacts',
    menu: 'Menu', close: 'Close',
    write_whatsapp: 'Message on WhatsApp',
    home_title: 'BaliLocal - villas for sale and rent in Bali',
    home_desc: 'Bali villa catalogue with separate listings for sale and for rent. Filter by area, price and bedrooms, contact us directly on WhatsApp.',
    hero_kicker: 'Villas in Bali',
    hero_title_1: 'Villas in Bali:',
    hero_title_2: 'buy or rent',
    hero_lead: 'BaliLocal keeps villas for sale and villas for rent in two separate catalogues. Choose what you need, compare the terms and message us directly.',
    choose_sale_t: 'Buy a villa', choose_sale_d: 'Freehold or long leasehold properties. Property price, ownership type and deal terms.',
    choose_rent_t: 'Rent a villa', choose_rent_d: 'A home for a month, a season or a year. Price per period, minimum stay and what is included.',
    open_catalog: 'Open catalogue',
    diff_title: 'Buying and renting are two different paths',
    diff_lead: 'We never mix them in one feed: each catalogue has its own filters and its own terms on the listing.',
    diff_rows: ['Price', 'Ownership and term', 'Terms'],
    sale_kicker: 'Sale', rent_kicker: 'Rent',
    steps_lead: 'Three steps from choosing to talking with us.',
    diff_sale: ['The price is for the whole property', 'Ownership: leasehold or freehold, lease term', 'Deal terms are listed on the property page'],
    diff_rent: ['The price is per night, month or year', 'Minimum stay and payment terms', 'What is included: furniture, internet, cleaning'],
    steps_title: 'How it works',
    steps: [['Pick a catalogue', 'Sale or rent - the filters adapt to your goal.'], ['Compare villas', 'Area, price, bedrooms, size, pool and more.'], ['Message us', 'The button on each listing opens a chat that already names the villa.']],
    latest_sale: 'New for sale', latest_rent: 'New for rent', see_all: 'See all',
    contact_band_t: 'Not found the right villa?', contact_band_d: 'Tell us what you are looking for: area, budget, dates. We reply on WhatsApp.',
    sale_title: 'Villas for sale in Bali', rent_title: 'Villas for rent in Bali',
    sale_lead: 'Properties to buy: property price, ownership type and deal terms.',
    rent_lead: 'Villas to rent: price per period, minimum stay and payment terms.',
    switch_to_rent: 'Looking to rent?', switch_to_sale: 'Looking to buy?',
    f_area: 'Area', f_any: 'Any', f_price: 'Price', f_from: 'from', f_to: 'to', f_bedrooms: 'Bedrooms', f_type: 'Type', f_pool: 'With pool',
    f_land: 'Land from, m²', f_building: 'House from, m²', f_ownership: 'Ownership', f_period: 'Payment', f_term: 'Minimum stay up to', f_available: 'Available only',
    f_apply: 'Show', f_reset: 'Reset', f_filters: 'Filters', f_currency_note: 'Price filter uses the listing currency',
    sort: 'Sort', sort_new: 'Newest first', sort_price_asc: 'Price: low to high', sort_price_desc: 'Price: high to low', sort_area: 'By house size',
    found: (n) => `${n} ${n === 1 ? 'property' : 'properties'}`,
    empty_t: 'Nothing matches these filters', empty_d: 'Try removing some filters or message us and we will search for you.',
    empty_catalog_t: 'Listings are coming soon', empty_catalog_d: 'We are preparing the first properties. Message us to hear about them first.',
    page: 'Page', prev: 'Previous', next: 'Next',
    st_published: 'Available', st_reserved: 'Reserved', st_closed_sale: 'Sold', st_closed_rent: 'Rented',
    deal_sale: 'Sale', deal_rent: 'Rent',
    price_on_request: 'Price on request',
    per_night: 'per night', per_month: 'per month', per_year: 'per year',
    bedrooms: 'Bedrooms', bathrooms: 'Bathrooms', land: 'Land', building: 'House', type: 'Type',
    m2: 'm²', are: 'are',
    gallery_all: (n) => `All photos (${n})`, photo_of: (i, n) => `Photo ${i} of ${n}`,
    description: 'Description', features: 'Details', amenities: 'Amenities', location: 'Location', terms: 'Terms',
    ownership: 'Ownership', lease_years: 'Lease term', years: 'years', min_term: 'Minimum stay',
    location_note: 'The exact address is shared after you contact us.',
    ask_title: 'Ask for details', ask_lead: 'Your message will already include the villa name and deal type.',
    ask_whatsapp: 'Ask on WhatsApp', ask_telegram: 'Telegram', ask_email: 'Email',
    msg_template: (title, deal, url) => `Hello! I am interested in the villa "${title}" (${deal}). ${url}`,
    updated: 'Updated', closed_note_sale: 'This property has been sold. See other villas for sale.', closed_note_rent: 'This villa is currently rented. See other rentals.',
    reserved_note: 'This villa is reserved, but you can ask whether it becomes available.',
    similar: 'Similar listings', back_to: 'Back to catalogue',
    types: { villa: 'Villa', house: 'House', townhouse: 'Townhouse', apartment: 'Apartment', land: 'Land' },
    own: { leasehold: 'Leasehold', freehold: 'Freehold' },
    units: { day: 'days', month: 'mo.', year: 'yr.' },
    am: { pool: 'Pool', parking: 'Parking', furnished: 'Furnished', internet: 'Internet', ac: 'Air conditioning', kitchen: 'Kitchen', garden: 'Garden', security: 'Security', cleaning: 'Cleaning', laundry: 'Laundry', workspace: 'Workspace', view: 'View' },
    articles_title: 'Articles', articles_lead: 'Guides on buying, renting and living in Bali.', no_articles: 'No articles yet.',
    author: 'Author', sources: 'Sources', read: 'Read',
    faq_title: 'FAQ', faq_lead: 'Answers about buying and renting villas.', no_faq: 'This section is being prepared.',
    about_title: 'About BaliLocal', about_empty: 'Company information is coming soon.', founder: 'Founder of BaliLocal', about_write: 'Get in touch',
    contacts_title: 'Contacts', contacts_lead: 'Message us any way you like and we will help you find a villa.',
    nf_title: 'Page not found', nf_text: 'The listing may have been unpublished or the link is out of date.', to_home: 'Go home',
    footer_note: 'Bali villa catalogue: sale and rent.',
    lang_switch: 'Русский', lang_switch_short: 'RU',
    no_photo: 'Property photos coming soon',
    example_flag: 'Sample listing',
    example_note: 'This is a sample of how a BaliLocal listing looks, not a real offer: this property is not sold or rented through us. Tell us what villa you are looking for and we will find real options.',
    example_ask: 'Find a similar villa',
    example_msg: (title, url) => `Hello! I saw the sample "${title}" on BaliLocal. I am looking for a similar villa. ${url}`,
    districts_title: 'Areas of Bali', districts_lead: 'Where to look for a villa: every area has its own character.',
    district_cta: 'Villas in this area', nav_areas: 'Areas', all_areas: 'All areas', area_buy: 'Buy', area_rent: 'Rent',
    areas_page_lead: 'Ten popular areas to live, holiday and buy a villa. Pick an area and open the villas there.',
    preview_banner: 'Preview - only you can see this page',
  },
};

// Тире не должно переноситься в начало строки: неразрывный пробел перед ним
function nbsp(o) {
  for (const k of Object.keys(o)) {
    if (typeof o[k] === 'string') o[k] = o[k].replace(/ - /g, '\u00a0- ');
    else if (Array.isArray(o[k])) o[k] = o[k].map((x) => (typeof x === 'string' ? x.replace(/ - /g, '\u00a0- ') : Array.isArray(x) ? x.map((y) => y.replace(/ - /g, '\u00a0- ')) : x));
    else if (o[k] && typeof o[k] === 'object') nbsp(o[k]);
  }
}
const MORE = require('./i18n-more');
T.uk = MORE.uk; T.id = MORE.id;
for (const l of Object.keys(MORE.extra)) Object.assign(T[l], MORE.extra[l]);
nbsp(T.ru); nbsp(T.en); nbsp(T.uk); nbsp(T.id);

function plural(n, forms) {
  const a = Math.abs(n) % 100, b = a % 10;
  if (a > 10 && a < 20) return forms[2];
  if (b > 1 && b < 5) return forms[1];
  if (b === 1) return forms[0];
  return forms[2];
}

// Названия районов для английской версии (в базе район хранится так, как его ввёл администратор)
const AREA_EN = { 'Кедунгу': 'Kedungu', 'Чангу': 'Canggu', 'Убуд': 'Ubud', 'Улувату': 'Uluwatu', 'Семиньяк': 'Seminyak', 'Санур': 'Sanur', 'Переренан': 'Pererenan', 'Нуса-Дуа': 'Nusa Dua', 'Джимбаран': 'Jimbaran', 'Кута': 'Kuta', 'Умалас': 'Umalas', 'Берава': 'Berawa', 'Букит': 'Bukit', 'Табанан': 'Tabanan', 'Ловина': 'Lovina', 'Амед': 'Amed', 'Керобокан': 'Kerobokan' };
// Популярные районы: key - имя файла фото, area - значение района в базе (для фильтра каталога)
const DISTRICTS = [
  { key: 'canggu', area: 'Чангу',
    ru: ['Чангу', 'Западное побережье: пляжи с серфингом, кафе, коворкинги и рисовые поля между улицами. Популярен у тех, кто живёт на Бали долго и работает удалённо.'],
    en: ['Canggu', 'West coast: surf beaches, cafés, coworking spaces and rice fields between the streets. Popular with long-stay residents and remote workers.'],
    uk: ['Чангу', 'Західне узбережжя: пляжі із серфінгом, кафе, коворкінги та рисові поля між вулицями. Популярний у тих, хто живе на Балі довго та працює віддалено.'],
    id: ['Canggu', 'Pesisir barat: pantai untuk berselancar, kafe, ruang kerja bersama dan sawah di antara jalan. Populer di kalangan penghuni jangka panjang dan pekerja jarak jauh.'] },
  { key: 'pererenan', area: 'Переренан',
    ru: ['Переренан', 'Соседний с Чангу район, но тише: пляжи с чёрным вулканическим песком, рисовые поля и новые виллы рядом с ресторанами Чангу.'],
    en: ['Pererenan', 'Next to Canggu but calmer: black volcanic sand beaches, rice fields and new villas close to Canggu restaurants.'],
    uk: ['Переренан', 'Сусідній із Чангу район, але тихіший: пляжі з чорним вулканічним піском, рисові поля та нові вілли поруч із ресторанами Чангу.'],
    id: ['Pererenan', 'Bersebelahan dengan Canggu namun lebih tenang: pantai pasir hitam vulkanik, sawah dan vila baru dekat restoran Canggu.'] },
  { key: 'seminyak', area: 'Семиньяк',
    ru: ['Семиньяк', 'Юго-западное побережье: рестораны, бутики, пляжные клубы и закаты над океаном. Один из самых обжитых районов острова.'],
    en: ['Seminyak', 'South-west coast: restaurants, boutiques, beach clubs and sunsets over the ocean. One of the most established areas on the island.'],
    uk: ['Семіньяк', 'Південно-західне узбережжя: ресторани, бутики, пляжні клуби та заходи сонця над океаном. Один із найбільш обжитих районів острова.'],
    id: ['Seminyak', 'Pesisir barat daya: restoran, butik, beach club dan matahari terbenam di atas samudra. Salah satu kawasan paling mapan di pulau ini.'] },
  { key: 'umalas', area: 'Умалас',
    ru: ['Умалас', 'Между Семиньяком и Чангу: тихие улицы среди рисовых полей и просторные виллы с садами. Его часто выбирают семьи.'],
    en: ['Umalas', 'Between Seminyak and Canggu: quiet lanes among rice fields and spacious villas with gardens. A frequent choice for families.'],
    uk: ['Умалас', 'Між Семіньяком і Чангу: тихі вулиці серед рисових полів і просторі вілли із садами. Його часто обирають сім’ї.'],
    id: ['Umalas', 'Di antara Seminyak dan Canggu: jalan yang tenang di tengah sawah dan vila luas dengan taman. Sering dipilih keluarga.'] },
  { key: 'ubud', area: 'Убуд',
    ru: ['Убуд', 'Центр острова: джунгли, рисовые террасы, храмы и йога-студии. Тише побережья, виллы часто с видом на долину или поля.'],
    en: ['Ubud', 'The heart of the island: jungle, rice terraces, temples and yoga studios. Quieter than the coast, villas often look over a valley or fields.'],
    uk: ['Убуд', 'Центр острова: джунглі, рисові тераси, храми та йога-студії. Тихіше за узбережжя, вілли часто з видом на долину або поля.'],
    id: ['Ubud', 'Jantung pulau: hutan, terasering sawah, pura dan studio yoga. Lebih tenang dari pesisir, vila sering menghadap lembah atau sawah.'] },
  { key: 'uluwatu', area: 'Улувату',
    ru: ['Улувату', 'Юг полуострова Букит: скалы над океаном, закаты и пляжи у подножия утёсов. Здесь много вилл с панорамным видом на океан.'],
    en: ['Uluwatu', 'The south of the Bukit peninsula: cliffs above the ocean, sunsets and beaches below the rocks. Many villas here have panoramic ocean views.'],
    uk: ['Улувату', 'Південь півострова Букіт: скелі над океаном, заходи сонця та пляжі біля підніжжя урвищ. Тут багато вілл із панорамним видом на океан.'],
    id: ['Uluwatu', 'Selatan semenanjung Bukit: tebing di atas samudra, matahari terbenam dan pantai di bawah tebing. Banyak vila di sini dengan pemandangan laut lepas.'] },
  { key: 'jimbaran', area: 'Джимбаран',
    ru: ['Джимбаран', 'Залив недалеко от аэропорта: широкий спокойный пляж, рыбные рестораны прямо на песке и закаты над водой.'],
    en: ['Jimbaran', 'A bay close to the airport: a wide calm beach, seafood restaurants right on the sand and sunsets over the water.'],
    uk: ['Джимбаран', 'Затока неподалік аеропорту: широкий спокійний пляж, рибні ресторани просто на піску та заходи сонця над водою.'],
    id: ['Jimbaran', 'Teluk dekat bandara: pantai yang luas dan tenang, restoran makanan laut di atas pasir dan matahari terbenam di atas air.'] },
  { key: 'nusadua', area: 'Нуса-Дуа',
    ru: ['Нуса-Дуа', 'Курортная зона на юго-востоке Букита: отели, ухоженные пляжи и спокойное море. Подходит для размеренного семейного отдыха.'],
    en: ['Nusa Dua', 'A resort area in the south-east of the Bukit: hotels, well-kept beaches and calm sea. Suits a relaxed family stay.'],
    uk: ['Нуса-Дуа', 'Курортна зона на південному сході Букіта: готелі, доглянуті пляжі та спокійне море. Підходить для розміреного сімейного відпочинку.'],
    id: ['Nusa Dua', 'Kawasan resor di tenggara Bukit: hotel, pantai yang terawat dan laut yang tenang. Cocok untuk liburan keluarga yang santai.'] },
  { key: 'sanur', area: 'Санур',
    ru: ['Санур', 'Восточное побережье: спокойное море за рифом, длинная набережная и рассветы. Размеренный район, его любят семьи и те, кто живёт долго.'],
    en: ['Sanur', 'East coast: calm water behind the reef, a long beachfront path and sunrises. An unhurried area loved by families and long-stay residents.'],
    uk: ['Санур', 'Східне узбережжя: спокійне море за рифом, довга набережна та світанки. Розмірений район, його люблять сім’ї та ті, хто живе довго.'],
    id: ['Sanur', 'Pesisir timur: laut tenang di balik karang, jalur tepi pantai yang panjang dan matahari terbit. Kawasan santai yang disukai keluarga dan penghuni jangka panjang.'] },
  { key: 'tabanan', area: 'Табанан',
    ru: ['Табанан и Кедунгу', 'Западнее Переренана: храм Танах-Лот, серф-спот Кедунгу и широкие рисовые поля. Тише и просторнее, чем побережье у Чангу.'],
    en: ['Tabanan and Kedungu', 'West of Pererenan: Tanah Lot temple, the Kedungu surf spot and wide rice fields. Quieter and more spacious than the Canggu coast.'],
    uk: ['Табанан і Кедунгу', 'Західніше Переренана: храм Танах-Лот, серф-спот Кедунгу та широкі рисові поля. Тихіше та просторіше, ніж узбережжя біля Чангу.'],
    id: ['Tabanan dan Kedungu', 'Di barat Pererenan: Pura Tanah Lot, spot selancar Kedungu dan hamparan sawah. Lebih tenang dan lapang dibanding pesisir Canggu.'] },
];

const AREA_UK = { 'Семиньяк': 'Семіньяк', 'Кута': 'Кута', 'Керобокан': 'Керобокан', 'Букит': 'Букіт' };
function areaName(a, lang) { if (lang === 'en' || lang === 'id') return AREA_EN[a] || a; if (lang === 'uk') return AREA_UK[a] || a; return a; }

const AMENITIES = ['pool', 'parking', 'furnished', 'internet', 'ac', 'kitchen', 'garden', 'security', 'cleaning', 'laundry', 'workspace', 'view'];
const TYPES = ['villa', 'house', 'townhouse', 'apartment', 'land'];
const CURRENCIES = ['USD', 'IDR', 'EUR'];
const PERIODS = ['night', 'month', 'year'];
const TERM_UNITS = ['day', 'month', 'year'];

module.exports = { LANG_NAMES, FALLBACK, LOCALES, pick, DISTRICTS, areaName, LANGS, PATHS, T, AMENITIES, TYPES, CURRENCIES, PERIODS, TERM_UNITS, plural };
