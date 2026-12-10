const service = require("../services/brandService");
const asyncHandler = require("../utils/asyncHandler");

const list = asyncHandler(async (req, res) => {
    const brands = await service.listBrands();
    res.json({ success: true, count: brands.length, brands });
});
const getOne = asyncHandler(async (req, res) => {
    const brand = await service.getBrand(req.params.id);
    res.json({ success: true, brand });
});
const create = asyncHandler(async (req, res) => {
    const brand = await service.createBrand(req.body);
    res.status(201).json({ success: true, brand });
});
const update = asyncHandler(async (req, res) => {
    const brand = await service.updateBrand(req.params.id, req.body);
    res.json({ success: true, brand });
});
const remove = asyncHandler(async (req, res) => {
    await service.deleteBrand(req.params.id);
    res.json({ success: true, message: "Brand deleted" });
});

module.exports = { list, getOne, create, update, remove };
