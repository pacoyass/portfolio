import "server-only";
import { cookies, headers } from "next/headers";
import { cache } from "react";
import { verifySession } from "../auth/dal";
import {
    type AdminAuditLogDTO,
    type AdminRoleDTO,
    type AdminUserDTO,
    mapToAdminAuditLogDTO,
    mapToAdminRoleDTO,
    mapToAdminUserDTO,
} from "./dto";

export const getAllUsers = cache(
    async (
        page = 1,
        limit = 10,
        search,
    ) => {
        const session = await verifySession();
        if (!session.isAuth) return { users: [], pagination: {} };

        try {
            const cookieStore = await cookies();
            const headersList = await headers();
            const userAgent = headersList.get("user-agent") || "";
            const accessToken = cookieStore.get("accessToken")?.value;

            const url = new URL("http://localhost:5000/api/admin/users");
            url.searchParams.append("page", page.toString());
            url.searchParams.append("limit", limit.toString());
            if (search) url.searchParams.append("search", search);

            const response = await fetch(url.toString(), {
                headers: {
                    Authorization: `Bearer ${accessToken}`,
                    "User-Agent": userAgent,
                },
                next: { revalidate: 0 },
            });

            const data = await response.json();
            if (data.status === "success") {
                return {
                    users: data.data.users.map(mapToAdminUserDTO),
                    pagination: data.data.pagination,
                };
            }
            return { users: [], pagination: {} };
        } catch (error) {
            console.error("[Admin DAL] getAllUsers failed:", error);
            return { users: [], pagination: {} };
        }
    },
);

export const getRoles = cache(async () => {
    const session = await verifySession();
    if (!session.isAuth) return [];

    try {
        const cookieStore = await cookies();
        const headersList = await headers();
        const userAgent = headersList.get("user-agent") || "";
        const accessToken = cookieStore.get("accessToken")?.value;

        const response = await fetch("http://localhost:5000/api/admin/roles", {
            headers: {
                Authorization: `Bearer ${accessToken}`,
                "User-Agent": userAgent,
            },
            next: { revalidate: 0 },
        });

        const data = await response.json();
        return data.status === "success" ? data.data.map(mapToAdminRoleDTO) : [];
    } catch (error) {
        console.error("[Admin DAL] getRoles failed:", error);
        return [];
    }
});

export const getSystemAuditLogs = cache(
    async (
        page = 1,
        limit = 20,
    ) => {
        const session = await verifySession();
        if (!session.isAuth) return { logs: [], pagination: {} };

        try {
            const cookieStore = await cookies();
            const headersList = await headers();
            const userAgent = headersList.get("user-agent") || "";
            const accessToken = cookieStore.get("accessToken")?.value;

            const response = await fetch(
                `http://localhost:5000/api/admin/audit-logs?page=${page}&limit=${limit}`,
                {
                    headers: {
                        Authorization: `Bearer ${accessToken}`,
                        "User-Agent": userAgent,
                    },
                    next: { revalidate: 0 },
                },
            );

            const data = await response.json();
            if (data.status === "success") {
                return {
                    logs: data.data.logs.map(mapToAdminAuditLogDTO),
                    pagination: data.data.pagination,
                };
            }
            return { logs: [], pagination: {} };
        } catch (error) {
            console.error("[Admin DAL] getSystemAuditLogs failed:", error);
            return { logs: [], pagination: {} };
        }
    },
);

