/**
 * Domain types for the Spays MVP. Align these with `supabase/migrations` and
 * generated types later via `supabase gen types`.
 */

export type UserRole = "sender" | "traveler" | "admin";

export type VerificationStatus = "unverified" | "pending" | "verified" | "rejected";

export interface Profile {
  id: string;
  role: UserRole;
  display_name: string | null;
  phone: string | null;
  city: string | null;
  avatar_url: string | null;
  verification_status: VerificationStatus;
  created_at: string;
  updated_at: string;
}

/** Row in `spaces` (see `DB_TABLES.spaces`). */
export interface Space {
  id: string;
  created_by: string;
  title: string;
  description: string | null;
  status: "draft" | "active" | "closed";
  created_at: string;
  updated_at: string;
}

/** Row in `requests` — outbound requests sent by a user (dashboard “My requests sent”). */
export interface OutboundRequest {
  id: string;
  sender_user_id: string;
  title: string;
  body: string | null;
  status: "open" | "closed" | "cancelled";
  created_at: string;
  updated_at: string;
}

export type ParcelSize = "small" | "medium" | "large";

export interface ParcelRequest {
  id: string;
  sender_id: string;
  title: string;
  description: string | null;
  origin_city: string;
  destination_city: string;
  preferred_pickup_date: string | null;
  preferred_delivery_date: string | null;
  size: ParcelSize;
  weight_kg: number | null;
  max_budget_cents: number | null;
  currency: string;
  status: "open" | "matched" | "in_transit" | "delivered" | "cancelled";
  created_at: string;
  updated_at: string;
}

export interface Trip {
  id: string;
  traveler_id: string;
  origin_city: string;
  destination_city: string;
  departure_date: string;
  arrival_date: string | null;
  capacity_notes: string | null;
  status: "open" | "full" | "completed" | "cancelled";
  created_at: string;
  updated_at: string;
}

export type MatchStatus = "proposed" | "accepted" | "declined" | "cancelled";

export interface DeliveryMatch {
  id: string;
  parcel_request_id: string;
  trip_id: string;
  sender_id: string;
  traveler_id: string;
  status: MatchStatus;
  created_at: string;
  updated_at: string;
}

export interface Conversation {
  id: string;
  match_id: string;
  created_at: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_user_id: string;
  body: string;
  created_at: string;
  read_at: string | null;
}

export type NotificationKind =
  | "match_update"
  | "message"
  | "verification"
  | "admin"
  | "system";

/** Row in `notifications` (see `DB_TABLES.notifications`). */
export interface AppNotification {
  id: string;
  user_id: string;
  kind: NotificationKind;
  title: string;
  body: string | null;
  data: Record<string, unknown> | null;
  read_at: string | null;
  created_at: string;
}
