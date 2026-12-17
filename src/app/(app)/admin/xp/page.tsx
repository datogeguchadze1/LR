import type { Metadata } from "next";
import { XpSettingsForm } from "@/features/admin/assessment-components";
import type { XpInput } from "@/features/admin/assessment-actions";
import { requireAdminPage } from "@/lib/auth/guards";
import { getDictionary } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "XP and levels" };

export default async function AdminXpPage() {
  await requireAdminPage();
  const t = await getDictionary();
  const supabase = await createClient();
  const { data } = await supabase.from("app_config").select("key, value");
  const get = (key: string) => data?.find((r) => r.key === key)?.value;
  const initial = {
    rules: get("xp_rules") as XpInput["rules"],
    levels: (get("xp_levels") as number[]) ?? [0],
    defaultPass: Number(get("default_pass_threshold") ?? 70),
    knowledgeCheckPass: Number(get("knowledge_check_threshold") ?? 70),
  };
  return (
    <main id="main" className="px-4 py-8 sm:px-8">
      <h1 className="text-2xl font-semibold tracking-[-0.01em]">{t.admin.xp.title}</h1>
      <p className="mt-1 mb-6 max-w-3xl text-muted">{t.admin.xp.lead}</p>
      <XpSettingsForm initial={initial} />
    </main>
  );
}
