import type { Request, Response } from "express";
import { prisma } from "@/lib/prisma.js";

export async function listConversations(
    req: Request,
    res: Response,
) {
    const conversations = await prisma.conversation.findMany({
        where: { userId: req.user!.id },
        orderBy: { updatedAt: "desc" },
        select: {
            id: true,
            title: true,
            updatedAt: true,
            createdAt: true,
        },
    });

    return res.json({
        success: true,
        data: conversations,
    });
}

export async function getConversation(
    req: Request,
    res: Response,
) {
    const id = req.params.id;
    if (typeof id !== "string") {
        return res.status(404).json({
            success: false,
            message: "Conversation not found.",
        });
    }

    const conversation = await prisma.conversation.findFirst({
        where: {
            id,
            userId: req.user!.id,
        },
        select: {
            id: true,
            title: true,
            createdAt: true,
            updatedAt: true,
            messages: {
                orderBy: [
                    { createdAt: "asc" },
                    { id: "asc" },
                ],
                select: {
                    id: true,
                    role: true,
                    content: true,
                    answerStatus: true,
                    sources: true,
                    createdAt: true,
                },
            },
        },
    });

    if (!conversation) {
        return res.status(404).json({
            success: false,
            message: "Conversation not found.",
        });
    }

    return res.json({
        success: true,
        data: conversation,
    });
}

export async function deleteConversation(
    req: Request,
    res: Response,
) {
    const id = req.params.id;
    if (typeof id !== "string") {
        return res.status(404).json({
            success: false,
            message: "Conversation not found.",
        });
    }

    const result = await prisma.conversation.deleteMany({
        where: {
            id,
            userId: req.user!.id,
        },
    });

    if (result.count === 0) {
        return res.status(404).json({
            success: false,
            message: "Conversation not found.",
        });
    }

    return res.json({
        success: true,
        data: null,
        message: "Conversation deleted.",
    });
}
