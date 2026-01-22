import crypto from "crypto";
import fetch from "node-fetch";
import { logger } from "../../../core/utils/logger.js";
import prisma from "../../../core/config/prisma.js";
import {
  BadRequestError,
  ForbiddenError,
  UnauthorizedError,
} from "../../../core/errors/errors.js";

import { ActivityLogService } from "../../../core/utils/activity.service.js";
import { AuditAction, AuditService } from "../../../core/utils/audit.service.js";

export class WebhookService {
  /**
   * Creates a new webhook for a user.
   */
  static async createWebhook(
    userId,
    data,
  ) {
    // Simple URL validation
    try {
      new URL(data.url);
    } catch (e) {
      throw new BadRequestError("Invalid webhook URL");
    }

    // Generate a high-entropy secret for HMAC signing
    const secret = crypto.randomBytes(32).toString("hex");

    const webhook = await prisma.webhook.create({
      data: {
        userId,
        url: data.url,
        secret,
        events: data.events,
      },
    });

    await AuditService.log({
      userId,
      action: AuditAction.CREATE_WEBHOOK,
      details: { url: data.url, events: data.events },
    });

    await ActivityLogService.log({
      userId,
      action: "CREATE_WEBHOOK",
      description: "Created a new webhook",
      metadata: { webhookId: webhook.id, url: data.url },
    });

    return webhook;
  }

  /**
   * Lists all webhooks for a user.
   */
  static async listWebhooks(userId) {
    return await prisma.webhook.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });
  }

  /**
   * Deletes a webhook.
   */
  static async deleteWebhook(userId, webhookId) {
    const webhook = await prisma.webhook.findUnique({
      where: { id: webhookId },
    });

    if (!webhook) throw new BadRequestError("Webhook not found");
    if (webhook.userId !== userId)
      throw new ForbiddenError("Not authorized to delete this webhook");

    await prisma.webhook.delete({
      where: { id: webhookId },
    });

    await AuditService.log({
      userId,
      action: AuditAction.DELETE_WEBHOOK,
      details: { webhookId, url: webhook.url },
    });

    await ActivityLogService.log({
      userId,
      action: "DELETE_WEBHOOK",
      description: "Deleted a webhook",
      metadata: { webhookId, url: webhook.url },
    });
  }

  /**
   * Triggers webhooks for a specific event.
   * This should ideally be called asynchronously (off the main request path).
   */
  static async triggerEvent(eventType, payload) {
    const webhooks = await prisma.webhook.findMany({
      where: {
        isActive: true,
        events: { has: eventType },
      },
    });

    // Fire and forget (in a real system, use an event bus/queue)
    webhooks.forEach((webhook) => {
      WebhookService.deliver(webhook, eventType, payload).catch((err) => {
        logger.error(
          `[WebhookService] Failed to deliver ${eventType} to ${webhook.url}:`,
          err,
        );
      });
    });
  }

  /**
   * Delivers the payload to a specific webhook and logs the outcome.
   */
  static async deliver(webhook, eventType, payload) {
    const startTime = Date.now();
    const body = JSON.stringify({
      event: eventType,
      timestamp: new Date().toISOString(),
      data: payload,
    });

    // Generate HMAC-SHA256 signature
    const signature = crypto
      .createHmac("sha256", webhook.secret)
      .update(body)
      .digest("hex");

    let status = null;
    let responseText = null;
    let errorMsg = null;

    try {
      const response = await fetch(webhook.url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Webhook-Signature": signature,
          "X-Webhook-Event": eventType,
          "User-Agent": "AntiGravity-Webhook-Bot/1.0",
        },
        body,
        ...({ timeout: 5000 }), // 5 second timeout (casting due to node-fetch type variations)
      });

      status = response.status;
      responseText = await response.text();
    } catch (err) {
      errorMsg = err.message;
    } finally {
      const duration = Date.now() - startTime;

      // Log attempt
      await prisma.webhookLog.create({
        data: {
          webhookId: webhook.id,
          eventType,
          payload,
          responseStatus: status,
          responseBody: responseText?.substring(0, 1000), // Truncate long bodies
          duration,
          error: errorMsg,
        },
      });
    }
  }
}

