import { Router } from "express";
import { authenticate } from "../middlewares/auth.middleware";
import {
  createRequest,
  getAllRequests,
  getMyRequests,
  getRequestById,
  getMatchingListings,
  updateRequest,
  deleteRequest,
} from "../controllers/request.controller";
import {
  createOfferForRequest,
  listOffersForRequest,
} from "../controllers/offer.controller";
import { upload } from "../middlewares/uploads.middleware";

const router = Router();

router.get("/", authenticate, getAllRequests);
router.get("/me", authenticate, getMyRequests);
router.get("/:requestId/offers", authenticate, listOffersForRequest);
router.post(
  "/:requestId/offers",
  authenticate,
  upload.array("images", 6),
  createOfferForRequest,
);
router.get("/:id/matching-listings", authenticate, getMatchingListings);
router.get("/:id", authenticate, getRequestById);
router.post("/", authenticate, createRequest);
router.patch("/:id", authenticate, updateRequest);
router.delete("/:id", authenticate, deleteRequest);

export default router;