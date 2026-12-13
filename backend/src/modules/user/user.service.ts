import bcrypt from "bcrypt";
import { prisma } from "@/lib/prisma.js";
import { ApiError } from "@/utils/ApiError.js";
import type { CreateUserInput, UpdateUserInput } from "./user.validation.js";

export async function getUsersService() {
    return prisma.user.findMany({
        orderBy: { fullName: "asc" },
        select: {
            id: true,
            fullName: true,
            email: true,
            role: true,
            departmentId: true,
            department: {
                select: {
                    id: true,
                    name: true,
                },
            },
            createdAt: true,
        },
    });
}

export async function createUserService(data: CreateUserInput) {
    const existingUser = await prisma.user.findUnique({
        where: { email: data.email },
    });
    if (existingUser) {
        throw new ApiError(409, "Email already registered.");
    }

    if (data.departmentId) {
        const department = await prisma.department.findUnique({
            where: { id: data.departmentId },
            select: { id: true },
        });
        if (!department) {
            throw new ApiError(404, "Department not found.");
        }
    }

    const hashedPassword = await bcrypt.hash(data.password, 10);

    try {
        return await prisma.user.create({
            data: {
                fullName: data.fullName,
                email: data.email,
                password: hashedPassword,
                role: data.role,
                departmentId: data.departmentId ?? null,
            },
            select: {
                id: true,
                fullName: true,
                email: true,
                role: true,
                departmentId: true,
                department: {
                    select: {
                        id: true,
                        name: true,
                    },
                },
                createdAt: true,
            },
        });
    } catch (error) {
        const prismaError = error as { code?: string };
        if (prismaError.code === "P2002") {
            throw new ApiError(409, "Email already registered.");
        }
        if (prismaError.code === "P2003") {
            throw new ApiError(400, "Department not found.");
        }
        throw error;
    }
}

export async function updateUserService(
    id: string,
    data: UpdateUserInput,
    currentAdminId: string
) {
    const user = await prisma.user.findUnique({
        where: { id },
        select: { id: true, role: true },
    });
    if (!user) {
        throw new ApiError(404, "User not found.");
    }

    if (
        id === currentAdminId &&
        user.role === "ADMIN" &&
        data.role === "EMPLOYEE"
    ) {
        throw new ApiError(403, "You cannot demote your own account.");
    }

    if (data.departmentId) {
        const department = await prisma.department.findUnique({
            where: { id: data.departmentId },
            select: { id: true },
        });
        if (!department) {
            throw new ApiError(404, "Department not found.");
        }
    }

    try {
        return await prisma.user.update({
            where: { id },
            data: {
                ...(data.role !== undefined ? { role: data.role } : {}),
                ...(data.departmentId !== undefined
                    ? { departmentId: data.departmentId }
                    : {}),
            },
            select: {
                id: true,
                fullName: true,
                email: true,
                role: true,
                departmentId: true,
                department: {
                    select: {
                        id: true,
                        name: true,
                    },
                },
                createdAt: true,
            },
        });
    } catch (error) {
        const prismaError = error as { code?: string };
        if (prismaError.code === "P2003") {
            throw new ApiError(400, "Department not found.");
        }
        if (prismaError.code === "P2025") {
            throw new ApiError(404, "User not found.");
        }
        throw error;
    }
}
