import express from "express";
import cors from "cors";
import compression from "compression";
import helmet from "helmet";
import morgan from "morgan";

import cookieParser from "cookie-parser";

import { env } from "./config/env.js";
import { notFound } from "./middleware/notfound.js";
import { errorHandler } from "./middleware/errorHandler.js";

import { prisma } from "./lib/prisma.js";

import authRouter from "./modules/auth/auth.routes.js";
import adminRouter from "./modules/admin/admin.routes.js";

import locationRouter from "./modules/locations/location.routes.js";
import propertyRouter from "./modules/properties/property.routes.js";
import listingRouter from "./modules/listings/listing.routes.js";
import mediaRouter from "./modules/media/media.routes.js";
import amenityRouter from "./modules/amenity/amenity.routes.js";
import favoriteRouter from "./modules/favorites/favorite.routes.js";
import inquiryRouter from "./modules/inquiries/inquiry.routes.js";
import verificationRouter from "./modules/verification/verification.routes.js";
import reportRouter from "./modules/reports/report.routes.js";
import adminReportRouter from "./modules/reports/report.admin.routes.js";
import emailVerificationRouter from "./modules/email-verification/email-verification.routes.js";
import ownershipRouter from "./modules/ownership/ownership.routes.js";

import agencyRouter from "./modules/agency/agency.routes.js";
import agencyInvitationRouter from "./modules/agency/agency-invitation.routes.js";
import agencyMemberRouter from "./modules/agency/agency-member.routes.js";
import agencyRepresentationRouter from "./modules/agency/agency-representation.routes.js";
import professionalLicenceRouter from "./modules/agency/professional-licence.routes.js";
import individualProfessionalLicenceRouter from "./modules/agency/individual-professional-licence.routes.js";

const app = express();

// -----------------------------------------------------------------------------
// Security middleware
// -----------------------------------------------------------------------------

app.use(helmet());

app.use(
  cors({
    origin: env.frontendUrl,
    credentials: true,
  }),
);

// -----------------------------------------------------------------------------
// Performance and logging
// -----------------------------------------------------------------------------

app.use(compression());

app.use(
  morgan(env.nodeEnv === "production" ? "combined" : "dev", {
    skip: (req) =>
      req.path === "/api/v1/health" || req.path === "/api/v1/health/database",
  }),
);

// -----------------------------------------------------------------------------
// Request parsing
// -----------------------------------------------------------------------------

app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

// -----------------------------------------------------------------------------
// Health checks
// -----------------------------------------------------------------------------

// API liveness check
app.get("/api/v1/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Giggler Homes API is running",
  });
});

// Database readiness check
app.get("/api/v1/health/database", async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    res.status(200).json({
      success: true,
      message: "Database connection is working",
    });
  } catch {
    res.status(503).json({
      success: false,
      message: "Database connection is unavailable",
    });
  }
});

// -----------------------------------------------------------------------------
// API routes
// -----------------------------------------------------------------------------

app.use("/api/v1/auth", authRouter);

app.use("/api/v1/admin", adminRouter);

app.use("/api/v1/properties", propertyRouter);

app.use("/api/v1/listings", listingRouter);

app.use("/api/v1/media", mediaRouter);

app.use("/api/v1/locations", locationRouter);

app.use("/api/v1/amenities", amenityRouter);

app.use("/api/v1/favorites", favoriteRouter);

app.use("/api/v1/inquiries", inquiryRouter);

app.use("/api/v1/verifications", verificationRouter);

app.use("/api/v1/reports", reportRouter);

app.use("/api/v1/admin/reports", adminReportRouter);

app.use("/api/v1/emails", emailVerificationRouter);

app.use("/api/v1/ownership-invitations", ownershipRouter);

app.use("/api/v1/agencies", agencyRouter);

app.use("/api/v1/agencies", agencyInvitationRouter);

app.use("/api/v1/agencies", agencyMemberRouter);

app.use("/api/v1/agencies", agencyRepresentationRouter);

app.use("/api/v1/agencies", professionalLicenceRouter);

app.use("/api/v1/professional-licences", individualProfessionalLicenceRouter);

// -----------------------------------------------------------------------------
// 404 and global error handling
// -----------------------------------------------------------------------------

app.use(notFound);

app.use(errorHandler);

export default app;
