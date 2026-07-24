/**
 * Swap these bindings when migrating to another backend (REST, Firebase, etc.).
 * Keep interfaces in `contracts/` stable; add new folders under `services/`.
 */
import type { IAuthService } from "./contracts/authService";
import type { IChatService } from "./contracts/chatService";
import type { IDashboardDataService } from "./contracts/dashboardDataService";
import type { INotificationService } from "./contracts/notificationService";
import type { IProfileService } from "./contracts/profileService";
import type { IPurchaseService } from "./contracts/purchaseService";
import type { IWalletService } from "./contracts/walletService";
import { supabaseAuthService } from "./supabase/supabaseAuthService";
import { supabaseChatService } from "./supabase/supabaseChatService";
import { supabaseDashboardDataService } from "./supabase/supabaseDashboardDataService";
import { supabaseNotificationService } from "./supabase/supabaseNotificationService";
import { supabaseProfileService } from "./supabase/supabaseProfileService";
import { supabaseWalletService } from "./supabase/supabaseWalletService";
import { ExpoPurchaseService } from "./expo/expoPurchaseService";

export const authService: IAuthService = supabaseAuthService;
export const chatService: IChatService = supabaseChatService;
export const profileService: IProfileService = supabaseProfileService;
export const dashboardDataService: IDashboardDataService = supabaseDashboardDataService;
export const notificationService: INotificationService = supabaseNotificationService;
export const walletService: IWalletService = supabaseWalletService;
export const purchaseService: IPurchaseService = new ExpoPurchaseService();

export function isBackendConfigured(): boolean {
  return authService.isConfigured();
}
