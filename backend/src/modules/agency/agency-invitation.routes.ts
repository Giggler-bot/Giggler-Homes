
import { Router } from "express";

import { authenticate } from "../../middleware/authenticate.js";
import { validateRequest } from "../../middleware/validateRequest.js";

import {
  createAgencyInvitationController,
  getAgencyInvitationsController,
  acceptAgencyInvitationController,
  declineAgencyInvitationController,
  revokeAgencyInvitationController,
} from "./agency-invitation.controller.js";

import {
  createAgencyInvitationSchema,
  getAgencyInvitationsSchema,
  acceptAgencyInvitationSchema,
  declineAgencyInvitationSchema,
  revokeAgencyInvitationSchema,
} from "./agency-invitation.validation.js";

const agencyInvitationRouter = Router();

// All agency invitation routes require authentication.
agencyInvitationRouter.use(authenticate);

// Accept an invitation.
agencyInvitationRouter.post(
  "/invitations/accept",
  validateRequest(acceptAgencyInvitationSchema),
  acceptAgencyInvitationController,
);

// Decline an invitation.
agencyInvitationRouter.post(
  "/invitations/decline",
  validateRequest(declineAgencyInvitationSchema),
  declineAgencyInvitationController,
);

// Create an agency invitation.
agencyInvitationRouter.post(
  "/:agencyId/invitations",
  validateRequest(createAgencyInvitationSchema),
  createAgencyInvitationController,
);

// Retrieve agency invitations.
agencyInvitationRouter.get(
  "/:agencyId/invitations",
  validateRequest(getAgencyInvitationsSchema),
  getAgencyInvitationsController,
);

// Revoke an agency invitation.
agencyInvitationRouter.patch(
  "/:agencyId/invitations/:invitationId/revoke",
  validateRequest(revokeAgencyInvitationSchema),
  revokeAgencyInvitationController,
);

export default agencyInvitationRouter;
