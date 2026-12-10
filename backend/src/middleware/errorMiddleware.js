const AppError = require("../utils/appError");

const notFound = (req, res, next) => {
    next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
};

const errorHandler = (error, req, res, next) => {
    let statusCode = error.statusCode || 500;
    let message = error.message || "Internal server error";

    if (error.name === "CastError") {
        statusCode = 400;
        message = "Invalid resource ID";
    }

    if (error.code === 11000) {
        statusCode = 409;
        const field = Object.keys(error.keyValue || {})[0] || "Field";
        message = `${field} already exists`;
    }

    if (error.name === "ValidationError") {
        statusCode = 400;
        message = Object.values(error.errors).map((item) => item.message).join(", ");
    }

    if (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError") {
        statusCode = 401;
        message = "Invalid or expired token";
    }

    if (process.env.NODE_ENV !== "production") {
        console.error(error);
    }

    res.status(statusCode).json({
        success: false,
        message,
    });
};

module.exports = { notFound, errorHandler };
