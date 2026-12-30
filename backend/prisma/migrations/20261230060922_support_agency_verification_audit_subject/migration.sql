-- AlterTable
ALTER TABLE "VerificationAuditLog"
ADD COLUMN "subjectAgencyId" TEXT,
ALTER COLUMN "subjectUserId" DROP NOT NULL;

-- CreateIndex
CREATE INDEX "VerificationAuditLog_subjectAgencyId_occurredAt_idx"
ON "VerificationAuditLog"("subjectAgencyId", "occurredAt");

-- AddForeignKey
ALTER TABLE "VerificationAuditLog"
ADD CONSTRAINT "VerificationAuditLog_subjectAgencyId_fkey"
FOREIGN KEY ("subjectAgencyId")
REFERENCES "Agency"("id")
ON DELETE RESTRICT
ON UPDATE CASCADE;

-- AddCheckConstraint
ALTER TABLE "VerificationAuditLog"
ADD CONSTRAINT "VerificationAuditLog_exactly_one_subject_check"
CHECK (
  (
    "subjectUserId" IS NOT NULL
    AND "subjectAgencyId" IS NULL
  )
  OR
  (
    "subjectUserId" IS NULL
    AND "subjectAgencyId" IS NOT NULL
  )
);