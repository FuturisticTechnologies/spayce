export interface CreateRequestDTO {
  spaceId: string;
  senderUserId: string;
  itemDetails: string;
  requestedKg: number;
  approxCost: number;
  comments?: string;
}

export interface RequestItem {
  id: string;
  spaceId: string;
  senderUserId: string;
  itemDetails: string;
  comments: string;
  status: "open" | "closed" | "cancelled" | "accepted" | "rejected";
  requestedKg: number;
  approxCost: number;
  createdAt: string;
  // Included relations for display
  spaceTitle?: string;
  spaceFromCity?: string;
  spaceToCity?: string;
  spaceTravelDate?: string;
  senderName?: string;
  senderAvatar?: string;
}

export interface IRequestService {
  createRequest(data: CreateRequestDTO): Promise<{ request: any; walletState: import("../../types/wallet").WalletState }>;
  getMyRequestsSent(userId: string): Promise<RequestItem[]>;
  getRequestsForSpace(spaceId: string): Promise<RequestItem[]>;
  updateRequestStatus(requestId: string, status: "accepted" | "rejected" | "cancelled"): Promise<void>;
  hasActiveRequest(spaceId: string, userId: string): Promise<boolean>;
}
