"use client";

import { motion } from "framer-motion";
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  Clock,
  Server,
  ShieldAlert,
  User,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/Button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";



export function ActivityTab({ logs, pagination }) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const getIcon = (action) => {
    if (action.includes("LOGIN"))
      return <User className="w-4 h-4 text-emerald-400" />;
    if (action.includes("DEVICE"))
      return <ShieldAlert className="w-4 h-4 text-primary" />;
    if (action.includes("PROFILE"))
      return <Activity className="w-4 h-4 text-blue-400" />;
    return <Server className="w-4 h-4 text-m" />;
  };

  const setPage = (newPage) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", newPage.toString());
    router.push(`?${params.toString()}`);
  };

  return (
    <Card className="flex flex-col h-full">
      <CardHeader>
        <CardTitle>Security Audit Log</CardTitle>
        <CardDescription>
          Review a chronological history of account access and security events.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex-grow">
        <div className="relative space-y-8 before:absolute before:inset-0 before:ml-5 before:-translate-x-px before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-glass-border before:to-transparent">
          {logs && logs.length > 0 ? (
            logs.map((log, index) => (
              <motion.div
                key={log.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
                className="relative flex items-center justify-between gap-6 overflow-hidden"
              >
                <div className="flex items-center gap-6 overflow-hidden">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/5 border border-glass shadow-xl relative z-10 backdrop-blur-md">
                    {getIcon(log.action)}
                  </div>
                  <div className="overflow-hidden">
                    <p className="text-sm font-semibold text-h truncate">
                      {log.action.replace(/_/g, " ")}
                    </p>
                    <p
                      className="text-xs text-m truncate"
                      title={log.description}
                    >
                      {log.description}
                    </p>
                  </div>
                </div>
                <div className="text-right whitespace-nowrap hidden md:block shrink-0">
                  <div className="flex items-center justify-end gap-2 text-[10px] text-m">
                    <Clock className="w-3 h-3" />
                    {new Date(log.createdAt).toLocaleString()}
                  </div>
                  <p className="text-[9px] text-primary/60 font-mono mt-1 tracking-wider">
                    {log.ipAddress}
                  </p>
                </div>
              </motion.div>
            ))
          ) : (
            <div className="text-center py-20 text-m italic flex flex-col items-center gap-4">
              <div className="p-4 rounded-full bg-white/5">
                <Activity className="w-8 h-8 opacity-20" />
              </div>
              <span>No security events recorded in this scope.</span>
            </div>
          )}
        </div>
      </CardContent>

      {pagination && pagination.totalPages > 1 && (
        <CardFooter className="flex items-center justify-between border-t border-glass pt-6 px-8">
          <div className="text-xs text-m">
            Page <span className="text-h font-bold">{pagination.page}</span> of{" "}
            <span className="text-h font-bold">{pagination.totalPages}</span>
            <span className="mx-2 opacity-30">|</span>
            Total <span className="text-h font-bold">{pagination.total}</span>{" "}
            events
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={pagination.page <= 1}
              onClick={() => setPage(pagination.page - 1)}
              className="h-9 px-3 border-glass hover:bg-white/5"
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => setPage(pagination.page + 1)}
              className="h-9 px-3 border-glass hover:bg-white/5"
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </CardFooter>
      )}
    </Card>
  );
}

