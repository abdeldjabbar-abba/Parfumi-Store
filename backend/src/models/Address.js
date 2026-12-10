const mongoose = require("mongoose");

const addressSchema = new mongoose.Schema({
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    label: { type: String, default: "Home", trim: true },
    recipient_name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    wilaya: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    street_address: { type: String, required: true, trim: true },
    postal_code: { type: String, default: "" },
    delivery_instructions: { type: String, default: "" },
    is_default: { type: Boolean, default: false },
}, {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
});

module.exports = mongoose.model("Address", addressSchema);
