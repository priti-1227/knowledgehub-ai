import { z } from "zod";

export const createUserSchema = z.object({
    fullName: z.string().trim().min(2, "Full name must be at least 2 characters").max(100),
    email: z.email("A valid email is required").transform((email) => email.toLowerCase()),
    password: z.string().min(8, "Password must be at least 8 characters").max(72),
    role: z.enum(["ADMIN", "EMPLOYEE"]),
    departmentId: z.string().nullable().optional(),
});

export type CreateUserFormData = z.infer<typeof createUserSchema>;
