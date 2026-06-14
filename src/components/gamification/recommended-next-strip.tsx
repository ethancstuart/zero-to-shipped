import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { MODULE_METADATA } from "@/lib/content/modules";
import { explainRecommendation } from "@/lib/content/recommend-next";
import type { RoleTrack } from "@/types";

interface RecommendedNextStripProps {
  recommended: number[];
  roleTrack: RoleTrack | null;
}

const ROLE_LABEL: Record<RoleTrack, string> = {
  pm: "Product Manager",
  pjm: "Project Manager",
  ba: "Business Analyst",
  bi: "BI Engineer",
};

export function RecommendedNextStrip({
  recommended,
  roleTrack,
}: RecommendedNextStripProps) {
  if (recommended.length === 0) return null;

  return (
    <div className="rounded-xl border border-primary/20 bg-primary/[0.03] p-5">
      <div className="mb-3 flex items-center gap-2">
        <Sparkles className="size-4 text-primary" />
        <p className="text-xs font-semibold uppercase tracking-wider text-primary">
          Recommended next
        </p>
        {roleTrack && (
          <p className="text-xs text-muted-foreground">
            · {ROLE_LABEL[roleTrack]} track
          </p>
        )}
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {recommended.map((moduleNumber) => {
          const mod = MODULE_METADATA.find((m) => m.number === moduleNumber);
          if (!mod) return null;
          return (
            <Link
              key={moduleNumber}
              href={`/learn/${mod.slug}`}
              className="group flex flex-col rounded-lg border border-border bg-card p-4 transition-colors hover:border-primary/40"
            >
              <div className="mb-2 flex items-center gap-2">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full border-2 border-primary text-xs font-bold text-primary">
                  {mod.number}
                </span>
                <span className="text-sm font-semibold leading-tight">
                  {mod.title}
                </span>
              </div>
              <p className="mb-3 flex-1 text-xs text-muted-foreground">
                {explainRecommendation(moduleNumber, roleTrack)}
              </p>
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>{mod.estimatedHours} hours</span>
                <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
