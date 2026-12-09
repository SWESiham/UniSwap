import type { Response } from "express";
import type { AuthRequest } from "../middlewares/auth.middleware";
import { AdminError } from "../services/admin.service";
import { createReportService } from "../services/report.service";
import { createReportSchema } from "../validators/report.validator";

export async function createReport(req: AuthRequest, res: Response) {
  const parsed = createReportSchema.safeParse(req.body);
  if (!parsed.success) {
    const msg = parsed.error.issues[0]?.message ?? "Invalid report data";
    res.status(400).json({
      error: msg,
      message: msg,
      details: parsed.error.issues,
    });
    return;
  }

  try {
    const report = await createReportService(req.user!.id, parsed.data);
    res.status(201).json({ message: "Report submitted successfully", report });
  } catch (error) {
    if (error instanceof AdminError) {
      res.status(error.status).json({ error: error.message, message: error.message });
      return;
    }
    console.error("Failed to create report", error);
    res.status(500).json({
      error: "Failed to submit report",
      message: "Failed to submit report",
    });
  }
}
