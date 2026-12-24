"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import { Skeleton } from "@/components/ui/feedback";
import type { VisualizationId } from "../blocks";

const loading = () => <Skeleton className="my-8 h-96 w-full" />;

/**
 * The Markdown importer rejects ids that are not listed in
 * `implementedVisualizations` (visualizations/ids.ts), so lessons can never
 * reference a visualization that does not exist.
 */
const components: Record<VisualizationId, ComponentType<{ scenario?: string }>> = {
  "binary-search": dynamic(() => import("./binary-search"), { loading }),
  "call-stack": dynamic(() => import("./call-stack"), { loading }),
  closures: dynamic(() => import("./closures"), { loading }),
  "dom-tree": dynamic(() => import("./dom-tree"), { loading }),
  "dynamic-programming": dynamic(() => import("./dynamic-programming"), { loading }),
  "event-loop": dynamic(() => import("./event-loop"), { loading }),
  "garbage-collection": dynamic(() => import("./garbage-collection"), { loading }),
  "graph-traversal": dynamic(() => import("./graph-traversal"), { loading }),
  "heap-stack": dynamic(() => import("./heap-stack"), { loading }),
  "prototype-chain": dynamic(() => import("./prototype-chain"), { loading }),
  recursion: dynamic(() => import("./recursion"), { loading }),
  sorting: dynamic(() => import("./sorting"), { loading }),
  "tree-traversal": dynamic(() => import("./tree-traversal"), { loading }),
};

export function Visualization({ id, scenario }: { id: VisualizationId; scenario?: string }) {
  const Component = components[id];
  return <Component scenario={scenario} />;
}
