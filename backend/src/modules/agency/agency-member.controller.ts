import type { RequestHandler } from "express";
import { AppError } from "../../common/errors/AppError.js";
import {
  getAgencyMembers,
  updateAgencyMemberRole,
  updateAgencyMemberStatus,
  removeAgencyMember,
  leaveAgency,
  transferAgencyOwnership,
} from "./agency-member.service.js";

export const getAgencyMembersController: RequestHandler<{
  agencyId: string;
}> = async (req, res, next) => {
  try {
    const agencyId = req.params.agencyId;

    const members = await getAgencyMembers(agencyId, req.user!.id);

    res.status(200).json({
      success: true,
      message: "Agency members retrieved successfully",
      data: { members },
    });
  } catch (error) {
    next(error);
  }
};

export const updateAgencyMemberRoleController: RequestHandler<{
  agencyId: string;
  memberId: string;
}> = async (req, res, next) => {
  try {
    const { agencyId, memberId } = req.params;

    const member = await updateAgencyMemberRole(
      agencyId,
      req.user!.id,
      memberId,
      req.body,
    );

    res.status(200).json({
      success: true,
      message: "Agency member role updated successfully",
      data: { member },
    });
  } catch (error) {
    next(error);
  }
};


export const updateAgencyMemberStatusController: RequestHandler<{
  agencyId: string;
  memberId: string;
}> = async (req, res, next) => {
  try {
    const { agencyId, memberId } = req.params;

    const member = await updateAgencyMemberStatus(
      agencyId,
      req.user!.id,
      memberId,
      req.body,
    );

    res.status(200).json({
      success: true,
      message: "Agency member status updated successfully",
      data: { member },
    });
  } catch (error) {
    next(error);
  }
};

export const removeAgencyMemberController: RequestHandler<{
  agencyId: string;
  memberId: string;
}> = async (req, res, next) => {
  try {
    const { agencyId, memberId } = req.params;

    const member = await removeAgencyMember(
      agencyId,
      req.user!.id,
      memberId,
    );

    res.status(200).json({
      success: true,
      message: "Agency member removed successfully",
      data: { member },
    });
  } catch (error) {
    next(error);
  }
};


export const leaveAgencyController: RequestHandler<{
  agencyId: string;
}> = async (req, res, next) => {
  try {
    const { agencyId } = req.params;

    const membership = await leaveAgency(
      agencyId,
      req.user!.id,
    );

    res.status(200).json({
      success: true,
      message: "You have successfully left the agency",
      data: { membership },
    });
  } catch (error) {
    next(error);
  }
};

export const transferAgencyOwnershipController: RequestHandler<{
  agencyId: string;
}> = async (req, res, next) => {
  try {
    const { agencyId } = req.params;

    const result = await transferAgencyOwnership(
      agencyId,
      req.user!.id,
      req.body,
    );

    res.status(200).json({
      success: true,
      message: "Agency ownership transferred successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};