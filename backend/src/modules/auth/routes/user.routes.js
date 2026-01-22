import { Router } from "express";
import { authenticate } from "../../../core/middlewares/auth.middleware.js";
import { UserController } from "../controllers/user.controller.js";

const router = Router();

/**
 * @route GET /api/users/profile
 * @access Private
 */
router.get("/profile", authenticate, UserController.getProfile);

/**
 * @route PATCH /api/users/profile
 * @access Private
 */
router.patch("/profile", authenticate, UserController.updateProfile);

export default router;

