import { Request, Response } from "express";

import {
  uploadUserVerificationDocument,
  uploadOwnershipVerificationDocument,
  uploadBusinessVerificationDocument,
  uploadAgencyFirmLicenceDocument,
  uploadIndividualProfessionalLicenceDocument,
  getVerificationDocumentDownloadUrl,
} from "../../services/verificationDocument.service.js";

import { AppError } from "../../common/errors/AppError.js";

export const uploadUserVerificationDocumentController = async (
  req: Request<{ verificationId: string }>,
  res: Response,
) => {
  if (!req.file) {
    throw new AppError("Verification document is required", 400);
  }

  const document = await uploadUserVerificationDocument({
    verificationId: req.params.verificationId,
    userId: req.user!.id,
    docType: req.body.docType,
    buffer: req.file.buffer,
    mimeType: req.file.mimetype,
  });

  res.status(201).json({
    success: true,
    data: {
      id: document.id,
      docType: document.docType,
      uploadedAt: document.uploadedAt,
    },
  });
};

export const uploadOwnershipVerificationDocumentController = async (
  req: Request<{ verificationId: string }>,
  res: Response,
) => {
  if (!req.file) {
    throw new AppError("Verification document is required", 400);
  }

  const document = await uploadOwnershipVerificationDocument({
    verificationId: req.params.verificationId,
    userId: req.user!.id,
    docType: req.body.docType,
    buffer: req.file.buffer,
    mimeType: req.file.mimetype,
  });

  res.status(201).json({
    success: true,
    data: {
      id: document.id,
      docType: document.docType,
      uploadedAt: document.uploadedAt,
    },
  });
};

export const uploadBusinessVerificationDocumentController = async (
  req: Request<{ verificationId: string }>,
  res: Response,
) => {
  if (!req.file) {
    throw new AppError("Verification document is required", 400);
  }

  const document = await uploadBusinessVerificationDocument({
    verificationId: req.params.verificationId,
    userId: req.user!.id,
    docType: req.body.docType,
    buffer: req.file.buffer,
    mimeType: req.file.mimetype,
  });

  res.status(201).json({
    success: true,
    data: {
      id: document.id,
      docType: document.docType,
      uploadedAt: document.uploadedAt,
    },
  });
};

export const uploadAgencyFirmLicenceDocumentController = async (
  req: Request<{
    agencyId: string;
    licenceId: string;
  }>,
  res: Response,
) => {
  if (!req.file) {
    throw new AppError("Verification document is required", 400);
  }

  const document = await uploadAgencyFirmLicenceDocument({
    agencyId: req.params.agencyId,
    licenceId: req.params.licenceId,
    userId: req.user!.id,
    buffer: req.file.buffer,
    mimeType: req.file.mimetype,
  });

  res.status(201).json({
    success: true,
    data: {
      id: document.id,
      docType: document.docType,
      uploadedAt: document.uploadedAt,
    },
  });
};

export const uploadIndividualProfessionalLicenceDocumentController = async (
  req: Request<{ licenceId: string }>,
  res: Response,
) => {
  if (!req.file) {
    throw new AppError("Verification document is required", 400);
  }

  const document = await uploadIndividualProfessionalLicenceDocument({
    licenceId: req.params.licenceId,
    userId: req.user!.id,
    buffer: req.file.buffer,
    mimeType: req.file.mimetype,
  });

  res.status(201).json({
    success: true,
    data: {
      id: document.id,
      docType: document.docType,
      uploadedAt: document.uploadedAt,
    },
  });
};

export const getVerificationDocumentController = async (
  req: Request<{ documentId: string }>,
  res: Response,
) => {
  const result = await getVerificationDocumentDownloadUrl(
    req.params.documentId,
    req.user!.id,
    req.user!.role === "ADMIN",
    req.ip ?? null,
    req.get("user-agent") ?? null,
  );

  res.status(200).json({
    success: true,
    data: result,
  });
};
