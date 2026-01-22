import { WebhookService } from "../services/webhook.service.js";
export class WebhookController {
    /**
     * POST /api/webhooks
     * Creates a new webhook.
     */
    static async create(req, res, next) {
        try {
            const userId = req.user?.userId;
            const { url, events } = req.body;
            const webhook = await WebhookService.createWebhook(userId, {
                url,
                events,
            });
            res.status(201).json({
                status: "success",
                data: webhook,
            });
        }
        catch (error) {
            next(error);
        }
    }
    /**
     * GET /api/webhooks
     * Lists all webhooks for the user.
     */
    static async list(req, res, next) {
        try {
            const userId = req.user?.userId;
            const webhooks = await WebhookService.listWebhooks(userId);
            res.json({
                status: "success",
                data: webhooks,
            });
        }
        catch (error) {
            next(error);
        }
    }
    /**
     * DELETE /api/webhooks/:id
     * Deletes a webhook.
     */
    static async delete(req, res, next) {
        try {
            const userId = req.user?.userId;
            const webhookId = req.params.id;
            await WebhookService.deleteWebhook(userId, webhookId);
            res.json({
                status: "success",
                message: "Webhook deleted successfully",
            });
        }
        catch (error) {
            next(error);
        }
    }
}
