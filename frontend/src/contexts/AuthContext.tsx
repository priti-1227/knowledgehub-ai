import {
    createContext,
    useEffect,
    useCallback,
    useState,
} from "react";
import { queryClient } from "@/lib/queryClient";
import { authApi } from "@/features/auth/services/auth.api";

import type {
    AuthContextType,
    User,
} from "@/features/auth/types/auth.types";

export const AuthContext =
    createContext<AuthContextType | null>(null);

interface Props {
    children: React.ReactNode;
}

const authStorageKeys = [
    "token",
    "accessToken",
    "refreshToken",
    "authToken",
    "user",
    "currentUser",
    "authUser",
];

function clearStoredAuth() {
    for (const storage of [localStorage, sessionStorage]) {
        for (const key of authStorageKeys) {
            storage.removeItem(key);
        }
    }
}

function getStoredAuth(): { token: string; user: User } | null {
    const token =
        localStorage.getItem("token") ??
        sessionStorage.getItem("token");
    const storedUser =
        localStorage.getItem("user") ??
        sessionStorage.getItem("user");

    if (!token || !storedUser) {
        return null;
    }

    try {
        return {
            token,
            user: JSON.parse(storedUser) as User,
        };
    } catch {
        return null;
    }
}

export function AuthProvider({
    children,
}: Props) {
    const [initialAuth] = useState(getStoredAuth);
    const [user, setUser] = useState<User | null>(initialAuth?.user ?? null);
    const [token, setToken] = useState<string | null>(initialAuth?.token ?? null);

    const login = (
        token: string,
        user: User
    ) => {

        localStorage.setItem(
            "token",
            token
        );

        localStorage.setItem(
            "user",
            JSON.stringify(user)
        );

        setToken(token);

        setUser(user);
    };
    const resetAuth = useCallback(() => {
        setToken(null);
        setUser(null);
        queryClient.clear();
        clearStoredAuth();
    }, []);

    const logout = async () => {
        const currentToken =
            token ??
            localStorage.getItem("token") ??
            localStorage.getItem("accessToken") ??
            sessionStorage.getItem("token") ??
            sessionStorage.getItem("accessToken");

        try {
            if (currentToken) {
                await authApi.logout(currentToken);
            }
        } finally {
            resetAuth();
            localStorage.setItem("auth:logout", Date.now().toString());
            localStorage.removeItem("auth:logout");
        }
    };

    useEffect(() => {
        const handleStorage = (event: StorageEvent) => {
            if (event.key === "auth:logout" && event.newValue) {
                resetAuth();
                if (window.location.pathname !== "/login") {
                    window.location.replace("/login");
                }
            }
        };
        const handleUnauthorized = () => {
            resetAuth();
            if (window.location.pathname !== "/login") {
                window.location.replace("/login");
            }
        };

        window.addEventListener("storage", handleStorage);
        window.addEventListener("auth:unauthorized", handleUnauthorized);

        return () => {
            window.removeEventListener("storage", handleStorage);
            window.removeEventListener("auth:unauthorized", handleUnauthorized);
        };
    }, [resetAuth]);

    return (
        <AuthContext.Provider
            value={{
                user,
                token,
                isAuthenticated: !!token && !!user,

                login,

                logout,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}