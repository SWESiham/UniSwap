import { Router } from "express";
import { requireAuth } from "../middlewares/auth.middleware";
import { createReport } from "../controllers/report.controller";

const reportRouter = Router();

reportRouter.post("/", requireAuth, createReport);

export default reportRouter;
