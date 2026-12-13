import { Request, Response, NextFunction } from "express";
import { ApiError } from "@/utils/ApiError.js";
import { ZodError } from "zod";

export function errorMiddleware(
    err: Error,
    req: Request,
    res: Response,
    next: NextFunction
) {
    if (err instanceof ApiError) {
        return res.status(err.statusCode).json({
            success: false,
            message: err.message,
        });
    }

    if (err instanceof ZodError) {
        const firstIssue = err.issues[0];
        return res.status(400).json({
            success: false,
            message: firstIssue?.message || "Invalid request data.",
        });
    }

    const prismaError = err as { code?: string };
    if (prismaError.code === "P2002") {
        return res.status(409).json({
            success: false,
            message: "A record with this value already exists.",
        });
    }
    if (prismaError.code === "P2003") {
        return res.status(400).json({
            success: false,
            message: "A referenced department or record does not exist.",
        });
    }
    if (prismaError.code === "P2025") {
        return res.status(404).json({
            success: false,
            message: "Record not found.",
        });
    }

    console.error(err);

    return res.status(500).json({
        success: false,
        message: "Internal Server Error",
    });
}