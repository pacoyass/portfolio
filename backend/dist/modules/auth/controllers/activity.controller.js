import { ActivityLogService } from "../../../core/utils/activity.service.js";
export class ActivityLogController {
    /**
     * GET /api/activity
     * Returns the authenticated user's activity logs.
     */
    static async getMyActivity(req, res, next) {
        try {
            const userId = req.user?.userId;
            if (!userId) {
                return res
                    .status(401)
                    .json({ status: "fail", message: "Unauthorized" });
            }
            const page = parseInt(req.query.page) || 1;
            const limit = parseInt(req.query.limit) || 20;
            const action = req.query.action;
            const logs = await ActivityLogService.getUserActivity(userId, {
                page,
                limit,
                action,
            });
            res.json({
                status: "success",
                data: {
                    logs: logs.items,
                    pagination: logs.pagination,
                },
            });
        }
        catch (error) {
            next(error);
        }
    }
}
