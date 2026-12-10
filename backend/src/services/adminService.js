const User = require("../models/User");
const Order = require("../models/Order");
const OrderItem = require("../models/OrderItem");
const Product = require("../models/Product");
const Address = require("../models/Address");
const productService = require("./productService");
const mongoose = require("mongoose");
const AppError = require("../utils/appError");

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const clampLimit = (value, fallback = 20) => Math.min(Math.max(Number(value) || fallback, 1), 500);
const LOW_STOCK_THRESHOLD = 5;

const dashboard = async () => {
    const [customers, products, lowStock, orders, pending, accepted, shipped, revenue] = await Promise.all([
        User.countDocuments({ role: "customer" }),
        Product.countDocuments({ is_active: true }),
        Product.countDocuments({ is_active: true, stock_quantity: { $lte: LOW_STOCK_THRESHOLD } }),
        Order.countDocuments(),
        Order.countDocuments({ status: "pending" }),
        Order.countDocuments({ status: "accepted" }),
        Order.countDocuments({ status: "shipped" }),
        Order.aggregate([
            { $match: { payment_status: "paid" } },
            { $group: { _id: null, total: { $sum: "$total_amount" } } },
        ]),
    ]);

    return {
        customers,
        active_products: products,
        low_stock_products: lowStock,
        total_orders: orders,
        pending_orders: pending,
        accepted_orders: accepted,
        shipped_orders: shipped,
        paid_revenue: revenue[0]?.total || 0,
    };
};

// Per-customer order count and money actually collected (delivered orders).
const orderStatsFor = async (userIds) => {
    if (!userIds.length) return new Map();
    const rows = await Order.aggregate([
        { $match: { user_id: { $in: userIds } } },
        {
            $group: {
                _id: "$user_id",
                orders_count: { $sum: 1 },
                total_spent: { $sum: { $cond: [{ $eq: ["$status", "delivered"] }, "$total_amount", 0] } },
            },
        },
    ]);
    return new Map(rows.map((row) => [String(row._id), row]));
};

const withStats = (user, stats) => {
    const row = stats.get(String(user._id));
    return { ...user, orders_count: row?.orders_count || 0, total_spent: row?.total_spent || 0 };
};

const listUsers = async ({ page = 1, limit = 20, role, search }) => {
    page = Math.max(Number(page) || 1, 1);
    limit = clampLimit(limit);

    const filter = {};
    if (role === "customer" || role === "admin") filter.role = role;
    const term = typeof search === "string" ? search.trim() : "";
    if (term) {
        const rx = new RegExp(escapeRegex(term), "i");
        filter.$or = [{ full_name: rx }, { email: rx }, { phone: rx }];
    }

    const [users, total] = await Promise.all([
        User.find(filter).sort({ created_at: -1 }).skip((page - 1) * limit).limit(limit).lean(),
        User.countDocuments(filter),
    ]);
    const stats = await orderStatsFor(users.map((user) => user._id));

    return {
        users: users.map((user) => withStats(user, stats)),
        pagination: { total, page, limit, pages: Math.ceil(total / limit) },
    };
};

const groupItemsByOrder = (items) => {
    const map = new Map();
    for (const item of items) {
        const key = String(item.order_id);
        if (!map.has(key)) map.set(key, []);
        map.get(key).push(item);
    }
    return map;
};

const getUserDetail = async (id) => {
    const user = await User.findById(id).lean();
    if (!user) throw new AppError("User not found", 404);

    const [addresses, orders, stats] = await Promise.all([
        Address.find({ user_id: user._id }).sort({ is_default: -1, created_at: -1 }),
        Order.find({ user_id: user._id }).sort({ placed_at: -1 }).limit(50),
        orderStatsFor([user._id]),
    ]);
    const items = await OrderItem.find({ order_id: { $in: orders.map((order) => order._id) } });
    const byOrder = groupItemsByOrder(items);

    return {
        user: withStats(user, stats),
        addresses,
        orders: orders.map((order) => ({ order, items: byOrder.get(String(order._id)) || [] })),
    };
};

