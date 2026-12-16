
import type { Request, Response } from "express";

import {
  createOwnershipInvitation,
  getPropertyOwnershipInvitations,
  acceptOwnershipInvitation,
  declineOwnershipInvitation,
  revokeOwnershipInvitation,
} from "./ownership.service.js";

export async function createOwnershipInvitationController(
  req: Request<{ propertyId: string }>,
  res: Response,
) {
  const invitation = await createOwnershipInvitation(
    req.params.propertyId,
    req.user!.id,
    req.body,
  );

  res.status(201).json({
    success: true,
    message: "Ownership invitation sent successfully",
    data: {
      invitation,
    },
  });
}

export async function getPropertyOwnershipInvitationsController(
  req: Request<{ propertyId: string }>,
  res: Response,
) {
  const invitations = await getPropertyOwnershipInvitations(
    req.params.propertyId,
    req.user!.id,
  );

  res.status(200).json({
    success: true,
    message: "Ownership invitations retrieved successfully",
    data: {
      invitations,
    },
  });
}

export async function acceptOwnershipInvitationController(
  req: Request,
  res: Response,
) {
  const result = await acceptOwnershipInvitation(
    req.body.token,
    req.user!.id,
  );

  res.status(200).json({
    success: true,
    message: "Ownership invitation accepted successfully",
    data: result,
  });
}

export async function declineOwnershipInvitationController(
  req: Request,
  res: Response,
) {
  const result = await declineOwnershipInvitation(
    req.body.token,
    req.user!.id,
  );

  res.status(200).json({
    success: true,
    message: "Ownership invitation declined successfully",
    data: result,
  });
}

export async function revokeOwnershipInvitationController(
  req: Request<{ invitationId: string }>,
  res: Response,
) {
  const result = await revokeOwnershipInvitation(
    req.params.invitationId,
    req.user!.id,
  );

  res.status(200).json({
    success: true,
    message: "Ownership invitation revoked successfully",
    data: result,
  });
}
