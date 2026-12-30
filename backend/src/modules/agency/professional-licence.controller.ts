
import type { Request, Response } from "express";

import {
  submitAgencyFirmLicence,
  getAgencyFirmLicences,
   submitIndividualProfessionalLicence,
  getMyProfessionalLicences,
} from "./professional-licence.service.js";

export async function submitAgencyFirmLicenceController(
  req: Request<{ agencyId: string }>,
  res: Response,
) {
  const licence = await submitAgencyFirmLicence(
    req.params.agencyId,
    req.user!.id,
    req.body,
  );

  res.status(201).json({
    success: true,
    message: "Firm licence submitted successfully",
    data: {
      licence,
    },
  });
}

export async function getAgencyFirmLicencesController(
  req: Request<{ agencyId: string }>,
  res: Response,
) {
  const licences = await getAgencyFirmLicences(
    req.params.agencyId,
    req.user!.id,
  );

  res.status(200).json({
    success: true,
    message: "Firm licence records retrieved successfully",
    data: {
      licences,
    },
  });
}

export async function submitIndividualProfessionalLicenceController(
  req: Request,
  res: Response,
) {
  const licence = await submitIndividualProfessionalLicence(
    req.user!.id,
    req.body,
  );

  res.status(201).json({
    success: true,
    message: "Professional licence submitted successfully",
    data: {
      licence,
    },
  });
}

export async function getMyProfessionalLicencesController(
  req: Request,
  res: Response,
) {
  const licences = await getMyProfessionalLicences(req.user!.id);

  res.status(200).json({
    success: true,
    message: "Professional licence records retrieved successfully",
    data: {
      licences,
    },
  });
}
