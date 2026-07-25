// Run with: npm run seed
// Populates the default categories (and a few sample products) required by the brief.
require('dotenv').config();
const mongoose = require('mongoose');
const Category = require('../models/Category');
const Product = require('../models/Product');

const categoriesData = [
  { nameAr: 'غرف النوم', nameEn: 'Bedrooms', slug: 'bedrooms', icon: 'bed', sortOrder: 1 },
  { nameAr: 'غرف المعيشة', nameEn: 'Living Rooms', slug: 'living-rooms', icon: 'sofa', sortOrder: 2 },
  { nameAr: 'غرف الطعام', nameEn: 'Dining Rooms', slug: 'dining-rooms', icon: 'table', sortOrder: 3 },
  { nameAr: 'المكاتب', nameEn: 'Offices', slug: 'offices', icon: 'desk', sortOrder: 4 },
];

async function run() {
  if (!process.env.MONGODB_URI) {
    console.error('MONGODB_URI is not set. Add it to your .env file first.');
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to MongoDB.');

  const categoryDocs = {};
  for (const c of categoriesData) {
    const doc = await Category.findOneAndUpdate({ slug: c.slug }, c, { upsert: true, new: true });
    categoryDocs[c.slug] = doc;
    console.log(`Category ready: ${c.nameAr} (${c.nameEn})`);
  }

  const existingProducts = await Product.countDocuments();
  if (existingProducts === 0) {
    const sampleProducts = [
      {
        nameAr: 'سرير ملكي منجد',
        nameEn: 'Royal Upholstered Bed',
        descriptionAr: 'سرير فاخر بتنجيد يدوي وإطار خشبي متين، متوفر بعدة مقاسات.',
        price: 4800,
        compareAtPrice: 5600,
        category: categoryDocs['bedrooms']._id,
        icon: 'bed',
        featured: true,
      },
      {
        nameAr: 'طقم أريكة مجلس كلاسيكي',
        nameEn: 'Classic Majlis Sofa Set',
        descriptionAr: 'طقم جلسة عربية أصيلة بخامات عالية الجودة وحشوة مريحة.',
        price: 9200,
        category: categoryDocs['living-rooms']._id,
        icon: 'sofa',
        featured: true,
      },
      {
        nameAr: 'طاولة طعام رخامية',
        nameEn: 'Marble Dining Table',
        descriptionAr: 'طاولة طعام بسطح رخامي طبيعي وقاعدة نحاسية فاخرة، تتسع لثمانية أشخاص.',
        price: 6300,
        category: categoryDocs['dining-rooms']._id,
        icon: 'table',
      },
      {
        nameAr: 'مكتب تنفيذي خشبي',
        nameEn: 'Executive Wooden Desk',
        descriptionAr: 'مكتب فاخر بخشب الجوز الطبيعي مع تفاصيل ذهبية.',
        price: 3700,
        category: categoryDocs['offices']._id,
        icon: 'desk',
      },
    ];
    await Product.insertMany(sampleProducts);
    console.log(`Inserted ${sampleProducts.length} sample products.`);
  } else {
    console.log('Products already exist — skipped sample product insert.');
  }

  await mongoose.disconnect();
  console.log('Done.');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
