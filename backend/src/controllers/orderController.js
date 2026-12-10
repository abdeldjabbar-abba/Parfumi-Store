const service = require("../services/orderService");
const asyncHandler = require("../utils/asyncHandler");

const checkout = asyncHandler(async (req, res) => {
    const result = await service.checkout(req.user._id, req.body);
    res.status(201).json({ success: true, message: "Order placed", ...result });
});
const listMine = asyncHandler(async (req, res) => {
    const orders = await service.listMyOrders(req.user._id);
    res.json({ success: true, orders });
});
const getMine = asyncHandler(async (req, res) => {
    const result = await service.getOrderForUser(req.user._id, req.params.id);
    res.json({ success: true, ...result });
});
const cancel = asyncHandler(async (req, res) => {
    const result = await service.cancelMyOrder(req.user._id, req.params.id);
    res.json({ success: true, message: "Order cancelled", ...result });
});
const confirmDelivery = asyncHandler(async (req, res) => {
    const result = await service.confirmDelivery(req.user._id, req.params.id);
    res.json({ success: true, message: "Delivery confirmed", ...result });
});

module.exports = { checkout, listMine, getMine, cancel, confirmDelivery };
