import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { validateRequest } from "../../middleware/validateRequest.js";

import {
  createRepresentationRequestController,
  decideRepresentationRequestController,
  getAgencyRepresentationsController,
  getPropertyRepresentationRequestsController,
  getRepresentationDetailsController,
  assignRepresentationController,
  revokeRepresentationController,
} from "./agency-representation.controller.js";

import {
  createRepresentationRequestSchema,
  decideRepresentationRequestSchema,
  getAgencyRepresentationsSchema,
  getPropertyRepresentationRequestsSchema,
  getRepresentationDetailsSchema,
  assignRepresentationSchema,
  revokeRepresentationSchema,
} from "./agency-representation.validation.js";

const router = Router();

router.use(authenticate);

router.post(
  "/:agencyId/representations",
  validateRequest(createRepresentationRequestSchema),
  createRepresentationRequestController,
);

router.patch(
  "/representations/:representationId/decision",
  validateRequest(decideRepresentationRequestSchema),
  decideRepresentationRequestController,
);

router.get(
  "/:agencyId/representations",
  validateRequest(getAgencyRepresentationsSchema),
  getAgencyRepresentationsController,
);

router.get(
  "/properties/:propertyId/representation-requests",
  validateRequest(getPropertyRepresentationRequestsSchema),
  getPropertyRepresentationRequestsController,
);

router.get(
  "/representations/:representationId",
  validateRequest(getRepresentationDetailsSchema),
  getRepresentationDetailsController,
);

router.patch(
  "/representations/:representationId/assignment",
  validateRequest(assignRepresentationSchema),
  assignRepresentationController,
);


router.patch(
  "/representations/:representationId/revoke",
  validateRequest(revokeRepresentationSchema),
  revokeRepresentationController,
);


export default router;
