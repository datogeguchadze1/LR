import { AdminNav } from "@/features/admin/admin-nav";
import { requireAdminPage } from "@/lib/auth/guards";

/** Every admin page is gated here and again in each server action and by RLS. */
export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  await requireAdminPage();
  return (
    <div className="flex flex-1 flex-col md:flex-row">
      <AdminNav />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
