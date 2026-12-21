/* BaliLocal · Полёты на вертолёте
   ВСЕ маршруты, цены и контакты - только здесь.
   Поменяли цену в этом файле - она обновится на всех страницах и во всех языках.

   price: число в рупиях (IDR). null = «цена по запросу».
   priceFrom: true = показывать «от ...».
   per: "seat" - цена за место (общий полёт), "heli" - за весь вертолёт.
*/
window.HELI = {
  phone: "6287768992943",            // WhatsApp, только цифры
  telegram: "gobalilocal",           // Telegram: имя пользователя без @ (или "+6287768992943")
  usdRate: 18400,                    // курс для подсказки «≈ $», IDR за 1 доллар

  pads: {
    canggu:  { ru: "Чангу (Табанан)", en: "Canggu (Tabanan)", uk: "Чангу (Табанан)", id: "Canggu (Tabanan)" },
    nusadua: { ru: "Нуса-Дуа", en: "Nusa Dua", uk: "Нуса-Дуа", id: "Nusa Dua" },
    ungasan: { ru: "Унгасан, юг Бали, рядом с Улувату", en: "Ungasan, south Bali, near Uluwatu", uk: "Унгасан, південь Балі, поруч з Улувату", id: "Ungasan, Bali selatan, dekat Uluwatu" },
    ask:     { ru: "Чангу или Нуса-Дуа, уточним при бронировании", en: "Canggu or Nusa Dua, confirmed when you book", uk: "Чангу або Нуса-Дуа, уточнимо під час бронювання", id: "Canggu atau Nusa Dua, dikonfirmasi saat booking" }
  },

  routes: [
    /* ---------- МЕСТО В ВЕРТОЛЁТЕ (общий полёт) ---------- */
    {
      id: "canggu-tanah-lot", type: "shared", minutes: 10, price: 1990000, per: "seat",
      pad: "canggu", img: "tanah-lot", featured: true,
      title: { ru: "Чангу и Танах-Лот", en: "Canggu & Tanah Lot", uk: "Чангу і Танах-Лот", id: "Canggu & Tanah Lot" },
      short: {
        ru: "Серф-пляжи Чангу, Бату-Болонг и храм на скале посреди прибоя.",
        en: "Canggu surf beaches, Batu Bolong and the temple on a rock in the surf.", uk: "Серф-пляжі Чангу, Бату-Болонг і храм на скелі серед хвиль.", id: "Pantai selancar Canggu, Batu Bolong dan pura di atas karang di tengah ombak."
      },
      points: {
        ru: ["Береговая линия Чангу и линия прибоя", "Пляж Бату-Болонг с серферами", "Храм Танах-Лот на скале в океане", "Рисовые поля Табанана у самого берега"],
        en: ["The Canggu shoreline and surf breaks", "Batu Bolong beach and its surfers", "Tanah Lot temple on its rock in the ocean", "Tabanan rice fields right by the coast"],
        uk: ["Берегова лінія Чангу і лінія прибою", "Пляж Бату-Болонг із серферами", "Храм Танах-Лот на скелі в океані", "Рисові поля Табанану біля самого берега"],
        id: ["Garis pantai Canggu dan ombaknya", "Pantai Batu Bolong dengan para peselancar", "Pura Tanah Lot di atas karang di laut", "Sawah Tabanan di tepi pantai"]
      }
    },
    {
      id: "south-gwk-melasti", type: "shared", minutes: 10, price: 1990000, per: "seat",
      pad: "nusadua", img: "gwk", featured: true,
      title: { ru: "Юг Бали: GWK и Меласти", en: "South Bali: GWK & Melasti", uk: "Південь Балі: GWK і Меласті", id: "Bali Selatan: GWK & Melasti" },
      short: {
        ru: "Огромная статуя GWK, белый пляж Меласти под скалами и лагуны Нуса-Дуа.",
        en: "The giant GWK statue, white Melasti beach under the cliffs and Nusa Dua lagoons.", uk: "Велетенська статуя GWK, білий пляж Меласті під скелями й лагуни Нуса-Дуа.", id: "Patung raksasa GWK, Pantai Melasti yang putih di bawah tebing dan laguna Nusa Dua."
      },
      points: {
        ru: ["Статуя Гаруда Вишну Кенчана (GWK)", "Пляж Меласти между известняковыми скалами", "Лагуны и отели Нуса-Дуа", "Бирюзовая вода полуострова Букит"],
        en: ["Garuda Wisnu Kencana (GWK) statue", "Melasti beach between limestone cliffs", "Nusa Dua lagoons and resorts", "Turquoise water of the Bukit peninsula"],
        uk: ["Статуя Гаруда Вішну Кенчана (GWK)", "Пляж Меласті між вапняковими скелями", "Лагуни й готелі Нуса-Дуа", "Бірюзова вода півострова Букіт"],
        id: ["Patung Garuda Wisnu Kencana (GWK)", "Pantai Melasti di antara tebing kapur", "Laguna dan resor Nusa Dua", "Air biru toska Semenanjung Bukit"]
      }
    },
    {
      id: "west-coast-kuta", type: "shared", minutes: 15, price: 2990000, per: "seat",
      pad: "canggu", img: "waves", featured: true,
      title: { ru: "Западное побережье до Куты", en: "West coast to Kuta", uk: "Західне узбережжя до Кути", id: "Pantai barat sampai Kuta" },
      short: {
        ru: "Вдоль всего западного берега: Чангу, Семиньяк, Легиан и Кута.",
        en: "The whole west shore: Canggu, Seminyak, Legian and Kuta.", uk: "Уздовж усього західного берега: Чангу, Семіньяк, Легіан і Кута.", id: "Menyusuri seluruh pantai barat: Canggu, Seminyak, Legian dan Kuta."
      },
      points: {
        ru: ["Пляжи Чангу и Бераву", "Семиньяк и пляжные клубы", "Легиан и длинная полоса песка Куты", "Залив и взлётная полоса аэропорта издалека"],
        en: ["Canggu and Berawa beaches", "Seminyak and its beach clubs", "Legian and the long sand of Kuta", "The bay and the airport runway from afar"],
        uk: ["Пляжі Чангу і Берави", "Семіньяк і пляжні клуби", "Легіан і довга смуга піску Кути", "Затока й злітна смуга аеропорту здалеку"],
        id: ["Pantai Canggu dan Berawa", "Seminyak dan beach club-nya", "Legian dan pasir panjang Kuta", "Teluk dan landasan bandara dari kejauhan"]
      }
    },
    {
      id: "gwk-uluwatu", type: "shared", minutes: 15, price: 2990000, per: "seat",
      pad: "nusadua", img: "cabin-uluwatu", featured: true,
      gallery: ["beach-cliffs", "gwk", "cove"],
      title: { ru: "GWK, Улувату и скалы юга", en: "GWK, Uluwatu & the southern cliffs", uk: "GWK, Улувату і скелі півдня", id: "GWK, Uluwatu & tebing selatan" },
      short: {
        ru: "Самые высокие скалы острова, храм Улувату на краю обрыва и пляжи, куда сложно спуститься пешком.",
        en: "The island's tallest cliffs, Uluwatu temple on the edge and beaches that are hard to reach on foot.", uk: "Найвищі скелі острова, храм Улувату на краю урвища й пляжі, до яких важко спуститися пішки.", id: "Tebing tertinggi di pulau, Pura Uluwatu di bibir jurang dan pantai yang sulit dicapai dengan jalan kaki."
      },
      text: {
        ru: "Полёт над югом Бали, где остров обрывается в океан стеной известняка. Вы увидите статую GWK сверху, пройдёте вдоль скал Букита и над храмом Улувату, который стоит на самом краю 70-метрового обрыва. Внизу маленькие пляжи Паданг-Паданг, Сулубан и Бингин: с земли к ним ведут сотни ступенек, а с воздуха они видны все сразу. Четверть часа хватает, чтобы понять, почему юг Бали любят серферы и фотографы.",
        en: "A flight over south Bali, where the island drops into the ocean in a wall of limestone. You see the GWK statue from above, follow the Bukit cliffs and pass over Uluwatu temple sitting right on the edge of a 70-metre drop. Below are the small beaches of Padang Padang, Suluban and Bingin: hundreds of steps lead down to them on land, from the air you see them all at once.",
        uk: "Політ над півднем Балі, де острів обривається в океан стіною вапняку. Ви побачите статую GWK згори, пройдете вздовж скель Букіту й над храмом Улувату, що стоїть на самому краю 70-метрового урвища. Внизу маленькі пляжі Паданг-Паданг, Сулубан і Бінгін: на землі до них ведуть сотні сходинок, а з повітря їх видно всі одразу.",
        id: "Penerbangan di atas Bali selatan, tempat pulau berakhir di laut dengan dinding batu kapur. Anda melihat Patung GWK dari atas, menyusuri tebing Bukit dan melintas di atas Pura Uluwatu yang berdiri di tepi jurang setinggi 70 meter. Di bawah ada Pantai Padang Padang, Suluban dan Bingin: di darat perlu ratusan anak tangga, dari udara semuanya terlihat sekaligus."
      },
      points: {
        ru: ["Статуя GWK и культурный парк", "Скалы Букита и бирюзовые бухты", "Храм Улувату на краю обрыва", "Пляжи Паданг-Паданг, Сулубан и Бингин", "Серф-споты южного побережья"],
        en: ["The GWK statue and cultural park", "Bukit cliffs and turquoise coves", "Uluwatu temple on the cliff edge", "Padang Padang, Suluban and Bingin beaches", "South coast surf breaks"],
        uk: ["Статуя GWK і культурний парк", "Скелі Букіту й бірюзові бухти", "Храм Улувату на краю урвища", "Пляжі Паданг-Паданг, Сулубан і Бінгін", "Серф-споти південного узбережжя"],
        id: ["Patung GWK dan taman budayanya", "Tebing Bukit dan teluk biru toska", "Pura Uluwatu di tepi jurang", "Pantai Padang Padang, Suluban dan Bingin", "Spot selancar pantai selatan"]
      }
    },
    {
      id: "batur-rice-terraces", type: "shared", minutes: 55, price: 9990000, per: "seat",
      pad: "ask", img: "volcano", featured: true,
      title: { ru: "Вулкан Батур и рисовые террасы", en: "Mount Batur & rice terraces", uk: "Вулкан Батур і рисові тераси", id: "Gunung Batur & sawah terasering" },
      short: {
        ru: "Через весь остров: кратер Батура, озеро, террасы Тегаллаланг и Джатилувих.",
        en: "Across the island: Batur crater, the lake, Tegallalang and Jatiluwih terraces.", uk: "Через увесь острів: кратер Батуру, озеро, тераси Тегаллаланг і Джатілувіх.", id: "Melintasi pulau: kawah Batur, danau, sawah Tegallalang dan Jatiluwih."
      },
      points: {
        ru: ["Вулкан Батур и застывшие лавовые поля", "Озеро Батур в кальдере", "Рисовые террасы Тегаллаланг возле Убуда", "Террасы Джатилувих (объект ЮНЕСКО)", "Джунгли и ущелья центрального Бали"],
        en: ["Mount Batur and its old lava fields", "Lake Batur inside the caldera", "Tegallalang rice terraces near Ubud", "Jatiluwih terraces (UNESCO site)", "Jungle and gorges of central Bali"],
        uk: ["Вулкан Батур і застиглі лавові поля", "Озеро Батур у кальдері", "Рисові тераси Тегаллаланг біля Убуду", "Тераси Джатілувіх (об'єкт ЮНЕСКО)", "Джунглі й ущелини центрального Балі"],
        id: ["Gunung Batur dan ladang lava lamanya", "Danau Batur di dalam kaldera", "Sawah Tegallalang dekat Ubud", "Sawah Jatiluwih (situs UNESCO)", "Hutan dan ngarai Bali tengah"]
      }
    },

    /* ---------- ЧАСТНЫЙ ВЕРТОЛЁТ (весь вертолёт ваш) ----------
       Впишите цену вместо null, например price: 12500000 */
    { id: "private-12", type: "private", minutes: 12, price: null, priceFrom: true, per: "heli", pad: "ungasan", img: "beach-cliffs",
      title: { ru: "Частный полёт 12 минут", en: "Private flight, 12 minutes", uk: "Приватний політ 12 хвилин", id: "Penerbangan privat 12 menit" },
      points: { ru: ["Скалы Улувату и храм на обрыве", "Пляжи Паданг-Паданг и Бингин", "Серф-споты Букита"], en: ["Uluwatu cliffs and the clifftop temple", "Padang Padang and Bingin beaches", "Bukit surf breaks"],
        uk: ["Скелі Улувату й храм на урвищі", "Пляжі Паданг-Паданг і Бінгін", "Серф-споти Букіту"],
        id: ["Tebing Uluwatu dan pura di tepi jurang", "Pantai Padang Padang dan Bingin", "Spot selancar Bukit"] },
      short: { ru: "Скалы Улувату и пляжи Букита, только ваша компания на борту.", en: "Uluwatu cliffs and Bukit beaches, only your group on board.", uk: "Скелі Улувату й пляжі Букіту, на борту лише ваша компанія.", id: "Tebing Uluwatu dan pantai Bukit, hanya rombongan Anda di kabin." } },
    { id: "private-18", type: "private", minutes: 18, price: null, priceFrom: true, per: "heli", pad: "ungasan", img: "cove", featured: true,
      title: { ru: "Частный полёт 18 минут", en: "Private flight, 18 minutes", uk: "Приватний політ 18 хвилин", id: "Penerbangan privat 18 menit" },
      points: { ru: ["Скалы и храм Улувату", "Статуя GWK", "Пляж Меласти под скалами", "Лагуны Нуса-Дуа"], en: ["Uluwatu cliffs and temple", "The GWK statue", "Melasti beach under the cliffs", "Nusa Dua lagoons"],
        uk: ["Скелі й храм Улувату", "Статуя GWK", "Пляж Меласті під скелями", "Лагуни Нуса-Дуа"],
        id: ["Tebing dan Pura Uluwatu", "Patung GWK", "Pantai Melasti di bawah tebing", "Laguna Nusa Dua"] },
      short: { ru: "Весь юг: Улувату, GWK, Нуса-Дуа и Меласти.", en: "The whole south: Uluwatu, GWK, Nusa Dua and Melasti.", uk: "Увесь південь: Улувату, GWK, Нуса-Дуа і Меласті.", id: "Seluruh selatan: Uluwatu, GWK, Nusa Dua dan Melasti." } },
    { id: "private-25", type: "private", minutes: 25, price: null, priceFrom: true, per: "heli", pad: "ungasan", img: "waves",
      title: { ru: "Частный полёт 25 минут", en: "Private flight, 25 minutes", uk: "Приватний політ 25 хвилин", id: "Penerbangan privat 25 menit" },
      points: { ru: ["Скалы Улувату и GWK", "Пляжи Джимбарана и Куты", "Семиньяк и Чангу", "Храм Танах-Лот"], en: ["Uluwatu cliffs and GWK", "Jimbaran and Kuta beaches", "Seminyak and Canggu", "Tanah Lot temple"],
        uk: ["Скелі Улувату й GWK", "Пляжі Джимбарану й Кути", "Семіньяк і Чангу", "Храм Танах-Лот"],
        id: ["Tebing Uluwatu dan GWK", "Pantai Jimbaran dan Kuta", "Seminyak dan Canggu", "Pura Tanah Lot"] },
      short: { ru: "Юг и западный берег до Чангу и Танах-Лота.", en: "The south plus the west coast up to Canggu and Tanah Lot.", uk: "Південь і західний берег до Чангу й Танах-Лоту.", id: "Selatan dan pantai barat sampai Canggu dan Tanah Lot." } },
    { id: "private-35", type: "private", minutes: 35, price: null, priceFrom: true, per: "heli", pad: "ungasan", img: "penida-islets",
      title: { ru: "Частный полёт 35 минут", en: "Private flight, 35 minutes", uk: "Приватний політ 35 хвилин", id: "Penerbangan privat 35 menit" },
      points: { ru: ["Юг Бали и скалы Улувату", "Пролив Бадунг", "Берег Нуса-Пениды и её бухты", "Обратно над Нуса-Дуа"], en: ["South Bali and the Uluwatu cliffs", "The Badung Strait", "The Nusa Penida coast and its bays", "Back over Nusa Dua"],
        uk: ["Південь Балі й скелі Улувату", "Протока Бадунг", "Берег Нуса-Пеніди та її бухти", "Назад над Нуса-Дуа"],
        id: ["Bali selatan dan tebing Uluwatu", "Selat Badung", "Pesisir Nusa Penida dan teluknya", "Kembali di atas Nusa Dua"] },
      short: { ru: "Юг Бали и пролив к Нуса-Пениде, маршрут подстроим под вас.", en: "South Bali and across the strait to Nusa Penida, shaped around you.", uk: "Південь Балі й протока до Нуса-Пеніди, маршрут підлаштуємо під вас.", id: "Bali selatan dan menyeberang ke Nusa Penida, rute disesuaikan untuk Anda." } },

    /* ---------- ТРАНСФЕРЫ (цена по запросу) ---------- */
    { id: "transfer-canggu", type: "transfer", price: null, img: "tanah-lot", title: { ru: "Трансфер в Чангу", en: "Transfer to Canggu", uk: "Трансфер у Чангу", id: "Transfer ke Canggu" } },
    { id: "transfer-ubud", type: "transfer", price: null, img: "rice-aerial", title: { ru: "Трансфер в Убуд", en: "Transfer to Ubud", uk: "Трансфер в Убуд", id: "Transfer ke Ubud" } },
    { id: "transfer-penida", type: "transfer", price: null, img: "penida-pool", title: { ru: "Трансфер на Нуса-Пениду", en: "Transfer to Nusa Penida", uk: "Трансфер на Нуса-Пеніду", id: "Transfer ke Nusa Penida" } },
    { id: "transfer-gili", type: "transfer", price: null, img: "heli-pad", title: { ru: "Трансфер на Гили", en: "Transfer to the Gili Islands", uk: "Трансфер на Гілі", id: "Transfer ke Gili" } },
    { id: "transfer-lombok", type: "transfer", price: null, img: "east-coast", title: { ru: "Трансфер на Ломбок", en: "Transfer to Lombok", uk: "Трансфер на Ломбок", id: "Transfer ke Lombok" } }
  ]
};
