"use client";

import { startRegistration } from "@simplewebauthn/browser";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Fingerprint,
  Key,
  Loader2,
  Monitor,
  Plus,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";

import {
  deletePasskey,
  getPasskeyRegistrationOptions,
  verifyPasskeyRegistration,
} from "@/features/auth/actions/auth";

export function PasskeySettings({
  hasPasskeys,
  passkeys,
}) {
  const [loading, setLoading] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const handleRegister = async () => {
    setLoading(true);
    setError(null);
    setSuccess(null);
    try {
      // 1. Get options from server
      const optionsRes = await getPasskeyRegistrationOptions();
      if (optionsRes.status !== "success") {
        throw new Error(
          optionsRes.message || "Failed to get registration options",
        );
      }

      // 2. Start browser registration
      const attestationResponse = await startRegistration(optionsRes.data);

      // 3. Verify on server
      const verifyRes = await verifyPasskeyRegistration(attestationResponse);
      if (verifyRes.status === "success") {
        setSuccess(
          "Passkey registered successfully! You can now use it to log in.",
        );
      } else {
        throw new Error(verifyRes.message || "Failed to verify passkey");
      }
    } catch (err) {
      console.error(err);
      if (err.name === "NotAllowedError") {
        setError("Registration cancelled.");
      } else {
        setError(err.message || "Passkey registration failed.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (
      !confirm(
        "Are you sure you want to remove this passkey? You won't be able to use it to log in anymore.",
      )
    )
      return;

    setDeletingId(id);
    setError(null);
    setSuccess(null);
    try {
      const res = await deletePasskey(id);
      if (res.status === "success") {
        setSuccess("Passkey removed successfully.");
      } else {
        throw new Error(res.message || "Failed to remove passkey");
      }
    } catch (err) {
      setError(err.message || "Failed to remove passkey");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <Card className="flex flex-col h-full border-glass">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-7">
        <div className="space-y-1">
          <CardTitle className="text-xl font-bold flex items-center gap-2">
            <Fingerprint className="w-5 h-5 text-primary" />
            Passkeys & Biometrics
          </CardTitle>
          <CardDescription className="text-m italic">
            Login securely using TouchID, FaceID, or hardware keys.
          </CardDescription>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={handleRegister}
          disabled={loading}
          className="border-primary/20 hover:bg-primary/10 hover:text-primary transition-all rounded-lg"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin mr-2" />
          ) : (
            <Plus className="w-4 h-4 mr-2" />
          )}
          Register Key
        </Button>
      </CardHeader>
      <CardContent className="flex-1 space-y-6">
        {error && (
          <Alert
            variant="destructive"
            className="bg-red-500/5 border-red-500/20"
          >
            <AlertDescription className="text-red-400 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" />
              {error}
            </AlertDescription>
          </Alert>
        )}
        {success && (
          <Alert className="bg-emerald-500/5 border-emerald-500/20">
            <AlertDescription className="text-emerald-400 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              {success}
            </AlertDescription>
          </Alert>
        )}

        <div className="space-y-4">
          {passkeys && passkeys.length > 0 ? (
            <div className="grid gap-3">
              {passkeys.map((pk) => (
                <div
                  key={pk.id}
                  className="group relative flex items-center justify-between p-4 bg-white/5 border border-white/5 hover:border-primary/20 hover:bg-white/[0.08] transition-all rounded-2xl overflow-hidden"
                >
                  <div className="flex items-center gap-4">
                    <div className="p-2.5 rounded-xl bg-primary/10 border border-primary/20 text-primary transition-transform group-hover:scale-110">
                      <ShieldCheck className="w-5 h-5" />
                    </div>
                    <div className="space-y-1">
                      <p className="font-semibold text-h leading-none">
                        {pk.name || pk.deviceType || "Biometric Key"}
                      </p>
                      <div className="flex items-center gap-3 text-[10px] uppercase tracking-wider text-m font-bold opacity-50">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          Added {new Date(pk.createdAt).toLocaleDateString()}
                        </span>
                        {pk.lastUsedAt && (
                          <span className="flex items-center gap-1">
                            <Monitor className="w-3 h-3" />
                            Used {new Date(pk.lastUsedAt).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleDelete(pk.id)}
                    disabled={deletingId === pk.id}
                    className="text-red-400/50 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-all"
                  >
                    {deletingId === pk.id ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Trash2 className="w-4 h-4" />
                    )}
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center p-12 bg-white/5 border border-dashed border-white/10 rounded-3xl space-y-4">
              <div className="p-4 rounded-full bg-white/5">
                <Key className="w-8 h-8 text-m opacity-20" />
              </div>
              <div className="text-center">
                <p className="text-h font-medium">No Passkeys Found</p>
                <p className="text-sm text-m opacity-60 max-w-[240px] mt-1">
                  Upgrade your security with passwordless biometric login.
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="mt-auto p-4 bg-primary/5 border border-primary/10 rounded-2xl flex items-start gap-3">
          <div className="p-1.5 rounded-lg bg-primary/20">
            <ShieldCheck className="w-4 h-4 text-primary" />
          </div>
          <div>
            <p className="text-xs font-bold text-h uppercase tracking-wider mb-1">
              Security Recommendation
            </p>
            <p className="text-xs text-m opacity-80 leading-relaxed">
              Passkeys provide resistance against phishing and credential
              stuffing. We recommend registering at least two keys (e.g., your
              phone and a computer) as a backup.
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

