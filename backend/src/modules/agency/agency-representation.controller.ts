import type { RequestHandler } from "express";

import {
  createRepresentationRequest,
  decideRepresentationRequest,
  getAgencyRepresentations,
  getPropertyRepresentationRequests,
  getRepresentationDetails,
  assignRepresentation,
  revokeRepresentation,
} from "./agency-representation.service.js";

export const createRepresentationRequestController: RequestHandler<{
  agencyId: string;
}> = async (req, res, next) => {
  try {
    const representation = await createRepresentationRequest(
      req.params.agencyId,
      req.user!.id,
      {
        propertyId: req.body.propertyId,
      },
    );

    res.status(201).json({
      message: "Property representation request created successfully",
      data: representation,
    });
  } catch (error) {
    next(error);
  }
};

export const decideRepresentationRequestController: RequestHandler<{
  representationId: string;
}> = async (req, res, next) => {
  try {
    const representation = await decideRepresentationRequest(
      req.params.representationId,
      req.user!.id,
      req.body.decision,
    );

    res.status(200).json({
      message: `Representation request ${req.body.decision.toLowerCase()}d successfully`,
      data: representation,
    });
  } catch (error) {
    next(error);
  }
};



export const getAgencyRepresentationsController: RequestHandler<{
  agencyId: string;
}> = async (req, res, next) => {
  try {
    const representations = await getAgencyRepresentations(
      req.params.agencyId,
      req.user!.id,
    );

    res.status(200).json({
      message: "Agency representations retrieved successfully",
      data: representations,
    });
  } catch (error) {
    next(error);
  }
};

export const getPropertyRepresentationRequestsController: RequestHandler<{
  propertyId: string;
}> = async (req, res, next) => {
  try {
    const requests = await getPropertyRepresentationRequests(
      req.params.propertyId,
      req.user!.id,
    );

    res.status(200).json({
      message: "Property representation requests retrieved successfully",
      data: requests,
    });
  } catch (error) {
    next(error);
  }
};

export const getRepresentationDetailsController: RequestHandler<{
  representationId: string;
}> = async (req, res, next) => {
  try {
    const representation = await getRepresentationDetails(
      req.params.representationId,
      req.user!.id,
    );

    res.status(200).json({
      message: "Representation details retrieved successfully",
      data: representation,
    });
  } catch (error) {
    next(error);
  }
};

export const assignRepresentationController: RequestHandler<{
  representationId: string;
}> = async (req, res, next) => {
  try {
    const representation = await assignRepresentation(
      req.params.representationId,
      req.user!.id,
      { memberId: req.body.memberId },
    );

    res.status(200).json({
      message: "Representation assignment updated successfully",
      data: representation,
    });
  } catch (error) {
    next(error);
  }
};


export const revokeRepresentationController: RequestHandler<{
  representationId: string;
}> = async (req, res, next) => {
  try {
    const representation = await revokeRepresentation(
      req.params.representationId,
      req.user!.id,
    );

    res.status(200).json({
      message: "Representation revoked successfully",
      data: representation,
    });
  } catch (error) {
    next(error);
  }
};
