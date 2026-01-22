"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Shield, Loader2, Check, X } from "lucide-react";
import { useRouter } from "next/navigation";

[];
}

export function RoleSelect({ userId, currentRole, availableRoles }) {
    const [role, setRole] = useState(currentRole);
    const [isUpdating, setIsUpdating] = useState(false);
    const [status, setStatus] = useState < "idle" | "success" | "error" > ("idle");
    const router = useRouter();

    const handleUpdate = async (newRole) => {
        if (newRole === currentRole) return;

        setIsUpdating(true);
        setStatus("idle");

        try {
            const response = await fetch(`http://localhost:5000/api/admin/users/${userId}/role`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    // cookies are sent automatically
                },
                body: JSON.stringify({ role: newRole }),
            });

            if (response.ok) {
                setRole(newRole);
                setStatus("success");
                router.refresh();
                setTimeout(() => setStatus("idle"), 3000);
            } else {
                setStatus("error");
                setTimeout(() => setStatus("idle"), 3000);
            }
        } catch (error) {
            console.error("Failed to update role:", error);
            setStatus("error");
            setTimeout(() => setStatus("idle"), 3000);
        } finally {
            setIsUpdating(false);
        }
    };

    return (
        <div className="flex items-center gap-2">
            <select
                value={role}
                disabled={isUpdating}
                onChange={(e) => handleUpdate(e.target.value)}
                className="bg-black/40 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-h focus:ring-1 focus:ring-primary outline-none transition-all"
            >
                {availableRoles.map((r) => (
                    <option key={r.name} value={r.name}>
                        {r.name}
                    </option>
                ))}
            </select>

            {isUpdating && <Loader2 className="w-3 h-3 animate-spin text-primary" />}
            {status === "success" && <Check className="w-3 h-3 text-green-500" />}
            {status === "error" && <X className="w-3 h-3 text-red-500" />}
        </div>
    );
}

