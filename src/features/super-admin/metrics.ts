import { createClient } from "@/lib/supabase/server";

export interface SchoolMetrics {
  schoolId: string;
  studentCount: number;
  teacherCount: number;
  storageBytes: number;
  lastActivityAt: string | null;
  totalCount: number;
}

// Thin wrapper around the super_admin_school_metrics() RPC (migration
// 0039) — cross-tenant student/teacher/storage/last-activity aggregation
// done in SQL (paginated, filtered) rather than in JS, since fetching all
// schools and slicing client-side won't scale.
export async function getSchoolMetrics(params: {
  search?: string;
  plan?: string;
  status?: string;
  limit: number;
  offset: number;
}): Promise<SchoolMetrics[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("super_admin_school_metrics", {
    p_search: params.search || null,
    p_plan: params.plan || null,
    p_status: params.status || null,
    p_limit: params.limit,
    p_offset: params.offset,
  });

  if (error || !data) return [];

  return data.map((row) => ({
    schoolId: row.school_id,
    studentCount: row.student_count,
    teacherCount: row.teacher_count,
    storageBytes: row.storage_bytes,
    lastActivityAt: row.last_activity_at,
    totalCount: row.total_count,
  }));
}
