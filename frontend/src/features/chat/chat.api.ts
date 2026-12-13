import { API_BASE_URL } from "@/config/api";
import { handleUnauthorized } from "@/lib/api";
import type {
    ChatApiResponse,
    ConversationDetail,
    ConversationSummary,
} from "./chat.types";


interface ApiResponse<T> {
    success: boolean;
    data?: T;
    message?: string;
}

async function request<T>(
    endpoint: string,
    options: RequestInit = {},
): Promise<ApiResponse<T>> {
    const token =
        localStorage.getItem("accessToken") ??
        localStorage.getItem("token");
    const headers = new Headers(options.headers);
    headers.set("Content-Type", "application/json");
    if (token) {
        headers.set("Authorization", `Bearer ${token}`);
    }

    const response = await fetch(
        `${API_BASE_URL}${endpoint}`,
        {
            ...options,
            headers,
        },
    );

    if (response.status === 401) {
        handleUnauthorized();
    }

    let result: ApiResponse<T> | undefined;
    try {
        result = await response.json();
    } catch {
        result = undefined;
    }

    if (!response.ok || !result?.success) {
        throw new Error(
            result?.message ??
                "Failed to get response from KnowledgeHub.",
        );
    }

    return result;
}

export async function askAI(
    question: string,
    conversationId: string | null,
): Promise<ChatApiResponse> {
    const result = await request<ChatApiResponse>(
        "/api/v1/chat",
        {
            method: "POST",
            body: JSON.stringify({
                question,
                ...(conversationId ? { conversationId } : {}),
            }),
        },
    );

    if (!result.data) {
        throw new Error("The chat response was empty.");
    }
    return result.data;
}

export async function listConversations(): Promise<ConversationSummary[]> {
    const result = await request<ConversationSummary[]>(
        "/api/v1/conversations",
    );
    if (!result.data) {
        throw new Error("The conversation list response was empty.");
    }
    return result.data;
}

export async function getConversation(
    conversationId: string,
): Promise<ConversationDetail> {
    const result = await request<ConversationDetail>(
        `/api/v1/conversations/${encodeURIComponent(conversationId)}`,
    );
    if (!result.data) {
        throw new Error("The conversation response was empty.");
    }
    return result.data;
}

export async function deleteConversation(
    conversationId: string,
): Promise<void> {
    await request<null>(
        `/api/v1/conversations/${encodeURIComponent(conversationId)}`,
        { method: "DELETE" },
    );
}