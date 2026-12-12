import { Router } from "express";
import { login, logout, register } from "./auth.controller.js";
import { authenticate } from "@/middleware/authenticate.js";

const router = Router();
export const logoutRoutes = Router();
/**
 * @swagger
 * /api/v1/auth/logout:
 *   post:
 *     summary: Log out the authenticated user and revoke the bearer token
 *     tags:
 *       - Authentication
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Logged out successfully
 *       401:
 *         description: Missing, invalid, expired, or revoked token
 */
/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Login user
 *     tags:
 *       - Authentication
 *
 *     requestBody:
 *       required: true
 *
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *
 *             required:
 *               - email
 *               - password
 *
 *             properties:
 *
 *               email:
 *                 type: string
 *                 example: admin@knowledgehub.com
 *
 *               password:
 *                 type: string
 *                 example: Password@123
 *
 *     responses:
 *
 *       200:
 *         description: Login successful
 *
 *       401:
 *         description: Invalid credentials
 */

router.post("/login", login);
/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: Register a new user
 *     tags:
 *       - Authentication
 *
 *     requestBody:
 *       required: true
 *
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *
 *             required:
 *               - fullName
 *               - email
 *               - password
 *
 *             properties:
 *
 *               fullName:
 *                 type: string
 *                 example: Priti Rathore
 *
 *               email:
 *                 type: string
 *                 example: priti@gmail.com
 *
 *               password:
 *                 type: string
 *                 example: Password@123
 *
 *               role:
 *                 type: string
 *                 example: ADMIN
 *
 *     responses:
 *
 *       201:
 *         description: User registered successfully
 *
 *       400:
 *         description: Validation failed
 *
 *       409:
 *         description: User already exists
 */
router.post("/register", register);

logoutRoutes.post("/logout", authenticate, logout);

export default router;