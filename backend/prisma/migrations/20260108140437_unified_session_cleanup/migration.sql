/*
  Warnings:

  - You are about to drop the column `revoked` on the `refresh_tokens` table. All the data in the column will be lost.
  - Added the required column `userId` to the `blacklisted_tokens` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "blacklisted_tokens" ADD COLUMN     "reason" TEXT,
ADD COLUMN     "userId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "refresh_tokens" DROP COLUMN "revoked";

-- AddForeignKey
ALTER TABLE "blacklisted_tokens" ADD CONSTRAINT "blacklisted_tokens_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
