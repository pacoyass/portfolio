"use client";

import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Monitor,
  Shield,
  Smartphone,
  Trash2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState } from "react";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/Table";

import {
  revokeAllOtherSessions,
  revokeDevice,
} from "@/features/auth/actions/auth";
import { MFASettings } from "./MFASettings";
import { PasskeySettings } from "./PasskeySettings";

export function SecurityTab({
  devices,
  user,
  passkeys,
}) {
  const router = useRouter();
  const [revokeState, revokeAction, isRevokePending] = useActionState(
    revokeDevice,
    null,
  );

  const [revokeAllState, revokeAllAction, isRevokeAllPending] = useActionState(
    revokeAllOtherSessions,
    null,
  );

  const feedback = revokeState || revokeAllState;

  return (
    <div className="space-y-6">
      {feedback && (
        <Alert
          variant={feedback.message === "error" ? "destructive" : "default"}
          className={
            feedback.message === "success"
              ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-400"
              : ""
          }
        >
          <div className="flex items-center gap-2">
            {feedback.message === "success" ? (
              <CheckCircle2 className="w-4 h-4" />
            ) : (
              <AlertTriangle className="w-4 h-4" />
            )}
            <AlertDescription>{feedback.message}</AlertDescription>
          </div>
        </Alert>
      )}

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Active Sessions</CardTitle>
            <CardDescription>
              Review and manage devices currently authorized to access your
              account.
            </CardDescription>
          </div>
          <Shield className="w-8 h-8 text-primary opacity-50" />
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow className="border-glass hover:bg-transparent">
                <TableHead className="text-h">Device</TableHead>
                <TableHead className="text-h">IP Address</TableHead>
                <TableHead className="text-h">Last Activity</TableHead>
                <TableHead className="text-right text-h">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {devices && devices.length > 0 ? (
                devices.map((device) => (
                  <TableRow key={device.id} className="border-glass group">
                    <TableCell className="flex items-center gap-4 py-4">
                      <div className="p-2 rounded-lg bg-white/5 group-hover:bg-primary/10 transition-colors">
                        {device.userAgent.toLowerCase().includes("mobile") ? (
                          <Smartphone className="w-4 h-4 text-m group-hover:text-primary" />
                        ) : (
                          <Monitor className="w-4 h-4 text-m group-hover:text-primary" />
                        )}
                      </div>
                      <div className="flex flex-col">
                        <span
                          className="font-medium text-h truncate max-w-[200px]"
                          title={device.userAgent}
                        >
                          {device.os} / {device.browser}
                        </span>
                        <span className="text-[10px] text-m font-mono opacity-60 truncate max-w-[200px]">
                          {device.userAgent}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-m">
                      {device.lastIp}
                    </TableCell>
                    <TableCell className="text-m text-xs">
                      {new Date(device.lastLoginAt).toLocaleString()}
                    </TableCell>
                    <TableCell className="text-right">
                      <form
                        action={revokeAction}
                        onSubmit={(e) => {
                          if (
                            !confirm(
                              "Are you sure you want to terminate this session?",
                            )
                          ) {
                            e.preventDefault();
                          }
                        }}
                      >
                        <input
                          type="hidden"
                          name="deviceId"
                          value={device.id}
                        />
                        <Button
                          type="submit"
                          variant="ghost"
                          size="sm"
                          className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                          disabled={isRevokePending}
                        >
                          {isRevokePending ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Trash2 className="w-4 h-4" />
                          )}
                        </Button>
                      </form>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={4}
                    className="text-center py-12 text-m italic"
                  >
                    No active sessions detected.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <MFASettings mfaEnabled={user.mfaEnabled} />
        <PasskeySettings hasPasskeys={user.hasPasskeys} passkeys={passkeys} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="border-red-500/20 bg-red-500/5">
          <CardHeader>
            <div className="flex items-center gap-3 mb-1">
              <AlertTriangle className="w-5 h-5 text-red-400" />
              <CardTitle className="text-red-400 text-lg">
                Identity Lockdown
              </CardTitle>
            </div>
            <CardDescription>
              Mistrust all other devices and require immediate re-authentication
              everywhere else.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              action={revokeAllAction}
              onSubmit={(e) => {
                if (
                  !confirm(
                    "This will terminate ALL other active sessions on your account. Are you sure?",
                  )
                ) {
                  e.preventDefault();
                }
              }}
            >
              <Button
                type="submit"
                variant="destructive"
                className="w-full h-11"
                disabled={isRevokeAllPending}
              >
                {isRevokeAllPending ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Terminating...
                  </span>
                ) : (
                  "Terminate All Other Sessions"
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

