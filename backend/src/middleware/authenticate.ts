import { Request, Response, NextFunction } from "express";
import { getTokenRevocationKey, JwtPayload, verifyToken } from "@/utils/jwt.js";
import { ApiError } from "@/utils/ApiError.js";
import { redisConnection } from "@/config/redis.js";

export async function authenticate(
    req: Request,
    _res: Response,
    next: NextFunction
) {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        throw new ApiError(401, "Authentication token is required");
    }

    const token = authHeader.split(" ")[1];
    let decoded: JwtPayload;

    try {
        decoded = verifyToken(token);
    } catch (error) {
        throw new ApiError(401, "Invalid or expired token");
    }

    if (!decoded.exp) {
        throw new ApiError(401, "Invalid or expired token");
    }

    const revoked = await redisConnection.get(getTokenRevocationKey(token));
    if (revoked) {
        throw new ApiError(401, "Authentication token has been revoked");
    }

    req.user = decoded;
    next();
}
