
import { Router } from "express";

import { authenticate } from "../../middleware/authenticate.js";
import { validateRequest } from "../../middleware/validateRequest.js";

import {
  submitAgencyFirmLicenceController,
  getAgencyFirmLicencesController,
} from "./professional-licence.controller.js";

import {
  submitAgencyFirmLicenceSchema,
  getAgencyFirmLicencesSchema,
} from "./professional-licence.validation.js";

const professionalLicenceRouter = Router();

professionalLicenceRouter.use(authenticate);

// Submit a FIRM professional licence.
professionalLicenceRouter.post(
  "/:agencyId/professional-licences/firm",
  validateRequest(submitAgencyFirmLicenceSchema),
  submitAgencyFirmLicenceController,
);

// Retrieve FIRM licence submissions.
professionalLicenceRouter.get(
  "/:agencyId/professional-licences/firm",
  validateRequest(getAgencyFirmLicencesSchema),
  getAgencyFirmLicencesController,
);

export default professionalLicenceRouter;
