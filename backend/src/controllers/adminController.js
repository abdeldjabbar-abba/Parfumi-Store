const service = require("../services/adminService");
const asyncHandler = require("../utils/asyncHandler");
const AppError = require("../utils/appError");

const dashboard = asyncHandler(async (req, res) => {
    const stats = await service.dashboard();
    res.json({ success: true, stats });
});
const users = asyncHandler(async (req, res) => {
    const result = await service.listUsers(req.query);
    res.json({ success: true, ...result });
});
const userDetail = asyncHandler(async (req, res) => {
    const result = await service.getUserDetail(req.params.id);
    res.json({ success: true, ...result });
});
const updateUserStatus = asyncHandler(async (req, res) => {
    if (typeof req.body.is_active !== "boolean") throw new AppError("is_active must be true or false", 400);
    const user = await service.setUserStatus(req.params.id, req.body.is_active, req.user._id);
    res.json({ success: true, user });
});
const orders = asyncHandler(async (req, res) => {
    const result = await service.listAllOrders(req.query);
    res.json({ success: true, ...result });
});
const updateOrder = asyncHandler(async (req, res) => {
    const { status, payment_status } = req.body;
    if (!status) throw new AppError("status is required", 400);
    const result = await service.updateOrderStatus(req.params.id, status, payment_status);
    res.json({ success: true, ...result });
});
const products = asyncHandler(async (req, res) => {
    const result = await service.listProducts(req.query);
    res.json({ success: true, ...result });
});
const product = asyncHandler(async (req, res) => {
    const item = await service.getProduct(req.params.id);
    res.json({ success: true, product: item });
});
const productFilters = asyncHandler(async (req, res) => {
    const options = await service.getFilterOptions();
    res.json({ success: true, ...options });
});
const createAdmin = asyncHandler(async (req, res) => {
    const { full_name, email, password, phone } = req.body;
    if (!full_name || !email || !password || password.length < 8) {
        throw new AppError("Full name, valid email and password of at least 8 characters are required", 400);
    }
    const user = await service.createAdmin({ full_name, email, password, phone });
    res.status(201).json({
        success: true,
        user: { id: user._id, full_name: user.full_name, email: user.email, role: user.role },
    });
});

module.exports = {
    dashboard, users, userDetail, updateUserStatus, orders, updateOrder, createAdmin,
    products, product, productFilters,
};
