/**
 * Physical Supabase table names. Change here only if your project uses different names.
 */
export const DB_TABLES = {
  profiles: "profiles",
  spaces: "spaces",
  requests: "requests",
  notifications: "notifications",
  // Billing tables
  billingProducts: "billing_products",
  userWallets: "user_wallets",
  billingConfig: "billing_config",
  userMonthlyAllowanceUsage: "user_monthly_allowance_usage",
  billingTransactions: "billing_transactions",
  walletLedger: "wallet_ledger",
  billingAdminActions: "billing_admin_actions",
} as const;

export type DbTableName = (typeof DB_TABLES)[keyof typeof DB_TABLES];
