/** Everything that belongs to a person and goes in their backup, with how two copies merge (see sync.ts). */
export type Kind = "list" | "map" | "value" | "raw";
export const KEYS: Record<string, Kind> = {
  "because.entries.v1": "list",
  "because.counters.v1": "list",
  "because.filters.v1": "list",
  "because.recaps.v1": "map",
  "because.days.v1": "map",
  "because.hourmarks.v1": "map",
  "because.inbox.v1": "map",
  "because.reviews.v1": "map",
  "because.review-pack.v1": "map",
  "because.roles.v1": "value",
  "because.role.v1": "raw",
  "because.shift.v1": "value",
  "because.reminder.v1": "value",
  "because.update.v1": "value",
  "because.pro-interest.v1": "value",
  "because.pack-interest.v1": "value",
};
