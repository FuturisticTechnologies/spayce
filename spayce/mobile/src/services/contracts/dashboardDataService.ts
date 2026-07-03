import type { DashboardCounts, DashboardSnapshot } from "../../types/dashboard";

export interface IDashboardDataService {
  /** Profile + counts in parallel (e.g. pull-to-refresh). */
  loadSnapshot(userId: string): Promise<DashboardSnapshot>;
  /** Counts only — use with `profileService.getByUserId` for progressive dashboard load. */
  loadCounts(userId: string): Promise<DashboardCounts>;
}
