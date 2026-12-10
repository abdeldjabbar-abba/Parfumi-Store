const mongoose = require("mongoose");
const crypto = require("crypto");
const Cart = require("../models/Cart");
const CartItem = require("../models/CartItem");
const Address = require("../models/Address");
const Product = require("../models/Product");
const Order = require("../models/Order");
const OrderItem = require("../models/OrderItem");
const AppError = require("../utils/appError");

const makeOrderNumber = () => `PAR-${Date.now()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

const checkout = async (userId, { address_id, customer_note = "" }) => {
    const session = await mongoose.startSession();
    let createdOrder;

    try {
        await session.withTransaction(async () => {
            const address = await Address.findOne({ _id: address_id, user_id: userId }).session(session);
            if (!address) throw new AppError("Please select one of your saved addresses", 400);

            const cart = await Cart.findOne({ user_id: userId }).session(session);
            if (!cart) throw new AppError("Your cart is empty", 400);

            const cartItems = await CartItem.find({ cart_id: cart._id }).session(session);
            if (!cartItems.length) throw new AppError("Your cart is empty", 400);

            const orderLines = [];
            let subtotal = 0;

            for (const item of cartItems) {
                const product = await Product.findOne({
                    _id: item.product_id,
                    is_active: true,
                    stock_quantity: { $gte: item.quantity },
                }).session(session);

                if (!product) {
                    throw new AppError("A product is unavailable or has insufficient stock. Please update your cart.", 409);
                }

                const lineTotal = product.price * item.quantity;
                subtotal += lineTotal;

                const stockUpdate = await Product.updateOne(
                    { _id: product._id, stock_quantity: { $gte: item.quantity } },
                    { $inc: { stock_quantity: -item.quantity } },
                    { session }
                );

                if (stockUpdate.modifiedCount !== 1) {
                    throw new AppError(`Insufficient stock for ${product.name}`, 409);
                }

                orderLines.push({
                    product_id: product._id,
                    product_name_snapshot: product.name,
                    sku_snapshot: product.sku,
                    concentration_snapshot: product.concentration,
                    size_ml_snapshot: product.size_ml,
                    unit_price: product.price,
                    quantity: item.quantity,
                    line_total: lineTotal,
                });
            }

            const deliveryFee = Number(process.env.DELIVERY_FEE || 0);
            const [order] = await Order.create([{
                user_id: userId,
                address_id: address._id,
                order_number: makeOrderNumber(),
                status: "pending",
                payment_method: "cash_on_delivery",
                payment_status: "unpaid",
                subtotal,
                delivery_fee: deliveryFee,
                total_amount: subtotal + deliveryFee,
                shipping_address_snapshot: {
                    recipient_name: address.recipient_name,
                    phone: address.phone,
                    wilaya: address.wilaya,
                    city: address.city,
                    street_address: address.street_address,
                    postal_code: address.postal_code,
                    delivery_instructions: address.delivery_instructions,
                },
                customer_note,
            }], { session });

            await OrderItem.insertMany(
                orderLines.map((line) => ({ ...line, order_id: order._id })),
                { session }
            );
            await CartItem.deleteMany({ cart_id: cart._id }, { session });

            createdOrder = order;
        });
    } finally {
        await session.endSession();
    }

    return getOrderForUser(userId, createdOrder._id);
};

const getOrderForUser = async (userId, orderId) => {
    const order = await Order.findOne({ _id: orderId, user_id: userId });
    if (!order) throw new AppError("Order not found", 404);
    const items = await OrderItem.find({ order_id: order._id }).populate("product_id", "image_url");
    return { order, items };
};

const listMyOrders = async (userId) => {
    const orders = await Order.find({ user_id: userId }).sort({ placed_at: -1 });
    return Promise.all(orders.map(async (order) => ({
        order,
        items: await OrderItem.find({ order_id: order._id }).populate("product_id", "image_url"),
    })));
};

const cancelMyOrder = async (userId, orderId) => {
    const session = await mongoose.startSession();
    try {
        await session.withTransaction(async () => {
            const order = await Order.findOne({ _id: orderId, user_id: userId }).session(session);
            if (!order) throw new AppError("Order not found", 404);
            if (!["pending", "accepted"].includes(order.status)) {
                throw new AppError("You can only cancel an order before it is shipped", 409);
            }

            const items = await OrderItem.find({ order_id: order._id }).session(session);
            for (const item of items) {
                await Product.updateOne(
                    { _id: item.product_id },
                    { $inc: { stock_quantity: item.quantity } },
                    { session }
                );
            }

            order.status = "cancelled";
            order.cancelled_at = new Date();
            await order.save({ session });
        });
    } finally {
        await session.endSession();
    }
    return getOrderForUser(userId, orderId);
};

const confirmDelivery = async (userId, orderId) => {
    const order = await Order.findOne({ _id: orderId, user_id: userId });
    if (!order) throw new AppError("Order not found", 404);
    if (order.status !== "shipped") throw new AppError("Only shipped orders can be confirmed as delivered", 409);
    order.status = "delivered";
    order.payment_status = "paid";
    order.delivered_at = new Date();
    await order.save();
    return getOrderForUser(userId, orderId);
};

module.exports = { checkout, getOrderForUser, listMyOrders, cancelMyOrder, confirmDelivery };
