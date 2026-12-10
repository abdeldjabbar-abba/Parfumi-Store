const mongoose = require("mongoose");

const brandSchema = new mongoose.Schema({
    name: { type: String, required: true, unique: true, trim: true },
    description: { type: String, default: "" },
    logo_url: { type: String, default: "" },
    country_of_origin: { type: String, default: "" },
    is_active: { type: Boolean, default: true },
}, {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
});

module.exports = mongoose.model("Brand", brandSchema);
