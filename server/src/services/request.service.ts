import mongoose from "mongoose";
import Request from "../models/Request";
import Category from "../models/Category";
import Listing from "../models/Listing";
import type { CreateRequestInput, UpdateRequestInput } from "../validators/request.validator";

function parseOwnerUserId(userId: string) {
  if (!mongoose.isValidObjectId(userId)) {
    throw { status: 400, message: "Invalid user ID" };
  }
  return {
    objectId: new mongoose.Types.ObjectId(userId),
    idString: userId,
  };
}

/** Match requests owned by the authenticated user (handles ObjectId + legacy requester). */
function buildOwnerFilter(userId: string) {
  const { objectId, idString } = parseOwnerUserId(userId);
  return {
    $or: [{ user: objectId }, { user: idString }, { requester: objectId }],
  };
}

export const createRequestService = async (
  data: CreateRequestInput,
  userId: string,
) => {
  const { title, description, category, budget, faculty } = data;

  if (!mongoose.isValidObjectId(category)) {
    throw { status: 400, message: "Invalid category ID" };
  }

  const existingCategory = await Category.findOne({
    _id: category,
    isActive: true,
  });

  if (!existingCategory) {
    throw { status: 404, message: "Category not found or inactive" };
  }

  const { objectId } = parseOwnerUserId(userId);

  const created = await Request.create({
    title,
    description,
    category,
    user: objectId,
    ...(budget !== undefined ? { budget } : {}),
    ...(faculty !== undefined ? { faculty } : {}),
  });

  return created.populate("category", "name");
};

interface GetRequestsOptions {
  search?: string | undefined;
  category?: string | undefined;
}

export const getRequestsService = async (options: GetRequestsOptions = {}) => {
  const { search, category } = options;

  const filter: Record<string, unknown> = {
    status: "open",
  };

  if (search?.trim()) {
    const escapedSearch = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = [
      { title: { $regex: escapedSearch, $options: "i" } },
      { description: { $regex: escapedSearch, $options: "i" } },
    ];
  }

  if (category) {
    if (!mongoose.isValidObjectId(category)) {
      throw { status: 400, message: "Invalid category ID" };
    }
    filter.category = new mongoose.Types.ObjectId(category);
  }

  return Request.find(filter)
    .populate("user", "name university faculty")
    .populate("category", "name")
    .sort({ createdAt: -1 });
};

interface GetMyRequestsOptions {
  userId: string;
  page?: number;
  limit?: number;
  status?: string | undefined;
}

export const getMyRequestsService = async ({
  userId,
  page = 1,
  limit = 10,
  status,
}: GetMyRequestsOptions) => {
  const filter: Record<string, unknown> = buildOwnerFilter(userId);
  if (status && ["open", "fulfilled", "closed"].includes(status)) {
    filter.status = status;
  }

  const safeLimit = Math.min(Math.max(limit, 1), 50);
  const safePage = Math.max(page, 1);
  const skip = (safePage - 1) * safeLimit;

  const [requests, total] = await Promise.all([
    Request.find(filter)
      .populate("category", "name")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit),
    Request.countDocuments(filter),
  ]);

  return { requests, total, page: safePage, limit: safeLimit };
};

export const getRequestByIdService = async (id: string) => {
  if (!mongoose.isValidObjectId(id)) {
    throw { status: 400, message: "Invalid request ID" };
  }

  return Request.findById(id)
    .populate("user", "name university faculty")
    .populate("category", "name");
};

export const updateRequestService = async (
  id: string,
  userId: string,
  data: UpdateRequestInput,
) => {
  if (!mongoose.isValidObjectId(id)) {
    throw { status: 400, message: "Invalid request ID" };
  }

  const { title, description, category, budget, faculty } = data;

  if (category !== undefined) {
    if (!mongoose.isValidObjectId(category)) {
      throw { status: 400, message: "Invalid category ID" };
    }

    const existingCategory = await Category.findOne({
      _id: category,
      isActive: true,
    });

    if (!existingCategory) {
      throw { status: 404, message: "Category not found or inactive" };
    }
  }

  const updatedRequest = await Request.findOneAndUpdate(
    {
      _id: id,
      ...buildOwnerFilter(userId),
      status: "open",
    },
    {
      ...(title !== undefined ? { title } : {}),
      ...(description !== undefined ? { description } : {}),
      ...(category !== undefined ? { category } : {}),
      ...(budget !== undefined ? { budget } : {}),
      ...(faculty !== undefined ? { faculty } : {}),
    },
    {
      returnDocument: "after",
      runValidators: true,
    },
  )
    .populate("user", "name university faculty")
    .populate("category", "name");

  if (!updatedRequest) {
    throw {
      status: 404,
      message: "Request not found, not yours, or not open",
    };
  }

  return updatedRequest;
};

export const deleteRequestService = async (id: string, userId: string) => {
  if (!mongoose.isValidObjectId(id)) {
    throw { status: 400, message: "Invalid request ID" };
  }

  const deletedRequest = await Request.findOneAndDelete({
    _id: id,
    ...buildOwnerFilter(userId),
  });

  if (!deletedRequest) {
    throw { status: 404, message: "Request not found or not yours" };
  }

  return deletedRequest;
};

export const getMatchingListingsService = async (
  requestId: string,
  sellerId: string,
) => {
  if (!mongoose.isValidObjectId(requestId)) {
    throw { status: 400, message: "Invalid request ID" };
  }

  const request = await Request.findById(requestId);
  if (!request) {
    throw { status: 404, message: "Request not found" };
  }

  if (!mongoose.isValidObjectId(sellerId)) {
    throw { status: 400, message: "Invalid seller ID" };
  }

  const listingFilter: Record<string, unknown> = {
    seller: new mongoose.Types.ObjectId(sellerId),
    approvalStatus: "approved",
    status: "active",
    isSold: false,
    category: request.category,
  };

  const listings = await Listing.find(listingFilter)
    .populate("category", "name")
    .sort({ createdAt: -1 })
    .limit(20);

  const count = listings.length;
  const countWithinBudget =
    request.budget != null
      ? listings.filter((listing) => listing.price <= request.budget!).length
      : count;

  return { count, countWithinBudget, listings };
};