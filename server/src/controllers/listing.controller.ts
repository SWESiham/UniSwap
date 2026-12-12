import Listing from "../models/Listing";
import { cListingService, dListingService, rListbyCategory, rListingService, rUserListingSer, sListingService, uListingService } from "../services/listing.service";
import { Request, Response } from "express";
import { ApiError } from "../utils/ApiError";
import type { AuthRequest } from "../middlewares/auth.middleware";
import { listingContactSchema } from "../validators/listingContact.validator";
import {
  findOrCreateListingInquiryConversation,
  notifyConversationPreview,
} from "../services/conversation.service";
import { sendMessageService } from "../services/message.service";
import { getSocketServer } from "../socket";
export const cListing = async (req: Request, res: Response) => {
    try {
        const seller = (req as any).user;
        const listingData = req.body;

        const nListing = await cListingService(listingData, seller._id);
        console.log("from server",nListing);
        
        return res.status(201).json({
            message: "Listing created successfully",
            listing: nListing
        })
    } catch (err: any) {
        console.error("cListing error:", err);
        const bad = err.name === "ValidationError" || err.name === "CastError";
        return res.status(bad ? 400 : 500).json({
            message: "Error creating listing",
            error: err.message,
        });
    }
}

export const rOneListing = async (req: Request, res: Response) => {
    try {
        const { id } = req.params as any;
        const listing = await rListingService(id);
        if (!listing) return ApiError(res, 404, "Listing not found")
        return res.status(200).json({ listing });
    } catch (err) {
        return ApiError(res, err, "Error fetching listing");
    }
}

export const uListing = async (req: Request, res: Response) => {
    try {

        const seller = (req as any).user;
        const listing = await uListingService(req.params.id as string, seller._id||seller.id, req.body);
        return res.status(200).json({
            message: "Listing updated successfully",
            listing,
        });
    } catch (err) {
        return ApiError(res, err, "Error updating listing");
    }
}

export const dListing = async (req: Request, res: Response) => {
    try {
        const seller = (req as any).user;
        const listing = await dListingService(req.params.id as string, seller.id);
        return res.status(200).json({
            message: "Listing deleted successfully"
        });
    } catch (err) {
        return ApiError(res, err, "Error deleting listing");
    }
};

export const sListing = async (req: Request, res: Response) => {
    try {
        const seller = (req as any).user;
        const listing = await sListingService(req.params.id as string, seller.id);
        return res.status(200).json({
            message: "Listing marked as sold",
            listing,
        });
    } catch (err) {
        return ApiError(res, err, "Error marking listing as sold");
    }
};

export const rUserListing = async (req: Request, res: Response) => {
    try {
        const sellerId = req.params.id as string;
        const listings = await rUserListingSer(sellerId);
        res.status(200).json({ success: true, listings });
    } catch (err) {
        res.status(500).json({ message: "Failed to get user listings" });
    }
};

export const rListByCategory = async (req: Request, res: Response) => {
    try {
    const { category } = req.query;
    const listings = await rListbyCategory({ category });
    return res.status(200).json({ success: true, listings });
  } catch (err) {
    return ApiError(res, err, "Error fetching listings");
  }
};

export const contactSeller = async (req: AuthRequest, res: Response) => {
  const parsed = listingContactSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    const msg = parsed.error.issues[0]?.message ?? "Invalid contact data";
    return res.status(400).json({ error: msg, message: msg });
  }

  try {
    const { conversation, created } =
      await findOrCreateListingInquiryConversation(
        req.params.id as string,
        req.user!.id,
      );

    const io = getSocketServer();
    const buyerId = req.user!.id;

    if (parsed.data.message?.trim()) {
      await sendMessageService(
        conversation._id.toString(),
        buyerId,
        parsed.data.message.trim(),
        io,
      );
    } else if (created && io) {
      const sellerId = conversation.participants
        .map((p) => p.toString())
        .find((id) => id !== buyerId);
      if (sellerId) {
        await notifyConversationPreview(
          conversation._id.toString(),
          sellerId,
          "New inquiry about your listing",
          io,
        );
      }
    }

    const populated = await conversation.populate([
      { path: "listing", select: "title price images condition category seller" },
      { path: "participants", select: "name" },
    ]);

    return res.status(200).json({
      message: "Conversation ready",
      conversation: populated,
    });
  } catch (err: any) {
    return res.status(err.status || 500).json({
      error: err.message || "Could not start conversation",
    });
  }
};