const setUserStatus = async (id, is_active, actingAdminId) => {
    if (String(id) === String(actingAdminId) && is_active === false) {
        throw new AppError("You cannot deactivate your own account", 400);
    }
    const user = await User.findByIdAndUpdate(id, { is_active }, { new: true }).select("-password_hash");
    if (!user) throw new AppError("User not found", 404);
    return user;
};

// `status` may be a single status or a comma separated list ("shipped,delivered").
const listAllOrders = async ({ status, page = 1, limit = 20 }) => {
    page = Math.max(Number(page) || 1, 1);
    limit = clampLimit(limit);
    const statuses = typeof status === "string" ? status.split(",").map((value) => value.trim()).filter(Boolean) : [];
    const filter = statuses.length ? { status: { $in: statuses } } : {};

    const [orders, total] = await Promise.all([
        Order.find(filter).populate("user_id", "full_name email phone").sort({ placed_at: -1 })
            .skip((page - 1) * limit).limit(limit),
        Order.countDocuments(filter),
    ]);
    const items = await OrderItem.find({ order_id: { $in: orders.map((order) => order._id) } }).populate("product_id", "image_url");
    const byOrder = groupItemsByOrder(items);

    return {
        orders: orders.map((order) => ({ order, items: byOrder.get(String(order._id)) || [] })),
        pagination: { total, page, limit, pages: Math.ceil(total / limit) },
    };
};

const updateOrderStatus = async (orderId, nextStatus, paymentStatus) => {
    const session = await mongoose.startSession();
    try {
        await session.withTransaction(async () => {
            const order = await Order.findById(orderId).session(session);
            if (!order) throw new AppError("Order not found", 404);

            const transitions = {
                pending: ["accepted", "rejected"],
                accepted: ["shipped", "rejected"],
                shipped: [],
                delivered: [],
                rejected: [],
                cancelled: [],
            };

            if (!transitions[order.status]?.includes(nextStatus)) {
                throw new AppError(`Cannot change order from ${order.status} to ${nextStatus}`, 409);
            }

            if (nextStatus === "rejected") {
                const items = await OrderItem.find({ order_id: order._id }).session(session);
                for (const item of items) {
                    await Product.updateOne(
                        { _id: item.product_id },
                        { $inc: { stock_quantity: item.quantity } },
                        { session }
                    );
                }
            }

            order.status = nextStatus;
            if (nextStatus === "accepted") order.accepted_at = new Date();
            if (nextStatus === "shipped") order.shipped_at = new Date();
            if (paymentStatus !== undefined) {
                if (paymentStatus !== "unpaid" && paymentStatus !== "paid") {
                    throw new AppError("Invalid payment status", 400);
                }
                order.payment_status = paymentStatus;
            }
            await order.save({ session });
        });
    } finally {
        await session.endSession();
    }
    const order = await Order.findById(orderId).populate("user_id", "full_name email phone");
    const items = await OrderItem.find({ order_id: orderId }).populate("product_id", "image_url");
    return { order, items };
};

const createAdmin = async ({ full_name, email, password, phone }) => {
    const bcrypt = require("bcryptjs");
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) throw new AppError("Email is already registered", 409);
    const password_hash = await bcrypt.hash(password, 12);
    return User.create({ full_name, email, password_hash, phone, role: "admin" });
};

const listProducts = (query) => productService.listProducts(query, { admin: true });
const getProduct = (id) => productService.getProduct(id, true);
const getFilterOptions = () => productService.getFilterOptions({ admin: true });

module.exports = {
    dashboard, listUsers, getUserDetail, setUserStatus, listAllOrders, updateOrderStatus, createAdmin,
    listProducts, getProduct, getFilterOptions,
};
