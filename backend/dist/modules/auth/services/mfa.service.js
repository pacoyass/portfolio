import crypto from "crypto";
import { authenticator } from "otplib";
import QRCode from "qrcode";
export class MfaService {
    /**
     * Generates a new TOTP secret for a user.
     */
    static generateSecret(email) {
        const secret = authenticator.generateSecret();
        const otpauth = authenticator.keyuri(email, "AdvancedAuthSystem", secret);
        return { secret, otpauth };
    }
    /**
     * Generates a QR code data URL for the given otpauth URI.
     */
    static async generateQRCode(otpauth) {
        try {
            return await QRCode.toDataURL(otpauth);
        }
        catch (err) {
            console.error("[MfaService] QR Code generation failed:", err);
            throw new Error("Could not generate QR code");
        }
    }
    /**
     * Verifies a TOTP token against a secret.
     */
    static verifyToken(token, secret) {
        return authenticator.verify({ token, secret });
    }
    /**
     * Generates a set of recovery codes.
     */
    static generateRecoveryCodes(count = 10) {
        const codes = [];
        for (let i = 0; i < count; i++) {
            codes.push(crypto.randomBytes(4).toString("hex").toUpperCase());
        }
        return codes;
    }
    /**
     * Hashes recovery codes for storage.
     */
    static hashCodes(codes) {
        return codes.map((code) => crypto.createHash("sha256").update(code).digest("hex"));
    }
}
