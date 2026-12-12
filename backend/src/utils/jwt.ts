import { createHash } from "node:crypto";
import jwt from "jsonwebtoken";

export interface JwtPayload {
    id: string;
    email: string;
    role: string;
    exp?: number;
}

export function getTokenRevocationKey(token: string): string {
    const tokenHash = createHash("sha256")
        .update(token)
        .digest("hex");

    return `auth:revoked:${tokenHash}`;
}

export function generateToken(payload: JwtPayload): string {
    return jwt.sign(
        payload,
        process.env.JWT_SECRET! as string,
        {
            expiresIn: process.env.JWT_EXPIRES_IN as string,
        } as any
    );
}

export function verifyToken(token: string): JwtPayload {
    return jwt.verify(
        token,
        process.env.JWT_SECRET! as string
    ) as JwtPayload;
}