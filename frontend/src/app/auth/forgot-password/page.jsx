"use client";

import { AnimatePresence, motion } from "framer-motion";

import { ArrowLeft, CheckCircle2, Mail } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { forgotPassword } from "@/features/auth/actions/auth";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState <
    "idle" | "loading" | "success" | "error"
    > ("idle");
  const [message, setMessage] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus("loading");

    const result = await forgotPassword(email);
    if (result.success) {
      setStatus("success");
      setMessage(result.message);
    } else {
      setStatus("error");
      setMessage(result.message);
    }
  };

  return (
    <div className="mesh-gradient flex items-center justify-center p-4 min-h-screen">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-[440px]"
      >
        <Card>
          <AnimatePresence mode="wait">
            {status !== "success" ? (
              <motion.div key="form">
                <CardHeader>
                  <CardTitle>Reset Password</CardTitle>
                  <CardDescription>
                    Enter your email address and we'll send you a link to reset
                    your password.
                  </CardDescription>
                </CardHeader>

                <CardContent>
                  <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                    <div className="flex flex-col gap-2">
                      <Label htmlFor="email">Email Address</Label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-m" />
                        <Input
                          id="email"
                          type="email"
                          placeholder="name@example.com"
                          className="pl-10"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          required
                        />
                      </div>
                    </div>

                    {status === "error" && (
                      <Alert variant="destructive">
                        <AlertDescription>{message}</AlertDescription>
                      </Alert>
                    )}

                    <Button type="submit" loading={status === "loading"}>
                      Send Reset Link
                    </Button>
                  </form>
                </CardContent>
              </motion.div>
            ) : (
              <motion.div
                key="success"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="text-center"
              >
                <CardHeader className="items-center">
                  <div className="w-16 h-16 bg-emerald-500/20 rounded-full flex items-center justify-center mb-4">
                    <CheckCircle2 className="w-10 h-10 text-emerald-400" />
                  </div>
                  <CardTitle>Check your email</CardTitle>
                  <CardDescription>{message}</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-m">
                    If you don't receive an email within a few minutes, please
                    check your spam folder.
                  </p>
                </CardContent>
              </motion.div>
            )}
          </AnimatePresence>

          <CardFooter>
            <Link
              href="/login"
              className="flex items-center gap-2 text-sm text-m hover:text-primary transition-colors mx-auto"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Login
            </Link>
          </CardFooter>
        </Card>
      </motion.div>
    </div>
  );
}

