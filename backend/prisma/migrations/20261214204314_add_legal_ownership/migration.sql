-- CreateEnum
CREATE TYPE "PropertyOwnershipInvitationStatus" AS ENUM ('PENDING', 'ACCEPTED', 'DECLINED', 'EXPIRED', 'REVOKED');

-- CreateTable
CREATE TABLE "PropertyOwner" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "name" TEXT NOT NULL,
    "email" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PropertyOwner_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PropertyOwnership" (
    "id" TEXT NOT NULL,
    "propertyId" TEXT NOT NULL,
    "propertyOwnerId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PropertyOwnership_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PropertyOwnershipInvitation" (
    "id" TEXT NOT NULL,
    "propertyId" TEXT NOT NULL,
    "invitedById" TEXT NOT NULL,
    "acceptedById" TEXT,
    "invitedEmail" TEXT NOT NULL,
    "invitedName" TEXT,
    "tokenHash" TEXT NOT NULL,
    "status" "PropertyOwnershipInvitationStatus" NOT NULL DEFAULT 'PENDING',
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "respondedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PropertyOwnershipInvitation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PropertyOwner_userId_key" ON "PropertyOwner"("userId");

-- CreateIndex
CREATE INDEX "PropertyOwner_email_idx" ON "PropertyOwner"("email");

-- CreateIndex
CREATE INDEX "PropertyOwnership_propertyOwnerId_idx" ON "PropertyOwnership"("propertyOwnerId");

-- CreateIndex
CREATE UNIQUE INDEX "PropertyOwnership_propertyId_propertyOwnerId_key" ON "PropertyOwnership"("propertyId", "propertyOwnerId");

-- CreateIndex
CREATE UNIQUE INDEX "PropertyOwnershipInvitation_tokenHash_key" ON "PropertyOwnershipInvitation"("tokenHash");

-- CreateIndex
CREATE INDEX "PropertyOwnershipInvitation_propertyId_status_idx" ON "PropertyOwnershipInvitation"("propertyId", "status");

-- CreateIndex
CREATE INDEX "PropertyOwnershipInvitation_invitedEmail_status_idx" ON "PropertyOwnershipInvitation"("invitedEmail", "status");

-- CreateIndex
CREATE INDEX "PropertyOwnershipInvitation_expiresAt_status_idx" ON "PropertyOwnershipInvitation"("expiresAt", "status");

-- CreateIndex
CREATE INDEX "PropertyOwnershipInvitation_invitedById_idx" ON "PropertyOwnershipInvitation"("invitedById");

-- CreateIndex
CREATE INDEX "PropertyOwnershipInvitation_acceptedById_idx" ON "PropertyOwnershipInvitation"("acceptedById");

-- AddForeignKey
ALTER TABLE "PropertyOwner" ADD CONSTRAINT "PropertyOwner_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PropertyOwnership" ADD CONSTRAINT "PropertyOwnership_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "Property"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PropertyOwnership" ADD CONSTRAINT "PropertyOwnership_propertyOwnerId_fkey" FOREIGN KEY ("propertyOwnerId") REFERENCES "PropertyOwner"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PropertyOwnershipInvitation" ADD CONSTRAINT "PropertyOwnershipInvitation_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "Property"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PropertyOwnershipInvitation" ADD CONSTRAINT "PropertyOwnershipInvitation_invitedById_fkey" FOREIGN KEY ("invitedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PropertyOwnershipInvitation" ADD CONSTRAINT "PropertyOwnershipInvitation_acceptedById_fkey" FOREIGN KEY ("acceptedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
