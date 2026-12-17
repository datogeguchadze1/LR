import { Braces, Globe } from "lucide-react";
import type { Metadata } from "next";
import { clsx } from "clsx";
import { templates } from "@/features/workspace/files";
import { Workspace } from "@/features/workspace/workspace";
import { requireUserPage } from "@/lib/auth/guards";
import { getDictionary } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Playground" };

/**
 * Temporary workspace. Served with COOP/COEP (next.config.ts) so the Node.js mode
 * can use WebContainers. Mode links are plain anchors: a full document load keeps
 * the isolation headers in effect.
 */
export default async function PlaygroundPage({ searchParams }: PageProps<"/playground">) {
  const [, t, params] = await Promise.all([requireUserPage(), getDictionary(), searchParams]);
  const mode = params.mode === "node" ? "node" : "browser";
  const w = t.workspace;

  const tabs = [
    { mode: "browser", label: w.browserMode, Icon: Globe },
    { mode: "node", label: w.nodeMode, Icon: Braces },
  ] as const;

  return (
    <main id="main" className="flex h-[calc(100dvh-3.5rem)] min-h-[32rem] flex-col">
      <h1 className="sr-only">{w.playgroundTitle}</h1>
      <Workspace
        key={mode}
        mode={mode}
        initialFiles={templates[mode]}
        toolbarStart={
          <nav aria-label={w.playgroundTitle} className="flex rounded-md border border-border bg-bg p-0.5">
            {tabs.map((tab) => (
              <a
                key={tab.mode}
                href={`/playground${tab.mode === "node" ? "?mode=node" : ""}`}
                aria-current={mode === tab.mode ? "page" : undefined}
                className={clsx(
                  "inline-flex items-center gap-1.5 rounded-[5px] px-2.5 py-1 text-xs font-medium",
                  mode === tab.mode ? "bg-surface-3 text-fg" : "text-muted hover:text-fg",
                )}
              >
                <tab.Icon className="size-3.5" aria-hidden />
                {tab.label}
              </a>
            ))}
          </nav>
        }
      />
    </main>
  );
}
