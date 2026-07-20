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
