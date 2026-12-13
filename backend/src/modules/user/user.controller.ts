import type { Request, Response } from "express";
import { asyncHandler } from "@/utils/asyncHandler.js";
import { ApiError } from "@/utils/ApiError.js";
import {
    createUserSchema,
    updateUserSchema,
} from "./user.validation.js";
import {
    createUserService,
    getUsersService,
    updateUserService,
} from "./user.service.js";

export const getUsers = asyncHandler(async (_req: Request, res: Response) => {
    const users = await getUsersService();
    res.status(200).json({
        success: true,
        message: "Users retrieved successfully.",
        data: users,
    });
});

export const createUser = asyncHandler(async (req: Request, res: Response) => {
    const data = createUserSchema.parse(req.body);
    const user = await createUserService(data);
    res.status(201).json({
        success: true,
        message: "User created successfully.",
        data: user,
    });
});

export const updateUser = asyncHandler(async (req: Request, res: Response) => {
    if (!req.user) {
        throw new ApiError(401, "Unauthorized");
    }
    const data = updateUserSchema.parse(req.body);
    const id = req.params.id;
    if (typeof id !== "string") {
        throw new ApiError(400, "Invalid user id.");
    }
    const user = await updateUserService(id, data, req.user.id);
    res.status(200).json({
        success: true,
        message: "User updated successfully.",
        data: user,
    });
});
