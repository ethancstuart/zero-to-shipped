import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { MODULE_METADATA } from "@/lib/content/modules";
import { SkillTreeGraph } from "@/components/gamification/skill-tree-graph";
import { RecommendedNextStrip } from "@/components/gamification/recommended-next-strip";
import { recommendNext } from "@/lib/content/recommend-next";
import type { ModuleProgress, RoleTrack } from "@/types";

export const metadata = { title: "Skill Tree" };

export default async function SkillTreePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/");

  const [{ data: progressData }, { data: profileData }] = await Promise.all([
    supabase
      .from("module_progress")
      .select("module_number, status")
      .eq("user_id", user.id),
    supabase
      .from("profiles")
      .select("role_track")
      .eq("id", user.id)
      .maybeSingle(),
  ]);

  const progress = (progressData ?? []) as ModuleProgress[];
  const statusMap = new Map(progress.map((p) => [p.module_number, p.status]));
  const roleTrack = (profileData?.role_track ?? null) as RoleTrack | null;

  const recommended = recommendNext({
    modules: MODULE_METADATA.map((m) => ({
      number: m.number,
      prerequisites: m.prerequisites,
    })),
    statusByNumber: statusMap,
    roleTrack,
  });

  // Trim module data + attach role relevance so the graph can tint outer rings
  // for whichever role the user is on.
  const treeModules = MODULE_METADATA.map((m) => ({
    number: m.number,
    slug: m.slug,
    title: m.title,
    prerequisites: m.prerequisites,
    roleRelevance: roleTrack ? m.roleRelevance[roleTrack] : undefined,
  }));

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Skill Tree</h1>
        <p className="text-muted-foreground">
          Your learning path through the curriculum. Complete prerequisites to
          unlock new modules.
        </p>
      </div>

      <RecommendedNextStrip recommended={recommended} roleTrack={roleTrack} />

      {/* Legend */}
      <div className="flex flex-wrap gap-4 text-sm">
        <div className="flex items-center gap-2">
          <div className="size-3 rounded-full bg-muted-foreground/30" />
          <span className="text-muted-foreground">Locked</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="size-3 rounded-full border-2 border-primary bg-transparent" />
          <span className="text-muted-foreground">Available</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="size-3 rounded-full bg-primary" />
          <span className="text-muted-foreground">In Progress</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="size-3 rounded-full bg-green-500" />
          <span className="text-muted-foreground">Completed</span>
        </div>
        {roleTrack && (
          <>
            <div className="flex items-center gap-2">
              <div className="size-3 rounded-full border-2 border-amber-500" />
              <span className="text-muted-foreground">Core for your role</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="size-3 rounded-full border-2 border-blue-500" />
              <span className="text-muted-foreground">Recommended next</span>
            </div>
          </>
        )}
      </div>

      <SkillTreeGraph
        modules={treeModules}
        statusMap={Object.fromEntries(statusMap)}
        recommendedNext={recommended}
      />
    </div>
  );
}
