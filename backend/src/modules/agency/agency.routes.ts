import { Router } from "express";

import { authenticate } from "../../middleware/authenticate.js";
import { validateRequest } from "../../middleware/validateRequest.js";

import {
  createAgencyController,
  getMyAgenciesController,
  getAgencyController,
  updateAgencyController,
} from "./agency.controller.js";

import {
  createAgencySchema,
  getMyAgenciesSchema,
  getAgencySchema,
  updateAgencySchema,
} from "./agency.validation.js";

const agencyRouter = Router();

agencyRouter.use(authenticate);

// Create an agency
agencyRouter.post(
  "/",
  validateRequest(createAgencySchema),
  createAgencyController,
);


// Retrieve agencies belonging to the authenticated user.
agencyRouter.get(
  "/me",
  validateRequest(getMyAgenciesSchema),
  getMyAgenciesController,
);

// Retrieve a specific agency.
agencyRouter.get(
  "/:agencyId",
  validateRequest(getAgencySchema),
  getAgencyController,
);

// Update an agency profile.
agencyRouter.patch(
  "/:agencyId",
  validateRequest(updateAgencySchema),
  updateAgencyController,
);

export default agencyRouter;