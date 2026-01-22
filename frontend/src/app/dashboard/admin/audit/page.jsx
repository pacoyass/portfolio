import { getSystemAuditLogs } from "@/data-access/admin/dal";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/Table";
import { Button } from "@/components/ui/Button";
import { ChevronLeft, ChevronRight, Activity, Terminal } from "lucide-react";
import Link from "next/link";

export default async function AdminAuditPage(props: {
    searchParams;
}) {
    const searchParams = await props.searchParams;
    const page = parseInt(searchParams.page || "1");

    const { logs, pagination } = await getSystemAuditLogs(page, 20);

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h2 className="text-xl font-bold text-h">System Audit Logs</h2>
                    <p className="text-sm text-m opacity-60">Complete history of all critical system events</p>
                </div>
            </div>

            <div className="glass-panel overflow-hidden border-primary/10">
                <Table>
                    <TableHeader className="bg-white/5">
                        <TableRow className="border-white/5 hover:bg-transparent">
                            <TableHead className="text-m font-bold uppercase tracking-wider text-[10px] w-[180px]">Timestamp</TableHead>
                            <TableHead className="text-m font-bold uppercase tracking-wider text-[10px] w-[200px]">User</TableHead>
                            <TableHead className="text-m font-bold uppercase tracking-wider text-[10px] w-[150px]">Action</TableHead>
                            <TableHead className="text-m font-bold uppercase tracking-wider text-[10px]">Description</TableHead>
                            <TableHead className="text-m font-bold uppercase tracking-wider text-[10px] w-[150px]">IP Address</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {logs.length > 0 ? (
                            logs.map((log) => (
                                <TableRow key={log.id} className="border-white/5 hover:bg-white/5 group">
                                    <TableCell className="text-xs font-mono text-m whitespace-nowrap">
                                        {new Date(log.createdAt).toLocaleString()}
                                    </TableCell>
                                    <TableCell>
                                        {log.user ? (
                                            <div className="flex flex-col">
                                                <span className="text-sm font-medium text-h truncate">{log.user.name}</span>
                                                <span className="text-[10px] text-m opacity-40 lowercase truncate">{log.user.email}</span>
                                            </div>
                                        ) : (
                                            <span className="text-xs text-m opacity-40 italic">System</span>
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-2">
                                            <div className={`p-1 rounded ${log.action.includes("FAIL") || log.action.includes("BLOCK")
                                                ? "bg-red-500/10 text-red-500"
                                                : "bg-primary/10 text-primary"
                                                }`}>
                                                <Terminal className="w-3 h-3" />
                                            </div>
                                            <span className="text-xs font-mono font-bold tracking-tight">{log.action}</span>
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-xs text-m max-w-xs">
                                        <p className="line-clamp-2" title={log.description}>{log.description}</p>
                                    </TableCell>
                                    <TableCell className="text-xs font-mono text-m opacity-60">
                                        {log.ipAddress || "Unknown"}
                                    </TableCell>
                                </TableRow>
                            ))
                        ) : (
                            <TableRow>
                                <TableCell colSpan={5} className="h-40 text-center text-m">
                                    No audit logs found.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>

                {/* Pagination */}
                {pagination.pages > 1 && (
                    <div className="flex justify-between items-center p-4 bg-white/5 border-t border-white/5">
                        <p className="text-xs text-m opacity-60">
                            Page {pagination.page} of {pagination.pages}
                        </p>
                        <div className="flex gap-2">
                            <Link href={`/dashboard/admin/audit?page=${pagination.page - 1}`}
                                className={pagination.page <= 1 ? "pointer-events-none opacity-40" : ""}>
                                <Button variant="outline" size="icon" className="h-8 w-8">
                                    <ChevronLeft className="w-4 h-4" />
                                </Button>
                            </Link>
                            <Link href={`/dashboard/admin/audit?page=${pagination.page + 1}`}
                                className={pagination.page >= pagination.pages ? "pointer-events-none opacity-40" : ""}>
                                <Button variant="outline" size="icon" className="h-8 w-8">
                                    <ChevronRight className="w-4 h-4" />
                                </Button>
                            </Link>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

