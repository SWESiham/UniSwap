import type { Response } from "express";
import type { AuthRequest } from "../middlewares/auth.middleware";
import { createOfferSchema } from "../validators/offer.validator";
import {
  createOfferService,
  listOffersForRequestService,
  acceptOfferService,
  declineOfferService,
} from "../services/offer.service";
import { getSocketServer } from "../socket";

export const listOffersForRequest = async (req: AuthRequest, res: Response) => {
  try {
    const offers = await listOffersForRequestService(
      req.params.requestId as string,
      req.user!.id,
    );
    return res.status(200).json({ offers });
  } catch (err: any) {
    return res.status(err.status || 500).json({
      error: err.message || "Error fetching offers",
    });
  }
};

export const createOfferForRequest = async (req: AuthRequest, res: Response) => {
  const parsed = createOfferSchema.safeParse(req.body);
  if (!parsed.success) {
    const msg = parsed.error.issues[0]?.message ?? "Invalid offer data";
    return res.status(400).json({ error: msg, message: msg });
  }

  try {
    const offer = await createOfferService(
      req.params.requestId as string,
      req.user!.id,
      parsed.data,
      getSocketServer(),
    );
    return res.status(201).json({
      message: "Offer created successfully",
      offer,
    });
  } catch (err: any) {
    return res.status(err.status || 500).json({
      error: err.message || "Error creating offer",
    });
  }
};

export const acceptOffer = async (req: AuthRequest, res: Response) => {
  try {
    const offer = await acceptOfferService(
      req.params.id as string,
      req.user!.id,
    );
    return res.status(200).json({
      message: "Offer accepted",
      offer,
    });
  } catch (err: any) {
    return res.status(err.status || 500).json({
      error: err.message || "Error accepting offer",
    });
  }
};

export const declineOffer = async (req: AuthRequest, res: Response) => {
  try {
    const offer = await declineOfferService(
      req.params.id as string,
      req.user!.id,
    );
    return res.status(200).json({
      message: "Offer declined",
      offer,
    });
  } catch (err: any) {
    return res.status(err.status || 500).json({
      error: err.message || "Error declining offer",
    });
  }
};