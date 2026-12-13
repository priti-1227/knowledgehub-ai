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