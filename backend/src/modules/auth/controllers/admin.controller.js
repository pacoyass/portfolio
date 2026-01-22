
import { AdminService } from "../services/admin.service.js";


export class AdminController {
    /**
     * GET /api/admin/users
     */
    static async getUsers(req, res, next) {
        try {
            const page = parseInt(req.query.page) || 1;
            const limit = parseInt(req.query.limit) || 10;
            const search = req.query.search;

            const data = await AdminService.getUsers(page, limit, search);
            res.json({ status: "success", data });
        } catch (error) {
            next(error);
        }
    }

    /**
     * GET /api/admin/roles
     */
    static async getRoles(req, res, next) {
        try {
            const roles = await AdminService.getRoles();
            res.json({ status: "success", data: roles });
        } catch (error) {
            next(error);
        }
    }

    /**
     * PATCH /api/admin/users/:userId/role
     */
    static async updateUserRole(req, res, next) {
        try {
            const { userId } = req.params;
            const { role } = req.body;
            const adminId = req.user?.userId;

            const updatedUser = await AdminService.updateUserRole(userId, role, adminId);
            res.json({
                status: "success",
                data: updatedUser,
                message: "User role updated successfully",
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * GET /api/admin/audit-logs
     */
    static async getAuditLogs(req, res, next) {
        try {
            const page = parseInt(req.query.page) || 1;
            const limit = parseInt(req.query.limit) || 20;

            const data = await AdminService.getAuditLogs(page, limit);
            res.json({ status: "success", data });
        } catch (error) {
            next(error);
        }
    }
}

