import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import pg from "pg";
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });
async function main() {
    console.log("Adapter connected.");
    console.log("Checking User model...");
    const user = await prisma.user.findFirst();
    if (user) {
        console.log("User found. Active status:", user.isActive);
    }
    else {
        console.log("No user found.");
    }
}
main()
    .catch((e) => console.error(e))
    .finally(() => prisma.$disconnect());
