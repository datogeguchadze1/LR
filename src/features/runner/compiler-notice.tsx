"use client";

import { useI18n } from "@/lib/i18n/client";
import { useCompilerLoaded } from "./compiler-status";

/** Explains the long first run of TypeScript code. `active` means: TypeScript is running now. */
export function CompilerNotice({ active, className }: { active: boolean; className?: string }) {
  const { t } = useI18n();
  const loaded = useCompilerLoaded();
  return (
    <div role="status" className={className}>
      {active && !loaded ? <p className="text-sm text-muted">{t.code.loadingCompiler}</p> : null}
    </div>
  );
}
