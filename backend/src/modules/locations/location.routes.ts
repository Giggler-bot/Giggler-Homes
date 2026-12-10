import { Router } from "express";

import {
  getRegionsController,
  getLocationChildrenController,
  searchLocationsController,
} from "./location.controller.js";

import {
  getLocationChildrenSchema,
  searchLocationsSchema,
} from "./location.validation.js";

import { validateRequest } from "../../middleware/validateRequest.js";

const router = Router();

// Get all Ghana regions
router.get("/regions", getRegionsController);

// Search districts and areas
router.get(
  "/search",
  validateRequest(searchLocationsSchema),
  searchLocationsController,
);

// Get the children of a location
router.get(
  "/:locationId/children",
  validateRequest(getLocationChildrenSchema),
  getLocationChildrenController,
);

export default router;