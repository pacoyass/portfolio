import { getAllUsers, getSystemAuditLogs } from "@/data-access/admin/dal";
import { Users, ShieldAlert, History, Activity } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";

export default async function AdminOverviewPage() {
    const [usersData, auditLogsData] = await Promise.all([
        getAllUsers(1, 1), // Just to get total count
        getSystemAuditLogs(1, 5), // Get 5 most recent logs
    ]);

    const totalUsers = usersData.pagination.total || 0;
    const recentLogs = auditLogsData.logs || [];

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <Card className="glass-panel border-primary/10">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-m">Total Users</CardTitle>
                        <Users className="w-4 h-4 text-primary" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-h">{totalUsers}</div>
                        <p className="text-xs text-m mt-1 opacity-60">Across all roles</p>
                    </CardContent>
                </Card>

                <Card className="glass-panel border-red-500/10">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-m">Security Level</CardTitle>
                        <ShieldAlert className="w-4 h-4 text-red-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-h">High</div>
                        <p className="text-xs text-m mt-1 opacity-60">Zero-Trust Active</p>
                    </CardContent>
                </Card>

                <Card className="glass-panel border-blue-500/10">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-m">System Load</CardTitle>
                        <Activity className="w-4 h-4 text-blue-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-h">Optimal</div>
                        <p className="text-xs text-m mt-1 opacity-60">All services operational</p>
                    </CardContent>
                </Card>

                <Card className="glass-panel border-green-500/10">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-m">Audit Status</CardTitle>
                        <History className="w-4 h-4 text-green-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-h">Active</div>
                        <p className="text-xs text-m mt-1 opacity-60">Full logging enabled</p>
                    </CardContent>
                </Card>
            </div>

            <div className="glass-panel p-6 border-primary/10">
                <h3 className="text-lg font-semibold text-h mb-6">Recent System Activity</h3>
                <div className="space-y-4">
                    {recentLogs.length > 0 ? (
                        recentLogs.map((log) => (
                            <div key={log.id} className="flex items-center gap-4 p-4 rounded-xl bg-white/5 border border-white/10">
                                <div className="p-2 bg-primary/10 rounded-lg text-primary">
                                    <Activity className="w-4 h-4" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-medium text-h truncate">{log.description}</p>
                                    <p className="text-xs text-m opacity-60">
                                        {log.user ? `${log.user.name} (${log.user.email})` : "System"} â€¢ {new Date(log.createdAt).toLocaleString()}
                                    </p>
                                </div>
                                <div className="text-xs font-mono text-m px-2 py-1 bg-black/20 rounded border border-white/5">
                                    {log.action}
                                </div>
                            </div>
                        ))
                    ) : (
                        <p className="text-sm text-m text-center py-8">No recent activity found.</p>
                    )}
                </div>
            </div>
        </div>
    );
}

