import {
    type FormEvent,
    type MouseEvent,
    useEffect,
    useRef,
    useState,
} from "react";

import {
    Loader2,
    MessageSquare,
    Plus,
    Send,
    Sparkles,
    Trash2,
} from "lucide-react";

import {
    deleteConversation,
    getConversation,
    listConversations,
    streamChatMessage,
} from "../chat.api";

import type {
    ChatMessage,
    ConversationSummary,
} from "../chat.types";

import {
    ChatMessage as ChatMessageComponent,
} from "../components/ChatMessage";


export default function ChatPage() {

    const [
        question,
        setQuestion,
    ] = useState("");

    const [
        messages,
        setMessages,
    ] = useState<ChatMessage[]>([]);

    const [
        loading,
        setLoading,
    ] = useState(false);

    const [
        loadingConversation,
        setLoadingConversation,
    ] = useState(false);

    const [
        conversations,
        setConversations,
    ] = useState<ConversationSummary[]>([]);

    const [
        activeConversationId,
        setActiveConversationId,
    ] = useState<string | null>(null);

    const [
        error,
        setError,
    ] = useState<string | null>(
        null,
    );

    const [
        liveStage,
        setLiveStage,
    ] = useState<string | null>(null);

    const streamControllerRef =
        useRef<AbortController | null>(null);

    useEffect(() => {
        let cancelled = false;

        listConversations()
            .then((items) => {
                if (!cancelled) {
                    setConversations(items);
                }
            })
            .catch((loadError: unknown) => {
                if (!cancelled) {
                    setError(
                        loadError instanceof Error
                            ? loadError.message
                            : "Could not load chat history.",
                    );
                }
            });

        return () => {
            cancelled = true;
            streamControllerRef.current?.abort();
            streamControllerRef.current = null;
        };
    }, []);

    function startNewChat() {
        streamControllerRef.current?.abort();
        streamControllerRef.current = null;
        setActiveConversationId(null);
        setMessages([]);
        setQuestion("");
        setError(null);
        setLiveStage(null);
        setLoading(false);
    }

    async function openConversation(id: string) {
        if (loadingConversation || id === activeConversationId) {
            return;
        }

        streamControllerRef.current?.abort();
        streamControllerRef.current = null;

        setActiveConversationId(id);
        setMessages([]);
        setError(null);
        setLoadingConversation(true);

        try {
            const conversation = await getConversation(id);
            setMessages(
                conversation.messages.map((message) => ({
                    id: message.id,
                    role: message.role === "USER" ? "user" : "assistant",
                    content: message.content,
                    status: message.answerStatus ?? undefined,
                    sources: message.sources ?? [],
                })),
            );
        } catch (loadError) {
            setError(
                loadError instanceof Error
                    ? loadError.message
                    : "Could not load this conversation.",
            );
            setActiveConversationId(null);
        } finally {
            setLoadingConversation(false);
        }
    }

    async function removeConversation(
        event: MouseEvent<HTMLButtonElement>,
        conversation: ConversationSummary,
    ) {
        event.stopPropagation();
        if (
            loading ||
            loadingConversation ||
            !window.confirm(`Delete "${conversation.title}"?`)
        ) {
            return;
        }

        setError(null);
        try {
            await deleteConversation(conversation.id);
            setConversations((previous) =>
                previous.filter((item) => item.id !== conversation.id),
            );

            if (activeConversationId === conversation.id) {
                startNewChat();
            }
        } catch (deleteError) {
            setError(
                deleteError instanceof Error
                    ? deleteError.message
                    : "Could not delete this conversation.",
            );
        }
    }


    async function handleSubmit(
        event: FormEvent,
    ) {

        event.preventDefault();

        const trimmedQuestion =
            question.trim();

        if (
            !trimmedQuestion ||
            loading
        ) {
            return;
        }

        setError(null);

        const userMessage: ChatMessage = {
            id: crypto.randomUUID(),

            role: "user",

            content: trimmedQuestion,
        };

        setMessages(
            (previous) => [
                ...previous,
                userMessage,
            ],
        );

        setQuestion("");
        setLoading(true);
        setLiveStage("Searching authorized documents...");

        streamControllerRef.current?.abort();
        const controller =
            new AbortController();
        streamControllerRef.current =
            controller;

        const assistantId =
            crypto.randomUUID();
        setMessages((previous) => [
            ...previous,
            {
                id: assistantId,
                role: "assistant",
                content: "",
            },
        ]);

        const updateConversation =
            (
                conversationId: string,
                title: string,
            ) => {
                setActiveConversationId(
                    conversationId,
                );
                const updatedAt =
                    new Date().toISOString();
                setConversations((previous) => {
                    const existing =
                        previous.find(
                            (conversation) =>
                                conversation.id ===
                                conversationId,
                        );
                    const updatedConversation:
                        ConversationSummary = {
                        id: conversationId,
                        title,
                        createdAt:
                            existing?.createdAt ??
                            updatedAt,
                        updatedAt,
                    };
                    return [
                        updatedConversation,
                        ...previous.filter(
                            (conversation) =>
                                conversation.id !==
                                conversationId,
                        ),
                    ];
                });
            };

        await streamChatMessage(
            {
                question: trimmedQuestion,
                conversationId:
                    activeConversationId,
            },
            {
                onMeta: ({ conversationId, title }) => {
                    updateConversation(
                        conversationId,
                        title,
                    );
                },
                onStage: ({ message }) => {
                    setLiveStage(message);
                },
                onToken: ({ token }) => {
                    setMessages((previous) =>
                        previous.map((message) =>
                            message.id === assistantId
                                ? {
                                    ...message,
                                    content:
                                        message.content +
                                        token,
                                }
                                : message,
                        ),
                    );
                },
                onDone: (payload) => {
                    setMessages((previous) =>
                        previous.map((message) =>
                            message.id === assistantId
                                ? {
                                    ...message,
                                    content:
                                        payload.answer,
                                    status:
                                        payload.answer_status,
                                    grounded:
                                        payload.grounded,
                                    conflict:
                                        payload.conflict,
                                    sources:
                                        payload.sources ?? [],
                                }
                                : message,
                        ),
                    );
                    updateConversation(
                        payload.conversationId,
                        payload.title,
                    );
                    setLiveStage(null);
                },
                onError: (message) => {
                    setError(message);
                    setLiveStage(null);
                },
            },
            controller.signal,
        );

        if (
            streamControllerRef.current ===
            controller
        ) {
            streamControllerRef.current = null;
        }
        setLoading(false);
        setLiveStage(null);
    }


    return (
        <div
            className="
        flex min-h-screen
        flex-col bg-background
      "
        >
            {/* HEADER */}

            <header
                className="
          border-b bg-card
        "
            >
                <div
                    className="
            mx-auto flex w-full
            max-w-7xl
            items-center gap-3
            px-6 py-4
          "
                >
                    <div
                        className="
              flex h-10 w-10
              items-center justify-center
              rounded-xl bg-primary
              text-primary-foreground
            "
                    >
                        <Sparkles className="h-5 w-5" />
                    </div>

                    <div>
                        <h1
                            className="
                text-lg font-semibold
              "
                        >
                            KnowledgeHub AI
                        </h1>

                        <p
                            className="
                text-xs
                text-muted-foreground
              "
                        >
                            Ask questions from your
                            organization documents
                        </p>
                    </div>
                </div>
            </header>

            {/* CHAT */}

            <main
                className="
          mx-auto flex w-full max-w-7xl
          min-h-0 flex-1 flex-col sm:flex-row
        "
            >
                <aside
                    className="
            flex max-h-52 w-full shrink-0 flex-col
            border-b px-4 py-3 sm:max-h-none
            sm:w-64 sm:border-b-0 sm:border-r sm:py-5
          "
                >
                    <button
                        type="button"
                        onClick={startNewChat}
                        className="
              mb-5 flex items-center justify-center
              gap-2 rounded-lg bg-primary px-3 py-2.5
              text-sm font-medium text-primary-foreground
              hover:opacity-90 disabled:opacity-50
            "
                    >
                        <Plus className="h-4 w-4" />
                        New Chat
                    </button>

                    <div className="mb-2 px-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Recent chats
                    </div>

                    <div className="flex flex-row gap-1 overflow-x-auto sm:flex-1 sm:flex-col sm:overflow-x-hidden sm:overflow-y-auto">
                        {conversations.map((conversation) => (
                            <div
                                key={conversation.id}
                                className={`
                    group flex w-52 shrink-0 items-start gap-1 rounded-lg
                    sm:w-auto
                    ${activeConversationId === conversation.id
                                        ? "bg-muted"
                                        : "hover:bg-muted/70"
                                    }
                  `}
                            >
                                <button
                                    type="button"
                                    onClick={() =>
                                        void openConversation(conversation.id)
                                    }
                                    className="
                      flex min-w-0 flex-1 items-start gap-2
                      px-2 py-2 text-left disabled:opacity-50
                    "
                                >
                                    <MessageSquare className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                                    <span className="min-w-0 flex-1">
                                        <span className="block truncate text-sm">
                                            {conversation.title}
                                        </span>
                                        <span className="block text-xs text-muted-foreground">
                                            {formatRelativeDate(conversation.updatedAt)}
                                        </span>
                                    </span>
                                </button>

                                <button
                                    type="button"
                                    aria-label={`Delete ${conversation.title}`}
                                    onClick={(event) =>
                                        void removeConversation(event, conversation)
                                    }
                                    disabled={loading || loadingConversation}
                                    className="
                      m-1 rounded-md p-1.5 text-muted-foreground
                      opacity-60 hover:bg-destructive/10
                      hover:text-destructive disabled:opacity-30
                    "
                                >
                                    <Trash2 className="h-4 w-4" />
                                </button>
                            </div>
                        ))}
                    </div>
                </aside>

                <section className="flex min-w-0 flex-1 flex-col px-6">
                    <div className="flex-1 space-y-6 overflow-y-auto py-8">
                        {loadingConversation && (
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                <Loader2 className="h-4 w-4 animate-spin" />
                                Loading conversation...
                            </div>
                        )}

                        {!loadingConversation && messages.length === 0 && (
                            <EmptyState />
                        )}

                        {messages.map((message) => (
                            <ChatMessageComponent
                                key={message.id}
                                message={message}
                            />
                        ))}

                        {loading && (
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                <Loader2 className="h-4 w-4 animate-spin" />
                                {liveStage ??
                                    "Searching authorized documents..."}
                            </div>
                        )}
                    </div>

                    {/* ERROR */}

                    {error && (
                        <div
                            className="
              mb-3 rounded-lg
              border border-destructive/40
              bg-destructive/10
              px-4 py-3
              text-sm text-destructive
            "
                        >
                            {error}
                        </div>
                    )}

                    {/* INPUT */}

                    <form
                        onSubmit={handleSubmit}
                        className="
            sticky bottom-0
            bg-background
            pb-6 pt-3
          "
                    >
                        <div
                            className="
              flex items-center
              gap-2 rounded-xl
              border bg-card
              p-2 shadow-sm
            "
                        >
                            <input
                                value={question}

                                onChange={(event) =>
                                    setQuestion(event.target.value)
                                }

                                placeholder="
                Ask about a policy,
                SOP or document...
              "

                                className="
                flex-1 bg-transparent
                px-3 py-2
                text-sm outline-none
              "
                            />

                            <button
                                type="submit"

                                disabled={
                                    loading ||
                                    loadingConversation ||
                                    !question.trim()
                                }

                                className="
                flex h-10 w-10
                items-center justify-center
                rounded-lg bg-primary
                text-primary-foreground
                transition
                hover:opacity-90
                disabled:cursor-not-allowed
                disabled:opacity-50
              "
                            >
                                {loading ? (
                                    <Loader2
                                        className="
                    h-4 w-4
                    animate-spin
                  "
                                    />
                                ) : (
                                    <Send className="h-4 w-4" />
                                )}
                            </button>
                        </div>
                    </form>
                </section>
            </main>
        </div>
    );
}

function formatRelativeDate(value: string) {
    const timestamp = new Date(value).getTime();
    if (!Number.isFinite(timestamp)) {
        return "";
    }

    const days = Math.floor(
        (Date.now() - timestamp) / (24 * 60 * 60 * 1000),
    );
    if (days <= 0) {
        return "Today";
    }
    if (days === 1) {
        return "Yesterday";
    }
    if (days < 7) {
        return `${days} days ago`;
    }
    return new Date(value).toLocaleDateString();
}


function EmptyState() {

    return (
        <div
            className="
        flex min-h-[55vh]
        flex-col items-center
        justify-center text-center
      "
        >
            <div
                className="
          mb-4 flex h-14 w-14
          items-center justify-center
          rounded-2xl bg-muted
        "
            >
                <Sparkles className="h-6 w-6" />
            </div>

            <h2
                className="
          text-xl font-semibold
        "
            >
                Ask KnowledgeHub
            </h2>

            <p
                className="
          mt-2 max-w-md
          text-sm
          text-muted-foreground
        "
            >
                Ask questions about policies,
                procedures and other documents
                available to you.
            </p>
        </div>
    );
}