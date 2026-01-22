"use client";

import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Key,
  Loader2,
  Shield,
  Smartphone,
} from "lucide-react";
import { useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import {
  disableMfa,
  setupMfa,
  verifyMfaSetup,
} from "@/features/auth/actions/auth";

export function MFASettings({ mfaEnabled }) {
  const [isSettingUp, setIsSettingUp] = useState(false);
  const [setupData, setSetupData] = useState(null);
  const [token, setToken] = useState("");
  const [recoveryCodes, setRecoveryCodes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const handleStartSetup = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await setupMfa();
      if (res.status === "success") {
        setSetupData({ qrCode: res.data.qrCode, secret: res.data.secret });
        setIsSettingUp(true);
      } else {
        setError(res.message || "Failed to start MFA setup");
      }
    } catch (err) {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifySetup = async () => {
    if (!setupData || !token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await verifyMfaSetup(setupData.secret, token);
      if (res.status === "success") {
        setSuccess("MFA enabled successfully!");
        setRecoveryCodes(res.data.recoveryCodes);
        setIsSettingUp(false);
        setSetupData(null);
      } else {
        setError(res.message || "Invalid verification code");
      }
    } catch (err) {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  };

  const handleDisableMfa = async () => {
    if (
      !confirm(
        "Are you sure you want to disable MFA? This will make your account significantly less secure.",
      )
    )
      return;
    setLoading(true);
    setError(null);
    try {
      const res = await disableMfa();
      if (res.status === "success") {
        setSuccess("MFA disabled successfully");
        setIsSettingUp(false);
      } else {
        setError(res.message || "Failed to disable MFA");
      }
    } catch (err) {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    alert("Copied to clipboard!");
  };

  if (recoveryCodes.length > 0) {
    return (
      <Card className="border-emerald-500/20 bg-emerald-500/5">
        <CardHeader>
          <div className="flex items-center gap-3 mb-1">
            <CheckCircle2 className="w-6 h-6 text-emerald-400" />
            <CardTitle className="text-emerald-400">
              MFA Setup Complete!
            </CardTitle>
          </div>
          <CardDescription>
            Save these recovery codes in a safe place. They are the ONLY way to
            access your account if you lose your authenticator.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-2 p-4 bg-black/40 rounded-xl font-mono text-sm">
            {recoveryCodes.map((code, i) => (
              <div
                key={i}
                className="p-2 border border-white/5 rounded bg-white/5 flex justify-between items-center group"
              >
                <span>{code}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => copyToClipboard(code)}
                  className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <Copy className="w-3 h-3" />
                </Button>
              </div>
            ))}
          </div>
        </CardContent>
        <CardFooter>
          <Button onClick={() => setRecoveryCodes([])} className="w-full">
            I've saved my recovery codes
          </Button>
        </CardFooter>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Multi-Factor Authentication (TOTP)</CardTitle>
          <CardDescription>
            Add an extra layer of security to your account using TOTP (e.g.,
            Google Authenticator, Authy).
          </CardDescription>
        </div>
        <Shield
          className={`w-8 h-8 ${mfaEnabled ? "text-emerald-400" : "text-primary opacity-50"}`}
        />
      </CardHeader>
      <CardContent className="space-y-4">
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        {success && (
          <Alert className="border-emerald-500/50 bg-emerald-500/10 text-emerald-400">
            <AlertDescription>{success}</AlertDescription>
          </Alert>
        )}

        {isSettingUp && setupData ? (
          <div className="flex flex-col md:flex-row gap-8 items-center py-4">
            <div className="bg-white p-4 rounded-2xl">
              <img
                src={setupData.qrCode}
                alt="MFA QR Code"
                className="w-48 h-48"
              />
            </div>
            <div className="flex-1 space-y-4">
              <div className="space-y-2">
                <p className="text-sm text-m">
                  1. Scan this QR code with your authenticator app.
                </p>
                <p className="text-xs text-m opacity-60">
                  Manual entry key:{" "}
                  <code className="bg-white/5 px-2 py-1 rounded">
                    {setupData.secret}
                  </code>
                </p>
              </div>
              <div className="space-y-2">
                <p className="text-sm text-m">
                  2. Enter the 6-digit code from your app:
                </p>
                <input
                  type="text"
                  value={token}
                  onChange={(e) =>
                    setToken(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  placeholder="000000"
                  className="w-full h-12 bg-white/5 border border-white/10 rounded-xl px-4 text-center text-2xl tracking-[0.5em] focus:outline-none focus:border-primary/50"
                />
              </div>
              <div className="flex gap-3">
                <Button
                  onClick={handleVerifySetup}
                  disabled={loading || token.length !== 6}
                  className="bg-primary hover:bg-primary/90 text-white flex-1"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  ) : (
                    <Smartphone className="w-4 h-4 mr-2" />
                  )}
                  Verify and Enable
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => setIsSettingUp(false)}
                  disabled={loading}
                >
                  Cancel
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {mfaEnabled ? (
              <div className="flex items-center justify-between p-4 bg-emerald-500/5 border border-emerald-500/20 rounded-xl">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-emerald-500/10">
                    <Shield className="w-5 h-5 text-emerald-400" />
                  </div>
                  <div>
                    <p className="font-medium text-emerald-400">
                      Two-Factor Authentication is Active
                    </p>
                    <p className="text-xs text-emerald-400/60">
                      Your account is protected with an additional login step.
                    </p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  onClick={handleDisableMfa}
                  disabled={loading}
                  className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    "Disable"
                  )}
                </Button>
              </div>
            ) : (
              <div className="flex items-center justify-between p-4 bg-white/5 border border-white/10 rounded-xl">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-primary/10">
                    <AlertTriangle className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <p className="font-medium text-h">
                      Enable Two-Factor Authentication
                    </p>
                    <p className="text-xs text-m">
                      Add an extra layer of security to prevent unauthorized
                      access.
                    </p>
                  </div>
                </div>
                <Button onClick={handleStartSetup} disabled={loading}>
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    "Setup MFA"
                  )}
                </Button>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

