import { UserService } from "../services/user.service.js";
export class UserController {
    /**
     * GET /api/users/profile
     */
    static async getProfile(req, res, next) {
        try {
            const userId = req.user?.userId;
            const profile = await UserService.getProfile(userId);
            res.json({ status: "success", data: { user: profile } });
        }
        catch (error) {
            next(error);
        }
    }
    /**
     * PATCH /api/users/profile
     */
    static async updateProfile(req, res, next) {
        try {
            const userId = req.user?.userId;
            const profile = await UserService.updateProfile(userId, req.body);
            if (req.body.name) {
                await UserService.updateName(userId, req.body.name);
            }
            res.json({
                status: "success",
                data: profile,
                message: "Profile updated successfully",
            });
        }
        catch (error) {
            next(error);
        }
    }
}
