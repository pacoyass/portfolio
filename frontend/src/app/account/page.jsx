
import {
    LogOut,
    Settings,
    Shield,
    User as UserIcon,
} from "lucide-react";
import { redirect } from "next/navigation";
import React from "react";
import { Button } from "@/components/ui/Button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/Tabs";
import {
    getDevices,
    getPasskeys,
    getUser,
    verifySession,
} from "@/data-access/auth/dal";
import { logout } from "@/features/auth/actions/auth";
import { ProfileTab } from "@/features/dashboard/components/ProfileTab";
import { SecurityTab } from "@/features/dashboard/components/SecurityTab";

export const metadata = {
    title: "My Account | Advanced Auth System",
};

export default async function AccountPage() {
    const session = await verifySession();
    if (!session.isAuth) {
        redirect("/login");
    }

    // Parallel data fetching
    const [profile, devices, passkeys] = await Promise.all([
        getUser(),
        getDevices(),
        getPasskeys(),
    ]);

    if (!profile) {
        redirect("/login");
    }

    return (
        <div className="relative min-h-screen">
            {/* Mesh Background */}
            <div className="mesh-gradient-fixed" />

            <main className="relative z-10 p-4 md:p-8 lg:p-12">
                <div className="max-w-5xl mx-auto space-y-8">
                    {/* Global Header */}
                    <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 glass-panel p-6 shadow-2xl">
                        <div className="flex items-center gap-4">
                            <div className="p-3 bg-primary/10 rounded-2xl border border-primary/20">
                                <UserIcon className="w-6 h-6 text-primary" />
                            </div>
                            <div>
                                <h1 className="text-display text-gradient text-2xl">My Account</h1>
                                <p className="text-xs text-m uppercase tracking-[0.2em] opacity-60">
                                    Personal Settings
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
                                    Sign Out
                                </Button>
                            </form>
                        </div>
                    </header>

                    {/* Main Content Area */}
                    <Tabs defaultValue="profile" className="w-full">
                        <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-8 items-start">
                            <aside className="space-y-4 lg:sticky lg:top-8">
                                <div className="glass-panel p-2">
                                    <TabsList className="flex flex-col h-auto w-full items-stretch bg-transparent border-none p-0">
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
                                    </TabsList>
                                </div>

                                <div className="glass-panel p-6 hidden lg:block border-primary/10">
                                    <h3 className="text-xs font-bold text-h uppercase mb-4 tracking-wider flex items-center gap-2">
                                        <Settings className="w-3 h-3" />
                                        Account Meta
                                    </h3>
                                    <div className="space-y-4 text-xs text-m">
                                        <div className="flex justify-between">
                                            <span>Ref ID</span>
                                            <span className="text-h font-mono truncate max-w-[100px]">{profile.user.id.slice(0, 8)}...</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span>Status</span>
                                            <span className={`font-bold ${profile.user.isActive ? 'text-green-400' : 'text-red-400'}`}>
                                                {profile.user.isActive ? 'Active' : 'Inactive'}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </aside>

                            <div className="w-full min-h-[600px]">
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
                                    <SecurityTab
                                        devices={devices}
                                        user={profile.user}
                                        passkeys={passkeys}
                                    />
                                </TabsContent>
                            </div>
                        </div>
                    </Tabs>
                </div>
            </main>
        </div>
    );
}

