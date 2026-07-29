const mongoose = require('mongoose');

const CategorySchema = new mongoose.Schema(
  {
    nameAr: { type: String, required: true, trim: true },
    nameEn: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    icon: { type: String, default: 'sofa' }, // sofa, bed, table, desk, kids, majlis, lighting, rug, mirror, decor, outdoor, kitchen, wardrobe, tv-unit, misc, shelves
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.models.Category || mongoose.model('Category', CategorySchema);
