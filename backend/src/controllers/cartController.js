const service = require("../services/cartService");
const asyncHandler = require("../utils/asyncHandler");

const get = asyncHandler(async (req, res) => {
    const cart = await service.getCart(req.user._id);
    res.json({ success: true, cart });
});
const add = asyncHandler(async (req, res) => {
    const { product_id, quantity = 1 } = req.body;
    const item = await service.addItem(req.user._id, product_id, quantity);
    res.status(201).json({ success: true, message: "Item added to cart", item });
});
const update = asyncHandler(async (req, res) => {
    const item = await service.updateItem(req.user._id, req.params.itemId, req.body.quantity);
    res.json({ success: true, item });
});
const remove = asyncHandler(async (req, res) => {
    await service.removeItem(req.user._id, req.params.itemId);
    res.json({ success: true, message: "Item removed" });
});
const clear = asyncHandler(async (req, res) => {
    await service.clearCart(req.user._id);
    res.json({ success: true, message: "Cart cleared" });
});

module.exports = { get, add, update, remove, clear };
