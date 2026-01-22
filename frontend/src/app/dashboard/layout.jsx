import { redirect } from "next/navigation";
import { verifySession } from "@/data-access/auth/dal";

export default async function DashboardLayout({
    children,
}) {
    const session = await verifySession();

    if (!session.isAuth) {
        redirect("/login");
    }

    if (!["ADMIN", "SUPERADMIN"].includes(session.role)) {
        console.log(`[DashboardLayout] Unauthorized role: ${session.role}. Redirecting to /account`);
        redirect("/account");
    }

    return <>{children}</>;
}

