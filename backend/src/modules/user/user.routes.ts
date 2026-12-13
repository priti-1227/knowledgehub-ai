import { Router } from "express";
import { authenticate } from "@/middleware/authenticate.js";
import { authorize } from "@/middleware/authorize.js";
import { createUser, getUsers, updateUser } from "./user.controller.js";

const router = Router();

router.use(authenticate, authorize("ADMIN"));

router.get("/", getUsers);
router.post("/", createUser);
router.patch("/:id", updateUser);

export default router;
