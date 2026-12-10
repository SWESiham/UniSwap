import type { Response } from "express";
import type { AuthRequest } from "../middlewares/auth.middleware";
import {
  createRequestSchema,
  updateRequestSchema,
} from "../validators/request.validator";
import {
  createRequestService,
  getRequestsService,
  getMyRequestsService,
  getRequestByIdService,
  updateRequestService,
  deleteRequestService,
  getMatchingListingsService,
} from "../services/request.service";

export const createRequest = async (req: AuthRequest, res: Response) => {
  const parsed = createRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    const msg = parsed.error.issues[0]?.message ?? "Invalid request data";
    return res.status(400).json({ error: msg, message: msg });
  }

  try {
    const request = await createRequestService(parsed.data, req.user!.id);
    return res.status(201).json({
      message: "Request created successfully",
      request,
    });
  } catch (err: any) {
    return res.status(err.status || 500).json({
      error: err.message || "Error creating request",
    });
  }
};

export const getAllRequests = async (req: AuthRequest, res: Response) => {
  try {
    const search =
      typeof req.query.search === "string" ? req.query.search : undefined;
    const category =
      typeof req.query.category === "string" ? req.query.category : undefined;

    const requests = await getRequestsService({ search, category });

    return res.status(200).json({
      count: requests.length,
      requests,
    });
  } catch (err: any) {
    return res.status(err.status || 500).json({
      error: err.message || "Error fetching requests",
    });
  }
};

export const getMyRequests = async (req: AuthRequest, res: Response) => {
  try {
    const page =
      typeof req.query.page === "string" ? parseInt(req.query.page, 10) : 1;
    const limit =
      typeof req.query.limit === "string" ? parseInt(req.query.limit, 10) : 10;
    const status =
      typeof req.query.status === "string" ? req.query.status : undefined;

    const result = await getMyRequestsService({
      userId: req.user!.id,
      page: Number.isNaN(page) ? 1 : page,
      limit: Number.isNaN(limit) ? 10 : limit,
      ...(status ? { status } : {}),
    });

    return res.status(200).json(result);
  } catch (err: any) {
    return res.status(err.status || 500).json({
      error: err.message || "Error fetching your requests",
    });
  }
};

export const getRequestById = async (req: AuthRequest, res: Response) => {
  try {
    const request = await getRequestByIdService(req.params.id as string);

    if (!request) {
      return res.status(404).json({ error: "Request not found" });
    }

    return res.status(200).json({ request });
  } catch (err: any) {
    return res.status(err.status || 500).json({
      error: err.message || "Error fetching request",
    });
  }
};

export const getMatchingListings = async (req: AuthRequest, res: Response) => {
  try {
    const result = await getMatchingListingsService(
      req.params.id as string,
      req.user!.id,
    );
    return res.status(200).json(result);
  } catch (err: any) {
    return res.status(err.status || 500).json({
      error: err.message || "Error fetching matching listings",
    });
  }
};

export const updateRequest = async (req: AuthRequest, res: Response) => {
  const parsed = updateRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    const msg = parsed.error.issues[0]?.message ?? "Invalid request data";
    return res.status(400).json({ error: msg, message: msg });
  }

  try {
    const request = await updateRequestService(
      req.params.id as string,
      req.user!.id,
      parsed.data,
    );

    return res.status(200).json({
      message: "Request updated successfully",
      request,
    });
  } catch (err: any) {
    return res.status(err.status || 500).json({
      error: err.message || "Error updating request",
    });
  }
};

export const deleteRequest = async (req: AuthRequest, res: Response) => {
  try {
    await deleteRequestService(req.params.id as string, req.user!.id);
    return res.status(200).json({ message: "Request deleted successfully" });
  } catch (err: any) {
    return res.status(err.status || 500).json({
      error: err.message || "Error deleting request",
    });
  }
};