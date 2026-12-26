/* BaliLocal · Полёты на вертолёте: шапка, подвал, карточки, страницы маршрутов,
   кнопки бронирования, появление блоков и вертолёт за курсором. Без библиотек. */
(function () {
  "use strict";
  var H = window.HELI || { routes: [] };
  var doc = document.documentElement;
  var L = (doc.lang || "ru").slice(0, 2);
  if (["ru", "en", "uk", "id", "tr", "zh"].indexOf(L) < 0) L = "ru";

  /* ---------- языки и адреса ---------- */
  var BASE = { ru: "/ru/helicopter/", en: "/helicopter/", uk: "/uk/helicopter/", id: "/id/helicopter/", tr: "/tr/helicopter/", zh: "/zh/helicopter/" };
  var SITE = { ru: "/ru/", en: "/", uk: "/uk/", id: "/id/", tr: "/tr/", zh: "/zh/" };
  var LICENCE = { ru: "/ru/license/", en: "/license/", uk: "/uk/license/", id: "/id/license/", tr: "/tr/license/", zh: "/zh/license/" };

  var T = {
    ru: {
      nav: [["shared.html", "Место в вертолёте"], ["private.html", "Частный вертолёт"], ["transfers.html", "Трансферы"], ["special.html", "Особые полёты"], ["safety.html", "Безопасность"], ["faq.html", "Вопросы"]],
      contact: "Контакты", book: "Забронировать", menu: "Меню", allServices: "Все услуги BaliLocal",
      min: "мин", minutes: "минут", from: "от", perSeat: "за место", perHeli: "за вертолёт", onRequest: "Цена по запросу",
      shared: "Место в вертолёте", private: "Частный вертолёт", transfer: "Трансфер",
      details: "Подробнее", pad: "Вылет", upTo4: "до 4 пассажиров",
      hello: "Здравствуйте! Хочу забронировать полёт: ",
      helloGeneric: "Здравствуйте! Хочу забронировать полёт на вертолёте над Бали.",
      wa: "Написать в WhatsApp", tg: "Написать в Telegram",
      seeAll: "Все маршруты", see: "Что увидите", included: "Что включено", duration: "Длительность", price: "Цена",
      inc: ["Полёт с лицензированным пилотом", "Инструктаж по безопасности перед вылетом", "Наушники с внутренней связью", "Фото и видео на свой телефон из окна", "Трансфер из отеля по запросу (за 2 дня)"],
      bookNote: "Оплата и детали в переписке. Плохая погода: перенос или полный возврат.",
      ftAbout: "BaliLocal: сервис для туристов на Бали. Полёты выполняют наши партнёры-операторы с собственными вертолётами и лицензированными пилотами.",
      ftFlights: "Полёты", ftInfo: "Полезное", ftLicence: "Права на Бали", ftPhotos: "Фото: партнёры-операторы BaliLocal",
      other: "Другие маршруты", notFound: "Маршрут не найден",
      formOther: "Другой маршрут / пока не знаю", formDate: "Дата", formPeople: "Гостей", formHotel: "Отель"
    },
    en: {
      nav: [["shared.html", "Seat in a helicopter"], ["private.html", "Private helicopter"], ["transfers.html", "Transfers"], ["special.html", "Special flights"], ["safety.html", "Safety"], ["faq.html", "FAQ"]],
      contact: "Contact", book: "Book", menu: "Menu", allServices: "All BaliLocal services",
      min: "min", minutes: "minutes", from: "from", perSeat: "per seat", perHeli: "per helicopter", onRequest: "Price on request",
      shared: "Seat in a helicopter", private: "Private helicopter", transfer: "Transfer",
      details: "Details", pad: "Departure", upTo4: "up to 4 passengers",
      hello: "Hello! I'd like to book a flight: ",
      helloGeneric: "Hello! I'd like to book a helicopter flight over Bali.",
      wa: "Message on WhatsApp", tg: "Message on Telegram",
      seeAll: "All routes", see: "What you'll see", included: "What's included", duration: "Duration", price: "Price",
      inc: ["Flight with a licensed pilot", "Safety briefing before take-off", "Headsets with intercom", "Photos and video on your own phone", "Hotel pick-up on request (2 days ahead)"],
      bookNote: "Payment and details in the chat. Bad weather: new time or a full refund.",
      ftAbout: "BaliLocal is a service for travellers in Bali. Flights are operated by our partner operators with their own helicopters and licensed pilots.",
      ftFlights: "Flights", ftInfo: "Info", ftLicence: "Bali driving licence", ftPhotos: "Photos: BaliLocal partner operators",
      other: "Other routes", notFound: "Route not found",
      formOther: "Another route / not sure yet", formDate: "Date", formPeople: "Guests", formHotel: "Hotel"
    }
  };
  T.uk = {
      nav: [["shared.html", "Місце в гелікоптері"], ["private.html", "Приватний гелікоптер"], ["transfers.html", "Трансфери"], ["special.html", "Особливі польоти"], ["safety.html", "Безпека"], ["faq.html", "Питання"]],
      contact: "Контакти", book: "Забронювати", menu: "Меню", allServices: "Усі послуги BaliLocal",
      min: "хв", minutes: "хвилин", from: "від", perSeat: "за місце", perHeli: "за гелікоптер", onRequest: "Ціна на запит",
      shared: "Місце в гелікоптері", private: "Приватний гелікоптер", transfer: "Трансфер",
      details: "Детальніше", pad: "Виліт", upTo4: "до 4 пасажирів",
      hello: "Вітаю! Хочу забронювати політ: ",
      helloGeneric: "Вітаю! Хочу забронювати політ на гелікоптері над Балі.",
      wa: "Написати у WhatsApp", tg: "Написати в Telegram",
      seeAll: "Усі маршрути", see: "Що побачите", included: "Що входить", duration: "Тривалість", price: "Ціна",
      inc: ["Політ з ліцензованим пілотом", "Інструктаж з безпеки перед вильотом", "Навушники з внутрішнім зв'язком", "Фото й відео на свій телефон з вікна", "Трансфер з готелю на запит (за 2 дні)"],
      bookNote: "Оплата й деталі в переписці. Погана погода: перенесення або повне повернення.",
      ftAbout: "BaliLocal: сервіс для мандрівників на Балі. Польоти виконують наші партнери-оператори з власними гелікоптерами та ліцензованими пілотами.",
      ftFlights: "Польоти", ftInfo: "Корисне", ftLicence: "Права на Балі", ftPhotos: "Фото: партнери-оператори BaliLocal",
      other: "Інші маршрути", notFound: "Маршрут не знайдено",
      formOther: "Інший маршрут / ще не знаю", formDate: "Дата", formPeople: "Гостей", formHotel: "Готель"
  };
  T.id = {
      nav: [["shared.html", "Kursi di helikopter"], ["private.html", "Helikopter privat"], ["transfers.html", "Transfer"], ["special.html", "Penerbangan spesial"], ["safety.html", "Keselamatan"], ["faq.html", "FAQ"]],
      contact: "Kontak", book: "Booking", menu: "Menu", allServices: "Semua layanan BaliLocal",
      min: "mnt", minutes: "menit", from: "mulai", perSeat: "per kursi", perHeli: "per helikopter", onRequest: "Harga sesuai permintaan",
      shared: "Kursi di helikopter", private: "Helikopter privat", transfer: "Transfer",
      details: "Detail", pad: "Berangkat dari", upTo4: "maksimal 4 penumpang",
      hello: "Halo! Saya ingin booking penerbangan: ",
      helloGeneric: "Halo! Saya ingin booking tur helikopter di Bali.",
      wa: "Chat via WhatsApp", tg: "Chat via Telegram",
      seeAll: "Semua rute", see: "Yang akan dilihat", included: "Sudah termasuk", duration: "Durasi", price: "Harga",
      inc: ["Penerbangan dengan pilot berlisensi", "Briefing keselamatan sebelum lepas landas", "Headset dengan interkom", "Foto dan video dengan ponsel Anda sendiri", "Antar-jemput hotel sesuai permintaan (2 hari sebelumnya)"],
      bookNote: "Pembayaran dan detail lewat chat. Cuaca buruk: jadwal ulang atau uang kembali penuh.",
      ftAbout: "BaliLocal adalah layanan untuk wisatawan di Bali. Penerbangan dilakukan oleh mitra operator kami dengan helikopter sendiri dan pilot berlisensi.",
      ftFlights: "Penerbangan", ftInfo: "Info", ftLicence: "SIM di Bali", ftPhotos: "Foto: mitra operator BaliLocal",
      other: "Rute lainnya", notFound: "Rute tidak ditemukan",
      formOther: "Rute lain / belum tahu", formDate: "Tanggal", formPeople: "Jumlah tamu", formHotel: "Hotel"
  };
  T.tr = {
      nav: [["shared.html", "Koltuk satın al"], ["private.html", "Özel helikopter"], ["transfers.html", "Transfer"], ["special.html", "Özel günler"], ["safety.html", "Güvenlik"], ["faq.html", "Sorular"]],
      contact: "İletişim", book: "Rezervasyon", menu: "Menü", allServices: "Tüm BaliLocal hizmetleri",
      min: "dk", minutes: "dakika", from: "Başlangıç", perSeat: "kişi başı", perHeli: "helikopter başına", onRequest: "Fiyatı sorun",
      shared: "Paylaşımlı uçuş", private: "Özel helikopter", transfer: "Transfer",
      details: "Ayrıntılar", pad: "Kalkış", upTo4: "en fazla 4 yolcu",
      hello: "Merhaba! Uçuş rezervasyonu yapmak istiyorum: ",
      helloGeneric: "Merhaba! Bali üzerinde helikopter turu için rezervasyon yapmak istiyorum.",
      wa: "WhatsApp’tan yazın", tg: "Telegram’dan yazın",
      seeAll: "Tüm rotalar", see: "Neler göreceksiniz", included: "Fiyata dahil", duration: "Süre", price: "Fiyat",
      inc: ["Lisanslı pilotla uçuş", "Kalkıştan önce güvenlik bilgilendirmesi", "İç hatlı kulaklık", "Kendi telefonunuzla fotoğraf ve video", "İsterseniz otelden alma (2 gün önceden)"],
      bookNote: "Ödeme ve ayrıntılar sohbette konuşulur. Hava kötüyse başka saat ya da tam iade.",
      ftAbout: "BaliLocal, Bali’ye gelenlere hizmet verir. Uçuşları kendi helikopterleri ve lisanslı pilotları olan iş ortaklarımız yapar.",
      ftFlights: "Uçuşlar", ftInfo: "Bilgi", ftLicence: "Bali’de ehliyet", ftPhotos: "Fotoğraflar: BaliLocal iş ortakları",
      other: "Diğer rotalar", notFound: "Rota bulunamadı",
      formOther: "Başka bir rota / henüz karar vermedim", formDate: "Tarih", formPeople: "Kişi sayısı", formHotel: "Otel"
  };
  T.zh = {
      nav: [["shared.html", "拼座"], ["private.html", "包机"], ["transfers.html", "接送"], ["special.html", "特别飞行"], ["safety.html", "安全须知"], ["faq.html", "常见问题"]],
      contact: "联系", book: "预订", menu: "菜单", allServices: "BaliLocal 全部服务",
      min: "分钟", minutes: "分钟", from: "起价", perSeat: "每座", perHeli: "每架", onRequest: "价格请咨询",
      shared: "拼座", private: "包机", transfer: "接送",
      details: "查看详情", pad: "起飞地点", upTo4: "最多 4 位乘客",
      hello: "你好！我想预订直升机：",
      helloGeneric: "你好！我想预订巴厘岛直升机观光。",
      wa: "WhatsApp 联系", tg: "Telegram 联系",
      seeAll: "全部航线", see: "沿途看点", included: "费用包含", duration: "时长", price: "价格",
      inc: ["持照飞行员执飞", "起飞前安全说明", "带通话功能的耳机", "可用自己的手机拍照和录像", "酒店接送（提前 2 天预约）"],
      bookNote: "付款和细节在聊天里确认。天气不好可改期或全额退款。",
      ftAbout: "BaliLocal 为来巴厘岛的旅客提供服务。飞行由合作运营方执行，使用自有直升机，飞行员持有执照。",
      ftFlights: "飞行", ftInfo: "实用信息", ftLicence: "巴厘岛驾照", ftPhotos: "图片：BaliLocal 合作运营方",
      other: "其他航线", notFound: "没有找到这条航线",
      formOther: "其他航线 / 还没决定", formDate: "日期", formPeople: "人数", formHotel: "酒店"
  };
  var t = T[L];
  function tx(o) { return !o ? "" : (o[L] || o.ru || o.en || ""); }

  /* ---------- форматирование ---------- */
  function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, L === "id" || L === "tr" ? "." : (L === "en" || L === "zh" ? "," : " ")); }
  function usd(n) { return H.usdRate && L !== "id" ? "≈ $" + fmt(Math.round(n / H.usdRate)) : ""; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function typeName(r) { return r.type === "private" ? t.private : r.type === "transfer" ? t.transfer : t.shared; }
  function priceHTML(r, big) {
    if (!r.price) return '<span class="price ask">' + t.onRequest + "</span>";
    var per = r.per === "heli" ? t.perHeli : t.perSeat;
    return '<span class="price' + (big ? " big" : "") + '">' + (r.priceFrom || r.type === "private" ? '<small>' + t.from + " </small>" : "") +
      fmt(r.price) + ' <small>IDR</small></span><span class="per">' + per + (usd(r.price) ? " · " + usd(r.price) : "") + "</span>";
  }
  function bookText(r) {
    /* Turkish and Chinese visitors: we read English, so the English text goes along with theirs */
    return L === "zh" || L === "tr" ? bookIn(r, t, L) + " / " + bookIn(r, T.en, "en") : bookIn(r, t, L);
  }
  function bookIn(r, t, l) {
    var tx = function (o) { return !o ? "" : (o[l] || o.en || ""); };
    var typeName = function (r) { return r.type === "private" ? t.private : r.type === "transfer" ? t.transfer : t.shared; };
    if (!r) return t.helloGeneric;
    if (r.type === "transfer") return t.hello + tx(r.title);
    var parts = [typeName(r)];
    if (r.minutes) parts.push(r.minutes + " " + t.minutes);
    if (r.type !== "private") parts.push(tx(r.title));
    return t.hello + parts.join(", ");
  }
  function waLink(text) { return "https://wa.me/" + H.phone + "?text=" + encodeURIComponent(text || t.helloGeneric); }
  function tgLink() { var u = String(H.telegram || ""); return "https://t.me/" + u.replace(/^@/, ""); }
  function img(name, alt, sizes, eager) {
    var p = "/helicopter/images/" + name;
    return '<img src="' + p + '-s.webp" srcset="' + p + "-s.webp 800w, " + p + '-l.webp 1600w" sizes="' + (sizes || "(max-width:700px) 100vw, 33vw") +
      '" alt="' + esc(alt || "") + '"' + (eager ? ' fetchpriority="high"' : ' loading="lazy"') + ' decoding="async" width="800" height="533">';
  }
  function byId(id) { for (var i = 0; i < H.routes.length; i++) if (H.routes[i].id === id) return H.routes[i]; return null; }
  var ICON = {
    wa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.9 11.9 0 0 0 4.6 4c1.7.7 2.3.8 3.2.7.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z"/></svg>',
    tg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21.9 4.3 18.7 19.4c-.2 1-.9 1.3-1.7.8l-4.8-3.5-2.3 2.2c-.3.3-.5.5-1 .5l.3-4.9 8.9-8c.4-.3-.1-.5-.6-.2L6.5 13.2 1.8 11.7c-1-.3-1-1 .2-1.5l18.5-7.1c.9-.3 1.6.2 1.4 1.2Z"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M5 12h14M13 6l6 6-6 6"/></svg>',
    clock: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 7v5l3 2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
    pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.6" d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>'
  };
  window.HELI_UI = { t: t, L: L, fmt: fmt, usd: usd, waLink: waLink, tgLink: tgLink, bookText: bookText, byId: byId, img: img, ICON: ICON, tx: tx, BASE: BASE };

  /* ---------- шапка ---------- */
  var here = location.pathname.split("/").pop() || "index.html";
  var langs = [["en", "EN"], ["ru", "RU"], ["uk", "UA"], ["id", "ID"], ["tr", "TR"], ["zh", "中文"]].map(function (l) {
    return '<a href="' + BASE[l[0]] + (here === "index.html" ? "" : here) + '" hreflang="' + l[0] + '" lang="' + l[0] + '"' + (l[0] === L ? ' aria-current="true"' : "") + ">" + l[1] + "</a>";
  }).join("");
  /* same menu as the rest of gobalilocal.com (services first; licence and helicopter live inside Services) */
  var SITE_NAV = {"ru": {"nav": [["/ru/services/", "Услуги"], ["/ru/guides/", "Статьи"], ["/ru/faq/", "Вопросы"], ["/ru/about/", "О нас"], ["/ru/contact/", "Контакты"]], "write": "Написать"}, "en": {"nav": [["/services/", "Services"], ["/guides/", "Guides"], ["/faq/", "FAQ"], ["/about/", "About"], ["/contact/", "Contact"]], "write": "Message us"}, "uk": {"nav": [["/uk/services/", "Послуги"], ["/uk/guides/", "Статті"], ["/uk/faq/", "Питання"], ["/uk/about/", "Про нас"], ["/uk/contact/", "Контакти"]], "write": "Написати"}, "id": {"nav": [["/id/services/", "Layanan"], ["/id/guides/", "Artikel"], ["/id/faq/", "FAQ"], ["/id/about/", "Tentang"], ["/id/contact/", "Kontak"]], "write": "Hubungi kami"}, "tr": {"nav": [["/tr/services/", "Hizmetler"], ["/tr/guides/", "Rehber"], ["/tr/faq/", "Sorular"], ["/tr/about/", "Hakkımızda"], ["/tr/contact/", "İletişim"]], "write": "Bize yazın"}, "zh": {"nav": [["/zh/services/", "服务"], ["/zh/guides/", "指南"], ["/zh/faq/", "常见问题"], ["/zh/about/", "关于我们"], ["/zh/contact/", "联系"]], "write": "发消息"}}[L];
  var navLinks = SITE_NAV.nav.map(function (n) { return '<a href="' + n[0] + '">' + n[1] + "</a>"; }).join("");
  var hdr = document.getElementById("hdr");
  if (hdr) {
    hdr.className = "hdr site" + (document.body.classList.contains("on-dark") ? " over" : "");
    hdr.innerHTML = '<div class="wrap">' +
      '<a class="logo" href="' + SITE[L] + '" aria-label="BaliLocal"><i></i>BaliLocal</a>' +
      '<nav class="nav" id="nav" aria-label="' + t.menu + '">' + navLinks +
      '<div class="nav-extra"><div class="lang">' + langs + '</div></div></nav>' +
      '<div class="lang top">' + langs + "</div>" +
      '<a class="btn red sm hide-m" href="' + SITE_NAV.nav[4][0] + '#chat">' + SITE_NAV.write + "</a>" +
      '<button class="burger" aria-expanded="false" aria-controls="nav" aria-label="' + t.menu + '"><span></span></button></div>';
    var burger = hdr.querySelector(".burger");
    burger.addEventListener("click", function () {
      var open = hdr.classList.toggle("open");
      burger.setAttribute("aria-expanded", open ? "true" : "false");
      document.body.classList.toggle("lock", open);
    });
    hdr.querySelectorAll(".lang a").forEach(function (a) {
      a.addEventListener("click", function () { try { localStorage.setItem("lang", a.getAttribute("hreflang")); localStorage.setItem("langHint", "no"); } catch (e) {} });
    });
    hdr.querySelectorAll(".nav a").forEach(function (a) { a.addEventListener("click", function () { hdr.classList.remove("open"); document.body.classList.remove("lock"); }); });
    var onScroll = function () { hdr.classList.toggle("scrolled", window.scrollY > 40); };
    window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
  }

  /* ---------- подвал ---------- */
  var ftr = document.getElementById("ftr");
  if (ftr) {
    ftr.className = "ftr";
    ftr.innerHTML = '<div class="wrap"><div class="cols">' +
      '<div><a class="logo" href="' + BASE[L] + '"><i></i>BaliLocal<span>Sky</span></a><p>' + t.ftAbout + '</p>' +
      '<div class="btns"><a class="btn wa sm" href="' + waLink() + '" target="_blank" rel="noopener">' + ICON.wa + "WhatsApp</a>" +
      '<a class="btn tg sm" href="' + tgLink() + '" target="_blank" rel="noopener">' + ICON.tg + "Telegram</a></div></div>" +
      "<div><h4>" + t.ftFlights + "</h4><ul>" + t.nav.slice(0, 4).map(function (n) { return '<li><a href="' + BASE[L] + n[0] + '">' + n[1] + "</a></li>"; }).join("") + "</ul></div>" +
      "<div><h4>" + t.ftInfo + "</h4><ul>" + t.nav.slice(4).map(function (n) { return '<li><a href="' + BASE[L] + n[0] + '">' + n[1] + "</a></li>"; }).join("") +
      '<li><a href="' + BASE[L] + 'contact.html">' + t.contact + "</a></li></ul></div>" +
      "<div><h4 lang=\"en\">BaliLocal</h4><ul><li><a href=\"" + SITE[L] + '">' + t.allServices + '</a></li><li><a href="' + LICENCE[L] + '">' + t.ftLicence + "</a></li></ul></div>" +
      '</div><div class="legal"><span>© BaliLocal · <button type="button" class="linkbtn" data-stats-choice>' + { ru: "Настройки статистики", uk: "Налаштування статистики", en: "Statistics choice", id: "Pilihan statistik", tr: "İstatistik tercihi", zh: "统计设置" }[L] + '</button></span><span>' + t.ftPhotos + "</span></div></div>";
  }

  /* ---------- плавающая кнопка WhatsApp ---------- */
  var pageRoute = document.body.getAttribute("data-route");
  var fab = document.createElement("a");
  fab.className = "fab"; fab.target = "_blank"; fab.rel = "noopener";
  fab.href = waLink(bookText(pageRoute ? byId(pageRoute) : null));
  fab.setAttribute("aria-label", t.wa); fab.innerHTML = ICON.wa;
  document.body.appendChild(fab);

  /* ---------- кнопки с data-book: WhatsApp с готовым текстом ---------- */
  document.querySelectorAll("[data-book]").forEach(function (a) {
    var r = byId(a.getAttribute("data-book"));
    a.href = waLink(bookText(r)); a.target = "_blank"; a.rel = "noopener";
  });
  document.querySelectorAll("[data-book-text]").forEach(function (a) {
    a.href = waLink(t.hello + a.getAttribute("data-book-text")); a.target = "_blank"; a.rel = "noopener";
  });
  document.querySelectorAll("[data-tg]").forEach(function (a) { a.href = tgLink(); a.target = "_blank"; a.rel = "noopener"; });

  /* ---------- карточки маршрутов ---------- */
  function card(r) {
    var url = r.type === "transfer" ? waLink(bookText(r)) : BASE[L] + "tour-" + r.id + ".html";
    var ext = r.type === "transfer" ? ' target="_blank" rel="noopener"' : "";
    return '<article class="rcard" data-reveal>' +
      '<a class="ph" href="' + url + '"' + ext + ' tabindex="-1" aria-hidden="true">' + img(r.img, tx(r.title)) +
      '<span class="tag">' + typeName(r) + "</span>" + (r.minutes ? '<span class="dur">' + ICON.clock + r.minutes + " " + t.min + "</span>" : "") + "</a>" +
      '<div class="body"><h3><a href="' + url + '"' + ext + '>' + esc(tx(r.title)) + "</a></h3><p>" + esc(tx(r.short)) + "</p>" +
      '<div class="foot"><div>' + priceHTML(r) + '</div><a class="go" href="' + url + '"' + ext + ' aria-label="' + t.details + ": " + esc(tx(r.title)) + '">' + ICON.arrow + "</a></div></div></article>";
  }
  document.querySelectorAll("[data-routes]").forEach(function (box) {
    var f = box.getAttribute("data-routes"), list;
    if (f === "featured") list = H.routes.filter(function (r) { return r.featured; });
    else if (f.indexOf("except:") === 0) { var ex = f.slice(7), cur = byId(ex), ty = cur ? cur.type : "shared"; list = H.routes.filter(function (r) { return r.type === ty && r.id !== ex; }).slice(0, 3); }
    else list = H.routes.filter(function (r) { return r.type === f; });
    box.innerHTML = list.map(card).join("");
  });
  /* «от» цены для двух больших карточек */
  document.querySelectorAll("[data-min-price]").forEach(function (el) {
    var type = el.getAttribute("data-min-price");
    var ps = H.routes.filter(function (r) { return r.type === type && r.price; }).map(function (r) { return r.price; });
    el.innerHTML = ps.length ? t.from + " " + fmt(Math.min.apply(null, ps)) + " IDR" : t.onRequest;
  });

  /* ---------- страница маршрута ---------- */
  var tourBox = document.getElementById("tour");
  if (tourBox && pageRoute) {
    var r = byId(pageRoute);
    if (!r) { tourBox.innerHTML = "<p>" + t.notFound + "</p>"; }
    else {
      var pts = (r.points && (r.points[L] || r.points.ru)) || [];
      var gal = (r.gallery || []).map(function (g) { return '<figure data-reveal>' + img(g, tx(r.title), "(max-width:700px) 100vw, 33vw") + "</figure>"; }).join("");
      var set = function (sel, html) { var el = tourBox.querySelector(sel); if (el) el.innerHTML = html; };
      set("[data-t=hero-img]", img(r.img, tx(r.title), "100vw", true));
      set("[data-t=type]", typeName(r));
      set("[data-t=facts]",
        '<div><span>' + t.duration + "</span><b>" + ICON.clock + r.minutes + " " + t.minutes + "</b></div>" +
        '<div><span>' + t.price + "</span><b>" + (r.price ? fmt(r.price) + " IDR" : t.onRequest) + "</b><em>" + (r.price ? (r.per === "heli" ? t.perHeli : t.perSeat) + (usd(r.price) ? " · " + usd(r.price) : "") : "") + "</em></div>" +
        '<div><span>' + t.pad + "</span><b>" + ICON.pin + esc(tx(H.pads[r.pad])) + "</b></div>" +
        '<div><span>' + typeName(r) + "</span><b>" + t.upTo4 + "</b></div>");
      set("[data-t=text]", esc(tx(r.text) || tx(r.short)));
      set("[data-t=points]", pts.map(function (p, i) { return '<li data-reveal><span>' + String(i + 1).padStart(2, "0") + "</span>" + esc(p) + "</li>"; }).join(""));
      set("[data-t=inc]", t.inc.map(function (p) { return "<li>" + esc(p) + "</li>"; }).join(""));
      set("[data-t=price]", priceHTML(r, true));
      set("[data-t=gallery]", gal);
      if (!gal) { var g = tourBox.querySelector("[data-t=gallery]"); if (g) g.remove(); }
    }
  }

  /* ---------- форма бронирования: открывает WhatsApp с готовым текстом ---------- */
  var form = document.getElementById("bookform");
  if (form) {
    var sel = form.querySelector("[name=route]");
    var groups = { shared: t.shared, private: t.private, transfer: t.transfer };
    Object.keys(groups).forEach(function (g) {
      var og = document.createElement("optgroup"); og.label = groups[g];
      H.routes.filter(function (r) { return r.type === g; }).forEach(function (r) {
        var o = document.createElement("option"); o.value = r.id;
        o.textContent = tx(r.title) + (r.minutes ? ", " + r.minutes + " " + t.min : "") + (r.price ? " · " + fmt(r.price) + " IDR" : "");
        og.appendChild(o);
      });
      sel.appendChild(og);
    });
    var other = document.createElement("option"); other.value = ""; other.textContent = t.formOther; sel.appendChild(other);
    var want = new URLSearchParams(location.search).get("route"); if (want && byId(want)) sel.value = want;
    var d = form.querySelector("[name=date]"); if (d) d.min = new Date().toISOString().slice(0, 10);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var r = byId(sel.value), f = form.elements;
      var lines = [bookText(r)];
      if (f.date.value) lines.push(t.formDate + ": " + f.date.value.split("-").reverse().join("."));
      if (f.people.value) lines.push(t.formPeople + ": " + f.people.value);
      if (f.hotel && f.hotel.value.trim()) lines.push(t.formHotel + ": " + f.hotel.value.trim());
      if (f.note && f.note.value.trim()) lines.push(f.note.value.trim());
      window.open(waLink(lines.join("\n")), "_blank", "noopener");
    });
  }

  /* ---------- появление блоков при скролле ---------- */
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var rev = document.querySelectorAll("[data-reveal]");
  if (!reduce && "IntersectionObserver" in window) {
    doc.classList.add("js-reveal");
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    rev.forEach(function (el, i) { el.style.setProperty("--d", (i % 4) * 70 + "ms"); io.observe(el); });
  }

  /* ---------- вертолёт за курсором (только компьютер) ---------- */
  var fine = window.matchMedia("(hover: hover) and (pointer: fine) and (min-width: 900px)").matches;
  if (fine && !reduce) {
    var heli = document.createElement("div");
    heli.className = "heli"; heli.setAttribute("aria-hidden", "true");
    heli.innerHTML =
      '<div class="heli-shadow"></div><div class="heli-body"><svg viewBox="-60 -60 120 120" width="110" height="110">' +
      '<defs><radialGradient id="hg" cx=".38" cy=".3" r=".75"><stop offset="0" stop-color="#ff5a5f"/><stop offset="1" stop-color="#a10f1a"/></radialGradient>' +
      '<linearGradient id="hc" x1="0" x2="1"><stop offset="0" stop-color="#cfe9ff"/><stop offset="1" stop-color="#5aa9e6"/></linearGradient></defs>' +
      /* хвостовая балка, стабилизатор, хвостовой винт */
      '<path d="M-10 -3 L-46 -1.2 L-46 1.2 L-10 3 Z" fill="#a10f1a"/><path d="M-44 -1 L-50 -8 L-47 -8 L-40 -1 Z M-44 1 L-50 8 L-47 8 L-40 1 Z" fill="#7d0b14"/>' +
      '<g class="tail-rotor"><rect x="-50.5" y="-9" width="2.2" height="18" rx="1.1" fill="#1b2430" opacity=".8"/></g>' +
      /* лыжи */
      '<rect x="-16" y="-15.5" width="36" height="2.4" rx="1.2" fill="#2c3a48"/><rect x="-16" y="13.1" width="36" height="2.4" rx="1.2" fill="#2c3a48"/>' +
      '<rect x="-9" y="-14" width="1.6" height="5" fill="#2c3a48"/><rect x="9" y="-14" width="1.6" height="5" fill="#2c3a48"/><rect x="-9" y="9" width="1.6" height="5" fill="#2c3a48"/><rect x="9" y="9" width="1.6" height="5" fill="#2c3a48"/>' +
      /* фюзеляж и остекление */
      '<path d="M-14 0 C-14 -9 -4 -11.5 6 -11.5 C17 -11.5 25 -6 25 0 C25 6 17 11.5 6 11.5 C-4 11.5 -14 9 -14 0 Z" fill="url(#hg)"/>' +
      '<path d="M10 -9.5 C19 -8.5 24.5 -4.5 24.5 0 C24.5 4.5 19 8.5 10 9.5 C12.5 4 12.5 -4 10 -9.5 Z" fill="url(#hc)"/>' +
      '<path d="M-2 -6 C4 -8 8 -8 9 -7" stroke="#fff" stroke-opacity=".5" stroke-width="1.6" fill="none" stroke-linecap="round"/>' +
      /* несущий винт: размытый диск и две лопасти */
      '<g class="rotor"><circle cx="0" cy="0" r="46" fill="#1b2430" opacity=".07"/><circle cx="0" cy="0" r="46" fill="none" stroke="#1b2430" stroke-opacity=".12"/>' +
      '<path d="M-47 -1.3 L47 -1.3 L47 1.3 L-47 1.3 Z" fill="#1b2430" opacity=".85"/><path d="M-1.3 -47 L1.3 -47 L1.3 47 L-1.3 47 Z" fill="#1b2430" opacity=".25"/></g>' +
      '<circle cx="0" cy="0" r="3.4" fill="#1b2430"/></svg></div>';
    document.body.appendChild(heli);
    var body = heli.querySelector(".heli-body"), shadow = heli.querySelector(".heli-shadow");
    var mx = innerWidth / 2, my = innerHeight / 2, x = mx, y = my, vx = 0, vy = 0;
    var ang = 0, bank = 0, pitch = 0, seen = false, tt = 0;
    document.addEventListener("mousemove", function (e) {
      mx = e.clientX - 30; my = e.clientY - 85;            // держится чуть позади и выше курсора
      if (!seen) { seen = true; x = mx; y = my; heli.classList.add("on"); }
    }, { passive: true });
    document.addEventListener("mouseleave", function () { heli.classList.remove("on"); });
    document.addEventListener("mouseenter", function () { if (seen) heli.classList.add("on"); });
    var last = performance.now();
    (function loop(now) {
      var dt = Math.min(48, now - last) / 16.67; last = now; tt += dt;
      /* пружина с затуханием: инерция и задержка */
      vx += (mx - x) * 0.012 * dt; vy += (my - y) * 0.012 * dt;
      vx *= Math.pow(0.88, dt); vy *= Math.pow(0.88, dt);
      x += vx * dt; y += vy * dt;
      var sp = Math.sqrt(vx * vx + vy * vy);
      if (sp > 0.6) {                                        // разворот носом по курсу
        var target = Math.atan2(vy, vx) * 180 / Math.PI;
        var diff = ((target - ang + 540) % 360) - 180;
        ang += diff * Math.min(1, 0.08 * dt);
        bank += ((Math.max(-1, Math.min(1, diff / 60)) * 28) - bank) * 0.1 * dt;   // крен в поворот
      } else { bank += (0 - bank) * 0.06 * dt; }
      pitch += (Math.min(sp, 14) * 1.6 - pitch) * 0.1 * dt;  // наклон носом вниз при разгоне
      var bob = Math.sin(tt * 0.05) * 2.2;                   // зависание
      heli.style.transform = "translate3d(" + x.toFixed(1) + "px," + (y + bob).toFixed(1) + "px,0)";
      body.style.transform = "rotate(" + ang.toFixed(1) + "deg) rotateX(" + bank.toFixed(1) + "deg) rotateY(" + (-pitch).toFixed(1) + "deg)";
      shadow.style.transform = "translate(" + (14 + sp).toFixed(1) + "px," + (22 + sp).toFixed(1) + "px) rotate(" + ang.toFixed(1) + "deg) scale(" + (1 - Math.min(sp, 14) * 0.01).toFixed(3) + ")";
      requestAnimationFrame(loop);
    })(last);
  }
})();
