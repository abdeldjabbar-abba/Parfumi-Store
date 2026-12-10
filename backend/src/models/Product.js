const mongoose = require("mongoose");

const productSchema = new mongoose.Schema({
    brand_id: { type: mongoose.Schema.Types.ObjectId, ref: "Brand", required: true },
    sku: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, default: "" },
    concentration: {
        type: String,
        enum: ["Parfum", "EDP", "EDT", "EDC", "Other"],
        required: true,
    },
    size_ml: { type: Number, required: true, min: 1 },
    gender: { type: String, enum: ["Men", "Women", "Unisex"], default: "Unisex" },
    fragrance_family: { type: String, default: "" },
    top_notes: { type: [String], default: [] },
    middle_notes: { type: [String], default: [] },
    base_notes: { type: [String], default: [] },
    price: { type: Number, required: true, min: 0 },
    stock_quantity: { type: Number, required: true, default: 0, min: 0, validate: Number.isInteger },
    image_url: { type: String, default: "" },
    is_active: { type: Boolean, default: true },
}, {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
});

productSchema.index({ name: "text", description: "text", sku: "text" });
productSchema.index({ brand_id: 1, is_active: 1 });

module.exports = mongoose.model("Product", productSchema);
