"use client";

import { AlertTriangle, Check, Loader2, X } from "lucide-react";
import React, { useEffect, useMemo, useRef, useState } from "react";





const requirements = [
    { label: "At least 12 characters", regex: /.{12,}/ },
    { label: "One uppercase letter", regex: /[A-Z]/ },
    { label: "One lowercase letter", regex: /[a-z]/ },
    { label: "One digit", regex: /[0-9]/ },
    { label: "One special character", regex: /[@$!%*?&#^()_\-+=\[\]{}|\\:";'<>,./~`]/ },
];

export function PasswordStrengthIndicator({ password }) {
    const [breachStatus, setBreachStatus] = useState({ isBreached: null, breachCount: null, isLoading: false });

    const debounceTimer = useRef(null);

    const { strength, metRequirements } = useMemo(() => {
        const met = requirements.map((req) => req.regex.test(password));
        const count = met.filter(Boolean).length;
        return { strength: count, metRequirements: met };
    }, [password]);

    // Debounced breach check
    useEffect(() => {
        if (password.length < 8) {
            setBreachStatus({ isBreached: null, breachCount: null, isLoading: false });
            return;
        }

        setBreachStatus((prev) => ({ ...prev, isLoading: true }));

        if (debounceTimer.current) {
            clearTimeout(debounceTimer.current);
        }

        debounceTimer.current = setTimeout(async () => {
            try {
                const response = await fetch("http://localhost:5000/api/auth/check-breach", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ password }),
                });
                const data = await response.json();
                if (data.status === "success") {
                    setBreachStatus({
                        isBreached: data.data.isBreached,
                        breachCount: data.data.breachCount,
                        isLoading: false,
                    });
                } else {
                    setBreachStatus({ isBreached: null, breachCount: null, isLoading: false });
                }
            } catch {
                setBreachStatus({ isBreached: null, breachCount: null, isLoading: false });
            }
        }, 500);

        return () => {
            if (debounceTimer.current) {
                clearTimeout(debounceTimer.current);
            }
        };
    }, [password]);

    const strengthLabel = useMemo(() => {
        if (breachStatus.isBreached) return { text: "Breached", color: "bg-red-600" };
        if (strength === 0) return { text: "", color: "" };
        if (strength <= 2) return { text: "Weak", color: "bg-red-500" };
        if (strength <= 4) return { text: "Medium", color: "bg-yellow-500" };
        return { text: "Strong", color: "bg-green-500" };
    }, [strength, breachStatus.isBreached]);

    const progressWidth = breachStatus.isBreached ? 100 : (strength / requirements.length) * 100;

    if (!password) return null;

    return (
        <div className="mt-3 space-y-3">
            {/* Breach Warning */}
            {breachStatus.isBreached && (
                <div className="flex items-start gap-2 p-3 rounded-lg bg-red-500/10 border border-red-500/30">
                    <AlertTriangle className="w-4 h-4 text-red-400 mt-0.5 flex-shrink-0" />
                    <div className="text-xs text-red-300">
                        <strong>Password Compromised!</strong>
                        <p className="mt-1 opacity-80">
                            This password has been exposed in{" "}
                            <strong>{breachStatus.breachCount?.toLocaleString()}</strong> data breaches.
                            Choose a different password.
                        </p>
                    </div>
                </div>
            )}

            {/* Progress Bar */}
            <div className="space-y-1">
                <div className="flex justify-between text-xs">
                    <span className="text-m flex items-center gap-1">
                        Password Strength
                        {breachStatus.isLoading && <Loader2 className="w-3 h-3 animate-spin" />}
                    </span>
                    <span
                        className={`font-semibold ${breachStatus.isBreached
                            ? "text-red-400"
                            : strengthLabel.text === "Weak"
                                ? "text-red-400"
                                : strengthLabel.text === "Medium"
                                    ? "text-yellow-400"
                                    : "text-green-400"
                            }`}
                    >
                        {strengthLabel.text}
                    </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                    <div
                        className={`h-full transition-all duration-300 ease-out ${strengthLabel.color}`}
                        style={{ width: `${progressWidth}%` }}
                    />
                </div>
            </div>

            {/* Requirements Checklist */}
            <ul className="grid grid-cols-1 gap-1.5 text-xs">
                {requirements.map((req, index) => (
                    <li
                        key={req.label}
                        className={`flex items-center gap-2 transition-colors ${metRequirements[index] ? "text-green-400" : "text-m opacity-60"
                            }`}
                    >
                        {metRequirements[index] ? (
                            <Check className="w-3.5 h-3.5" />
                        ) : (
                            <X className="w-3.5 h-3.5" />
                        )}
                        {req.label}
                    </li>
                ))}
            </ul>
        </div>
    );
}

