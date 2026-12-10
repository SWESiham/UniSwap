import { api } from "./api";
import type { StudentRequest } from "../types";

export async function getRequests(params?: {
  search?: string;
  category?: string;
}) {
  const res = await api.get<{ requests: StudentRequest[]; count: number }>(
    "/api/requests",
    { params },
  );
  return res.data;
}

export async function getMyRequests(params?: {
  page?: number;
  limit?: number;
  status?: string;
}) {
  const res = await api.get<{
    requests?: StudentRequest[];
    total?: number;
    page?: number;
    limit?: number;
  }>("/api/requests/me", { params });
  return {
    requests: res.data.requests ?? [],
    total: res.data.total ?? 0,
    page: res.data.page ?? 1,
    limit: res.data.limit ?? 10,
  };
}

export async function getRequestById(id: string) {
  const res = await api.get<{ request: StudentRequest }>(
    `/api/requests/${id}`,
  );
  return res.data.request;
}

export async function createRequest(payload: {
  title: string;
  description: string;
  category: string;
  budget?: number;
  faculty?: string;
}) {
  const res = await api.post<{ request: StudentRequest }>(
    "/api/requests",
    payload,
  );
  return res.data;
}

export async function updateRequest(
  id: string,
  payload: Partial<{
    title: string;
    description: string;
    category: string;
    budget: number;
    faculty: string;
  }>,
) {
  const res = await api.patch<{ request: StudentRequest }>(
    `/api/requests/${id}`,
    payload,
  );
  return res.data;
}

export async function deleteRequest(id: string) {
  await api.delete(`/api/requests/${id}`);
}

export async function getMatchingListings(requestId: string) {
  const res = await api.get<{ count: number; listings: import("../types").Listing[] }>(
    `/api/requests/${requestId}/matching-listings`,
  );
  return res.data;
}