export interface PublicUser {
    id: string;
    fullName: string;
    email: string;
    role: "ADMIN" | "EMPLOYEE";
    departmentId: string | null;
    department: {
        id: string;
        name: string;
    } | null;
    createdAt: Date;
}
