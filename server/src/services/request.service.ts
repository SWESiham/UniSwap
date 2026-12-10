import mongoose from "mongoose";
import Request from "../models/Request";
import Category from "../models/Category";
import Listing from "../models/Listing";
import type { CreateRequestInput, UpdateRequestInput } from "../validators/request.validator";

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

  return Request.create({
    title,
    description,
    category,
    user: userId,
    ...(budget !== undefined ? { budget } : {}),
    ...(faculty !== undefined ? { faculty } : {}),
  });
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
    filter.category = category;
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
  const filter: Record<string, unknown> = { user: userId };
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
      user: userId,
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
    user: userId,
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

  const listingFilter: Record<string, unknown> = {
    seller: sellerId,
    approvalStatus: "approved",
    status: "active",
    isSold: false,
    category: request.category,
  };

  if (request.budget != null) {
    listingFilter.price = { $lte: request.budget };
  }

  const listings = await Listing.find(listingFilter)
    .populate("category", "name")
    .sort({ createdAt: -1 })
    .limit(10);

  const count = await Listing.countDocuments(listingFilter);

  return { count, listings };
};