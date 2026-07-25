const mongoose = require('mongoose');

const ProductSchema = new mongoose.Schema(
  {
    nameAr: { type: String, required: true, trim: true },
    nameEn: { type: String, trim: true, default: '' },
    descriptionAr: { type: String, default: '' },
    imageUrl: { type: String, default: '' }, // base64 data URL or hosted image URL
    price: { type: Number, required: true, min: 0 }, // stored in SAR
    compareAtPrice: { type: Number, default: null }, // original price, for showing a discount
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
    icon: { type: String, default: 'sofa' },
    inStock: { type: Boolean, default: true },
    featured: { type: Boolean, default: false },
    sku: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.models.Product || mongoose.model('Product', ProductSchema);
