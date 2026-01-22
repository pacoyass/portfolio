import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";
import { config } from "./index.js";
import { PrismaClient } from "@prisma/client";
const prismaClientSingleton = () => {
    const pool = new pg.Pool({ connectionString: config.db.url });
    const adapter = new PrismaPg(pool);
    return new PrismaClient({ adapter });
};
const prisma = globalThis.prisma ?? prismaClientSingleton();
export default prisma;
// Handle BigInt serialization
// @ts-expect-error
BigInt.prototype.toJSON = function () {
    const int = Number.parseInt(this.toString());
    return int ?? this.toString();
};
if (process.env.NODE_ENV !== "production")
    globalThis.prisma = prisma;
