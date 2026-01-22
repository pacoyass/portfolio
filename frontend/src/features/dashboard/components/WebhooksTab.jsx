"use client";

import {
  BadgeCheck,
  Link as LinkIcon,
  Loader2,
  Plus,
  ShieldCheck,
  Trash2,
  Webhook as WebhookIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import React, { useActionState, useState } from "react";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/Dialog";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { Switch } from "@/components/ui/Switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/Table";
import { createWebhook, deleteWebhook } from "../../auth/actions/auth";

const EVENT_TYPES = [
  { value: "user.*", label: "All User Events" },
  { value: "auth.login", label: "Successful Logins" },
  { value: "auth.logout", label: "Logouts" },
  { value: "security.device_revoked", label: "Device Revocations" },
  { value: "security.new_device", label: "New Device Detected" },
];

export function WebhooksTab({ webhooks }) {
  const [state, action, isPending] = useActionState(createWebhook, undefined);
  const [revokingId, setRevokingId] = useState(null);
  const [isOpen, setIsOpen] = useState(false);
  const router = useRouter();

  const handleDelete = async (id) => {
    if (!confirm("Are you sure you want to delete this webhook?")) return;
    setRevokingId(id);
    try {
      const res = await deleteWebhook(id);
      if (res.success) {
        router.refresh();
      } else {
        alert(res.message || "Failed to delete webhook");
      }
    } finally {
      setRevokingId(null);
    }
  };

  // Close dialog on success
  React.useEffect(() => {
    if (state?.success) {
      setIsOpen(false);
      router.refresh();
    }
  }, [state, router]);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Outgoing Webhooks</CardTitle>
            <CardDescription>
              Trigger external services when security events occur on your
              account.
            </CardDescription>
          </div>

          <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-2 h-10 px-4">
                <Plus className="w-4 h-4" />
                Add Webhook
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Register New Webhook</DialogTitle>
                <DialogDescription>
                  Your payload will be signed with a unique secret for
                  verification.
                </DialogDescription>
              </DialogHeader>

              <form action={action} className="space-y-6 py-4">
                {state?.message && !state.success && (
                  <Alert variant="destructive">
                    <AlertDescription>{state.message}</AlertDescription>
                  </Alert>
                )}

                <div className="space-y-2">
                  <Label htmlFor="url">Destination URL</Label>
                  <div className="relative">
                    <LinkIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-m" />
                    <Input
                      id="url"
                      name="url"
                      placeholder="https://your-api.com/webhook"
                      className="pl-10 h-11"
                      required
                      disabled={isPending}
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <Label className="text-sm font-bold uppercase tracking-wider text-m">
                    Event Subscriptions
                  </Label>
                  <div className="grid grid-cols-1 gap-3">
                    {EVENT_TYPES.map((event) => (
                      <div
                        key={event.value}
                        className="flex items-center justify-between p-3 rounded-xl border border-glass bg-white/5"
                      >
                        <div className="flex flex-col">
                          <span className="text-sm font-medium text-h">
                            {event.label}
                          </span>
                          <code className="text-[10px] text-primary">
                            {event.value}
                          </code>
                        </div>
                        <Switch
                          name="events"
                          value={event.value}
                          defaultChecked={event.value === "user.*"}
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <DialogFooter>
                  <Button
                    type="submit"
                    loading={isPending}
                    className="w-full h-12"
                  >
                    Establish Webhook
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow className="border-glass hover:bg-transparent">
                <TableHead className="text-h">Target URL</TableHead>
                <TableHead className="text-h">Event Payload</TableHead>
                <TableHead className="text-h">Status</TableHead>
                <TableHead className="text-right text-h">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {webhooks && webhooks.length > 0 ? (
                webhooks.map((webhook) => (
                  <TableRow key={webhook.id} className="border-glass group">
                    <TableCell
                      className="font-mono text-xs max-w-[240px] truncate py-4"
                      title={webhook.url}
                    >
                      <div className="flex items-center gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                        {webhook.url}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1.5 flex-wrap">
                        {webhook.events.map((e) => (
                          <span
                            key={e}
                            className="px-2.5 py-1 bg-primary/10 text-primary text-[10px] font-bold rounded-lg uppercase border border-primary/20"
                          >
                            {e.replace(".*", "")}
                          </span>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div
                          className={`w-2 h-2 rounded-full ${webhook.isActive ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" : "bg-gray-500"}`}
                        />
                        <span className="text-xs font-medium">
                          {webhook.isActive ? "Operational" : "Paused"}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-400 hover:text-red-300 hover:bg-red-500/10 h-9 w-9 p-0"
                        onClick={() => handleDelete(webhook.id)}
                        disabled={revokingId === webhook.id}
                      >
                        {revokingId === webhook.id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={4}
                    className="text-center py-16 text-m italic"
                  >
                    <div className="flex flex-col items-center gap-3">
                      <div className="p-4 rounded-3xl bg-white/5 border border-glass">
                        <WebhookIcon className="w-8 h-8 opacity-20" />
                      </div>
                      <p>No active webhooks found.</p>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card className="bg-primary/5 border-primary/20 p-6">
        <div className="flex items-start gap-4">
          <div className="p-2.5 rounded-xl bg-primary/20 text-primary">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h4 className="text-sm font-bold text-h">Zero-Trust Delivery</h4>
            <p className="text-xs text-m leading-relaxed">
              Every request contains an{" "}
              <code className="text-primary font-bold">
                X-Hub-Signature-256
              </code>{" "}
              header. Verify this signature using your unique secret to ensure
              the payload hasn't been tampered with.
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}

