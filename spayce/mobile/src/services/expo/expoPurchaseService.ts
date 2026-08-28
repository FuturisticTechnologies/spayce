// Mock implementation for testing - replace with actual IAP when package is available
import type { IPurchaseService, PurchaseItem, PurchaseResult, PurchaseHistoryItem } from '../contracts/purchaseService';

export class ExpoPurchaseService implements IPurchaseService {
  async connectAsync(): Promise<void> {
    console.log('Mock IAP: Connected to billing service');
  }

  async disconnectAsync(): Promise<void> {
    console.log('Mock IAP: Disconnected from billing service');
  }

  async getProductsAsync(productIds: string[]): Promise<PurchaseItem[]> {
    // Mock product data for testing
    const mockProducts: PurchaseItem[] = [
      {
        productId: 'space_1',
        title: '1 Space Pack',
        description: 'Add 1 space credit',
        price: '$0.99',
        priceAmountMicros: 990000,
        priceCurrencyCode: 'USD',
        type: 'inapp'
      },
      {
        productId: 'space_5',
        title: '5 Space Pack',
        description: 'Add 5 space credits',
        price: '$3.99',
        priceAmountMicros: 3990000,
        priceCurrencyCode: 'USD',
        type: 'inapp'
      },
      {
        productId: 'request_5',
        title: '5 Requests Pack',
        description: 'Add 5 request credits',
        price: '$2.99',
        priceAmountMicros: 2990000,
        priceCurrencyCode: 'USD',
        type: 'inapp'
      },
      {
        productId: 'request_10',
        title: '10 Requests Pack',
        description: 'Add 10 request credits',
        price: '$4.99',
        priceAmountMicros: 4990000,
        priceCurrencyCode: 'USD',
        type: 'inapp'
      }
    ];

    // Filter to only return requested products
    return mockProducts.filter(product => productIds.includes(product.productId));
  }

  async purchaseItemAsync(productId: string): Promise<PurchaseResult> {
    // Mock purchase for testing
    const mockPurchase: PurchaseResult = {
      productId,
      purchaseToken: `mock_token_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`,
      orderId: `mock_order_${Date.now()}`,
      purchaseTime: Date.now(),
      purchaseState: 0, // Purchased
      acknowledged: false,
      packageName: 'com.spayce.app',
      developerPayload: `mock_payload_${productId}`
    };

    // Log purchase details for backend verification
    console.log('Mock Purchase completed:', {
      productId: mockPurchase.productId,
      purchaseToken: mockPurchase.purchaseToken,
      orderId: mockPurchase.orderId,
      purchaseTime: mockPurchase.purchaseTime,
      purchaseState: mockPurchase.purchaseState,
      acknowledged: mockPurchase.acknowledged,
      packageName: mockPurchase.packageName,
      developerPayload: mockPurchase.developerPayload
    });

    return mockPurchase;
  }

  async getPurchaseHistoryAsync(): Promise<PurchaseHistoryItem[]> {
    // Mock empty purchase history for now
    return [];
  }

  async acknowledgePurchaseAsync(purchaseToken: string): Promise<void> {
    console.log('Mock IAP: Acknowledged purchase', purchaseToken);
  }
}