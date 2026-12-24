import { CheckCircle2, Clock } from "lucide-react";
import Link from "next/link";
import { Badge, ProgressBar } from "@/components/ui/feedback";
import { Inline } from "@/features/content/inline-render";
import { format } from "@/lib/i18n/format";
import type { Dictionary } from "@/lib/i18n/dictionaries/en";
import type { GuidedSummary } from "./queries";

/** Names of languages and libraries are the same in English and Georgian. */
export const runtimeNames: Record<string, string> = {
  browser: "JavaScript",
  typescript: "TypeScript",
  react: "React",
  python: "Python",
  csharp: "C#",
  sql: "SQL",
};

export function ProjectCard({ project, t }: { project: GuidedSummary; t: Dictionary }) {
  const steps = format(t.guided.steps, { done: project.stepsDone, total: project.stepCount });
  return (
    <li>
      <Link
        href={`/learn/projects/${project.slug}`}
        className="group flex h-full flex-col rounded-lg border border-border bg-bg p-5 transition-colors hover:border-border-strong hover:bg-surface"
      >
        <span className="flex flex-wrap items-center gap-2">
          <Badge>{runtimeNames[project.runtime] ?? project.runtime}</Badge>
          <Badge>{t.learn.difficulty[project.difficulty as keyof typeof t.learn.difficulty]}</Badge>
          <span className="ml-auto inline-flex items-center gap-1 text-xs text-subtle">
            <Clock className="size-3.5" aria-hidden />
            {format(t.learn.minutes, { count: project.minutes })}
          </span>
        </span>
        <span className="mt-3 font-semibold group-hover:text-accent">{project.title}</span>
        <span className="mt-2 flex-1 text-sm text-muted">
          <Inline text={project.intro} />
        </span>
        <span className="mt-4 block">
          <ProgressBar value={project.stepsDone} max={project.stepCount || 1} label={steps} />
          <span className="mt-1.5 flex items-center justify-between gap-2 text-xs text-subtle">
            {steps}
            {project.passed ? (
              <span className="inline-flex items-center gap-1 font-medium text-success">
                <CheckCircle2 className="size-3.5" aria-hidden />
                {t.guided.finished}
              </span>
            ) : null}
          </span>
        </span>
      </Link>
    </li>
  );
}
