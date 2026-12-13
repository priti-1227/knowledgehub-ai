import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { userApi } from "../api/user.api";
import type { CreateUserPayload, UpdateUserPayload } from "../types/user";

export function useUsers() {
    return useQuery({
        queryKey: ["users"],
        queryFn: userApi.getAll,
    });
}

export function useCreateUser() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (data: CreateUserPayload) => userApi.create(data),
        onSuccess: (result) => {
            toast.success(result.message);
            queryClient.invalidateQueries({ queryKey: ["users"] });
        },
        onError: (error: Error) => toast.error(error.message),
    });
}

export function useUpdateUser() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ id, data }: { id: string; data: UpdateUserPayload }) =>
            userApi.update(id, data),
        onSuccess: (result) => {
            toast.success(result.message);
            queryClient.invalidateQueries({ queryKey: ["users"] });
        },
        onError: (error: Error) => toast.error(error.message),
    });
}
