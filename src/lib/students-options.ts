import { createClient } from "@/lib/supabase/server";

export async function activeStudentOptions() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("students")
    .select("id, first_name, last_name, student_code")
    .eq("status", "active")
    .order("last_name")
    .returns<{ id: string; first_name: string; last_name: string; student_code: string }[]>();
  return (data ?? []).map((s) => ({ value: s.id, label: `${s.first_name} ${s.last_name} (${s.student_code})` }));
}
