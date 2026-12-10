const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const AppError = require("../utils/appError");

const createToken = (user) => jwt.sign(
    { userId: user._id },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
);

const registerUser = async ({ full_name, email, password, phone }) => {
    const normalizedEmail = email.trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });

    if (existing) throw new AppError("Email is already registered", 409);

    const password_hash = await bcrypt.hash(password, 12);
    const user = await User.create({
        full_name,
        email: normalizedEmail,
        password_hash,
        phone,
        role: "customer",
    });

    return user;
};

const loginUser = async ({ email, password }) => {
    const user = await User.findOne({ email: email.trim().toLowerCase() }).select("+password_hash");

    if (!user || !user.is_active) throw new AppError("Invalid email or password", 401);

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) throw new AppError("Invalid email or password", 401);

    return { user, token: createToken(user) };
};

module.exports = { registerUser, loginUser, createToken };
