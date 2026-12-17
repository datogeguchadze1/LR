"use client";

import type { ReactNode } from "react";
import { PlaygroundSaveAs } from "@/features/projects/components";
import { templates } from "./files";
import { Workspace } from "./workspace";

/** Temporary workspace with a "Save as project" action. */
export function PlaygroundWorkspace({
  mode,
  toolbarStart,
}: {
  mode: "browser" | "node";
  toolbarStart: ReactNode;
}) {
  return (
    <Workspace
      mode={mode}
      initialFiles={templates[mode]}
      toolbarStart={toolbarStart}
      renderActions={({ files, folders }) => <PlaygroundSaveAs files={files} folders={folders} mode={mode} />}
    />
  );
}
