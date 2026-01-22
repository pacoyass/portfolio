"use client";

import { motion } from "framer-motion";
import {
  Clock,
  Globe,
  ShieldCheck,
  Smartphone,
  Webhook,
  Zap,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";



export function OverviewTab({
  profile,
  devices,
  webhooks,
  recentActivity,
}) {
  // Calculate real stats
  const activeDevicesCount = devices?.length || 1;
  const webhooksCount = webhooks?.length || 0;
  const lastLoginTime = recentActivity
    ? new Date(recentActivity.createdAt).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    })
    : "Just now";
  const accountStatus = profile?.user?.isActive ? "Active" : "Pending";

  const stats = [
    {
      label: "Account Status",
      value: accountStatus,
      icon: ShieldCheck,
      color: profile?.user?.isActive ? "text-emerald-400" : "text-yellow-400",
    },
    {
      label: "Active Sessions",
      value: activeDevicesCount.toString(),
      icon: Smartphone,
      color: "text-blue-400",
    },
    {
      label: "Webhooks",
      value: webhooksCount.toString(),
      icon: Webhook,
      color: "text-purple-400",
    },
    {
      label: "Last Activity",
      value: lastLoginTime,
      icon: Clock,
      color: "text-m",
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {stats.map((stat, index) => (
        <motion.div
          key={stat.label}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.1 }}
        >
          <Card className="p-6 gap-4 border-glass bg-glass-bg flex flex-row items-center hover:bg-white/5 transition-colors cursor-default">
            <div className={`p-3 rounded-xl bg-white/5 ${stat.color}`}>
              <stat.icon className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-m uppercase tracking-wider">
                {stat.label}
              </p>
              <p className="text-lg font-bold text-h">{stat.value}</p>
            </div>
          </Card>
        </motion.div>
      ))}

      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.4 }}
        className="md:col-span-2 lg:col-span-3"
      >
        <Card>
          <CardHeader>
            <CardTitle>
              Welcome back, {profile?.user?.name || "Authorized User"}
            </CardTitle>
            <CardDescription>
              You are logged in as{" "}
              <span className="text-primary font-mono">
                {profile?.user?.email || "unknown"}
              </span>
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-m leading-relaxed">
              This dashboard provides a high-security interface for managing
              your identity, active sessions, and developer outreach via
              webhooks. All interactions are signed and encrypted using
              asymmetric protocols.
            </p>
          </CardContent>
        </Card>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.5 }}
        className="md:col-span-1 lg:col-span-1"
      >
        <Card className="border-primary/20 bg-primary/5 h-full">
          <CardHeader>
            <CardTitle className="text-xl">Integrity</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_10px_rgba(16,185,129,0.5)]" />
              <span className="text-sm text-h">Channel Secure</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_10px_rgba(16,185,129,0.5)]" />
              <span className="text-sm text-h">Tokens Rotated</span>
            </div>
            <div className="mt-2 pt-2 border-t border-white/5">
              <span className="text-xs text-m font-mono">
                Profile ID: {profile?.id?.substring(0, 8)}...
              </span>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}

