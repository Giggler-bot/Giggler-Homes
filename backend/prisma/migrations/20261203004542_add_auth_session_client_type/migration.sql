-- CreateEnum
CREATE TYPE "ClientType" AS ENUM ('WEB', 'MOBILE');

-- AlterTable
ALTER TABLE "AuthSession" ADD COLUMN     "clientType" "ClientType" NOT NULL DEFAULT 'WEB';
