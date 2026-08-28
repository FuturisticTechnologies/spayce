export interface PurchaseItem {
  productId: string;
  title: string;
  description: string;
  price: string;
  priceAmountMicros: number;
  priceCurrencyCode: string;
  type: 'inapp';
}

export interface PurchaseResult {
  productId: string;
  purchaseToken: string;
  orderId: string;
  purchaseTime: number;
  purchaseState: number;
  acknowledged: boolean;
  packageName: string;
  developerPayload?: string;
}

export interface PurchaseHistoryItem {
  productId: string;
  purchaseToken: string;
  orderId: string;
  purchaseTime: number;
  purchaseState: number;
  acknowledged: boolean;
}

export interface IPurchaseService {
  connectAsync(): Promise<void>;
  disconnectAsync(): Promise<void>;
  getProductsAsync(productIds: string[]): Promise<PurchaseItem[]>;
  purchaseItemAsync(productId: string): Promise<PurchaseResult>;
  getPurchaseHistoryAsync(): Promise<PurchaseHistoryItem[]>;
  acknowledgePurchaseAsync(purchaseToken: string): Promise<void>;
}