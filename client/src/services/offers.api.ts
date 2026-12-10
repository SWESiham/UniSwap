import { api } from "./api";
import type { Offer } from "../types";

export type CreateOfferInlinePayload = {
  title: string;
  description: string;
  price: number;
  condition: string;
  message?: string;
  images: File[];
};

export async function getOffersForRequest(requestId: string) {
  const res = await api.get<{ offers: Offer[] }>(
    `/api/requests/${requestId}/offers`,
  );
  return res.data.offers;
}

export async function createOffer(
  requestId: string,
  payload: CreateOfferInlinePayload,
) {
  const form = new FormData();
  form.append("title", payload.title.trim());
  form.append("description", payload.description.trim());
  form.append("price", String(payload.price));
  form.append("condition", payload.condition);
  if (payload.message?.trim()) {
    form.append("message", payload.message.trim());
  }
  for (const file of payload.images) {
    form.append("images", file);
  }

  const res = await api.post<{ offer: Offer }>(
    `/api/requests/${requestId}/offers`,
    form,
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