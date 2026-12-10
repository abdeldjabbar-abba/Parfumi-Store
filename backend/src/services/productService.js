const Product = require("../models/Product");
const Brand = require("../models/Brand");
const AppError = require("../utils/appError");

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * List products.
 * - Public callers only ever see active products.
 * - Admin callers (admin: true) see everything by default and can pass
 *   status=active|inactive to narrow it down.
 * - `search` is a partial, case-insensitive match over name, SKU, description,
 *   fragrance family, notes and brand name ("sauv" finds "Sauvage").
 */
const listProducts = async (query, { admin = false } = {}) => {
    const page = Math.max(parseInt(query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(query.limit, 10) || 12, 1), 100);
    const filter = {};

    if (!admin) filter.is_active = true;
    else if (query.status === "active") filter.is_active = true;
    else if (query.status === "inactive") filter.is_active = false;

    if (query.brand) filter.brand_id = query.brand;
    if (query.gender) filter.gender = query.gender;
    if (query.concentration) filter.concentration = query.concentration;
    if (query.family) filter.fragrance_family = new RegExp(`^${escapeRegex(query.family)}$`, "i");

    const min = query.minPrice !== undefined && query.minPrice !== "" ? Number(query.minPrice) : undefined;
    const max = query.maxPrice !== undefined && query.maxPrice !== "" ? Number(query.maxPrice) : undefined;
    if (Number.isFinite(min) || Number.isFinite(max)) {
        filter.price = {};
        if (Number.isFinite(min)) filter.price.$gte = min;
        if (Number.isFinite(max)) filter.price.$lte = max;
    }

    const term = typeof query.search === "string" ? query.search.trim() : "";
    if (term) {
        const rx = new RegExp(escapeRegex(term), "i");
        const brandIds = await Brand.distinct("_id", { name: rx });
        filter.$or = [
            { name: rx },
            { sku: rx },
            { description: rx },
            { fragrance_family: rx },
            { top_notes: rx },
            { middle_notes: rx },
            { base_notes: rx },
        ];
        if (brandIds.length) filter.$or.push({ brand_id: { $in: brandIds } });
    }

    const sortOptions = {
        newest: { created_at: -1 },
        price_asc: { price: 1 },
        price_desc: { price: -1 },
        name: { name: 1 },
    };
    const sort = sortOptions[query.sort] || sortOptions.newest;

    const [products, total] = await Promise.all([
        Product.find(filter).populate("brand_id", "name logo_url").sort(sort).skip((page - 1) * limit).limit(limit),
        Product.countDocuments(filter),
    ]);

    return { products, pagination: { total, page, limit, pages: Math.ceil(total / limit) } };
};

// Values the app needs to build its filter sheet from real data.
const getFilterOptions = async ({ admin = false } = {}) => {
    const match = admin ? {} : { is_active: true };
    const [families, range] = await Promise.all([
        Product.distinct("fragrance_family", { ...match, fragrance_family: { $ne: "" } }),
        Product.aggregate([{ $match: match }, { $group: { _id: null, min: { $min: "$price" }, max: { $max: "$price" } } }]),
    ]);
    return {
        families: families.filter(Boolean).sort((a, b) => a.localeCompare(b)),
        min_price: range[0]?.min ?? 0,
        max_price: range[0]?.max ?? 0,
    };
};

const getProduct = async (id, includeInactive = false) => {
    const filter = { _id: id };
    if (!includeInactive) filter.is_active = true;
    const product = await Product.findOne(filter).populate("brand_id", "name logo_url country_of_origin");
    if (!product) throw new AppError("Product not found", 404);
    return product;
};

const createProduct = async (data) => {
    const brand = await Brand.findOne({ _id: data.brand_id, is_active: true });
    if (!brand) throw new AppError("A valid active brand is required", 400);
    return Product.create(data);
};

const updateProduct = async (id, data) => {
    const allowed = [
        "brand_id", "sku", "name", "description", "concentration", "size_ml",
        "gender", "fragrance_family", "top_notes", "middle_notes", "base_notes",
        "price", "stock_quantity", "image_url", "is_active",
    ];
    const update = Object.fromEntries(Object.entries(data).filter(([key]) => allowed.includes(key)));
    if (update.brand_id) {
        const brand = await Brand.findOne({ _id: update.brand_id, is_active: true });
        if (!brand) throw new AppError("A valid active brand is required", 400);
    }
    const product = await Product.findByIdAndUpdate(id, update, { new: true, runValidators: true })
        .populate("brand_id", "name logo_url");
    if (!product) throw new AppError("Product not found", 404);
    return product;
};

const deactivateProduct = async (id) => {
    const product = await Product.findByIdAndUpdate(id, { is_active: false }, { new: true });
    if (!product) throw new AppError("Product not found", 404);
    return product;
};

module.exports = { listProducts, getFilterOptions, getProduct, createProduct, updateProduct, deactivateProduct };
