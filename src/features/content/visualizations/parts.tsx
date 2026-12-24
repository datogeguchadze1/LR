"use client";

import { clsx } from "clsx";
import { useId, type ReactNode } from "react";
import { Panel } from "./player";

export type Tone = "idle" | "active" | "done" | "warning" | "faded";

const boxes: Record<Tone, string> = {
  idle: "border-border text-muted",
  active: "border-accent bg-accent-soft text-fg",
  done: "border-success/50 bg-success-soft text-fg",
  warning: "border-warning/50 bg-warning-soft text-fg",
  faded: "border-dashed border-border text-subtle",
};

export const boxClass = (tone: Tone) =>
  clsx("rounded-sm border px-2 py-1 font-mono text-xs transition-all duration-300", boxes[tone]);

/** The newest frame is on top, as in the debugger. */
export function StackPanel({
  label,
  empty,
  frames,
}: {
  label: string;
  empty: string;
  frames: { name: string; tone?: Tone; details?: ReactNode }[];
}) {
  return (
    <Panel label={label}>
      {frames.length ? (
        <ol className="flex flex-col-reverse gap-1.5">
          {frames.map((frame, i) => (
            <li
              key={`${frame.name}-${i}`}
              className={boxClass(frame.tone ?? (i === frames.length - 1 ? "active" : "idle"))}
            >
              <span className="break-words">{frame.name}</span>
              {frame.details ? <div className="mt-0.5 break-words text-muted">{frame.details}</div> : null}
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-xs text-subtle">{empty}</p>
      )}
    </Panel>
  );
}

export function OutputPanel({
  label,
  empty,
  lines,
  className,
}: {
  label: string;
  empty: string;
  lines: string[];
  className?: string;
}) {
  return (
    <Panel label={label} className={className}>
      {lines.length ? (
        <ul className="font-mono text-xs">
          {lines.map((line, i) => (
            <li key={i} className="break-words">
              {line}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs text-subtle">{empty}</p>
      )}
    </Panel>
  );
}

/** A row of small boxes, for example a queue or the order of visits. */
export function Chips({ items, tone, empty }: { items: string[]; tone: Tone; empty: string }) {
  return items.length ? (
    <ol className="flex flex-wrap gap-1.5">
      {items.map((item, i) => (
        <li key={`${item}-${i}`} className={boxClass(tone)}>
          {item}
        </li>
      ))}
    </ol>
  ) : (
    <p className="text-xs text-subtle">{empty}</p>
  );
}

export type GraphNode = {
  id: string;
  x: number;
  y: number;
  label: string;
  tone: Tone;
  /** Small text under the node. */
  note?: string;
  /** Boxes are for variables and objects, circles for nodes of trees and graphs. */
  box?: number;
};
export type GraphEdge = { from: string; to: string; directed?: boolean; active?: boolean };

const shapes: Record<Tone, string> = {
  idle: "fill-bg stroke-border-strong",
  active: "fill-accent-soft stroke-accent",
  done: "fill-success-soft stroke-success",
  warning: "fill-warning-soft stroke-warning",
  faded: "fill-bg stroke-border [stroke-dasharray:4_3]",
};

const RADIUS = 17;
const HEIGHT = 26;

/** Nodes and edges on a drawing 320 units wide, which is readable on a screen of 360px. */
export function Graph({
  nodes,
  edges,
  height,
  label,
}: {
  nodes: GraphNode[];
  edges: GraphEdge[];
  height: number;
  label: string;
}) {
  const marker = useId();
  const byId = new Map(nodes.map((n) => [n.id, n]));

  /** Where the line from the centre of `node` towards `other` leaves its shape. */
  const border = (node: GraphNode, other: GraphNode) => {
    const dx = other.x - node.x;
    const dy = other.y - node.y;
    const length = Math.hypot(dx, dy) || 1;
    const reach = node.box
      ? Math.min(
          dx ? node.box / 2 / Math.abs(dx / length) : Infinity,
          dy ? HEIGHT / 2 / Math.abs(dy / length) : Infinity,
        )
      : RADIUS;
    return { x: node.x + (dx / length) * (reach + 2), y: node.y + (dy / length) * (reach + 2) };
  };

  return (
    <svg
      viewBox={`0 0 320 ${height}`}
      className="mx-auto block w-full max-w-md"
      role="img"
      aria-label={label}
    >
      <defs>
        <marker
          id={marker}
          viewBox="0 0 8 8"
          refX="7"
          refY="4"
          markerWidth="7"
          markerHeight="7"
          orient="auto"
        >
          <path d="M0 0 L8 4 L0 8 z" className="fill-subtle" />
        </marker>
      </defs>
      {edges.map((edge) => {
        const from = byId.get(edge.from);
        const to = byId.get(edge.to);
        if (!from || !to) return null;
        const a = border(from, to);
        const b = border(to, from);
        // Two arrows between the same nodes run next to each other.
        const twin = edges.some((other) => other.from === edge.to && other.to === edge.from);
        const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        const shift = twin ? 5 : 0;
        const ox = (-(b.y - a.y) / length) * shift;
        const oy = ((b.x - a.x) / length) * shift;
        return (
          <line
            key={`${edge.from}-${edge.to}`}
            x1={a.x + ox}
            y1={a.y + oy}
            x2={b.x + ox}
            y2={b.y + oy}
            className={clsx(
              "transition-all duration-300",
              edge.active ? "stroke-accent" : "stroke-border-strong",
            )}
            strokeWidth={edge.active ? 2.5 : 1.5}
            markerEnd={edge.directed ? `url(#${marker})` : undefined}
          />
        );
      })}
      {nodes.map((node) => (
        <g key={node.id}>
          {node.box ? (
            <rect
              x={node.x - node.box / 2}
              y={node.y - HEIGHT / 2}
              width={node.box}
              height={HEIGHT}
              rx={4}
              strokeWidth={1.5}
              className={clsx("transition-all duration-300", shapes[node.tone])}
            />
          ) : (
            <circle
              cx={node.x}
              cy={node.y}
              r={RADIUS}
              strokeWidth={1.5}
              className={clsx("transition-all duration-300", shapes[node.tone])}
            />
          )}
          <text
            x={node.x}
            y={node.y}
            dy="0.35em"
            textAnchor="middle"
            fontSize={12}
            className={clsx("font-mono", node.tone === "faded" ? "fill-subtle" : "fill-fg")}
          >
            {node.label}
          </text>
          {node.note ? (
            <text
              x={node.x}
              y={node.y + (node.box ? HEIGHT / 2 : RADIUS) + 12}
              textAnchor="middle"
              fontSize={11}
              className="fill-subtle font-mono"
            >
              {node.note}
            </text>
          ) : null}
        </g>
      ))}
    </svg>
  );
}
