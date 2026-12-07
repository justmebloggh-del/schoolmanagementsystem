"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { GHANA_DEFAULT_CLASSES, GHANA_DEFAULT_SUBJECTS } from "@/lib/ghana";

export interface ActionState {
  error?: string;
}

// One-click starter data for a new school: the 11 canonical GES classes and
// a representative subject catalog tagged by stage. Only runs when the
// school has neither yet, so it can't silently duplicate or clobber a
// school's own setup — safe to offer as a repeatable button.
export async function seedGhanaDefaultsAction(): Promise<ActionState> {
  const supabase = await createClient();

  const [{ count: classCount }, { count: subjectCount }] = await Promise.all([
    supabase.from("classes").select("id", { count: "exact", head: true }).is("deleted_at", null),
    supabase.from("subjects").select("id", { count: "exact", head: true }).is("deleted_at", null),
  ]);

  if ((classCount ?? 0) > 0 || (subjectCount ?? 0) > 0) {
    return { error: "Ghana defaults can only be seeded when you have no classes or subjects yet" };
  }

  const { error: classError } = await supabase
    .from("classes")
    .insert(GHANA_DEFAULT_CLASSES.map((c) => ({ name: c.name, level: c.level })));

  if (classError) {
    return { error: classError.message };
  }

  const { error: subjectError } = await supabase.from("subjects").insert(
    GHANA_DEFAULT_SUBJECTS.map((s) => ({ name: s.name, code: s.code, stages: s.stages })),
  );

  if (subjectError) {
    return { error: subjectError.message };
  }

  revalidatePath("/classes");
  revalidatePath("/subjects");
  return {};
}
