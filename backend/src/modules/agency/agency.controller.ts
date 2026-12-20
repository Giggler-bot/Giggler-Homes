import type { Request, Response } from "express";

import {
  createAgency,
  getMyAgencies,
  getAgency,
  updateAgency,
} from "./agency.service.js";

export async function createAgencyController(req: Request, res: Response) {
  const agency = await createAgency(req.user!.id, req.body);

  res.status(200).json({
    sucess: true,
    message: "Agency created successfully",
    data: {
      agency,
    },
  });
}


export async function getMyAgenciesController(
  req: Request,
  res: Response,
) {
  const agencies = await getMyAgencies(req.user!.id);

  res.status(200).json({
    success: true,
    message: "Your agencies retrieved successfully",
    data: {
      agencies,
    },
  });
}

export async function getAgencyController(
  req: Request<{ agencyId: string }>,
  res: Response,
) {
  const agency = await getAgency(
    req.params.agencyId,
    req.user!.id,
  );

  res.status(200).json({
    success: true,
    message: "Agency retrieved successfully",
    data: {
      agency,
    },
  });
}

export async function updateAgencyController(
  req: Request<{ agencyId: string }>,
  res: Response,
) {
  const agency = await updateAgency(
    req.params.agencyId,
    req.user!.id,
    req.body,
  );

  res.status(200).json({
    success: true,
    message: "Agency updated successfully",
    data: {
      agency,
    },
  });
}