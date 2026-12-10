const service = require("../services/productService");
const asyncHandler = require("../utils/asyncHandler");

const list = asyncHandler(async (req, res) => {
    const result = await service.listProducts(req.query);
    res.json({ success: true, ...result });
});
const filters = asyncHandler(async (req, res) => {
    const options = await service.getFilterOptions();
    res.json({ success: true, ...options });
});
const getOne = asyncHandler(async (req, res) => {
    const product = await service.getProduct(req.params.id);
    res.json({ success: true, product });
});
const create = asyncHandler(async (req, res) => {
    const product = await service.createProduct(req.body);
    res.status(201).json({ success: true, product });
});
const update = asyncHandler(async (req, res) => {
    const product = await service.updateProduct(req.params.id, req.body);
    res.json({ success: true, product });
});
const deactivate = asyncHandler(async (req, res) => {
    const product = await service.deactivateProduct(req.params.id);
    res.json({ success: true, message: "Product deactivated", product });
});

module.exports = { list, filters, getOne, create, update, deactivate };
