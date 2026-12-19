'use strict';
// Заводит примеры объявлений (с меткой «Пример объявления»), чтобы показать, как выглядит каталог.
// Фото: Unsplash License (см. examples/CREDITS.md). Это НЕ реальные объекты.
// Запуск: npm run seed-examples        Удаление всех примеров: npm run seed-examples -- --remove
const fs = require('fs');
const path = require('path');
const { db } = require('../lib/db');
const V = require('../lib/villas');
const images = require('../lib/images');

const DIR = path.join(__dirname, '..', 'examples', 'photos');
const common = 'Пример объявления: фото и описание показывают, как оформляется вилла в каталоге BaliLocal. Объект не продаётся и не сдаётся через нас.';
const commonEn = 'Sample listing: the photos and text show how a villa is presented in the BaliLocal catalogue. This property is not sold or rented through us.';

const EXAMPLES = [
  {
    slug: 'example-ocean-view-villa', deal_type: 'sale', area: 'Улувату', price: 1250000, bedrooms: 4, bathrooms: 4, building_area: 420, land_area: 900,
    ownership: 'leasehold', lease_years: 30, amenities: ['pool', 'furnished', 'internet', 'ac', 'kitchen', 'view', 'parking'],
    title_ru: 'Вилла с панорамой океана на скалах', title_en: 'Clifftop villa with ocean panorama',
    summary_ru: 'Гостиная-павильон со стеклянными стенами от пола до потолка и видом на закат над океаном.',
    summary_en: 'A glass-walled living pavilion with floor-to-ceiling views of the sunset over the ocean.',
    description_ru: `${common}\n\nГлавное пространство - открытый павильон с окнами во всю стену и мягкими диванами вдоль стекла. Отсюда видно океан и закат.\n\n## Что на фото\n- Гостиная-павильон с панорамным остеклением\n- Вид на океан на закате\n- Спальня с большим окном`,
    description_en: `${commonEn}\n\nThe main space is an open pavilion with full-height windows and soft sofas along the glass, looking out to the ocean and the sunset.`,
    sale_terms_ru: 'Пример условий: лизхолд, порядок оплаты и сборы уточняются у нотариуса (PPAT).',
    photos: ['ocean-1', 'ocean-2', 'ocean-3', 'ocean-4', 'ocean-5'],
  },
  {
    slug: 'example-balinese-garden-villa', deal_type: 'sale', area: 'Убуд', price: 780000, bedrooms: 3, bathrooms: 3, building_area: 280, land_area: 600,
    ownership: 'leasehold', lease_years: 28, amenities: ['pool', 'garden', 'furnished', 'internet', 'ac', 'kitchen'],
    title_ru: 'Балийская вилла с бассейном в тропическом саду', title_en: 'Balinese villa with a pool in a tropical garden',
    summary_ru: 'Бассейн среди зелени, спальня под деревянным потолком в балийском стиле и тиковые двери.',
    summary_en: 'A pool among greenery, a bedroom under a Balinese timber ceiling and teak doors.',
    description_ru: `${common}\n\nВилла в традиционном балийском стиле: высокие деревянные потолки, тиковые двери, ручная резьба и сад с бассейном.\n\n## Что на фото\n- Бассейн с шезлонгами в саду\n- Спальня с балдахином\n- Интерьер с балийским декором`,
    description_en: `${commonEn}\n\nA villa in traditional Balinese style: high timber ceilings, teak doors, hand carving and a garden with a pool.`,
    photos: ['garden-1', 'garden-2', 'garden-3', 'garden-4'],
  },
  {
    slug: 'example-jungle-pool-villa', deal_type: 'sale', area: 'Чангу', price: 890000, bedrooms: 3, bathrooms: 3, building_area: 260, land_area: 500,
    ownership: 'leasehold', lease_years: 25, amenities: ['pool', 'garden', 'furnished', 'internet', 'ac', 'parking'],
    title_ru: 'Вилла с бассейном среди тропической зелени', title_en: 'Villa with a pool surrounded by tropical greenery',
    summary_ru: 'Вилла под скатной крышей, бассейн в окружении пальм и сад со всех сторон.',
    summary_en: 'A pitched-roof villa, a pool framed by palms and garden all around.',
    description_ru: `${common}\n\nСъёмка с воздуха показывает, как вилла спрятана в зелени: бассейн вдоль дома, газон и тропические растения вокруг.`,
    description_en: `${commonEn}\n\nThe aerial shots show how the villa is hidden in greenery: a pool along the house, a lawn and tropical plants around it.`,
    photos: ['jungle-1', 'jungle-2'],
  },
  {
    slug: 'example-daybed-garden-villa', deal_type: 'rent', area: 'Семиньяк', price: 6500, rent_period: 'month', min_term: 6, min_term_unit: 'month', bedrooms: 2, bathrooms: 2, building_area: 160,
    amenities: ['pool', 'garden', 'furnished', 'internet', 'ac', 'cleaning'],
    title_ru: 'Вилла с садом, бассейном и дейбедом', title_en: 'Villa with a garden, pool and daybed',
    summary_ru: 'Тихий двор с бассейном, дейбед под навесом и густой сад.',
    summary_en: 'A quiet courtyard with a pool, a shaded daybed and a lush garden.',
    description_ru: `${common}\n\nВнутренний двор с бассейном, дейбедом и садом, закрытым от улицы.`,
    description_en: `${commonEn}\n\nAn inner courtyard with a pool, a daybed and a garden screened from the street.`,
    rent_terms_ru: 'Пример условий: депозит и предоплата обсуждаются с владельцем.',
    photos: ['daybed-1', 'daybed-2', 'daybed-3'],
  },
  {
    slug: 'example-green-retreat-villa', deal_type: 'rent', area: 'Переренан', price: 9800, rent_period: 'month', min_term: 3, min_term_unit: 'month', bedrooms: 4, bathrooms: 4, building_area: 300,
    amenities: ['pool', 'garden', 'furnished', 'internet', 'ac', 'kitchen', 'cleaning', 'parking'],
    title_ru: 'Вилла в зелени с большим бассейном', title_en: 'Villa in the greenery with a large pool',
    summary_ru: 'Дом среди деревьев, бассейн и терраса - вид сверху.',
    summary_en: 'A house among trees, a pool and a terrace, seen from above.',
    description_ru: `${common}\n\nВилла окружена деревьями, у бассейна терраса для отдыха.`,
    description_en: `${commonEn}\n\nThe villa is surrounded by trees, with a lounge terrace by the pool.`,
    photos: ['green-1', 'green-2', 'green-3'],
  },
  {
    slug: 'example-courtyard-villa', deal_type: 'rent', area: 'Санур', price: 7200, rent_period: 'month', min_term: 6, min_term_unit: 'month', bedrooms: 3, bathrooms: 3, building_area: 220,
    amenities: ['pool', 'garden', 'furnished', 'internet', 'ac', 'kitchen'],
    title_ru: 'Вилла с внутренним двором и бассейном', title_en: 'Courtyard villa with a pool',
    summary_ru: 'Бассейн в центре участка, сад и крытые террасы.',
    summary_en: 'A pool at the centre of the plot, a garden and covered terraces.',
    description_ru: `${common}\n\nЗакрытый двор с бассейном в центре, вокруг - сад и террасы.`,
    description_en: `${commonEn}\n\nA private courtyard with a pool at its centre, surrounded by a garden and terraces.`,
    photos: ['court-1', 'court-2', 'court-3'],
  },
];

