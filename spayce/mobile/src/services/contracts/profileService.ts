import type { Profile } from "../../types/models";

/**
 * User profile persistence contract (replace implementation when migrating backend).
 */
export interface IProfileService {
  getByUserId(userId: string): Promise<Profile | null>;
}
