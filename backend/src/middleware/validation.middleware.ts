import { NextFunction, Request, Response } from "express";
import { BadRequestException } from "../common/exceptions";
import type { ZodError, ZodType } from "zod";

type keyRequestType = keyof Request;

type ValidationSchemaType = Partial<Record<keyRequestType, ZodType>>;

type ValidationErrorType = Array<{
    key: keyRequestType,
    issues: Array<{
        message: string,
        path: Array<string | number | undefined | symbol>;
    }>;
}>;

export const validation = (schema: ValidationSchemaType) => {

    return (req: Request, _res: Response, next: NextFunction) => {

        const validationErrors: ValidationErrorType = [];

        for (const key of Object.keys(schema) as keyRequestType[]) {
            if (!schema[key]) continue;

            const validationResult = schema[key].safeParse(req[key]);
            if (!validationResult.success) {
                const error = validationResult.error as ZodError;
                validationErrors.push({
                    key, issues: error.issues.map(issue => {
                        return { message: issue.message, path: issue.path };
                    })
                });
                continue;
            }
            // Write the parsed result back onto the request. This is required for Zod's
            // `.default(...)` and `.coerce...` to actually take effect downstream — safeParse
            // alone only validates req[key], it never mutates it. Without this, e.g. an omitted
            // `discount` field stays `undefined` all the way into arithmetic like
            // `subtotal - discount`, producing NaN instead of the schema's declared default of 0.
            //
            // `req.query` (and, on some Express/Node combinations, `req.params`) are defined as
            // getter-only accessors on the prototype in Express 5 — a plain `req[key] = value`
            // throws `Cannot set property query of #<IncomingMessage> which has only a getter`
            // in strict mode (which TypeScript's compiled output always is), since assignment to
            // an inherited accessor with no setter is a hard error in strict mode. That exception
            // was being thrown on every single GET request with a query schema (every list/report
            // endpoint), silently breaking their responses. `Object.defineProperty` replaces the
            // inherited accessor with a plain, writable own-property instead of going through the
            // (nonexistent) setter, which works uniformly for body/query/params.
            Object.defineProperty(req, key, {
                value: validationResult.data,
                writable: true,
                configurable: true,
                enumerable: true,
            });
        }
        if (validationErrors.length) {
            throw new BadRequestException("Validation failed", validationErrors);
        }
        next();
    };
};