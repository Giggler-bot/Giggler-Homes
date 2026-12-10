-- CreateEnum
CREATE TYPE "LocationLevel" AS ENUM ('REGION', 'DISTRICT', 'AREA');

-- AlterTable
ALTER TABLE "Location" ADD COLUMN     "level" "LocationLevel" NOT NULL DEFAULT 'REGION',
ADD COLUMN     "parentId" TEXT;

-- CreateIndex
CREATE INDEX "Location_level_idx" ON "Location"("level");

-- CreateIndex
CREATE INDEX "Location_parentId_idx" ON "Location"("parentId");

-- AddForeignKey
ALTER TABLE "Location" ADD CONSTRAINT "Location_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "Location"("id") ON DELETE SET NULL ON UPDATE CASCADE;
