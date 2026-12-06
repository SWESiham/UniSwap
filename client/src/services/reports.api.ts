import { api } from "./api";
import type { ReportReason } from "./admin.api";

export type ReportTargetType = "listing" | "user";

export const createReportApi = async (payload: {
  targetType: ReportTargetType;
  target: string;
  reason: ReportReason;
  details?: string;
}) => {
  const res = await api.post("/api/reports", payload);
  return res.data as {
    message: string;
    report: {
      _id: string;
      targetType: ReportTargetType;
      target: string;
      reason: ReportReason;
      status: string;
    };
  };
};
