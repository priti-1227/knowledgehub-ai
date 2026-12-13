import { useEffect, useMemo, useState } from "react";
import { Plus, Pencil } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
    Dialog,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import DepartmentDialog from "@/features/departments/components/DepartmentDialog";
import { useDepartments } from "@/features/departments/hooks/useDepartments";
import { useAuth } from "@/hooks/useAuth";
import { createUserSchema } from "../schemas/user.schema";
import { useCreateUser, useUpdateUser, useUsers } from "../hooks/useUsers";
import type { ManagedUser } from "../types/user";

interface CreateForm {
    fullName: string;
    email: string;
    password: string;
    role: "ADMIN" | "EMPLOYEE";
    departmentId: string;
}

const emptyCreateForm: CreateForm = {
    fullName: "",
    email: "",
    password: "",
    role: "EMPLOYEE",
    departmentId: "",
};

export default function UsersPage() {
    const { user: currentUser } = useAuth();
    const usersQuery = useUsers();
    const departmentsQuery = useDepartments();
    const createUser = useCreateUser();
    const updateUser = useUpdateUser();

    const [createOpen, setCreateOpen] = useState(false);
    const [departmentOpen, setDepartmentOpen] = useState(false);
    const [manageUser, setManageUser] = useState<ManagedUser | null>(null);
    const [createForm, setCreateForm] = useState<CreateForm>(emptyCreateForm);
    const [createError, setCreateError] = useState("");
    const [manageRole, setManageRole] = useState<"ADMIN" | "EMPLOYEE">("EMPLOYEE");
    const [manageDepartmentId, setManageDepartmentId] = useState("");

    const users = usersQuery.data?.data ?? [];
    const departments = departmentsQuery.data?.data ?? [];

    useEffect(() => {
        if (!createOpen) {
            setCreateForm(emptyCreateForm);
            setCreateError("");
        }
    }, [createOpen]);

    useEffect(() => {
        if (manageUser) {
            setManageRole(manageUser.role);
            setManageDepartmentId(manageUser.departmentId ?? "");
        }
    }, [manageUser]);

    const isLoading = usersQuery.isLoading || departmentsQuery.isLoading;
    const loadError = usersQuery.error || departmentsQuery.error;

    const departmentNameById = useMemo(
        () => new Map(departments.map((department) => [department.id, department.name])),
        [departments]
    );

    function submitCreate(event: React.FormEvent) {
        event.preventDefault();
        setCreateError("");

        const result = createUserSchema.safeParse({
            ...createForm,
            departmentId: createForm.departmentId || null,
        });

        if (!result.success) {
            setCreateError(result.error.issues[0]?.message ?? "Invalid employee details.");
            return;
        }

        createUser.mutate(
            {
                ...result.data,
                departmentId: result.data.departmentId ?? null,
            },
            {
                onSuccess: () => {
                    setCreateOpen(false);
                },
            }
        );
    }

    function submitManage() {
        if (!manageUser) return;

        const isSelfDemotion =
            manageUser.id === currentUser?.id &&
            manageUser.role === "ADMIN" &&
            manageRole === "EMPLOYEE";

        if (isSelfDemotion) {
            toast.error("You cannot demote your own account.");
            return;
        }

        updateUser.mutate(
            {
                id: manageUser.id,
                data: {
                    role: manageRole,
                    departmentId: manageDepartmentId || null,
                },
            },
            {
                onSuccess: () => setManageUser(null),
            }
        );
    }

    if (isLoading) {
        return (
            <div className="space-y-3">
                {Array.from({ length: 6 }).map((_, index) => (
                    <Skeleton key={index} className="h-12 w-full rounded-lg" />
                ))}
            </div>
        );
    }

    if (loadError) {
        return (
            <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
                {loadError instanceof Error ? loadError.message : "Failed to load team data."}
            </div>
        );
    }

    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold">Users &amp; Departments</h1>
                    <p className="text-muted-foreground">
                        Create accounts and manage team assignments.
                    </p>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" onClick={() => setDepartmentOpen(true)}>
                        <Plus className="mr-2 h-4 w-4" />
                        Add Department
                    </Button>
                    <Button onClick={() => setCreateOpen(true)}>
                        <Plus className="mr-2 h-4 w-4" />
                        Create Employee
                    </Button>
                </div>
            </div>

            <section className="space-y-3">
                <div>
                    <h2 className="text-xl font-semibold">Departments</h2>
                    <p className="text-sm text-muted-foreground">
                        {departments.length} department{departments.length === 1 ? "" : "s"}
                    </p>
                </div>
                {departments.length === 0 ? (
                    <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
                        No departments yet.
                    </div>
                ) : (
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {departments.map((department) => (
                            <div key={department.id} className="rounded-lg border bg-white p-4">
                                <p className="font-medium">{department.name}</p>
                                {department.description && (
                                    <p className="mt-1 text-sm text-muted-foreground">
                                        {department.description}
                                    </p>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </section>

            <section className="space-y-3">
                <div>
                    <h2 className="text-xl font-semibold">Employees</h2>
                    <p className="text-sm text-muted-foreground">
                        {users.length} account{users.length === 1 ? "" : "s"}
                    </p>
                </div>
                <div className="rounded-lg border bg-white">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Full Name</TableHead>
                                <TableHead>Email</TableHead>
                                <TableHead>Role</TableHead>
                                <TableHead>Department</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {users.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                                        No users yet.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                users.map((managedUser) => (
                                    <TableRow key={managedUser.id}>
                                        <TableCell className="font-medium">{managedUser.fullName}</TableCell>
                                        <TableCell>{managedUser.email}</TableCell>
                                        <TableCell>
                                            <Badge variant={managedUser.role === "ADMIN" ? "default" : "secondary"}>
                                                {managedUser.role}
                                            </Badge>
                                        </TableCell>
                                        <TableCell>
                                            {managedUser.department?.name ??
                                                (managedUser.departmentId
                                                    ? departmentNameById.get(managedUser.departmentId)
                                                    : null) ??
                                                "Unassigned"}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => setManageUser(managedUser)}
                                            >
                                                <Pencil className="mr-2 h-4 w-4" />
                                                Manage
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </div>
            </section>

            <Dialog open={createOpen} onOpenChange={setCreateOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Create Employee</DialogTitle>
                    </DialogHeader>
                    <form onSubmit={submitCreate} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="create-full-name">Full Name</Label>
                            <Input
                                id="create-full-name"
                                value={createForm.fullName}
                                onChange={(event) =>
                                    setCreateForm((current) => ({ ...current, fullName: event.target.value }))
                                }
                                placeholder="Full name"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="create-email">Email</Label>
                            <Input
                                id="create-email"
                                type="email"
                                value={createForm.email}
                                onChange={(event) =>
                                    setCreateForm((current) => ({ ...current, email: event.target.value }))
                                }
                                placeholder="employee@company.com"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="create-password">Password</Label>
                            <Input
                                id="create-password"
                                type="password"
                                value={createForm.password}
                                onChange={(event) =>
                                    setCreateForm((current) => ({ ...current, password: event.target.value }))
                                }
                                placeholder="At least 8 characters"
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-2">
                                <Label htmlFor="create-role">Role</Label>
                                <select
                                    id="create-role"
                                    className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
                                    value={createForm.role}
                                    onChange={(event) =>
                                        setCreateForm((current) => ({
                                            ...current,
                                            role: event.target.value as "ADMIN" | "EMPLOYEE",
                                        }))
                                    }
                                >
                                    <option value="EMPLOYEE">EMPLOYEE</option>
                                    <option value="ADMIN">ADMIN</option>
                                </select>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="create-department">Department</Label>
                                <select
                                    id="create-department"
                                    className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
                                    value={createForm.departmentId}
                                    onChange={(event) =>
                                        setCreateForm((current) => ({
                                            ...current,
                                            departmentId: event.target.value,
                                        }))
                                    }
                                >
                                    <option value="">Unassigned</option>
                                    {departments.map((department) => (
                                        <option key={department.id} value={department.id}>
                                            {department.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>
                        {createError && (
                            <p className="text-sm text-destructive">{createError}</p>
                        )}
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={createUser.isPending}>
                                {createUser.isPending ? "Creating..." : "Create Employee"}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <Dialog open={Boolean(manageUser)} onOpenChange={(open) => !open && setManageUser(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Manage {manageUser?.fullName}</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="manage-role">Role</Label>
                            <select
                                id="manage-role"
                                className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
                                value={manageRole}
                                disabled={
                                    manageUser?.id === currentUser?.id &&
                                    manageUser?.role === "ADMIN"
                                }
                                onChange={(event) =>
                                    setManageRole(event.target.value as "ADMIN" | "EMPLOYEE")
                                }
                            >
                                <option value="EMPLOYEE">EMPLOYEE</option>
                                <option value="ADMIN">ADMIN</option>
                            </select>
                            {manageUser?.id === currentUser?.id && manageUser?.role === "ADMIN" && (
                                <p className="text-xs text-muted-foreground">
                                    You cannot demote your own account.
                                </p>
                            )}
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="manage-department">Department</Label>
                            <select
                                id="manage-department"
                                className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
                                value={manageDepartmentId}
                                onChange={(event) => setManageDepartmentId(event.target.value)}
                            >
                                <option value="">Unassigned</option>
                                {departments.map((department) => (
                                    <option key={department.id} value={department.id}>
                                        {department.name}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setManageUser(null)}>
                            Cancel
                        </Button>
                        <Button onClick={submitManage} disabled={updateUser.isPending}>
                            {updateUser.isPending ? "Saving..." : "Save Changes"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <DepartmentDialog
                open={departmentOpen}
                onOpenChange={setDepartmentOpen}
                department={null}
            />
        </div>
    );
}