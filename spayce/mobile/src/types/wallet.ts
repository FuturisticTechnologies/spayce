export interface WalletState {
  spaces_credit: number;
  requests_credit: number;
  spaces_free_remaining: number;
  requests_free_remaining: number;
  free_allowance_enabled: boolean;
}

export interface WalletLedgerItem {
  id: string;
  action: "purchase" | "consumption" | "admin_grant" | "admin_revoke";
  spaces_delta: number;
  requests_delta: number;
  transaction_id: string | null;
  reason: string | null;
  created_at: string;
}
