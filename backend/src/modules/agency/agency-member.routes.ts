import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { validateRequest } from "../../middleware/validateRequest.js";

import {
  getAgencyMembersController,
  updateAgencyMemberRoleController,
  updateAgencyMemberStatusController,
  removeAgencyMemberController,
  leaveAgencyController,
  transferAgencyOwnershipController,
} from "./agency-member.controller.js";

import {
  getAgencyMembersSchema,
  updateAgencyMemberRoleSchema,
  updateAgencyMemberStatusSchema,
  removeAgencyMemberSchema,
  leaveAgencySchema,
  transferAgencyOwnershipSchema,
} from "./agency-member.validation.js";

const agencyMemberRouter = Router();

agencyMemberRouter.use(authenticate);

agencyMemberRouter.get(
  "/:agencyId/members",
  validateRequest(getAgencyMembersSchema),
  getAgencyMembersController,
);

agencyMemberRouter.patch(
  "/:agencyId/members/:memberId/role",
  validateRequest(updateAgencyMemberRoleSchema),
  updateAgencyMemberRoleController,
);

agencyMemberRouter.patch(
  "/:agencyId/members/:memberId/status",
  validateRequest(updateAgencyMemberStatusSchema),
  updateAgencyMemberStatusController,
);

agencyMemberRouter.delete(
  "/:agencyId/members/:memberId",
  validateRequest(removeAgencyMemberSchema),
  removeAgencyMemberController,
);

agencyMemberRouter.delete(
  "/:agencyId/members/me",
  validateRequest(leaveAgencySchema),
  leaveAgencyController,
);

agencyMemberRouter.patch(
  "/:agencyId/transfer-ownership",
  validateRequest(transferAgencyOwnershipSchema),
  transferAgencyOwnershipController,
);

export default agencyMemberRouter;