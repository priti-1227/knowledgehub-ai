import { API_BASE_URL } from "@/config/api";
import { handleUnauthorized } from "@/lib/api";
import type {
    ChatApiResponse,
    ChatSource,
    ConflictInfo,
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

export interface StreamChatCallbacks {
    onMeta: (payload: {
        conversationId: string;
        title: string;
    }) => void;
    onStage: (payload: { message: string }) => void;
    onToken: (payload: { token: string }) => void;
    onDone: (payload: {
        conversationId: string;
        title: string;
        answer: string;
        grounded: boolean;
        answer_status: ChatApiResponse["answer_status"];
        conflict?: ConflictInfo;
        sources?: ChatSource[];
        [key: string]: unknown;
    }) => void;
    onError: (message: string) => void;
}

export async function streamChatMessage(
    payload: {
        question: string;
        conversationId: string | null;
    },
    callbacks: StreamChatCallbacks,
    signal?: AbortSignal,
): Promise<void> {
    const token =
        localStorage.getItem("accessToken") ??
        localStorage.getItem("token");
    const headers = new Headers({
        "Content-Type": "application/json",
    });
    if (token) {
        headers.set("Authorization", `Bearer ${token}`);
    }

    let response: Response;
    try {
        response = await fetch(
            `${API_BASE_URL}/api/v1/chat/stream`,
            {
                method: "POST",
                headers,
                signal,
                body: JSON.stringify({
                    question: payload.question,
                    ...(payload.conversationId
                        ? { conversationId: payload.conversationId }
                        : {}),
                }),
            },
        );
    } catch (error) {
        if (error instanceof DOMException &&
            error.name === "AbortError") {
            return;
        }
        callbacks.onError(
            error instanceof Error
                ? error.message
                : "Could not start chat stream.",
        );
        return;
    }

    if (response.status === 401) {
        handleUnauthorized();
        callbacks.onError("Your session has expired.");
        return;
    }

    if (!response.ok || !response.body) {
        callbacks.onError(
            `Chat stream failed (${response.status}).`,
        );
        return;
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let receivedDone = false;
    let receivedError = false;

    const processFrame = (frame: string) => {
        let eventName = "";
        const dataLines: string[] = [];
        for (const line of frame.split(/\r?\n/)) {
            if (line.startsWith("event:")) {
                eventName = line.slice(6).trim();
            } else if (line.startsWith("data:")) {
                dataLines.push(
                    line.startsWith("data: ")
                        ? line.slice(6)
                        : line.slice(5).trim(),
                );
            }
        }

        if (!eventName || dataLines.length === 0) {
            return;
        }

        let data: Record<string, unknown>;
        try {
            data = JSON.parse(
                dataLines.join("\n"),
            ) as Record<string, unknown>;
        } catch {
            receivedError = true;
            callbacks.onError(
                "Received an invalid chat stream frame.",
            );
            return;
        }

        if (eventName === "meta") {
            callbacks.onMeta({
                conversationId: String(data.conversationId),
                title: String(data.title),
            });
        } else if (eventName === "stage") {
            callbacks.onStage({
                message: String(data.message ?? ""),
            });
        } else if (eventName === "token") {
            callbacks.onToken({
                token: String(data.token ?? ""),
            });
        } else if (eventName === "done") {
            receivedDone = true;
            callbacks.onDone(
                data as unknown as Parameters<
                    StreamChatCallbacks["onDone"]
                >[0],
            );
        } else if (eventName === "error") {
            receivedError = true;
            callbacks.onError(
                String(data.message ?? "Chat stream failed."),
            );
        }
    };

    try {
        while (true) {
            const { value, done } =
                await reader.read();
            if (done) {
                break;
            }

            buffer += decoder.decode(
                value,
                { stream: true },
            );

            let separator = /\r?\n\r?\n/.exec(buffer);
            while (separator) {
                processFrame(
                    buffer.slice(0, separator.index),
                );
                buffer = buffer.slice(
                    separator.index + separator[0].length,
                );
                separator = /\r?\n\r?\n/.exec(buffer);
            }
        }

        buffer += decoder.decode();
        if (buffer.trim()) {
            processFrame(buffer);
        }
        if (!receivedDone && !receivedError) {
            callbacks.onError(
                "Chat stream ended before completion.",
            );
        }
    } catch (error) {
        if (!(error instanceof DOMException &&
            error.name === "AbortError")) {
            callbacks.onError(
                error instanceof Error
                    ? error.message
                    : "Chat stream was interrupted.",
            );
        }
    } finally {
        reader.releaseLock();
    }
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