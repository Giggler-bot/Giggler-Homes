
import { prisma } from "../lib/prisma.js";

const BATCH_SIZE = 100;

type ExpiredRepresentation = {
  id: string;
  previousStatus: "PENDING" | "ACTIVE";
};

export async function runAgencyRepresentationExpiryBatch() {
  const now = new Date();

  const expired = await prisma.$transaction(async (tx) => {
    return tx.$queryRaw<ExpiredRepresentation[]>`
      WITH candidates AS (
        SELECT
          representation."id",
          representation."status"
        FROM "PropertyRepresentation" AS representation
        INNER JOIN "Property" AS property
          ON property."id" = representation."propertyId"
        WHERE
          (
            representation."status" = 'PENDING'
            AND representation."expiresAt" <= ${now}
          )
          OR
          (
            representation."status" = 'ACTIVE'
            AND representation."endsAt" <= ${now}
          )
        ORDER BY
          CASE
            WHEN representation."status" = 'PENDING'
              THEN representation."expiresAt"
            ELSE representation."endsAt"
          END ASC
        LIMIT ${BATCH_SIZE}
        FOR UPDATE OF property SKIP LOCKED
      )
      UPDATE "PropertyRepresentation" AS representation
      SET "status" = 'EXPIRED'
      FROM candidates
      WHERE
        representation."id" = candidates."id"
        AND (
          (
            representation."status" = 'PENDING'
            AND representation."expiresAt" <= ${now}
          )
          OR
          (
            representation."status" = 'ACTIVE'
            AND representation."endsAt" <= ${now}
          )
        )
      RETURNING
        representation."id",
        candidates."status" AS "previousStatus";
    `;
  });

  const expiredRequestsCount = expired.filter(
    (item) => item.previousStatus === "PENDING",
  ).length;

  const expiredMandatesCount = expired.filter(
    (item) => item.previousStatus === "ACTIVE",
  ).length;

  return {
    claimedCount: expired.length,
    expiredRequestsCount,
    expiredMandatesCount,
  };
}
