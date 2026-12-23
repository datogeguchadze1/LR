"use client";

import { useI18n } from "@/lib/i18n/client";
import { useLoaded } from "./compiler-status";

/** Explains the long first run of a language that needs a large download. `active` means: code is running now. */
export function CompilerNotice({
  language,
  active,
  className,
}: {
  /** The language of a snippet or the runtime of an exercise. */
  language: string;
  active: boolean;
  className?: string;
}) {
  const { t } = useI18n();
  const python = language === "python";
  const loaded = useLoaded(python ? "python" : "compiler");
  const needed = python || ["ts", "jsx", "typescript", "react"].includes(language);
  return (
    <div role="status" className={className}>
      {active && needed && !loaded ? (
        <p className="text-sm text-muted">{python ? t.code.loadingPython : t.code.loadingCompiler}</p>
      ) : null}
    </div>
  );
}
