import type { Response } from "express";
import type { AuthRequest } from "../middlewares/auth.middleware";
import {
  createOfferInlineSchema,
  createOfferWithListingSchema,
} from "../validators/offer.validator";
import {
  createOfferService,
  listOffersForRequestService,
  acceptOfferService,
  declineOfferService,
} from "../services/offer.service";
import { getSocketServer } from "../socket";
import { persistUploadedImages } from "../utils/persistImages";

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
  const listingId =
    typeof req.body.listingId === "string" ? req.body.listingId.trim() : "";

  if (listingId) {
    const parsed = createOfferWithListingSchema.safeParse({
      listingId,
      ...(typeof req.body.message === "string" ? { message: req.body.message } : {}),
    });
    if (!parsed.success) {
      const msg = parsed.error.issues[0]?.message ?? "Invalid offer data";
      return res.status(400).json({ error: msg, message: msg });
    }

    try {
      const offer = await createOfferService(
        req.params.requestId as string,
        req.user!.id,
        { mode: "listing", ...parsed.data },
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
  }

  const parsed = createOfferInlineSchema.safeParse(req.body);
  if (!parsed.success) {
    const msg = parsed.error.issues[0]?.message ?? "Invalid offer data";
    return res.status(400).json({ error: msg, message: msg });
  }

  const files = (req.files as Express.Multer.File[]) || [];
  if (!files.length) {
    return res.status(400).json({
      error: "At least one product image is required",
      message: "At least one product image is required",
    });
  }

  try {
    const images = await persistUploadedImages(files);
    const offer = await createOfferService(
      req.params.requestId as string,
      req.user!.id,
      { mode: "inline", images, ...parsed.data },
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