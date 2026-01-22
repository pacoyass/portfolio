
import {
  Activity,
  LayoutDashboard,
  LogOut,
  Settings,
  Shield,
  User as UserIcon,
  Webhook,
} from "lucide-react";
import { redirect } from "next/navigation";
import React from "react";
import { Button } from "@/components/ui/Button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/Tabs";
import {
  getActivityLogs,
  getDevices,
  getPasskeys,
  getUser,
  getWebhooks,
  verifySession,
} from "@/data-access/auth/dal";
import { logout } from "@/features/auth/actions/auth";
import { ActivityTab } from "@/features/dashboard/components/ActivityTab";
// Subcomponents
import { OverviewTab } from "@/features/dashboard/components/OverviewTab";
import { ProfileTab } from "@/features/dashboard/components/ProfileTab";
import { SecurityTab } from "@/features/dashboard/components/SecurityTab";
import { WebhooksTab } from "@/features/dashboard/components/WebhooksTab";

export const metadata = {
  title: "Console | Advanced Auth System",
};

export default async function DashboardPage(props) {
  const searchParams = await props.searchParams;
  const page = parseInt(searchParams.page || "1");

  const session = await verifySession();
  if (!session.isAuth) {
    redirect("/login");
  }

  // Parallel data fetching for performance
  const [profile, devices, activityData, webhooks, passkeys] =
    await Promise.all([
      getUser(),
      getDevices(),
      getActivityLogs(page, 15),
      getWebhooks(),
      getPasskeys(),
    ]);

  const { logs: activityLogs, pagination } = activityData;

  return (
    <div className="relative min-h-screen">
      {/* Mesh Background */}
      <div className="mesh-gradient-fixed" />

      <main className="relative z-10 p-4 md:p-8 lg:p-12">
        <div className="max-w-7xl mx-auto space-y-8">
          {/* Global Header */}
          <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 glass-panel p-6 shadow-2xl">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-primary/10 rounded-2xl border border-primary/20">
                <LayoutDashboard className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h1 className="text-display text-gradient text-2xl">Console</h1>
                <p className="text-xs text-m uppercase tracking-[0.2em] opacity-60">
                  Management & Control
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4 w-full md:w-auto">
              <form action={logout} className="w-full md:w-auto">
                <Button
                  variant="outline"
                  className="w-full border-red-500/20 hover:bg-red-500/10 hover:text-red-400 group h-11"
                >
                  <LogOut className="w-4 h-4 mr-2 transition-transform group-hover:-translate-x-1" />
                  End Session
                </Button>
              </form>
            </div>
          </header>

          {/* Main Content Area */}
          <Tabs defaultValue="overview" className="w-full">
            <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-8 items-start">
              <aside className="space-y-4 lg:sticky lg:top-8">
                <div className="glass-panel p-2">
                  <TabsList className="flex flex-col h-auto w-full items-stretch bg-transparent border-none p-0">
                    <TabsTrigger
                      value="overview"
                      className="justify-start gap-4 h-12 px-4 data-[state=active]:bg-primary/20 data-[state=active]:text-primary data-[state=active]:border-primary/20 border border-transparent"
                    >
                      <LayoutDashboard className="w-4 h-4" />
                      Overview
                    </TabsTrigger>
                    <TabsTrigger
                      value="profile"
                      className="justify-start gap-4 h-12 px-4 data-[state=active]:bg-primary/20 data-[state=active]:text-primary data-[state=active]:border-primary/20 border border-transparent"
                    >
                      <UserIcon className="w-4 h-4" />
                      Profile
                    </TabsTrigger>
                    <TabsTrigger
                      value="security"
                      className="justify-start gap-4 h-12 px-4 data-[state=active]:bg-primary/20 data-[state=active]:text-primary data-[state=active]:border-primary/20 border border-transparent"
                    >
                      <Shield className="w-4 h-4" />
                      Security
                    </TabsTrigger>
                    <TabsTrigger
                      value="activity"
                      className="justify-start gap-4 h-12 px-4 data-[state=active]:bg-primary/20 data-[state=active]:text-primary data-[state=active]:border-primary/20 border border-transparent"
                    >
                      <Activity className="w-4 h-4" />
                      Activity
                    </TabsTrigger>
                    <TabsTrigger
                      value="webhooks"
                      className="justify-start gap-4 h-12 px-4 data-[state=active]:bg-primary/20 data-[state=active]:text-primary data-[state=active]:border-primary/20 border border-transparent"
                    >
                      <Webhook className="w-4 h-4" />
                      Webhooks
                    </TabsTrigger>
                  </TabsList>
                </div>

                <div className="glass-panel p-6 hidden lg:block border-primary/10">
                  <h3 className="text-xs font-bold text-h uppercase mb-4 tracking-wider flex items-center gap-2">
                    <Settings className="w-3 h-3" />
                    System Meta
                  </h3>
                  <div className="space-y-4 text-xs text-m">
                    <div className="flex justify-between">
                      <span>Version</span>
                      <span className="text-h font-mono">v2.4.0-public</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Protocol</span>
                      <span className="text-primary font-bold">PASETO v4</span>
                    </div>
                  </div>
                </div>
              </aside>

              <div className="w-full min-h-[600px]">
                <TabsContent
                  value="overview"
                  className="m-0 focus-visible:ring-0"
                >
                  <OverviewTab
                    profile={profile}
                    devices={devices}
                    webhooks={webhooks}
                    recentActivity={activityLogs ? activityLogs[0] : null}
                  />
                </TabsContent>
                <TabsContent
                  value="profile"
                  className="m-0 focus-visible:ring-0"
                >
                  <ProfileTab profile={profile} />
                </TabsContent>
                <TabsContent
                  value="security"
                  className="m-0 focus-visible:ring-0"
                >
                  {profile && (
                    <SecurityTab
                      devices={devices}
                      user={profile.user}
                      passkeys={passkeys}
                    />
                  )}
                </TabsContent>
                <TabsContent
                  value="activity"
                  className="m-0 focus-visible:ring-0"
                >
                  <ActivityTab logs={activityLogs} pagination={pagination} />
                </TabsContent>
                <TabsContent
                  value="webhooks"
                  className="m-0 focus-visible:ring-0"
                >
                  <WebhooksTab webhooks={webhooks} />
                </TabsContent>
              </div>
            </div>
          </Tabs>
        </div>
      </main>
    </div>
  );
}