async function remove() {
  const rows = db.prepare('SELECT id FROM villas WHERE is_example = 1').all();
  for (const r of rows) {
    for (const p of V.photos(r.id)) images.removeFiles(p.file);
    db.prepare('DELETE FROM villas WHERE id = ?').run(r.id);
  }
  console.log(`Удалено примеров: ${rows.length}`);
}

async function seed() {
  let n = 0;
  for (const ex of EXAMPLES) {
    if (db.prepare('SELECT id FROM villas WHERE slug = ?').get(ex.slug)) continue;
    const { data, errors } = V.parseForm({ ...ex, status: 'published', is_example: '1', amenities: ex.amenities });
    if (Object.keys(errors).length) { console.error(ex.slug, errors); continue; }
    const id = V.insert(data);
    let pos = 0;
    for (const name of ex.photos) {
      const r = await images.processUpload(fs.readFileSync(path.join(DIR, name + '.jpg')));
      db.prepare('INSERT INTO photos (villa_id, file, width, height, position, is_cover, original_name, alt_ru, alt_en) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .run(id, r.file, r.width, r.height, pos, pos === 0 ? 1 : 0, name + '.jpg', `${ex.title_ru} - фото ${pos + 1}`, `${ex.title_en} - photo ${pos + 1}`);
      pos++;
    }
    n++;
  }
  console.log(`Добавлено примеров: ${n}`);
}

(process.argv.includes('--remove') ? remove() : seed()).catch((e) => { console.error(e); process.exit(1); });
