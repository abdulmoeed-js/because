/** Local calendar day helpers. Keys are YYYY-MM-DD in the user's time zone. */
export const dayKey = (d: Date | string) => {
  const x = typeof d === "string" ? new Date(d) : d;
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
};

export const addDays = (d: Date, n: number) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};

/** "Today · Sun 20", "Yesterday · Sat 19", "Thu 17 Dec". */
export function dayTitle(key: string, now: Date) {
  const [y, m, d] = key.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  const short = `${date.toLocaleDateString("en", { weekday: "short" })} ${date.getDate()}`;
  if (key === dayKey(now)) return `Today · ${short}`;
  if (key === dayKey(addDays(now, -1))) return `Yesterday · ${short}`;
  return date.toLocaleDateString("en", { weekday: "short", day: "numeric", month: "short" });
}

/** "Tuesday, December 22". */
export const longDay = (d: Date) => d.toLocaleDateString("en", { weekday: "long", month: "long", day: "numeric" });
