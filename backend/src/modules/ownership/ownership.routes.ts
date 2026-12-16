
import { Router } from "express";

import { authenticate } from "../../middleware/authenticate.js";
import { authorizeRoles } from "../../middleware/authorizeRoles.js";
import { authorizePropertyOwner } from "../../middleware/authorizePropertyOwner.js";
import { validateRequest } from "../../middleware/validateRequest.js";

import {
  createOwnershipInvitationController,
  getPropertyOwnershipInvitationsController,
  acceptOwnershipInvitationController,
  declineOwnershipInvitationController,
  revokeOwnershipInvitationController,
} from "./ownership.controller.js";

import {
  createOwnershipInvitationSchema,
  getPropertyOwnershipInvitationsSchema,
  acceptOwnershipInvitationSchema,
  declineOwnershipInvitationSchema,
  revokeOwnershipInvitationSchema,
} from "./ownership.validation.js";

const ownershipRouter = Router();

// All ownership invitation routes require authentication.
ownershipRouter.use(authenticate);

// Create an invitation for a property.
ownershipRouter.post(
  "/properties/:propertyId",
  authorizeRoles("OWNER", "AGENCY", "HOTEL", "ADMIN"),
  validateRequest(createOwnershipInvitationSchema),
  authorizePropertyOwner(),
  createOwnershipInvitationController,
);

// Retrieve invitations for a property.
ownershipRouter.get(
  "/properties/:propertyId",
  authorizeRoles("OWNER", "AGENCY", "HOTEL", "ADMIN"),
  validateRequest(getPropertyOwnershipInvitationsSchema),
  authorizePropertyOwner(),
  getPropertyOwnershipInvitationsController,
);

// Accept an invitation.
ownershipRouter.post(
  "/accept",
  validateRequest(acceptOwnershipInvitationSchema),
  acceptOwnershipInvitationController,
);

// Decline an invitation.
ownershipRouter.post(
  "/decline",
  validateRequest(declineOwnershipInvitationSchema),
  declineOwnershipInvitationController,
);

// Revoke an invitation.
ownershipRouter.patch(
  "/:invitationId/revoke",
  authorizeRoles("OWNER", "AGENCY", "HOTEL", "ADMIN"),
  validateRequest(revokeOwnershipInvitationSchema),
  revokeOwnershipInvitationController,
);

export default ownershipRouter;
