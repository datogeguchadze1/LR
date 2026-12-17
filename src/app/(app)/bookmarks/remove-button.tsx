"use client";

import { Trash2 } from "lucide-react";
import { useTransition } from "react";
import { Spinner } from "@/components/ui/spinner";
import { removeBookmark } from "@/features/notes/actions";

export function RemoveBookmarkButton({ id, label }: { id: string; label: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={pending}
      onClick={() => start(() => removeBookmark(id).then(() => undefined))}
      className="inline-flex size-8 items-center justify-center rounded-md text-subtle hover:bg-surface-2 hover:text-danger"
    >
      {pending ? <Spinner className="size-4" /> : <Trash2 className="size-4" aria-hidden />}
    </button>
  );
}
