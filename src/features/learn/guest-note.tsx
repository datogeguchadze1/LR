"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useI18n } from "@/lib/i18n/client";

/** Shown to guests in place of a control that needs an account. */
export function GuestNote() {
  const { t } = useI18n();
  const path = usePathname();
  return (
    <p className="text-sm text-muted">
      {t.guest.checkNote}{" "}
      <Link href={`/login?next=${encodeURIComponent(path)}`} className="text-accent hover:underline">
        {t.nav.signIn}
      </Link>
    </p>
  );
}
