import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, LogOut } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export default function Topbar() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [isLoggingOut, setIsLoggingOut] = useState(false);

    const handleLogout = async () => {
        setIsLoggingOut(true);
        try {
            await logout();
        } catch {
            toast.error("Server logout failed. You have been signed out on this device.");
        } finally {
            navigate("/login", { replace: true });
        }
    };

    return (
        <header className="h-16 border-b bg-white px-8 flex items-center justify-between">
            <h2 className="font-semibold text-lg">
                Welcome, {user?.fullName}
            </h2>

            <div className="flex items-center gap-6">
                <Bell
                    className="text-slate-500"
                    size={20}
                />

                <DropdownMenu>
                    <DropdownMenuTrigger className="flex items-center gap-2 rounded-md text-left outline-none focus-visible:ring-2 focus-visible:ring-indigo-600">
                        <div className="h-10 w-10 rounded-full bg-indigo-600 flex items-center justify-center text-white font-bold">
                            {user?.fullName?.charAt(0) ?? "?"}
                        </div>
                        <div>
                            <p className="font-semibold">
                                {user?.fullName ?? "Profile"}
                            </p>
                            <p className="text-xs text-slate-500">
                                {user?.role}
                            </p>
                        </div>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-64">
                        <DropdownMenuGroup>
                            <DropdownMenuLabel>
                                <p className="font-semibold">{user?.fullName}</p>
                                <p className="font-normal text-muted-foreground">
                                    {user?.email}
                                </p>
                                <p className="mt-1 font-normal text-muted-foreground">
                                    {user?.role} · {user?.department?.name ?? "No department"}
                                </p>
                            </DropdownMenuLabel>
                        </DropdownMenuGroup>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                            disabled={isLoggingOut}
                            onClick={handleLogout}
                            className="text-destructive focus:text-destructive"
                        >
                            <LogOut />
                            {isLoggingOut ? "Logging out…" : "Log out"}
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
        </header>
    );
}