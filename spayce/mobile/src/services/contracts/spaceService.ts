export interface CreateSpaceDTO {
  fromCountry: string;
  fromCity: string;
  fromArea?: string;
  fromPostcode?: string;
  toCountry: string;
  toCity: string;
  toArea?: string;
  toPostcode?: string;
  travelDate: Date;
  landingDate: Date;
  availableKg: number;
  specifications?: string;
  status: "active" | "draft" | "closed";
  costPerKg?: number;
  currency?: string;
}

export interface SearchSpaceFilters {
  fromCountry?: string;
  fromCity?: string;
  toCountry?: string;
  toCity?: string;
  sortBy?: string;
}

export interface SpaceItem {
  id: string;
  title: string;
  description: string;
  status: "active" | "draft" | "closed";
  fromCity: string;
  toCity: string;
  fromCountry: string;
  toCountry: string;
  travelDate: string;
  landingDate: string;
  availableKg: number;
  requestsCount: number;
  specifications?: string;
  createdBy: string;
  costPerKg?: number;
  currency?: string;
}

export interface MatchItem {
  id: string;
  travellerName: string;
  travellerAvatarUrl: string | null;
  fromCity: string;
  toCity: string;
  travelDate: string;
  availableKg: number;
  specsExcerpt: string;
  matchScoreReason: string;
  hasActiveRequest?: boolean;
  costPerKg?: number;
  currency?: string;
}

export interface ISpaceService {
  checkDateOverlap(
    userId: string,
    travelDate: Date,
    landingDate: Date,
    excludeSpaceId?: string
  ): Promise<boolean>;
  createSpace(userId: string, data: CreateSpaceDTO): Promise<{ space: any; walletState: import("../../types/wallet").WalletState | null }>;
  getMySpaces(userId: string): Promise<SpaceItem[]>;
  searchSpaces(filters: SearchSpaceFilters): Promise<MatchItem[]>;
  getSpaceById(id: string): Promise<SpaceItem>;
  deleteSpace(id: string, userId: string): Promise<void>;
}
