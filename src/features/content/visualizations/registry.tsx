"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import { Skeleton } from "@/components/ui/feedback";
import type { VisualizationId } from "../blocks";

const loading = () => <Skeleton className="my-8 h-96 w-full" />;

/**
 * Implemented visualizations. The Markdown importer rejects ids that are not
 * listed in `implementedVisualizations` (visualizations/ids.ts), so lessons can
 * never reference a visualization that does not exist.
 */
const components: Partial<Record<VisualizationId, ComponentType<{ scenario?: string }>>> = {
  closures: dynamic(() => import("./closures"), { loading }),
  "event-loop": dynamic(() => import("./event-loop"), { loading }),
  sorting: dynamic(() => import("./sorting"), { loading }),
};

export function Visualization({ id, scenario }: { id: VisualizationId; scenario?: string }) {
  const Component = components[id];
  return Component ? <Component scenario={scenario} /> : null;
}
