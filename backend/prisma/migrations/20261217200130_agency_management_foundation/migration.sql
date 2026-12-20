/*
  Warnings:

  - A unique constraint covering the columns `[agencyId]` on the table `BusinessVerification` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "AgencyStatus" AS ENUM ('DRAFT', 'ACTIVE', 'SUSPENDED', 'CLOSED');

-- CreateEnum
CREATE TYPE "AgencyMemberRole" AS ENUM ('OWNER', 'ADMIN', 'AGENT');

-- CreateEnum
CREATE TYPE "AgencyMemberStatus" AS ENUM ('ACTIVE', 'SUSPENDED', 'REMOVED');

-- CreateEnum
CREATE TYPE "AgencyInvitationStatus" AS ENUM ('PENDING', 'ACCEPTED', 'DECLINED', 'EXPIRED', 'REVOKED');

-- CreateEnum
CREATE TYPE "RepresentationStatus" AS ENUM ('PENDING', 'ACTIVE', 'DECLINED', 'REVOKED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "LicenceKind" AS ENUM ('FIRM', 'BROKER', 'AGENT');

-- CreateEnum
CREATE TYPE "LicenceStatus" AS ENUM ('PENDING_VERIFICATION', 'ACTIVE', 'SUSPENDED', 'EXPIRED', 'REVOKED');

-- AlterEnum
ALTER TYPE "VerificationAuditKind" ADD VALUE 'LICENCE';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "VerificationDocumentType" ADD VALUE 'REAC_LICENCE';
ALTER TYPE "VerificationDocumentType" ADD VALUE 'PROPERTY_AUTHORIZATION';

-- AlterTable
ALTER TABLE "BusinessVerification" ADD COLUMN     "agencyId" TEXT;

-- AlterTable
ALTER TABLE "VerificationDocument" ADD COLUMN     "professionalLicenceId" TEXT,
ADD COLUMN     "propertyRepresentationId" TEXT;

-- CreateTable
CREATE TABLE "Agency" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "logoUrl" TEXT,
    "logoPublicId" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "locationId" TEXT,
    "licenceNumber" TEXT,
    "status" "AgencyStatus" NOT NULL DEFAULT 'DRAFT',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "Agency_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AgencyMember" (
    "id" TEXT NOT NULL,
    "agencyId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "role" "AgencyMemberRole" NOT NULL,
    "status" "AgencyMemberStatus" NOT NULL DEFAULT 'ACTIVE',
    "jobTitle" TEXT,
    "isPublic" BOOLEAN NOT NULL DEFAULT false,
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AgencyMember_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AgencyInvitation" (
    "id" TEXT NOT NULL,
    "agencyId" TEXT NOT NULL,
    "invitedById" TEXT NOT NULL,
    "acceptedById" TEXT,
    "invitedEmail" TEXT NOT NULL,
    "invitedName" TEXT,
    "role" "AgencyMemberRole" NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "status" "AgencyInvitationStatus" NOT NULL DEFAULT 'PENDING',
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "respondedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AgencyInvitation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProfessionalLicence" (
    "id" TEXT NOT NULL,
    "kind" "LicenceKind" NOT NULL,
    "issuer" TEXT NOT NULL DEFAULT 'REAC',
    "licenceNumber" TEXT NOT NULL,
    "status" "LicenceStatus" NOT NULL DEFAULT 'PENDING_VERIFICATION',
    "issuedAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3),
    "agencyId" TEXT,
    "userId" TEXT,
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "rejectionReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProfessionalLicence_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PropertyRepresentation" (
    "id" TEXT NOT NULL,
    "propertyId" TEXT NOT NULL,
    "agencyId" TEXT NOT NULL,
    "assignedMemberId" TEXT,
    "requestedById" TEXT NOT NULL,
    "confirmedById" TEXT,
    "reviewedById" TEXT,
    "status" "RepresentationStatus" NOT NULL DEFAULT 'PENDING',
    "startsAt" TIMESTAMP(3),
    "endsAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PropertyRepresentation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ListingPause" (
    "id" TEXT NOT NULL,
    "listingId" TEXT,
    "sourceListingId" TEXT NOT NULL,
    "sourceLicenceId" TEXT NOT NULL,
    "previousStatus" "ListingStatus" NOT NULL,
    "reason" TEXT NOT NULL,
    "pausedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resumedAt" TIMESTAMP(3),

    CONSTRAINT "ListingPause_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Agency_slug_key" ON "Agency"("slug");

-- CreateIndex
CREATE INDEX "Agency_status_idx" ON "Agency"("status");

-- CreateIndex
CREATE INDEX "Agency_locationId_idx" ON "Agency"("locationId");

-- CreateIndex
CREATE INDEX "Agency_deletedAt_idx" ON "Agency"("deletedAt");

-- CreateIndex
CREATE INDEX "AgencyMember_userId_idx" ON "AgencyMember"("userId");

-- CreateIndex
CREATE INDEX "AgencyMember_agencyId_status_idx" ON "AgencyMember"("agencyId", "status");

-- CreateIndex
CREATE INDEX "AgencyMember_agencyId_role_status_idx" ON "AgencyMember"("agencyId", "role", "status");

-- CreateIndex
CREATE UNIQUE INDEX "AgencyMember_agencyId_userId_key" ON "AgencyMember"("agencyId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "AgencyMember_id_agencyId_key" ON "AgencyMember"("id", "agencyId");

-- CreateIndex
CREATE UNIQUE INDEX "AgencyInvitation_tokenHash_key" ON "AgencyInvitation"("tokenHash");

-- CreateIndex
CREATE INDEX "AgencyInvitation_agencyId_status_idx" ON "AgencyInvitation"("agencyId", "status");

-- CreateIndex
CREATE INDEX "AgencyInvitation_invitedEmail_status_idx" ON "AgencyInvitation"("invitedEmail", "status");

-- CreateIndex
CREATE INDEX "AgencyInvitation_expiresAt_status_idx" ON "AgencyInvitation"("expiresAt", "status");

-- CreateIndex
CREATE INDEX "AgencyInvitation_invitedById_idx" ON "AgencyInvitation"("invitedById");

-- CreateIndex
CREATE INDEX "AgencyInvitation_acceptedById_idx" ON "AgencyInvitation"("acceptedById");

-- CreateIndex
CREATE INDEX "ProfessionalLicence_agencyId_status_idx" ON "ProfessionalLicence"("agencyId", "status");

-- CreateIndex
CREATE INDEX "ProfessionalLicence_userId_status_idx" ON "ProfessionalLicence"("userId", "status");

-- CreateIndex
CREATE INDEX "ProfessionalLicence_expiresAt_status_idx" ON "ProfessionalLicence"("expiresAt", "status");

-- CreateIndex
CREATE INDEX "ProfessionalLicence_reviewedById_idx" ON "ProfessionalLicence"("reviewedById");

-- CreateIndex
CREATE UNIQUE INDEX "ProfessionalLicence_issuer_licenceNumber_key" ON "ProfessionalLicence"("issuer", "licenceNumber");

-- CreateIndex
CREATE INDEX "PropertyRepresentation_propertyId_status_idx" ON "PropertyRepresentation"("propertyId", "status");

-- CreateIndex
CREATE INDEX "PropertyRepresentation_agencyId_status_idx" ON "PropertyRepresentation"("agencyId", "status");

-- CreateIndex
CREATE INDEX "PropertyRepresentation_assignedMemberId_idx" ON "PropertyRepresentation"("assignedMemberId");

-- CreateIndex
CREATE INDEX "PropertyRepresentation_requestedById_idx" ON "PropertyRepresentation"("requestedById");

-- CreateIndex
CREATE INDEX "PropertyRepresentation_expiresAt_status_idx" ON "PropertyRepresentation"("expiresAt", "status");

-- CreateIndex
CREATE INDEX "ListingPause_listingId_resumedAt_idx" ON "ListingPause"("listingId", "resumedAt");

-- CreateIndex
CREATE INDEX "ListingPause_sourceLicenceId_resumedAt_idx" ON "ListingPause"("sourceLicenceId", "resumedAt");

-- CreateIndex
CREATE INDEX "ListingPause_sourceListingId_idx" ON "ListingPause"("sourceListingId");

-- CreateIndex
CREATE UNIQUE INDEX "BusinessVerification_agencyId_key" ON "BusinessVerification"("agencyId");

-- CreateIndex
CREATE INDEX "VerificationDocument_professionalLicenceId_idx" ON "VerificationDocument"("professionalLicenceId");

-- CreateIndex
CREATE INDEX "VerificationDocument_propertyRepresentationId_idx" ON "VerificationDocument"("propertyRepresentationId");

-- AddForeignKey
ALTER TABLE "Agency" ADD CONSTRAINT "Agency_locationId_fkey" FOREIGN KEY ("locationId") REFERENCES "Location"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AgencyMember" ADD CONSTRAINT "AgencyMember_agencyId_fkey" FOREIGN KEY ("agencyId") REFERENCES "Agency"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AgencyMember" ADD CONSTRAINT "AgencyMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AgencyInvitation" ADD CONSTRAINT "AgencyInvitation_agencyId_fkey" FOREIGN KEY ("agencyId") REFERENCES "Agency"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AgencyInvitation" ADD CONSTRAINT "AgencyInvitation_invitedById_fkey" FOREIGN KEY ("invitedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AgencyInvitation" ADD CONSTRAINT "AgencyInvitation_acceptedById_fkey" FOREIGN KEY ("acceptedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProfessionalLicence" ADD CONSTRAINT "ProfessionalLicence_agencyId_fkey" FOREIGN KEY ("agencyId") REFERENCES "Agency"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProfessionalLicence" ADD CONSTRAINT "ProfessionalLicence_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProfessionalLicence" ADD CONSTRAINT "ProfessionalLicence_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PropertyRepresentation" ADD CONSTRAINT "PropertyRepresentation_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "Property"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PropertyRepresentation" ADD CONSTRAINT "PropertyRepresentation_agencyId_fkey" FOREIGN KEY ("agencyId") REFERENCES "Agency"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PropertyRepresentation" ADD CONSTRAINT "PropertyRepresentation_assignedMemberId_fkey" FOREIGN KEY ("assignedMemberId") REFERENCES "AgencyMember"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PropertyRepresentation" ADD CONSTRAINT "PropertyRepresentation_requestedById_fkey" FOREIGN KEY ("requestedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PropertyRepresentation" ADD CONSTRAINT "PropertyRepresentation_confirmedById_fkey" FOREIGN KEY ("confirmedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PropertyRepresentation" ADD CONSTRAINT "PropertyRepresentation_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ListingPause" ADD CONSTRAINT "ListingPause_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ListingPause" ADD CONSTRAINT "ListingPause_sourceLicenceId_fkey" FOREIGN KEY ("sourceLicenceId") REFERENCES "ProfessionalLicence"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BusinessVerification" ADD CONSTRAINT "BusinessVerification_agencyId_fkey" FOREIGN KEY ("agencyId") REFERENCES "Agency"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VerificationDocument" ADD CONSTRAINT "VerificationDocument_professionalLicenceId_fkey" FOREIGN KEY ("professionalLicenceId") REFERENCES "ProfessionalLicence"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VerificationDocument" ADD CONSTRAINT "VerificationDocument_propertyRepresentationId_fkey" FOREIGN KEY ("propertyRepresentationId") REFERENCES "PropertyRepresentation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Ensure a professional licence has exactly one holder.
ALTER TABLE "ProfessionalLicence"
ADD CONSTRAINT "ProfessionalLicence_exactly_one_holder"
CHECK (
  ("agencyId" IS NOT NULL AND "userId" IS NULL)
  OR
  ("agencyId" IS NULL AND "userId" IS NOT NULL)
);

-- Ensure licence kind matches its holder type.
ALTER TABLE "ProfessionalLicence"
ADD CONSTRAINT "ProfessionalLicence_kind_holder_check"
CHECK (
  ("kind" = 'FIRM' AND "agencyId" IS NOT NULL AND "userId" IS NULL)
  OR
  ("kind" IN ('BROKER', 'AGENT') AND "userId" IS NOT NULL AND "agencyId" IS NULL)
);