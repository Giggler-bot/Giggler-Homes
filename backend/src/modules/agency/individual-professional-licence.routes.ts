
import { Router } from "express";

import { authenticate } from "../../middleware/authenticate.js";
import { validateRequest } from "../../middleware/validateRequest.js";

import {
  submitIndividualProfessionalLicenceController,
  getMyProfessionalLicencesController,
} from "./professional-licence.controller.js";

import {
  submitIndividualProfessionalLicenceSchema,
  getMyProfessionalLicencesSchema,
} from "./professional-licence.validation.js";

const individualProfessionalLicenceRouter = Router();

individualProfessionalLicenceRouter.use(authenticate);

// Submit an individual AGENT or BROKER licence.
individualProfessionalLicenceRouter.post(
  "/me",
  validateRequest(submitIndividualProfessionalLicenceSchema),
  submitIndividualProfessionalLicenceController,
);

// Retrieve the authenticated user's individual licences.
individualProfessionalLicenceRouter.get(
  "/me",
  validateRequest(getMyProfessionalLicencesSchema),
  getMyProfessionalLicencesController,
);

export default individualProfessionalLicenceRouter;
