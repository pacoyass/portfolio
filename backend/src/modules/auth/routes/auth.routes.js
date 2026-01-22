import { Router } from "express";
import { authenticate } from "../../../core/middlewares/auth.middleware.js";
import {
  authLimiter,
  refreshLimiter,
  passwordResetLimiter,
} from "../../../core/middlewares/rate-limit.middleware.js";
import { validate } from "../../../core/middlewares/validate.middleware.js";
import { AuthController } from "../controllers/auth.controller.js";
import { DeviceController } from "../controllers/device.controller.js";
import {
  googleLoginSchema,
  loginSchema,
  registerSchema,
} from "../schemas/auth.schemas.js";

const router = Router();

// CSRF Handshake Endpoint
router.get("/csrf", (req, res) => {
  // Middleware 'setCsrfCookie' handles the token generation and header setting
  res.json({
    status: "success",
    csrfToken: res.getHeader("x-csrf-token") || "",
  });
});

router.post(
  "/register",
  authLimiter,
  validate(registerSchema),
  AuthController.register,
);
router.post("/login", authLimiter, validate(loginSchema), AuthController.login);
router.post(
  "/google",
  authLimiter,
  validate(googleLoginSchema),
  AuthController.googleLogin,
);
router.post("/refresh", refreshLimiter, AuthController.refresh);
router.post("/logout", AuthController.logout);
router.post("/verify-email", AuthController.verifyEmail);
router.post(
  "/forgot-password",
  passwordResetLimiter,
  AuthController.forgotPassword,
);
router.post(
  "/reset-password",
  passwordResetLimiter,
  AuthController.resetPassword,
);
router.post("/check-breach", authLimiter, AuthController.checkBreach);
router.get("/session-status", authenticate, AuthController.sessionStatus);

// Device Management
router.get("/devices", authenticate, DeviceController.list);
router.delete("/devices", authenticate, DeviceController.revokeOthers);
router.delete("/devices/:id", authenticate, DeviceController.revoke);

// Multi-Factor Authentication
router.post("/mfa/verify", authLimiter, AuthController.completeMfaChallenge);
router.post("/mfa/setup", authenticate, AuthController.setupMfa);
router.post("/mfa/verify-setup", authenticate, AuthController.verifyMfaSetup);
router.delete("/mfa", authenticate, AuthController.disableMfa);

// Passkeys (WebAuthn)
router.get("/passkeys", authenticate, AuthController.listPasskeys);
router.delete("/passkeys/:id", authenticate, AuthController.deletePasskey);
router.post(
  "/passkeys/register/options",
  authenticate,
  AuthController.generatePasskeyRegistration,
);
router.post(
  "/passkeys/register/verify",
  authenticate,
  AuthController.verifyPasskeyRegistration,
);
router.post(
  "/passkeys/login/options",
  authLimiter,
  AuthController.generatePasskeyLogin,
);
router.post(
  "/passkeys/login/verify",
  authLimiter,
  AuthController.verifyPasskeyLogin,
);

export default router;

