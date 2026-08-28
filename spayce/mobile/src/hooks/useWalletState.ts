import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import { isBackendConfigured, walletService } from "../services";
import type { WalletState } from "../types/wallet";

export type WalletStateResult = {
  walletState: WalletState | null;
  walletLoading: boolean;
  walletError: Error | null;
  refreshWallet: () => Promise<void>;
};

export function useWalletState(): WalletStateResult {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const configured = isBackendConfigured();

  const [walletState, setWalletState] = useState<WalletState | null>(null);
  const [walletLoading, setWalletLoading] = useState(true);
  const [walletError, setWalletError] = useState<Error | null>(null);

  const refreshWallet = useCallback(async () => {
    if (!userId || !configured) {
      setWalletState(null);
      setWalletLoading(false);
      setWalletError(null);
      return;
    }

    setWalletLoading(true);
    setWalletError(null);

    try {
      const wallet = await walletService.getWalletState(userId);
      setWalletState(wallet);
    } catch (err) {
      setWalletError(err instanceof Error ? err : new Error(String(err)));
    } finally {
      setWalletLoading(false);
    }
  }, [userId, configured]);

  useEffect(() => {
    void refreshWallet();
  }, [refreshWallet]);

  return {
    walletState,
    walletLoading,
    walletError,
    refreshWallet,
  };
}
