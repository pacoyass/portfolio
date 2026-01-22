import { Router } from "express";
import { authenticate, authorize } from "../../../core/middlewares/auth.middleware.js";
import { AdminController } from "../controllers/admin.controller.js";

const router = Router();

// Protect all routes with authentication and ADMIN/SUPERADMIN roles
router.use(authenticate);
router.use(authorize("ADMIN", "SUPERADMIN"));

/**
 * @route GET /api/admin/users
 * @desc Get all users with pagination
 */
router.get("/users", AdminController.getUsers);

/**
 * @route GET /api/admin/roles
 * @desc Get all available roles
 */
router.get("/roles", AdminController.getRoles);

/**
 * @route PATCH /api/admin/users/:userId/role
 * @desc Update a user's role
 */
router.patch("/users/:userId/role", AdminController.updateUserRole);

/**
 * @route GET /api/admin/audit-logs
 * @desc Get system-wide audit logs
 */
router.get("/audit-logs", AdminController.getAuditLogs);

export default router;

