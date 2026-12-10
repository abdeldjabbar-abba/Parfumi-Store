const authService = require("../services/authService");
const asyncHandler = require("../utils/asyncHandler");
const AppError = require("../utils/appError");

const register = asyncHandler(async (req, res) => {
    const { full_name, email, password, phone } = req.body;
    if (!full_name || !email || !password) throw new AppError("Full name, email and password are required", 400);
    if (typeof password !== "string" || password.length < 8) throw new AppError("Password must contain at least 8 characters", 400);
    if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new AppError("A valid email is required", 400);

    const user = await authService.registerUser({ full_name, email, password, phone });
    res.status(201).json({
        success: true,
        message: "Account created successfully",
        user: { id: user._id, full_name: user.full_name, email: user.email, phone: user.phone, role: user.role },
    });
});

const login = asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) throw new AppError("Email and password are required", 400);

    const { user, token } = await authService.loginUser({ email, password });
    res.status(200).json({
        success: true,
        message: "Login successful",
        token,
        user: { id: user._id, full_name: user.full_name, email: user.email, phone: user.phone, role: user.role },
    });
});

module.exports = { register, login };
