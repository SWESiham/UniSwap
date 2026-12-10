import mongoose from "mongoose";
import Offer from "../models/Offer";
import Request from "../models/Request";
import Listing from "../models/Listing";
import { createConversationForOffer } from "./conversation.service";
import { sendMessageService } from "./message.service";
import type { CreateOfferInput } from "../validators/offer.validator";
import type { Server } from "socket.io";

export async function listOffersForRequestService(
  requestId: string,
  userId: string,
) {
  if (!mongoose.isValidObjectId(requestId)) {
    throw { status: 400, message: "Invalid request ID" };
  }

  const request = await Request.findById(requestId);
  if (!request) {
    throw { status: 404, message: "Request not found" };
  }

  const isOwner = request.user.toString() === userId;
  const filter: Record<string, unknown> = { request: requestId };
  if (!isOwner) {
    filter.offerer = userId;
  }

  return Offer.find(filter)
    .populate("offerer", "name university faculty")
    .populate("listing", "title price images condition category")
    .populate("conversation")
    .sort({ createdAt: -1 });
}

export async function createOfferService(
  requestId: string,
  offererId: string,
  data: CreateOfferInput,
  io?: Server,
) {
  if (!mongoose.isValidObjectId(requestId)) {
    throw { status: 400, message: "Invalid request ID" };
  }

  const request = await Request.findById(requestId);
  if (!request) {
    throw { status: 404, message: "Request not found" };
  }
  if (request.status !== "open") {
    throw { status: 400, message: "Request is not open for offers" };
  }

  const requesterId = request.user.toString();
  if (requesterId === offererId) {
    throw { status: 400, message: "You cannot offer on your own request" };
  }

  if (!mongoose.isValidObjectId(data.listingId)) {
    throw { status: 400, message: "Invalid listing ID" };
  }

  const listing = await Listing.findOne({
    _id: data.listingId,
    seller: offererId,
    approvalStatus: "approved",
    status: "active",
    isSold: false,
  });

  if (!listing) {
    throw {
      status: 404,
      message: "Listing not found or not eligible",
    };
  }

  if (listing.category.toString() !== request.category.toString()) {
    throw {
      status: 400,
      message: "Listing category does not match the request",
    };
  }

  if (
    request.budget != null &&
    listing.price > request.budget
  ) {
    throw {
      status: 400,
      message: "Listing price exceeds the request budget",
    };
  }

  let offer;
  try {
    offer = await Offer.create({
      request: requestId,
      offerer: offererId,
      requester: requesterId,
      listing: data.listingId,
      status: "pending",
      ...(data.message !== undefined ? { message: data.message } : {}),
    });
  } catch (err: any) {
    if (err?.code === 11000) {
      throw { status: 409, message: "You already offered this listing" };
    }
    throw err;
  }

  await Request.findByIdAndUpdate(requestId, { $inc: { offersCount: 1 } });

  const conversation = await createConversationForOffer({
    requestId,
    listingId: data.listingId,
    offerId: offer._id.toString(),
    requesterId,
    offererId,
  });

  offer.conversation = conversation._id;
  await offer.save();

  if (data.message?.trim()) {
    await sendMessageService(
      conversation._id.toString(),
      offererId,
      data.message.trim(),
      io,
    );
  }

  return Offer.findById(offer._id)
    .populate("offerer", "name university faculty")
    .populate("listing", "title price images condition category")
    .populate("conversation");
}

export async function acceptOfferService(offerId: string, requesterId: string) {
  if (!mongoose.isValidObjectId(offerId)) {
    throw { status: 400, message: "Invalid offer ID" };
  }

  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const offer = await Offer.findById(offerId).session(session);
    if (!offer) {
      throw { status: 404, message: "Offer not found" };
    }
    if (offer.requester.toString() !== requesterId) {
      throw { status: 403, message: "Only the requester can accept offers" };
    }
    if (offer.status !== "pending") {
      throw { status: 400, message: "Offer is not pending" };
    }

    const request = await Request.findById(offer.request).session(session);
    if (!request || request.status !== "open") {
      throw { status: 400, message: "Request is not open" };
    }

    offer.status = "accepted";
    await offer.save({ session });

    await Offer.updateMany(
      {
        request: offer.request,
        _id: { $ne: offer._id },
        status: "pending",
      },
      { status: "declined" },
      { session },
    );

    request.status = "fulfilled";
    await request.save({ session });

    await session.commitTransaction();

    return Offer.findById(offerId)
      .populate("offerer", "name")
      .populate("listing", "title price images");
  } catch (err) {
    await session.abortTransaction();
    throw err;
  } finally {
    session.endSession();
  }
}

export async function declineOfferService(
  offerId: string,
  requesterId: string,
) {
  if (!mongoose.isValidObjectId(offerId)) {
    throw { status: 400, message: "Invalid offer ID" };
  }

  const offer = await Offer.findById(offerId);
  if (!offer) {
    throw { status: 404, message: "Offer not found" };
  }
  if (offer.requester.toString() !== requesterId) {
    throw { status: 403, message: "Only the requester can decline offers" };
  }
  if (offer.status !== "pending") {
    throw { status: 400, message: "Offer is not pending" };
  }

  offer.status = "declined";
  await offer.save();

  return offer;
}