import type { NextFunction, Request, Response } from "express";
import { NODE_ENV } from "../config/config.service";

interface IError extends Error {
    statusCode?: number,
    code?: number,
}

export const globalErrorHandler = (error: IError, _req: Request, res: Response, _next: NextFunction) => {
    // 11000 is MongoDB's duplicate key error, e.g. two requests creating the same email at once.
    const isDuplicate = error.code === 11000;
    const status = isDuplicate ? 409 : error.statusCode || 500;
    const isProduction = NODE_ENV === "production";
    if (status >= 500) {
        console.error(error);
    }
    // Unexpected errors can carry internal details, so production only logs them.
    const isHidden = isProduction && status >= 500;

    return res.status(status).json({
        message: isDuplicate ? "Already exists" : isHidden ? "Internal server error" : error.message || "Internal server error",
        cause: isHidden ? undefined : error.cause,
        ...(isProduction ? {} : { stack: error.stack, error }),
    });

};