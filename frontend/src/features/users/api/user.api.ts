import { apiFetch } from "@/lib/api";
import type {
    CreateUserPayload,
    ManagedUser,
    UpdateUserPayload,
    UserResponse,
} from "../types/user";

export const userApi = {
    getAll: () => apiFetch<UserResponse>("/api/users"),
    create: (data: CreateUserPayload) =>
        apiFetch<{ success: boolean; message: string; data: ManagedUser }>("/api/users", {
            method: "POST",
            body: JSON.stringify(data),
        }),
    update: (id: string, data: UpdateUserPayload) =>
        apiFetch<{ success: boolean; message: string; data: ManagedUser }>(`/api/users/${id}`, {
            method: "PATCH",
            body: JSON.stringify(data),
        }),
};
