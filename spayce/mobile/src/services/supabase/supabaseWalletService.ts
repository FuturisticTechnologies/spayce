import { getSupabaseClient } from "./supabaseClient";
import type { IWalletService } from "../contracts/walletService";
import type { WalletLedgerItem, WalletState } from "../../types/wallet";

export const supabaseWalletService: IWalletService = {
  async getWalletState(userId: string): Promise<WalletState | null> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.rpc("get_wallet_state", {
      user_id: userId,
    });

    if (error) {
      throw new Error(error.message);
    }

    return data as WalletState | null;
  },

  async consumeSpaceCredit(userId: string): Promise<WalletState> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.rpc("consume_space_credit", {
      user_id: userId,
    });

    if (error) {
      throw new Error(error.message);
    }

    if (!data) {
      throw new Error("Unable to consume space credit");
    }

    return data as WalletState;
  },

  async consumeRequestCredit(userId: string): Promise<WalletState> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.rpc("consume_request_credit", {
      user_id: userId,
    });

    if (error) {
      throw new Error(error.message);
    }

    if (!data) {
      throw new Error("Unable to consume request credit");
    }

    return data as WalletState;
  },

  async grantSpaceCredits(userId: string, amount: number): Promise<WalletState> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.rpc("grant_space_credits", {
      user_id: userId,
      amount: amount,
    });

    if (error) {
      throw new Error(error.message);
    }

    if (!data) {
      throw new Error("Unable to grant space credits");
    }

    return data as WalletState;
  },

  async grantRequestCredits(userId: string, amount: number): Promise<WalletState> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.rpc("grant_request_credits", {
      user_id: userId,
      amount: amount,
    });

    if (error) {
      throw new Error(error.message);
    }

    if (!data) {
      throw new Error("Unable to grant request credits");
    }

    return data as WalletState;
  },

  async getWalletHistory(userId: string, limit = 10): Promise<WalletLedgerItem[]> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.rpc("get_wallet_ledger_entries", {
      user_id: userId,
      max_entries: limit,
    });

    if (error) {
      throw new Error(error.message);
    }

    return (data as WalletLedgerItem[]) || [];
  },
};
