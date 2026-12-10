const service = require("../services/addressService");
const asyncHandler = require("../utils/asyncHandler");

const list = asyncHandler(async (req, res) => {
    const addresses = await service.listAddresses(req.user._id);
    res.json({ success: true, addresses });
});
const create = asyncHandler(async (req, res) => {
    const address = await service.createAddress(req.user._id, req.body);
    res.status(201).json({ success: true, address });
});
const update = asyncHandler(async (req, res) => {
    const address = await service.updateAddress(req.user._id, req.params.id, req.body);
    res.json({ success: true, address });
});
const remove = asyncHandler(async (req, res) => {
    await service.deleteAddress(req.user._id, req.params.id);
    res.json({ success: true, message: "Address deleted" });
});

module.exports = { list, create, update, remove };
