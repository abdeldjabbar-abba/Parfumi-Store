const Brand = require("../models/Brand");
const Product = require("../models/Product");
const AppError = require("../utils/appError");

const listBrands = () => Brand.find({ is_active: true }).sort({ name: 1 });
const getBrand = async (id) => {
    const brand = await Brand.findOne({ _id: id, is_active: true });
    if (!brand) throw new AppError("Brand not found", 404);
    return brand;
};
const createBrand = (data) => Brand.create(data);
const updateBrand = async (id, data) => {
    const allowed = ["name", "description", "logo_url", "country_of_origin", "is_active"];
    const update = Object.fromEntries(Object.entries(data).filter(([key]) => allowed.includes(key)));
    const brand = await Brand.findByIdAndUpdate(id, update, { new: true, runValidators: true });
    if (!brand) throw new AppError("Brand not found", 404);
    return brand;
};
const deleteBrand = async (id) => {
    const linkedProduct = await Product.exists({ brand_id: id });
    if (linkedProduct) throw new AppError("This brand has products. Deactivate it instead.", 409);
    const brand = await Brand.findByIdAndDelete(id);
    if (!brand) throw new AppError("Brand not found", 404);
};

module.exports = { listBrands, getBrand, createBrand, updateBrand, deleteBrand };
