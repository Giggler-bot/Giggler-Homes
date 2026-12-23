
import type { Request, Response } from "express";

import {
  createAgencyInvitation,
  getAgencyInvitations,
  acceptAgencyInvitation,
  declineAgencyInvitation,
  revokeAgencyInvitation,
} from "./agency-invitation.service.js";

export async function createAgencyInvitationController(
  req: Request<{ agencyId: string }>,
  res: Response,
) {
  const invitation = await createAgencyInvitation(
    req.params.agencyId,
    req.user!.id,
    req.body,
  );

  res.status(201).json({
    success: true,
    message: "Agency invitation sent successfully",
    data: { invitation },
  });
}

export async function getAgencyInvitationsController(
  req: Request<{ agencyId: string }>,
  res: Response,
) {
  const invitations = await getAgencyInvitations(
    req.params.agencyId,
    req.user!.id,
  );

  res.status(200).json({
    success: true,
    message: "Agency invitations retrieved successfully",
    data: { invitations },
  });
}

export async function acceptAgencyInvitationController(
  req: Request,
  res: Response,
) {
  const result = await acceptAgencyInvitation(
    req.body.token,
    req.user!.id,
  );

  res.status(200).json({
    success: true,
    message: "Agency invitation accepted successfully",
    data: result,
  });
}

export async function declineAgencyInvitationController(
  req: Request,
  res: Response,
) {
  const result = await declineAgencyInvitation(
    req.body.token,
    req.user!.id,
  );

  res.status(200).json({
    success: true,
    message: "Agency invitation declined successfully",
    data: result,
  });
}

export async function revokeAgencyInvitationController(
  req: Request<{ agencyId: string; invitationId: string }>,
  res: Response,
) {
  const result = await revokeAgencyInvitation(
    req.params.agencyId,
    req.params.invitationId,
    req.user!.id,
  );

  res.status(200).json({
    success: true,
    message: "Agency invitation revoked successfully",
    data: result,
  });
}
