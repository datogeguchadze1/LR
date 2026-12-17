import {
  Bookmark,
  BookOpenText,
  FolderGit2,
  NotebookPen,
  GraduationCap,
  LayoutDashboard,
  ListChecks,
  Shield,
  TerminalSquare,
  type LucideIcon,
} from "lucide-react";
import type { Dictionary } from "@/lib/i18n/dictionaries/en";

export type NavItem = {
  href: string;
  label: keyof Dictionary["nav"];
  icon: LucideIcon;
  adminOnly?: boolean;
  /** Workspace routes are cross-origin isolated and need a full page load. */
  hardNavigation?: boolean;
};

// Items are added here as their pages ship, so the navigation never links to a missing page.
export const navItems: NavItem[] = [
  { href: "/dashboard", label: "dashboard", icon: LayoutDashboard },
  { href: "/learn", label: "learn", icon: GraduationCap },
  { href: "/docs", label: "documentation", icon: BookOpenText },
  { href: "/playground", label: "playground", icon: TerminalSquare, hardNavigation: true },
  { href: "/projects", label: "projects", icon: FolderGit2, hardNavigation: true },
  { href: "/exams", label: "exams", icon: ListChecks },
  { href: "/notes", label: "notes", icon: NotebookPen },
  { href: "/bookmarks", label: "bookmarks", icon: Bookmark },
];

export const adminItem: NavItem = { href: "/admin", label: "admin", icon: Shield, adminOnly: true };

export function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}
