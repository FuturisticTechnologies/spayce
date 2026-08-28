import type { WalletLedgerItem, WalletState } from "../../types/wallet";

export interface IWalletService {
  getWalletState(userId: string): Promise<WalletState | null>;
  consumeSpaceCredit(userId: string): Promise<WalletState>;
  consumeRequestCredit(userId: string): Promise<WalletState>;
  grantSpaceCredits(userId: string, amount: number): Promise<WalletState>;
  grantRequestCredits(userId: string, amount: number): Promise<WalletState>;
  getWalletHistory(userId: string, limit?: number): Promise<WalletLedgerItem[]>;
}
