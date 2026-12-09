// Spec 14A event names. Must match the `public.event_name` enum in the first migration;
// src/lib/events.test.ts fails if the two lists drift.
export const EVENT_NAMES = [
  "signup",
  "profile_completed",
  "evidence_created",
  "evidence_verified",
  "post_published",
  "check_run",
  "check_retested_improved",
  "brief_drafted",
  "brief_posted",
  "invite_sent",
  "invite_accepted",
  "invite_declined",
  "interview",
  "hire",
  "change_order",
  "delivered",
  "delivery_accepted",
  "dispute_opened",
  "dispute_resolved",
  "payment_recorded",
  "review_submitted",
  "client_returned",
  "critique_requested",
  "critique_given",
  "critique_marked_helpful",
  "report_filed",
  "appeal_filed",
  "appeal_resolved",
  "ai_call",
] as const;

export type EventName = (typeof EVENT_NAMES)[number];

type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

/** Properties some events must carry. Every other event takes free-form JSON. */
export interface EventProperties {
  ai_call: { cost_minor: number; currency: string; provider: string; model: string; purpose: string };
  // Declining is never penalized; the reason only helps matching (spec 14A).
  invite_declined: { reason?: string };
}

export type PropsFor<N extends EventName> = N extends keyof EventProperties
  ? EventProperties[N]
  : Record<string, Json>;

export interface TrackInput<N extends EventName> {
  name: N;
  actorId: string;
  subject?: { type: string; id: string };
  properties?: PropsFor<N>;
}

export interface EventRow {
  name: EventName;
  actor_id: string;
  subject_type: string | null;
  subject_id: string | null;
  properties: Record<string, unknown>;
}

/** Builds the row for public.event, validating the shapes the database also enforces. */
export function toEventRow<N extends EventName>(input: TrackInput<N>): EventRow {
  const properties = (input.properties ?? {}) as Record<string, unknown>;
  if (input.name === "ai_call") {
    const { cost_minor, currency } = properties;
    if (typeof cost_minor !== "number" || !Number.isSafeInteger(cost_minor) || cost_minor < 0) {
      throw new TypeError("ai_call.cost_minor must be a non-negative integer (minor units)");
    }
    if (typeof currency !== "string" || !/^[A-Z]{3}$/.test(currency)) {
      throw new TypeError("ai_call.currency must be an ISO 4217 code");
    }
  }
  return {
    name: input.name,
    actor_id: input.actorId,
    subject_type: input.subject?.type ?? null,
    subject_id: input.subject?.id ?? null,
    properties,
  };
}

/** Minimal surface of a Supabase client, so track() is testable without the SDK. */
export interface EventSink {
  from(table: "event"): { insert(row: EventRow): PromiseLike<{ error: { message: string } | null }> };
}

/**
 * Records one event as the signed-in user (RLS: actor must be the caller).
 * Tracking never breaks the user's action: failures are logged, not thrown.
 */
export async function track<N extends EventName>(client: EventSink, input: TrackInput<N>): Promise<boolean> {
  const row = toEventRow(input);
  try {
    const { error } = await client.from("event").insert(row);
    if (error) {
      console.error(`track(${input.name}) failed: ${error.message}`);
      return false;
    }
    return true;
  } catch (err) {
    console.error(`track(${input.name}) failed`, err);
    return false;
  }
}
