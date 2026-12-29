const Category = require("../models/Category");

async function listCategories(req, res) {
  const categories = await Category.find({ active: true }).sort({ name: 1 }).lean();
  return res.json({ success: true, categories });
}

module.exports = { listCategories };
