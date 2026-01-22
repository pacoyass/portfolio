import { redirect } from "next/navigation";
import { verifySession, getUser } from "@/data-access/auth/dal";
import { LayoutDashboard, Users, ShieldAlert, FileText, ChevronLeft } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";

export default async function AdminLayout({
    children,
}: {
    children,
}) {
    const session = await verifySession();
    if (!session.isAuth) {
        redirect("/login");
    }

    const profile = await getUser();
    const isAdmin = profile?.user.role === "ADMIN" || profile?.user.role === "SUPERADMIN";

    if (!isAdmin) {
        redirect("/dashboard");
    }

    return (
        <div className="relative min-h-screen">
            <div className="mesh-gradient-fixed" />

            <main className="relative z-10 p-4 md:p-8 lg:p-12">
                <div className="max-w-7xl mx-auto space-y-8">
                    {/* Admin Header */}
                    <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 glass-panel p-6 shadow-2xl border-red-500/10">
                        <div className="flex items-center gap-4">
                            <div className="p-3 bg-red-500/10 rounded-2xl border border-red-500/20">
                                <ShieldAlert className="w-6 h-6 text-red-500" />
                            </div>
                            <div>
                                <h1 className="text-display text-2xl bg-gradient-to-r from-red-400 to-orange-500 bg-clip-text text-transparent">
                                    Admin Control Center
                                </h1>
                                <p className="text-xs text-m uppercase tracking-[0.2em] opacity-60">
                                    Critical System Management
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-4">
                            <Link href="/dashboard">
                                <Button variant="outline" className="h-11 border-primary/20">
                                    <ChevronLeft className="w-4 h-4 mr-2" />
                                    User Dashboard
                                </Button>
                            </Link>
                        </div>
                    </header>

                    <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-8 items-start">
                        <aside className="space-y-4 lg:sticky lg:top-8">
                            <div className="glass-panel p-2">
                                <nav className="flex flex-col gap-1">
                                    <Link href="/dashboard/admin">
                                        <Button variant="ghost" className="w-full justify-start gap-4 h-12 px-4 hover:bg-red-500/10 hover:text-red-400">
                                            <LayoutDashboard className="w-4 h-4" />
                                            Overview
                                        </Button>
                                    </Link>
                                    <Link href="/dashboard/admin/users">
                                        <Button variant="ghost" className="w-full justify-start gap-4 h-12 px-4 hover:bg-red-500/10 hover:text-red-400">
                                            <Users className="w-4 h-4" />
                                            User Management
                                        </Button>
                                    </Link>
                                    <Link href="/dashboard/admin/audit">
                                        <Button variant="ghost" className="w-full justify-start gap-4 h-12 px-4 hover:bg-red-500/10 hover:text-red-400">
                                            <FileText className="w-4 h-4" />
                                            Audit Logs
                                        </Button>
                                    </Link>
                                </nav>
                            </div>
                        </aside>

                        <div className="w-full min-h-[600px]">
                            {children}
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}

