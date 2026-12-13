import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import authRoutes, { logoutRoutes } from "@/modules/auth/auth.routes.js";
import { errorMiddleware } from "@/middleware/error.middleware.js";
import documentRoutes from "@/modules/document/document.routes.js";
import departmentRoutes from "@/modules/department/department.routes.js";
import userRoutes from "@/modules/user/user.routes.js";
import { setupSwagger } from "@/config/swagger.js";
import aiRoutes from "@/routes/ai.routes.js";
import conversationRoutes from "@/routes/conversation.routes.js";




const app = express();

app.use(cors({
    exposedHeaders: ["Content-Disposition"],
}));
app.use(helmet());
app.use(morgan("dev"));
app.use(express.json());

app.get("/api/health", (_, res) => {
    res.json({
        success: true,
        message: "KnowledgeHub API is running 🚀",
    });
});
app.use("/api/auth", authRoutes);
app.use("/api/v1/auth", logoutRoutes);
app.use("/api/documents", documentRoutes);
app.use("/api/departments", departmentRoutes);
app.use("/api/users", userRoutes);

app.use("/api/v1", aiRoutes);
app.use("/api/v1/conversations", conversationRoutes);
app.use(errorMiddleware);
setupSwagger(app);
export default app;