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
  const what = language === "python" || language === "csharp" || language === "sql" ? language : "compiler";
  const loaded = useLoaded(what);
  const needed = what !== "compiler" || ["ts", "jsx", "typescript", "react"].includes(language);
  const text = {
    python: t.code.loadingPython,
    csharp: t.code.loadingCSharp,
    sql: t.code.loadingSql,
    compiler: t.code.loadingCompiler,
  };
  return (
    <div role="status" className={className}>
      {active && needed && !loaded ? <p className="text-sm text-muted">{text[what]}</p> : null}
    </div>
  );
}
