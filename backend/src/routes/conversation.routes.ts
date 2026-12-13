import { Router } from "express";
import { authenticate } from "../middleware/auth.middleware.js";
import {
    deleteConversation,
    getConversation,
    listConversations,
} from "../controllers/conversation.controller.js";

const router = Router();

router.use(authenticate);
router.get("/", listConversations);
router.get("/:id", getConversation);
router.delete("/:id", deleteConversation);

export default router;
