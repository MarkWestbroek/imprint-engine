"use client";

import { useSyncExternalStore } from "react";
import { leeftijd } from "@/lib/leeftijd";

const nietsTeVolgen = () => () => {};

/**
 * An age that is right on the day of the visit (`{{leeftijd:…}}` in a text).
 * The server's number (from the build) is in the HTML; in the browser the
 * same sum runs again with today's date, so a page that was built a year ago
 * still says the right age.
 */
export function Leeftijd({ geboren, opServer }: { geboren: string; opServer: number }) {
  const nu = useSyncExternalStore(
    nietsTeVolgen,
    () => leeftijd(geboren, new Date()),
    () => opServer
  );
  return <>{nu}</>;
}
