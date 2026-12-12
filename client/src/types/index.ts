export interface Listing {
  _id: string;
  seller: string | {
    _id: string;
    username?: string;
  };

  title: string;
  description: string;
  brand?: string;

  category: string | {
    _id: string;
    name?: string;
  };

  price: number;

  condition:
    | "new"
    | "like_new"
    | "used"
    | "very_good"
    | "good"
    | "acceptable";

  department?: string;
  faculty?: string;

  images: string[];

  isApproved: boolean;
  approvalStatus: "pending" | "approved" | "rejected";
  rejectionReason?: string;

  status: "active" | "sold" | "deleted";
  type: "sell" | "exchange" | "both";
  isSold: boolean;

  pSpot?: string;
  pContact?: "chat" | "phone" | "whatsapp";
  exWith?: string;

  createdAt?: string;
  updatedAt?: string;
}

export type RequestStatus = "open" | "fulfilled" | "closed";

export interface StudentRequest {
  _id: string;
  user:
    | string
    | {
        _id: string;
        name?: string;
        university?: string;
        faculty?: string;
      };
  title: string;
  description: string;
  category:
    | string
    | {
        _id: string;
        name?: string;
      };
  budget?: number;
  faculty?: string;
  status: RequestStatus;
  offersCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export type OfferStatus = "pending" | "accepted" | "declined" | "cancelled";

export interface Offer {
  _id: string;
  request: string | StudentRequest;
  offerer:
    | string
    | {
        _id: string;
        name?: string;
        university?: string;
        faculty?: string;
      };
  requester: string;
  listing: string | Listing;
  conversation?: string;
  message?: string;
  status: OfferStatus;
  createdAt?: string;
}

export interface Conversation {
  _id: string;
  kind?: "offer" | "listing_inquiry";
  participants: Array<
    | string
    | {
        _id: string;
        name?: string;
      }
  >;
  request?: string | StudentRequest;
  listing: string | Listing;
  offer?: string | Offer;
  lastMessageText?: string;
  lastMessageAt?: string;
  unreadCounts?: Array<{ user: string; count: number }>;
  unreadCount?: number;
  createdAt?: string;
}

export interface ChatMessage {
  _id: string;
  conversation: string;
  sender:
    | string
    | {
        _id: string;
        name?: string;
      };
  body: string;
  readBy?: string[];
  createdAt?: string;
}