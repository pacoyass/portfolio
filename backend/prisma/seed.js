import prisma from "../src/core/config/prisma.js";

async function main() {
    console.log("[SEED] Starting database seed...");

    // 1. Create Roles
    const roles = [
        {
            name: "SUPERADMIN",
            description: "Super Administrator with unrestricted access",
            isSystem: true,
        },
        {
            name: "ADMIN",
            description: "System Administrator with full access",
            isSystem: true,
        },
        { name: "USER", description: "Standard User", isSystem: true },
    ];

    for (const role of roles) {
        await prisma.userRole.upsert({
            where: { name: role.name },
            update: {},
            create: role,
        });
        console.log(`[SEED] Role ensured: ${role.name}`);
    }

    // 2. Create Permissions
    const permissions = [
        {
            name: "users:read",
            resource: "users",
            action: "read",
            description: "Read user data",
        },
        {
            name: "users:write",
            resource: "users",
            action: "write",
            description: "Modify user data",
        },
        {
            name: "users:delete",
            resource: "users",
            action: "delete",
            description: "Delete users",
        },
        {
            name: "settings:manage",
            resource: "settings",
            action: "manage",
            description: "Manage system settings",
        },
    ];

    for (const perm of permissions) {
        await prisma.permission.upsert({
            where: { name: perm.name },
            update: {},
            create: perm,
        });
        console.log(`[SEED] Permission ensured: ${perm.name}`);
    }

    // 3. Assign Permissions to Roles
    const adminRole = await prisma.userRole.findUnique({
        where: { name: "ADMIN" },
        include: { permissions: true },
    });
    const userRole = await prisma.userRole.findUnique({
        where: { name: "USER" },
        include: { permissions: true },
    });

    const allPermissions = await prisma.permission.findMany();

    if (adminRole) {
        // Admin gets all permissions
        for (const perm of allPermissions) {
            const exists = await prisma.rolePermission.findFirst({
                where: { roleId: adminRole.id, permissionId: perm.id },
            });

            if (!exists) {
                await prisma.rolePermission.create({
                    data: { roleId: adminRole.id, permissionId: perm.id },
                });
                console.log(`[SEED] Assigned ${perm.name} to ADMIN`);
            }
        }
    }

    if (userRole) {
        // User gets specific permissions (e.g., users:read)
        const userPerms = allPermissions.filter((p) =>
            ["users:read"].includes(p.name),
        );
        for (const perm of userPerms) {
            const exists = await prisma.rolePermission.findFirst({
                where: { roleId: userRole.id, permissionId: perm.id },
            });

            if (!exists) {
                await prisma.rolePermission.create({
                    data: { roleId: userRole.id, permissionId: perm.id },
                });
                console.log(`[SEED] Assigned ${perm.name} to USER`);
            }
        }
    }

    console.log("[SEED] Database seed completed.");
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
