"use client";

import { GoogleLogin } from "@react-oauth/google";
import { motion } from "framer-motion";
import { Eye, EyeOff, Lock, Mail, ShieldPlus, User, UserPlus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useActionState } from "react";
import { Alert, AlertDescription } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { getBrowserFingerprint } from "@/lib/fingerprint";
import { googleLogin, signup } from "../actions/auth";
import { PasswordStrengthIndicator } from "./PasswordStrengthIndicator";

export default function SignupForm() {
  const [state, action, isPending] = useActionState(signup, undefined);
  const router = useRouter();
  const [googleError, setGoogleError] = React.useState(null);
  const [showPassword, setShowPassword] = React.useState(false);
  const [fingerprint, setFingerprint] = React.useState("");
  const [password, setPassword] = React.useState("");

  React.useEffect(() => {
    const fetchFingerprint = async () => {
      const fp = await getBrowserFingerprint();
      setFingerprint(fp);
    };
    fetchFingerprint();
  }, []);

  const handleGoogleSuccess = async (credentialResponse) => {
    setGoogleError(null);
    const res = await googleLogin(credentialResponse.credential, fingerprint);
    if (res.success && res.redirectTo) {
      router.push(res.redirectTo);
    } else if (res.message) {
      setGoogleError(res.message);
    }
  };

  const errorMessage = state?.message || googleError;

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className="glass-panel w-full max-w-[440px] p-8 md:p-12 mb-0"
    >
      <header className="text-center mb-10">
        <div className="flex justify-center mb-4">
          <div className="p-3 bg-primary bg-opacity-20 rounded-2xl">
            <ShieldPlus className="w-8 h-8 text-primary" />
          </div>
        </div>
        <h1 className="text-display text-gradient text-4xl mb-2">
          Vault Creation
        </h1>
        <p className="text-m text-lg">Define your secure identity</p>
      </header>

      {errorMessage && (
        <Alert variant="destructive" className="mb-6">
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      )}

      <form action={action} className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <Label htmlFor="name" className="text-xs font-medium text-m">
            Full Name
          </Label>
          <div className="relative">
            <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-m" />
            <Input
              id="name"
              name="name"
              placeholder="John Doe"
              className="pl-10"
              required
              disabled={isPending}
            />
          </div>
        </div>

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
              placeholder="johndoe@example.com"
              className="pl-10"
              required
              disabled={isPending}
            />
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="password" className="text-xs font-medium text-m">
            Password
          </Label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-m" />
            <Input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              placeholder="â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢"
              className="pl-10 pr-10"
              required
              disabled={isPending}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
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
          <PasswordStrengthIndicator password={password} />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="confirmPassword" className="text-xs font-medium text-m">
            Confirm Password
          </Label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-m" />
            <Input
              id="confirmPassword"
              name="confirmPassword"
              type={showPassword ? "text" : "password"}
              placeholder="â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢"
              className="pl-10 pr-10"
              required
              disabled={isPending}
            />
          </div>
        </div>

        <input type="hidden" name="fingerprint" value={fingerprint} />

        <Button type="submit" loading={isPending} className="mt-2 h-12">
          <UserPlus className="w-4 h-4 mr-2" />
          Create Identity
        </Button>

        <div className="relative my-4">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t border-white border-opacity-10" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-transparent px-2 text-m">Or register with</span>
          </div>
        </div>

        <div className="flex justify-center">
          <GoogleLogin
            onSuccess={handleGoogleSuccess}
            onError={() => setGoogleError("Google Authentication Failed")}
            theme="filled_black"
            shape="pill"
            width={344}
          />
        </div>
      </form>

      <footer className="mt-8 text-center text-m text-sm">
        Already recognized?{" "}
        <Link href="/login" className="text-primary font-bold hover:underline">
          Access Terminal
        </Link>
      </footer>
    </motion.section>
  );
}

