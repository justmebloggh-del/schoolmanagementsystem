import { createClient } from "@/lib/supabase/server";
import type { GradingBand, GradingScaleType } from "@/types/database";
import { gradingScaleTypeForLevel } from "@/lib/ghana";

export interface GradingScale {
  scale_type: GradingScaleType;
  bands: GradingBand[];
}

// Both of the school's scales (kg_primary, jhs) — RLS scopes to the caller's
// tenant, so no explicit school_id filter is needed.
export async function getGradingScales(): Promise<GradingScale[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("grading_scales")
    .select("scale_type, bands")
    .returns<GradingScale[]>();

  return data ?? [];
}

export function pickGradingScaleForLevel(
  level: string | null | undefined,
  scales: GradingScale[],
): GradingScale | null {
  const scaleType = gradingScaleTypeForLevel(level);
  if (!scaleType) return null;
  return scales.find((s) => s.scale_type === scaleType) ?? null;
}

// Bands are stored high-to-low; fall back to the lowest band if a score
// somehow falls outside every configured range (e.g. an incomplete scale).
export function lookupBand(scale: GradingScale | null, score: number): GradingBand | null {
  if (!scale || scale.bands.length === 0) return null;
  const sorted = [...scale.bands].sort((a, b) => b.min - a.min);
  return sorted.find((b) => score >= b.min && score <= b.max) ?? sorted[sorted.length - 1];
}
