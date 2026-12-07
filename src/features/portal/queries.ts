import { createClient } from "@/lib/supabase/server";

export interface CurrentStudent {
  id: string;
  school_id: string;
  student_code: string;
  first_name: string;
  last_name: string;
  class_id: string | null;
  admission_date: string;
  status: string;
  class: { name: string } | null;
}

// The student row linked to the signed-in user. Pages under /student treat
// null as "account not linked" and show a friendly message.
export async function getCurrentStudent(): Promise<CurrentStudent | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase
    .from("students")
    .select("id, school_id, student_code, first_name, last_name, class_id, admission_date, status, class:class_id(name)")
    .eq("profile_id", user.id)
    .single<CurrentStudent>();

  return data ?? null;
}

export async function getCurrentSchoolId(): Promise<string | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase
    .from("profiles")
    .select("school_id")
    .eq("id", user.id)
    .single<{ school_id: string | null }>();

  return data?.school_id ?? null;
}

export interface CurrentTerm {
  id: string;
  name: string;
  term_number: number;
  academic_year_id: string;
  academic_year: { name: string } | null;
}

// The single term flagged is_current for the signed-in user's school. RLS
// scopes the row to the caller's tenant, so no explicit school_id filter is
// needed here (mirrors getCurrentSchoolId/getCurrentStudent).
export async function getCurrentTerm(): Promise<CurrentTerm | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("terms")
    .select("id, name, term_number, academic_year_id, academic_year:academic_year_id(name)")
    .eq("is_current", true)
    .is("deleted_at", null)
    .maybeSingle<CurrentTerm>();

  return data ?? null;
}
