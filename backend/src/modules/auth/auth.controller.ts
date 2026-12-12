import type {
    Request,
    Response,
} from "express";

import { asyncHandler } from "@/utils/asyncHandler.js";
import { loginSchema, registerSchema } from "./auth.validation.js";
import { loginUser, registerUser } from "./auth.service.js";
import { redisConnection } from "@/config/redis.js";
import { getTokenRevocationKey } from "@/utils/jwt.js";
import { ApiError } from "@/utils/ApiError.js";

export const register =
    asyncHandler(async (req: Request, res: Response) => {

        const data =
            registerSchema.parse(req.body);

        const user =
            await registerUser(data);

        res.status(201).json({
            success: true,
            user,
        });

    });

export const login =
    asyncHandler(async (req: Request, res: Response) => {

        const data = loginSchema.parse(req.body);

        const result =
            await loginUser(data);

        res.status(200).json({
            success: true,
            user: result.user,
            token: result.token,
        });

    });

export const logout =
    asyncHandler(async (req: Request, res: Response) => {
        const token = req.headers.authorization?.slice("Bearer ".length);
        const expiresAt = req.user?.exp;

        if (!token || !expiresAt) {
            throw new ApiError(401, "Authentication token is required");
        }

        const remainingTtlMs = expiresAt * 1000 - Date.now();
        if (remainingTtlMs > 0) {
            await redisConnection.set(
                getTokenRevocationKey(token),
                "1",
                "PX",
                Math.ceil(remainingTtlMs)
            );
        }

        res.clearCookie("token");
        res.clearCookie("accessToken");
        res.status(200).json({
            success: true,
            message: "Logged out successfully",
        });
    });
