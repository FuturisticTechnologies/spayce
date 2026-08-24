import { useCallback, useEffect, useState } from 'react';
import { purchaseService } from '../services';
import type { PurchaseItem, PurchaseResult, PurchaseHistoryItem } from '../services/contracts/purchaseService';

export interface PurchaseState {
  products: PurchaseItem[];
  purchaseHistory: PurchaseHistoryItem[];
  loading: boolean;
  error: string | null;
}

export interface PurchaseActions {
  loadProducts: (productIds: string[]) => Promise<void>;
  purchaseProduct: (productId: string) => Promise<PurchaseResult>;
  loadPurchaseHistory: () => Promise<void>;
  acknowledgePurchase: (purchaseToken: string) => Promise<void>;
  connect: () => Promise<void>;
  disconnect: () => Promise<void>;
}

export function usePurchase(): PurchaseState & PurchaseActions {
  const [products, setProducts] = useState<PurchaseItem[]>([]);
  const [purchaseHistory, setPurchaseHistory] = useState<PurchaseHistoryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const connect = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      await purchaseService.connectAsync();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to connect to billing service');
    } finally {
      setLoading(false);
    }
  }, []);

  const disconnect = useCallback(async () => {
    try {
      await purchaseService.disconnectAsync();
    } catch (err) {
      console.error('Failed to disconnect from billing service:', err);
    }
  }, []);

  const loadProducts = useCallback(async (productIds: string[]) => {
    try {
      setLoading(true);
      setError(null);
      const items = await purchaseService.getProductsAsync(productIds);
      setProducts(items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load products');
    } finally {
      setLoading(false);
    }
  }, []);

  const purchaseProduct = useCallback(async (productId: string): Promise<PurchaseResult> => {
    try {
      setLoading(true);
      setError(null);
      const result = await purchaseService.purchaseItemAsync(productId);
      // Reload purchase history after successful purchase
      await loadPurchaseHistory();
      return result;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Purchase failed';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadPurchaseHistory = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const history = await purchaseService.getPurchaseHistoryAsync();
      setPurchaseHistory(history);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load purchase history');
    } finally {
      setLoading(false);
    }
  }, []);

  const acknowledgePurchase = useCallback(async (purchaseToken: string) => {
    try {
      setLoading(true);
      setError(null);
      await purchaseService.acknowledgePurchaseAsync(purchaseToken);
      // Reload purchase history after acknowledgment
      await loadPurchaseHistory();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to acknowledge purchase');
    } finally {
      setLoading(false);
    }
  }, [loadPurchaseHistory]);

  // Auto-connect on mount
  useEffect(() => {
    connect();
    return () => {
      disconnect();
    };
  }, [connect, disconnect]);

  return {
    products,
    purchaseHistory,
    loading,
    error,
    loadProducts,
    purchaseProduct,
    loadPurchaseHistory,
    acknowledgePurchase,
    connect,
    disconnect,
  };
}