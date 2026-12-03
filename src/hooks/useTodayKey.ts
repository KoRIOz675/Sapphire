import { useEffect, useState } from "react";

import { dayKey, msUntilNextDay } from "../dates";

/**
 * Today's local day key ("YYYY-MM-DD"), kept current while the app stays open:
 * a timer fires just after midnight, and focus/visibility re-checks cover
 * timers that run late or not at all while the machine sleeps.
 */
export function useTodayKey(): string {
  const [today, setToday] = useState(() => dayKey(new Date()));

  useEffect(() => {
    const refresh = () => setToday(dayKey(new Date()));
    // 1s margin so the timer never lands a hair before midnight and sees the old day.
    const timer = window.setTimeout(refresh, msUntilNextDay(new Date()) + 1000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [today]);

  return today;
}
