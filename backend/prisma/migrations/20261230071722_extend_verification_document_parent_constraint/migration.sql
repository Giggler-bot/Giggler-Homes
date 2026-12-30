ALTER TABLE "VerificationDocument"
DROP CONSTRAINT "VerificationDocument_exactly_one_parent_check";

ALTER TABLE "VerificationDocument"
ADD CONSTRAINT "VerificationDocument_exactly_one_parent_check"
CHECK (
    num_nonnulls(
        "userVerificationId",
        "ownershipVerificationId",
        "businessVerificationId",
        "professionalLicenceId",
        "propertyRepresentationId"
    ) = 1
);