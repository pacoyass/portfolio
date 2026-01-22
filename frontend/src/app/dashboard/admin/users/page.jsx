import { getAllUsers, getRoles } from "@/data-access/admin/dal";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/Table";
import { RoleSelect } from "@/features/admin/components/RoleSelect";
import { Button } from "@/components/ui/Button";
import { ChevronLeft, ChevronRight, Search, ShieldCheck } from "lucide-react";
import Link from "next/link";

export default async function AdminUsersPage(props: {
    searchParams;
}) {
    const searchParams = await props.searchParams;
    const page = parseInt(searchParams.page || "1");
    const search = searchParams.search || "";

    const [usersData, roles] = await Promise.all([
        getAllUsers(page, 10, search),
        getRoles(),
    ]);

    const { users, pagination } = usersData;

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h2 className="text-xl font-bold text-h">User Management</h2>
                    <p className="text-sm text-m opacity-60">Control user access and permission levels</p>
                </div>

                <form className="relative w-full md:w-80">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-m opacity-40" />
                    <input
                        type="text"
                        name="search"
                        defaultValue={search}
                        placeholder="Search users..."
                        className="w-full bg-black/40 border border-white/10 rounded-xl pl-10 pr-4 py-2 text-sm text-h outline-none focus:ring-1 focus:ring-primary transition-all"
                    />
                </form>
            </div>

            <div className="glass-panel overflow-hidden border-primary/10">
                <Table>
                    <TableHeader className="bg-white/5">
                        <TableRow className="border-white/5 hover:bg-transparent">
                            <TableHead className="text-m font-bold uppercase tracking-wider text-[10px]">User</TableHead>
                            <TableHead className="text-m font-bold uppercase tracking-wider text-[10px]">Status</TableHead>
                            <TableHead className="text-m font-bold uppercase tracking-wider text-[10px]">Role</TableHead>
                            <TableHead className="text-m font-bold uppercase tracking-wider text-[10px]">Security</TableHead>
                            <TableHead className="text-m font-bold uppercase tracking-wider text-[10px]">Joined</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {users.length > 0 ? (
                            users.map((user) => (
                                <TableRow key={user.id} className="border-white/5 hover:bg-white/5 group">
                                    <TableCell>
                                        <div className="flex flex-col">
                                            <span className="font-medium text-h group-hover:text-primary transition-colors">{user.name}</span>
                                            <span className="text-xs text-m opacity-60">{user.email}</span>
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${user.isActive ? "bg-green-500/10 text-green-500" : "bg-red-500/10 text-red-500"
                                            }`}>
                                            {user.isActive ? "Active" : "Disabled"}
                                        </span>
                                    </TableCell>
                                    <TableCell>
                                        <RoleSelect
                                            userId={user.id}
                                            currentRole={user.role}
                                            availableRoles={roles}
                                        />
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-2">
                                            {user.mfaEnabled && (
                                                <div className="p-1 bg-blue-500/10 rounded text-blue-500" title="MFA Enabled">
                                                    <ShieldCheck className="w-3.5 h-3.5" />
                                                </div>
                                            )}
                                            {user.hasPasskeys && (
                                                <div className="p-1 bg-purple-500/10 rounded text-purple-500" title="Passkeys Registered">
                                                    <ShieldCheck className="w-3.5 h-3.5" />
                                                </div>
                                            )}
                                            {!user.mfaEnabled && !user.hasPasskeys && (
                                                <span className="text-[10px] text-m opacity-40 font-mono italic">None</span>
                                            )}
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-xs text-m">
                                        {new Date(user.createdAt).toLocaleDateString()}
                                    </TableCell>
                                </TableRow>
                            ))
                        ) : (
                            <TableRow>
                                <TableCell colSpan={5} className="h-40 text-center text-m">
                                    No users found matching your search.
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
                            <Link href={`/dashboard/admin/users?page=${pagination.page - 1}${search ? `&search=${search}` : ""}`}
                                className={pagination.page <= 1 ? "pointer-events-none opacity-40" : ""}>
                                <Button variant="outline" size="icon" className="h-8 w-8">
                                    <ChevronLeft className="w-4 h-4" />
                                </Button>
                            </Link>
                            <Link href={`/dashboard/admin/users?page=${pagination.page + 1}${search ? `&search=${search}` : ""}`}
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

