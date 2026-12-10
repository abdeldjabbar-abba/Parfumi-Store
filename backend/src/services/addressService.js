const Address = require("../models/Address");
const AppError = require("../utils/appError");

const listAddresses = (userId) => Address.find({ user_id: userId }).sort({ is_default: -1, created_at: -1 });

const createAddress = async (userId, data) => {
    const count = await Address.countDocuments({ user_id: userId });
    const isDefault = data.is_default === true || count === 0;

    if (isDefault) await Address.updateMany({ user_id: userId }, { is_default: false });

    return Address.create({ ...data, user_id: userId, is_default: isDefault });
};

const updateAddress = async (userId, id, data) => {
    const address = await Address.findOne({ _id: id, user_id: userId });
    if (!address) throw new AppError("Address not found", 404);

    if (data.is_default === true) {
        await Address.updateMany({ user_id: userId }, { is_default: false });
    }

    const allowed = [
        "label", "recipient_name", "phone", "wilaya", "city",
        "street_address", "postal_code", "delivery_instructions", "is_default",
    ];
    for (const key of allowed) {
        if (data[key] !== undefined) address[key] = data[key];
    }
    await address.save();
    return address;
};

const deleteAddress = async (userId, id) => {
    const address = await Address.findOneAndDelete({ _id: id, user_id: userId });
    if (!address) throw new AppError("Address not found", 404);

    if (address.is_default) {
        const replacement = await Address.findOne({ user_id: userId }).sort({ created_at: 1 });
        if (replacement) {
            replacement.is_default = true;
            await replacement.save();
        }
    }
};

module.exports = { listAddresses, createAddress, updateAddress, deleteAddress };
