// Shared Ghana Education Service (GES) constants: canonical class levels and
// the stage (kg/primary/jhs) each maps to. Mirrors the DB check constraint
// and class_stage() SQL function added in 0030_class_levels_subject_stages.sql
// — keep both in sync if this list ever changes.

export const CLASS_LEVELS = [
  "KG 1",
  "KG 2",
  "Basic 1",
  "Basic 2",
  "Basic 3",
  "Basic 4",
  "Basic 5",
  "Basic 6",
  "JHS 1",
  "JHS 2",
  "JHS 3",
] as const;

export type ClassLevel = (typeof CLASS_LEVELS)[number];

export type Stage = "kg" | "primary" | "jhs";

const KG_LEVELS: readonly string[] = ["KG 1", "KG 2"];
const PRIMARY_LEVELS: readonly string[] = [
  "Basic 1",
  "Basic 2",
  "Basic 3",
  "Basic 4",
  "Basic 5",
  "Basic 6",
];
const JHS_LEVELS: readonly string[] = ["JHS 1", "JHS 2", "JHS 3"];

export function classStage(level: string | null | undefined): Stage | null {
  if (!level) return null;
  if (KG_LEVELS.includes(level)) return "kg";
  if (PRIMARY_LEVELS.includes(level)) return "primary";
  if (JHS_LEVELS.includes(level)) return "jhs";
  return null;
}

// Which grading_scales.scale_type applies to a class level.
export function gradingScaleTypeForLevel(level: string | null | undefined): "kg_primary" | "jhs" | null {
  const stage = classStage(level);
  if (stage === "kg" || stage === "primary") return "kg_primary";
  if (stage === "jhs") return "jhs";
  return null;
}

export interface GhanaDefaultSubject {
  name: string;
  code: string;
  stages: Stage[];
}

// A representative GES subject catalog, tagged by stage. Used by the
// "seed Ghana defaults" action — schools remain free to edit/remove/add.
export const GHANA_DEFAULT_SUBJECTS: GhanaDefaultSubject[] = [
  { name: "Language & Literacy", code: "LAL", stages: ["kg"] },
  { name: "Numeracy", code: "NUM", stages: ["kg"] },
  { name: "Physical Development", code: "PHD", stages: ["kg"] },
  { name: "English Language", code: "ENG", stages: ["primary", "jhs"] },
  { name: "Mathematics", code: "MATH", stages: ["primary", "jhs"] },
  { name: "Religious & Moral Education", code: "RME", stages: ["primary", "jhs"] },
  { name: "Ghanaian Language", code: "GHL", stages: ["primary", "jhs"] },
  { name: "Creative Arts", code: "CRA", stages: ["kg", "primary"] },
  { name: "Computing", code: "COMP", stages: ["primary", "jhs"] },
  { name: "Science", code: "SCI", stages: ["primary"] },
  { name: "Our World Our People", code: "OWOP", stages: ["primary"] },
  { name: "Integrated Science", code: "ISC", stages: ["jhs"] },
  { name: "Social Studies", code: "SOC", stages: ["jhs"] },
  { name: "Career Technology", code: "CTECH", stages: ["jhs"] },
  { name: "French", code: "FR", stages: ["jhs"] },
];

// The 11 canonical classes seeded by "seed Ghana defaults" — no stream, one
// section per level (schools can rename/duplicate for multi-stream setups).
export const GHANA_DEFAULT_CLASSES: { name: string; level: ClassLevel }[] = CLASS_LEVELS.map(
  (level) => ({ name: level, level }),
);
