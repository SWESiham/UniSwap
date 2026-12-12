import { Router } from "express";
import { authenticate } from "../middlewares/auth.middleware";
import { authorizeRole } from "../middlewares/role.middleware";
import {
  cListing,
  rOneListing,
  sListing,
  uListing,
  dListing,
  rUserListing,
  contactSeller,
} from "../controllers/listing.controller";

const route = Router();
route.get("/user/:id", authenticate, authorizeRole("seller"), rUserListing);
route.post("/:id/contact", authenticate, contactSeller);
route.get("/:id", rOneListing);
route.post('/', authenticate, authorizeRole('seller'), cListing);
route.patch('/:id/sold', authenticate, authorizeRole('seller'), sListing);
route.patch('/:id', authenticate, authorizeRole('seller'), uListing);
route.delete('/:id', authenticate, authorizeRole('seller'), dListing);


export default route;