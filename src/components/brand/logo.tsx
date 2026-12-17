import { clsx } from "clsx";

/**
 * The CodeCraft mark: an opening angle bracket (code) with a solid block set
 * into its opening (building). Geometric, two shapes, readable at 16px.
 */
export function LogoMark({ className, title }: { className?: string; title?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={clsx("shrink-0", className)}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      fill="none"
    >
      <path
        d="M17.5 5.5 6.5 16l11 10.5"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
      <rect x="18.5" y="12.5" width="7" height="7" fill="var(--accent)" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={clsx("inline-flex items-center gap-2 text-fg", className)}>
      <LogoMark className="size-6" />
      <span className="text-[1.0625rem] font-semibold tracking-[-0.01em]">
        Code<span className="text-accent">Craft</span>
      </span>
    </span>
  );
}
