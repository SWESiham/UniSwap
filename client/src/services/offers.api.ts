import { api } from "./api";
import type { Offer } from "../types";

export async function getOffersForRequest(requestId: string) {
  const res = await api.get<{ offers: Offer[] }>(
    `/api/requests/${requestId}/offers`,
  );
  return res.data.offers;
}

export async function createOffer(
  requestId: string,
  payload: { listingId: string; message?: string },
) {
  const res = await api.post<{ offer: Offer }>(
    `/api/requests/${requestId}/offers`,
    payload,
  );
  return res.data;
}

export async function acceptOffer(offerId: string) {
  const res = await api.patch<{ offer: Offer }>(
    `/api/offers/${offerId}/accept`,
  );
  return res.data;
}

export async function declineOffer(offerId: string) {
  const res = await api.patch<{ offer: Offer }>(
    `/api/offers/${offerId}/decline`,
  );
  return res.data;
}