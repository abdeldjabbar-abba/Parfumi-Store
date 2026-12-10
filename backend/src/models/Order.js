const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema({
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    address_id: { type: mongoose.Schema.Types.ObjectId, ref: "Address", default: null },
    order_number: { type: String, required: true, unique: true },
    status: {
        type: String,
        enum: ["pending", "accepted", "rejected", "shipped", "delivered", "cancelled"],
        default: "pending",
    },
    payment_method: { type: String, enum: ["cash_on_delivery"], default: "cash_on_delivery" },
    payment_status: { type: String, enum: ["unpaid", "paid"], default: "unpaid" },
    subtotal: { type: Number, required: true, min: 0 },
    delivery_fee: { type: Number, required: true, min: 0 },
    total_amount: { type: Number, required: true, min: 0 },
    shipping_address_snapshot: {
        recipient_name: String,
        phone: String,
        wilaya: String,
        city: String,
        street_address: String,
        postal_code: String,
        delivery_instructions: String,
    },
    customer_note: { type: String, default: "" },
    placed_at: { type: Date, default: Date.now },
    accepted_at: Date,
    shipped_at: Date,
    delivered_at: Date,
    cancelled_at: Date,
}, {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
});

module.exports = mongoose.model("Order", orderSchema);
