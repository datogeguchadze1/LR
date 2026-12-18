"use client";

import { useSyncExternalStore } from "react";
import { useI18n } from "@/lib/i18n/client";

const noSubscription = () => () => {};

/**
 * Formats timestamps in the visitor's time zone. The server does not know that zone, so the
 * server render and hydration both use UTC, and the local time replaces it right after.
 */
export function useLocalDateTime(): (iso: string) => string {
  const { locale } = useI18n();
  const hydrated = useSyncExternalStore(
    noSubscription,
    () => true,
    () => false,
  );
  const formatter = new Intl.DateTimeFormat(locale === "ka" ? "ka-GE" : "en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    ...(hydrated ? {} : { timeZone: "UTC" }),
  });
  return (iso) => formatter.format(new Date(iso));
}

export function LocalTime({ iso }: { iso: string }) {
  const formatDateTime = useLocalDateTime();
  return <time dateTime={iso}>{formatDateTime(iso)}</time>;
}
