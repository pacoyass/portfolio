"use client";

import { GoogleLogin } from "@react-oauth/google";
import { startAuthentication } from "@simplewebauthn/browser";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Fingerprint,
  Loader2,
  Lock,
  LogIn,
  Mail,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useActionState, useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { getBrowserFingerprint } from "@/lib/fingerprint";
import {
  completeMfaChallenge,
  getPasskeyLoginOptions,
  googleLogin,
  login,
  verifyPasskeyLogin,
} from "../actions/auth";

export default function LoginForm() {
  const [state, action, isPending] = useActionState(login, undefined);
  const router = useRouter();
  const [googleError, setGoogleError] = React.useState(null);
  const [mfaCode, setMfaCode] = useState("");
  const [isMfaPending, setIsMfaPending] = useState(false);
  const [mfaError, setMfaError] = useState(null);
  const [useRecoveryCode, setUseRecoveryCode] = useState(false);
  const [fingerprint, setFingerprint] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);

  React.useEffect(() => {
    getBrowserFingerprint().then(setFingerprint);
    // Load rememberMe preference from localStorage
    const saved = localStorage.getItem("rememberMe");
    if (saved !== null) {
      setRememberMe(saved === "true");
    }
    setHasLoaded(true);
  }, []);

  // Save rememberMe preference to localStorage only after it has been loaded
  React.useEffect(() => {
    if (hasLoaded) {
      localStorage.setItem("rememberMe", rememberMe.toString());
    }
  }, [rememberMe, hasLoaded]);

  const [showPassword, setShowPassword] = useState(false);
  const [passkeyLoading, setPasskeyLoading] = useState(false);
  const [passkeyError, setPasskeyError] = useState(null);

  const [formState, setFormState] = React.useState({
    email: "",
    password: "",
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormState((prev) => ({ ...prev, [name]: value }));
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    setGoogleError(null);
    const res = await googleLogin(
      credentialResponse.credential,
      fingerprint,
      rememberMe,
    );
    if (res.success && res.redirectTo) {
      router.push(res.redirectTo);
    } else if (res.message) {
      setGoogleError(res.message);
    }
  };

  const handleMfaSubmit = async (e) => {
    e.preventDefault();
    if (!state?.userId || !mfaCode) return;

    setIsMfaPending(true);
    setMfaError(null);
    try {
      const res = await completeMfaChallenge(
        state.userId,
        mfaCode,
        useRecoveryCode,
        fingerprint,
        rememberMe,
      );
      if (res.success) {
        router.push("/dashboard");
      } else {
        setMfaError(res.message || "Invalid MFA code");
      }
    } catch (err) {
      setMfaError("Network error");
    } finally {
      setIsMfaPending(false);
    }
  };

  const handlePasskeyLogin = async () => {
    if (!formState.email) {
      setPasskeyError("Please enter your email first to use a passkey.");
      return;
    }
    setPasskeyLoading(true);
    setPasskeyError(null);
    try {
      const optionsRes = await getPasskeyLoginOptions(formState.email);
      if (optionsRes.status !== "success") {
        throw new Error(
          optionsRes.message || "No passkeys found for this email.",
        );
      }

      const assertionResponse = await startAuthentication(optionsRes.data);
      const verifyRes = await verifyPasskeyLogin(
        assertionResponse,
        fingerprint,
        rememberMe,
      );

      if (verifyRes.success) {
        router.push("/dashboard");
      } else {
        throw new Error(verifyRes.message || "Passkey authentication failed.");
      }
    } catch (err) {
      console.error(err);
      if (err.name === "NotAllowedError") {
        setPasskeyError("Login cancelled.");
      } else {
        setPasskeyError(err.message || "Passkey login failed.");
      }
    } finally {
      setPasskeyLoading(false);
    }
  };

  const isMfaRequired = state?.status === "mfa_required";

  // Parse error message for lockout time if applicable
  const lockoutMatch = state?.message?.match(/Try again in (\d+) minutes/);
  const lockoutTime = lockoutMatch ? parseInt(lockoutMatch[1]) : 0;

  const errorMessage =
    state?.message || googleError || passkeyError || mfaError;

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className="glass-panel w-full max-w-[440px] p-8 md:p-12 mb-0 overflow-hidden"
    >
      <AnimatePresence mode="wait">
        {isMfaRequired ? (
          <motion.div
            key="mfa-form"
            initial={{ x: 50, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -50, opacity: 0 }}
            className="space-y-6"
          >
            <header className="text-center mb-6">
              <div className="flex justify-center mb-4">
                <div className="p-3 bg-primary bg-opacity-20 rounded-2xl">
                  <Smartphone className="w-8 h-8 text-primary" />
                </div>
              </div>
              <h1 className="text-display text-2xl mb-2">Second Factor</h1>
              <p className="text-m text-sm">
                {useRecoveryCode
                  ? "Enter one of your emergency recovery codes."
                  : "Enter the code from your authenticator app."}
              </p>
            </header>

            {mfaError && (
              <Alert variant="destructive">
                <AlertDescription>{mfaError}</AlertDescription>
              </Alert>
            )}

            <form onSubmit={handleMfaSubmit} className="space-y-6">
              <div className="space-y-2">
                <Input
                  type="text"
                  value={mfaCode}
                  onChange={(e) =>
                    setMfaCode(
                      useRecoveryCode
                        ? e.target.value
                        : e.target.value.replace(/\D/g, "").slice(0, 6),
                    )
                  }
                  placeholder={useRecoveryCode ? "Recovery Code" : "000000"}
                  className="h-14 bg-white/5 border-white/10 text-center text-2xl tracking-[0.2em] focus:ring-primary/20"
                  required
                  autoFocus
                />
              </div>

              <Button
                type="submit"
                loading={isMfaPending}
                className="w-full h-12"
              >
                {isMfaPending ? "Verifying..." : "Verify Identity"}
              </Button>

              <button
                type="button"
                onClick={() => {
                  setUseRecoveryCode(!useRecoveryCode);
                  setMfaCode("");
                }}
                className="w-full text-xs text-m hover:text-primary transition-colors text-center"
              >
                {useRecoveryCode
                  ? "Use TOTP Code instead"
                  : "Lost access? Use a recovery code"}
              </button>
            </form>
          </motion.div>
        ) : (
          <motion.div
            key="login-form"
            initial={{ x: -50, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 50, opacity: 0 }}
          >
            <header className="text-center mb-10">
              <div className="flex justify-center mb-4">
                <div className="p-3 bg-primary bg-opacity-20 rounded-2xl">
                  <ShieldCheck className="w-8 h-8 text-primary" />
                </div>
              </div>
              <h1 className="text-display text-gradient text-4xl mb-2">
                Secure Entry
              </h1>
              <p className="text-m text-lg">Authorized access only</p>
            </header>

            {errorMessage && (
              <Alert variant={lockoutTime > 0 ? "destructive" : "destructive"} className="mb-6">
                <AlertDescription>
                  {lockoutTime > 0 ? (
                    <div className="flex flex-col gap-2">
                      <span className="font-semibold">Account Temporarily Locked</span>
                      <span>Too many failed attempts. Please try again in:</span>
                      <div className="text-2xl font-mono font-bold text-center py-2 bg-black/20 rounded">
                        {lockoutTime} minutes
                      </div>
                    </div>
                  ) : (
                    errorMessage
                  )}
                </AlertDescription>
              </Alert>
            )}

            <form action={action} className="flex flex-col gap-6">
              <input type="hidden" name="fingerprint" value={fingerprint} />
              <div className="flex flex-col gap-2">
                <Label htmlFor="email" className="text-xs font-medium text-m">
                  Email Address
                </Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-m" />
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    value={formState.email}
                    placeholder="johndoe@example.com"
                    className="pl-10"
                    required
                    disabled={isPending}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <div className="flex justify-between items-center px-1">
                  <Label
                    htmlFor="password"
                    className="text-xs font-medium text-m"
                  >
                    Password
                  </Label>
                  <Link
                    href="/auth/forgot-password"
                    className="text-xs text-primary font-semibold hover:underline"
                  >
                    Reset forgotten?
                  </Link>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-m" />
                  <Input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    value={formState.password}
                    placeholder="â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢"
                    className="pl-10 pr-10"
                    required
                    disabled={isPending}
                    onChange={handleChange}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-m hover:text-h transition-colors"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
              <div className="flex items-center gap-2 px-1">
                <input
                  type="checkbox"
                  id="rememberMe"
                  name="rememberMe"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-white/10 bg-white/5 text-primary focus:ring-primary/20"
                />
                <Label
                  htmlFor="rememberMe"
                  className="text-xs font-medium text-m cursor-pointer hover:text-h transition-colors"
                >
                  Keep me signed in
                </Label>
              </div>

              <div className="grid grid-cols-1 gap-3">
                <Button type="submit" loading={isPending} className="h-12">
                  <LogIn className="w-4 h-4 mr-2" />
                  Sign In Securely
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  onClick={handlePasskeyLogin}
                  disabled={isPending || passkeyLoading}
                  className="h-12 border-primary/20 hover:bg-primary/5 group"
                >
                  {passkeyLoading ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <Fingerprint className="w-4 h-4 mr-2 text-primary transition-transform group-hover:scale-110" />
                  )}
                  Login with Passkey
                </Button>
              </div>

              <div className="relative my-2">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-white border-opacity-10" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-transparent px-2 text-m">Or</span>
                </div>
              </div>

              <div className="flex justify-center">
                <GoogleLogin
                  onSuccess={handleGoogleSuccess}
                  onError={() => setGoogleError("Google Login Failed")}
                  theme="filled_black"
                  shape="pill"
                  width={344}
                />
              </div>
            </form>

            <footer className="mt-8 text-center text-m text-sm">
              New to the system?{" "}
              <Link
                href="/signup"
                className="text-primary font-bold hover:underline"
              >
                Create Credentials
              </Link>
            </footer>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
}

