import { Router } from "express";
import { authenticate } from "../../../core/middlewares/auth.middleware.js";
import { WebhookController } from "../controllers/webhook.controller.js";

const router = Router();

/**
 * @route GET /api/webhooks
 * @desc List all user webhooks
 * @access Private
 */
router.get("/", authenticate, WebhookController.list);

/**
 * @route POST /api/webhooks
 * @desc Create a new webhook
 * @access Private
 */
router.post("/", authenticate, WebhookController.create);

/**
 * @route DELETE /api/webhooks/:id
 * @desc Delete a webhook
 * @access Private
 */
router.delete("/:id", authenticate, WebhookController.delete);

export default router;

