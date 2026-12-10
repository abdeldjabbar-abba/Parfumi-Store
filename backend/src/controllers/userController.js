const User = require("../models/User");
const bcrypt = require("bcryptjs");
const asyncHandler = require("../utils/asyncHandler");
const AppError = require("../utils/appError");

const getMe = asyncHandler(async (req, res) => {
    res.json({ success: true, user: req.user });
});

const updateMe = asyncHandler(async (req, res) => {
    const allowed = ["full_name", "phone"];
    for (const key of Object.keys(req.body)) {
        if (!allowed.includes(key)) throw new AppError(`You cannot update ${key} here`, 400);
    }
    const user = await User.findByIdAndUpdate(req.user._id, req.body, { new: true, runValidators: true });
    res.json({ success: true, user });
});

const changePassword = asyncHandler(async (req, res) => {
    const { current_password, new_password } = req.body;
    if (!current_password || !new_password || new_password.length < 8) {
        throw new AppError("Current password and a new password of at least 8 characters are required", 400);
    }
    const user = await User.findById(req.user._id).select("+password_hash");
    const valid = await bcrypt.compare(current_password, user.password_hash);
    if (!valid) throw new AppError("Current password is incorrect", 401);
    user.password_hash = await bcrypt.hash(new_password, 12);
    await user.save();
    res.json({ success: true, message: "Password updated successfully. Please log in again." });
});

const deactivateMe = asyncHandler(async (req, res) => {
    await User.findByIdAndUpdate(req.user._id, { is_active: false });
    res.json({ success: true, message: "Account deactivated" });
});

module.exports = { getMe, updateMe, changePassword, deactivateMe };
