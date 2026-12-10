import { Router } from "express";
import { authenticate } from "../middlewares/auth.middleware";
import { acceptOffer, declineOffer } from "../controllers/offer.controller";

const router = Router();

router.patch("/:id/accept", authenticate, acceptOffer);
router.patch("/:id/decline", authenticate, declineOffer);

export default router;