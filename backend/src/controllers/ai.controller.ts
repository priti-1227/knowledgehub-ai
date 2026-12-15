import type {
    Request,
    Response,
    NextFunction,
} from "express";

import { aiService } from "../services/ai/ai.service.js";
import { prisma } from "@/lib/prisma.js";
import type { Prisma } from "@prisma/client";


export const askKnowledgeHub = async (
    req: Request,
    res: Response,
    next: NextFunction,
) => {
    try {
        const {
            question,
            conversationId,
            top_k,
            similarity_threshold,
        } = req.body;

        // ------------------------------------------------
        // 1. Validate question
        // ------------------------------------------------

        if (
            !question ||
            typeof question !== "string" ||
            !question.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Question is required.",
            });
        }

        if (Array.from(question).length > 2000) {
            return res.status(400).json({
                success: false,
                message: "Question must be 2000 characters or fewer.",
            });
        }

        if (
            conversationId !== undefined &&
            (typeof conversationId !== "string" ||
                !conversationId.trim())
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid conversation ID.",
            });
        }

        // ------------------------------------------------
        // 2. Make sure authenticated user exists
        // ------------------------------------------------

        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized.",
            });
        }

        // ------------------------------------------------
        // 3. Load trusted user information
        // ------------------------------------------------

        const user = await prisma.user.findUnique({
            where: {
                id: req.user.id,
            },

            select: {
                id: true,
                role: true,
                departmentId: true,
            },
        });

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "User not found.",
            });
        }

        const normalizedQuestion = question.trim();
        let conversation;

        if (conversationId) {
            conversation = await prisma.conversation.findFirst({
                where: {
                    id: conversationId,
                    userId: user.id,
                },
            });

            if (!conversation) {
                return res.status(404).json({
                    success: false,
                    message: "Conversation not found.",
                });
            }
        } else {
            const titleSource = normalizedQuestion.replace(/\s+/g, " ");
            const title = titleSource.length > 50
                ? `${titleSource.slice(0, 50).trimEnd()}...`
                : titleSource;

            conversation = await prisma.conversation.create({
                data: {
                    userId: user.id,
                    title,
                },
            });
        }

        const previousMessages = await prisma.message.findMany({
            where: {
                conversationId: conversation.id,
            },
            orderBy: [
                { createdAt: "desc" },
                { id: "desc" },
            ],
            take: 6,
            select: {
                role: true,
                content: true,
            },
        });

        const chatHistory = previousMessages
            .reverse()
            .map((message) => ({
                role: message.role === "USER" ? "user" as const : "assistant" as const,
                content: message.content,
            }));

        await prisma.$transaction([
            prisma.message.create({
                data: {
                    conversationId: conversation.id,
                    role: "USER",
                    content: normalizedQuestion,
                },
            }),
            prisma.conversation.update({
                where: { id: conversation.id },
                data: { updatedAt: new Date() },
            }),
        ]);

        // ------------------------------------------------
        // 4. Resolve user's department
        // ------------------------------------------------

        let departmentName: string | null = null;

        if (user.departmentId) {
            const department =
                await prisma.department.findUnique({
                    where: {
                        id: user.departmentId,
                    },

                    select: {
                        name: true,
                    },
                });

            departmentName =
                department?.name ?? null;
        }

        // ------------------------------------------------
        // 5. Build trusted AI access context
        // ------------------------------------------------

        const isAdmin =
            user.role === "ADMIN";

        const roles = [
            user.role,
        ];

        console.log(
            "AI ACCESS CONTEXT:",
            {
                userId: user.id,
                role: user.role,
                department:
                    departmentName,
                isAdmin,
            },
        );

        // ------------------------------------------------
        // 6. Call AI service
        // ------------------------------------------------

        const result =
            await aiService.chat({

                question:
                    normalizedQuestion,

                chat_history:
                    chatHistory,

                user_id:
                    user.id,

                department:
                    departmentName,

                roles,

                is_admin:
                    isAdmin,

                top_k:
                    top_k ?? 5,

                similarity_threshold:
                    similarity_threshold ?? 0.5,
            });

        await prisma.$transaction([
            prisma.message.create({
                data: {
                    conversationId: conversation.id,
                    role: "ASSISTANT",
                    content: result.answer,
                    answerStatus: result.answer_status,
                    sources: result.sources.map(
                        (source): Prisma.InputJsonObject => ({
                            chunk_id: source.chunk_id,
                            document_id: source.document_id,
                            document_version_id: source.document_version_id,
                            document_name: source.document_name,
                            page_number: source.page_number,
                            score: source.score,
                        }),
                    ),
                },
            }),
            prisma.conversation.update({
                where: { id: conversation.id },
                data: { updatedAt: new Date() },
            }),
        ]);

        // ------------------------------------------------
        // 7. Return response
        // ------------------------------------------------

        return res.status(200).json({
            success: true,
            data: {
                conversationId: conversation.id,
                title: conversation.title,
                ...result,
            },
        });

    } catch (error) {
        next(error);
    }
};

