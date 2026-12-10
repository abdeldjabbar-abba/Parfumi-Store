const Cart = require("../models/Cart");
const CartItem = require("../models/CartItem");
const Product = require("../models/Product");
const AppError = require("../utils/appError");

const getOrCreateCart = async (userId) => {
    let cart = await Cart.findOne({ user_id: userId });
    if (!cart) cart = await Cart.create({ user_id: userId });
    return cart;
};

const getCart = async (userId) => {
    const cart = await getOrCreateCart(userId);
    const items = await CartItem.find({ cart_id: cart._id }).populate({
        path: "product_id",
        select: "name sku price stock_quantity image_url concentration size_ml is_active",
    });
    const validItems = items.filter((item) => item.product_id && item.product_id.is_active);
    const subtotal = validItems.reduce((sum, item) => sum + item.product_id.price * item.quantity, 0);
    // Same fee that checkout applies, so the app can show the real total before ordering.
    const delivery_fee = validItems.length ? Number(process.env.DELIVERY_FEE || 0) : 0;
    return { cart_id: cart._id, items: validItems, subtotal, delivery_fee, total: subtotal + delivery_fee };
};

const addItem = async (userId, productId, quantity) => {
    if (!Number.isInteger(quantity) || quantity < 1) throw new AppError("Quantity must be a positive integer", 400);
    const product = await Product.findOne({ _id: productId, is_active: true });
    if (!product) throw new AppError("Product not found", 404);

    const cart = await getOrCreateCart(userId);
    const item = await CartItem.findOne({ cart_id: cart._id, product_id: productId });
    const nextQuantity = (item ? item.quantity : 0) + quantity;

    if (nextQuantity > product.stock_quantity) throw new AppError("Requested quantity exceeds available stock", 409);

    if (item) {
        item.quantity = nextQuantity;
        await item.save();
        return item;
    }
    return CartItem.create({ cart_id: cart._id, product_id: productId, quantity });
};

const updateItem = async (userId, itemId, quantity) => {
    if (!Number.isInteger(quantity) || quantity < 1) throw new AppError("Quantity must be a positive integer", 400);
    const cart = await getOrCreateCart(userId);
    const item = await CartItem.findOne({ _id: itemId, cart_id: cart._id }).populate("product_id");
    if (!item) throw new AppError("Cart item not found", 404);
    if (!item.product_id || !item.product_id.is_active) throw new AppError("Product is unavailable", 409);
    if (quantity > item.product_id.stock_quantity) throw new AppError("Requested quantity exceeds available stock", 409);
    item.quantity = quantity;
    await item.save();
    return item;
};

const removeItem = async (userId, itemId) => {
    const cart = await getOrCreateCart(userId);
    const result = await CartItem.findOneAndDelete({ _id: itemId, cart_id: cart._id });
    if (!result) throw new AppError("Cart item not found", 404);
};

const clearCart = async (userId) => {
    const cart = await getOrCreateCart(userId);
    await CartItem.deleteMany({ cart_id: cart._id });
};

module.exports = { getCart, addItem, updateItem, removeItem, clearCart };
