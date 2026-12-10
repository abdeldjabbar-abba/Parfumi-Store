require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const connectDB = require("../config/db");

const run = async () => {
    const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

    if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 12) {
        throw new Error("Set ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD (at least 12 characters) in .env");
    }

    await connectDB();

    const email = ADMIN_EMAIL.toLowerCase().trim();
    const existing = await User.findOne({ email });

    if (existing) {
        throw new Error("An account with ADMIN_EMAIL already exists. Use another email or manage the existing account.");
    }

    const password_hash = await bcrypt.hash(ADMIN_PASSWORD, 12);
    const admin = await User.create({
        full_name: ADMIN_NAME,
        email,
        password_hash,
        role: "admin",
    });

    console.log(`Admin created: ${admin.email}`);
};

run()
    .catch((error) => {
        console.error(error.message);
        process.exitCode = 1;
    })
    .finally(async () => {
        await mongoose.disconnect();
    });
