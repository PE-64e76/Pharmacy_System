import type { NextFunction, Request, Response } from "express";
import { NODE_ENV } from "../config/config.service";

interface IError extends Error {
    statusCode?: number,
}

export const globalErrorHandler = (error: IError, _req: Request, res: Response, _next: NextFunction) => {
    const status = error.statusCode || 500;
    const isProduction = NODE_ENV === "production";

    return res.status(status).json({
        message: error.message || "Internal server error",
        cause: error.cause,
        ...(isProduction ? {} : { stack: error.stack, error }),
    });

};