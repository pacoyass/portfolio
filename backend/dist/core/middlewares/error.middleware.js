import { config } from "../config/index.js";
import { AppError } from "../errors/errors.js";
import { logger } from "../utils/logger.js";
export const errorHandler = (err, req, res, next) => {
    if (err instanceof AppError || err.statusCode) {
        const statusCode = err.statusCode || 500;
        return res.status(statusCode).json({
            status: "error",
            message: err.message,
        });
    }
    logger.error("Unhandled Error", err);
    return res.status(500).json({
        status: "error",
        message: config.env === "production" ? "Internal Server Error" : err.message,
    });
};
