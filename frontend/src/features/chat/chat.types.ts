export type AnswerStatus =
    | "answered"
    | "answered_with_conflict"
    | "conflict"
    | "not_found";

export interface ConflictInfo {
    has_conflict: boolean;
    level: "none" | "partial" | "full";
    reason: string;
}

export interface ChatSource {
    chunk_id: string | number;
    document_id: string;
    document_version_id: string;
    document_name: string;
    page_number: number | null;
    score: number;
}

export interface ChatApiResponse {
    conversationId: string;
    title: string;
    answer: string;
    grounded: boolean;

    answer_status: AnswerStatus;

    conflict?: ConflictInfo;

    grounding_reason?: string;

    best_score?: number | null;

    model?: string | null;
    provider?: string | null;

    sources: ChatSource[];
}

export interface ConversationSummary {
    id: string;
    title: string;
    updatedAt: string;
    createdAt: string;
}

export interface StoredConversationMessage {
    id: string;
    role: "USER" | "ASSISTANT";
    content: string;
    answerStatus: AnswerStatus | null;
    sources: ChatSource[] | null;
    createdAt: string;
}

export interface ConversationDetail extends ConversationSummary {
    messages: StoredConversationMessage[];
}

export interface ChatMessage {
    id: string;

    role: "user" | "assistant";

    content: string;

    status?: AnswerStatus;

    grounded?: boolean;

    conflict?: ConflictInfo;

    sources?: ChatSource[];
}