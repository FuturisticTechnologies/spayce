import type { Profile } from "./models";

export type DashboardCounts = {
  mySpaces: number;
  myRequestsSent: number;
  unreadNotifications: number;
};

export type DashboardSnapshot = {
  profile: Profile | null;
  counts: DashboardCounts;
};
