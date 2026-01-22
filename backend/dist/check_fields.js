import "dotenv/config";
import prisma from "./core/config/prisma.js";
async function main() {
    console.log("DB URL:", process.env.DATABASE_URL);
    console.log("Checking User model...");
    // Check if isActive exists on the TYPE level (runtime check via proxy inspection or just usage)
    const user = await prisma.user.findFirst();
    if (user) {
        console.log("User isActive:", user.isActive);
    }
    else {
        console.log("No user found, but query succeeded.");
    }
    console.log("Checking Account model...");
    // Check provider_providerAccountId usage
    // We can't easily check if the argument is valid without making a call involving it.
    // Let's try to query with it.
    try {
        await prisma.account.findUnique({
            where: {
                provider_providerAccountId: {
                    provider: "test",
                    providerAccountId: "test",
                },
            },
        });
        console.log("Account findUnique with provider_providerAccountId: OK");
    }
    catch (e) {
        console.error("Account findUnique failed:", e.message);
    }
}
main()
    .catch((e) => console.error(e))
    .finally(async () => {
    await prisma.$disconnect();
});
