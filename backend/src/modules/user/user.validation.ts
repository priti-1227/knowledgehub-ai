import { z } from "zod";

export const createUserSchema = z.object({
    fullName: z.string().trim().min(2, "Full name must be at least 2 characters").max(100),
    email: z.email("A valid email is required").transform((email) => email.toLowerCase()),
    password: z.string().min(8, "Password must be at least 8 characters").max(72),
    role: z.enum(["ADMIN", "EMPLOYEE"]).optional().default("EMPLOYEE"),
    departmentId: z.string().trim().min(1).nullable().optional(),
});

export const updateUserSchema = z.object({
    role: z.enum(["ADMIN", "EMPLOYEE"]).optional(),
    departmentId: z.string().trim().min(1).nullable().optional(),
}).refine(
    (data) => data.role !== undefined || data.departmentId !== undefined,
    { message: "Provide a role or departmentId to update." }
);

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