export const askKnowledgeHubStream = async (
    req: Request,
    res: Response,
    next: NextFunction,
) => {
    let upstreamAbort: AbortController | undefined;
    let completed = false;

    try {
        const {
            question,
            conversationId,
            top_k,
            similarity_threshold,
        } = req.body;

        if (
            !question ||
            typeof question !== "string" ||
            !question.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Question is required.",
            });
        }
        if (Array.from(question).length > 2000) {
            return res.status(400).json({
                success: false,
                message: "Question must be 2000 characters or fewer.",
            });
        }
        if (
            conversationId !== undefined &&
            (typeof conversationId !== "string" ||
                !conversationId.trim())
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid conversation ID.",
            });
        }
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized.",
            });
        }

        const user = await prisma.user.findUnique({
            where: { id: req.user.id },
            select: {
                id: true,
                role: true,
                departmentId: true,
            },
        });
        if (!user) {
            return res.status(401).json({
                success: false,
                message: "User not found.",
            });
        }

        const normalizedQuestion = question.trim();
        let conversation;
        if (conversationId) {
            conversation = await prisma.conversation.findFirst({
                where: {
                    id: conversationId,
                    userId: user.id,
                },
            });
            if (!conversation) {
                return res.status(404).json({
                    success: false,
                    message: "Conversation not found.",
                });
            }
        } else {
            const titleSource = normalizedQuestion.replace(/\s+/g, " ");
            const title = titleSource.length > 50
                ? `${titleSource.slice(0, 50).trimEnd()}...`
                : titleSource;
            conversation = await prisma.conversation.create({
                data: {
                    userId: user.id,
                    title,
                },
            });
        }

        const previousMessages = await prisma.message.findMany({
            where: { conversationId: conversation.id },
            orderBy: [
                { createdAt: "desc" },
                { id: "desc" },
            ],
            take: 6,
            select: {
                role: true,
                content: true,
            },
        });
        const chatHistory = previousMessages
            .reverse()
            .map((message) => ({
                role: message.role === "USER"
                    ? "user" as const
                    : "assistant" as const,
                content: message.content,
            }));

        await prisma.$transaction([
            prisma.message.create({
                data: {
                    conversationId: conversation.id,
                    role: "USER",
                    content: normalizedQuestion,
                },
            }),
            prisma.conversation.update({
                where: { id: conversation.id },
                data: { updatedAt: new Date() },
            }),
        ]);

        let departmentName: string | null = null;
        if (user.departmentId) {
            const department = await prisma.department.findUnique({
                where: { id: user.departmentId },
                select: { name: true },
            });
            departmentName = department?.name ?? null;
        }

        res.setHeader(
            "Content-Type",
            "text/event-stream",
        );
        res.setHeader("Cache-Control", "no-cache");
        res.setHeader("Connection", "keep-alive");
        res.setHeader("X-Accel-Buffering", "no");
        res.flushHeaders();

        res.write(
            `event: meta\n` +
            `data: ${JSON.stringify({
                conversationId: conversation.id,
                title: conversation.title,
            })}\n\n`,
        );

        upstreamAbort = new AbortController();
        res.on("close", () => {
            if (!completed) {
                upstreamAbort?.abort();
            }
        });

        const upstream = await aiService.chatStream(
            {
                question: normalizedQuestion,
                chat_history: chatHistory,
                user_id: user.id,
                department: departmentName,
                roles: [user.role],
                is_admin: user.role === "ADMIN",
                top_k: top_k ?? 5,
                similarity_threshold:
                    similarity_threshold ?? 0.5,
            },
            upstreamAbort.signal,
        );

        if (!upstream.body) {
            throw new Error("AI service stream was empty.");
        }

        const reader =
            upstream.body.getReader();
        const decoder =
            new TextDecoder();
        let buffer = "";
        let eventName = "";
        let eventData: string[] = [];

        const writeFrame = async () => {
            if (eventName === "stage" ||
                eventName === "token") {
                if (!res.destroyed) {
                    res.write(
                        `event: ${eventName}\n` +
                        `data: ${eventData.join("\n")}\n\n`,
                    );
                }
            }

            if (eventName === "error") {
                if (!res.destroyed) {
                    res.write(
                        `event: error\n` +
                        `data: ${eventData.join("\n")}\n\n`,
                    );
                }
                completed = true;
            }

            if (eventName === "done") {
                let donePayload: Record<string, unknown> = {};
                try {
                    donePayload = JSON.parse(
                        eventData.join("\n"),
                    ) as Record<string, unknown>;
                } catch {
                    throw new Error(
                        "AI service returned invalid done payload.",
                    );
                }

                const sources = Array.isArray(donePayload.sources)
                    ? donePayload.sources as Prisma.InputJsonObject[]
                    : [];
                await prisma.$transaction([
                    prisma.message.create({
                        data: {
                            conversationId: conversation.id,
                            role: "ASSISTANT",
                            content: String(donePayload.answer ?? ""),
                            answerStatus:
                                typeof donePayload.answer_status === "string"
                                    ? donePayload.answer_status
                                    : null,
                            sources,
                        },
                    }),
                    prisma.conversation.update({
                        where: { id: conversation.id },
                        data: { updatedAt: new Date() },
                    }),
                ]);

                if (!res.destroyed) {
                    res.write(
                        `event: done\n` +
                        `data: ${JSON.stringify({
                            conversationId: conversation.id,
                            title: conversation.title,
                            ...donePayload,
                        })}\n\n`,
                    );
                }
                completed = true;
            }

            eventName = "";
            eventData = [];
        };

        const processFrame = async (frame: string) => {
            eventName = "";
            eventData = [];
            for (const line of frame.split(/\r?\n/)) {
                if (line.startsWith("event:")) {
                    eventName = line.slice(6).trim();
                } else if (line.startsWith("data:")) {
                    eventData.push(
                        line.startsWith("data: ")
                            ? line.slice(6)
                            : line.slice(5).trim(),
                    );
                }
            }
            await writeFrame();
        };

        while (true) {
            const { value, done } =
                await reader.read();
            if (done) {
                break;
            }

            buffer += decoder.decode(value, { stream: true });
            let separator = /\r?\n\r?\n/.exec(buffer);
            while (separator) {
                await processFrame(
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
            await processFrame(buffer);
        }

        if (!completed && !res.destroyed) {
            res.write(
                `event: error\n` +
                `data: ${JSON.stringify({
                    message: "AI service stream ended unexpectedly.",
                })}\n\n`,
            );
        }
        if (!res.destroyed) {
            res.end();
        }
    } catch (error) {
        upstreamAbort?.abort();
        if (res.headersSent) {
            if (!res.destroyed) {
                res.write(
                    `event: error\n` +
                    `data: ${JSON.stringify({
                        message: error instanceof Error
                            ? error.message
                            : "AI stream failed.",
                    })}\n\n`,
                );
                res.end();
            }
            return;
        }
        next(error);
    }
};