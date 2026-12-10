const mongoose = require("mongoose");

const orderItemSchema = new mongoose.Schema({
    order_id: { type: mongoose.Schema.Types.ObjectId, ref: "Order", required: true, index: true },
    product_id: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
    product_name_snapshot: { type: String, required: true },
    sku_snapshot: { type: String, required: true },
    concentration_snapshot: { type: String, required: true },
    size_ml_snapshot: { type: Number, required: true },
    unit_price: { type: Number, required: true },
    quantity: { type: Number, required: true },
    line_total: { type: Number, required: true },
}, {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
});

module.exports = mongoose.model("OrderItem", orderItemSchema);
