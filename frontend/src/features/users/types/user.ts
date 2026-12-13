export interface ManagedDepartment {
    id: string;
    name: string;
}

export interface ManagedUser {
    id: string;
    fullName: string;
    email: string;
    role: "ADMIN" | "EMPLOYEE";
    departmentId: string | null;
    department: ManagedDepartment | null;
    createdAt: string;
}

export interface CreateUserPayload {
    fullName: string;
    email: string;
    password: string;
    role: "ADMIN" | "EMPLOYEE";
    departmentId?: string | null;
}

export interface UpdateUserPayload {
    role?: "ADMIN" | "EMPLOYEE";
    departmentId?: string | null;
}

export interface UserResponse {
    success: boolean;
    message: string;
    data: ManagedUser[];
}
